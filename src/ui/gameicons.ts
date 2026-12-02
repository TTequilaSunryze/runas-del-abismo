import type { NodeKind } from '../game/run';

// Iconos del juego (public/icons, recortados de los atlas de arte): sustituyen a los emojis de la interfaz.
// Un único mapa emoji → icono y un observador que los cambia en cualquier pantalla, tooltip o ventana que se dibuje.
// Los iconos de los hechizos de los héroes son imágenes propias (spellicons) y no pasan por aquí.

/** Ruta pública de un icono (public/icons/<nombre>.png). */
export const iconUrl = (name: string): string => `${import.meta.env.BASE_URL}icons/${name}.png`;
/** Icono en línea, del tamaño del texto que lo rodea. */
export const gi = (name: string, cls = ''): string => `<img class="gi ${cls}" src="${iconUrl(name)}" alt="" draggable="false">`;

/** Emoji de la interfaz → icono. Los signos que no son iconos (flechas, ✔, ✕, ★…) se quedan como están. */
export const EMOJI_ICON: Record<string, string> = {
  '💰': 'oro', '🪙': 'oro', '✨': 'ecos', '🔔': 'escofinas', '❤': 'vida', '💗': 'vida', '💚': 'curacion', '💧': 'curacion',
  '⚔': 'combate', '🏟': 'combate', '☠': 'calavera_cuernos', '💀': 'calavera', '👑': 'nodo_jefe', '❓': 'desconocido', '❔': 'desconocido',
  '🎁': 'nodo_tesoro', '🔥': 'fuego', '🌡': 'fuego', '⚒': 'forja', '🛠': 'forja', '🔧': 'forja', '🧰': 'forja', '🕯': 'vela', '⛓': 'nodo_jaula',
  '🩸': 'sangre', '🗝': 'llave', '🔓': 'llave', '🔒': 'st_silencio', '🛡': 'escudo', '🔮': 'orbe', '🧪': 'pocion', '🎯': 'st_marca',
  '🗺': 'mapa', '📜': 'pergamino', '📖': 'libro_abierto', '📚': 'libros', '📋': 'rollo', '👥': 'grupo', '🌑': 'vacio', '🕳': 'vacio', '🌌': 'vacio',
  '🏆': 'logro', '🏅': 'logro', '🎖': 'logro', '⏳': 'reloj', '⌛': 'reloj', '⏱': 'reloj', '👁': 'amuleto_ojo', '🔷': 'runa_circulo',
  '⚡': 'estallido', '💥': 'estallido', '🧨': 'estallido', '💣': 'estallido', '🧱': 'ruina', '🎒': 'mochila', '🗡': 'daga', '🔪': 'daga',
  '❄': 'st_hielo', '🏺': 'vitrina', '📊': 'ficha', '🪞': 'espejo', '👻': 'mano_espectral', '🗿': 'obelisco', '🔨': 'st_aturdido', '🪨': 'escofinas',
  '🧭': 'brujula', '🔭': 'sextante', '🔍': 'brujula', '🔎': 'brujula', '🚪': 'salir', '🎓': 'grimorio', '🫀': 'corazon', '🪓': 'hacha', '🌀': 'espiral',
  '🥾': 'botas', '👢': 'botas', '🏮': 'farol', '🦴': 'saco_huesos', '🌟': 'st_bendicion', '✴': 'st_bendicion', '🍀': 'st_regeneracion', '🌱': 'st_regeneracion',
  '🦷': 'calavera', '🎲': 'gema', '🪶': 'velocidad', '💫': 'espiral', '🕸': 'st_raices', '🌿': 'st_raices', '📦': 'nodo_tesoro', '🪽': 'velocidad',
};

/** Icono de cada tipo de sala del mapa. */
export const NODE_ART: Record<NodeKind, string> = {
  combat: 'mapa_combat', elite: 'mapa_elite', boss: 'mapa_boss', event: 'mapa_event', rest: 'mapa_rest', shop: 'mapa_shop',
  treasure: 'mapa_treasure', shrine: 'mapa_shrine', forge: 'mapa_forge', altar: 'mapa_altar', cage: 'mapa_cage', sangre: 'mapa_sangre', vault: 'mapa_vault',
};

