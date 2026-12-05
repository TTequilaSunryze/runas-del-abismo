"""Exporta cada PXO guardado de verdad en Pixelorama y valida RGBA/tamaño/capas."""
from pathlib import Path
from PIL import Image
from zipfile import ZipFile
import json, tempfile, subprocess, os
import numpy as np
root=Path(__file__).resolve().parents[2];out=root/'docs/arte/ART.REL.02.2';p=out/'piloto'
exe=Path(os.environ.get('PIXELORAMA_EXE',r'C:/Users/rodri/Downloads/Pixelorama-Windows-64bit/Pixelorama-Windows-64bit/Pixelorama.exe'))
records=[]
for id in ['C01','C20','C35','R01','R02','R25','L02','L04','L22']:
    with tempfile.TemporaryDirectory(prefix='rda-rel-') as tmp:
        profile=Path(tmp)/'profile';profile.mkdir();target=Path(tmp)/'export.png'
        cmd=[str(exe),'--headless','--quit','--','--size','--framecount','--export','-o',str(target),str(p/f'{id}.pxo')]
        result=subprocess.run(cmd,cwd=exe.parent,env=dict(os.environ,APPDATA=str(profile)),capture_output=True,timeout=60)
        assert result.returncode==0 and target.exists(),(id,result.returncode,result.stderr)
        actual=Image.open(target).convert('RGBA');expected=Image.open(p/f'{id}-candidato.png').convert('RGBA')
        assert actual.size==expected.size==(64,64)
        # Los colores de píxeles transparentes no se consideran visibles; el alpha sí debe coincidir.
        a,b=np.asarray(actual,dtype=np.int16),np.asarray(expected,dtype=np.int16)
        delta=np.abs(a-b); opaque=b[:,:,3]==255
        assert np.array_equal(a[:,:,3],b[:,:,3]) and np.array_equal(a[opaque],b[opaque]),(id,'alpha/opaque')
        assert delta.max()<=4,(id,int(delta.max()))
        assert actual.getpixel((0,0))[3]==0 and actual.getbbox() is not None
        with ZipFile(p/f'{id}.pxo') as z:
            meta=json.loads(z.read('data.json'))
            idx=next(i+1 for i,l in enumerate(meta['layers']) if l['name']=='Reliquia')
            assert z.read(f'image_data/frames/1/layer_{idx}')==expected.tobytes(),(id,'capa editable distinta')
        assert len(meta['frames'])==1 and len(meta['layers'])==2
        (p/f'{id}.png').write_bytes(target.read_bytes())
        records.append({'id':id,'size':[64,64],'layers':[l['name'] for l in meta['layers']],'version':meta['pixelorama_version'],'layerRgbaExact':True,'opaqueAndAlphaExact':True,'exportRgbaExact':actual.tobytes()==expected.tobytes(),'maxChannelDelta':int(delta.max()),'exit':result.returncode,'bbox':list(actual.getbbox()),'stderr':result.stderr.decode(errors='replace')})
        print(id,'capa RGBA exacta; delta exportado',int(delta.max()),flush=True)
(out/'verificacion.json').write_text(json.dumps(records,ensure_ascii=False,indent=2),encoding='utf-8')
manifest=json.loads((out/'manifiesto.json').read_text(encoding='utf-8'))
for row in manifest:
    match=next((r for r in records if r['id']==row['id']),None)
    if match:
        row['status']='piloto validado técnicamente; pendiente de aprobación visual'
        row['pilot'].update(pxo=f'piloto/{row["id"]}.pxo',png=f'piloto/{row["id"]}.png',runtime=f'public/relics/{row["id"]}.png',alphaVerified=True,exportMaxChannelDelta=match['maxChannelDelta'])
(out/'manifiesto.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
