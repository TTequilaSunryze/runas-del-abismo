#!/usr/bin/env python3
"""ART.GLOBAL.01 — Inventario reproducible de la biblioteca gráfica.

Sólo lee: recorre `public/` y `docs/arte/`, mide cada recurso, abre cada PXO
(contenedor ZIP de Pixelorama) y busca sus consumidores en el código fuente.
Escribe `inventario.json` y `inventario.csv` junto a este script.
No modifica, mueve ni elimina ningún recurso.

Uso (desde la raíz del repositorio):
    python3 -I docs/arte/ART.GLOBAL.01/inventariar.py
"""
from __future__ import annotations

import csv
import hashlib
import json
import re
import zipfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent
GRAPHIC = {'.png', '.webp', '.jpg', '.jpeg', '.gif'}
FONTS = {'.woff2', '.woff', '.ttf', '.otf'}

# ---------------------------------------------------------------------------
# Corpus de consumidores: código, estilos, datos y páginas de entrada.
# ---------------------------------------------------------------------------
def corpus() -> str:
    parts: list[str] = []
    for p in (ROOT / 'src').rglob('*'):
        if p.suffix in {'.ts', '.css', '.json'}:
            parts.append(p.read_text(encoding='utf-8', errors='ignore'))
    for p in ROOT.glob('*.html'):
        parts.append(p.read_text(encoding='utf-8', errors='ignore'))
    return '\n'.join(parts)

CODE = corpus()

# Carpetas cuyos archivos se cargan con rutas construidas por id (catálogos).
DYNAMIC = {
    'relics': 'RELIC_CATALOG (campo art)',
    'icons/runes2': 'icons/runes2/${id}.png (runas 2.0)',
    'heroes': 'HERO_ART / HERO_PORTRAIT (screens.ts)',
    'npc': 'npc/${id}_${anim}.png (screens.ts, settlement.ts)',
    'bg': 'escenas y asentamiento (settlement.ts, scenes.ts)',
    'eventos/catacumbas': 'catálogo de acontecimientos',
    'eventos/evc001': 'piloto ART.EVT.02.01',
    'iso': 'renderizado isométrico (render/)',
    'map/dioramas': 'mapEnvironment.ts SRC(dioramas/…)',
    'map/backgrounds': 'mapEnvironment.ts SRC(backgrounds/…)',
    'map/effects/runic_seal.png': 'mapNavigation.ts RUNIC_SEAL',
    'items': 'iconos de equipamiento (items)',
    'tiles': 'tablero Canvas (render/board.ts)',
    'icons/arquero': 'spellicons.ts', 'icons/arquero2': 'spellicons.ts', 'icons/acechador2': 'spellicons.ts',
    'icons/arquitecto2': 'spellicons.ts', 'icons/barbaro2': 'spellicons.ts', 'icons/carcelero': 'spellicons.ts',
    'icons/carcelero2': 'spellicons.ts', 'icons/pistolero2': 'spellicons.ts', 'icons/tejedora2': 'spellicons.ts',
    'icons/zorro': 'spellicons.ts', 'icons/zorro2': 'spellicons.ts',
}

def consumer(rel: str) -> str:
    """Devuelve cómo se consume un recurso público: ruta, id, catálogo o sin referencia."""
    no_ext = rel.rsplit('.', 1)[0]
    if rel in CODE or no_ext in CODE:
        return 'ruta'
    # Ruta relativa a una base construida (`${frontArt}art-ui-02-1/logotipo.png`).
    tail = rel.split('/', 1)[1] if rel.startswith('ui/') and rel.count('/') > 1 else ''
    if tail and re.search(r'\}' + re.escape(tail), CODE):
        return 'ruta'
    stem = Path(rel).stem
    # Rutas construidas con plantilla: `ui/art-ui-02/sello-${estado}.png`.
    m = re.match(r'(.+?[-_])[^/-]+$', no_ext)
    if m and re.search(re.escape(m.group(1)) + r'\$\{', CODE):
        return 'plantilla'
    # Las bibliotecas de interfaz sólo se cargan por ruta: un nombre repetido en otra
    # biblioteca (art-ui-02 frente a art-ui-02-1) no cuenta como consumo.
    if rel.startswith('ui/'):
        return 'sin referencia'
    if re.search(r"['\"`/]" + re.escape(stem) + r"['\"`.]", CODE):
        return 'id'
    for key, how in DYNAMIC.items():
        if rel == key or rel.startswith(key + '/'):
            return 'catálogo: ' + how
    return 'sin referencia'

