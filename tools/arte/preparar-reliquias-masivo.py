"""Preparación técnica del lote autorizado, usando el manifiesto auditado. No escribe PXO."""
from pathlib import Path
from collections import deque
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
import argparse, io, json, hashlib, xml.etree.ElementTree as ET
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT=Path(__file__).resolve().parents[2]
SOURCE=ROOT/'docs/arte/ART.REL.02.2'; OUT=ROOT/'docs/arte/ART.REL.02.3'
PILOT={'C01','C20','C35','R01','R02','R25','L02','L04','L22'}
MANIFEST=json.loads((SOURCE/'manifiesto.json').read_text(encoding='utf-8'))
PARSER=argparse.ArgumentParser(description=__doc__);PARSER.add_argument('lot',choices='CRL');PARSER.add_argument('--ids',nargs='*');args=PARSER.parse_args()
STAGING=OUT/'intercambio'/args.lot;STAGING.mkdir(parents=True,exist_ok=True)
OVERRIDE=OUT/'mascaras.json'; overrides=json.loads(OVERRIDE.read_text(encoding='utf-8')) if OVERRIDE.exists() else {}

def flood(mask, seeds=None):
    # Flood fill binario 4-conexo; no aplica ningún cambio RGB a la imagen.
    h,w=mask.shape; im=Image.fromarray(np.where(mask,255,0).astype('uint8'),'L').copy()
    if seeds is None: seeds=[(x,0) for x in range(w)]+[(x,h-1) for x in range(w)]+[(0,y) for y in range(h)]+[(w-1,y) for y in range(h)]
    for x,y in seeds:
        if 0<=x<w and 0<=y<h and im.getpixel((x,y))==255:ImageDraw.floodfill(im,(x,y),128)
    return np.asarray(im)==128

def polygon(size,polys):
    mask=Image.new('1',size);d=ImageDraw.Draw(mask)
    for poly in polys:d.polygon([tuple(p) for p in poly],fill=1)
    return np.asarray(mask,dtype=bool)

def png(im):
    b=io.BytesIO();im.save(b,format='PNG');return b.getvalue()

