"""Proyecta las vistas frontal y trasera de la hoja de referencia sobre la malla
generada (sin textura) y guarda un GLB con colores por vertice.

Uso: python3 texturize.py entrada.glb salida.glb
"""
import os
import sys
import numpy as np
import trimesh
import cv2
from scipy import ndimage
from scipy.sparse import coo_matrix

SHEET = os.environ.get('VARKHAN_SHEET', 'Hoja_de_referencia_3D_de_Varkhan.png')
BG = np.array([33, 28, 29])


def load_mesh(path):
    m = trimesh.load(path, force='mesh', process=True)
    m.merge_vertices()
    parts = m.split(only_watertight=False)
    big = max(len(p.faces) for p in parts)
    keep = [p for p in parts if len(p.faces) > big * 0.02]
    print('componentes', len(parts), 'conservadas', len(keep))
    m = trimesh.util.concatenate(keep)
    return m


def remove_needle(m):
    """Elimina la aguja espuria que sale de la mano de obsidiana hacia delante."""
    v = m.vertices - m.vertices.mean(0)
    body_z = np.percentile(v[:, 2], 98.5)
    bad_v = (v[:, 2] > 0.16) & (v[:, 0] < -0.72) & (v[:, 1] > 0.25) & (v[:, 1] < 0.45)
    keep = ~bad_v[m.faces].any(1)
    print('aguja: vertices', int(bad_v.sum()), 'caras eliminadas', int((~keep).sum()))
    m.update_faces(keep)
    m.remove_unreferenced_vertices()
    parts = m.split(only_watertight=False)
    big = max(len(p.faces) for p in parts)
    return trimesh.util.concatenate([p for p in parts if len(p.faces) > big * 0.02])


def view_crop(box, mask_rects=()):
    """Recorta una vista de la hoja y devuelve (rgb, mascara de silueta)."""
    sheet = cv2.cvtColor(cv2.imread(SHEET), cv2.COLOR_BGR2RGB)
    x0, y0, x1, y1 = box
    img = sheet[y0:y1, x0:x1].copy()
    for (a, b, c, d) in mask_rects:
        img[b:d, a:c] = BG
    diff = np.abs(img.astype(int) - BG).sum(2)
    mask = diff > 30
    mask = ndimage.binary_opening(mask, iterations=1)
    mask = ndimage.binary_fill_holes(ndimage.binary_closing(mask, iterations=2))
    lab, n = ndimage.label(mask)
    if n > 1:  # quedarse con la silueta principal
        sizes = ndimage.sum(mask, lab, range(1, n + 1))
        mask = lab == (1 + int(np.argmax(sizes)))
    return img, mask


def bbox(mask):
    ys, xs = np.nonzero(mask)
    return xs.min(), xs.max(), ys.min(), ys.max()


def splat_depth(px, py, depth, shape, grow=2):
    """Z-buffer aproximado por salpicado de vertices (la malla es densa)."""
    h, w = shape
    buf = np.full(shape, np.inf)
    ix = np.clip(np.round(px).astype(int), 0, w - 1)
    iy = np.clip(np.round(py).astype(int), 0, h - 1)
    np.minimum.at(buf, (iy, ix), depth)
    buf = ndimage.minimum_filter(buf, size=2 * grow + 1)
    return buf, ix, iy


def project(verts, normals, img, mask, mirror, eps):
    """Color + peso para cada vertice visto desde una vista ortografica.
    Frente: mira desde +Z (profundidad = -z). Espalda: desde -Z, imagen espejada."""
    x, y, z = verts[:, 0], verts[:, 1], verts[:, 2]
    if mirror:
        x, depth, facing = -x, z, -normals[:, 2]
    else:
        depth, facing = -z, normals[:, 2]
    bx0, bx1, by0, by1 = bbox(mask)
    sx = (bx1 - bx0) / (x.max() - x.min())
    sy = (by1 - by0) / (y.max() - y.min())
    px = bx0 + (x - x.min()) * sx
    py = by0 + (y.max() - y) * sy
    buf, ix, iy = splat_depth(px, py, depth, mask.shape)
    visible = depth <= buf[iy, ix] + eps
    inside = mask[iy, ix]
    # muestreo bilineal del color
    col = np.stack([ndimage.map_coordinates(img[..., c].astype(float), [py, px], order=1)
                    for c in range(3)], 1)
    w = np.clip(facing, 0, 1) ** 1.5 * visible * inside
    return col, w, (sx, sy)


