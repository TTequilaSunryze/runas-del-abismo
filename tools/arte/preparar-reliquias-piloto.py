"""Recorte técnico de nueve fuentes aprobadas; no genera PXO. Guarda ORA para importar en Pixelorama."""
from pathlib import Path
from collections import deque
from zipfile import ZipFile, ZIP_DEFLATED
import io, json, re, hashlib, xml.etree.ElementTree as ET
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

root=Path(__file__).resolve().parents[2];out=root/'docs/arte/ART.REL.02.2'
inv=json.loads((out/'inventario-originales.json').read_text(encoding='utf-8'))
catalog=(root/'src/core/relicCatalog.ts').read_text(encoding='utf-8')
names=dict(re.findall(r'\["([CRL]\d+)\",\s*"([^"\n]+)"',catalog))
# Correspondencias por motivos verificados visualmente en las 28 láminas numeradas.
order={'C':[4,9,5,8,10,1,7,12,11,2,6,3],'R':[24,19,21,25,23,28,22,27,20,26],'L':[18,17,16,14,15]}
mapping=[]
for rarity,indices in order.items():
    for sheet,index in enumerate(indices,1):
        for quadrant in range(4):mapping.append({'id':f'{rarity}{(sheet-1)*4+quadrant+1:02d}','sheet':f'REL.{rarity}.{sheet:02d}','index':index,'quadrant':quadrant+1})
