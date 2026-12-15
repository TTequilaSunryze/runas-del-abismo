"""Rig de Varkhan: esqueleto, pesos de piel, cinematica directa/inversa y el hacha empunada a dos manos.

Convenciones del modelo: metros, Y arriba, mira hacia +Z, su lado derecho (brazo de obsidiana) en -X, pies en y=0.
Las rotaciones de cada pose son rotaciones locales (eje-angulo en grados, ejes del mundo en reposo) aplicadas en
la articulacion de cada hueso; la jerarquia las compone de la raiz hacia fuera.
"""
from __future__ import annotations
import math
import os
import numpy as np
import trimesh
from scipy.sparse import coo_matrix

HERE = os.path.dirname(os.path.abspath(__file__))

# nombre: (padre, cabeza, cola)
BONES: dict[str, tuple[str | None, tuple, tuple]] = {
    'pelvis': (None, (-0.01, 1.02, 0.02), (-0.01, 1.18, 0.02)),
    'spine': ('pelvis', (-0.01, 1.18, 0.02), (-0.01, 1.38, 0.01)),
    'chest': ('spine', (-0.01, 1.38, 0.01), (-0.01, 1.58, 0.02)),
    'neck': ('chest', (-0.02, 1.58, 0.02), (-0.02, 1.68, 0.04)),
    'head': ('neck', (-0.02, 1.68, 0.04), (-0.02, 1.90, 0.04)),
    'clav_R': ('chest', (-0.08, 1.50, 0.0), (-0.22, 1.47, 0.0)),
    'upper_R': ('clav_R', (-0.22, 1.47, 0.0), (-0.53, 1.42, 0.0)),
    'fore_R': ('upper_R', (-0.53, 1.42, 0.0), (-0.80, 1.36, 0.0)),
    'hand_R': ('fore_R', (-0.80, 1.36, 0.0), (-0.95, 1.32, 0.0)),
    'clav_L': ('chest', (0.07, 1.50, 0.0), (0.22, 1.47, 0.0)),
    'upper_L': ('clav_L', (0.22, 1.47, 0.0), (0.52, 1.43, 0.0)),
    'fore_L': ('upper_L', (0.52, 1.43, 0.0), (0.76, 1.40, 0.0)),
    'hand_L': ('fore_L', (0.76, 1.40, 0.0), (0.94, 1.36, 0.0)),
    'thigh_R': ('pelvis', (-0.12, 0.97, 0.02), (-0.19, 0.52, 0.02)),
    'shin_R': ('thigh_R', (-0.19, 0.52, 0.02), (-0.21, 0.12, 0.0)),
    'foot_R': ('shin_R', (-0.21, 0.12, 0.0), (-0.21, 0.03, 0.22)),
    'thigh_L': ('pelvis', (0.10, 0.97, 0.02), (0.17, 0.52, 0.02)),
    'shin_L': ('thigh_L', (0.17, 0.52, 0.02), (0.18, 0.12, 0.0)),
    'foot_L': ('shin_L', (0.18, 0.12, 0.0), (0.18, 0.03, 0.22)),
}
NAMES = list(BONES)
IDX = {n: i for i, n in enumerate(NAMES)}
HEAD = np.array([BONES[n][1] for n in NAMES], float)
TAIL = np.array([BONES[n][2] for n in NAMES], float)
PARENT = [IDX[BONES[n][0]] if BONES[n][0] else -1 for n in NAMES]


def rot(axis, deg):
    """Matriz de rotacion eje-angulo (grados)."""
    a = np.asarray(axis, float)
    a = a / (np.linalg.norm(a) + 1e-12)
    t = math.radians(deg)
    K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + math.sin(t) * K + (1 - math.cos(t)) * K @ K


def align(a, b):
    """Rotacion minima que lleva la direccion a sobre la b."""
    a = a / np.linalg.norm(a)
    b = b / np.linalg.norm(b)
    v = np.cross(a, b)
    c = float(np.dot(a, b))
    if np.linalg.norm(v) < 1e-9:
        if c > 0:
            return np.eye(3)
        p = np.cross(a, [1, 0, 0]) if abs(a[0]) < 0.9 else np.cross(a, [0, 1, 0])
        return rot(p, 180)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K * (1 / (1 + c))


# ---------------------------------------------------------------- pesos de piel
def _seg_dist(p, a, b):
    ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(p - (a + t[:, None] * ab), axis=1), t


