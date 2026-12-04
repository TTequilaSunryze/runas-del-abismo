"""Separación no destructiva del máster EVC.001. ORA/ASE son formatos de intercambio, no PXO.

Las máscaras se delimitaron sobre el PNG de 640×360. Los fotogramas reutilizan
los píxeles extraídos; no se dibujan ilustraciones nuevas.
"""
from pathlib import Path
import io, json, math, struct, zipfile, zlib, hashlib
import xml.etree.ElementTree as ET
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'docs/arte/ART.EVT.02.01'
SRC = OUT / 'EVC.001-original.jpg'
SIZE = (640, 360)
source = Image.open(SRC).convert('RGBA').crop((5, 0, 1371, 768)).resize(SIZE, Image.Resampling.NEAREST)
a = np.array(source)
rgb = a[:, :, :3].astype(int)
R, G, B = rgb.transpose(2, 0, 1)
cyan = (G-R > 16) & (B-R > 10) & (G > 74)
gold = (R > 125) & (R-G > 20) & (G-B > 18)

def polygon(points):
    im = Image.new('1', SIZE); ImageDraw.Draw(im).polygon(points, fill=1)
    return np.array(im, dtype=bool)

def box(x0,y0,x1,y1):
    mask = np.zeros((360,640),bool); mask[y0:y1,x0:x1]=True; return mask

def region(mask, rects):
    result=np.zeros_like(mask)
    for rect in rects: result |= box(*rect)
    return mask & result

def rgba(mask, pixels=a):
    data=pixels.copy(); data[~mask]=0; return Image.fromarray(data,'RGBA')

def png(im):
    b=io.BytesIO(); im.save(b,format='PNG'); return b.getvalue()

# Recortes semánticos sobre las zonas reales, en coordenadas 640×360.
torch=region(gold,[(270,119,283,144)])
candles=region(gold,[(3,200,9,214),(10,192,17,207),(236,205,242,218),(242,198,249,210)])
jets=cyan & (polygon([(37,151),(43,151),(24,166),(15,188),(13,235),(9,235),(10,185),(20,163)]) |
             polygon([(76,151),(86,151),(85,256),(76,256)]) |
             polygon([(162,151),(169,151),(171,257),(163,257)]) |
             polygon([(191,147),(199,152),(209,166),(215,194),(216,238),(208,238),(208,193),(201,165)]))
ripples=region(cyan,[(0,239,38,254),(64,253,99,270),(143,253,183,270),(194,235,222,249),(39,251,57,264),(117,261,135,273),(219,238,238,253)])
runes=region(cyan,[(114,61,163,148),(106,88,124,170),(43,227,198,247),(93,300,261,329)])
minerals=region(cyan,[(39,250,57,264),(117,260,134,274),(219,237,239,253)])
ripples &= ~minerals
masks={'FX.01':torch,'FX.02':candles,'FX.08':ripples,'FX.09':jets,'FX.10':runes,'FX.11':minerals}
occupied=np.zeros_like(torch)
for key,m in masks.items(): masks[key]=m & ~occupied; occupied |= masks[key]

# Restauración local: vecino del mismo plano (sin suavizado) en el entorno inmediato.
# No se borra arquitectura ni se alteran píxeles fuera de las máscaras.
base=a.copy()
for y,x in zip(*np.where(occupied)):
    best=None
    for radius in range(1,13):
        candidates=[]
        for dy in range(-radius,radius+1):
            for dx in (-radius,radius) if abs(dy)!=radius else range(-radius,radius+1):
                yy,xx=y+dy,x+dx
                if 0<=yy<360 and 0<=xx<640 and not occupied[yy,xx]:
                    # Favorecer píxeles próximos horizontalmente (chorros verticales).
                    candidates.append((dx*dx+dy*dy*1.35, yy,xx))
        if candidates: best=min(candidates); break
    if best: base[y,x]=a[best[1],best[2]]

water=polygon([(0,219),(36,218),(201,218),(245,224),(271,235),(278,247),(261,262),(205,273),(93,276),(0,263)])
structure=polygon([(0,219),(33,211),(38,163),(54,145),(69,60),(93,45),(153,46),(170,58),(175,140),(197,151),(211,212),(255,220),(283,233),(296,254),(322,280),(348,307),(350,359),(0,359)]) & ~water
ambient=box(0,0,640,360) & ((R>G+13)&(G>B+7)) & box(240,95,320,174) & ~occupied & ~structure & ~water
arch=~(structure|water|ambient)
layers=[('01 - Arquitectura y fondo',rgba(arch,base)),('02 - Estructura de la fuente',rgba(structure,base)),('03 - Superficie del agua',rgba(water,base)),('04 - Chorros de agua',rgba(masks['FX.09'])),('05 - Ondas y salpicaduras',rgba(masks['FX.08'])),('06 - Antorchas',rgba(masks['FX.01'])),('07 - Velas',rgba(masks['FX.02'])),('08 - Runas luminosas',rgba(masks['FX.10'])),('09 - Minerales',rgba(masks['FX.11'])),('10 - Iluminacion ambiental',rgba(ambient,base))]
merged=Image.new('RGBA',SIZE)
for _,im in layers: merged=Image.alpha_composite(merged,im)
assert np.array_equal(np.array(merged),a), 'La separación debe reproducir el original reducido'
stack=ET.Element('image',w='640',h='360',name='EVC.001 - La fuente olvidada',version='0.0.3'); st=ET.SubElement(stack,'stack')
with zipfile.ZipFile(OUT/'EVC.001-intercambio.ora','w',zipfile.ZIP_DEFLATED) as z:
    z.writestr('mimetype','image/openraster',compress_type=zipfile.ZIP_STORED)
    for i,(name,im) in reversed(list(enumerate(layers))):
        src=f'data/layer{i}.png';z.writestr(src,png(im));ET.SubElement(st,'layer',name=name,src=src,x='0',y='0',opacity='1.0',visibility='visible',**{'composite-op':'svg:src-over'})
    z.writestr('stack.xml',ET.tostring(stack,encoding='utf-8'));z.writestr('mergedimage.png',png(merged))
