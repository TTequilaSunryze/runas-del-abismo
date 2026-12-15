"""Exporta las tiras de Varkhan 3D con el estandar ART.HERO.01.2.B.

- Fotograma 384 x 384 (reposo, andar, herido) o 768 x 768 (ataque y muerte, que salen del cuadro de 384); en ambos
  el cuerpo mide 336 px de la cabeza a la suela y el apoyo cae en foot = [0.5, 0.875] del fotograma, asi que el
  tablero los coloca igual con el mismo `tilePx`.
- Render a doble resolucion y una unica reduccion Lanczos con alfa premultiplicado.
- Una tira PNG de una fila por orientacion y animacion: <salida>/varkhan3d_<anim>_<vista>.png
"""
import json
import os
import sys
import numpy as np
from PIL import Image, ImageEnhance
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pose import Varkhan, render, VIEW_YAW
import anims

BODY_PX = 336
FOOT = (0.5, 0.875)
SS = 2  # supermuestreo
SUPPORT = (-0.025, 0.0, 0.09)   # punto de apoyo entre las dos botas (centro de la casilla)


def calibrate(V):
    """px/metro a la resolucion final para que el cuerpo mida BODY_PX en la vista SE en reposo (sin hacha)."""
    P = anims.idle()[0]
    Rw = V.posed(dict(P, drop_axe=True))
    v, f, c = Rw
    im = render(v, f, c, VIEW_YAW['se'], 1024, 400, (512, 900), SUPPORT)
    ys = np.nonzero(im[..., 3].any(1))[0]
    return 400 * BODY_PX / (ys.max() - ys.min() + 1)


def finish(rgba_big, size):
    """Reduccion unica (Lanczos, alfa premultiplicado) y un toque de contraste para casar con el arte pintado."""
    a = rgba_big[..., 3:4].astype(np.float32) / 255
    pm = np.dstack([rgba_big[..., :3].astype(np.float32) * a, a[..., 0] * 255])
    im = Image.fromarray(np.clip(pm, 0, 255).astype(np.uint8), 'RGBA').resize((size, size), Image.LANCZOS)
    arr = np.asarray(im).astype(np.float32)
    al = arr[..., 3:4] / 255
    rgb = np.where(al > 0, arr[..., :3] / np.maximum(al, 1e-6), 0)
    out = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), 'RGB')
    out = ImageEnhance.Contrast(out).enhance(1.12)
    out = ImageEnhance.Color(out).enhance(1.08)
    return np.dstack([np.asarray(out), np.clip(arr[..., 3], 0, 255).astype(np.uint8)])


def frame(V, P, view, size, scale):
    v, f, c = V.posed(P)
    big = render(v, f, c, VIEW_YAW[view], size * SS, scale * SS,
                 (FOOT[0] * size * SS, FOOT[1] * size * SS), SUPPORT)
    return finish(big, size)


ANIMS = {
    # nombre: (poses, tamano de fotograma, ms por dibujo, dibujo de impacto)
    'idle': (lambda: anims.idle(), 384, 500, None),
    'walk': (lambda: anims.walk(), 384, 110, None),
    'attack': (lambda: anims.attack()[0], 768, 110, 3),
    'hurt': (lambda: anims.hurt(), 384, 110, None),
    'death': (lambda: anims.death(), 768, 150, None),
}


def main(out_dir, only=None):
    os.makedirs(out_dir, exist_ok=True)
    V = Varkhan()
    scale = calibrate(V)
    manifest = {'scale_px_per_m': scale, 'body_px': BODY_PX, 'foot': FOOT, 'strips': {}}
    for name, (fn, size, ms, hit) in ANIMS.items():
        if only and name not in only:
            continue
        poses = fn()
        for view in VIEW_YAW:
            frames = [frame(V, P, view, size, scale) for P in poses]
            strip = np.hstack(frames)
            path = os.path.join(out_dir, f'varkhan3d_{name}_{view}.png')
            Image.fromarray(strip, 'RGBA').save(path)
            manifest['strips'][f'{name}_{view}'] = {'file': os.path.basename(path), 'cols': len(frames), 'frame': size,
                                                    'ms': ms, 'hit': hit}
            print(path, strip.shape, flush=True)
    with open(os.path.join(out_dir, 'manifest.json'), 'w') as fh:
        json.dump(manifest, fh, indent=1)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2:] or None)