# ---------------------------------------------------------------------------
# Categorías de la auditoría (apartado 1 de ART.GLOBAL.01) y clasificación.
# ---------------------------------------------------------------------------
NAV_ICONS = {'ajustes', 'cerrar', 'salir', 'grupo', 'ficha', 'mochila', 'grimorio', 'registro', 'mapa',
             'hud_art_mapa', 'hud_art_libro', 'hud_art_salir', 'hud_art_reloj', 'hud_art_ojo', 'hud_art_senal',
             'hud_senal', 'libro_abierto'}
RESOURCE_ICONS = {'oro', 'ecos', 'escofinas', 'vida', 'curacion', 'hud_art_pa', 'hud_art_pm', 'hud_art_bolsa', 'hud_bolsa'}
LIFE_ICONS = {'hud_art_vida', 'hud_art_escudo', 'corazon', 'escudo'}

def category(rel: str) -> str:
    p, stem = rel, Path(rel).stem
    if p.startswith('ui/fonts/') or '/fonts/' in p:
        return 'Tipografías'
    if p.startswith('ui/rewards-ornamental/'):
        return {'marco-comun': 'Marcos de rareza', 'marco-raro': 'Marcos de rareza', 'marco-legendario': 'Marcos de rareza',
                'circulo-comun': 'Medallones', 'circulo-raro': 'Medallones', 'circulo-legendario': 'Medallones',
                'medallon-hechizo': 'Medallones', 'resplandor-medallon': 'Estados (selección/hover/deshabilitado)',
                'resplandor': 'Estados (selección/hover/deshabilitado)', 'encabezado': 'Cabeceras ornamentales',
                'placa-rareza': 'Cabeceras ornamentales', 'separador': 'Separadores', 'textura': 'Texturas'}.get(
                    stem, 'Fondos y escenarios ornamentales')
    if p.startswith(('ui/art-ui-02/', 'ui/art-ui-02-1/', 'ui/recompensas-hechizos/')):
        if stem.startswith('carta-') or stem == 'marco':
            return 'Marcos de rareza' if stem in {'carta-comun', 'carta-rara', 'carta-legendaria'} else 'Marcos maestros'
        if stem.startswith(('marco-', 'retrato-')):
            return 'Marcos maestros'
        if stem.startswith('cabecera'):
            return 'Cabeceras ornamentales'
        if stem.startswith('separador'):
            return 'Separadores'
        if stem in {'obsidiana', 'piedra', 'pergamino'}:
            return 'Texturas'
        if stem.startswith(('principal-', 'secundario-', 'peligro-', 'cuadrado-', 'pestana-', 'boton-')):
            return 'Botones'
        if stem.startswith(('casilla-', 'sello-')):
            return 'Estados (selección/hover/deshabilitado)'
        if stem.startswith('flecha-'):
            return 'Iconos de navegación'
        if stem.startswith('badge-'):
            return 'Indicadores de recursos'
        if stem == 'pedestal-runa':
            return 'Medallones'
        if stem == 'logotipo':
            return 'Logotipo'
        return 'Otros de interfaz'
    if p.startswith('ui/evoluciones/'):
        return 'Iconos de juego (evoluciones)'
    if p.startswith('map/'):
        if p.startswith('map/ui/'):
            return 'Separadores' if 'divider' in stem else 'Tooltips y paneles contextuales'
        if p.startswith('map/effects/'):
            return 'Estados (selección/hover/deshabilitado)'
        if p.startswith('map/bridges/'):
            return 'Mapa: conexiones'
        if p.startswith('map/backgrounds/'):
            return 'Fondos y escenarios ornamentales'
        return 'Mapa: dioramas'
    if p.startswith('icons/'):
        if stem in NAV_ICONS or stem.startswith('mapa_') or stem.startswith('nodo_'):
            return 'Iconos de navegación'
        if stem in RESOURCE_ICONS:
            return 'Indicadores de recursos'
        if stem in LIFE_ICONS:
            return 'Barras de vida y escudo'
        if stem.startswith('st_'):
            return 'Iconos de estado de combate'
        if p.count('/') > 1 and not p.startswith('icons/runes2/'):
            return 'Iconos de hechizos'
        if p.startswith('icons/runes2/') or stem.startswith('runa_'):
            return 'Iconos de runas'
        return 'Iconos de objetos y conceptos'
    if p.startswith('relics/'):
        return 'Iconos de reliquias'
    if p.startswith(('heroes/', 'npc/', 'iso/units/')):
        return 'Personajes y sprites'
    if p.startswith(('bg/', 'eventos/', 'iso/', 'tiles/')):
        return 'Escenarios e ilustraciones'
    if p.startswith('items/'):
        return 'Iconos de objetos y conceptos'
    return 'Otros'

