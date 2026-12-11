#!/usr/bin/env python3
"""ART.HERO.01.2.A · Varkhan, el Quebrantado: de los originales del director a las láminas del juego.

Entrada (intacta): docs/arte/ART.HERO.01.2.A/originales/
  varkhan_estatico_{se,so,ne,no}.jpg   sprites estáticos 1024×1024 sobre verde
  varkhan_reposo_se_lamina_2x2.jpg     reposo sureste, 4 fotogramas en rejilla 2×2 (celdas de 512)

Salida:
  public/iso/units/varkhan/varkhan_{se,sw,ne,nw}.png        tiras de 1 fila (SE: 4 fotogramas; resto: 1)
  docs/arte/ART.HERO.01.2.A/maestros/*.pxo / *.png          PXO v8 editables en Pixelorama + PNG cotejado
  docs/arte/ART.HERO.01.2.A/resultados/…                    variantes de resolución y hojas de inspección
  docs/arte/ART.HERO.01.2.A/manifest.json                   procedencia, sha256, escala, anclaje y métricas

Método (sin interpolación): los originales son pixel art reescalado a una retícula no entera (≈4 px en los
estáticos, ≈2,6 px en la lámina). Cada píxel de destino toma el **medoide** de los píxeles de figura de su bloque
de origen: siempre un color que ya existía, sin mezclas ni desenfoque. El fondo se separa por dominancia del
verde (G − máx(R, B)); el halo se elimina con un umbral amplio, despill del verde y limpieza de motas.

Uso: python3 -I tools/arte/procesar-varkhan-art-hero-01-2a.py
"""
from __future__ import annotations

import hashlib
import importlib.util
import json
import sys
import zipfile
import io
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
PHASE = ROOT / 'docs/arte/ART.HERO.01.2.A'
ORIG, MASTER, RESULTS = PHASE / 'originales', PHASE / 'maestros', PHASE / 'resultados'
RUNTIME = ROOT / 'public/iso/units/varkhan'
for p in (MASTER, RESULTS, RUNTIME):
    p.mkdir(parents=True, exist_ok=True)

_spec = importlib.util.spec_from_file_location('g02', ROOT / 'tools/arte/preparar-art-global-02.py')
g02 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(g02)
PXO_TEMPLATE: Path = g02.PXO_TEMPLATE

# ---------------------------------------------------------------- parámetros
#: G − máx(R, B) por encima del cual un píxel de origen es fondo (cubre el verde y sus mezclas con el contorno)
KEY_GREEN = 45
#: fracción de figura que debe tener un bloque de origen para que el píxel de destino sea opaco
COVER = 0.5
#: motas aisladas (en píxeles de destino) que se descartan
SPECK = 6
#: tolerancia de color (suma |ΔRGB|) bajo la que un píxel de piernas/botas del reposo se iguala al 1.er fotograma
LEG_TOL = 60
#: resoluciones evaluadas: fotograma cuadrado → alto del cuerpo (cabeza a suela). 168/192 reproduce la
#: altura en pantalla del bárbaro anterior (168 px sobre `tilePx` 177,8).
VARIANTS = {192: 168, 256: 224}
#: la que se publica en el juego (ver INFORME.md · «Resolución»)
RUNTIME_FRAME = 192

STATICS = {'se': 'varkhan_estatico_se.jpg', 'sw': 'varkhan_estatico_so.jpg',
           'ne': 'varkhan_estatico_ne.jpg', 'nw': 'varkhan_estatico_no.jpg'}
IDLE_SHEET = 'varkhan_reposo_se_lamina_2x2.jpg'
#: orden de lectura de la lámina 2×2: sup. izq., sup. der., inf. izq., inf. der. (x, y de la celda)
IDLE_CELLS = [(0, 0), (1, 0), (0, 1), (1, 1)]


def sha(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def key(rgb: np.ndarray) -> np.ndarray:
    """Máscara de figura: todo lo que no está dominado por el verde del croma."""
    r, g, b = (rgb[..., i].astype(np.int16) for i in range(3))
    return (g - np.maximum(r, b)) <= KEY_GREEN


def bbox(mask: np.ndarray) -> tuple[int, int, int, int]:
    ys, xs = np.nonzero(mask)
    return int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())


