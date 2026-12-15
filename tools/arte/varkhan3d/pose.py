"""Poses de Varkhan con el hacha y render isometrico de una figura posada.

Una pose es un diccionario de parametros (todos opcionales):
  root:   desplazamiento de la pelvis (m)              pelvis/spine/chest/neck/head: (eje, grados) o lista de ellas
  feet:   {'R': (pos_tobillo, grados_pie), 'L': ...}  posiciones de tobillo (IK de pierna, rodilla hacia delante)
  axe:    {'grip': G, 'dir': D, 'up': N}             G = mano derecha (obsidiana) en el mango; D = pomo -> cabeza;
                                                      N = normal aproximada de la cara de la hoja
  elbows: {'R': polo, 'L': polo}
  left_free: True -> la mano izquierda no va al mango (ataque a una mano, caida)
"""
import os
from __future__ import annotations
import math
import subprocess
import numpy as np
import trimesh
import cv2
import rig
from rig import rot, fk, two_bone_ik, joint, skin, IDX, HEAD, TAIL

GRIP_R = 0.17   # posicion de la mano derecha a lo largo del mango (m desde el pomo)
GRIP_L = 0.50   # mano izquierda


class Varkhan:
    def __init__(self, body='Varkhan_HD_final.glb', axe='axe.glb'):
        b = trimesh.load(body, force='mesh')
        self.v = np.asarray(b.vertices, float)
        self.f = np.asarray(b.faces, np.int32)
        self.c = np.asarray(b.visual.vertex_colors[:, :3], np.float32)
        self.W = rig.skin_weights(b, cache='weights_final.npy')
        a = trimesh.load(axe, force='mesh')
        self.av = np.asarray(a.vertices, float)
        self.af = np.asarray(a.faces, np.int32)
        self.ac = np.asarray(a.visual.vertex_colors[:, :3], np.float32)

    # ------------------------------------------------------------------ pose
    def solve(self, P: dict):
        local: dict[str, np.ndarray] = {}
        for n in ('pelvis', 'spine', 'chest', 'neck', 'head', 'clav_R', 'clav_L', 'hand_R', 'hand_L'):
            if n in P:
                R = np.eye(3)
                rs = P[n] if isinstance(P[n], list) else [P[n]]
                for ax, deg in rs:
                    R = R @ rot(ax, deg)
                local[n] = R
        root = np.asarray(P.get('root', (0, 0, 0)), float)
        # piernas en FK (caida) o IK al tobillo, rodilla hacia delante (y algo hacia fuera)
        if 'legs_fk' in P:
            for n, rs in P['legs_fk'].items():
                R = np.eye(3)
                for a_, d_ in rs:
                    R = R @ rot(a_, d_)
                local[n] = R
        for s in (() if 'legs_fk' in P else ('R', 'L')):
            ank_rest = HEAD[IDX['foot_' + s]]
            tgt, fdeg = P.get('feet', {}).get(s, (ank_rest, 0.0))
            tgt = np.asarray(tgt, float)
            pole = tgt + np.array([(-0.15 if s == 'R' else 0.15), 0.45, 0.9])
            local = two_bone_ik(local, 'thigh_' + s, 'shin_' + s, tgt, pole, root)
            Rw, tw = fk(local, root)
            # el pie vuelve a apoyar plano (compensa el giro de la espinilla) + giro propio
            Rs = Rw[IDX['shin_' + s]]
            local['foot_' + s] = Rs.T @ rot((1, 0, 0), -fdeg)
        # hacha y brazos
        ax = P.get('axe')
        axeR = axeT = None
        if ax is not None and ax.get('free'):
            D = np.asarray(ax['dir'], float); D /= np.linalg.norm(D)
            N = np.asarray(ax.get('up', (0, 1, 0)), float); N = N - (N @ D) * D; N /= np.linalg.norm(N)
            axeR = np.c_[D, np.cross(N, D), N]
            axeT = np.asarray(ax['grip'], float) - axeR @ np.array([GRIP_R, 0, 0])
            for s in ('R', 'L'):
                if 'arm_' + s in P:
                    tgt, pole = P['arm_' + s]
                    local = two_bone_ik(local, 'upper_' + s, 'fore_' + s, tgt, pole, root)
        elif ax is not None:
            D = np.asarray(ax['dir'], float); D /= np.linalg.norm(D)
            N = np.asarray(ax.get('up', (0, 0.2, 1)), float)
            N = N - (N @ D) * D; N /= np.linalg.norm(N)
            V = np.cross(N, D)
            axeR = np.c_[D, V, N]                       # columnas: u, v, w locales -> mundo
            G = np.asarray(ax['grip'], float)
            axeT = G - axeR @ np.array([GRIP_R, 0, 0])
            gL = axeT + axeR @ np.array([GRIP_L, 0, 0])
            poles = P.get('elbows', {})
            # el hombro acompana al brazo: la clavicula baja y adelanta parte del giro
            if 'clav_R' not in P:
                local['clav_R'] = rot((0, 0, 1), P.get('shrug_R', 16)) @ rot((0, 1, 0), 12)
            if 'clav_L' not in P:
                local['clav_L'] = rot((0, 0, 1), -P.get('shrug_L', 16)) @ rot((0, 1, 0), -12)
            # el tope del antebrazo es la muneca: la palma (unos 7 cm mas alla) rodea el mango
            local = two_bone_ik(local, 'upper_R', 'fore_R', G - D * 0.0 + np.array([0, 0.0, 0]) - self._palm(local, root, 'R', G),
                                poles.get('R', G + np.array([-0.6, 0.1, -0.5])), root)
            if not P.get('left_free'):
                local = two_bone_ik(local, 'upper_L', 'fore_L', gL - self._palm(local, root, 'L', gL),
                                    poles.get('L', gL + np.array([0.6, 0.1, -0.5])), root)
        else:
            for s in ('R', 'L'):
                if 'arm_' + s in P:
                    tgt, pole = P['arm_' + s]
                    local = two_bone_ik(local, 'upper_' + s, 'fore_' + s, tgt, pole, root)
        Rw, tw = fk(local, root)
        return Rw, tw, axeR, axeT

    def _palm(self, local, root, s, grip):
        """Desplazamiento muneca -> centro de la palma, a lo largo de la mano (aprox. en la direccion al agarre)."""
        Rw, tw = fk(local, root)
        sh = joint(Rw, tw, 'upper_' + s)
        d = np.asarray(grip, float) - sh
        return d / (np.linalg.norm(d) + 1e-9) * 0.075

    def posed(self, P: dict):
        Rw, tw, axeR, axeT = self.solve(P)
        V = skin(self.v, self.W, Rw, tw)
        if P.get('ground'):
            V[:, 1] -= min(0.0, float(V[:, 1].min()))   # apoyo en el suelo: nada lo atraviesa
        verts = [V]; faces = [self.f]; cols = [self.c]
        if axeR is not None and not P.get('drop_axe'):
            verts.append(self.av @ axeR.T + axeT)
            faces.append(self.af + len(V))
            cols.append(self.ac)
        return np.vstack(verts), np.vstack(faces), np.vstack(cols)


