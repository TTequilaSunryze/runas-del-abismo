#!/usr/bin/env python3
"""ART.GLOBAL.01 — Galería visual de recursos reutilizables (montaje documental).

Lee `inventario.json` y los PNG/WebP publicados; compone hojas de contacto por
familia en `galeria/`. Los recursos pixel art se amplían por vecino más cercano
a escala entera; la biblioteca ornamental se reduce proporcionalmente (es de alta
resolución). Las hojas son montajes de revisión, NO capturas runtime ni recursos
del juego. No modifica ningún archivo publicado.

Uso (desde la raíz del repositorio):
    python3 -I docs/arte/ART.GLOBAL.01/galeria.py
"""
from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[3]
HERE = Path(__file__).resolve().parent
OUT = HERE / 'galeria'
BG = (21, 18, 28)          # #15121C, paleta base ART.001
CELL_BG = (37, 32, 43)     # #25202B
CHECK = (48, 42, 56)
TEXT = (240, 223, 192)     # #F0DFC0
SUB = (212, 164, 94)       # #D4A45E
DIM = (160, 150, 140)
COLORS = {'R': (122, 190, 132), 'A': (226, 186, 96), 'O': (186, 110, 110), 'C': (120, 160, 220)}


def font(size: int, bold: bool = False) -> ImageFont.ImageFont:
    for name in ('DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf',):
        for base in ('/usr/share/fonts/truetype/dejavu', '/usr/share/fonts/dejavu'):
            p = Path(base) / name
            if p.exists():
                return ImageFont.truetype(str(p), size)
    return ImageFont.load_default()


F_TITLE, F_LABEL, F_SMALL = font(26, True), font(14, True), font(12)