def clean_mask(mask: np.ndarray, min_area: int) -> np.ndarray:
    """Conserva la figura y quita motas sueltas (restos de compresión del verde)."""
    n, lab, st, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8), connectivity=8)
    keep = np.zeros(n, bool)
    keep[1:] = st[1:, cv2.CC_STAT_AREA] >= min_area
    return keep[lab]


def register(ref_rgb: np.ndarray, ref_m: np.ndarray, rgb: np.ndarray, m: np.ndarray, band: tuple[int, int], r: int = 10) -> tuple[int, int]:
    """Desplazamiento (dx, dy) que alinea las piernas y botas de un fotograma con las del primero.

    Sólo compara la franja inferior del cuerpo: la respiración del torso y el brillo de las grietas no influyen.
    """
    y0, y1 = band
    ref = ref_rgb[y0:y1].astype(np.int16) * ref_m[y0:y1, :, None]
    best, arg = 1e18, (0, 0)
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            mv = np.roll(np.roll(rgb, dy, 0), dx, 1)[y0:y1].astype(np.int16)
            mm = np.roll(np.roll(m, dy, 0), dx, 1)[y0:y1]
            d = np.abs(ref - mv * mm[:, :, None]).mean() + 40 * (ref_m[y0:y1] ^ mm).mean()
            if d < best:
                best, arg = d, (dx, dy)
    return arg


def medoid_downsample(rgb: np.ndarray, fg: np.ndarray, x0: float, y0: float, s: float, w: int, h: int) -> np.ndarray:
    """Reduce por bloques de `s` píxeles: opaco si el bloque es figura en ≥ COVER, color = medoide de su figura."""
    H, W = fg.shape
    ey = np.round(y0 + np.arange(h + 1) * s).astype(int)
    ex = np.round(x0 + np.arange(w + 1) * s).astype(int)
    B = int(np.ceil(s)) + 1
    out = np.zeros((h, w, 4), np.uint8)
    pad = B + 2
    rgbp = np.pad(rgb, ((pad, pad), (pad, pad), (0, 0)))
    fgp = np.pad(fg, pad)
    oy = np.arange(B)
    for i in range(h):
        ya, yb = ey[i], ey[i + 1]
        rows = ya + oy                                     # B filas candidatas
        rv = oy < (yb - ya)
        xa, xb = ex[:-1], ex[1:]
        cols = xa[:, None] + oy[None, :]                   # (w, B)
        cv = oy[None, :] < (xb - xa)[:, None]
        R = rows[None, :, None] + pad                      # (1, B, 1)
        C = cols[:, None, :] + pad                         # (w, 1, B)
        pix = rgbp[R, C].reshape(w, B * B, 3).astype(np.int32)
        valid = (rv[None, :, None] & cv[:, None, :]).reshape(w, B * B)
        f = fgp[R, C].reshape(w, B * B) & valid
        cover = f.sum(1) / np.maximum(1, valid.sum(1))
        d = np.abs(pix[:, :, None, :] - pix[:, None, :, :]).sum(-1)          # (w, n, n)
        d = np.where(f[:, None, :], d, 0).sum(-1)
        d = np.where(f, d, np.iinfo(np.int32).max)
        k = d.argmin(1)
        col = pix[np.arange(w), k]
        op = (cover >= COVER) & (f.sum(1) > 0)
        out[i, :, :3] = np.where(op[:, None], col, 0).astype(np.uint8)
        out[i, :, 3] = np.where(op, 255, 0)
    return out


def finish(rgba: np.ndarray) -> np.ndarray:
    """Despill del verde y limpieza de motas sobre el resultado reducido."""
    a = rgba.copy()
    m = clean_mask(a[..., 3] > 0, SPECK)
    a[~m] = 0
    r, g, b = (a[..., i].astype(np.int16) for i in range(3))
    g2 = np.minimum(g, np.maximum(r, b) + 4)
    a[..., 1] = np.where(m, g2, a[..., 1]).astype(np.uint8)
    return a


