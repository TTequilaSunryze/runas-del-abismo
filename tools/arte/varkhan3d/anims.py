"""Animaciones de Varkhan (en el sitio: el tablero desplaza la unidad). Cada funcion devuelve la lista de poses."""
import math
import numpy as np
from rig import HEAD, IDX

ANK_R = np.array([-0.25, 0.12, 0.06])
ANK_L = np.array([0.20, 0.12, -0.04])
BASE_GRIP = np.array([-0.16, 1.02, 0.30])
BASE_DIR = np.array([1.0, -0.42, 0.30])


def lerp(a, b, k):
    return np.asarray(a, float) * (1 - k) + np.asarray(b, float) * k


def ease(k):
    return 0.5 - 0.5 * math.cos(math.pi * k)


def stance(breath=0.0, root=(0, 0, 0), grip=None, axe_dir=None, up=(0.1, 0.35, 1.0), feet=None, chest_extra=(), extra=None):
    r = np.array([0.0, -0.035 + 0.006 * breath, 0.0]) + np.asarray(root, float)
    g = BASE_GRIP + np.array([0, 0.006 * breath, 0]) + np.asarray(root, float) if grip is None else np.asarray(grip, float)
    P = {
        'root': tuple(r),
        'spine': ((1, 0, 0), 4 + 1.0 * breath),
        'chest': [((1, 0, 0), 5 + 0.8 * breath), ((0, 1, 0), 6)] + list(chest_extra),
        'neck': ((1, 0, 0), -6),
        'head': [((1, 0, 0), -3 - 0.6 * breath), ((0, 1, 0), -4)],
        'feet': feet or {'R': (ANK_R, 0), 'L': (ANK_L, 0)},
        'axe': {'grip': tuple(g), 'dir': tuple(BASE_DIR if axe_dir is None else axe_dir), 'up': up},
        'elbows': {'R': (-0.75, 1.0, -0.2), 'L': (0.75, 1.0, -0.25)},
    }
    if extra:
        P.update(extra)
    return P


def idle(n=4):
    """Respiracion pesada: inspira y espira (4 dibujos, 500 ms)."""
    return [stance(breath=math.sin(2 * math.pi * i / n)) for i in range(n)]


def walk(n=8, stride=0.15, lift=0.09):
    """Marcha pesada en el sitio: piernas en contrafase, pelvis que cae en los apoyos, hombros que contrarrotan."""
    out = []
    for i in range(n):
        t = i / n
        ph = 2 * math.pi * t
        zr = math.cos(ph) * stride
        zl = -zr
        lr = max(0.0, -math.sin(ph)) * lift          # pie derecho en el aire en la mitad de su vuelta
        ll = max(0.0, math.sin(ph)) * lift
        bob = -0.025 * abs(math.cos(ph)) - 0.01
        sway = 0.012 * math.cos(ph)
        feet = {'R': (ANK_R + [0, lr, zr], -12 * math.sin(ph) * (lr > 0)),
                'L': (ANK_L + [0, ll, zl], 12 * math.sin(ph) * (ll > 0))}
        twist = 5 * math.cos(ph)
        P = stance(root=(sway, bob, 0), feet=feet, chest_extra=[((0, 1, 0), -twist)])
        P['pelvis'] = ((0, 1, 0), twist * 0.6)
        out.append(P)
    return out


