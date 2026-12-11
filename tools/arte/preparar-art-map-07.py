#!/usr/bin/env python3
"""ART.MAP.07.1 — Preparación técnica de los recursos aprobados de las Zonas 2, 3 y 4 (mapas de ruta y escenarios).

    python3 -I tools/arte/preparar-art-map-07.py <carpeta_originales> <repo>

`<carpeta_originales>` contiene los seis ZIP ya descomprimidos (Zona_2, Zona_3, Zona_4 y Zona_N_Mapas_combate). Cada
recurso se identifica por el sufijo hash inequívoco del nombre del original. No dibuja ni retoca arte:

- Dioramas y plataformas (JPG sobre verde): clave cromática con la mediana del verde del borde de cada JPG; sólo es
  fondo el verde conectado con el exterior o los huecos internos (arcos, cortinas) cuyo color coincide con la clave. Los
  cristales, setas y musgo esmeralda o turquesa quedan protegidos aunque sean verdes saturados. Banda de desmezcla de
  pocos píxeles en el contorno, sin halos ni suavizados. Recorte al contenido con 2 px técnicos, anclajes medidos sobre
  la losa de la plataforma y escala uniforme (vecino más cercano) para que su borde oeste-este mida 384 px, como en Zona 1.
- Fondos panorámicos y escenarios (JPG opacos): resolución original, sin recortes ni deformaciones; sólo se recodifican
  en JPEG progresivo 4:4:4 (calidad 90, 92 o 94, la primera con PSNR ≥ 40 dB frente al original y al menos un 20 % más ligera; si ninguna lo cumple, se conserva el original).
- Originales: se copian intactos (verificados por SHA-256) a docs/arte/ART.MAP.07/originales como recursos maestros.

Escribe public/map/zones/<zona>/…, public/stages/<id>/<id>.jpg y docs/arte/ART.MAP.07/manifest.json.
"""
from __future__ import annotations

import hashlib
import io
import json
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

NEAREST = Image.Resampling.NEAREST
SPAN = 384
PAD = 2

ZONES = {
    'bosque': ('Zona_2', {
        'background': '295a2b75', 'platform_master': '6941907b', 'combat': '557665b9', 'elite': 'a4281352', 'boss': '469a8a86',
        'merchant': '914b9f78', 'sanctuary': '909b30d4', 'forge': '65152863', 'rest': 'b2c57703', 'unknown': 'ff84686a', 'event': '0ecae653',
    }),
    'ceniza': ('Zona_3', {
        'background': '54b49fb3', 'platform_master': '8c55f2f5', 'combat': '4ca29600', 'elite': '304f0d62', 'boss': 'e55842f9',
        'merchant': '845f21b0', 'sanctuary': 'e51271da', 'forge': '585980aa', 'rest': '9a4d2480', 'unknown': '659891d2', 'event': 'de2c5277',
    }),
    'abismo': ('Zona_4', {
        'background': 'ec392594', 'platform_master': 'e0b903ea', 'combat': '6067b13e', 'elite': '7fa0044b', 'boss': '9e320f7b',
        'merchant': '8cfaf8e4', 'sanctuary': '1b7062ff', 'forge': 'b57abf11', 'rest': '3f930be4', 'unknown': '8a6dff2d', 'event': '0742b352',
    }),
}
STAGES = {
    'bosque_claro': ('Zona_2_Mapas_combate', '58d7cb3a'), 'bosque_hondonada': ('Zona_2_Mapas_combate', '79e09f11'),
    'bosque_templo': ('Zona_2_Mapas_combate', '3c2fb56d'), 'bosque_nido': ('Zona_2_Mapas_combate', '6dfc116b'),
    'bosque_corazon': ('Zona_2_Mapas_combate', '37af5b85'),
    'ceniza_plaza': ('Zona_3_Mapas_combate', 'a33aa3b4'), 'ceniza_forja': ('Zona_3_Mapas_combate', 'cec2e66f'),
    'ceniza_catedral': ('Zona_3_Mapas_combate', '55dd9f58'), 'ceniza_falla': ('Zona_3_Mapas_combate', '5e0439a3'),
    'ceniza_trono': ('Zona_3_Mapas_combate', '0775bbef'),
    'abismo_umbral': ('Zona_4_Mapas_combate', '377f35c2'), 'abismo_entranas': ('Zona_4_Mapas_combate', 'b36f619d'),
    'abismo_santuario': ('Zona_4_Mapas_combate', '2039118c'), 'abismo_prision': ('Zona_4_Mapas_combate', 'ece4f86f'),
    'abismo_corazon': ('Zona_4_Mapas_combate', 'c12140a3'),
}
# Correcciones manuales de anclaje (píxeles del original) cuando la medición automática no cae en el borde de la losa.
ANCHOR_FIX: dict[str, dict[str, float]] = {}
# Contaminación verde localizada, revisada a 4× sobre magenta (humo semitransparente de la forja sobre la clave y un
# resto bajo la roca del descanso). Cajas en píxeles del recurso de juego; dentro, sólo los píxeles con tono de clave
# pierden el exceso de verde. El vitral esmeralda del santuario de Ceniza es arte y no se toca.
SPILL_FIX: dict[str, list[tuple[int, int, int, int]]] = {
    'ceniza/forge': [(130, 0, 160, 20)],
    'ceniza/rest': [(280, 310, 300, 328)],
}


