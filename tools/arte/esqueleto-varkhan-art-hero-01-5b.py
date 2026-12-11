#!/usr/bin/env python3
"""ART.HERO.01.5.B · Prueba de animación esquelética 2D de Varkhan (vista sureste).

Recorta el sprite original SE aprobado (2048 × 2048) en piezas articuladas según
docs/arte/ART.HERO.01.5.B/rig_varkhan_se.json, anima un ciclo de caminar por cinemática inversa de dos huesos y
exporta tiras de 384 × 384 con el estándar aprobado en ART.HERO.01.2.B (un único Lanczos premultiplicado desde el
compuesto a resolución original, apoyo en [0.5, 0.875], cuerpo 336 px). No toca el juego.

Pasos
1. Croma a resolución nativa (el de ART.HERO.01.2.B: erosión de 1 px y despill).
2. Piezas: cada píxel de figura pertenece a la primera pieza cuyo polígono lo contiene; el resto es `upper`
   (torso, cabeza, brazos, manos y hacha: un sólido, así el agarre de las dos manos no puede romperse).
3. Zonas ocultas: los polígonos `extend` se rellenan por difusión desde los píxeles de la propia pieza (sólo lo que
   queda debajo de otra pieza en reposo: muslos bajo el brazo y bajo las polainas, empeines bajo la caña, faldón
   bajo la rodilla). En reposo el compuesto reproduce el original.
4. Ciclo: cada pie sigue una trayectoria en el suelo isométrico (avance a lo largo de la dirección SE, elevación en
   el balanceo); cadera = pelvis + desplazamiento; rodilla por IK de dos huesos con longitudes del original y doblada
   hacia delante; pie plano en el apoyo, despegue de puntera y recepción de talón. La pelvis baja en los contactos,
   transfiere el peso hacia el pie de apoyo y el torso contrarrota un poco; el faldón oscila con retraso.
5. Cada pieza se transforma una vez (rotación + traslación, bicúbica con alfa premultiplicado, a 2048) y se compone
   por capas; el compuesto se reduce una vez a 384.

Uso: python3 -I tools/arte/esqueleto-varkhan-art-hero-01-5b.py
"""
from __future__ import annotations

import importlib.util
import json
import math
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
PHASE = ROOT / 'docs/arte/ART.HERO.01.5.B'
RIG = json.loads((PHASE / 'rig_varkhan_se.json').read_text())
OUT = PHASE / 'resultados'
_spec = importlib.util.spec_from_file_location('b', ROOT / 'tools/arte/variantes-varkhan-art-hero-01-2b.py')
B = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(B)
A = B.A

#: margen del lienzo de trabajo (los pies avanzan y se elevan fuera de la caja original)
PAD = 220
#: ciclo de caminar
FRAMES = 8
STRIDE = 60          # medio paso a lo largo de la dirección de avance (px del original)
#: centro del recorrido de cada pie respecto a su posición en el original (a lo largo del avance). Las dos piernas
#: están casi rectas en el original y en vista isométrica dar el paso hacia delante las alarga: el ciclo se centra
#: algo por detrás para que la pelvis no tenga que hundirse (sin estirar ningún hueso).
CENTER = {'front': -40.0, 'back': -55.0}
LIFT = 62            # elevación máxima del pie en el balanceo
DROP = 6             # descenso base de la pelvis (rodillas algo flexionadas al andar)
BOB = 9              # descenso adicional en los contactos
SHIFT = 10           # transferencia lateral del peso hacia el pie de apoyo
TORSO_DEG = 1.2      # contrarrotación del torso
SKIRT_DEG = 3.0      # oscilación del faldón
TOE_OFF_DEG = 14     # despegue de puntera
HEEL_DEG = -7        # recepción de talón


def poly_mask(shape, polys) -> np.ndarray:
    im = Image.new('L', (shape[1], shape[0]), 0)
    d = ImageDraw.Draw(im)
    for p in polys:
        d.polygon([(x + PAD, y + PAD) for x, y in p], fill=255)
    return np.asarray(im) > 0


