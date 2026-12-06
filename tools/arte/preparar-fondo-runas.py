"""ART.RUN.01: preservar A13, importar en Pixelorama y verificar su exportación nativa."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
from PIL import Image
import io, json, shutil, hashlib, subprocess, tempfile, os, sys, xml.etree.ElementTree as ET

root=Path(__file__).resolve().parents[2];phase=root/'docs/arte/ART.REL.05.3';stage=phase/'intercambio';stage.mkdir(exist_ok=True)
manifest=phase/'manifiesto.json';master=phase/'maestros/A13-fondo-santuario-arcano.png';pxo=phase/'maestros/A13.pxo';runtime=root/'public/ui/rewards-ornamental/fondo-santuario-arcano.webp'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def png(im):
    b=io.BytesIO();im.save(b,format='PNG');return b.getvalue()
if sys.argv[1]=='prepare':
    original=Path(sys.argv[2]);im=Image.open(original).convert('RGBA');actual=phase/'originales'/('A13-fondo-santuario-arcano'+original.suffix.lower());shutil.copy2(original,actual);assert sha(actual)==sha(original)
    assert 1.7<im.width/im.height<1.85 and im.getchannel('A').getextrema()==(255,255)
    stack=ET.Element('image',w=str(im.width),h=str(im.height),name='A13',version='0.0.3');st=ET.SubElement(stack,'stack')
    with ZipFile(stage/'A13.ora','w',ZIP_DEFLATED) as z:
        z.writestr('mimetype','image/openraster',compress_type=ZIP_STORED)
        for label,filename,layer in [('Retoque','data/retouch.png',Image.new('RGBA',im.size)),('Original adaptado','data/art.png',im)]:
            z.writestr(filename,png(layer));ET.SubElement(st,'layer',name=label,src=filename,x='0',y='0',opacity='1.0',visibility='visible',**{'composite-op':'svg:src-over'})
        z.writestr('stack.xml',ET.tostring(stack,encoding='utf-8'));z.writestr('mergedimage.png',png(im))
    print(actual,im.size,sha(actual))
elif sys.argv[1]=='verify':
    original,=list((phase/'originales').glob('A13-fondo-santuario-arcano.*'));im=Image.open(original).convert('RGBA');saved=stage/'A13.pxo'
    with ZipFile(saved) as z:
        meta=json.loads(z.read('data.json'));names=[layer['name'] for layer in meta['layers']];assert sorted(names)==['Original adaptado','Retoque'] and len(meta['frames'])==1
        assert z.read(f'image_data/frames/1/layer_{names.index("Original adaptado")+1}')==im.tobytes()
    exe=Path(os.environ.get('PIXELORAMA_EXE',r'C:/Users/rodri/Downloads/Pixelorama-Windows-64bit/Pixelorama-Windows-64bit/Pixelorama.exe'))
    with tempfile.TemporaryDirectory(prefix='rda-a13-') as tmp:
        profile=Path(tmp)/'profile';profile.mkdir();target=Path(tmp)/'export.png'
        result=subprocess.run([str(exe),'--headless','--quit','--','--size','--framecount','--export','-o',str(target),str(saved)],cwd=exe.parent,env=dict(os.environ,APPDATA=str(profile)),capture_output=True,timeout=90)
        assert result.returncode==0 and target.exists(),result.stderr
        export=Image.open(target).convert('RGBA');assert export.size==im.size and export.tobytes()==im.tobytes()
        shutil.copy2(saved,pxo);shutil.copy2(target,master);export.convert('RGB').save(runtime,'WEBP',quality=92,method=6)
    rows=json.loads(manifest.read_text(encoding='utf-8'));rows=[r for r in rows if r['id']!='A13'];assert len(rows)==12
    next(r for r in rows if r['id']=='A11')['consumers']='rewardStage: ornamental (relic)'
    rows.append({'id':'A13','name':'fondo-santuario-arcano','original':original.relative_to(root).as_posix(),'sourceSha256':sha(original),'sourceSize':im.size,'crop':[0,0,*im.size],'master':'maestros/'+master.name,'masterSize':im.size,'format':'PNG RGBA','alphaExtrema':[255,255],'pxo':'maestros/A13.pxo','use':'cámara ornamental de runas','runtime':runtime.relative_to(root).as_posix(),'runtimeSize':im.size,'runtimeFormat':'WEBP','runtimeSha256':sha(runtime),'masterSha256':sha(master),'pxoSha256':sha(pxo),'pixeloramaVersion':meta['pixelorama_version'],'layers':names,'exportMaxVisibleDelta':0,'runtimeBytes':runtime.stat().st_size,'function':'Fondo panorámico del Santuario Arcano','consumers':'rewardStage: ornamental (rune)','transparency':'opaco'})
    manifest.write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8');print('A13: PXO original exacto, PNG exportado exacto y WebP optimizado.',runtime.stat().st_size)