def sha(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def find(src: Path, folder: str, suffix: str) -> Path:
    hits = [f for f in (src / folder).iterdir() if f.stem.endswith(suffix)]
    if len(hits) != 1:
        raise SystemExit(f'{folder}/{suffix}: se esperaba un único original; hay {[h.name for h in hits]}')
    return hits[0]


def key_green(rgb_u8: np.ndarray) -> tuple[np.ndarray, dict]:
    raw = rgb_u8.astype(np.float32)
    r, g, b = raw.transpose(2, 0, 1)
    excess = g - np.maximum(r, b)
    edge = np.concatenate((raw[:12].reshape(-1, 3), raw[-12:].reshape(-1, 3), raw[:, :12].reshape(-1, 3), raw[:, -12:].reshape(-1, 3)))
    key = np.median(edge[(edge[:, 1] - np.maximum(edge[:, 0], edge[:, 2])) > 45], axis=0)
    ext = float(key[1] - max(key[0], key[2]))
    if not np.isfinite(ext) or ext < 60:
        raise ValueError(f'clave verde no reconocida: {key}')
    cand = (g >= key[1] * .58) & (excess >= ext * .48)
    # Componentes de clave: fondo si tocan el exterior o si su color es el de la clave (huecos en arcos y cortinas).
    lab, n = ndimage.label(cand, structure=np.ones((3, 3)))
    border = set(np.unique(np.concatenate((lab[0], lab[-1], lab[:, 0], lab[:, -1])))) - {0}
    keep = np.zeros(n + 1, dtype=bool)
    protected_px = 0
    if n:
        idx = np.arange(1, n + 1)
        gs = np.maximum(g, 1)
        rg = np.atleast_1d(ndimage.median(r / gs, lab, idx))
        bg = np.atleast_1d(ndimage.median(b / gs, lab, idx))
        size = np.atleast_1d(ndimage.sum(np.ones_like(g), lab, idx))
        for i, a_rg, a_bg, s in zip(idx, rg, bg, size):
            # hueco de clave (también mezclado por el JPEG): verde casi sin rojo ni azul. Los cristales esmeralda, setas y
            # runas turquesa llevan mucho azul (b/g ≥ 0,5) y el musgo iluminado, mucho rojo: se conservan.
            if i in border or (a_bg < .40 and a_rg < .42):
                keep[i] = True
            else:
                protected_px += int(s)
    strong = keep[lab]
    adjacent = ndimage.binary_dilation(strong, iterations=4)
    perimeter = np.zeros(g.shape, dtype=bool)
    perimeter[:8] = perimeter[-8:] = True
    perimeter[:, :8] = perimeter[:, -8:] = True
    weak = (adjacent & (g >= key[1] * .38) & (excess >= ext * .24)) | (perimeter & (g >= key[1] * .28) & (excess >= ext * .12))
    strong |= weak
    near = ndimage.binary_dilation(strong, iterations=5) | perimeter
    band = near & ~strong & (excess > 3)
    alpha = np.ones(g.shape, dtype=np.float32)
    alpha[strong] = 0
    alpha[band] = np.clip(1 - np.maximum(0, excess[band] - 5) / ext, .12, 1)
    rgb = raw.copy()
    a = alpha[band, None]
    rgb[band] = np.clip((raw[band] - (1 - a) * key) / a, 0, 255)
    tol = np.where(raw[band, 1] < 50, 3, 0)
    rgb[band, 1] = np.minimum(rgb[band, 1], np.maximum(rgb[band, 0], rgb[band, 2]) + tol)
    rgb[strong] = 0
    # Alfa duro de pixel art: la banda queda opaca o transparente (sin semitransparencias que formen halo al escalar).
    alpha = np.where(alpha >= .5, 1.0, 0.0)
    out = np.dstack((np.round(rgb).astype(np.uint8), (alpha * 255).astype(np.uint8)))
    out[out[:, :, 3] == 0, :3] = 0
    untouched = ~near & ~strong
    assert np.array_equal(out[untouched, :3], rgb_u8[untouched])
    return out, {'key_rgb': np.round(key).astype(int).tolist(), 'transparent_px': int((alpha == 0).sum()),
                 'edge_band_px': int(band.sum()), 'protected_green_px': protected_px}


def residual(rgba: np.ndarray) -> int:
    """Verde de clave que quedara en el contorno (cian y musgo interior no cuentan)."""
    a = rgba.astype(np.int32)
    near = ndimage.binary_dilation(a[:, :, 3] == 0, iterations=2)
    r, g, b = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    return int(((a[:, :, 3] > 0) & near & (g - np.maximum(r, b) > 30) & (g > 1.4 * b) & (g > 90)).sum())


def despill(rgba: np.ndarray) -> np.ndarray:
    a = rgba.astype(np.int32)
    near = ndimage.binary_dilation(a[:, :, 3] == 0, iterations=2)
    r, g, b = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    m = (a[:, :, 3] > 0) & near & (g - np.maximum(r, b) > 30) & (g > 1.4 * b) & (g > 90)
    out = rgba.copy()
    out[m, 1] = np.maximum(r[m], b[m]).astype(np.uint8)
    return out


def anchors(rgba: np.ndarray) -> dict:
    """Borde oeste-este de la losa: fila más alta con la anchura máxima del cuerpo de la plataforma.
    Se abre la máscara para que cadenas, raíces y ramas finas no cuenten como plataforma."""
    m = rgba[:, :, 3] > 0
    m = ndimage.binary_opening(m, structure=np.ones((3, 3)), iterations=7)
    ys = np.where(m.any(1))[0]
    top, bot = ys[0], ys[-1]
    h = bot - top
    widths = np.zeros(m.shape[0])
    lefts = np.zeros(m.shape[0]); rights = np.zeros(m.shape[0])
    for y in range(int(top + h * .2), int(top + h * .85)):
        xs = np.where(m[y])[0]
        if len(xs):
            # tramo continuo más largo de la fila
            runs = np.split(xs, np.where(np.diff(xs) > 1)[0] + 1)
            run = max(runs, key=len)
            widths[y] = run[-1] - run[0]; lefts[y] = run[0]; rights[y] = run[-1]
    wmax = widths.max()
    y = int(np.where(widths >= wmax - 4)[0][0])
    west, east = [float(lefts[y]), float(y)], [float(rights[y]), float(y)]
    span = east[0] - west[0]
    return {'west': west, 'east': east, 'surface_center': [(west[0] + east[0]) / 2, float(y)],
            'front': [(west[0] + east[0]) / 2, float(y + .199 * span)]}


def save_png(img: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, compress_level=9)


def psnr(a: np.ndarray, b: np.ndarray) -> float:
    mse = np.mean((a.astype(np.float64) - b.astype(np.float64)) ** 2)
    return 99.0 if mse == 0 else float(10 * np.log10(255 ** 2 / mse))


def opaque(src: Path, dest: Path) -> dict:
    """Fondo o escenario: misma resolución; JPEG progresivo 4:4:4 q90 si no hay pérdida perceptible."""
    im = Image.open(src).convert('RGB')
    ref = np.asarray(im)
    dest.parent.mkdir(parents=True, exist_ok=True)
    method, q = 'original sin recodificar', 99.0
    for quality in (90, 92, 94):
        buf = io.BytesIO()
        im.save(buf, 'JPEG', quality=quality, subsampling=0, progressive=True, optimize=True)
        q = psnr(ref, np.asarray(Image.open(io.BytesIO(buf.getvalue())).convert('RGB')))
        if q >= 40 and buf.tell() < src.stat().st_size * .8:
            dest.write_bytes(buf.getvalue()); method = f'jpeg q{quality} 4:4:4 progresivo'
            break
    else:
        shutil.copy2(src, dest); q = 99.0
    return {'size': list(im.size), 'bytes': dest.stat().st_size, 'source_bytes': src.stat().st_size, 'psnr_db': round(q, 2), 'method': method}


def main() -> None:
    src, repo = Path(sys.argv[1]), Path(sys.argv[2])
    docs = repo / 'docs/arte/ART.MAP.07'
    manifest: dict = {'phase': 'ART.MAP.07.1', 'platform_span_px': SPAN, 'zones': {}, 'stages': {}}
    layout: dict = {}

    def archive(f: Path, zone_folder: str) -> dict:
        dst = docs / 'originales' / zone_folder / f.name
        dst.parent.mkdir(parents=True, exist_ok=True)
        if not dst.exists():
            shutil.copy2(f, dst)
        assert sha(dst) == sha(f)
        return {'source': f'{zone_folder}/{f.name}', 'sha256': sha(f), 'source_size': list(Image.open(f).size)}

    for zone, (folder, items) in ZONES.items():
        zrows = {}
        for role, suffix in items.items():
            f = find(src, folder, suffix)
            row = archive(f, folder)
            if role == 'background':
                dest = repo / f'public/map/zones/{zone}/background.jpg'
                row.update(opaque(f, dest)); row['game_path'] = dest.relative_to(repo / 'public').as_posix()
                layout[f'zones/{zone}/background'] = {'size': row['size'], 'anchors': {}}
                zrows[role] = row
                continue
            keyed, meta = key_green(np.asarray(Image.open(f).convert('RGB')))
            keyed = despill(keyed)
            box = Image.fromarray(keyed).getchannel('A').getbbox()
            l, t, r, b = box
            crop = (max(0, l - PAD), max(0, t - PAD), min(keyed.shape[1], r + PAD), min(keyed.shape[0], b + PAD))
            native = keyed[crop[1]:crop[3], crop[0]:crop[2]]
            pts = anchors(native)
            for k, v in ANCHOR_FIX.get(f'{zone}/{role}', {}).items():
                pts[k] = v
            factor = SPAN / (pts['east'][0] - pts['west'][0])
            size = (max(1, round(native.shape[1] * factor)), max(1, round(native.shape[0] * factor)))
            game = np.array(Image.fromarray(native).resize(size, NEAREST))
            game = despill(game)
            for x0, y0, x1, y1 in SPILL_FIX.get(f'{zone}/{role}', []):
                part = game[y0:y1, x0:x1].astype(np.int32)
                r_, g_, b_ = part[:, :, 0], part[:, :, 1], part[:, :, 2]
                m = (part[:, :, 3] > 0) & (g_ - np.maximum(r_, b_) > 25) & (b_ < .45 * g_)
                part[m, 1] = np.maximum(r_[m], b_[m])
                game[y0:y1, x0:x1] = part.astype(np.uint8)
            assert residual(game) == 0, f'{zone}/{role}: residuo verde'
            dest = repo / f'public/map/zones/{zone}/{role}.png'
            save_png(Image.fromarray(game), dest)
            ga = {k: [round(v[0] * factor, 2), round(v[1] * factor, 2)] for k, v in pts.items()}
            for k, p in ga.items():
                assert 0 <= p[0] <= size[0] and 0 <= p[1] <= size[1], (zone, role, k, p)
            layout[f'zones/{zone}/{role}'] = {'size': list(size), 'anchors': ga}
            row.update({'crop_xyxy': list(crop), 'native_size': [native.shape[1], native.shape[0]], 'scale': round(factor, 5),
                        'game_path': dest.relative_to(repo / 'public').as_posix(), 'game_size': list(size), 'bytes': dest.stat().st_size,
                        'anchors_native': pts, 'anchors_game': ga, 'alpha': meta, 'green_residual': residual(game)})
            zrows[role] = row
            print(f'{zone}/{role}: {size} {dest.stat().st_size // 1024} KiB · protegido {meta["protected_green_px"]} px')
        manifest['zones'][zone] = zrows
    for sid, (folder, suffix) in STAGES.items():
        f = find(src, folder, suffix)
        row = archive(f, folder)
        dest = repo / f'public/stages/{sid}/{sid}.jpg'
        row.update(opaque(f, dest)); row['game_path'] = dest.relative_to(repo / 'public').as_posix()
        manifest['stages'][sid] = row
        print(f'{sid}: {row["size"]} {row["bytes"] // 1024} KiB ({row["method"]}, {row["psnr_db"]} dB)')
    (docs / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding='utf-8')
    (repo / 'src/ui/mapZoneLayout.json').write_text(json.dumps(layout, indent=1), encoding='utf-8')


if __name__ == '__main__':
    main()