for q,id in enumerate(['C49','C50','L21','L22'],1):mapping.append({'id':id,'sheet':'REL.M.01','index':13,'quadrant':q})
assert len(mapping)==len(names)==112 and set(names)=={r['id'] for r in mapping}
for row in mapping:
    row.update(name=names[row['id']],original=inv[row['index']-1]['file'],source_sha256=inv[row['index']-1]['sha256'])
    im=Image.open(out/'originales'/row['original']).convert('RGB');w,h=im.size;q=row['quadrant']-1
    bounds=((q%2)*w//2,(q//2)*h//2,(q%2+1)*w//2,(q//2+1)*h//2)
    row.update(quadrantBounds=list(bounds),quadrantSha256=hashlib.sha256(im.crop(bounds).tobytes()).hexdigest(),status='auditado; pendiente de adaptación')
assert len({r['quadrantSha256'] for r in mapping})==112
(out/'manifiesto.json').write_text(json.dumps(sorted(mapping,key=lambda r:r['id']),ensure_ascii=False,indent=2),encoding='utf-8')
pilot=['C01','C20','C35','R01','R02','R25','L02','L04','L22'];pdir=out/'piloto';pdir.mkdir(exist_ok=True)

def flood(mask):
    h,w=mask.shape; visited=np.zeros((h,w),bool); queue=deque()
    for y,x in [(0,x) for x in range(w)]+[(h-1,x) for x in range(w)]+[(y,0) for y in range(h)]+[(y,w-1) for y in range(h)]:
        if mask[y,x] and not visited[y,x]:visited[y,x]=True;queue.append((y,x))
    while queue:
        y,x=queue.popleft()
        for ny,nx in ((y-1,x),(y+1,x),(y,x-1),(y,x+1)):
            if 0<=ny<h and 0<=nx<w and mask[ny,nx] and not visited[ny,nx]:visited[ny,nx]=True;queue.append((ny,nx))
    return visited

def png(im):
    b=io.BytesIO();im.save(b,format='PNG');return b.getvalue()

for id in pilot:
    r=next(x for x in mapping if x['id']==id);source=Image.open(out/'originales'/r['original']).convert('RGB');w,h=source.size;q=r['quadrant']-1
    crop=source.crop(((q%2)*w//2,(q//2)*h//2,(q%2+1)*w//2,(q//2+1)*h//2));crop.save(pdir/f'{id}-recorte.png')
    a=np.asarray(crop,dtype=np.int16);bg=np.median(np.concatenate([a[:24].reshape(-1,3),a[-24:].reshape(-1,3),a[:,:24].reshape(-1,3),a[:,-24:].reshape(-1,3)]),axis=0)
    # Sólo fondo conectado desde el exterior. Se conserva el negro del contorno, no se elimina por color global.
    diff=np.max(np.abs(a-bg),axis=2);near=diff<=(18 if id.startswith('L') else 15)
    outside=flood(near);foreground=~outside
    # Eliminar motas JPEG fuera de la silueta y conservar grupos conectados de luz.
    # Cerrar únicamente pequeños defectos de máscara (la imagen no se suaviza).
    fgimg=Image.fromarray(foreground.astype('uint8')*255).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3));foreground=np.asarray(fgimg)>0
    # Huecos visuales del anillo: seleccionar fondo local dentro del centro, no toda la imagen.
    holes={'C20':[[(204,312),(211,276),(231,247),(252,222),(278,211),(320,203),(321,230),(313,269),(288,304),(256,332),(226,347),(206,347)]],
           'C35':[[(192,204),(206,221),(230,248),(239,261),(224,283),(207,303),(192,325)],[(326,204),(310,225),(288,249),(278,263),(292,284),(311,306),(326,325)]]}
    if id in holes:
        shape=Image.new('1',crop.size);draw=ImageDraw.Draw(shape)
        for points in holes[id]:draw.polygon(points,fill=1)
        foreground&=~np.array(shape,dtype=bool)
    alpha=foreground.astype('uint8')*255
    if id in ('R25','L02','L04','L22'):
        # Descontaminar sólo la periferia mágica, no la masa central del objeto.
        yy,xx=np.indices(diff.shape);cy,cx=np.mean(np.where(foreground),axis=1)
        # El borde exterior de la aureola es luz tenue, no un disco opaco.
        radial=np.sqrt(((xx-cx)/1.0)**2+((yy-cy)/1.0)**2);extent=np.percentile(radial[foreground],96)
        edge=foreground&(radial>extent*.66)&(diff<72)
        levels=np.clip(np.ceil(diff/18)*64,64,255).astype('uint8');alpha[edge]=levels[edge]
        aa=alpha[edge,None].astype(float)/255
        a=a.copy();a[edge]=np.clip((a[edge]-bg*(1-aa))/aa,0,255).round().astype(np.int16)
    rgba=np.dstack([a.astype('uint8'),alpha]);rgba[~foreground]=0
    im=Image.fromarray(rgba,'RGBA');bounds=im.getbbox();assert bounds
    im=im.crop(bounds);target=im.resize(tuple(max(1,round(n*56/max(im.size))) for n in im.size),Image.Resampling.NEAREST)
    result=Image.new('RGBA',(64,64));result.paste(target,((64-target.width)//2,(64-target.height)//2));result.save(pdir/f'{id}-candidato.png')
    # Proyecto de intercambio con original adaptado editable y capa de corrección disponible.
    stack=ET.Element('image',w='64',h='64',name=id,version='0.0.3');st=ET.SubElement(stack,'stack')
    with ZipFile(pdir/f'{id}.ora','w',ZIP_DEFLATED) as z:
        z.writestr('mimetype','image/openraster')
        for name,src,layer in [('Retoque','data/retouch.png',Image.new('RGBA',(64,64))),('Reliquia','data/relic.png',result)]:
            z.writestr(src,png(layer));ET.SubElement(st,'layer',name=name,src=src,x='0',y='0',opacity='1.0',visibility='visible',**{'composite-op':'svg:src-over'})
        z.writestr('stack.xml',ET.tostring(stack,encoding='utf-8'));z.writestr('mergedimage.png',png(result))
    r['pilot']={'crop':list(bounds),'bg':bg.tolist(),'candidate':f'piloto/{id}-candidato.png','size':[64,64]}
    r['status']='candidato piloto'
sheet=Image.new('RGB',(960,9*160),'#1c1923');d=ImageDraw.Draw(sheet)
for i,id in enumerate(pilot):
    y=i*160;d.text((5,y+5),id+' '+names[id],fill='#f0dfc0');crop=Image.open(pdir/f'{id}-recorte.png');crop.thumbnail((138,138));sheet.paste(crop,(250,y+12));im=Image.open(pdir/f'{id}-candidato.png')
    for x,s in [(420,32),(480,64),(580,128)]:
        obj=im.resize((s,s),Image.Resampling.NEAREST);sheet.paste(obj,(x,y+20),obj)
    obj=im.resize((128,128),Image.Resampling.NEAREST);b=Image.new('RGB',(128,128),'#c3c0c3');b.paste(obj,(0,0),obj);sheet.paste(b,(800,y+20))
sheet.save(out/'piloto-comparativa.png')
(out/'manifiesto.json').write_text(json.dumps(sorted(mapping,key=lambda r:r['id']),ensure_ascii=False,indent=2),encoding='utf-8')
