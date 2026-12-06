#!/usr/bin/env python3
"""ART.GLOBAL.02 — preparación técnica de los originales B01–B10 aprobados por el director.

Sólo adaptación técnica (ART.001, skill rda-pixelorama-art):
  * copia byte a byte de cada original en docs/arte/ART.GLOBAL.02/originales;
  * desmatizado del fondo negro o blanco por inundación desde los bordes, con borde suave
    (mismo criterio que ART.REL.05.3: el material interior nunca se vuelve transparente);
  * recorte de márgenes, separación de la lámina B07 y troceado de las bandas en remates,
    tramo liso repetible y ornamento central para que ningún ancho deforme el arte;
  * máster PNG RGBA a resolución original y proyecto PXO v8 (capas «Original adaptado» y
    «Retoque») con la misma estructura que guarda Pixelorama v1.2.4;
  * recursos de ejecución reducidos proporcionalmente en public/ui/ornamental-global.

No dibuja, retinta ni redibuja ornamentos. Uso:
    python3 -I tools/arte/preparar-art-global-02.py <carpeta con los JPEG originales>
"""
from __future__ import annotations

import hashlib
import io
import json
import shutil
import sys
import zipfile
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('originales-b')
PHASE = ROOT / 'docs/arte/ART.GLOBAL.02'
ORIG, MASTER = PHASE / 'originales', PHASE / 'maestros'
RUNTIME = ROOT / 'public/ui/ornamental-global'
PXO_TEMPLATE = ROOT / 'docs/arte/ART.REL.05.3/maestros/A09.pxo'
for p in (ORIG, MASTER, RUNTIME):
    p.mkdir(parents=True, exist_ok=True)

# id, sufijo del archivo entregado, nombre, función
SPECS = [
    ('B01', '87fedfb2', 'banda-superior', 'Banda superior ornamental (barra de expedición)'),
    ('B02a', 'c11be90e', 'medallon-normal', 'Medallón de acción: estado normal'),
    ('B02b', 'eeb9bd83', 'medallon-hover', 'Medallón de acción: estado hover / foco'),
    ('B02c', '6358ad1d', 'medallon-seleccionado', 'Medallón de acción: estado seleccionado / activo'),
    ('B04a', 'bff7537f', 'vida-marco', 'Marco de la barra de vida y escudo'),
    ('B04b', 'b57f0a69', 'vida-relleno', 'Relleno de vida actual (carmesí)'),
    ('B04c', '0096edb2', 'escudo-relleno', 'Relleno de escudo (azul)'),
    ('B05a', 'd232645b', 'volumen-pista', 'Pista del control de volumen'),
    ('B05b', 'e37cef77', 'volumen-tirador', 'Tirador del control de volumen'),
    ('B06', 'c9d56f96', 'panel-consulta', 'Panel de consulta de nueve cortes (tooltips y desplegables)'),
    ('B07', 'b4bf8393', 'iconos-navegacion', 'Lámina de iconos ornamentales de navegación'),
    ('B08', '461dfc3d', 'cartela-aviso', 'Cartela de avisos y alertas'),
    ('B10', '233ec0bf', 'separador-vertical', 'Separador vertical entre grupos de la banda'),
]
ICONS = ['sonido', 'silencio', 'acercar', 'alejar', 'centrar', 'recorrido', 'ayuda', 'runas']