def diffuse(rgba: np.ndarray, known: np.ndarray, fill: np.ndarray, iters: int = 400) -> np.ndarray:
    """Rellena `fill` propagando el color medio de los vecinos conocidos (difusión), sin tocar lo conocido."""
    rgb = rgba[..., :3].astype(np.float32)
    k = known.astype(np.float32)
    acc = rgb * k[..., None]
    w = k.copy()
    todo = fill & ~known
    kern = np.ones((3, 3), np.float32)
    for _ in range(iters):
        if not todo.any():
            break
        s = cv2.filter2D(acc, -1, kern, borderType=cv2.BORDER_CONSTANT)
        n = cv2.filter2D(w, -1, kern, borderType=cv2.BORDER_CONSTANT)
        grow = todo & (n > 0)
        acc[grow] = s[grow] / n[grow, None]
        w[grow] = 1
        todo &= ~grow
    out = rgba.copy()
    newly = fill & ~known & (w > 0)
    out[newly, :3] = np.clip(acc[newly], 0, 255).astype(np.uint8)
    out[newly, 3] = 255
    return out


def mirror_fill(rgba: np.ndarray, known: np.ndarray, fill: np.ndarray) -> np.ndarray:
    """Rellena `fill` reflejando, columna a columna, los píxeles conocidos más próximos (textura y sombreado
    continúan al otro lado del borde: piel bajo la polaina, cuero bajo la caña). Lo que no alcanza, por difusión."""
    out = rgba.copy()
    todo = fill & ~known
    ys_all, xs_all = np.nonzero(todo)
    done = np.zeros(todo.shape, bool)
    for x in np.unique(xs_all):
        col = known[:, x]
        kys = np.nonzero(col)[0]
        if kys.size == 0:
            continue
        for y in ys_all[xs_all == x]:
            i = np.searchsorted(kys, y)
            up = kys[i - 1] if i > 0 else None
            dn = kys[i] if i < kys.size else None
            edge = up if dn is None or (up is not None and y - up <= dn - y) else dn
            src = 2 * edge - y + (1 if edge == up else -1)
            if 0 <= src < todo.shape[0] and known[src, x]:
                out[y, x] = rgba[src, x]
                done[y, x] = True
    return diffuse(out, known | done, fill)


def build_pieces() -> tuple[dict[str, np.ndarray], np.ndarray]:
    """Piezas RGBA a tamaño del lienzo de trabajo (original + PAD) y el original recortado."""
    rgb = np.asarray(Image.open(PHASE / RIG['source']).convert('RGB'))
    rgba0 = B.clean_rgba(rgb, 400)
    H, W = rgba0.shape[:2]
    full = np.zeros((H + 2 * PAD, W + 2 * PAD, 4), np.uint8)
    full[PAD:PAD + H, PAD:PAD + W] = rgba0
    fig = full[..., 3] > 0
    taken = np.zeros(fig.shape, bool)
    masks: dict[str, np.ndarray] = {}
    for name, p in RIG['pieces'].items():
        masks[name] = poly_mask(fig.shape, [p['poly']]) & fig & ~taken
        taken |= masks[name]
    # restos (bordes de botas, puntas del faldón) que ningún polígono recoge: a la pieza más cercana
    lo = RIG['leftovers']
    rest = fig & ~taken
    zone = np.zeros(fig.shape, bool)
    zone[lo['below_y'] + PAD:, lo['min_x'] + PAD:] = True
    for x0, y0, x1, y1 in lo['boxes']:
        zone[y0 + PAD:y1 + PAD, x0 + PAD:x1 + PAD] = True
    rest &= zone
    if rest.any():
        dist = np.stack([cv2.distanceTransform((~masks[c]).astype(np.uint8), cv2.DIST_L2, 3) for c in lo['candidates']])
        near = dist.argmin(0)
        for i, c in enumerate(lo['candidates']):
            add = rest & (near == i)
            masks[c] |= add
            taken |= add
    masks['upper'] = fig & ~taken
    # relleno bajo la pelvis: sombra, sólo donde en reposo lo tapa otra pieza
    masks['underlay'] = poly_mask(fig.shape, [RIG['underlay']['poly']]) & fig
    pieces: dict[str, np.ndarray] = {}
    order = RIG['layers']
    for name, m in masks.items():
        pc = np.zeros_like(full)
        if name == 'underlay':
            pc[m, :3] = RIG['underlay']['color']
            pc[m, 3] = 255
            pieces[name] = pc
            continue
        pc[m] = full[m]
        ext = RIG['pieces'].get(name, {}).get('extend')
        if ext:
            # sólo se reconstruye lo que en reposo tapa una pieza dibujada encima: el reposo reproduce el original
            above = np.zeros(fig.shape, bool)
            for other in order[order.index(name) + 1:]:
                above |= masks[other]
            pc = mirror_fill(pc, m, poly_mask(fig.shape, ext) & above)
        pieces[name] = pc
    return pieces, full


