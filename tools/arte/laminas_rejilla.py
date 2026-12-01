"""
Láminas en rejilla de los héroes (4×4), de la Esfera oscura (4×1) y de la Semilla oscura (4×3).

  python3 laminas_rejilla.py ENTRADA.jpg SALIDA.png FILAS [--fondo liso|cuadros] [--aclarar] [--efecto] [--rayo]

Personajes (sin --efecto): fondo liso, alfa duro, apoyados por los pies.
  Sustituye a la primera versión, que tenía tres fallos:
  1. Quitaba el fondo solo por color: en las láminas oscuras (bárbaro sobre negro, acechador sobre gris) el
     relleno atravesaba la ropa y el pelo y el personaje quedaba agujereado, «transparente». Ahora el relleno
     solo avanza por píxeles parecidos al fondo Y lisos: el fondo de un JPG es liso y el pixel art del
     personaje, aunque sea oscuro, tiene textura. Los huecos grandes del color del fondo que quedan dentro
     (entre brazo y cuerpo) se quitan aparte, como en detectar.py.
  2. Escalaba cada fotograma por separado: el personaje cambiaba de tamaño entre fotogramas. Ahora hay una
     escala para todas las láminas (se respetan las proporciones del artista: el bárbaro sigue siendo más
     grande que el acechador) y lo que se sale de la celda se recorta, como en hoja_ia.py.
  3. Los personajes medían ~100 px sobre casillas de 128 (y el lienzo aún se encoge al mostrarse). Ahora el
     reposo mide unos 160 px.
  --aclarar: gamma 0.78 ×1.06 al personaje, como el caballero y el sepulturero (se perdían sobre el suelo).

Efectos (--efecto): se reconstruye el fondo que hay debajo de cada píxel (color liso o el cuadriculado
  pintado) y el dibujo se separa por diferencia con alfa SUAVE, así los resplandores quedan translúcidos en
  vez de arrastrar cuadros grises. Escala propia y centrados en la celda (flotan; no tienen pies).
  --rayo: la última fila es un rayo continuo de lado a lado (la unión entre Semillas): se guarda entero,
  repartido en los 4 tramos de la fila, y el motor lo estira entre semilla y semilla.

El motor recorta con ancho = imagen / columnas y alto = imagen / filas: ninguna medida fija en el código.
"""
import argparse
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

K = 0.92            # escala de los personajes desde la lámina del artista (celdas de ~344×192)
K_EFECTO = 0.46     # escala de los efectos (esfera, semilla)
FW, FH = 352, 208   # celda de salida
FOOT = 0.95         # pies, en fracción del alto de la celda


# ---------------------------------------------------------------- fondo y máscara

def local_std(gray: np.ndarray, r: int = 2) -> np.ndarray:
    k = 2 * r + 1
    m = ndimage.uniform_filter(gray, k)
    return np.sqrt(np.maximum(ndimage.uniform_filter(gray * gray, k) - m * m, 0))


def border_pixels(a: np.ndarray, w: int = 4) -> np.ndarray:
    return np.concatenate([a[:w].reshape(-1, 3), a[-w:].reshape(-1, 3), a[:, :w].reshape(-1, 3), a[:, -w:].reshape(-1, 3)])


def hero_mask(rgb: np.ndarray) -> np.ndarray:
    """Personaje sobre fondo liso: relleno desde los bordes solo por lo parecido al fondo y liso."""
    a = rgb.astype(np.float32)
    bg = np.median(border_pixels(a), axis=0)
    cand = (np.abs(a - bg).max(2) <= 18) & (local_std(a.mean(2)) <= 2.5)
    lab, _ = ndimage.label(cand)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    back = np.isin(lab, list(edge))
    isl = cand & ~back
    il, n = ndimage.label(isl)
    if n:
        sz = ndimage.sum(isl, il, range(1, n + 1))
        back |= np.isin(il, [i + 1 for i, s in enumerate(sz) if s > 350])
    return ndimage.binary_opening(~back, np.ones((2, 2)))


