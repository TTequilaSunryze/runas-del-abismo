#!/usr/bin/env python3
"""ART.HERO.01.2.B · Varkhan: variantes de resolución desde los originales, para compararlas en el juego real.

Corrige la cadena de ART.HERO.01.2.A (reducción por medoide a 192 px, sin filtrado): todo parte de los originales
intactos de docs/arte/ART.HERO.01.2.A/originales y se resamplea **una sola vez** (o ninguna).

1. Croma a resolución nativa: fondo si G − máx(R, B) > 45; motas fuera; erosión de 1 px del borde (el píxel de mezcla
   con el verde); despill fuerte (G ≤ máx(R, B)) en la franja de 4 px junto al borde y suave (+4) en el resto.
   Alfa duro a resolución nativa: el antialias lo pone el remuestreo.
2. Reposo SE: cuatro celdas 512 (orden sup. izq. → sup. der. → inf. izq. → inf. der.), registro de piernas con el
   primer fotograma y estabilización del ruido JPEG en botas (|ΔRGB| < 45 → 1.er fotograma). Escala común.
3. Variantes: fotograma S × S con cuerpo S·168/192 y pies en (S/2, 0,875·S):
   - 192, 256, 384, 512: Lanczos con alfa premultiplicado (sin halos), una sola pasada desde el original,
     con caja de origen subpíxel para que el apoyo caiga exacto.
   - «original»: sin remuestreo. Fotograma propio por vista (cuerpo nativo · 192/168) y desplazamiento entero.
   Todas comparten el mismo tamaño visual en el tablero (el `tilePx` de cada vista es proporcional a su fotograma).

Uso: python3 -I tools/arte/variantes-varkhan-art-hero-01-2b.py
"""
from __future__ import annotations

import hashlib
import importlib.util
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ORIG = ROOT / 'docs/arte/ART.HERO.01.2.A/originales'
PHASE = ROOT / 'docs/arte/ART.HERO.01.2.B'
OUT = PHASE / 'variantes'

_spec = importlib.util.spec_from_file_location('a', ROOT / 'tools/arte/procesar-varkhan-art-hero-01-2a.py')
A = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(A)

SIZES = (192, 256, 384, 512)
#: variante publicada en el juego: la menor que el juego real no distingue de la original (ver INFORME.md)
RUNTIME = 384
#: proporción cuerpo/fotograma y apoyo vertical (las mismas de ART.HERO.01.2.A: mismo tamaño en el tablero)
BODY_K, FOOT_Y = 168 / 192, 0.875
LEG_TOL = 45
STATICS = {'sw': 'varkhan_estatico_so.jpg', 'ne': 'varkhan_estatico_ne.jpg', 'nw': 'varkhan_estatico_no.jpg'}


