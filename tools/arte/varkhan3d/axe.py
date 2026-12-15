"""Hacha de Varkhan en 3D a partir del despiece de la hoja de referencia.

Se recorta el hacha (hoja doble con runas, mango forrado de cuero), se separa del fondo y se convierte en un
campo de alturas simetrico: el mango tiene seccion circular y las hojas se afilan hasta el filo. Los colores son
los de la propia imagen (anverso y reverso). Ejes locales: u a lo largo del mango (0 = pomo, L = cabeza),
v perpendicular en el plano de las hojas, w grosor.
"""
import os
import numpy as np
import cv2
import trimesh
from scipy import ndimage

SHEET = os.environ.get('VARKHAN_SHEET', 'Hoja_de_referencia_3D_de_Varkhan.png')
BOX = (888, 704, 1408, 856)          # x0, y0, x1, y1 en la hoja
HANDLE_Y = (767, 791)                # franja del mango (y en la hoja)
HEAD_X1 = 1058                       # fin de la cabeza (las hojas) en x
LENGTH_M = 1.30                      # longitud total del hacha


def build(cell=2):
    sheet = cv2.cvtColor(cv2.imread(SHEET), cv2.COLOR_BGR2RGB)
    x0, y0, x1, y1 = BOX
    img = sheet[y0:y1, x0:x1].astype(np.float32)
    bg = np.array([33, 28, 29], np.float32)
    diff = np.abs(img - bg).sum(2)
    mask = diff > 34
    yy, xx = np.mgrid[0:img.shape[0], 0:img.shape[1]]
    gx = xx + x0
    gy = yy + y0
    in_band = (gy >= HANDLE_Y[0]) & (gy <= HANDLE_Y[1])
    # fuera de la cabeza solo vale la franja del mango (encima asoma el faldon de otra pieza del despiece)
    mask &= (gx <= HEAD_X1) | in_band
    mask = ndimage.binary_opening(mask, iterations=1)
    mask = ndimage.binary_fill_holes(ndimage.binary_closing(mask, iterations=2))
    lab, n = ndimage.label(mask)
    mask = lab == (1 + int(np.argmax(ndimage.sum(mask, lab, range(1, n + 1)))))

    px_per_m = np.ptp(mask.any(0).nonzero()[0]) / LENGTH_M
    # grosor (medio) en metros: mango circular, hojas afiladas por distancia al borde
    hc = 0.5 * (HANDLE_Y[0] + HANDLE_Y[1]) - y0
    r = 0.5 * (HANDLE_Y[1] - HANDLE_Y[0])
    dist = ndimage.distance_transform_edt(mask)
    half = np.where(in_band | (gx > HEAD_X1),
                    np.sqrt(np.clip(r * r - (yy - hc) ** 2, 0, None)) / px_per_m,
                    np.minimum(dist / px_per_m * 0.18, 0.022))
    # el ojo central de la cabeza (donde entra el mango) mas grueso
    eye = (np.abs(yy - hc) < 24) & (gx > 905) & (gx < 1000)
    half = np.where(eye, np.maximum(half, 0.028), half)

    H, W = mask.shape
    gy_, gx_ = np.mgrid[0:H:cell, 0:W:cell]
    m = mask[gy_, gx_]
    idx = -np.ones(m.shape, int)
    idx[m] = np.arange(m.sum())
    u = (W - 1 - gx_[m]) / px_per_m        # pomo (derecha de la imagen) en u = 0
    v = -(gy_[m] - hc) / px_per_m
    w = half[gy_[m], gx_[m]]
    col = img[gy_[m], gx_[m]]
    nverts = m.sum()
    verts = np.r_[np.c_[u, v, w], np.c_[u, v, -w]]
    cols = np.r_[col, col]
    faces = []
    a = idx[:-1, :-1]; b = idx[:-1, 1:]; c = idx[1:, 1:]; d = idx[1:, :-1]
    ok = (a >= 0) & (b >= 0) & (c >= 0) & (d >= 0)
    for (p, q, s) in ((a, b, c), (a, c, d)):
        f = np.c_[p[ok], q[ok], s[ok]]
        faces.append(f)
        faces.append(f[:, ::-1] + nverts)
    faces = np.vstack(faces)
    # costura del borde: une anverso y reverso en el contorno
    edge = ok.copy()
    mesh = trimesh.Trimesh(verts, faces, process=False)
    mesh.visual = trimesh.visual.ColorVisuals(mesh, vertex_colors=np.c_[np.clip(cols, 0, 255), np.full(len(cols), 255)].astype(np.uint8))
    info = {'length': float(u.max()), 'px_per_m': float(px_per_m)}
    return mesh, info


if __name__ == '__main__':
    mesh, info = build()
    print(info, len(mesh.vertices), len(mesh.faces))
    mesh.export('axe.glb')