def grid_axis(edge: np.ndarray) -> tuple[float, float]:
    """Tamaño del cuadro y primer borde en un eje, a partir de la fuerza de los bordes a lo largo de ese eje.

    Se ajusta una recta (borde n-ésimo = inicio + n·tamaño) a los picos, descartando los que no encajan
    (el dibujo también tiene bordes). Más preciso que la autocorrelación: no acumula deriva en la lámina.
    """
    e = ndimage.uniform_filter1d(edge, 3)
    peaks = np.nonzero((e > np.roll(e, 1)) & (e >= np.roll(e, -1)) & (e > 0.35 * np.percentile(e, 99)))[0].astype(float)
    gaps = np.diff(peaks)
    approx = np.median(gaps[gaps > 6])
    keep = np.ones(len(peaks), bool)
    for _ in range(4):
        n = np.round((peaks - peaks[keep][0]) / approx)
        size, start = np.polyfit(n[keep], peaks[keep], 1)
        resid = np.abs(start + n * size - peaks)
        keep = resid < 2.0
        approx = size
    return float(size), float(start)


def checker_background(a: np.ndarray) -> np.ndarray:
    """Reconstruye el cuadriculado pintado: tamaño y fase en cada eje por separado, y sus dos colores."""
    lum = a.mean(2)
    margin = 48
    # bordes verticales (cambio en x), sumados en las franjas de arriba y abajo; horizontales, en las de los lados
    gx = np.abs(np.diff(lum, axis=1))
    gy = np.abs(np.diff(lum, axis=0))
    sx, x0 = grid_axis(np.concatenate([gx[:margin], gx[-margin:]]).mean(0))
    sy, y0 = grid_axis(np.concatenate([gy[:, :margin], gy[:, -margin:]], axis=1).mean(1))
    x0, y0 = x0 + 0.5, y0 + 0.5  # el borde está entre dos píxeles
    edge = border_pixels(a, 8)
    el = edge.mean(1)
    dark, light = edge[el < el.mean()].mean(0), edge[el >= el.mean()].mean(0)
    H, W = a.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W]
    pat = (np.floor((xx - x0) / sx) + np.floor((yy - y0) / sy)) % 2 == 0
    # qué color va en las casillas «pares»: el que mejor explica el borde de arriba
    top = a[:8].mean(2)
    fit = np.abs(np.where(pat[:8], light.mean(), dark.mean()) - top).mean()
    alt = np.abs(np.where(pat[:8], dark.mean(), light.mean()) - top).mean()
    if alt < fit:
        pat = ~pat
    print(f"  cuadriculado: cuadros de {sx:.2f}×{sy:.2f} px, error medio {min(fit, alt):.1f}")
    return np.where(pat[..., None], light, dark).astype(np.float32)


def effect_rgba(rgb: np.ndarray, mode: str) -> np.ndarray:
    """Efecto con alfa suave: diferencia con el fondo reconstruido; el núcleo sólido, opaco."""
    a = rgb.astype(np.float32)
    if mode == "cuadros":
        bg = checker_background(a)
    else:
        bg = np.broadcast_to(np.median(border_pixels(a), axis=0), a.shape).astype(np.float32)
    # diferencia mínima frente al fondo desplazado ±3 px: el JPG difumina los bordes de los cuadros
    diff = np.full(a.shape[:2], np.inf, np.float32)
    for dy in range(-3, 4):
        for dx in range(-3, 4):
            diff = np.minimum(diff, np.abs(a - np.roll(np.roll(bg, dy, 0), dx, 1)).max(2))
    sat = a.max(2) - a.min(2)
    # núcleo opaco: lo muy distinto del fondo o muy saturado. SIN rellenar huecos: el anillo de la Semilla
    # encierra cuadros del fondo pintado, y rellenarlos los volvía opacos (se veía el cuadriculado dentro)
    core = ndimage.binary_opening((diff > 48) | (sat > 34), np.ones((2, 2)))
    alpha = np.where(core, 1.0, np.clip((diff - 9) / 46, 0, 1))
    alpha[alpha < 0.14] = 0
    # restos de los bordes de los cuadros: líneas de 1-2 px; una apertura las quita y deja brillos y rayo
    alpha = np.where(ndimage.binary_opening(alpha > 0, np.ones((3, 3))) | core, alpha, 0)
    # color sin el fondo mezclado (despremultiplicado), solo donde es translúcido
    soft = ((alpha > 0) & (alpha < 1))[..., None]
    col = np.where(soft, bg + (a - bg) / np.maximum(alpha, 1e-3)[..., None], a)
    return np.dstack([np.clip(col, 0, 255), alpha * 255]).astype(np.uint8)


