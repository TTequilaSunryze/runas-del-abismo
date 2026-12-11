#!/usr/bin/env python3
"""ART.HERO.01.5.B · Comparativa del ciclo esquelético con la lámina de caminar generada con Flow.

La lámina de Flow (originales/flow_caminar_se_3x2.jpg, 6 fotogramas en rejilla 3 × 2) se procesa con el mismo
estándar que el resto (croma nativo, escala común = alto medio, apoyo entre las botas del primer fotograma, un
Lanczos premultiplicado a 384). Se generan:
  - resultados/flow_caminar_384.png                tira de Flow normalizada
  - comparativas/esqueleto_vs_flow_{x1,x2}.gif     las dos animaciones lado a lado, mismo ciclo (≈ 0,9 s)
  - comparativas/esqueleto_vs_flow_fotogramas.png  fotogramas estáticos
  - métricas de estabilidad (apoyo, alto, ancho, píxeles de las botas) en comparativa.json

Uso: python3 -I tools/arte/comparar-caminar-art-hero-01-5b.py
"""
from __future__ import annotations

import importlib.util
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
PHASE = ROOT / 'docs/arte/ART.HERO.01.5.B'
RES, CMP = PHASE / 'resultados', PHASE / 'comparativas'
_spec = importlib.util.spec_from_file_location('b', ROOT / 'tools/arte/variantes-varkhan-art-hero-01-2b.py')
B = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(B)
A = B.A
CYCLE_MS = 880
BG = (40, 36, 48, 255)


def flow_frames() -> list[np.ndarray]:
    sheet = np.asarray(Image.open(PHASE / 'originales/flow_caminar_se_3x2.jpg').convert('RGB'))
    H, W = sheet.shape[:2]
    cw, ch = W // 3, H // 2
    cells = [sheet[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw] for r in range(2) for c in range(3)]
    rgbas = [B.clean_rgba(c, 60) for c in cells]
    heights = []
    for r in rgbas:
        x0, y0, x1, y1 = A.bbox(r[..., 3] > 0)
        heights.append(y1 - y0 + 1)
    body = float(np.mean(heights))
    foot = A.foot_anchor(rgbas[0][..., 3] > 0)
    return [B.resample(r, foot, body, 384) for r in rgbas]


def stats(frames: list[np.ndarray]) -> dict:
    """Estabilidad: apoyo (entre botas), alto y ancho de la figura por fotograma, en píxeles de 384."""
    out = []
    for f in frames:
        m = f[..., 3] > 128
        x0, y0, x1, y1 = A.bbox(m)
        fx, fy = A.foot_anchor(m)
        out.append({'apoyo': [round(fx, 1), fy], 'alto': y1 - y0 + 1, 'ancho': x1 - x0 + 1, 'techo': y0})
    alt = [o['alto'] for o in out]
    return {'fotogramas': out, 'variacionAlto': max(alt) - min(alt),
            'variacionApoyoX': round(max(o['apoyo'][0] for o in out) - min(o['apoyo'][0] for o in out), 1),
            'variacionTecho': max(o['techo'] for o in out) - min(o['techo'] for o in out)}


def on_bg(f: np.ndarray, zoom: int = 1) -> Image.Image:
    im = Image.new('RGBA', (384, 384), BG)
    im.alpha_composite(Image.fromarray(f, 'RGBA'))
    im = im.convert('RGB')
    return im.resize((384 * zoom, 384 * zoom), Image.NEAREST) if zoom > 1 else im


def main() -> None:
    CMP.mkdir(parents=True, exist_ok=True)
    skel = [np.asarray(Image.open(RES / f'caminar_{i}.png').convert('RGBA')) for i in range(8)]
    flow = flow_frames()
    Image.fromarray(np.concatenate(flow, axis=1), 'RGBA').save(RES / 'flow_caminar_384.png')
    # GIF lado a lado con el mismo ciclo: muestreo común cada 20 ms (esqueleto 8 × 110 ms, Flow 6 × 147 ms)
    for zoom in (1, 2):
        times = list(range(0, CYCLE_MS, 20))
        gif, durs = [], []
        last = None
        for t in times:
            a = skel[int(t / (CYCLE_MS / 8)) % 8]
            b = flow[int(t / (CYCLE_MS / 6)) % 6]
            key = (int(t / (CYCLE_MS / 8)) % 8, int(t / (CYCLE_MS / 6)) % 6)
            if key == last:
                durs[-1] += 20
                continue
            last = key
            W = 384 * zoom
            im = Image.new('RGB', (W * 2 + 10, W + 22), BG[:3])
            im.paste(on_bg(a, zoom), (0, 22))
            im.paste(on_bg(b, zoom), (W + 10, 22))
            d = ImageDraw.Draw(im)
            d.text((6, 5), 'Esqueleto 2D (8 fotogramas)', fill=(240, 220, 180))
            d.text((W + 16, 5), 'Flow (6 fotogramas)', fill=(240, 220, 180))
            gif.append(im)
            durs.append(20)
        gif[0].save(CMP / f'esqueleto_vs_flow_x{zoom}.gif', save_all=True, append_images=gif[1:], duration=durs, loop=0)
    # fotogramas estáticos
    W = 384
    sheet = Image.new('RGB', (W * 8, W * 2 + 44), BG[:3])
    d = ImageDraw.Draw(sheet)
    d.text((6, 4), 'Esqueleto 2D: contacto · bajada · paso · subida (x2 piernas)', fill=(240, 220, 180))
    for i, f in enumerate(skel):
        sheet.paste(on_bg(f), (i * W, 22))
    d.text((6, W + 26), 'Flow: 6 fotogramas', fill=(240, 220, 180))
    for i, f in enumerate(flow):
        sheet.paste(on_bg(f), (i * W, W + 44))
    sheet.save(CMP / 'esqueleto_vs_flow_fotogramas.png')
    for name, frames in (('esqueleto', skel), ('flow', flow)):
        g = [on_bg(f) for f in frames]
        g[0].save(CMP / f'{name}_caminar_x1.gif', save_all=True, append_images=g[1:], duration=int(CYCLE_MS / len(g)), loop=0)
    rep = {'cicloMs': CYCLE_MS, 'esqueleto': stats(skel), 'flow': stats(flow)}
    (PHASE / 'comparativa.json').write_text(json.dumps(rep, ensure_ascii=False, indent=1) + '\n')
    print(json.dumps({k: {kk: vv for kk, vv in v.items() if kk != 'fotogramas'} for k, v in rep.items() if isinstance(v, dict)}))


if __name__ == '__main__':
    main()
