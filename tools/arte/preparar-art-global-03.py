#!/usr/bin/env python3
"""ART.GLOBAL.03 — preparación técnica de los originales C01–C07 aprobados por el director.

Sólo adaptación técnica (ART.001, skill rda-pixelorama-art); no dibuja, retinta ni redibuja:
  * copia byte a byte de las cinco láminas en docs/arte/ART.GLOBAL.03/originales;
  * separación de los 20 componentes y desmatizado del fondo negro exterior por inundación desde
    los bordes (los interiores oscuros y las texturas quedan opacos);
  * normalización de geometría entre estados: el contorno opaco de cada estado se lleva al tamaño
    exacto del estado normal de su familia (diferencias de 1–3 px de la lámina);
  * estados derivados (deshabilitado de C01–C04 y C06, hover de C06 con algo más de contraste);
  * piezas de ejecución sin deformar ornamentos: remates fijos + tramo liso estirable y las
    ornamentaciones centrales y laterales como piezas independientes con fundido de borde;
  * máster PNG RGBA a resolución original y proyecto PXO v8 (capas «Original adaptado» y «Retoque»)
    con la estructura de Pixelorama v1.2.4, verificado ida y vuelta.

Uso: python3 -I tools/arte/preparar-art-global-03.py <carpeta con las cinco láminas>
"""
from __future__ import annotations

import importlib.util
import json
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parents[2]
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('originales-c')
PHASE = ROOT / 'docs/arte/ART.GLOBAL.03'
ORIG, MASTER = PHASE / 'originales', PHASE / 'maestros'
RUNTIME = ROOT / 'public/ui/ornamental-global/c'
for p in (ORIG, MASTER, RUNTIME):
    p.mkdir(parents=True, exist_ok=True)

# Utilidades ya validadas en ART.GLOBAL.02 (desmatizado, PXO, verificación).
_spec = importlib.util.spec_from_file_location('g02', ROOT / 'tools/arte/preparar-art-global-02.py')
g02 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(g02)
isolate, write_pxo, verify_pxo, sha = g02.isolate, g02.write_pxo, g02.verify_pxo, g02.sha

# lámina → archivo original y componentes: (id, estado, caja en la lámina)
SHEETS = {
    'C01-C03-botones': [
        ('C01', 'normal', (35, 27, 435, 212)), ('C01', 'hover', (488, 26, 888, 213)), ('C01', 'pulsado', (941, 27, 1341, 211)),
        ('C02', 'normal', (35, 287, 435, 477)), ('C02', 'hover', (488, 287, 889, 479)), ('C02', 'pulsado', (940, 287, 1341, 478)),
        ('C03', 'normal', (35, 547, 436, 736)), ('C03', 'hover', (488, 547, 889, 738)), ('C03', 'pulsado', (941, 548, 1340, 736)),
    ],
    'C04-pestanas': [('C04', 'normal', (67, 45, 956, 309)), ('C04', 'seleccionado', (67, 366, 957, 641)), ('C04', 'hover', (67, 697, 957, 975))],
    'C05-marco-maestro': [('C05', 'normal', (41, 52, 727, 1323))],
    'C06-filas': [('C06', 'normal', (67, 69, 956, 302)), ('C06', 'hover', (67, 405, 957, 641)), ('C06', 'seleccionado', (67, 737, 957, 976))],
    'C07-desplazamiento': [('C07', 'pista', (67, 69, 256, 957)), ('C07', 'tirador-normal', (369, 372, 475, 651)),
                           ('C07', 'tirador-hover', (596, 372, 702, 651)), ('C07', 'tirador-pulsado', (829, 372, 935, 651))],
}
NAMES = {'C01': 'boton-principal', 'C02': 'boton-secundario', 'C03': 'boton-peligro', 'C04': 'pestana',
         'C05': 'marco-inventario', 'C06': 'fila-inventario', 'C07': 'desplazamiento'}
PAD = 14  # margen de lámina alrededor de cada caja antes de desmatizar


def opaque_box(im: Image.Image) -> tuple[int, int, int, int]:
    return im.getchannel('A').point(lambda v: 255 if v > 200 else 0).getbbox()


def resize(im: Image.Image, size: tuple[int, int]) -> Image.Image:
    return im.convert('RGBa').resize(size, Image.Resampling.LANCZOS).convert('RGBA')


def scale(im: Image.Image, k: float) -> Image.Image:
    return resize(im, (max(1, round(im.width * k)), max(1, round(im.height * k))))


def derive_disabled(im: Image.Image) -> Image.Image:
    """Deshabilitado derivado del normal: desaturado (25 %) y oscurecido (62 %), sin tocar el alfa."""
    a = im.getchannel('A')
    rgb = ImageEnhance.Brightness(ImageEnhance.Color(im.convert('RGB')).enhance(.25)).enhance(.62)
    out = rgb.convert('RGBA'); out.putalpha(a)
    return out


