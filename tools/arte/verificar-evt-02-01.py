"""Reabre y exporta los PXO guardados en Pixelorama; cotejo RGBA con candidatos."""
import json, os, subprocess, tempfile, zipfile
from pathlib import Path
from PIL import Image
import numpy as np

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'docs/arte/ART.EVT.02.01'
EXE=Path(os.environ.get('PIXELORAMA_EXE',r'C:/Users/rodri/Downloads/Pixelorama-Windows-64bit/Pixelorama-Windows-64bit/Pixelorama.exe'))
manifest=json.loads((OUT/'manifiesto.json').read_text(encoding='utf-8'))
jobs=[('EVC.001-intercambio','EVC.001-nearest.png','EVC.001-compuesto.png',1),('EVC.001-fondo-intercambio','EVC.001-fondo-candidato.png','EVC.001-fondo.png',1)]
jobs += [(e['id']+'-intercambio',e['file'],e['id']+'.png',e['frames']) for e in manifest['effects']]
report=[]
for project,expected,filename,n in jobs:
    with tempfile.TemporaryDirectory(prefix='rda-evt-export-') as tmp:
        profile=Path(tmp)/'AppData';profile.mkdir(); output=Path(tmp)/'export.png'
        args=[str(EXE),'--headless','--quit','--','--size','--framecount','--export']
        if n>1: args+=['--spritesheet','--direction','0']
        args+=['-o',str(output),str(OUT/(project+'.pxo'))]
        process=subprocess.run(args,cwd=EXE.parent,env=dict(os.environ,APPDATA=str(profile)),capture_output=True,timeout=60)
        if process.returncode or not output.exists(): raise RuntimeError(f'{project}: {process.returncode} {process.stderr.decode(errors="replace")}')
        actual,target=Image.open(output).convert('RGBA'),Image.open(OUT/expected).convert('RGBA')
        assert actual.size==target.size,(project,actual.size,target.size)
        assert actual.tobytes()==target.tobytes(),f'{project}: diferencias RGBA'
        (OUT/filename).write_bytes(output.read_bytes())
        with zipfile.ZipFile(OUT/(project+'.pxo')) as z: meta=json.loads(z.read('data.json'))
        assert len(meta['frames'])==n
        continuity=None
        if n>1:
            frames=np.stack(np.split(np.asarray(actual).astype(np.int16),n,axis=1));mask=frames[0,:,:,3]>0
            delta=np.abs(frames-np.roll(frames,1,axis=0))[:,:,:,:3][:,mask].mean(axis=(1,2))
            continuity={'seam':float(delta[0]),'maxInternal':float(delta[1:].max()),'mean':float(delta.mean())}
            assert delta[0]<=delta[1:].max()*1.25,continuity
        report.append({'project':project+'.pxo','png':filename,'size':list(actual.size),'frames':n,'layers':[x['name'] for x in meta['layers']],'durations':[f['duration']/meta['fps'] for f in meta['frames']],'rgbaExact':True,'version':meta['pixelorama_version'],'exit':process.returncode,'warnings':process.stderr.decode(errors='replace'),'continuity':continuity})
        print(project,actual.size,n,'RGBA exacto')
(OUT/'verificacion.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