# Sustituciones conocidas y documentadas por las fases anteriores.
SUPERSEDED = {
    'map/effects/runic_lighting.png': 'Retirado en ART.UI.08.7.5 (sustituido por runic_seal).',
    'map/effects/selection_ring.png': 'Retirado en ART.UI.08.7.5 (sustituido por runic_seal).',
    'map/ui/ornamental_divider.png': 'Preparado en ART.UI.08.7.1; sin consumidor en el mapa actual.',
    'icons/hud_bolsa.png': 'Sustituido por hud_art_bolsa (ART.UI.07.1) mediante alias en combat.ts.',
    'icons/hud_senal.png': 'Sustituido por hud_art_senal (ART.UI.07.1) mediante alias en combat.ts.',
}

def classify(rel: str, used: str) -> tuple[str, str]:
    """Clasificación R/A/C/O frente a la dirección híbrida y su justificación."""
    p, stem = rel, Path(rel).stem
    unused = used == 'sin referencia'
    if p in SUPERSEDED:
        return 'O', SUPERSEDED[p]
    if p.startswith('map/bridges/'):
        return 'O', 'Puentes retirados en ART.UI.08.7.4.R2 (navegación sin caminos físicos). Se conservan.'
    if p.startswith('ui/rewards-ornamental/'):
        if stem == 'placa-rareza':
            return 'R', 'A12 aprobada y reservada; candidata para rótulos de sección.'
        return 'R', 'Biblioteca ornamental A01–A16 aprobada (ART.REL.05 / RUN.01 / REW.02): referencia de la dirección híbrida.'
    if p.startswith('ui/fonts/'):
        return 'R', 'Lora local con licencia OFL: tipografía principal de las interfaces ornamentales.'
    if p.startswith('ui/art-ui-02-1/fonts/'):
        return 'R', 'Pixelify Sans local (OFL): títulos de pantallas pixel según ART.001.T1.'
    if p.startswith('ui/art-ui-02-1/'):
        if stem == 'logotipo':
            return 'R', 'Logotipo original aprobado: se mantiene sin cambios.'
        if stem in {'carta-comun', 'carta-rara', 'carta-legendaria', 'carta-heroe', 'carta-evolucion',
                    'carta-narrativa', 'carta-panoramica'}:
            return 'A', ('Marco pixel 33×33 aprobado (ART.UI.02.1) y vigente en tienda, grimorio y fichas; '
                         'en interfaces ornamentales su función la cubren A01–A03. Adaptar o sustituir sólo por decisión del director.')
        return 'A', ('Pieza aprobada ART.UI.02.1, vigente en pantallas pixel. Para interfaces ornamentales requiere '
                     'equivalente de metal envejecido de mayor definición.')
    if p.startswith('ui/art-ui-02/'):
        if not unused:
            return 'A', 'Borrador ART.UI.02 aún consumido (sin equivalente en 02.1); migrar al refinamiento cuando se autorice.'
        return 'O', 'Borrador ART.UI.02 sustituido por el refinamiento ART.UI.02.1; sin consumidor.'
    if p.startswith('ui/recompensas-hechizos/'):
        if unused:
            return 'O', 'Piloto UI.01 sin consumidor actual.'
        return 'A', 'Piloto UI.01 (2026) aún referenciado; la recompensa de hechizos usa ya la cámara ornamental.'
    if p.startswith('map/ui/context_panel'):
        return 'A', ('Panel aprobado ART.UI.08.7.1 usado como border-image de controles; produce contenedores '
                     'rectangulares que ART.GLOBAL.02 debe reducir.')
    if p.startswith('map/'):
        return 'R', 'Recurso del mapa aprobado (ART.UI.08.7.1 / 08.7.5) y vigente en Las Catacumbas Olvidadas.'
    if p.startswith('icons/hud_art_'):
        return 'A', ('Símbolo 16×16 de ART.UI.07.1 construido por script, sin aprobación artística registrada; '
                     'lectura correcta pero acabado plano frente a los iconos 64×64. Para el HUD ornamental '
                     'requiere original aprobado (véase recursos faltantes).')
    if unused:
        return 'R', 'Pixel art conservado; sin consumidor detectado por el análisis estático (puede ser histórico o reserva).'
    return 'R', 'Pixel art aprobado o vigente: se conserva sin cambios.'