def sha(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def clean_rgba(rgb: np.ndarray, min_area: int) -> np.ndarray:
    """RGBA nativo con alfa duro, borde de mezcla erosionado y sin verde."""
    m = A.clean_mask(A.key(rgb), min_area)
    m = cv2.erode(m.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
    m = A.clean_mask(m, min_area)
    near = cv2.dilate((~m).astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool) & m
    r, g, b = (rgb[..., i].astype(np.int16) for i in range(3))
    mx = np.maximum(r, b)
    g2 = np.where(near, np.minimum(g, mx), np.minimum(g, mx + 4))
    out = np.zeros(rgb.shape[:2] + (4,), np.uint8)
    out[..., 0], out[..., 1], out[..., 2] = rgb[..., 0], g2.astype(np.uint8), rgb[..., 2]
    out[..., 3] = np.where(m, 255, 0)
    out[~m, :3] = 0
    return out


def resample(rgba: np.ndarray, foot: tuple[float, float], body: float, S: int) -> np.ndarray:
    """Una pasada Lanczos premultiplicada: el apoyo nativo cae en (S/2, FOOT_Y·S) y el cuerpo mide BODY_K·S."""
    s = (BODY_K * S) / body                      # px destino por px de origen
    pad = int(np.ceil(S / s))
    big = np.zeros((rgba.shape[0] + 2 * pad, rgba.shape[1] + 2 * pad, 4), np.uint8)
    big[pad:pad + rgba.shape[0], pad:pad + rgba.shape[1]] = rgba
    fx, fy = foot[0] + pad, foot[1] + pad
    box = (fx - (S / 2) / s, fy - (FOOT_Y * S) / s, fx + (S / 2) / s, fy + ((1 - FOOT_Y) * S) / s)
    im = np.array(Image.fromarray(big, 'RGBA').convert('RGBa').resize((S, S), Image.LANCZOS, box=box).convert('RGBA'))
    # el rebote de Lanczos deja algún píxel de borde casi transparente con tinte verde: sin verde en el borde
    edge = im[..., 3] < 255
    im[..., 1] = np.where(edge, np.minimum(im[..., 1], np.maximum(im[..., 0], im[..., 2])), im[..., 1])
    return im


def native_frame(rgba: np.ndarray, foot: tuple[float, float], F: int) -> np.ndarray:
    """Sin remuestreo: el original en un fotograma F × F con el apoyo en (F/2, FOOT_Y·F) (desplazamiento entero)."""
    can = np.zeros((F, F, 4), np.uint8)
    ox, oy = int(round(F / 2 - foot[0])), int(round(FOOT_Y * F - foot[1]))
    h, w = rgba.shape[:2]
    sx0, sy0, dx0, dy0 = max(0, -ox), max(0, -oy), max(0, ox), max(0, oy)
    ww, hh = min(w - sx0, F - dx0), min(h - sy0, F - dy0)
    can[dy0:dy0 + hh, dx0:dx0 + ww] = rgba[sy0:sy0 + hh, sx0:sx0 + ww]
    lost = int((rgba[..., 3] > 0).sum() - (can[..., 3] > 0).sum())
    assert lost == 0, f'{lost} px fuera del fotograma'
    return can


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    assets: dict[str, dict] = {}

    # ---- reposo SE
    sheet = np.asarray(Image.open(ORIG / A.IDLE_SHEET).convert('RGB'))
    cw, ch = sheet.shape[1] // 2, sheet.shape[0] // 2
    cells = [sheet[cy * ch:(cy + 1) * ch, cx * cw:(cx + 1) * cw] for cx, cy in A.IDLE_CELLS]
    rgbas = [clean_rgba(c, 40) for c in cells]
    masks = [r[..., 3] > 0 for r in rgbas]
    x0, y0, x1, y1 = A.bbox(masks[0])
    band = (y1 - int(0.32 * (y1 - y0)), y1 + 1)
    shifts = [(0, 0)] + [A.register(cells[0], masks[0], cells[k], masks[k], band) for k in range(1, 4)]
    for k, (dx, dy) in enumerate(shifts):
        rgbas[k] = np.roll(np.roll(rgbas[k], dy, 0), dx, 1)
    ref = rgbas[0].astype(np.int16)
    b0 = y1 - int(0.3 * (y1 - y0))
    for r in rgbas[1:]:
        cur = r.astype(np.int16)
        same = (cur[..., 3] == ref[..., 3]) & (np.abs(cur[..., :3] - ref[..., :3]).sum(-1) < LEG_TOL)
        same[:b0] = False
        r[same] = rgbas[0][same]
    heights = [A.bbox(r[..., 3] > 0)[3] - A.bbox(r[..., 3] > 0)[1] + 1 for r in rgbas]
    assets['se'] = {'frames': rgbas, 'body': float(np.mean(heights)), 'foot': A.foot_anchor(rgbas[0][..., 3] > 0),
                    'source': A.IDLE_SHEET, 'registration': [list(map(int, s)) for s in shifts], 'heights': heights}

    # ---- estáticos SO, NE, NO
    for d, name in STATICS.items():
        rgba = clean_rgba(np.asarray(Image.open(ORIG / name).convert('RGB')), 80)
        m = rgba[..., 3] > 0
        x0, y0, x1, y1 = A.bbox(m)
        assets[d] = {'frames': [rgba], 'body': float(y1 - y0 + 1), 'foot': A.foot_anchor(m), 'source': name}

    report: dict = {'phase': 'ART.HERO.01.2.B', 'originals': {p.name: sha(p) for p in sorted(ORIG.glob('*.jpg'))},
                    'method': __doc__.split('1. Croma', 1)[1].split('Uso:')[0].strip(), 'assets': {}, 'variants': {}}
    for d, a in assets.items():
        report['assets'][d] = {k: v for k, v in a.items() if k != 'frames'}

    for S in [*SIZES, 'original']:
        vdir = OUT / str(S)
        vdir.mkdir(exist_ok=True)
        rep = {}
        for d, a in assets.items():
            if S == 'original':
                F = int(round(a['body'] / BODY_K))
                frames = [native_frame(f, a['foot'], F) for f in a['frames']]
            else:
                F = S
                frames = [resample(f, a['foot'], a['body'], S) for f in a['frames']]
            strip = np.concatenate(frames, axis=1)
            p = vdir / f'varkhan_{d}.png'
            Image.fromarray(strip, 'RGBA').save(p)
            rep[d] = {'file': p.relative_to(ROOT).as_posix(), 'frame': F, 'cols': len(frames), 'bytes': p.stat().st_size,
                      'resamples': 0 if S == 'original' else 1, 'scale': round(BODY_K * F / a['body'], 4)}
        report['variants'][str(S)] = rep
        print(S, {d: (r['frame'], r['bytes']) for d, r in rep.items()})
    # ---- versión definitiva (ver INFORME.md): la variante RUNTIME al juego, con su PXO editable y verificado
    runtime_dir, master_dir = ROOT / 'public/iso/units/varkhan', PHASE / 'maestros'
    master_dir.mkdir(exist_ok=True)
    report['runtime'] = {'variant': RUNTIME, 'files': {}}
    for d in ('se', 'sw', 'ne', 'nw'):
        src = OUT / str(RUNTIME) / f'varkhan_{d}.png'
        strip = Image.open(src)
        dst = runtime_dir / f'varkhan_{d}.png'
        strip.save(dst)
        cols = report['variants'][str(RUNTIME)][d]['cols']
        F = report['variants'][str(RUNTIME)][d]['frame']
        frames = [strip.crop((i * F, 0, (i + 1) * F, F)) for i in range(cols)]
        pxo = master_dir / f'varkhan_{d}.pxo'
        A.write_pxo(frames, pxo, f'varkhan_{d}', fps=2.0, tag='reposo' if cols > 1 else None)
        strip.save(master_dir / f'varkhan_{d}.png')
        report['runtime']['files'][d] = {'runtime': dst.relative_to(ROOT).as_posix(), 'sha256': sha(dst), 'size': list(strip.size), 'cols': cols,
                                         'pxo': pxo.relative_to(ROOT).as_posix(), 'pxoRoundTripMaxDelta': A.verify_pxo(pxo, frames),
                                         'state': 'integrado · pendiente de aprobación visual del director'}
    (PHASE / 'variantes.json').write_text(json.dumps(report, ensure_ascii=False, indent=1) + '\n')


if __name__ == '__main__':
    main()
