"""Reabre los PXO guardados en Pixelorama y optimiza exclusivamente sus exportaciones nativas."""
from pathlib import Path
from zipfile import ZipFile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import json, tempfile, subprocess, os, shutil, hashlib, numpy as np

root=Path(__file__).resolve().parents[2];phase=root/'docs/arte/ART.REL.05.3';stage=phase/'intercambio';runtime=root/'public/ui/rewards-ornamental';runtime.mkdir(parents=True,exist_ok=True)
manifest=phase/'manifiesto.json';rows=json.loads(manifest.read_text(encoding='utf-8'))
exe=Path(os.environ.get('PIXELORAMA_EXE',r'C:/Users/rodri/Downloads/Pixelorama-Windows-64bit/Pixelorama-Windows-64bit/Pixelorama.exe'))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def verify(r):
    rid=r['id'];pxo=stage/f'{rid}.pxo';assert pxo.exists(),rid;master=phase/r['master'];candidate=Image.open(master).convert('RGBA')
    with ZipFile(pxo) as z:
        meta=json.loads(z.read('data.json'));names=[layer['name'] for layer in meta['layers']];assert sorted(names)==['Original adaptado','Retoque'] and len(meta['frames'])==1,(rid,names)
        assert z.read(f'image_data/frames/1/layer_{names.index("Original adaptado")+1}')==candidate.tobytes(),rid
    with tempfile.TemporaryDirectory(prefix='rda-reward-native-') as tmp:
        profile=Path(tmp)/'profile';profile.mkdir();target=Path(tmp)/'export.png'
        result=subprocess.run([str(exe),'--headless','--quit','--','--size','--framecount','--export','-o',str(target),str(pxo)],cwd=exe.parent,env=dict(os.environ,APPDATA=str(profile)),capture_output=True,timeout=90)
        assert result.returncode==0 and target.exists(),(rid,result.returncode,result.stderr)
        actual=Image.open(target).convert('RGBA');assert actual.size==candidate.size
        a,b=np.asarray(actual,dtype=np.int16),np.asarray(candidate,dtype=np.int16);assert np.array_equal(a[:,:,3],b[:,:,3]) and np.array_equal(a[b[:,:,3]==255],b[b[:,:,3]==255]),rid
        visible=b[:,:,3]>0;delta=int(np.abs(a-b)[visible].max());assert delta<=4,(rid,delta)
        shutil.copy2(pxo,phase/r['pxo']);shutil.copy2(target,master)
        # Texturas opacas en WebP; ornamentos transparentes, PNG con muestreo premultiplicado.
        name=r['name'];dst=runtime/(name+('.webp' if rid in ('A05','A11') else '.png'))
        if rid in ('A05','A11'):
            actual.convert('RGB').save(dst,'WEBP',quality=92,method=6)
        else:
            size=(640,880) if rid in ('A01','A02','A03','A04') else (512,512) if rid in ('A06','A07','A08') else (1024,1024)
            res=actual.convert('RGBa');res.thumbnail(size,Image.Resampling.LANCZOS);res.convert('RGBA').save(dst,optimize=True)
        out=Image.open(dst);r.update(runtime=dst.relative_to(root).as_posix(),runtimeSize=out.size,runtimeFormat=out.format,runtimeSha256=sha(dst),masterSha256=sha(master),pxoSha256=sha(phase/r['pxo']),pixeloramaVersion=meta['pixelorama_version'],layers=names,exportMaxVisibleDelta=delta,runtimeBytes=dst.stat().st_size)
        print(rid,actual.size,out.size,delta,flush=True);return r
with ThreadPoolExecutor(max_workers=2) as pool:rows=list(pool.map(verify,rows))
manifest.write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8')
print('12 maestros PXO verificados; biblioteca runtime:',sum(r['runtimeBytes'] for r in rows),'bytes')