# ---------------------------------------------------------------------------
# Medición de recursos y proyectos PXO.
# ---------------------------------------------------------------------------
def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()

def image_info(path: Path) -> dict:
    try:
        with Image.open(path) as im:
            alpha = im.mode in {'RGBA', 'LA', 'PA'} or (im.mode == 'P' and 'transparency' in im.info)
            partial = False
            if alpha:
                a = im.convert('RGBA').getchannel('A')
                lo, hi = a.getextrema()
                partial = any(0 < v < 255 for v in set(a.tobytes())) if hi > 0 else False
                transp = 'sin transparencia' if lo == 255 else ('parcial' if partial else 'binaria')
            else:
                transp = 'opaco'
            return {'ancho': im.width, 'alto': im.height, 'modo': im.mode, 'transparencia': transp}
    except Exception as exc:  # noqa: BLE001 — se registra, no se interrumpe el inventario
        return {'error': str(exc)}

def pxo_info(path: Path) -> dict:
    try:
        with zipfile.ZipFile(path) as z:
            d = json.loads(z.read('data.json'))
        return {'pxo_version': d.get('pxo_version'), 'ancho': d.get('size_x'), 'alto': d.get('size_y'),
                'capas': [l.get('name') for l in d.get('layers', [])], 'fotogramas': len(d.get('frames', []))}
    except Exception as exc:  # noqa: BLE001
        return {'error': f'PXO no legible: {exc}'}

