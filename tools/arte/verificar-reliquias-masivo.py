"""Reabre y exporta los maestros guardados en Pixelorama; no fabrica archivos PXO."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from zipfile import ZipFile
import argparse, hashlib, json, os, shutil, subprocess, tempfile
from PIL import Image
import numpy as np

root=Path(__file__).resolve().parents[2]
phase=root/'docs/arte/ART.REL.02.3'
source=root/'docs/arte/ART.REL.02.2'
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('lot',choices='CRL')
args=parser.parse_args()
exe=Path(os.environ.get('PIXELORAMA_EXE',r'C:/Users/rodri/Downloads/Pixelorama-Windows-64bit/Pixelorama-Windows-64bit/Pixelorama.exe'))
staging=phase/'intercambio'/args.lot
masters=phase/'maestros'; masters.mkdir(exist_ok=True)
exports=phase/'intercambio'/'exportados'; exports.mkdir(exist_ok=True)
pilot={'C01','C20','C35','R01','R02','R25','L02','L04','L22'}
ids=[r['id'] for r in json.loads((source/'manifiesto.json').read_text(encoding='utf-8')) if r['id'].startswith(args.lot) and r['id'] not in pilot]
assert len(ids)=={'C':47,'R':37,'L':19}[args.lot]

def sha(path): return hashlib.sha256(path.read_bytes()).hexdigest()

def verify(rid):
    pxo=staging/f'{rid}.pxo'; assert pxo.exists(),rid
    expected=Image.open(staging/f'{rid}-candidato.png').convert('RGBA')
    with ZipFile(pxo) as z:
        meta=json.loads(z.read('data.json'))
        names=[l['name'] for l in meta['layers']]
        assert sorted(names)==['Reliquia','Retoque'] and len(meta['frames'])==1,(rid,names)
        assert z.read(f'image_data/frames/1/layer_{names.index("Reliquia")+1}')==expected.tobytes(),rid
        assert not any(z.read(f'image_data/frames/1/layer_{names.index("Retoque")+1}')),rid
    with tempfile.TemporaryDirectory(prefix='rda-rel-native-') as tmp:
        profile=Path(tmp)/'profile'; profile.mkdir(); target=Path(tmp)/'export.png'
        result=subprocess.run([str(exe),'--headless','--quit','--','--size','--framecount','--export','-o',str(target),str(pxo)],cwd=exe.parent,env=dict(os.environ,APPDATA=str(profile)),capture_output=True,timeout=60)
        assert result.returncode==0 and target.exists(),(rid,result.returncode,result.stderr)
        actual=Image.open(target).convert('RGBA'); assert actual.size==expected.size==(64,64)
        a,b=np.asarray(actual,dtype=np.int16),np.asarray(expected,dtype=np.int16)
        assert np.array_equal(a[:,:,3],b[:,:,3]) and np.array_equal(a[b[:,:,3]==255],b[b[:,:,3]==255]),rid
        delta=int(np.abs(a-b).max()); assert delta<=4,(rid,delta)
        bbox=actual.getbbox(); assert bbox and min(bbox[:2])>=4 and max(bbox[2:])<=60,(rid,bbox)
        shutil.copy2(pxo,masters/pxo.name); shutil.copy2(target,exports/f'{rid}.png')
        print(rid, 'PXO / PNG verificados',flush=True)
        return {'id':rid,'size':[64,64],'layers':names,'version':meta['pixelorama_version'],'bbox':list(bbox),'layerRgbaExact':True,'opaqueAndAlphaExact':True,'maxChannelDelta':delta,'pxoSha256':sha(pxo),'pngSha256':sha(target),'exit':result.returncode}

with ThreadPoolExecutor(max_workers=4) as pool: records=list(pool.map(verify,ids))
(phase/f'verificacion-{args.lot}.json').write_text(json.dumps(records,indent=2,ensure_ascii=False),encoding='utf-8')
print(f'{args.lot}: {len(records)}/{len(ids)} verificados')