def brighten(rgb: np.ndarray, m: np.ndarray) -> np.ndarray:
    """Aclarado de las láminas muy oscuras (gamma 0.78 ×1.06): sobre el suelo de la cripta se perdían."""
    out = np.clip((rgb.astype(np.float32) / 255) ** 0.78 * 1.06, 0, 1) * 255
    return np.where(m[..., None], out, rgb).astype(np.uint8)


# ---------------------------------------------------------------- fotogramas

def cuts(profile: np.ndarray, n: int, search: float = 0.28) -> list[int]:
    """Bordes de n tramos: en los mínimos del perfil, cerca de los repartos iguales del contenido."""
    on = np.nonzero(profile > 0)[0]
    lo, hi = int(on[0]), int(on[-1]) + 1
    p = ndimage.uniform_filter1d(profile.astype(np.float32), 9)
    step = (hi - lo) / n
    mids = []
    for i in range(1, n):
        c = lo + i * step
        a, b = int(c - step * search), int(c + step * search)
        mids.append(a + int(np.argmin(p[a:b])))
    return [lo] + mids + [hi]


def clean(win: np.ndarray) -> np.ndarray:
    """Quita motas y los trozos del fotograma vecino pegados al borde de la ventana (como hoja_ia.py)."""
    lab, n = ndimage.label(win)
    if not n:
        return win
    sizes = ndimage.sum(win, lab, range(1, n + 1))
    big = sizes.max()
    keep = []
    for j, sl in enumerate(ndimage.find_objects(lab)):
        edge = sl[1].start == 0 or sl[1].stop == win.shape[1] or sl[0].start == 0 or sl[0].stop == win.shape[0]
        if sizes[j] >= 60 and not (edge and sizes[j] < big * 0.25):
            keep.append(j + 1)
    return np.isin(lab, keep)


def soft_ground_shadow(rgba: np.ndarray) -> None:
    """La sombra dibujada bajo los pies, si la hay (mancha oscura y lisa al fondo) → semitransparente:
    el motor ya pone su sombra, y una elipse negra opaca tapaba el suelo."""
    m = rgba[..., 3] > 0
    ys = np.nonzero(m.any(1))[0]
    if not len(ys):
        return
    band = np.zeros_like(m)
    band[max(0, ys[-1] - int(0.09 * (ys[-1] - ys[0] + 1))):ys[-1] + 1] = True
    rgb = rgba[..., :3]
    flat = band & m & (rgb.max(2) < 48) & (local_std(rgb.mean(2).astype(np.float32)) < 4)
    rgba[..., 3][flat] = 105


def place(f: Image.Image, ax: float, k: float, effect: bool) -> tuple[Image.Image, bool]:
    """Escala el fotograma y lo pone en su celda: pies en (FW/2, FOOT·FH) o, si es un efecto, centrado.
    El cuerpo no se mueve aunque algo se salga: lo que sobra se recorta (devuelve si hubo recorte)."""
    g = f.resize((max(1, round(f.width * k)), max(1, round(f.height * k))), Image.LANCZOS)
    ga = np.asarray(g).copy()
    if not effect:
        # alfa duro (pixel art), salvo la sombra del suelo, que se queda a medias
        ga[..., 3] = np.where(ga[..., 3] > 150, 255, np.where(ga[..., 3] > 60, 105, 0))
    g = Image.fromarray(ga)
    fx = round(FW / 2 - ax * k)
    fy = (FH - g.height) // 2 if effect else round(FH * FOOT) - g.height
    big = Image.new("RGBA", (FW * 3, FH * 3))
    big.alpha_composite(g, (FW + fx, FH + fy))
    return big.crop((FW, FH, FW * 2, FH * 2)), fx < 0 or fy < 0 or fx + g.width > FW