def main() -> None:
    public = ROOT / 'public'
    rows: list[dict] = []
    for f in sorted(public.rglob('*')):
        if not f.is_file() or f.suffix.lower() not in GRAPHIC | FONTS:
            continue
        rel = f.relative_to(public).as_posix()
        used = consumer(rel)
        cls, why = classify(rel, used)
        row = {'tipo': 'publicado', 'ruta': f'public/{rel}', 'biblioteca': '/'.join(rel.split('/')[:-1]) or '.',
               'categoria': category(rel), 'bytes': f.stat().st_size, 'sha256': sha(f), 'consumo': used,
               'clasificacion': cls, 'justificacion': why}
        if f.suffix.lower() in GRAPHIC:
            row.update(image_info(f))
        rows.append(row)
    for f in sorted((ROOT / 'docs' / 'arte').rglob('*.pxo')):
        rel = f.relative_to(ROOT).as_posix()
        info = pxo_info(f)
        rows.append({'tipo': 'maestro PXO', 'ruta': rel, 'biblioteca': f.parent.relative_to(ROOT).as_posix(),
                     'categoria': 'Proyectos maestros PXO', 'bytes': f.stat().st_size, 'sha256': sha(f),
                     'consumo': 'fuente editable (no se carga en el juego)', 'clasificacion': 'R',
                     'justificacion': 'Máster editable de Pixelorama: se conserva intacto.', **info})
    (OUT / 'inventario.json').write_text(json.dumps(rows, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    keys = ['tipo', 'ruta', 'biblioteca', 'categoria', 'ancho', 'alto', 'modo', 'transparencia', 'bytes',
            'consumo', 'clasificacion', 'justificacion', 'pxo_version', 'capas', 'sha256', 'error']
    with (OUT / 'inventario.csv').open('w', newline='', encoding='utf-8') as fh:
        w = csv.DictWriter(fh, fieldnames=keys, extrasaction='ignore')
        w.writeheader()
        for r in rows:
            w.writerow({**r, 'capas': ' | '.join(r.get('capas', []) or [])})
    print(f'{len(rows)} entradas')

# ---------------------------------------------------------------------------
# Manifiesto de recursos de interfaz (esquema de la skill rda-pixelorama-art).
# ---------------------------------------------------------------------------
APPROVAL = [  # (prefijo, estado documentado, documento de referencia)
    ('ui/rewards-ornamental/', 'Originales A01–A16 aprobados por el director; publicación autorizada. Aceptación final de la composición pendiente de revisión.', 'docs/arte/ART.REL.05.3/LEEME.md'),
    ('ui/art-ui-02-1/fonts/', 'Fuente OFL servida en local.', 'docs/arte/ART_UI_03_INTEGRACION.md'),
    ('ui/art-ui-02-1/', 'Lotes A/B/C y logotipo aprobados explícitamente (ART.UI.03).', 'docs/arte/ART_UI_03_INTEGRACION.md'),
    ('ui/art-ui-02/', 'Borrador histórico ART.UI.02, sustituido por ART.UI.02.1 salvo las piezas aún consumidas.', 'docs/arte/ART.UI.02/LEEME.md'),
    ('ui/recompensas-hechizos/', 'Piloto UI.01 (sin aprobación de biblioteca registrada).', 'docs/arte/UI.01/LEEME.md'),
    ('ui/evoluciones/', 'Emblemas UI.02 (piloto).', 'docs/arte/UI.02/LEEME.md'),
    ('ui/fonts/', 'Lora local, licencia OFL (ART.001.T1).', 'docs/arte/DIRECTIVA_ARTISTICA.md'),
    ('map/effects/runic_seal', 'Original aprobado; integración ART.UI.08.7.5 pendiente de aprobación artística.', 'docs/arte/ART_UI_08_7_5.md'),
    ('map/', 'Originales aprobados y preparados en ART.UI.08.7.1.', 'docs/arte/ART.UI.08.7.1/INFORME.md'),
    ('icons/mapa_', 'Revisión v2 aprobada por el director (03/12/2026).', 'docs/arte/ART_UI_06_2_INTEGRACION.md'),
    ('icons/hud_art_', 'Sin aprobación artística registrada (ART.UI.07.1).', 'docs/arte/ART.UI.07.1/LEEME.md'),
    ('icons/', 'Icono pixel art del juego (atlas originales).', 'src/ui/gameicons.ts'),
]
INTERFACE = ('ui/', 'map/', 'icons/hud', 'icons/mapa_')
INTERFACE_ICONS = NAV_ICONS | RESOURCE_ICONS | LIFE_ICONS


def manifest(rows: list[dict]) -> list[dict]:
    pxo_by_stem: dict[str, list[str]] = {}
    for r in rows:
        if r['tipo'] == 'maestro PXO':
            pxo_by_stem.setdefault(Path(r['ruta']).stem, []).append(r['ruta'])
    orn = {m['runtime']: m for m in json.loads((ROOT / 'docs/arte/ART.REL.05.3/manifiesto.json').read_text(encoding='utf-8'))}
    lib_hint = {'ui/art-ui-02-1/': 'ART.UI.02.1/', 'ui/art-ui-02/': 'ART.UI.02/', 'ui/recompensas-hechizos/': 'UI.01/',
                'ui/evoluciones/': 'UI.02/', 'icons/mapa_': 'ART.UI.06.2/', 'icons/hud_art_': 'ART.UI.07.1/'}
    out = []
    for r in rows:
        if r['tipo'] != 'publicado':
            continue
        rel = r['ruta'][len('public/'):]
        stem = Path(rel).stem
        if not (rel.startswith(INTERFACE) or (rel.startswith('icons/') and rel.count('/') == 1 and stem in INTERFACE_ICONS)):
            continue
        estado, doc = next(((e, d) for pre, e, d in APPROVAL if rel.startswith(pre)), ('', ''))
        pxo, master, origin = None, None, None
        if r['ruta'] in orn:
            m = orn[r['ruta']]
            pxo = f"docs/arte/ART.REL.05.3/{m['pxo']}"
            master, origin = f"docs/arte/ART.REL.05.3/{m['master']}", m.get('original')
        else:
            hint = next((v for k, v in lib_hint.items() if rel.startswith(k)), None)
            cands = pxo_by_stem.get(stem, [])
            pxo = next((c for c in cands if hint and hint in c), None)
            if rel.startswith('map/'):
                sub = rel[len('map/'):]
                for base in ('docs/arte/ART.UI.08.7.1/native/', 'docs/arte/ART.UI.08.7.1/map/'):
                    if (ROOT / base / sub).exists():
                        master = base + sub
                        break
                if sub == 'effects/runic_seal.png':
                    master = 'docs/arte/ART.UI.08.7.1/native/map_runic_seal_v2_rgba.png'
        out.append({'id': stem, 'png': r['ruta'], 'pxo': pxo, 'master': master, 'original': origin,
                    'ancho': r.get('ancho'), 'alto': r.get('alto'), 'formato': Path(rel).suffix[1:].upper(),
                    'transparencia': r.get('transparencia'), 'categoria': r['categoria'], 'consumo': r['consumo'],
                    'clasificacion': r['clasificacion'], 'justificacion': r['justificacion'],
                    'estado': estado, 'referencia': doc, 'sha256': r['sha256']})
    return out


if __name__ == '__main__':
    main()
    rows = json.loads((OUT / 'inventario.json').read_text(encoding='utf-8'))
    man = manifest(rows)
    (OUT / 'manifiesto.json').write_text(json.dumps(man, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'{len(man)} recursos de interfaz en el manifiesto')
