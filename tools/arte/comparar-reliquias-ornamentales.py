"""Comparativa documental de capturas runtime reales: ART.REL.02.3 frente a ART.REL.05."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).resolve().parents[2];before=root/'docs/evidencia/ART.REL.02.3';after=root/'docs/evidencia/ART.REL.05'
for width in (1280,1920):
    old=Image.open(before/f'recompensas-comunes-finales-{width}.png').convert('RGB');new=Image.open(after/f'comunes-{width}.png').convert('RGB');assert old.size==new.size
    w,h=old.size;s=Image.new('RGB',(w*2,h+46),'#15121c');d=ImageDraw.Draw(s)
    try: font=ImageFont.truetype('arial.ttf',24)
    except OSError:font=ImageFont.load_default(size=24)
    d.text((24,10),'ANTES — ART.REL.02.3 · captura real',font=font,fill='#f0dfc0');d.text((w+24,10),'DESPUÉS — ART.REL.05 · captura real',font=font,fill='#f0dfc0')
    s.paste(old,(0,46));s.paste(new,(w,46));s.save(after/f'comparativa-antes-despues-{width}.jpg',quality=92,optimize=True)