# ---------------------------------------------------------------- camara isometrica
ELEV = 30.0  # rombos 2:1 del tablero
VIEW_YAW = {'se': 45.0, 'sw': -45.0, 'ne': 135.0, 'nw': -135.0}


def iso_project(verts, yaw_deg, elev_deg=ELEV):
    """Proyeccion ortografica isometrica: x pantalla, y pantalla (arriba), profundidad (menor = mas cerca)."""
    a = math.radians(yaw_deg)
    x = verts[:, 0] * math.cos(a) + verts[:, 2] * math.sin(a)
    z = -verts[:, 0] * math.sin(a) + verts[:, 2] * math.cos(a)
    e = math.radians(elev_deg)
    up = verts[:, 1] * math.cos(e) - z * math.sin(e)
    depth = -(verts[:, 1] * math.sin(e) + z * math.cos(e))
    return x, up, depth


def render(verts, faces, cols, yaw, size, scale, anchor_px, anchor_world=(0, 0, 0.03), exe=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rast_sprite')):
    """Devuelve RGBA (size x size). `scale` px por metro; el punto `anchor_world` cae en `anchor_px` (x, y)."""
    x, up, d = iso_project(verts, yaw)
    ax, aup, _ = iso_project(np.array([anchor_world], float), yaw)
    px = anchor_px[0] + (x - ax[0]) * scale
    py = anchor_px[1] - (up - aup[0]) * scale
    buf = np.c_[px, py, d, cols].astype(np.float32)
    with open('/tmp/r.bin', 'wb') as fh:
        fh.write(np.array([len(verts), len(faces)], np.int32).tobytes())
        fh.write(buf.tobytes())
        fh.write(faces.astype(np.int32).tobytes())
    subprocess.run([exe, '/tmp/r.bin', '/tmp/r.ppm', str(size), str(size), '/tmp/r.dep'], check=True)
    rgb = cv2.cvtColor(cv2.imread('/tmp/r.ppm'), cv2.COLOR_BGR2RGB)
    dep = np.fromfile('/tmp/r.dep', np.float32).reshape(size, size)
    alpha = (dep < 1e8).astype(np.uint8) * 255
    return np.dstack([rgb, alpha])
