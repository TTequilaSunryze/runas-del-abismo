"""A14–A16: adaptación técnica de originales aprobados; ORA para guardar en Pixelorama."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
from PIL import Image, ImageFilter
import io, json, shutil, hashlib, sys, os, subprocess, tempfile, xml.etree.ElementTree as ET
import numpy as np

root=Path(__file__).resolve().parents[2];phase=root/'docs/arte/ART.REL.05.3';stage=phase/'intercambio';stage.mkdir(exist_ok=True)
specs=[('A14','fondo-biblioteca-abismo','spell'),('A15','medallon-hechizo','medallón normal'),('A16','resplandor-medallon','variante iluminada completa')]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def png(im):
    b=io.BytesIO();im.save(b,format='PNG');return b.getvalue()
def mask(im,glowing,metal=None):
    a=np.asarray(im,dtype=float);h,w=a.shape[:2];y,x=np.indices((h,w));r=np.hypot(x-(w-1)/2,y-(h-1)/2)
    # Fondo de la imagen original, muestreado en centro y esquinas. Mantener el metal opaco y desmatizar sólo los bordes.
    bg=np.median(a[:30,:30].reshape(-1,3),axis=0);signal=np.max(a-bg,axis=2)
    chroma=np.max(a,axis=2)-np.min(a,axis=2);signal=np.maximum(signal,np.maximum(0,chroma-2))
    strong=Image.fromarray((signal>24).astype('uint8')*255).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
    support=np.asarray(strong.filter(ImageFilter.MaxFilter(11)))>0
    alpha=np.where(support,np.clip((signal-5)/18,0,1),np.clip((signal-7)/(95 if glowing else 45),0,1));alpha=np.where(np.asarray(strong.filter(ImageFilter.MinFilter(5)))>0,1,alpha)
    # El centro liso no es parte del medallón. El resplandor conserva alpha parcial y partículas periféricas.
    if glowing and metal is not None:
        # A16 es el mismo marco con luz: conserva la máscara metálica de A15 y recupera
        # sólo la emisión aditiva original, sin imponer un contorno circular al halo.
        alpha=np.maximum(np.asarray(metal.getchannel('A'),dtype=float)/255,np.clip((a.max(axis=2)-3)/252,0,1))
    else:alpha=np.where(r<275,0,alpha)
    alpha[alpha<.025]=0
    color=np.clip((a-bg*(1-alpha[...,None]))/np.maximum(alpha[...,None],1e-5),0,255);color[alpha==0]=0
    return Image.fromarray(np.dstack((color,alpha*255)).round().astype('uint8'),'RGBA')

if sys.argv[1]=='prepare':
    metal=None
    for (rid,name,usage),raw in zip(specs,sys.argv[2:],strict=True):
        source=Path(raw);original=phase/'originales'/f'{rid}-{name}{source.suffix.lower()}';shutil.copy2(source,original);assert sha(source)==sha(original)
        im=Image.open(original).convert('RGB');adapted=im.convert('RGBA') if rid=='A14' else mask(im,rid=='A16',metal)
        if rid=='A15':metal=adapted
        stack=ET.Element('image',w=str(adapted.width),h=str(adapted.height),name=rid,version='0.0.3');st=ET.SubElement(stack,'stack')
        with ZipFile(stage/f'{rid}.ora','w',ZIP_DEFLATED) as z:
            z.writestr('mimetype','image/openraster',compress_type=ZIP_STORED)
            for label,filename,layer in [('Retoque','data/retouch.png',Image.new('RGBA',adapted.size)),('Original adaptado','data/art.png',adapted)]:
                z.writestr(filename,png(layer));ET.SubElement(st,'layer',name=label,src=filename,x='0',y='0',opacity='1.0',visibility='visible',**{'composite-op':'svg:src-over'})
            z.writestr('stack.xml',ET.tostring(stack,encoding='utf-8'));z.writestr('mergedimage.png',png(adapted))
        adapted.save(stage/f'{rid}-propuesta.png');print(rid,adapted.size,adapted.getchannel('A').getextrema())
elif sys.argv[1]=='verify':
    manifest=phase/'manifiesto.json';rows=[r for r in json.loads(manifest.read_text(encoding='utf-8')) if r['id'] not in {i[0] for i in specs}];assert len(rows)==13
    exe=Path(os.environ.get('PIXELORAMA_EXE',r'C:/Users/rodri/Downloads/Pixelorama-Windows-64bit/Pixelorama-Windows-64bit/Pixelorama.exe'))
    for rid,name,usage in specs:
        original,=list((phase/'originales').glob(f'{rid}-{name}.*'));expected=Image.open(stage/f'{rid}-propuesta.png').convert('RGBA');saved=stage/f'{rid}.pxo'
        with ZipFile(saved) as z:
            meta=json.loads(z.read('data.json'));names=[layer['name'] for layer in meta['layers']];assert sorted(names)==['Original adaptado','Retoque'];assert len(meta['frames'])==1
        master=phase/'maestros'/f'{rid}-{name}.png';pxo=phase/'maestros'/f'{rid}.pxo';runtime=root/'public/ui/rewards-ornamental'/f'{name}{".webp" if rid=="A14" else ".png"}'
        with tempfile.TemporaryDirectory(prefix='rda-library-') as tmp:
            profile=Path(tmp)/'profile';profile.mkdir();target=Path(tmp)/'export.png'
            result=subprocess.run([str(exe),'--headless','--quit','--','--size','--framecount','--export','-o',str(target),str(saved)],cwd=exe.parent,env=dict(os.environ,APPDATA=str(profile)),capture_output=True,timeout=90)
            assert result.returncode==0 and target.exists(),result.stderr
            export=Image.open(target).convert('RGBA');assert export.size==expected.size
            delta=np.max(np.abs(np.asarray(export,dtype=int)-np.asarray(expected,dtype=int)));assert delta<=1,delta
            shutil.copy2(saved,pxo);shutil.copy2(target,master)
            if rid=='A14':export.convert('RGB').save(runtime,'WEBP',quality=92,method=6)
            else:shutil.copy2(target,runtime)
        rows.append(dict(id=rid,name=name,original=original.relative_to(root).as_posix(),sourceSha256=sha(original),sourceSize=expected.size,crop=[0,0,*expected.size],master='maestros/'+master.name,masterSize=expected.size,format='PNG RGBA',alphaExtrema=expected.getchannel('A').getextrema(),pxo='maestros/'+pxo.name,use=usage,runtime=runtime.relative_to(root).as_posix(),runtimeSize=expected.size,runtimeFormat=runtime.suffix[1:].upper(),runtimeSha256=sha(runtime),masterSha256=sha(master),pxoSha256=sha(pxo),pixeloramaVersion=meta['pixelorama_version'],layers=names,exportMaxVisibleDelta=int(delta),runtimeBytes=runtime.stat().st_size,consumers='rewardStage' if rid=='A14' else 'altar y cartas de hechizo'))
        print(rid,delta,runtime.stat().st_size)
    manifest.write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8')