def sha(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def isolate(im: Image.Image, white: bool = False, glow: bool = False, pockets: bool = False) -> Image.Image:
    """Devuelve RGBA: fondo conectado con el borde → transparente con borde suave; material → opaco."""
    a = np.asarray(im.convert('RGB'), dtype=float)
    h, w = a.shape[:2]
    corners = np.concatenate([a[:12, :12].reshape(-1, 3), a[:12, -12:].reshape(-1, 3)])
    bg = np.median(corners, axis=0)
    signal = np.max(np.abs(a - bg), axis=2)
    cand = signal < (40 if white else 22)
    lab, _ = ndimage.label(cand)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    background = np.isin(lab, border[border > 0])
    if pockets:
        # Iconos: los huecos de negro puro encerrados por el trazo también son fondo
        # (un icono no tiene interiores de material negro); los grises del metal no se tocan.
        means = ndimage.mean(signal, lab, index=np.arange(lab.max() + 1))
        background |= (lab > 0) & (means[lab] < 7)
    if white:
        soft = np.clip((signal - 26) / 60, 0, 1)
    else:
        soft = np.clip((signal - (3 if glow else 5)) / (150 if glow else 34), 0, 1)
    alpha = np.where(background, soft, 1.0)
    alpha[alpha < .05] = 0
    color = np.clip((a - bg * (1 - alpha[..., None])) / np.maximum(alpha[..., None], 1e-5), 0, 255)
    color[alpha == 0] = 0
    out = Image.fromarray(np.dstack((color, alpha * 255)).round().astype('uint8'), 'RGBA')
    box = out.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox()
    pad = 16 if glow else 4
    x0, y0, x1, y1 = box
    return out.crop((max(0, x0 - pad), max(0, y0 - pad), min(w, x1 + pad), min(h, y1 + pad)))


def resize_h(im: Image.Image, height: int) -> Image.Image:
    w = max(1, round(im.width * height / im.height))
    return im.convert('RGBa').resize((w, height), Image.Resampling.LANCZOS).convert('RGBA')


def save_png(im: Image.Image, path: Path) -> None:
    im.save(path, optimize=True)


def write_pxo(img: Image.Image, path: Path, name: str) -> None:
    """PXO v8 con la estructura exacta de Pixelorama v1.2.4 (plantilla A09.pxo del propio repositorio)."""
    with zipfile.ZipFile(PXO_TEMPLATE) as z:
        data = json.loads(z.read('data.json'))
        mimetype = z.read('mimetype')
    w, h = img.size
    data.update(size_x=w, size_y=h, tile_mode_x_basis_x=w, tile_mode_y_basis_y=h, current_layer=1)
    data['export_profile']['file_name'] = json.dumps(name)
    data['export_profile']['directory_path'] = '""'
    data['frames'][0]['cels'] = [
        {**data['frames'][0]['cels'][0], 'image_size': f'Vector2i({w}, {h})'} for _ in range(2)]
    preview = img.copy()
    preview.thumbnail((256, 256))
    buf = io.BytesIO()
    preview.save(buf, format='PNG')
    blank = bytes(w * h * 4)
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('data.json', json.dumps(data, ensure_ascii=False))
        z.writestr('mimetype', mimetype)
        z.writestr('preview.png', buf.getvalue())
        z.writestr('image_data/frames/1/', b'')
        z.writestr('image_data/frames/1/layer_1', img.convert('RGBA').tobytes())  # Original adaptado
        z.writestr('image_data/frames/1/indices_layer_1', b'\x00')
        z.writestr('image_data/frames/1/layer_2', blank)                           # Retoque
        z.writestr('image_data/frames/1/indices_layer_2', b'\x00')


def verify_pxo(path: Path, expected: Image.Image) -> int:
    with zipfile.ZipFile(path) as z:
        d = json.loads(z.read('data.json'))
        raw = z.read('image_data/frames/1/layer_1')
    back = Image.frombytes('RGBA', (d['size_x'], d['size_y']), raw)
    diff = np.abs(np.asarray(back, dtype=int) - np.asarray(expected.convert('RGBA'), dtype=int)).max()
    assert [l['name'] for l in d['layers']] == ['Original adaptado', 'Retoque'] and d['pxo_version'] == 8
    return int(diff)


def rail_features(band: Image.Image, top: int, bottom: int) -> np.ndarray:
    """Variación por columna en los raíles superior e inferior (ornamentos, runas y remaches)."""
    g = np.asarray(band.convert('L'), dtype=float)
    rails = np.concatenate([g[top[0]:top[1]], g[bottom[0]:bottom[1]]])
    med = np.median(rails, axis=1, keepdims=True)
    return np.abs(rails - med).mean(axis=0)


def flatten_interior(band: Image.Image) -> tuple[Image.Image, int]:
    """Iguala por filas el hueco interior oscuro (viñeteado del JPEG) para que remates, tramo y
    ornamento casen sin juntas. Sólo afecta al hueco conectado con el centro; el metal no cambia."""
    a = np.asarray(band, dtype=float)
    g = a[..., :3].max(axis=2)
    cy, cx = band.height // 2, band.width // 2
    seed = g[cy, cx]
    lab, _ = ndimage.label((np.abs(g - seed) < 16) & (a[..., 3] > 250))
    mask = lab == lab[cy, cx]
    mask = ndimage.binary_erosion(mask, iterations=2)
    out = a.copy()
    rows = np.where(mask.any(axis=1))[0]
    for y in rows:
        xs = mask[y]
        out[y, xs, :3] = np.median(a[y, xs, :3], axis=0)
    # Transición suave de 3 px entre el hueco igualado y el material.
    soft = ndimage.gaussian_filter(mask.astype(float), 1.2)[..., None]
    blended = a.copy()
    blended[..., :3] = a[..., :3] * (1 - soft) + out[..., :3] * soft
    return Image.fromarray(blended.round().clip(0, 255).astype('uint8'), 'RGBA'), int(mask.sum())


def split_band(band: Image.Image, cap: int, rails: tuple, tile_w: int, ornament_half: int,
               search: tuple[int, int], center: bool = True) -> dict[str, Image.Image]:
    """Remates fijos + tramo liso repetible + ornamento central opcional (sin estirar nada)."""
    band, _ = flatten_interior(band)
    w = band.width
    feat = rail_features(band, *rails)
    # Tramo liso: ventana de menor variación en la zona de búsqueda (sin runas ni remaches).
    lo, hi = search
    cs = np.convolve(feat, np.ones(tile_w), 'valid')
    x = lo + int(np.argmin(cs[lo:hi - tile_w]))
    pieces = {'izq': band.crop((0, 0, cap, band.height)), 'der': band.crop((w - cap, 0, w, band.height)),
              'tramo': band.crop((x, 0, x + tile_w, band.height))}
    if center:
        mid = w // 2
        c = mid - 250 + int(np.argmax(np.convolve(feat[mid - 250:mid + 250], np.ones(40), 'same')))
        piece = band.crop((c - ornament_half, 0, c + ornament_half, band.height))
        # Fundido lateral (30 % por lado) sobre el tramo inferior: el ornamento no cambia,
        # sólo desaparece la diferencia de tono de los raíles en los extremos del recorte.
        a = np.asarray(piece, dtype=float)
        n = piece.width
        ramp = np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / (n * .3), 0, 1)
        a[..., 3] *= ramp[None, :]
        pieces['centro'] = Image.fromarray(a.round().astype('uint8'), 'RGBA')
    return pieces