def foot_anchor(mask: np.ndarray) -> tuple[float, int]:
    """Punto de apoyo en la casilla: entre las dos botas.

    En vista isométrica una bota queda más abajo que la otra (la adelantada). Se toma la franja inferior del
    cuerpo (22 % del alto), se parte por su centro horizontal y se mide la suela de cada mitad: x = centro de la
    franja, y = media de las dos suelas. Así el centro de la casilla cae entre los pies en las cuatro vistas.
    """
    ys, xs = np.nonzero(mask)
    top, bottom = int(ys.min()), int(ys.max())
    sel = ys >= bottom - round(0.22 * (bottom - top))
    bx, by = xs[sel], ys[sel]
    mid = (bx.min() + bx.max()) / 2
    left, right = by[bx <= mid].max(), by[bx > mid].max()
    return float(mid), int(round((left + right) / 2))


def place(sprite: np.ndarray, fx: float, fy: int, frame: int, foot_y: int) -> np.ndarray:
    """Coloca el sprite en el fotograma con los pies en (frame/2, foot_y)."""
    can = np.zeros((frame, frame, 4), np.uint8)
    ox, oy = int(round(frame / 2 - fx)), foot_y - fy
    h, w = sprite.shape[:2]
    sx0, sy0 = max(0, -ox), max(0, -oy)
    dx0, dy0 = max(0, ox), max(0, oy)
    ww, hh = min(w - sx0, frame - dx0), min(h - sy0, frame - dy0)
    clip = (sprite[..., 3] > 0).sum() - (sprite[sy0:sy0 + hh, sx0:sx0 + ww, 3] > 0).sum()
    assert clip == 0, f'el sprite no cabe en el fotograma ({clip} px fuera)'
    can[dy0:dy0 + hh, dx0:dx0 + ww] = sprite[sy0:sy0 + hh, sx0:sx0 + ww]
    return can


def write_pxo(frames: list[Image.Image], path: Path, name: str, fps: float, tag: str | None) -> None:
    """PXO v8 (estructura de Pixelorama v1.2.4, plantilla del repositorio) con un fotograma por imagen."""
    with zipfile.ZipFile(PXO_TEMPLATE) as z:
        data = json.loads(z.read('data.json'))
        mimetype = z.read('mimetype')
    w, h = frames[0].size
    data.update(size_x=w, size_y=h, tile_mode_x_basis_x=w, tile_mode_y_basis_y=h, current_layer=0, current_frame=0, fps=fps)
    data['export_profile']['file_name'] = json.dumps(name)
    data['export_profile']['directory_path'] = '""'
    data['export_profile']['number_of_frames'] = str(len(frames))
    cel = {**data['frames'][0]['cels'][0], 'image_size': f'Vector2i({w}, {h})'}
    data['frames'] = [{'cels': [dict(cel), dict(cel)], 'duration': 1.0, 'metadata': {}} for _ in frames]
    data['tags'] = [{'name': tag, 'color': '(0.86, 0.12, 0.16, 1.0)', 'from': 1, 'to': len(frames), 'user_data': ''}] if tag else []
    prev = frames[0].copy()
    prev.thumbnail((256, 256))
    buf = io.BytesIO()
    prev.save(buf, format='PNG')
    blank = bytes(w * h * 4)
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('data.json', json.dumps(data, ensure_ascii=False))
        z.writestr('mimetype', mimetype)
        z.writestr('preview.png', buf.getvalue())
        for i, fr in enumerate(frames, 1):
            z.writestr(f'image_data/frames/{i}/', b'')
            z.writestr(f'image_data/frames/{i}/layer_1', fr.convert('RGBA').tobytes())   # Original adaptado
            z.writestr(f'image_data/frames/{i}/indices_layer_1', b'\x00')
            z.writestr(f'image_data/frames/{i}/layer_2', blank)                          # Retoque
            z.writestr(f'image_data/frames/{i}/indices_layer_2', b'\x00')


def verify_pxo(path: Path, frames: list[Image.Image]) -> int:
    """Reabre el PXO y compara cada fotograma con el PNG exportado (debe ser 0)."""
    with zipfile.ZipFile(path) as z:
        d = json.loads(z.read('data.json'))
        assert d['pxo_version'] == 8 and [l['name'] for l in d['layers']] == ['Original adaptado', 'Retoque']
        assert len(d['frames']) == len(frames)
        worst = 0
        for i, fr in enumerate(frames, 1):
            back = Image.frombytes('RGBA', (d['size_x'], d['size_y']), z.read(f'image_data/frames/{i}/layer_1'))
            worst = max(worst, int(np.abs(np.asarray(back, int) - np.asarray(fr.convert('RGBA'), int)).max()))
    return worst


