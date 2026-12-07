#!/usr/bin/env python3
"""ART.MAP.POC.02 — Ajuste de la rejilla isométrica a las juntas del pavimento de una ilustración.

    python3 -I tools/arte/ajustar-rejilla.py <imagen.png> <x0,y0,x1,y1 zona de pavimento libre> [ancho_min,ancho_max]

Busca el rombo (ancho W, pendiente s = alto/ancho) y el origen que hacen coincidir los bordes de las casillas con las
juntas de las losas: para cada candidato mide el gradiente de la imagen perpendicular a cada familia de líneas en los
puntos que caen sobre ellas, dividido por el gradiente medio (1,0 = azar; cuanto más alto, mejor encaja). Primero una
pasada gruesa y luego una fina alrededor del mejor resultado. Imprime los valores listos para `grid` en stages.ts
(origin, u, v). Conviene elegir una zona de pavimento sin objetos grandes; las losas suelen medir media casilla.
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

img = np.asarray(Image.open(sys.argv[1]).convert('L'), dtype=float)
x0, y0, x1, y1 = map(int, sys.argv[2].split(','))
wmin, wmax = map(int, (sys.argv[3] if len(sys.argv) > 3 else '100,150').split(','))
gx, gy = ndimage.sobel(img, 1), ndimage.sobel(img, 0)
ys, xs = np.mgrid[y0:y1:2, x0:x1:2]
pts = np.c_[xs.ravel(), ys.ravel()]
G = np.c_[gx[pts[:, 1], pts[:, 0]], gy[pts[:, 1], pts[:, 0]]]
gmean = np.abs(G).mean() * 2


def score(w, s, ox, oy):
    ux, uy = w / 2, w / 2 * s
    dx, dy = pts[:, 0] - ox, pts[:, 1] - oy
    i, j = (dx / ux + dy / uy) / 2, (dy / uy - dx / ux) / 2
    di, dj = np.abs(i - np.round(i)), np.abs(j - np.round(j))
    nu = np.array([-uy, ux]) / np.hypot(ux, uy)
    nv = np.array([uy, ux]) / np.hypot(ux, uy)
    gi, gj = np.abs(G @ nv), np.abs(G @ nu)
    a, b = di < 0.04, dj < 0.04
    return (gi[a].mean() + gj[b].mean()) / gmean


cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
best = []
for w in range(wmin, wmax + 1, 2):
    for s in (0.44, 0.454, 0.47, 0.5):
        for fx in np.linspace(0, 1, 10, endpoint=False):
            for fy in np.linspace(0, 1, 10, endpoint=False):
                best.append((score(w, s, cx + fx * w / 2, cy + fy * w * s), w, s, cx + fx * w / 2, cy + fy * w * s))
best.sort(reverse=True)
_, w0, s0, ox0, oy0 = best[0]
fine = []
for w in np.arange(w0 - 3, w0 + 4, 1):
    for s in np.arange(s0 - 0.02, s0 + 0.0201, 0.005):
        for ox in np.arange(ox0 - 12, ox0 + 13, 2):
            for oy in np.arange(oy0 - 9, oy0 + 10, 1.5):
                fine.append((score(w, s, ox, oy), w, s, ox, oy))
fine.sort(reverse=True)
for q, w, s, ox, oy in fine[:5]:
    print(f'encaje {q:.3f}  grid: {{ origin: [{ox:.1f}, {oy:.1f}], u: [{w / 2:.1f}, {w / 2 * s:.1f}], v: [{-w / 2:.1f}, {w / 2 * s:.1f}] }}')