def assemble(parts: dict[str, Image.Image], height: int) -> tuple[Image.Image, dict]:
    """Imagen de ejecución para border-image: [remate izq | tramo | remate der] a la altura pedida."""
    izq, tramo, der = (resize_h(parts[k], height) for k in ('izq', 'tramo', 'der'))
    out = Image.new('RGBA', (izq.width + tramo.width + der.width, height))
    out.paste(izq, (0, 0))
    out.paste(tramo, (izq.width, 0))
    out.paste(der, (izq.width + tramo.width, 0))
    return out, {'height': height, 'left': izq.width, 'tile': tramo.width, 'right': der.width}


def main() -> None:
    rows: list[dict] = []
    runtime_rows: list[dict] = []
    slices: dict[str, dict] = {}

    def register(rid: str, name: str, func: str, original: Path, master: Image.Image, mpath: Path, ppath: Path) -> None:
        save_png(master, mpath)
        write_pxo(master, ppath, rid)
        rows.append({'id': rid, 'name': name, 'function': func, 'original': original.relative_to(ROOT).as_posix(),
                     'sourceSha256': sha(original), 'sourceSize': list(Image.open(original).size),
                     'master': mpath.relative_to(ROOT).as_posix(), 'masterSize': list(master.size),
                     'masterSha256': sha(mpath), 'pxo': ppath.relative_to(ROOT).as_posix(), 'pxoSha256': sha(ppath),
                     'pxoVersion': 8, 'pxoLayers': ['Original adaptado', 'Retoque'],
                     'pxoRoundTripMaxDelta': verify_pxo(ppath, master),
                     'alphaExtrema': list(master.getchannel('A').getextrema())})

    def runtime(im: Image.Image, fname: str, source: str, use: str) -> None:
        p = RUNTIME / fname
        save_png(im, p)
        runtime_rows.append({'file': p.relative_to(ROOT).as_posix(), 'size': list(im.size), 'source': source,
                             'use': use, 'bytes': p.stat().st_size, 'sha256': sha(p),
                             'alphaExtrema': list(im.getchannel('A').getextrema())})

    for rid, suffix, name, func in SPECS:
        found = list(SRC.glob(f'*{suffix}*.jpg'))
        assert len(found) == 1, (rid, found)
        original = ORIG / f'{rid}-{name}-original.jpg'
        shutil.copy2(found[0], original)
        src = Image.open(original).convert('RGB')
        mpath, ppath = MASTER / f'{rid}-{name}.png', MASTER / f'{rid}.pxo'

        if rid in ('B04b', 'B04c'):
            # Texturas de relleno: opacas por diseño; sólo se recorta el margen exterior.
            master = src.convert('RGBA')
            register(rid, name, func, original, master, mpath, ppath)
            runtime(resize_h(master, 48), f'{name}.png', rid, 'hpBar: relleno recortado por ancho, repetición horizontal')
            continue
        if rid == 'B07':
            master = src.convert('RGBA')
            register(rid, name, func, original, master, mpath, ppath)
            cw, ch = src.width // 4, src.height // 2
            for i, icon in enumerate(ICONS):
                cell = src.crop((i % 4 * cw, i // 4 * ch, (i % 4 + 1) * cw, (i // 4 + 1) * ch))
                iso = isolate(cell, glow=(icon == 'runas'), pockets=True)
                side = max(iso.size)
                sq = Image.new('RGBA', (side, side))
                sq.paste(iso, ((side - iso.width) // 2, (side - iso.height) // 2))
                imaster = MASTER / f'B07-{icon}.png'
                register(f'B07-{icon}', f'icono-{icon}', f'Icono de navegación: {icon}', original, sq, imaster, MASTER / f'B07-{icon}.pxo')
                small = sq.convert('RGBa').resize((128, 128), Image.Resampling.LANCZOS).convert('RGBA')
                runtime(small, f'icono-{icon}.png', f'B07-{icon}', 'icono ornamental dentro de medallón B02')
            continue

        white = rid in ('B05a', 'B08')
        glow = rid in ('B02b', 'B02c')
        master = isolate(src, white=white, glow=glow)
        if rid == 'B06':
            # El surco oscuro entre marco e interior comunica con el fondo por las esquinas: se
            # recupera como material opaco (cierre morfológico + relleno de huecos, color original).
            a = np.asarray(master, dtype=float)
            solid = ndimage.binary_fill_holes(ndimage.binary_closing(a[..., 3] > 128, iterations=8))
            # El recorte de B06 abarca el original completo: misma rejilla de píxeles.
            raw = np.asarray(src, dtype=float) if master.size == src.size else None
            if raw is not None:
                fix = solid & (a[..., 3] < 255)
                a[fix, :3] = raw[fix]
                a[fix, 3] = 255
                master = Image.fromarray(a.round().astype('uint8'), 'RGBA')
        register(rid, name, func, original, master, mpath, ppath)

        if rid.startswith('B02'):
            # Los tres estados comparten geometría: el anillo opaco (alfa > 200) se lleva al mismo
            # diámetro (160 px) y al mismo centro en un lienzo de 192 px; el halo queda en el margen.
            opaque = master.getchannel('A').point(lambda v: 255 if v > 200 else 0).getbbox()
            ring = max(opaque[2] - opaque[0], opaque[3] - opaque[1])
            k = 160 / ring
            scaled = master.convert('RGBa').resize((round(master.width * k), round(master.height * k)), Image.Resampling.LANCZOS).convert('RGBA')
            cx, cy = (opaque[0] + opaque[2]) / 2 * k, (opaque[1] + opaque[3]) / 2 * k
            canvas = Image.new('RGBA', (192, 192))
            canvas.paste(scaled, (round(96 - cx), round(96 - cy)))  # copia directa: conserva el alfa
            runtime(canvas, f'{name}.png', rid, 'sysButtons, sideRail, controles de cámara, silencio (anillo normalizado 160/192)')
        elif rid == 'B01':
            h = master.height
            parts = split_band(master, cap=round(master.width * .19), rails=((int(h * .06), int(h * .27)), (int(h * .76), int(h * .95))),
                               tile_w=64, ornament_half=round(h * .36), search=(round(master.width * .2), round(master.width * .42)))
            combined, slices['banda'] = assemble(parts, 144)
            runtime(combined, 'banda.png', rid, 'topBar: banda ornamental compuesta (border-image)')
            if 'centro' in parts:
                runtime(resize_h(parts['centro'], 144), 'banda-centro.png', rid, 'ornamento central superpuesto')
        elif rid == 'B04a':
            h = master.height
            parts = split_band(master, cap=round(master.width * .165), rails=((int(h * .05), int(h * .22)), (int(h * .8), int(h * .96))),
                               tile_w=64, ornament_half=round(h * .36), search=(round(master.width * .2), round(master.width * .42)))
            combined, slices['vida-marco'] = assemble(parts, 96)
            runtime(combined, 'vida-marco.png', rid, 'hpBar: marco independiente del relleno (border-image)')
            if 'centro' in parts:
                runtime(resize_h(parts['centro'], 96), 'vida-marco-centro.png', rid, 'ornamento central superpuesto')
        elif rid == 'B08':
            h = master.height
            parts = split_band(master, cap=round(master.width * .215), rails=((int(h * .05), int(h * .2)), (int(h * .8), int(h * .95))),
                               tile_w=64, ornament_half=round(h * .36), search=(round(master.width * .23), round(master.width * .43)))
            combined, slices['aviso'] = assemble(parts, 128)
            runtime(combined, 'aviso.png', rid, 'cartela de avisos y alertas (border-image)')
            if 'centro' in parts:
                runtime(resize_h(parts['centro'], 128), 'aviso-centro.png', rid, 'ornamento central superpuesto')
        elif rid == 'B05a':
            h = master.height
            parts = split_band(master, cap=round(master.width * .1), rails=((int(h * .2), int(h * .4)), (int(h * .6), int(h * .8))),
                               tile_w=64, ornament_half=0, search=(round(master.width * .15), round(master.width * .45)), center=False)
            combined, slices['volumen-pista'] = assemble(parts, 48)
            runtime(combined, 'volumen-pista.png', rid, 'frontVolume: pista del deslizador (border-image)')
            if 'centro' in parts:
                runtime(resize_h(parts['centro'], 48), 'volumen-pista-centro.png', rid, 'ornamento central superpuesto')
        elif rid == 'B05b':
            runtime(resize_h(master, 96), 'volumen-tirador.png', rid, 'frontVolume: tirador del deslizador')
        elif rid == 'B06':
            runtime(master.convert('RGBa').resize((master.width // 2, master.height // 2), Image.Resampling.LANCZOS).convert('RGBA'),
                    'panel-consulta.png', rid, 'tooltips y desplegables: border-image de nueve cortes')
        elif rid == 'B10':
            runtime(resize_h(master, 288), 'separador-vertical.png', rid, 'topBar: separador entre grupos')
        print(rid, src.size, '→', master.size, flush=True)

    (PHASE / 'manifiesto.json').write_text(json.dumps({'fase': 'ART.GLOBAL.02', 'maestros': rows, 'ejecucion': runtime_rows, 'cortes': slices},
                                                      ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(len(rows), 'maestros ·', len(runtime_rows), 'recursos de ejecución')
    print(json.dumps(slices))


if __name__ == '__main__':
    main()