Image.fromarray(base,'RGBA').save(OUT/'EVC.001-fondo-candidato.png')
with zipfile.ZipFile(OUT/'EVC.001-intercambio.ora') as original, zipfile.ZipFile(OUT/'EVC.001-fondo-intercambio.ora','w',zipfile.ZIP_DEFLATED) as clean:
    for member in original.namelist():
        value=original.read(member)
        if member=='stack.xml':
            tree=ET.fromstring(value)
            for layer in tree.find('stack'):
                if 4<=int(layer.attrib['name'][:2])<=9: layer.set('visibility','hidden')
            value=ET.tostring(tree,encoding='utf-8')
        elif member=='mergedimage.png': value=png(Image.fromarray(base,'RGBA'))
        clean.writestr(member,value,compress_type=zipfile.ZIP_STORED if member=='mimetype' else zipfile.ZIP_DEFLATED)

def chunk(kind,payload): return struct.pack('<IH',len(payload)+6,kind)+payload
def ase(path,frames,fps,name):
    # Formato Aseprite documentado, importable por Pixelorama; no se escribe un PXO.
    w,h=frames[0].size; ms=round(1000/fps); body=[]
    for i,im in enumerate(frames):
        chunks=[]
        if i==0:
            text=name.encode();chunks.append(chunk(0x2004,struct.pack('<HHHHHHB',1,0,0,0,0,0,255)+b'\0'*3+struct.pack('<H',len(text))+text))
        cel=struct.pack('<HhhBH',0,0,0,255,2)+b'\0'*7+struct.pack('<HH',w,h)+zlib.compress(im.tobytes())
        chunks.append(chunk(0x2005,cel));content=b''.join(chunks)
        body.append(struct.pack('<IHHH',len(content)+16,0xF1FA,len(chunks),ms)+b'\0'*6+content)
    data=b''.join(body)
    header=struct.pack('<IHHHHHIH',128+len(data),0xA5E0,len(frames),w,h,32,1,ms)+b'\0'*8+bytes([0])+b'\0'*3+struct.pack('<HBB',0,1,1)
    path.write_bytes(header.ljust(128,b'\0')+data)

params={'FX.01':(8,10),'FX.02':(6,8),'FX.08':(8,10),'FX.09':(8,12),'FX.10':(8,6),'FX.11':(6,6)}
manifest={'id':'EVC.001','size':list(SIZE),'source_sha256':hashlib.sha256(SRC.read_bytes()).hexdigest(),'source_size':[1376,768],'crop':[5,0,1371,768],'effects':[]}
for key,mask in masks.items():
    sprite=rgba(mask); bounds=sprite.getbbox(); assert bounds,key
    x0,y0,x1,y1=bounds; sprite=sprite.crop(bounds); n,fps=params[key]; frames=[]
    arr=np.array(sprite); active=arr[:,:,3]>0
    for i in range(n):
        phase=2*math.pi*i/n; frame=arr.copy()
        # Intensidad periódica y desplazamiento discreto de reflejos, manteniendo anclaje.
        yy,xx=np.indices(active.shape)
        if key in ('FX.01','FX.02'):
            wave=.9+.1*np.cos(phase+yy*.47); wave+=.06*np.sin(phase*2+xx*.5)
        elif key=='FX.09': wave=.91+.12*np.cos(phase+yy*.62+xx*.13)
        elif key=='FX.08': wave=.87+.16*np.cos(phase+xx*.34+yy*.28)
        else: wave=.90+.14*np.cos(phase+xx*.11+yy*.12)
        frame[:,:,:3][active]=np.clip(np.round(arr[:,:,:3][active]*wave[active,None]),0,255).astype('uint8')
        frames.append(Image.fromarray(frame,'RGBA'))
    w,h=sprite.size; sheet=Image.new('RGBA',(w*n,h))
    for i,im in enumerate(frames): sheet.paste(im,(i*w,0))
    sheet.save(OUT/f'{key}-candidato.png');ase(OUT/f'{key}-intercambio.ase',frames,fps,key)
    manifest['effects'].append({'id':key,'file':f'{key}-candidato.png','frameWidth':w,'frameHeight':h,'frames':n,'fps':fps,'x':x0,'y':y0,'scale':1,'speed':1,'opacity':1,'intensity':1,'order':list(params).index(key),'initialFrame':0,'enabled':True})
(OUT/'manifiesto.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
print('Separación exacta; candidatos y formatos de intercambio:', [(e['id'],e['frameWidth'],e['frameHeight']) for e in manifest['effects']])
