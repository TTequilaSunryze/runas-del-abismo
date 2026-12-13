#!/usr/bin/env python3
"""ART.HERO.01.5.C · Perfeccionamiento de la marcha esquelética de Varkhan (vista SE).

Reutiliza el motor y el rig aprobados en ART.HERO.01.5.B (tools/arte/esqueleto-varkhan-art-hero-01-5b.py y
docs/arte/ART.HERO.01.5.B/rig_varkhan_se.json): mismas piezas, mismos píxeles originales, mismo apoyo y exportación
384 × 384 con el estándar 01.2.B. Cambia sólo el movimiento (pose por fotograma):

- Zancada parametrizable (la de 01.5.B era STRIDE = 60; +25 % = 75 como punto de partida) y 12 dibujos por ciclo.
- Marcha pesada: la pelvis cae con retraso tras cada contacto (amortiguación) y sube en el paso; el torso y los
  hombros oscilan (rotación alrededor de la pelvis, en contrafase con la pierna que avanza) con un leve retraso.
- Transferencia de peso: la pelvis se desplaza hacia el pie de apoyo, con más amplitud y sincronizada con el apoyo.
- El hacha sigue siendo parte del bloque superior: rígida y con el agarre intacto.
- Sincronización: cada pie apoyado retrocede a velocidad constante 4·STRIDE por ciclo (píxeles del original a lo
  largo de la dirección de avance). Con la casilla medida en el juego (CASILLA_2K px del original por casilla), el
  dibujo que toca es floor(distancia_recorrida · ciclos_por_casilla · DIBUJOS) mód DIBUJOS: el pie apoyado queda
  quieto sobre el suelo a cualquier velocidad, también al arrancar y al frenar.

Uso: python3 -I tools/arte/esqueleto-varkhan-art-hero-01-5c.py [STRIDE ...]   (sin argumentos: las de la tabla)
Salida: docs/arte/ART.HERO.01.5.C/zancada_<S>/varkhan_se_caminar_384.png (+ PXO, fotogramas, poses y métricas)
"""
from __future__ import annotations

import importlib.util
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
PHASE = ROOT / 'docs/arte/ART.HERO.01.5.C'
_spec = importlib.util.spec_from_file_location('sk', ROOT / 'tools/arte/esqueleto-varkhan-art-hero-01-5b.py')
SK = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(SK)
v, ik, angle, RIG = SK.v, SK.ik, SK.angle, SK.RIG

#: px del original (2048) que mide una casilla a lo largo de la dirección de avance, medidos en el juego real
#: (osario 1492, bosque_claro 1507, ceniza_plaza 1498, abismo_umbral 1507): la figura y la casilla escalan igual
CASILLA_2K = 1500.0
FRAMES = 12
LIFT = 70                 # elevación del pie en el balanceo (01.5.B: 62)
DROP = 8                  # descenso base de la pelvis
BOB = 18                  # descenso adicional tras el contacto (marcha pesada; 01.5.B: 9)
BOB_LAG = 0.045           # retraso de la caída respecto al contacto (fracción de ciclo): amortiguación del peso
SHIFT = 18                # transferencia lateral del peso (01.5.B: 10)
TORSO_DEG = 2.4           # oscilación de torso y hombros (01.5.B: 1,2)
TORSO_LAG = 0.06          # el torso sigue a la pelvis con retraso
SKIRT_DEG = 4.0
TOE_OFF_DEG = 16
HEEL_DEG = -8
#: centro del recorrido de cada pie (ver 01.5.B): con más zancada se retrasa algo más para no hundir la pelvis
CENTER_K = {'front': -0.62, 'back': -0.85}