/**
 * Icono de cada estado alterado (public/icons, recortados del atlas de estados). Todos los estados del catálogo tienen uno:
 * se usan en el tablero (debajo de la vida), en el registro, en la ficha de unidad y en las fichas de runas.
 */
export const STATUS_ART: Record<string, string> = {
  // daño progresivo
  burn: 'st_quemadura', poison: 'st_veneno', bleed: 'st_sangrado',
  // control
  stun: 'st_aturdido', slow: 'st_hielo', chill: 'st_hielo', frozen: 'st_hielo', rooted: 'st_raices', charm: 'corazon',
  chained: 'vinculo', anchor: 'sello',
  // debilitamientos
  vuln: 'st_vulnerable', exposed: 'st_vulnerable', mark: 'st_marca', weak: 'st_debilitado', corrupt: 'st_maldicion',
  // marcas
  deathmark: 'calavera_cuernos', doom: 'reloj', resonance: 'runa_estallido', verdugo: 'st_marca', fading: 'runa_niebla',
  // beneficios
  empower: 'st_potenciado', frenzy: 'st_potenciado', reach: 'flecha', invis: 'runa_niebla', smoke: 'runa_niebla', guarded: 'st_protegido',
  kinetic: 'st_protegido', prism: 'runa_cristal', immune: 'st_bendicion', orbita: 'espiral', silver: 'medallon', regen: 'st_regeneracion',
  haste: 'velocidad', ward: 'escudo_runico',
};
/** Icono en línea de un estado (con el emoji del catálogo si no tuviera arte). */
export const statusGi = (kind: string, fallback = '', cls = ''): string => (STATUS_ART[kind] ? gi(STATUS_ART[kind]!, `st ${cls}`) : fallback);

const KEYS = Object.keys(EMOJI_ICON).sort((a, b) => b.length - a.length);
const RE = new RegExp(`(${KEYS.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\uFE0F?`, 'gu');
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'OPTION', 'SELECT', 'CANVAS', 'TITLE']);

/** Cambia los emojis de un texto HTML ya escapado por iconos (para cadenas que se insertan a mano). */
export const iconize = (html: string): string => html.replace(RE, (_, e: string) => gi(EMOJI_ICON[e]!));

function swapText(t: Text): void {
  const s = t.nodeValue;
  if (!s || !RE.test(s)) return;
  RE.lastIndex = 0;
  const p = t.parentElement;
  if (!p || SKIP.has(p.tagName) || p.closest('svg, .noico, [contenteditable]')) return;
  const frag = document.createDocumentFragment();
  let last = 0;
  for (const m of s.matchAll(RE)) {
    if (m.index! > last) frag.append(s.slice(last, m.index));
    const img = document.createElement('img');
    img.className = 'gi'; img.alt = m[1]!; img.draggable = false; img.src = iconUrl(EMOJI_ICON[m[1]!]!);
    frag.append(img);
    last = m.index! + m[0].length;
  }
  if (last < s.length) frag.append(s.slice(last));
  t.replaceWith(frag);
}
function swapTree(n: Node): void {
  if (n.nodeType === Node.TEXT_NODE) { swapText(n as Text); return; }
  if (n.nodeType !== Node.ELEMENT_NODE || SKIP.has((n as Element).tagName)) return;
  const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
  const list: Text[] = [];
  for (let x = w.nextNode(); x; x = w.nextNode()) list.push(x as Text);
  list.forEach(swapText);
}

/** Vigila el documento y cambia los emojis por iconos en todo lo que se dibuje (pantallas, tooltips, ventanas). */
export function installIcons(root: Node = document.body): void {
  if (typeof MutationObserver === 'undefined') return;
  swapTree(root);
  new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'characterData') swapText(m.target as Text);
      else m.addedNodes.forEach(swapTree);
    }
  }).observe(root, { childList: true, subtree: true, characterData: true });
}