def skin_weights(mesh: trimesh.Trimesh, cache: str | None = None) -> np.ndarray:
    if cache and os.path.exists(cache):
        w = np.load(cache)
        if w.shape[0] == len(mesh.vertices):
            return w
    v = mesh.vertices
    x, y = v[:, 0], v[:, 1]
    nb = len(NAMES)
    D = np.full((len(v), nb), 9.0)
    for i, n in enumerate(NAMES):
        D[:, i], _ = _seg_dist(v, HEAD[i], TAIL[i])
    allowed = np.ones_like(D, bool)
    cx = -0.01
    arm_R = (x < -0.25) & (y > 1.15)
    arm_L = (x > 0.24) & (y > 1.15)
    legs = y < 0.98
    side_R = x < cx
    for i, n in enumerate(NAMES):
        if n.endswith('_R') and n != 'clav_R' and not n.startswith(('thigh', 'shin', 'foot')):
            allowed[:, i] = arm_R
        if n.endswith('_L') and n != 'clav_L' and not n.startswith(('thigh', 'shin', 'foot')):
            allowed[:, i] = arm_L
        if n.startswith(('thigh', 'shin', 'foot')):
            allowed[:, i] = legs & (side_R if n.endswith('_R') else ~side_R)
        if n == 'clav_R':
            allowed[:, i] = (x < -0.05) & (y > 1.3)
        if n == 'clav_L':
            allowed[:, i] = (x > 0.03) & (y > 1.3)
    # los brazos y piernas solo se pesan a sus huesos (no al torso), salvo cerca de la raiz
    arm_core = (arm_R & (x < -0.30)) | (arm_L & (x > 0.29))
    for n in ('pelvis', 'spine', 'chest', 'neck', 'head'):
        allowed[arm_core, IDX[n]] = False
    allowed[y < 0.62, IDX['pelvis']] = False
    D = np.where(allowed, D, 9.0)
    W = 1.0 / (D + 0.012) ** 4
    W[~allowed] = 0
    # faldon: sigue a los muslos solo en parte (no se rasga al andar)
    kilt = (y > 0.58) & (y < 1.02)
    for n in ('thigh_R', 'thigh_L'):
        W[kilt, IDX[n]] *= 0.55
    W /= W.sum(1, keepdims=True) + 1e-12
    # suavizado sobre la malla
    e = mesh.edges_unique
    A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(len(v),) * 2).tocsr()
    deg = np.asarray(A.sum(1)).ravel()
    for _ in range(25):
        W = 0.5 * W + 0.5 * (A @ W) / np.maximum(deg, 1)[:, None]
    # cuatro influencias como maximo
    keep = np.argsort(-W, 1)[:, :4]
    M = np.zeros_like(W, bool)
    np.put_along_axis(M, keep, True, 1)
    W = np.where(M, W, 0)
    W /= W.sum(1, keepdims=True)
    if cache:
        np.save(cache, W.astype(np.float32))
    return W


# ---------------------------------------------------------------- cinematica
def fk(local: dict[str, np.ndarray], root_offset=(0, 0, 0)):
    """Transformaciones de mundo (R, t) por hueso: p' = R p + t (rotaciones locales en la cabeza de cada hueso)."""
    Rw = [None] * len(NAMES)
    tw = [None] * len(NAMES)
    for i, n in enumerate(NAMES):
        L = local.get(n, np.eye(3))
        h = HEAD[i]
        if PARENT[i] < 0:
            Rw[i] = L
            tw[i] = h - L @ h + np.asarray(root_offset, float)
        else:
            Rp, tp = Rw[PARENT[i]], tw[PARENT[i]]
            Rw[i] = Rp @ L
            hp = Rp @ h + tp            # la articulacion movida por el padre
            tw[i] = hp - Rw[i] @ h
    return np.array(Rw), np.array(tw)


def joint(Rw, tw, name, which='head'):
    i = IDX[name]
    p = HEAD[i] if which == 'head' else TAIL[i]
    return Rw[i] @ p + tw[i]


def two_bone_ik(local, name_up, name_fore, target, pole, root_offset=(0, 0, 0)):
    """Coloca la cola del antebrazo/espinilla en `target` girando los dos huesos (codo/rodilla hacia `pole`)."""
    Rw, tw = fk(local, root_offset)
    iu, i_f = IDX[name_up], IDX[name_fore]
    S = joint(Rw, tw, name_up)
    l1 = np.linalg.norm(TAIL[iu] - HEAD[iu])
    l2 = np.linalg.norm(TAIL[i_f] - HEAD[i_f])
    T = np.asarray(target, float)
    d = T - S
    dist = np.clip(np.linalg.norm(d), 1e-6, (l1 + l2) * 0.999)
    dn = d / np.linalg.norm(d)
    # posicion del codo en el plano que contiene el polo
    a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist)
    hgt = math.sqrt(max(l1 * l1 - a * a, 0))
    pv = np.asarray(pole, float) - S
    pv = pv - (pv @ dn) * dn
    pv /= np.linalg.norm(pv) + 1e-12
    E = S + dn * a + pv * hgt
    Tn = S + dn * dist
    # direccion actual (mundo) de cada hueso en reposo-padre
    parent_R = Rw[PARENT[iu]] if PARENT[iu] >= 0 else np.eye(3)
    rest_up = TAIL[iu] - HEAD[iu]
    cur_up = parent_R @ rest_up
    R_up_world = align(cur_up, E - S)
    local[name_up] = parent_R.T @ R_up_world @ parent_R
    Rw, tw = fk(local, root_offset)
    rest_f = TAIL[i_f] - HEAD[i_f]
    cur_f = Rw[iu] @ rest_f
    R_f_world = align(cur_f, Tn - E)
    local[name_fore] = Rw[iu].T @ R_f_world @ Rw[iu]
    return local


def skin(verts, W, Rw, tw):
    out = np.zeros_like(verts)
    for i in range(len(NAMES)):
        wi = W[:, i]
        sel = wi > 0
        if not sel.any():
            continue
        out[sel] += wi[sel, None] * (verts[sel] @ Rw[i].T + tw[i])
    return out


def skin_normals(normals, W, Rw):
    out = np.zeros_like(normals)
    for i in range(len(NAMES)):
        wi = W[:, i]
        sel = wi > 0
        if sel.any():
            out[sel] += wi[sel, None] * (normals[sel] @ Rw[i].T)
    return out / (np.linalg.norm(out, axis=1, keepdims=True) + 1e-9)
