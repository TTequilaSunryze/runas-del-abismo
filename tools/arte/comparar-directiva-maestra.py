"""Comparativas documentales de originales y capturas reales; no son mockups."""
from pathlib import Path
from PIL import Image, ImageDraw

root=Path(__file__).resolve().parents[2];out=root/'docs/evidencia/ART.REW.02';art=root/'docs/arte/ART.REL.05.3'
for w in (1280,1920):
    for kind,new in [('altar','altar-seleccionado'),('spell','spell-3'),('up','up-3')]:
        left=Image.open(out/f'antes-{kind}-{w}.png').convert('RGB');right=Image.open(out/f'{new}-{w}.png').convert('RGB');assert left.size==right.size
        im=Image.new('RGB',(w*2+16,left.height+42),'#15121a');d=ImageDraw.Draw(im);d.text((12,14),'Antes: ART.RUN.01 / ART.UI.08.5',fill='#ead5ae');d.text((w+28,14),'Despues: Directiva maestra',fill='#ead5ae');im.paste(left,(0,42));im.paste(right,(w+16,42));im.save(out/f'comparativa-{kind}-{w}.jpg',quality=92)

sheet=Image.new('RGB',(1152,630),'#17131d');d=ImageDraw.Draw(sheet)
for j,(rid,name) in enumerate([('A14','fondo-biblioteca-abismo'),('A15','medallon-hechizo'),('A16','resplandor-medallon')]):
    original=Image.open(art/'originales'/f'{rid}-{name}.jpg').convert('RGB');adapted=Image.open(art/'maestros'/f'{rid}-{name}.png').convert('RGBA');x=j*384
    d.text((x+10,10),rid+' original',fill='#f0dfc0');original.thumbnail((356,266));sheet.paste(original,(x+(384-original.width)//2,32+(266-original.height)//2))
    d.text((x+10,312),rid+' PNG exportado de Pixelorama',fill='#f0dfc0');adapted.thumbnail((356,288));b=Image.new('RGBA',(356,288),'#b2aea7');b.alpha_composite(adapted,((356-adapted.width)//2,(288-adapted.height)//2));sheet.paste(b.convert('RGB'),(x+14,330))
sheet.save(out/'comparativa-recursos.jpg',quality=94)
