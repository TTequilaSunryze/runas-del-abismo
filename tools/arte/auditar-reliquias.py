"""Conserva las láminas originales y genera una hoja de auditoría numerada."""
from pathlib import Path
from zipfile import ZipFile
from PIL import Image, ImageDraw
import hashlib, json, io, os

root=Path(__file__).resolve().parents[2]
out=root/'docs/arte/ART.REL.02.2'
originals=out/'originales';originals.mkdir(parents=True,exist_ok=True)
archive=Path(os.environ.get('RELIC_ZIP',str(Path.home()/'Downloads/Reliquias.zip')))
inventory=[]
with ZipFile(archive) as z:
    entries=[i for i in z.infolist() if not i.is_dir()]
    assert len(entries)==28
    for i,entry in enumerate(entries,1):
        data=z.read(entry);im=Image.open(io.BytesIO(data));name=Path(entry.filename).name
        dest=originals/f'{i:02d}-{name}'
        if dest.exists(): assert dest.read_bytes()==data
        else: dest.write_bytes(data)
        inventory.append({'index':i,'original':entry.filename,'file':dest.name,'sha256':hashlib.sha256(data).hexdigest(),'size':list(im.size),'format':im.format})
assert len({x['sha256'] for x in inventory})==28
(out/'inventario-originales.json').write_text(json.dumps(inventory,ensure_ascii=False,indent=2),encoding='utf-8')
for page in range(2):
    subset=inventory[page*14:page*14+14];sheet=Image.new('RGB',(1400,4*352),'#17131d');d=ImageDraw.Draw(sheet)
    for n,item in enumerate(subset):
        x=(n%4)*350;y=(n//4)*352;im=Image.open(originals/item['file']);im.thumbnail((340,326),Image.Resampling.NEAREST)
        sheet.paste(im,(x+(350-im.width)//2,y+20));d.text((x+10,y+2),f"{item['index']:02d} · {item['size'][0]}x{item['size'][1]}",fill='white')
    sheet.save(out/f'auditoria-{page+1}.png')
