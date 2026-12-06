#!/usr/bin/env python3
"""ART.GLOBAL.02.3 — preparación técnica de la lámina B11 aprobada (6 iconos ornamentales).

Sólo adaptación técnica: copia byte a byte del original; desmatizado del fondo negro EXTERIOR
(inundación desde los bordes, con borde suave; las zonas oscuras internas se conservan);
separación por componentes conexos; normalización a lienzo cuadrado con margen uniforme,
centrado y proporciones intactas; máster PNG RGBA, PXO v8 (capas «Original adaptado» y
«Retoque», estructura de Pixelorama v1.2.4) y recurso de ejecución optimizado.
No redibuja, no retinta y no añade marcos ni fondos.

Uso: python3 -I tools/arte/preparar-art-global-02-3.py <lámina B11 (jpg/png)>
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
SRC = Path(sys.argv[1])
PHASE = ROOT / 'docs/arte/ART.GLOBAL.02.3'
ORIG, MASTER = PHASE / 'originales', PHASE / 'maestros'
RUNTIME = ROOT / 'public/ui/ornamental-global'
PXO_TEMPLATE = ROOT / 'docs/arte/ART.REL.05.3/maestros/A09.pxo'
for p in (ORIG, MASTER, RUNTIME):
    p.mkdir(parents=True, exist_ok=True)

# Orden de la lámina: tres columnas y dos filas.
ICONS = [('B11.01', 'mapa', 'Mapa del acto'), ('B11.02', 'ficha', 'Ficha del héroe'),
         ('B11.03', 'abandonar', 'Abandonar expedición'), ('B11.04', 'grimorio', 'Grimorio (hechizos)'),
         ('B11.05', 'grupo', 'Grupo'), ('B11.06', 'mochila', 'Mochila (equipo)')]
FILL = .88        # el icono ocupa el 88 % del lado mayor del lienzo cuadrado (margen uniforme del 6 %)
RUNTIME_SIDE = 160  # 2× el tamaño máximo de uso dentro de un medallón de 72 px


def sha(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def isolate(img: Image.Image) -> Image.Image:
    """Fondo negro conectado con el borde → transparente; los oscuros internos (visor, cubierta,
    vano de la puerta) no están conectados con el borde y se conservan opacos."""
    a = np.asarray(img.convert('RGB'), dtype=float)
    corners = np.concatenate([a[:16, :16].reshape(-1, 3), a[:16, -16:].reshape(-1, 3), a[-16:, :16].reshape(-1, 3), a[-16:, -16:].reshape(-1, 3)])
    bg = np.median(corners, axis=0)
    signal = np.max(np.abs(a - bg), axis=2)
    lab, _ = ndimage.label(signal < 22)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    background = np.isin(lab, border[border > 0])
    alpha = np.where(background, np.clip((signal - 5) / 34, 0, 1), 1.0)
    alpha[alpha < .05] = 0
    color = np.clip((a - bg * (1 - alpha[..., None])) / np.maximum(alpha[..., None], 1e-5), 0, 255)
    color[alpha == 0] = 0
    return Image.fromarray(np.dstack((color, alpha * 255)).round().astype('uint8'), 'RGBA')


def write_pxo(img: Image.Image, path: Path, name: str) -> int:
    with zipfile.ZipFile(PXO_TEMPLATE) as z:
        data = json.loads(z.read('data.json'))
        mimetype = z.read('mimetype')
    w, h = img.size
    data.update(size_x=w, size_y=h, tile_mode_x_basis_x=w, tile_mode_y_basis_y=h, current_layer=1)
    data['export_profile']['file_name'] = json.dumps(name)
    data['export_profile']['directory_path'] = '""'
    data['frames'][0]['cels'] = [{**data['frames'][0]['cels'][0], 'image_size': f'Vector2i({w}, {h})'} for _ in range(2)]
    preview = img.copy()
    preview.thumbnail((256, 256))
    buf = io.BytesIO()
    preview.save(buf, format='PNG')
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('data.json', json.dumps(data, ensure_ascii=False))
        z.writestr('mimetype', mimetype)
        z.writestr('preview.png', buf.getvalue())
        z.writestr('image_data/frames/1/', b'')
        z.writestr('image_data/frames/1/layer_1', img.convert('RGBA').tobytes())   # Original adaptado
        z.writestr('image_data/frames/1/indices_layer_1', b'\x00')
        z.writestr('image_data/frames/1/layer_2', bytes(w * h * 4))                 # Retoque
        z.writestr('image_data/frames/1/indices_layer_2', b'\x00')
    with zipfile.ZipFile(path) as z:  # verificación de ida y vuelta
        d = json.loads(z.read('data.json'))
        back = Image.frombytes('RGBA', (d['size_x'], d['size_y']), z.read('image_data/frames/1/layer_1'))
    return int(np.abs(np.asarray(back, dtype=int) - np.asarray(img.convert('RGBA'), dtype=int)).max())


def main() -> None:
    original = ORIG / f'B11-iconos-navegacion-original{SRC.suffix.lower()}'
    shutil.copy2(SRC, original)
    sheet = Image.open(original).convert('RGB')
    iso = isolate(sheet)
    alpha = np.asarray(iso.getchannel('A')) > 24
    # Componentes del primer plano, agrupados por celda (3 × 2) según su centro de masas.
    lab, n = ndimage.label(ndimage.binary_dilation(alpha, iterations=6))
    cw, ch = sheet.width / 3, sheet.height / 2
    boxes: dict[int, list[int]] = {}
    for idx, sl in enumerate(ndimage.find_objects(lab), start=1):
        if sl is None:
            continue
        area = int((lab[sl] == idx).sum())
        if area < 400:  # motas de compresión aisladas
            continue
        cy, cx = ndimage.center_of_mass(lab == idx)
        cell = int(cy // ch) * 3 + int(cx // cw)
        y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
        b = boxes.setdefault(cell, [x0, y0, x1, y1])
        boxes[cell] = [min(b[0], x0), min(b[1], y0), max(b[2], x1), max(b[3], y1)]
    assert sorted(boxes) == list(range(6)), boxes
    rows = []
    for cell, (rid, name, func) in enumerate(ICONS):
        x0, y0, x1, y1 = boxes[cell]
        # El recorte por componentes incluye el halo del desmatizado (dilatación de 6 px).
        piece = iso.crop((x0, y0, x1, y1))
        tight = piece.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
        piece = piece.crop(tight)
        side = round(max(piece.size) / FILL)
        canvas = Image.new('RGBA', (side, side))
        canvas.paste(piece, ((side - piece.width) // 2, (side - piece.height) // 2))
        mpath, ppath = MASTER / f'{rid}-{name}.png', MASTER / f'{rid}.pxo'
        canvas.save(mpath, optimize=True)
        delta = write_pxo(canvas, ppath, rid)
        run = canvas.convert('RGBa').resize((RUNTIME_SIDE, RUNTIME_SIDE), Image.Resampling.LANCZOS).convert('RGBA')
        rpath = RUNTIME / f'icono-{name}.png'
        run.save(rpath, optimize=True)
        rows.append({'id': rid, 'name': name, 'function': func, 'original': original.relative_to(ROOT).as_posix(),
                     'sourceSha256': sha(original), 'sourceSize': list(sheet.size),
                     'crop': [x0 + tight[0], y0 + tight[1], x0 + tight[2], y0 + tight[3]],
                     'iconSize': list(piece.size), 'aspect': round(piece.width / piece.height, 4),
                     'master': mpath.relative_to(ROOT).as_posix(), 'masterSize': list(canvas.size), 'masterSha256': sha(mpath),
                     'fill': FILL, 'pxo': ppath.relative_to(ROOT).as_posix(), 'pxoSha256': sha(ppath),
                     'pxoVersion': 8, 'pxoLayers': ['Original adaptado', 'Retoque'], 'pxoRoundTripMaxDelta': delta,
                     'runtime': rpath.relative_to(ROOT).as_posix(), 'runtimeSize': [RUNTIME_SIDE, RUNTIME_SIDE],
                     'runtimeBytes': rpath.stat().st_size, 'runtimeSha256': sha(rpath),
                     'alphaExtrema': list(canvas.getchannel('A').getextrema()),
                     'transparency': 'fondo exterior transparente con borde suave; oscuros internos opacos'})
        print(rid, name, piece.size, '→', canvas.size, 'pxo Δ', delta)
    (PHASE / 'manifiesto.json').write_text(json.dumps({'fase': 'ART.GLOBAL.02.3', 'lamina': 'B11', 'iconos': rows},
                                                      ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
