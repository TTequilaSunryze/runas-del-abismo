"""Consolida únicamente exportaciones verificadas de los tres lotes y los nueve pilotos."""
from collections import Counter
from pathlib import Path
import hashlib, json, shutil
from PIL import Image, ImageDraw

root=Path(__file__).resolve().parents[2]
source=root/'docs/arte/ART.REL.02.2'; phase=root/'docs/arte/ART.REL.02.3'
manifest=source/'manifiesto.json'; rows=json.loads(manifest.read_text(encoding='utf-8'))
runtime=root/'public/relics'; runtime.mkdir(exist_ok=True)
def sha(path): return hashlib.sha256(path.read_bytes()).hexdigest()
verified={r['id']:r for lot in 'CRL' for r in json.loads((phase/f'verificacion-{lot}.json').read_text(encoding='utf-8'))}
assert len(verified)==103
assert Counter(row['id'][0] for row in rows)=={'C':50,'R':40,'L':22}
assert len({r['id'] for r in rows})==112
for r in rows:
    rid=r['id']; target=runtime/f'{rid}.png'
    assert sha(source/'originales'/r['original'])==r['source_sha256'],rid
    if rid in verified:
        v=verified[rid]; pxo=phase/'maestros'/f'{rid}.pxo'; png=phase/'intercambio'/'exportados'/f'{rid}.png'
        assert sha(pxo)==v['pxoSha256'] and sha(png)==v['pngSha256'],rid
        shutil.copy2(png,target)
    else:
        pxo=source/'piloto'/f'{rid}.pxo'; png=source/'piloto'/f'{rid}.png'; assert target.exists() and sha(target)==sha(png),rid
    with Image.open(target) as im: assert im.mode=='RGBA' and im.size==(64,64) and im.getchannel('A').getextrema()==(0,255),rid
    r['status']='definitivo validado; piloto aprobado' if rid not in verified else 'definitivo validado; adaptación masiva autorizada'
    r['final']={'pxo':pxo.relative_to(root).as_posix(),'runtime':target.relative_to(root).as_posix(),'pxoSha256':sha(pxo),'pngSha256':sha(target),'size':[64,64],'layers':['Reliquia','Retoque']}
assert len({r['final']['pngSha256'] for r in rows})==112
manifest.write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8')

# Comparativas auditables a escala exacta 32/64/128, con el original correspondiente.
for lot in 'CRL':
    group=[r for r in rows if r['id'].startswith(lot)]
    for page in range((len(group)+15)//16):
        subset=group[page*16:page*16+16]; sheet=Image.new('RGB',(1120,((len(subset)+3)//4)*256),'#17131d'); d=ImageDraw.Draw(sheet)
        for i,r in enumerate(subset):
            rid=r['id']; x=(i%4)*280;y=(i//4)*256
            d.text((x+4,y+3),rid+' '+r['name'][:31],fill='#f0dfc0')
            original=Image.open(source/'originales'/r['original']).crop(r['quadrantBounds']); original.thumbnail((82,82),Image.Resampling.NEAREST);sheet.paste(original,(x+4,y+20))
            im=Image.open(runtime/f'{rid}.png'); small=im.resize((32,32),Image.Resampling.NEAREST); large=im.resize((128,128),Image.Resampling.NEAREST)
            d.text((x+101,y+18),'32',fill='#aaa'); d.text((x+165,y+18),'64',fill='#aaa'); sheet.paste(small,(x+101,y+34),small);sheet.paste(im,(x+165,y+34),im)
            d.text((x+4,y+105),'128 · oscuro',fill='#aaa'); d.text((x+142,y+105),'128 · claro',fill='#aaa')
            sheet.paste(large,(x+4,y+122),large); light=Image.new('RGB',(128,128),'#c3c0c3'); light.paste(large,(0,0),large);sheet.paste(light,(x+142,y+122))
        sheet.save(phase/f'comparativa-{lot}-{page+1}.png')
print('112 correspondencias únicas, originales y pilotos intactos; PNG 64×64 RGBA y hojas comparativas.')