def debug_overlay(pieces: dict[str, np.ndarray], path: Path) -> None:
    cols = {'underlay': (40, 40, 40), 'upper': (200, 200, 200), 'skirt': (240, 200, 60), 'front_thigh': (230, 60, 60), 'front_shin': (60, 160, 230),
            'front_foot': (60, 220, 120), 'back_thigh': (200, 80, 200), 'back_shin': (80, 220, 220), 'back_foot': (230, 140, 60)}
    base = np.zeros(next(iter(pieces.values())).shape[:2] + (3,), np.float32)
    for name in RIG['layers']:
        pc = pieces[name]
        a = pc[..., 3:4] / 255
        tint = np.array(cols[name], np.float32)
        base = base * (1 - a) + (pc[..., :3] * 0.45 + tint * 0.55) * a
    im = Image.fromarray(base.astype(np.uint8))
    d = ImageDraw.Draw(im)
    for name, p in RIG['pieces'].items():
        x, y = p['pivot'][0] + PAD, p['pivot'][1] + PAD
        d.ellipse((x - 9, y - 9, x + 9, y + 9), outline=(255, 255, 255), width=3)
    x, y = RIG['pelvis'][0] + PAD, RIG['pelvis'][1] + PAD
    d.rectangle((x - 9, y - 9, x + 9, y + 9), outline=(255, 255, 0), width=3)
    im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(path)


# ---------------------------------------------------------------------------------------------------- cinemática
def v(p) -> np.ndarray:
    return np.array(p, np.float64)


def ik(hip: np.ndarray, ankle: np.ndarray, l1: float, l2: float, side: float) -> np.ndarray:
    """Rodilla de una pierna de dos huesos (cadera → tobillo), doblada hacia el mismo lado que en el original
    (`side`: signo del producto vectorial cadera→tobillo × cadera→rodilla en el dibujo). Así el reposo es la identidad
    y la flexión crece de forma continua, sin que la rodilla salte al otro lado."""
    d = ankle - hip
    dist = min(np.linalg.norm(d), (l1 + l2) * 0.9999)
    u = d / (np.linalg.norm(d) or 1)
    a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist)
    h = math.sqrt(max(0.0, l1 * l1 - a * a))
    perp = np.array([-u[1], u[0]])
    k1, k2 = hip + u * a + perp * h, hip + u * a - perp * h
    cross = lambda k: d[0] * (k - hip)[1] - d[1] * (k - hip)[0]
    return k1 if cross(k1) * side >= 0 else k2


def angle(p: np.ndarray) -> float:
    return math.degrees(math.atan2(p[1], p[0]))


def foot_track(u: float) -> tuple[float, float, float]:
    """(avance, elevación, giro del pie) para la fase u ∈ [0, 1): apoyo en [0, 0,5), balanceo en [0,5, 1)."""
    if u < 0.5:
        s = STRIDE * (1 - 4 * u)                                   # el pie apoyado retrocede (caminar en el sitio)
        rot = HEEL_DEG * max(0.0, 1 - u / 0.08) + TOE_OFF_DEG * max(0.0, (u - 0.36) / 0.14)
        return s, 0.0, rot
    w = (u - 0.5) / 0.5
    s = -STRIDE + 2 * STRIDE * (0.5 - 0.5 * math.cos(math.pi * w))
    h = LIFT * math.sin(math.pi * min(1.0, w * 1.15))                # pico algo antes de la mitad: pie que se recoge
    rot = TOE_OFF_DEG * max(0.0, 1 - w / 0.35) + HEEL_DEG * max(0.0, (w - 0.75) / 0.25)
    return s, h, rot


