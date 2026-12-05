"""ART.REL.05.3: recorte y desmatizado técnico de los 12 originales aprobados.

No dibuja ornamentos ni genera PXO. Los ORA son intercambio para guardar en Pixelorama.
"""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
import io, json, shutil, hashlib, sys, xml.etree.ElementTree as ET

root=Path(__file__).resolve().parents[2]
src=Path(sys.argv[1]) if len(sys.argv)>1 else Path('C:/Users/rodri/Downloads/Interfaz Reliquias')
phase=root/'docs/arte/ART.REL.05.3'; originals=phase/'originales'; master=phase/'maestros'; staging=phase/'intercambio'
for p in (originals,master,staging):p.mkdir(parents=True,exist_ok=True)
specs=[('A01','e5413c16','marco-comun',(768,1056)),('A02','c9e2911d','marco-raro',(768,1056)),('A03','621cc554','marco-legendario',(768,1056)),('A04','8d54bdba','resplandor',(768,1056)),('A05','e26f7b92','textura',None),('A06','7f9f6723','circulo-comun',(896,896)),('A07','ca320d1a','circulo-raro',(896,896)),('A08','0919b131','circulo-legendario',(896,896)),('A09','5a4acc4b','separador',None),('A10','ab97a308','encabezado',None),('A11','f289c9d5','fondo',None),('A12','4601e993','placa-rareza',None)]
functions=['Marco de carta común','Marco de carta rara','Marco de carta legendaria','Resplandor de interacción independiente de rareza','Textura interior de carta','Círculo arcano común','Círculo arcano raro','Círculo arcano legendario','Separador entre nombre y efecto','Ornamentación del encabezado','Fondo panorámico de cámara','Placa de rareza reservada para futuras interfaces']

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def encode(im):
    b=io.BytesIO();im.save(b,format='PNG');return b.getvalue()
def morph(mask,n,mode):
    im=Image.fromarray(mask.astype('uint8')*255,'L');flt=ImageFilter.MaxFilter if mode=='dilate' else ImageFilter.MinFilter
    return np.asarray(im.filter(flt(2*n+1)))>0
def isolate(im,glow=False,solid_plate=False):
    a=np.asarray(im,dtype=float);h,w=a.shape[:2]; yy,xx=np.indices((h,w));
    # El fondo JPEG es gris oscuro casi neutro, con una variación vertical pequeña.
    top=np.median(np.concatenate([a[:24,:32].reshape(-1,3),a[:24,-32:].reshape(-1,3)]),axis=0)
    bottom=np.median(np.concatenate([a[-24:,:32].reshape(-1,3),a[-24:,-32:].reshape(-1,3)]),axis=0)
    bg=top[None,None,:]+(bottom-top)[None,None,:]*(yy/(h-1))[...,None]
    delta=np.max(a-bg,axis=2); chroma=np.max(a,axis=2)-np.min(a,axis=2)
    signal=np.maximum(delta,np.maximum(0,chroma-2));
    strong=morph(morph(signal>18,2,'dilate'),2,'erode')
    # Conserva sombra/material próximo a los trazos, no rellena centro ni exterior.
    support=morph(strong,5,'dilate')
    if solid_plate:
        flood=Image.fromarray(support.astype('uint8')*255,'L').copy();ImageDraw.floodfill(flood,(0,0),128);support=np.asarray(flood)!=128
    if glow:
        alpha=np.clip((signal-5)/180,0,1); color=np.clip((a-bg)/np.maximum(alpha[...,None],1e-5),0,255)
    else:
        alpha=np.where(support,np.clip((signal-4)/17,0,1),np.clip((signal-8)/42,0,1))
        material=morph(strong,2,'erode')
        alpha=np.where(material,1,alpha)
        if solid_plate:alpha=np.where(morph(support,3,'erode'),1,alpha)
        color=np.clip((a-bg*(1-alpha[...,None]))/np.maximum(alpha[...,None],1e-5),0,255)
    alpha[alpha<.025]=0;color[alpha==0]=0
    result=Image.fromarray(np.dstack((color,alpha*255)).round().astype('uint8'),'RGBA')
    # Recorte de la silueta visible con margen suficiente para la orla luminosa.
    box=result.getchannel('A').point(lambda x:255 if x>16 else 0).getbbox(); assert box
    x0,y0,x1,y1=box; pad=8 if not glow else 18
    box=(max(0,x0-pad),max(0,y0-pad),min(w,x1+pad),min(h,y1+pad))
    return result.crop(box),box