def checker(w: int, h: int, step: int = 8) -> Image.Image:
    im = Image.new('RGB', (w, h), CELL_BG)
    d = ImageDraw.Draw(im)
    for y in range(0, h, step):
        for x in range((y // step) % 2 * step, w, step * 2):
            d.rectangle([x, y, x + step - 1, y + step - 1], fill=CHECK)
    return im


def fit(src: Image.Image, box: int, pixel: bool) -> Image.Image:
    """Pixel art: mayor escala entera que cabe (vecino más cercano). Ornamental: reducción proporcional."""
    w, h = src.size
    if pixel:
        k = max(1, min(box // w, box // h))
        if k * w > box or k * h > box:  # más grande que la celda: reducción entera aproximada
            k = 1
            while (w // k > box or h // k > box):
                k += 1
            return src.resize((max(1, w // k), max(1, h // k)), Image.NEAREST)
        return src.resize((w * k, h * k), Image.NEAREST)
    r = min(box / w, box / h, 1.0)
    return src.resize((max(1, round(w * r)), max(1, round(h * r))), Image.LANCZOS)


def sheet(title: str, note: str, items: list[dict], box: int, cols: int, pixel: bool, name: str) -> None:
    pad, label_h = 14, 54
    cw, ch = box + pad * 2, box + pad * 2 + label_h
    rows = (len(items) + cols - 1) // cols
    W, H = cols * cw + pad * 2, rows * ch + 96
    im = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(im)
    d.text((pad, 14), title, font=F_TITLE, fill=SUB)
    d.text((pad, 50), note, font=F_SMALL, fill=DIM)
    d.text((pad, 68), 'Montaje documental ART.GLOBAL.01 — no es captura runtime ni recurso del juego.', font=F_SMALL, fill=DIM)
    for n, it in enumerate(items):
        x0, y0 = pad + (n % cols) * cw, 96 + (n // cols) * ch
        im.paste(checker(box, box), (x0 + pad, y0 + pad))
        src = Image.open(ROOT / it['ruta']).convert('RGBA')
        th = fit(src, box, pixel)
        cell = Image.new('RGBA', (box, box), (0, 0, 0, 0))
        cell.alpha_composite(th, ((box - th.width) // 2, (box - th.height) // 2))
        base = im.crop((x0 + pad, y0 + pad, x0 + pad + box, y0 + pad + box)).convert('RGBA')
        base.alpha_composite(cell)
        im.paste(base.convert('RGB'), (x0 + pad, y0 + pad))
        label = it.get('etiqueta') or Path(it['ruta']).stem
        cls = it['clasificacion']
        d.rectangle([x0 + pad, y0 + pad + box + 6, x0 + pad + 18, y0 + pad + box + 24], fill=COLORS[cls])
        d.text((x0 + pad + 5, y0 + pad + box + 7), cls, font=F_LABEL, fill=BG)
        d.text((x0 + pad + 24, y0 + pad + box + 7), label[:max(8, (box + 2 * pad - 30) // 9)], font=F_LABEL, fill=TEXT)
        meta = f"{it.get('ancho')}×{it.get('alto')} · {it.get('transparencia', '')}"
        d.text((x0 + pad, y0 + pad + box + 28), meta[:max(10, (box + 2 * pad) // 7)], font=F_SMALL, fill=DIM)
    OUT.mkdir(exist_ok=True)
    im.save(OUT / f'{name}.png', optimize=True)
    print(name, len(items))


def main() -> None:
    inv = [r for r in json.loads((HERE / 'inventario.json').read_text(encoding='utf-8')) if r['tipo'] == 'publicado']
    by = {r['ruta']: r for r in inv}

    def pick(prefix: str, only: set[str] | None = None, exclude: tuple[str, ...] = ()) -> list[dict]:
        out = [r for r in inv if r['ruta'].startswith(prefix) and 'ancho' in r and not r['ruta'].endswith(exclude)]
        return [r for r in out if only is None or Path(r['ruta']).stem in only]

    ornamental_ids = {'marco-comun': 'A01 marco común', 'marco-raro': 'A02 marco raro', 'marco-legendario': 'A03 marco legendario',
                      'resplandor': 'A04 resplandor', 'textura': 'A05 textura', 'circulo-comun': 'A06 círculo común',
                      'circulo-raro': 'A07 círculo raro', 'circulo-legendario': 'A08 círculo legendario',
                      'separador': 'A09 separador', 'encabezado': 'A10 encabezado', 'fondo': 'A11 fondo reliquias',
                      'placa-rareza': 'A12 placa (reserva)', 'fondo-santuario-arcano': 'A13 santuario arcano',
                      'fondo-biblioteca-abismo': 'A14 biblioteca abismo', 'medallon-hechizo': 'A15 medallón',
                      'resplandor-medallon': 'A16 medallón iluminado'}
    orn = pick('public/ui/rewards-ornamental/')
    for r in orn:
        r['etiqueta'] = ornamental_ids.get(Path(r['ruta']).stem, Path(r['ruta']).stem)
    orn.sort(key=lambda r: r['etiqueta'])
    sheet('Biblioteca ornamental A01–A16 (referencia de la dirección híbrida)',
          'public/ui/rewards-ornamental · alta resolución, reducida proporcionalmente para la hoja.', orn, 220, 4, False, '01-ornamental')

    mapa = pick('public/map/')
    mapa.sort(key=lambda r: (r['clasificacion'], r['ruta']))
    sheet('Mapa de expedición: escenario, dioramas, efectos y paneles',
          'public/map · R vigente, A requiere adaptación, O retirado (se conserva).', mapa, 200, 5, False, '02-mapa')

    pixel_ui = pick('public/ui/art-ui-02-1/') + [by[p] for p in by if p.startswith('public/ui/art-ui-02/') and by[p]['clasificacion'] == 'A']
    pixel_ui = [r for r in pixel_ui if 'ancho' in r]
    sheet('Biblioteca pixel ART.UI.02.1 y piezas vigentes de ART.UI.02',
          'Escala entera por vecino más cercano. Vigentes en pantallas pixel; su uso en interfaces ornamentales requiere adaptación.',
          pixel_ui, 120, 8, True, '03-interfaz-pixel')

    hud = [r for r in inv if r['ruta'].startswith('public/icons/') and r['ruta'].count('/') == 2
           and r['categoria'] in {'Iconos de navegación', 'Indicadores de recursos', 'Barras de vida y escudo'} and 'ancho' in r]
    hud.sort(key=lambda r: (r['categoria'], r['ruta']))
    sheet('Iconos de navegación, recursos, vida y escudo', 'public/icons · pixel art, escala entera por vecino más cercano.',
          hud, 96, 10, True, '04-iconos-interfaz')

    misc = pick('public/ui/recompensas-hechizos/') + pick('public/ui/evoluciones/')
    sheet('Piloto UI.01 y emblemas UI.02', 'public/ui/recompensas-hechizos y public/ui/evoluciones.', misc, 110, 6, True, '05-pilotos')

    # Muestra tipográfica con las fuentes locales servidas por el juego.
    W, H = 1400, 420
    im = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(im)
    d.text((20, 14), 'Tipografías locales servidas por el juego', font=F_TITLE, fill=SUB)
    y = 70
    specimens = [('public/ui/fonts/lora-latin.woff2', 'Lora 400 (local, OFL)', 30),
                 ('public/ui/fonts/lora-500-latin.woff2', 'Lora 500 (local, OFL)', 30),
                 ('public/ui/art-ui-02-1/fonts/PixelifySans.ttf', 'Pixelify Sans (local, OFL)', 30)]
    for path, label, size in specimens:
        try:
            f = ImageFont.truetype(str(ROOT / path), size)
            sample = 'Runas del Abismo · Catacumbas Olvidadas · ÁÉÍÓÚ ñ ¿¡ 0123456789'
        except OSError:
            f, sample = F_LABEL, '(este entorno no puede rasterizar WOFF2; ver archivo)'
        d.text((20, y), label, font=F_LABEL, fill=DIM)
        d.text((20, y + 22), sample, font=f, fill=TEXT)
        y += 110
    im.save(OUT / '06-tipografias.png', optimize=True)
    print('06-tipografias')


if __name__ == '__main__':
    main()