def pose(t: float) -> dict:
    """Transformaciones de cada pieza (rotación en grados alrededor de su pivote original y nueva posición)."""
    P = RIG['pieces']
    fwd, lat = v(RIG['facing']), v(RIG['lateral_right'])
    pelvis0 = v(RIG['pelvis'])
    legs = {'front': 0.0, 'back': 0.5}
    # descenso de pelvis: base + contactos (t = 0 y 0,5) ; peso hacia el pie de apoyo (delantero en [0, 0,5))
    drop = DROP + BOB * (0.5 + 0.5 * math.cos(4 * math.pi * t))
    shift = SHIFT * math.sin(2 * math.pi * t)
    off = np.array([0.0, drop]) + lat * shift
    # longitud en pantalla de cada pierna: la trasera se ve más corta (escorzo isométrico) y, en el plano de la pantalla,
    # el mismo descenso la doblaría el doble; su cadera baja en proporción a su longitud (diferencia oculta bajo el faldón)
    reach = {leg: np.linalg.norm(v(P[f'{leg}_shin']['pivot']) - v(P[f'{leg}_thigh']['pivot'])) + np.linalg.norm(v(P[f'{leg}_foot']['pivot']) - v(P[f'{leg}_shin']['pivot'])) for leg in legs}
    longest = max(reach.values())
    hip_off = lambda leg: np.array([off[0], off[1] * reach[leg] / longest])
    # si una pierna de apoyo no llega, la pelvis baja lo justo
    for _ in range(40):
        ok = True
        for leg, ph in legs.items():
            u = (t + ph) % 1
            s, h, _ = foot_track(u)
            s += CENTER[leg]
            hip0, knee0, ank0 = v(P[f'{leg}_thigh']['pivot']), v(P[f'{leg}_shin']['pivot']), v(P[f'{leg}_foot']['pivot'])
            l1, l2 = np.linalg.norm(knee0 - hip0), np.linalg.norm(ank0 - knee0)
            if np.linalg.norm((ank0 + fwd * s - np.array([0, h])) - (hip0 + hip_off(leg))) > (l1 + l2) * 0.997:
                ok = False
        if ok:
            break
        off[1] += 2
    out = {'upper': (TORSO_DEG * math.sin(2 * math.pi * t), pelvis0, pelvis0 + off),
           'underlay': (0.0, pelvis0, pelvis0 + off),
           'skirt': (SKIRT_DEG * math.sin(2 * math.pi * t - 0.9), v(P['skirt']['pivot']), v(P['skirt']['pivot']) + off)}
    for leg, ph in legs.items():
        u = (t + ph) % 1
        s, h, rot = foot_track(u)
        s += CENTER[leg]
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