def candidate(r):
    rid=r['id'];p=SOURCE/'originales'/r['original'];assert hashlib.sha256(p.read_bytes()).hexdigest()==r['source_sha256']
    im=Image.open(p).convert('RGB');crop=im.crop(r['quadrantBounds']);assert hashlib.sha256(crop.tobytes()).hexdigest()==r['quadrantSha256']
    a=np.asarray(crop,dtype=np.int16);bg=np.median(np.concatenate([a[:24].reshape(-1,3),a[-24:].reshape(-1,3),a[:,:24].reshape(-1,3),a[:,-24:].reshape(-1,3)]),axis=0)
    opt=overrides.get(rid,{});diff=np.max(np.abs(a-bg),axis=2);near=diff<=opt.get('threshold',18 if rid.startswith('L') else 15)
    fg=~flood(near);fg=np.asarray(Image.fromarray(fg.astype('uint8')*255).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3)))>0
    if opt.get('keep'):fg&=polygon(crop.size,opt['keep'])
    if opt.get('force'):fg|=polygon(crop.size,opt['force'])
    if opt.get('holes'):fg&=~polygon(crop.size,opt['holes'])
    if opt.get('holeSeeds'):fg&=~flood(near,opt['holeSeeds'])
    # Dos comunes de la lámina mixta: retirar sólo residuos cromáticos de sus auras,
    # después de delimitar manualmente el objeto; el hueso/madera y negro se conservan.
    if rid in ('C49','C50'):
        red,green,blue=a.transpose(2,0,1)
        if rid=='C49':fg&=~((red-green>25)&(blue-green>12))
        else:fg&=~((blue-red>13)|(green-red>16))
    # Evitar contaminación de auras en periférica; conservar el material sólido en el centro.
    alpha=fg.astype('uint8')*255
    if opt.get('aura',rid.startswith(('R','L')) and rid not in ['R03','R04','R05','R06','R07']):
        yy,xx=np.indices(diff.shape);cy,cx=np.mean(np.where(fg),axis=1);radial=np.sqrt((xx-cx)**2+(yy-cy)**2);extent=np.percentile(radial[fg],96)
        edge=fg&(radial>extent*opt.get('auraCore',.66))&(diff<72)
        levels=np.clip(np.ceil(diff/18)*64,64,255).astype('uint8');alpha[edge]=levels[edge];aa=alpha[edge,None].astype(float)/255
        a=a.copy();a[edge]=np.clip((a[edge]-bg*(1-aa))/aa,0,255).round().astype(np.int16)
    rgba=np.dstack([a.astype('uint8'),alpha]);rgba[~fg]=0
    cut=Image.fromarray(rgba,'RGBA');bounds=cut.getbbox();assert bounds,rid
    cut=cut.crop(bounds);target=cut.resize(tuple(max(1,round(n*56/max(cut.size))) for n in cut.size),Image.Resampling.NEAREST)
    result=Image.new('RGBA',(64,64));result.paste(target,((64-target.width)//2,(64-target.height)//2));result.save(STAGING/f'{rid}-candidato.png')
    stack=ET.Element('image',w='64',h='64',name=rid,version='0.0.3');st=ET.SubElement(stack,'stack')
    with ZipFile(STAGING/f'{rid}.ora','w',ZIP_DEFLATED) as z:
        z.writestr('mimetype','image/openraster',compress_type=ZIP_STORED)
        for name,src,layer in [('Retoque','data/retouch.png',Image.new('RGBA',(64,64))),('Reliquia','data/relic.png',result)]:
            z.writestr(src,png(layer));ET.SubElement(st,'layer',name=name,src=src,x='0',y='0',opacity='1.0',visibility='visible',**{'composite-op':'svg:src-over'})
        z.writestr('stack.xml',ET.tostring(stack,encoding='utf-8'));z.writestr('mergedimage.png',png(result))
    return {'id':rid,'source':r['original'],'quadrant':r['quadrant'],'bounds':list(bounds),'bg':bg.tolist(),'candidateSha256':hashlib.sha256(result.tobytes()).hexdigest(),'mask':opt}

rows=[r for r in MANIFEST if r['id'].startswith(args.lot) and r['id'] not in PILOT and (not args.ids or r['id'] in args.ids)]
records={}
recordfile=STAGING/'preparacion.json'
if recordfile.exists():records={r['id']:r for r in json.loads(recordfile.read_text(encoding='utf-8'))}
for r in rows:records[r['id']]=candidate(r)
recordfile.write_text(json.dumps(list(records.values()),ensure_ascii=False,indent=2),encoding='utf-8')

# Una hoja de control por cada grupo de 16. Original, 32, 64, 128 y fondo claro.
allrows=[r for r in MANIFEST if r['id'].startswith(args.lot)]
for page in range((len(allrows)+15)//16):
    subset=allrows[page*16:page*16+16];sheet=Image.new('RGB',(1024,((len(subset)+3)//4)*234),'#17131d');d=ImageDraw.Draw(sheet)
    for i,r in enumerate(subset):
        rid=r['id'];x=(i%4)*256;y=(i//4)*234
        d.text((x+4,y+3),rid+' '+r['name'][:29],fill='#f0dfc0')
        src=Image.open(SOURCE/'originales'/r['original']).crop(r['quadrantBounds']);src.thumbnail((82,82),Image.Resampling.NEAREST);sheet.paste(src,(x+4,y+22))
        p=SOURCE/'piloto'/f'{rid}.png' if rid in PILOT else STAGING/f'{rid}-candidato.png'
        if not p.exists():continue
        im=Image.open(p).convert('RGBA');sheet.paste(im.resize((32,32),Image.Resampling.NEAREST),(x+119,y+21),im.resize((32,32),Image.Resampling.NEAREST));sheet.paste(im,(x+157,y+21),im)
        obj=im.resize((128,128),Image.Resampling.NEAREST);sheet.paste(obj,(x+4,y+103),obj)
        light=im.resize((96,96),Image.Resampling.NEAREST);bg=Image.new('RGB',(96,96),'#c3c0c3');bg.paste(light,(0,0),light);sheet.paste(bg,(x+146,y+118))
    sheet.save(OUT/f'revision-{args.lot}-{page+1}.png')
print(f'{args.lot}: {len(records)} candidatos ORA (no PXO), {len(allrows)} iconos en hojas de revisión.')