def make_pose(stride: float):
    center = {leg: k * stride for leg, k in CENTER_K.items()}

    def foot_track(u: float) -> tuple[float, float, float]:
        if u < 0.5:
            s = stride * (1 - 4 * u)       # apoyo: retrocede a velocidad constante (sincronía con el desplazamiento)
            rot = HEEL_DEG * max(0.0, 1 - u / 0.08) + TOE_OFF_DEG * max(0.0, (u - 0.36) / 0.14)
            return s, 0.0, rot
        w = (u - 0.5) / 0.5
        s = -stride + 2 * stride * (0.5 - 0.5 * math.cos(math.pi * w))
        h = LIFT * math.sin(math.pi * min(1.0, w * 1.12))
        rot = TOE_OFF_DEG * max(0.0, 1 - w / 0.35) + HEEL_DEG * max(0.0, (w - 0.78) / 0.22)
        return s, h, rot

    def pose(t: float) -> dict:
        P = RIG['pieces']
        fwd, lat = v(RIG['facing']), v(RIG['lateral_right'])
        pelvis0 = v(RIG['pelvis'])
        legs = {'front': 0.0, 'back': 0.5}
        # pelvis: cae justo después de cada contacto (t = 0 y 0,5) y sube en el paso; peso hacia el pie de apoyo
        tb = t - BOB_LAG
        drop = DROP + BOB * (0.5 + 0.5 * math.cos(4 * math.pi * tb))
        shift = SHIFT * math.sin(2 * math.pi * (t - 0.03))
        off = np.array([0.0, drop]) + lat * shift
        reach = {leg: np.linalg.norm(v(P[f'{leg}_shin']['pivot']) - v(P[f'{leg}_thigh']['pivot'])) + np.linalg.norm(v(P[f'{leg}_foot']['pivot']) - v(P[f'{leg}_shin']['pivot'])) for leg in legs}
        longest = max(reach.values())
        hip_off = lambda leg: np.array([off[0], off[1] * reach[leg] / longest])
        tracks = {leg: foot_track((t + ph) % 1) for leg, ph in legs.items()}
        for _ in range(60):                 # una pierna de apoyo que no llega hace bajar la pelvis lo justo
            ok = True
            for leg in legs:
                s, h, _ = tracks[leg]
                hip0, knee0, ank0 = v(P[f'{leg}_thigh']['pivot']), v(P[f'{leg}_shin']['pivot']), v(P[f'{leg}_foot']['pivot'])
                l1, l2 = np.linalg.norm(knee0 - hip0), np.linalg.norm(ank0 - knee0)
                if np.linalg.norm((ank0 + fwd * (s + center[leg]) - np.array([0, h])) - (hip0 + hip_off(leg))) > (l1 + l2) * 0.997:
                    ok = False
            if ok:
                break
            off[1] += 2
        # torso y hombros: rotan hacia el lado de la pierna que avanza, con retraso respecto a la pelvis
        torso = TORSO_DEG * math.sin(2 * math.pi * (t - TORSO_LAG))
        out = {'upper': (torso, pelvis0, pelvis0 + off),
               'underlay': (0.0, pelvis0, pelvis0 + off),
               'skirt': (SKIRT_DEG * math.sin(2 * math.pi * t - 1.0), v(P['skirt']['pivot']), v(P['skirt']['pivot']) + off)}
        for leg in legs:
            s, h, rot = tracks[leg]
            s += center[leg]
            hip0, knee0, ank0 = v(P[f'{leg}_thigh']['pivot']), v(P[f'{leg}_shin']['pivot']), v(P[f'{leg}_foot']['pivot'])
            l1, l2 = np.linalg.norm(knee0 - hip0), np.linalg.norm(ank0 - knee0)
            hip = hip0 + hip_off(leg)
            ank = ank0 + fwd * s - np.array([0, h])
            a0 = ank0 - hip0
            side = math.copysign(1.0, a0[0] * (knee0 - hip0)[1] - a0[1] * (knee0 - hip0)[0])
            knee = ik(hip, ank, l1, l2, side)
            out[f'{leg}_thigh'] = (angle(knee - hip) - angle(knee0 - hip0), hip0, hip)
            out[f'{leg}_shin'] = (angle(ank - knee) - angle(ank0 - knee0), knee0, knee)
            out[f'{leg}_foot'] = (rot, ank0, ank)
        out['_off'] = off
        return out

    return pose, center


def render(stride: float, pieces: dict, full: np.ndarray) -> dict:
    out = PHASE / f'zancada_{int(stride)}'
    out.mkdir(parents=True, exist_ok=True)
    pose, center = make_pose(stride)
    SK.pose = pose                                     # el compositor del motor 01.5.B usa esta pose
    m = full[..., 3] > 0
    x0, y0, x1, y1 = SK.A.bbox(m)
    body = float(y1 - y0 + 1)
    foot = SK.A.foot_anchor(m)
    fwd = v(RIG['facing'])
    sh = fwd * (sum(center.values()) / len(center))
    foot = (foot[0] + sh[0], foot[1] + sh[1])
    frames, poses = [], []
    for i in range(FRAMES):
        t = i / FRAMES
        frames.append(SK.B.resample(SK.compose(pieces, t), foot, body, 384))
        tr = pose(t)
        poses.append({k: [round(val[0], 2), [round(float(x), 1) for x in val[2]]] for k, val in tr.items() if k != '_off'} | {'pelvisOffset': [round(float(x), 1) for x in tr['_off']]})
    Image.fromarray(np.concatenate(frames, axis=1), 'RGBA').save(out / 'varkhan_se_caminar_384.png')
    for i, f in enumerate(frames):
        Image.fromarray(f, 'RGBA').save(out / f'caminar_{i:02d}.png')
    pil = [Image.fromarray(f, 'RGBA') for f in frames]
    SK.A.write_pxo(pil, out / 'varkhan_se_caminar_384.pxo', 'varkhan_se_caminar', fps=FRAMES / 1.0, tag='caminar')
    cycle_2k = 4 * stride                                   # recorrido del pie apoyado por ciclo (dos pasos)
    rep = {
        'stride': stride, 'frames': FRAMES, 'center': center, 'body': body,
        'pxoRoundTripMaxDelta': SK.A.verify_pxo(out / 'varkhan_se_caminar_384.pxo', pil),
        'sincronia': {'casilla2k': CASILLA_2K, 'pasoPx2k': 2 * stride, 'ciclosPorCasilla': round(CASILLA_2K / cycle_2k, 4),
                      'pasosPorCasilla': round(CASILLA_2K / (2 * stride), 3),
                      'msPorCasillaA450msPorPaso': round(CASILLA_2K / (2 * stride) * 450)},
        'params': {k: globals()[k] for k in ('LIFT', 'DROP', 'BOB', 'BOB_LAG', 'SHIFT', 'TORSO_DEG', 'TORSO_LAG', 'SKIRT_DEG', 'TOE_OFF_DEG', 'HEEL_DEG', 'CENTER_K')},
        'poses': poses,
    }
    (out / 'marcha.json').write_text(json.dumps(rep, ensure_ascii=False, indent=1) + '\n')
    return rep


def main() -> None:
    strides = [float(a) for a in sys.argv[1:]] or [75.0]
    pieces, full = SK.build_pieces()
    for s in strides:
        rep = render(s, pieces, full)
        legs = [(p['front_thigh'][0], p['back_thigh'][0]) for p in rep['poses']]
        print(int(s), rep['sincronia'], 'muslos (máx |°|):', round(max(abs(a) for a, _ in legs), 1), round(max(abs(b) for _, b in legs), 1),
              'pelvis máx:', max(p['pelvisOffset'][1] for p in rep['poses']))


if __name__ == '__main__':
    main()