def place(piece: np.ndarray, deg: float, pivot0: np.ndarray, pivot: np.ndarray) -> np.ndarray:
    """Rota la pieza `deg` alrededor de su pivote original y lleva el pivote a su nueva posición (una pasada)."""
    H, W = piece.shape[:2]
    M = cv2.getRotationMatrix2D((pivot0[0] + PAD, pivot0[1] + PAD), -deg, 1.0)
    M[:, 2] += (pivot - pivot0)
    pm = piece.astype(np.float32)
    pm[..., :3] *= pm[..., 3:4] / 255
    o = cv2.warpAffine(pm, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    return np.clip(o, 0, 255)


def compose(pieces: dict[str, np.ndarray], t: float) -> np.ndarray:
    tr = pose(t)
    H, W = pieces['upper'].shape[:2]
    acc = np.zeros((H, W, 4), np.float32)
    for name in RIG['layers']:
        deg, p0, p1 = tr[name]
        pm = place(pieces[name], deg, p0, p1)
        a = pm[..., 3:4] / 255
        acc[..., :3] = pm[..., :3] + acc[..., :3] * (1 - a)
        acc[..., 3:4] = pm[..., 3:4] + acc[..., 3:4] * (1 - a)
    out = np.zeros((H, W, 4), np.uint8)
    a = acc[..., 3:4]
    out[..., :3] = np.clip(np.where(a > 0, acc[..., :3] * 255 / np.maximum(a, 1e-3), 0), 0, 255).astype(np.uint8)
    out[..., 3] = np.clip(a[..., 0], 0, 255).astype(np.uint8)
    return out


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    pieces, full = build_pieces()
    debug_overlay(pieces, OUT / 'piezas_y_pivotes.png')
    for name, pc in pieces.items():
        ys, xs = np.nonzero(pc[..., 3])
        Image.fromarray(pc[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 'RGBA').save(OUT / f'pieza_{name}.png')
    # reposo: el compuesto sin transformar debe reproducir el original
    rest = np.zeros_like(full, np.float32)
    for name in RIG['layers']:
        pm = pieces[name].astype(np.float32)
        a = pm[..., 3:4] / 255
        rest[..., :3] = pm[..., :3] * a + rest[..., :3] * (1 - a)
        rest[..., 3:4] = pm[..., 3:4] + rest[..., 3:4] * (1 - a)
    vis = full[..., 3] > 0
    diff = np.abs(rest[..., :3] - full[..., :3].astype(np.float32)).sum(-1)[vis]
    report = {'restMaxDiff': float(diff.max()), 'restPixelsDifferent': int((diff > 3).sum())}

    # apoyo y escala comunes (los del reposo): el ciclo anda en el sitio sobre la casilla
    m = full[..., 3] > 0
    x0, y0, x1, y1 = A.bbox(m)
    body = float(y1 - y0 + 1)
    foot = A.foot_anchor(m)
    # el ciclo pisa, de media, CENTER por detrás de los pies del original: el apoyo se desplaza lo mismo
    fwd = v(RIG['facing'])
    shift = fwd * (sum(CENTER.values()) / len(CENTER))
    foot = (foot[0] + shift[0], foot[1] + shift[1])
    frames2k, frames, poses = [], [], []
    for i in range(FRAMES):
        t = i / FRAMES
        c = compose(pieces, t)
        frames2k.append(c)
        frames.append(B.resample(c, foot, body, 384))
        tr = pose(t)
        poses.append({k: [round(val[0], 2), [round(float(x), 1) for x in val[2]]] for k, val in tr.items() if k != '_off'} | {'pelvisOffset': [round(float(x), 1) for x in tr['_off']]})
    strip = np.concatenate(frames, axis=1)
    Image.fromarray(strip, 'RGBA').save(OUT / 'varkhan_se_caminar_384.png')
    # PXO v8 editable (un fotograma por dibujo, 9 fps ≈ 110 ms, etiqueta «caminar»), verificado por ida y vuelta
    pil = [Image.fromarray(f, 'RGBA') for f in frames]
    A.write_pxo(pil, OUT / 'varkhan_se_caminar_384.pxo', 'varkhan_se_caminar', fps=9.0, tag='caminar')
    pxo_delta = A.verify_pxo(OUT / 'varkhan_se_caminar_384.pxo', pil)
    for i, f in enumerate(frames):
        Image.fromarray(f, 'RGBA').save(OUT / f'caminar_{i}.png')
    # vistas a resolución original (recorte) para inspeccionar juntas
    for i in (0, 2):
        c = frames2k[i]
        ys, xs = np.nonzero(c[..., 3] > 0)
        Image.fromarray(c[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 'RGBA').save(OUT / f'caminar_{i}_2048.png')
    report.update(pxoRoundTripMaxDelta=pxo_delta, frames=FRAMES, body=body, foot=list(map(float, foot)), params={k: globals()[k] for k in ('STRIDE', 'CENTER', 'LIFT', 'DROP', 'BOB', 'SHIFT', 'TORSO_DEG', 'SKIRT_DEG', 'TOE_OFF_DEG', 'HEEL_DEG')}, poses=poses)
    (PHASE / 'esqueleto.json').write_text(json.dumps(report, ensure_ascii=False, indent=1) + '\n')
    print(json.dumps({k: report[k] for k in ('restMaxDiff', 'restPixelsDifferent', 'body')}))


if __name__ == '__main__':
    main()