def project_side(verts, normals, img, mask, right, eps):
    """Lateral derecho del personaje (camara en -X; la cara mira a la derecha de la
    imagen = +Z). El izquierdo usa la imagen espejada (camara en +X, derecha = -Z)."""
    x, y, z = verts[:, 0], verts[:, 1], verts[:, 2]
    if right:
        u, depth, facing = z, x, -normals[:, 0]
    else:
        u, depth, facing = -z, -x, normals[:, 0]
    bx0, bx1, by0, by1 = bbox(mask)
    s = (by1 - by0) / (y.max() - y.min())          # escala uniforme por altura
    core = ~((y > y.min() + 0.55 * (y.max() - y.min())) & (np.abs(x) > 0.3))  # todo menos brazos
    trunk = np.abs(x) < 0.3
    ucen = 0.5 * (u[trunk].min() + u[trunk].max())
    # centro horizontal de la silueta en la franja de las piernas (sin brazos)
    rows = slice(int(by0 + 0.62 * (by1 - by0)), by1)
    cols = np.nonzero(mask[rows].any(0))[0]
    mcen = 0.5 * (cols.min() + cols.max())
    py = by0 + (y.max() - y) * s
    px = mcen + (u - ucen) * s
    buf, ix, iy = splat_depth(px, py, depth, mask.shape)
    visible = depth <= buf[iy, ix] + eps
    inside = mask[iy, ix]
    # filas de la hoja donde el brazo bajado tapa el costado: excluir
    arm_rows = (py > by0 + 0.17 * (by1 - by0)) & (py < by0 + 0.52 * (by1 - by0))
    col = np.stack([ndimage.map_coordinates(img[..., c].astype(float), [py, px], order=1)
                    for c in range(3)], 1)
    w = np.clip(facing, 0, 1) ** 2 * visible * inside * core * ~arm_rows
    return col, w


def diffuse_fill(mesh, colors, known, iters=400):
    """Rellena vertices sin color promediando vecinos (laterales ocultos)."""
    e = mesh.edges_unique
    n = len(mesh.vertices)
    A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])),
                   shape=(n, n)).tocsr()
    c = colors.copy()
    k = known.astype(float)
    for _ in range(iters):
        if k.min() > 0:
            break
        s = A @ (c * k[:, None])
        cnt = A @ k
        upd = (k == 0) & (cnt > 0)
        c[upd] = s[upd] / cnt[upd, None]
        k[upd] = 1
    # suavizado tipo Laplaciano solo en lo rellenado (evita manchas planas)
    free = ~known
    deg = np.asarray(A.sum(1)).ravel()
    for _ in range(60):
        avg = (A @ c) / np.maximum(deg, 1)[:, None]
        c[free] = avg[free]
    return c


def main(src, dst):
    mesh = remove_needle(load_mesh(src))
    v = mesh.vertices.copy()
    # Normalizar: Y arriba, centrar
    v -= v.mean(0)
    mesh.vertices = v
    nrm = mesh.vertex_normals

    front_img, front_mask = view_crop((150, 0, 690, 512), [(0, 0, 40, 160)])
    back_img, back_mask = view_crop((900, 0, 1460, 512))

    eps = 0.02
    best = None
    for flip in (FLIP,):
        vv = v * np.array([-1, 1, -1]) if flip else v
        nn = nrm * np.array([-1, 1, -1]) if flip else nrm
        cf, wf, _ = project(vv, nn, front_img, front_mask, False, eps)
        cb, wb, _ = project(vv, nn, back_img, back_mask, True, eps)
        # puntuacion: los vertices frontales visibles deben caer en piel/cuerpo,
        # comparamos el color del frente vs espalda con el reverso (espalda tiene trenza)
        score = (wf > 0).sum() + (wb > 0).sum()
        # desempate por consistencia de color entre vistas en zonas laterales
        if best is None or score > best[0]:
            best = (score, flip, cf, wf, cb, wb, vv, nn)
    score, flip, cf, wf, cb, wb, vv, nn = best
    print('flip', flip, 'front', (wf > 0).sum(), 'back', (wb > 0).sum(), 'of', len(v))

    # Vistas laterales (solo cabeza y piernas: en la hoja los brazos estan bajados)
    side_img, side_mask = view_crop((700, 0, 890, 512))
    cs_r, ws_r = project_side(vv, nn, side_img, side_mask, right=True, eps=eps)
    cs_l, ws_l = project_side(vv, nn, side_img[:, ::-1].copy(), side_mask[:, ::-1].copy(), right=False, eps=eps)
    print('side r', int((ws_r > 0).sum()), 'side l', int((ws_l > 0).sum()))
    cf = (cf * wf[:, None] + cs_r * ws_r[:, None] + cs_l * ws_l[:, None])
    wf = wf + ws_r + ws_l
    cf = np.divide(cf, wf[:, None], out=np.zeros_like(cf), where=wf[:, None] > 0)

    wsum = wf + wb
    known = wsum > 1e-3
    col = np.zeros((len(v), 3))
    col[known] = (cf[known] * wf[known, None] + cb[known] * wb[known, None]) / wsum[known, None]
    col = diffuse_fill(mesh, col, known)

    mesh.vertices = vv
    rgba = np.c_[np.clip(col, 0, 255), np.full(len(v), 255)].astype(np.uint8)
    mesh.visual = trimesh.visual.ColorVisuals(mesh, vertex_colors=rgba)
    mesh.export(dst)
    print('saved', dst, len(mesh.faces), 'faces')


if __name__ == '__main__':
    FLIP = len(sys.argv) > 3 and sys.argv[3] == 'flip'
    main(sys.argv[1], sys.argv[2])