def normalize(im,size):
    if not size:return im
    # Los originales comparten formato y se normalizan mediante un ajuste proporcional.
    im=im.convert('RGBa'); im.thumbnail(size,Image.Resampling.LANCZOS); im=im.convert('RGBA')
    out=Image.new('RGBA',size);out.paste(im,((size[0]-im.width)//2,(size[1]-im.height)//2));return out

rows=[]
for rid,suffix,name,size in specs:
    files=list(src.glob(f'*{suffix}.jpg'));assert len(files)==1,(rid,files);f=files[0]
    original=originals/(rid+'-'+f.name);shutil.copy2(f,original)
    im=Image.open(original).convert('RGB'); rawsize=im.size
    if rid in ('A05','A11'):adapted=im.convert('RGBA');box=(0,0,*rawsize)
    else:adapted,box=isolate(im,rid=='A04',rid=='A12');adapted=normalize(adapted,size)
    adapted.save(master/f'{rid}-{name}.png',optimize=True)
    # ORA con original adaptado y capa de retoque editable, en resolución maestra.
    stack=ET.Element('image',w=str(adapted.width),h=str(adapted.height),name=rid,version='0.0.3');st=ET.SubElement(stack,'stack')
    with ZipFile(staging/f'{rid}.ora','w',ZIP_DEFLATED) as z:
        z.writestr('mimetype','image/openraster',compress_type=ZIP_STORED)
        for label,filename,layer in [('Retoque','data/retouch.png',Image.new('RGBA',adapted.size)),('Original adaptado','data/art.png',adapted)]:
            z.writestr(filename,encode(layer));ET.SubElement(st,'layer',name=label,src=filename,x='0',y='0',opacity='1.0',visibility='visible',**{'composite-op':'svg:src-over'})
        z.writestr('stack.xml',ET.tostring(stack,encoding='utf-8'));z.writestr('mergedimage.png',encode(adapted))
    rows.append({'id':rid,'name':name,'original':original.relative_to(root).as_posix(),'sourceSha256':sha(original),'sourceSize':rawsize,'crop':box,'master':f'maestros/{rid}-{name}.png','masterSize':adapted.size,'format':'PNG RGBA','alphaExtrema':adapted.getchannel('A').getextrema(),'pxo':f'maestros/{rid}.pxo','use': 'reserva de biblioteca' if rid=='A12' else 'cámara de recompensas','function':functions[int(rid[1:])-1],'consumers':None if rid=='A12' else 'rewardStage: ornamental' if rid in ('A10','A11') else 'masterCard: ornamentalRewardCard','transparency':'opaco' if rid in ('A05','A11') else 'RGBA real, transparencia total y parcial'})
    print(rid,rawsize,box,adapted.size,adapted.getchannel('A').getextrema(),flush=True)
(phase/'manifiesto.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8')
# Hoja de transparencia: fondo oscuro y claro, no una captura de juego.
sheet=Image.new('RGB',(960,1160),'#17131d');d=ImageDraw.Draw(sheet)
for i,r in enumerate(rows):
    x=i%3*320;y=i//3*290;d.text((x+10,y+5),r['id']+' '+r['name'],fill='#f0dfc0')
    im=Image.open(phase/r['master']);im.thumbnail((150,245),Image.Resampling.LANCZOS)
    for j,c in enumerate(('#17131d','#bdb8b5')):
        b=Image.new('RGB',(150,245),c);b.paste(im,((150-im.width)//2,(245-im.height)//2),im);sheet.paste(b,(x+6+j*155,y+28))
sheet.save(phase/'adaptacion-comparativa.png')