def derive_hover_contrast(im: Image.Image) -> Image.Image:
    """Hover de C06 con algo más de contraste respecto al normal (+12 % brillo, +10 % contraste)."""
    a = im.getchannel('A')
    rgb = ImageEnhance.Contrast(ImageEnhance.Brightness(im.convert('RGB')).enhance(1.12)).enhance(1.10)
    out = rgb.convert('RGBA'); out.putalpha(a)
    return out


def derive_lighter(im: Image.Image, k: float = 1.22) -> Image.Image:
    a = im.getchannel('A')
    rgb = ImageEnhance.Contrast(ImageEnhance.Brightness(im.convert('RGB')).enhance(k)).enhance(1.08)
    out = rgb.convert('RGBA'); out.putalpha(a)
    return out


def fade(im: Image.Image, axis: str, frac: float) -> Image.Image:
    """Fundido lineal del alfa en los extremos (eje x o y): la pieza se integra sobre el tramo estirado."""
    a = np.asarray(im, dtype=float).copy()
    n = im.width if axis == 'x' else im.height
    ramp = np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / max(1, n * frac), 0, 1)
    a[..., 3] *= ramp[None, :] if axis == 'x' else ramp[:, None]
    return Image.fromarray(a.round().astype('uint8'), 'RGBA')


def inner_fade(im: Image.Image, side: str, frac: float) -> Image.Image:
    """Fundido de un solo lado (hacia el interior del panel): el borde exterior del marco queda intacto."""
    a = np.asarray(im, dtype=float).copy()
    n = im.width
    ramp = np.clip(np.arange(n)[::-1] / max(1, n * frac), 0, 1) if side == 'right' else np.clip(np.arange(n) / max(1, n * frac), 0, 1)
    a[..., 3] *= ramp[None, :]
    return Image.fromarray(a.round().astype('uint8'), 'RGBA')


def cut_columns(im: Image.Image, x0: int, x1: int, blend: int = 0) -> Image.Image:
    """Elimina las columnas [x0, x1) y une los dos lados (con fundido cruzado opcional de `blend` px)."""
    left, right = im.crop((0, 0, x0 + blend, im.height)), im.crop((x1 - blend, 0, im.width, im.height))
    out = Image.new('RGBA', (x0 + im.width - x1 + blend, im.height))
    out.paste(right, (x0 - blend, 0))
    if blend:
        la, ra = np.asarray(left, dtype=float), np.asarray(out.crop((0, 0, left.width, im.height)), dtype=float)
        w = np.ones(left.width); w[-2 * blend:] = np.linspace(1, 0, 2 * blend)
        mix = la * w[None, :, None] + ra * (1 - w[None, :, None])
        out.paste(Image.fromarray(mix.round().astype('uint8'), 'RGBA'), (0, 0))
    else:
        out.paste(left, (0, 0))
    return out


def cut_rows(im: Image.Image, y0: int, y1: int, blend: int = 0) -> Image.Image:
    return cut_columns(im.transpose(Image.Transpose.TRANSPOSE), y0, y1, blend).transpose(Image.Transpose.TRANSPOSE)


