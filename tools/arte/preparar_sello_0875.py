# Uso: python3 -I tools/arte/preparar_sello_0875.py original.jpg master_rgba.png geometria.json [public/map/effects/runic_seal.png]
"""ART.UI.08.7.5 — prepara map_runic_seal_v2 sin redibujar: fondo negro -> alfa.
Interior del anillo opaco (conserva banda oscura e inscripciones); el resplandor
y las chispas externas obtienen alfa por luminancia con despremultiplicado."""
import sys, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
src, dst, meta = sys.argv[1:4]
rgb = np.asarray(Image.open(src).convert('RGB')).astype(float)
m = rgb.max(2)
solid = nd.binary_closing(m > 28, structure=np.ones((5, 5)), iterations=2)
lab, n = nd.label(~solid)
sizes = nd.sum(np.ones_like(m), lab, range(1, n + 1))
big = np.argsort(sizes)[-2:] + 1
solid |= (~solid) & ~np.isin(lab, big)
lab2, n2 = nd.label(solid)
s2 = nd.sum(np.ones_like(m), lab2, range(1, n2 + 1))
ring = lab2 == (np.argmax(s2) + 1)
interior = nd.binary_erosion(ring, iterations=3)
# Alfa por luminancia (resplandor sobre negro), ruido JPEG <= 6 eliminado.
glow = np.clip((m - 6) / (255 - 6), 0, 1)
alpha = np.where(interior, 1.0, glow)
# Transición suave de 3 px entre el interior y el halo.
edge = nd.distance_transform_edt(~interior)
alpha = np.maximum(alpha, np.where(ring & (edge <= 3), np.clip(1 - edge / 4, 0, 1) * np.maximum(glow, .55), 0))
alpha = np.clip(alpha, 0, 1)
safe = np.maximum(alpha, 1e-6)[..., None]
color = np.where(interior[..., None], rgb, np.clip(rgb / safe, 0, 255))
color = np.where(alpha[..., None] > 0, color, 0)
out = np.dstack([color, alpha * 255]).round().astype(np.uint8)
ys, xs = np.nonzero(out[..., 3] > 0)
pad = 2
x0, x1, y0, y1 = max(xs.min() - pad, 0), min(xs.max() + pad + 1, out.shape[1]), max(ys.min() - pad, 0), min(ys.max() + pad + 1, out.shape[0])
crop = out[y0:y1, x0:x1]
Image.fromarray(crop, 'RGBA').save(dst, optimize=True)
# Geometría medida del anillo (sin medallones): elipse exterior e interior de la banda.
r = ring[y0:y1, x0:x1]
cy, cx = np.array(np.nonzero(r)).mean(1)
ang = np.radians(np.arange(0, 360, 1))
outer, inner = [], []
for t in ang:
    pts = []
    for s in np.arange(0, 700, .5):
        x, y = cx + s * np.cos(t), cy + s * np.sin(t)
        if not (0 <= int(y) < r.shape[0] and 0 <= int(x) < r.shape[1]): break
        pts.append(r[int(y), int(x)])
    pts = np.array(pts)
    idx = np.nonzero(pts)[0]
    inner.append(idx.min() * .5); outer.append(idx.max() * .5)
def fit(radii):
    # x = a cos t, y = b sin t con t angular: r(t)^2 = 1/(cos²/a²+sin²/b²)
    A = np.c_[np.cos(ang) ** 2, np.sin(ang) ** 2]; y = 1 / np.array(radii) ** 2
    # excluir los cuatro medallones (±14°)
    keep = np.ones_like(ang, bool)
    for c in (0, 90, 180, 270): keep &= np.abs(((np.degrees(ang) - c + 180) % 360) - 180) > 14
    k, *_ = np.linalg.lstsq(A[keep], y[keep], rcond=None)
    return float(1 / np.sqrt(k[0])), float(1 / np.sqrt(k[1]))
info = {"source": "map_runic_seal_v2 (JPEG 1024x1024 recibido)", "crop": [int(x0), int(y0), int(x1), int(y1)],
        "size": [int(crop.shape[1]), int(crop.shape[0])], "center": [round(float(cx), 2), round(float(cy), 2)],
        "outer": [round(v, 2) for v in fit(outer)], "inner": [round(v, 2) for v in fit(inner)],
        "opaque_pixels": int((crop[..., 3] == 255).sum()), "alpha_pixels": int((crop[..., 3] > 0).sum())}
json.dump(info, open(meta, 'w'), indent=2); print(info)
# Recurso de ejecución opcional (4º argumento): mitad de resolución con promediado
# premultiplicado, densidad equivalente a los dioramas al 100 %.
if len(sys.argv) > 4:
    half = Image.fromarray(crop, 'RGBA').convert('RGBa')
    half = half.resize((round(half.width / 2), round(half.height / 2)), Image.BOX).convert('RGBA')
    half.save(sys.argv[4], optimize=True)
