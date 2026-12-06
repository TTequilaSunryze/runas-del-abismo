#!/usr/bin/env python3
"""ART.GLOBAL.02 — galería comparativa de recursos (montaje documental, no captura runtime).

Para cada pieza: original entregado (reducido), máster adaptado y recurso de ejecución
sobre fondo oscuro y claro, a su tamaño real de uso a 1280 × 720 y 1920 × 1080.
Uso: python3 -I tools/arte/galeria-art-global-02.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
PH = ROOT / 'docs/arte/ART.GLOBAL.02'
RT = ROOT / 'public/ui/ornamental-global'
OUT = PH / 'galeria'
OUT.mkdir(exist_ok=True)
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 18)
DARK, LIGHT, TXT = (21, 18, 28), (196, 190, 184), (240, 223, 192)


def thumb(im, box):
    im = im.convert('RGBA').copy()
    im.thumbnail(box, Image.LANCZOS)
    return im


def band(name, h, width, center=True):
    img = Image.open(RT / f'{name}.png').convert('RGBA')
    import json
    cut = json.loads((PH / 'manifiesto.json').read_text(encoding='utf-8'))['cortes'][name]
    k = h / img.height
    izq = img.crop((0, 0, cut['left'], img.height)); der = img.crop((img.width - cut['right'], 0, img.width, img.height))
    tile = img.crop((cut['left'], 0, cut['left'] + cut['tile'], img.height))
    sc = lambda p: p.resize((max(1, round(p.width * k)), h), Image.LANCZOS)
    izq, der, tile = sc(izq), sc(der), sc(tile)
    out = Image.new('RGBA', (width, h)); x = izq.width
    while x < width - der.width:
        out.alpha_composite(tile, (x, 0)); x += tile.width
    out.alpha_composite(izq, (0, 0)); out.alpha_composite(der, (width - der.width, 0))
    if center and (RT / f'{name}-centro.png').exists():
        c = sc(Image.open(RT / f'{name}-centro.png').convert('RGBA')); out.alpha_composite(c, ((width - c.width) // 2, 0))
    return out


rows = [
    ('B01 · banda superior', 'B01-banda-superior-original.jpg', 'B01-banda-superior.png', lambda: [band('banda', 34, 500)]),
    ('B02 · medallones (normal / hover / seleccionado)', 'B02a-medallon-normal-original.jpg', 'B02a-medallon-normal.png',
     lambda: [Image.open(RT / f'medallon-{s}.png').convert('RGBA').resize((n, n), Image.LANCZOS) for n in (48, 64) for s in ('normal', 'hover', 'seleccionado')]),
    ('B04 · vida y escudo', 'B04a-vida-marco-original.jpg', 'B04a-vida-marco.png', lambda: [band('vida-marco', 26, 214), band('vida-marco', 36, 296)]),
    ('B05 · volumen', 'B05a-volumen-pista-original.jpg', 'B05a-volumen-pista.png',
     lambda: [band('volumen-pista', 16, 112, False), band('volumen-pista', 22, 154, False), thumb(Image.open(RT / 'volumen-tirador.png'), (40, 40))]),
    ('B06 · panel de consulta', 'B06-panel-consulta-original.jpg', 'B06-panel-consulta.png', lambda: [thumb(Image.open(RT / 'panel-consulta.png'), (112, 75))]),
    ('B07 · iconos de navegación', 'B07-iconos-navegacion-original.jpg', 'B07-iconos-navegacion.png',
     lambda: [Image.open(RT / f'icono-{n}.png').convert('RGBA').resize((48, 48), Image.LANCZOS) for n in ('sonido', 'silencio', 'acercar', 'alejar', 'centrar', 'recorrido', 'ayuda', 'runas')]),
    ('B08 · cartela de avisos', 'B08-cartela-aviso-original.jpg', 'B08-cartela-aviso.png', lambda: [band('aviso', 56, 420)]),
    ('B10 · separador vertical', 'B10-separador-vertical-original.jpg', 'B10-separador-vertical.png',
     lambda: [Image.open(RT / 'separador-vertical.png').convert('RGBA').resize((10, 38), Image.LANCZOS), Image.open(RT / 'separador-vertical.png').convert('RGBA').resize((14, 53), Image.LANCZOS)]),
]
W = 1500
sheet = Image.new('RGB', (W, 60 + len(rows) * 230), DARK)
d = ImageDraw.Draw(sheet)
d.text((16, 14), 'ART.GLOBAL.02 · original entregado → máster adaptado → ejecución a tamaño real (fondo oscuro y claro). Montaje documental.', font=F, fill=TXT)
for i, (title, orig, master, uses) in enumerate(rows):
    y = 50 + i * 230
    d.text((16, y), title, font=FB, fill=(212, 164, 94))
    o = thumb(Image.open(PH / 'originales' / orig), (300, 170)); sheet.paste(o.convert('RGB'), (16, y + 30))
    m = thumb(Image.open(PH / 'maestros' / master), (300, 170))
    for j, bg in enumerate((DARK, LIGHT)):
        cell = Image.new('RGBA', (300, 170), bg + (255,)); cell.alpha_composite(m, ((300 - m.width) // 2, (170 - m.height) // 2))
        sheet.paste(cell.convert('RGB'), (330 + j * 310, y + 30))
    x = 960
    for j, bg in enumerate((DARK, LIGHT)):
        cell = Image.new('RGBA', (520, 80), bg + (255,)); cx = 6
        for u in uses():
            if cx + u.width > 520:
                break
            cell.alpha_composite(u, (cx, (80 - u.height) // 2)); cx += u.width + 8
        sheet.paste(cell.convert('RGB'), (x - 0, y + 30 + j * 90))
sheet.save(OUT / 'comparativa-recursos.png', optimize=True)
print('ok', sheet.size)