def main() -> None:
    rows: list[dict] = []
    runtime_rows: list[dict] = []
    slices: dict[str, dict] = {}
    masters: dict[tuple[str, str], Image.Image] = {}

    def register(cid: str, state: str, img: Image.Image, original: Path | None, derived_from: str | None = None) -> None:
        stem = f'{cid}-{NAMES[cid]}-{state}'
        mpath, ppath = MASTER / f'{stem}.png', MASTER / f'{stem}.pxo'
        img.save(mpath, optimize=True)
        write_pxo(img, ppath, stem)
        rows.append({'id': f'{cid}.{state}', 'family': cid, 'state': state, 'derived': derived_from,
                     'original': original.relative_to(ROOT).as_posix() if original else None,
                     'sourceSha256': sha(original) if original else None,
                     'master': mpath.relative_to(ROOT).as_posix(), 'masterSize': list(img.size), 'masterSha256': sha(mpath),
                     'pxo': ppath.relative_to(ROOT).as_posix(), 'pxoSha256': sha(ppath), 'pxoVersion': 8,
                     'pxoLayers': ['Original adaptado', 'Retoque'], 'pxoRoundTripMaxDelta': verify_pxo(ppath, img),
                     'alphaExtrema': list(img.getchannel('A').getextrema())})

    def runtime(img: Image.Image, fname: str, source: str, use: str) -> None:
        p = RUNTIME / fname
        if fname.endswith('.webp'):
            img.save(p, 'WEBP', quality=92, alpha_quality=100, method=6)
        else:
            img.save(p, optimize=True)
        runtime_rows.append({'file': p.relative_to(ROOT).as_posix(), 'size': list(img.size), 'source': source, 'use': use,
                             'bytes': p.stat().st_size, 'sha256': sha(p)})

    # 1. Originales, separación, desmatizado y normalización entre estados.
    for sheet, comps in SHEETS.items():
        found = sorted(SRC.glob(f'{sheet}*.jpg'))
        assert len(found) == 1, (sheet, found)
        original = ORIG / f'{sheet}-original.jpg'
        shutil.copy2(found[0], original)
        src = Image.open(original).convert('RGB')
        for cid, state, (x0, y0, x1, y1) in comps:
            cell = src.crop((max(0, x0 - PAD), max(0, y0 - PAD), min(src.width, x1 + PAD), min(src.height, y1 + PAD)))
            iso = isolate(cell)
            box = opaque_box(iso)
            masters[(cid, state)] = iso.crop(box)
        # Geometría común: cada estado al tamaño del primer estado (normal/pista) de su familia.
        families = dict.fromkeys(c for c, _, _ in comps)
        for cid in families:
            states = [s for c, s, _ in comps if c == cid]
            ref = masters[('C01', 'normal')].size if cid in ('C02', 'C03') else masters[(cid, states[0])].size if cid != 'C07' else masters[(cid, 'tirador-normal')].size
            for s in states:
                if cid == 'C07' and s == 'pista':
                    continue
                im = masters[(cid, s)]
                if im.size != ref:
                    print(f'  {cid}.{s}: {im.size} → {ref}')
                    masters[(cid, s)] = resize(im, ref)
            for s in states:
                register(cid, s, masters[(cid, s)], original)

    # 2. Estados derivados.
    for cid in ('C01', 'C02', 'C03', 'C04', 'C06'):
        masters[(cid, 'deshabilitado')] = derive_disabled(masters[(cid, 'normal')])
        register(cid, 'deshabilitado', masters[(cid, 'deshabilitado')], None, f'{cid}.normal')
    masters[('C06', 'hover')] = derive_hover_contrast(masters[('C06', 'hover')])
    register('C06', 'hover-contraste', masters[('C06', 'hover')], None, 'C06.hover')

    # 3. Botones C01–C03: remates fijos + tramo liso (sin el ornamento central) + ornamento central aparte.
    H_BTN = 128
    for cid in ('C01', 'C02', 'C03'):
        for st in ('normal', 'hover', 'pulsado', 'deshabilitado'):
            m = masters[(cid, st)]
            k = H_BTN / m.height
            w = m.width
            cx = w // 2
            half_cut, half_piece = round(w * .10), round(w * .14)
            body = cut_columns(m, cx - half_cut, cx + half_cut)
            piece = fade(m.crop((cx - half_piece, 0, cx + half_piece, m.height)), 'x', .3)
            runtime(scale(body, k), f'{NAMES[cid]}-{st}.webp', f'{cid}.{st}', 'border-image 0 L 0 R fill / stretch')
            runtime(scale(piece, k), f'{NAMES[cid]}-{st}-centro.webp', f'{cid}.{st}', 'ornamento central superpuesto (::after)')
            slices[NAMES[cid]] = {'height': H_BTN, 'cap': round(w * .195 * k), 'width': round(body.width * k),
                                  'center': round(2 * half_piece * k)}

    # 4. Pestañas C04: remates + tramo + cresta central aparte.
    H_TAB = 96
    for st in ('normal', 'seleccionado', 'hover', 'deshabilitado'):
        m = masters[('C04', st)]
        k = H_TAB / m.height
        cx, w = m.width // 2, m.width
        half_cut, half_piece = round(w * .10), round(w * .125)
        body = cut_columns(m, cx - half_cut, cx + half_cut)
        piece = fade(m.crop((cx - half_piece, 0, cx + half_piece, m.height)), 'x', .25)
        runtime(scale(body, k), f'pestana-{st}.webp', f'C04.{st}', 'border-image 0 L 0 R fill / stretch')
        runtime(scale(piece, k), f'pestana-{st}-cresta.webp', f'C04.{st}', 'cresta central superpuesta (::after)')
        slices['pestana'] = {'height': H_TAB, 'cap': round(w * .14 * k), 'width': round(body.width * k), 'center': round(2 * half_piece * k)}

    # 5. Marco maestro C05: nueve cortes sin los rombos laterales ni la muesca superior, que van aparte.
    m = masters[('C05', 'normal')]
    k = .5
    cy, cx = m.height // 2, m.width // 2
    d_cut, d_piece = 80, 96          # rombos laterales y runas grabadas junto a ellos
    n_cut, n_piece = 30, 44          # muesca central del filete superior
    body = cut_rows(m, cy - d_cut, cy + d_cut, blend=18)
    body = cut_columns(body, cx - n_cut, cx + n_cut, blend=12)
    band = m.crop((0, cy - d_piece, m.width, cy + d_piece))
    side_w = round(m.width * .135)
    left = inner_fade(fade(band.crop((0, 0, side_w, band.height)), 'y', .22), 'right', .3)
    right = inner_fade(fade(band.crop((m.width - side_w, 0, m.width, band.height)), 'y', .22), 'left', .3)
    notch = fade(m.crop((cx - n_piece, 0, cx + n_piece, round(m.height * .11))), 'x', .3)
    runtime(scale(body, k), 'marco-inventario.webp', 'C05.normal', 'border-image de nueve cortes con relleno')
    runtime(scale(left, k), 'marco-inventario-rombo-izq.webp', 'C05.normal', 'rombo lateral izquierdo superpuesto')
    runtime(scale(right, k), 'marco-inventario-rombo-der.webp', 'C05.normal', 'rombo lateral derecho superpuesto')
    runtime(scale(notch, k), 'marco-inventario-muesca.webp', 'C05.normal', 'muesca central del filete superior')
    slices['marco-inventario'] = {'k': k, 'size': [round(body.width * k), round(body.height * k)],
                                  'slice': {'top': round(m.height * .11 * k), 'side': round(m.width * .225 * k), 'bottom': round(m.height * .11 * k)},
                                  'side': [round(side_w * k), round(band.height * k)], 'notch': [round(2 * n_piece * k), round(m.height * .11 * k)]}

    # 6. Filas C06: nueve cortes simples (sin ornamento central).
    for st in ('normal', 'hover', 'seleccionado', 'deshabilitado'):
        m = masters[('C06', st)]
        k = 118 / m.height
        runtime(scale(m, k), f'fila-{st}.webp', f'C06.{st}', 'border-image de nueve cortes con relleno')
        slices['fila-inventario'] = {'size': [round(m.width * k), 118], 'slice': round(80 * k)}

    # 7. Barra de desplazamiento C07: anchura normalizada (el tirador ocupa el canal interior de la pista).
    track = masters[('C07', 'pista')]
    kt = 48 / track.width
    cap_t = round(track.height * .075)
    runtime(scale(track.crop((0, 0, track.width, cap_t)), kt), 'desplazamiento-pista-arriba.webp', 'C07.pista', 'remate superior')
    runtime(scale(track.crop((0, track.height - cap_t, track.width, track.height)), kt), 'desplazamiento-pista-abajo.webp', 'C07.pista', 'remate inferior')
    runtime(scale(track.crop((0, cap_t, track.width, track.height - cap_t)), kt), 'desplazamiento-pista-centro.webp', 'C07.pista', 'tramo estirable')
    thumb_w = round(48 * .64)
    for st in ('normal', 'hover', 'pulsado'):
        # Legibilidad a 16–18 px: el tirador se aclara un 22 % sólo en las piezas de ejecución (los maestros no cambian),
        # para separarse de la pista, que comparte material y tono.
        t = derive_lighter(masters[('C07', f'tirador-{st}')])
        kk = thumb_w / t.width
        cap = round(t.height * .17)
        cy = t.height // 2
        dh = round(t.height * .09)
        mid = cut_rows(t.crop((0, cap, t.width, t.height - cap)), cy - cap - dh, cy - cap + dh, blend=6)
        runtime(scale(t.crop((0, 0, t.width, cap)), kk), f'desplazamiento-tirador-{st}-arriba.webp', f'C07.tirador-{st}', 'remate superior')
        runtime(scale(t.crop((0, t.height - cap, t.width, t.height)), kk), f'desplazamiento-tirador-{st}-abajo.webp', f'C07.tirador-{st}', 'remate inferior')
        runtime(scale(mid, kk), f'desplazamiento-tirador-{st}-centro.webp', f'C07.tirador-{st}', 'tramo estirable sin rombo')
        runtime(scale(fade(t.crop((0, cy - dh - 6, t.width, cy + dh + 6)), 'y', .3), kk), f'desplazamiento-tirador-{st}-rombo.webp', f'C07.tirador-{st}', 'rombo central superpuesto')
    slices['desplazamiento'] = {'track': 48, 'thumb': thumb_w, 'channel': round(48 * 144 / 189)}

    (PHASE / 'manifiesto.json').write_text(json.dumps({'fase': 'ART.GLOBAL.03', 'maestros': rows, 'ejecucion': runtime_rows, 'cortes': slices},
                                                      ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(len(rows), 'maestros ·', len(runtime_rows), 'recursos de ejecución ·', sum(r['bytes'] for r in runtime_rows) // 1024, 'KiB')
    print(json.dumps(slices, indent=1))


if __name__ == '__main__':
    main()