def attack():
    """Hachazo en diagonal: carga por encima del hombro derecho, golpe cruzado hacia delante y abajo, recuperacion.
    Devuelve (poses, indice del impacto)."""
    keys = [
        # (raiz, agarre, direccion pomo->cabeza, normal de la hoja, giro del pecho)
        ((0, -0.035, 0), BASE_GRIP, BASE_DIR, (0.1, 0.35, 1.0), 0),
        ((0.02, -0.05, -0.05), (-0.34, 1.45, 0.05), (0.35, 0.85, -0.45), (0.9, 0.2, 0.3), -22),
        ((0.03, -0.06, -0.07), (-0.30, 1.62, -0.02), (0.15, 0.55, -0.85), (0.95, 0.1, 0.1), -30),
        ((-0.01, -0.09, 0.08), (-0.08, 1.30, 0.42), (0.35, 0.05, 1.0), (0.9, 0.3, -0.2), 12),
        ((-0.03, -0.12, 0.12), (0.02, 0.95, 0.48), (0.45, -0.75, 0.55), (0.85, 0.35, 0.2), 24),
        ((-0.01, -0.07, 0.05), (-0.06, 1.0, 0.38), (0.8, -0.55, 0.35), (0.3, 0.35, 1.0), 10),
    ]
    out = []
    for root, g, d, up, tw in keys:
        P = stance(grip=np.asarray(g) + [0, 0, 0], axe_dir=d, up=up, root=(root[0], root[1] + 0.035, root[2]),
                   chest_extra=[((0, 1, 0), tw)])
        P['spine'] = ((1, 0, 0), 4 + max(0, tw) * 0.4)
        out.append(P)
    return out, 3


def hurt():
    """Encaja el golpe: se echa atras y encoge el hombro, y vuelve."""
    out = []
    for k in (0.7, 1.0, 0.45):
        P = stance(root=(0, -0.03 * k, -0.07 * k), grip=BASE_GRIP + [0, 0.05 * k, -0.06 * k])
        P['spine'] = ((1, 0, 0), 4 - 10 * k)
        P['chest'] = [((1, 0, 0), 5 - 8 * k), ((0, 1, 0), 6 + 10 * k), ((0, 0, 1), 5 * k)]
        P['head'] = [((1, 0, 0), -3 - 14 * k), ((0, 1, 0), -4 - 12 * k)]
        out.append(P)
    return out


def death():
    """Cae de rodillas, suelta el hacha y se desploma de costado."""
    out = []
    # 0-1: rodillas que ceden
    for k in (0.35, 0.75):
        P = stance(root=(0, -0.30 * k, 0.05 * k), grip=BASE_GRIP + [0.05 * k, -0.25 * k, 0.05 * k],
                   axe_dir=lerp(BASE_DIR, (0.6, -0.9, 0.4), k))
        P['feet'] = {'R': (ANK_R + [0, 0, -0.10 * k], 30 * k), 'L': (ANK_L + [0, 0, -0.10 * k], 30 * k)}
        P['spine'] = ((1, 0, 0), 4 + 12 * k)
        P['head'] = [((1, 0, 0), 10 * k), ((0, 1, 0), -4)]
        out.append(P)
    # 2-5: de rodillas, se inclina y se desploma hacia su derecha (el hacha queda en el suelo)
    axe_floor = {'grip': (0.25, 0.06, 0.45), 'dir': (1.0, 0.0, 0.25), 'up': (0, 1, 0)}
    for j, k in enumerate((0.0, 0.35, 0.7, 1.0)):
        P = {
            'root': (-0.10 * k - 0.02, -0.47 - 0.30 * k, 0.04 + 0.05 * k),
            'pelvis': [((0, 0, 1), 70 * k), ((1, 0, 0), 10 * k)],
            'spine': ((1, 0, 0), 18 - 8 * k),
            'chest': [((1, 0, 0), 10), ((0, 0, 1), 10 * k)],
            'head': [((1, 0, 0), 12), ((0, 0, 1), 15 * k)],
            'legs_fk': {'thigh_R': [((1, 0, 0), -12)], 'shin_R': [((1, 0, 0), 92)],
                        'thigh_L': [((1, 0, 0), -22)], 'shin_L': [((1, 0, 0), 88)],
                        'foot_R': [((1, 0, 0), 20)], 'foot_L': [((1, 0, 0), 20)]},
            'axe': dict(axe_floor, free=True),
            'arm_R': ((-0.40, 0.75 - 0.35 * k, 0.30), (-0.8, 0.6, -0.3)),
            'arm_L': ((0.32, 0.70 - 0.30 * k, 0.28), (0.8, 0.6, -0.3)),
            'world_axe': True,
            'ground': True,
        }
        out.append(P)
    return out