def build(src: str, dst: str, rows: int, mode: str, lighten: bool, effect: bool, beam: bool) -> None:
    rgb = np.asarray(Image.open(src).convert("RGB"))
    if effect:
        rgba = effect_rgba(rgb, mode)
    else:
        m = hero_mask(rgb)
        if lighten:
            rgb = brighten(rgb, m)
        rgba = np.dstack([rgb, (m * 255).astype(np.uint8)])
    m = rgba[..., 3] > 25
    k = K_EFECTO if effect else K
    W = m.shape[1]
    rcut = cuts(m.sum(1), rows, 0.3)
    sheet = Image.new("RGBA", (FW * 4, FH * rows))
    for r in range(rows):
        y0, y1 = rcut[r], rcut[r + 1]
        band = m[y0:y1]
        if beam and r == rows - 1:
            ys = np.nonzero(band.any(1))[0]
            seg = rgba[y0 + ys[0]:y0 + ys[-1] + 1].copy()
            # sin motas sueltas: solo lo que forma parte del rayo
            lab, n = ndimage.label(seg[..., 3] > 25)
            if n:
                sz = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
                seg[..., 3] = np.where(np.isin(lab, [i + 1 for i, s in enumerate(sz) if s >= 60]), seg[..., 3], 0)
            strip = Image.fromarray(seg)
            strip = strip.resize((FW * 4, max(1, round(strip.height * FW * 4 / W))), Image.LANCZOS)
            sheet.alpha_composite(strip, (0, r * FH + (FH - strip.height) // 2))
            print(f"  fila {r}: rayo {strip.width}x{strip.height}")
            continue
        ccut = cuts(band.sum(0), 4)
        for c in range(4):
            x0, x1 = ccut[c], ccut[c + 1]
            win = clean(band[:, x0:x1])
            if not win.any():
                print(f"  aviso: fila {r} fotograma {c} vacío")
                continue
            ys, xs = np.nonzero(win.any(1))[0], np.nonzero(win.any(0))[0]
            sub = win[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]
            px = rgba[y0 + ys[0]:y0 + ys[-1] + 1, x0 + xs[0]:x0 + xs[-1] + 1].copy()
            px[..., 3] = np.where(sub, px[..., 3], 0)
            if not effect:
                soft_ground_shadow(px)
            # ancla: centro de las 14 filas de abajo (pies o sombra), como hoja_ia.py; un efecto, su centro.
            # Ojo: si un arma toca el suelo (el espadón del bárbaro) entra en esas filas y desplaza el cuerpo;
            # barbaro_grid.png se recentró después por las botas, fotograma a fotograma: no la regeneres sin revisarlo.
            low = np.nonzero(sub[-14:].any(0))[0]
            ax = sub.shape[1] / 2 if effect else (low.min() + low.max()) / 2
            cell, clipped = place(Image.fromarray(px, "RGBA"), ax, k, effect)
            if clipped:
                print(f"  aviso: fila {r} fotograma {c} se sale de la celda (recortado)")
            sheet.alpha_composite(cell, (c * FW, r * FH))
    if effect:
        # los resplandores necesitan su alfa suave completo: PNG RGBA sin reducir colores
        sheet.save(dst, optimize=True)
    else:
        # pixel art con alfa duro: 255 colores bastan y el PNG pesa la mitad
        sheet.quantize(colors=255, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(dst, optimize=True)
    print(f"{dst}: {sheet.width}x{sheet.height} ({rows} filas de {FW}x{FH})")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("dst"); ap.add_argument("rows", type=int)
    ap.add_argument("--fondo", default="liso", choices=["liso", "cuadros"])
    ap.add_argument("--aclarar", action="store_true")
    ap.add_argument("--efecto", action="store_true", help="efecto que flota: alfa suave, escala propia y centrado")
    ap.add_argument("--rayo", action="store_true", help="la última fila es un rayo continuo (Semilla oscura)")
    a = ap.parse_args()
    build(a.src, a.dst, a.rows, a.fondo, a.aclarar, a.efecto, a.rayo)
    return 0


if __name__ == "__main__":
    sys.exit(main())