def strip(frames: list[np.ndarray]) -> Image.Image:
    return Image.fromarray(np.concatenate(frames, axis=1), 'RGBA')


def inspection(frames: list[np.ndarray], path: Path, zoom: int = 3) -> None:
    """Hoja de inspección: fondo de cuadros, ampliación entera sin suavizado y línea de pies."""
    st = np.concatenate(frames, axis=1)
    h, w = st.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    chk = np.where(((yy // 8 + xx // 8) % 2)[..., None] == 0, 52, 70).astype(np.uint8).repeat(3, 2)
    a = st[..., 3:4] / 255
    comp = (st[..., :3] * a + chk * (1 - a)).astype(np.uint8)
    img = Image.fromarray(comp).resize((w * zoom, h * zoom), Image.NEAREST)
    img.save(path)


def process(frame: int, body: int) -> dict:
    # el apoyo va entre las botas: la adelantada baja hasta ~12 % del alto por debajo (margen de 24/192)
    foot_y = round(frame * 0.875)
    rep: dict = {'frame': [frame, frame], 'bodyPx': body, 'foot': [0.5, foot_y / frame], 'footPx': [frame / 2, foot_y]}
    out: dict[str, list[np.ndarray]] = {}

    # ---- reposo sureste: 4 fotogramas de la lámina 2×2
    sheet = np.asarray(Image.open(ORIG / IDLE_SHEET).convert('RGB'))
    cw, ch = sheet.shape[1] // 2, sheet.shape[0] // 2
    cells = [sheet[cy * ch:(cy + 1) * ch, cx * cw:(cx + 1) * cw] for cx, cy in IDLE_CELLS]
    masks = [clean_mask(key(c), 40) for c in cells]
    boxes = [bbox(m) for m in masks]
    x0r, y0r, x1r, y1r = boxes[0]
    band = (y1r - int(0.32 * (y1r - y0r)), y1r + 1)            # piernas y botas del primer fotograma
    shifts = [(0, 0)] + [register(cells[0], masks[0], cells[k], masks[k], band) for k in range(1, 4)]
    # una sola escala para los cuatro: la altura media (las diferencias de respiración se conservan)
    s = float(np.mean([b[3] - b[1] + 1 for b in boxes])) / body
    pad = 4 * s
    idle = []
    for k in range(4):
        dx, dy = shifts[k]
        # el bloque de origen se desplaza con el registro: piernas idénticas, torso con su respiración
        ox, oy = x0r - pad - dx, y0r - pad - dy
        w = int(np.ceil((x1r - x0r + 2 * pad) / s)) + 2
        h = int(np.ceil((y1r - y0r + 2 * pad) / s)) + 2
        idle.append(finish(medoid_downsample(cells[k], masks[k], ox, oy, s, w, h)))
    fx, fy = foot_anchor(idle[0][..., 3] > 0)
    out['se'] = [place(f, fx, fy, frame, foot_y) for f in idle]
    # Piernas y botas no se mueven en el reposo: las diferencias de color < LEG_TOL en esa franja son ruido de
    # compresión del original (el medoide elige otro píxel del bloque) y en bucle parpadean. Se toman del primer
    # fotograma. Torso, brazo y hacha (respiración y pulso de las grietas) no se tocan.
    band0 = foot_y - round(0.3 * body)
    before = [round(float(np.any(f[band0:] != out['se'][0][band0:], axis=2).mean() * 100), 2) for f in out['se']]
    ref = out['se'][0][band0:].astype(np.int16)
    for f in out['se'][1:]:
        cur = f[band0:].astype(np.int16)
        same = (cur[..., 3] == ref[..., 3]) & (np.abs(cur[..., :3] - ref[..., :3]).sum(-1) < LEG_TOL)
        f[band0:][same] = out['se'][0][band0:][same]
    rep_legs_before = before
    rep['idle'] = {'sourceCell': [cw, ch], 'order': 'sup. izq. → sup. der. → inf. izq. → inf. der.',
                   'scaleSrcPerPx': round(s, 4), 'registration': [list(map(int, d)) for d in shifts],
                   'sourceHeights': [b[3] - b[1] + 1 for b in boxes]}

    # ---- estáticos (SE, SO, NE, NO): la SE estática no se publica (la sustituye el reposo) pero se mide igual
    rep['static'] = {}
    for d, name in STATICS.items():
        rgb = np.asarray(Image.open(ORIG / name).convert('RGB'))
        m = clean_mask(key(rgb), 80)
        x0, y0, x1, y1 = bbox(m)
        s2 = (y1 - y0 + 1) / body
        pad2 = 4 * s2
        w = int(np.ceil((x1 - x0 + 2 * pad2) / s2)) + 2
        h = int(np.ceil((y1 - y0 + 2 * pad2) / s2)) + 2
        spr = finish(medoid_downsample(rgb, m, x0 - pad2, y0 - pad2, s2, w, h))
        fx, fy = foot_anchor(spr[..., 3] > 0)
        out[d if d != 'se' else 'se_static'] = [place(spr, fx, fy, frame, foot_y)]
        rep['static'][d] = {'source': name, 'scaleSrcPerPx': round(s2, 4), 'sourceBox': [x0, y0, x1, y1]}

    # ---- métricas de estabilidad del reposo (en píxeles de destino)
    st = []
    for f in out['se']:
        m = f[..., 3] > 0
        x0, y0, x1, y1 = bbox(m)
        ffx, ffy = foot_anchor(m)
        st.append({'bbox': [x0, y0, x1, y1], 'foot': [ffx, ffy], 'opaque': int(m.sum())})
    legs = [f[foot_y - round(0.3 * body):] for f in out["se"]]
    rep['idleStability'] = {
        'frames': st,
        'legsDiffPctBeforeStabilize': rep_legs_before,
        'legsDiffPct': [round(float((np.any(l != legs[0], axis=2)).mean() * 100), 2) for l in legs],
        'heightRangePx': max(b['bbox'][3] - b['bbox'][1] for b in st) - min(b['bbox'][3] - b['bbox'][1] for b in st),
    }
    rep['out'] = out
    return rep


def main() -> None:
    manifest: dict = {'phase': 'ART.HERO.01.2.A', 'hero': {'classId': 'barbaro', 'name': 'Varkhan', 'epithet': 'El Quebrantado'},
                      'originals': {p.name: {'sha256': sha(p), 'size': list(Image.open(p).size)} for p in sorted(ORIG.glob('*.jpg'))},
                      'method': __doc__.split('Método', 1)[1].split('Uso:')[0].strip(), 'variants': {}}
    for frame, body in VARIANTS.items():
        rep = process(frame, body)
        out = rep.pop('out')
        vdir = RESULTS / f'{frame}'
        vdir.mkdir(exist_ok=True)
        for d, frames in out.items():
            strip(frames).save(vdir / f'varkhan_{d}.png')
            inspection(frames, vdir / f'inspeccion_{d}.png', 3 if frame == 192 else 2)
        manifest['variants'][str(frame)] = rep
        if frame != RUNTIME_FRAME:
            continue
        files = {}
        for d in ('se', 'sw', 'ne', 'nw'):
            frames = out[d]
            img = strip(frames)
            rt = RUNTIME / f'varkhan_{d}.png'
            img.save(rt)
            pil = [Image.fromarray(f, 'RGBA') for f in frames]
            mp = MASTER / f'varkhan_{d}.pxo'
            write_pxo(pil, mp, f'varkhan_{d}', fps=2.0, tag='reposo' if len(frames) > 1 else None)
            img.save(MASTER / f'varkhan_{d}.png')
            files[d] = {'runtime': rt.relative_to(ROOT).as_posix(), 'sha256': sha(rt), 'size': list(img.size),
                        'cols': len(frames), 'pxo': mp.relative_to(ROOT).as_posix(), 'pxoVersion': 8,
                        'pxoLayers': ['Original adaptado', 'Retoque'], 'pxoRoundTripMaxDelta': verify_pxo(mp, pil),
                        'origin': 'adaptado', 'state': 'integrado · pendiente de aprobación visual del director'}
        manifest['runtime'] = {'frame': RUNTIME_FRAME, 'files': files}
    (PHASE / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n')
    print(json.dumps({k: {kk: vv for kk, vv in v.items() if kk in ('idle', 'idleStability')} for k, v in manifest['variants'].items()}, indent=1))


if __name__ == '__main__':
    sys.exit(main())
