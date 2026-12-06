/** Propuesta previa a aprobación; la galería no inicia sesión ni escribe guardados. */
import { masterCard, type MasterCardData, type CardState } from '../ui/masterCard';
import { spellMasterData } from '../ui/spellMasterCard';
import { spellIconAsset } from '../ui/spellicons';
import { SPELLS } from '../core/classes/spells';
import { CLASSES } from '../core/classes/classes';
import { REDESIGNS, type ClassRedesign } from '../core/classes/redesign';
import { tuned, canUpgrade, UPGRADES } from '../core/upgrades';
import { placeProblem, resolveSkillTrace, RUNES2, type SkillRunes } from '../core/runes2';
import './masterCards.css';
import './spellCards.css';

const classes = Object.values(REDESIGNS);
const root = document.querySelector<HTMLElement>('#card-gallery')!;
root.innerHTML = `<header class="gallery-heading"><div><p>RUNAS DEL ABISMO · ARCHIVO ARTÍSTICO</p><h1>Cartas de hechizos</h1></div><div class="gallery-phase">ART.UI.08.2.1<br>Refinamiento visual</div></header>
<nav class="gallery-nav" aria-label="Clases y comparativas"></nav><p class="gallery-note" role="status"></p><section class="spell-content" aria-label="Hechizos"></section>`;
const nav = root.querySelector('nav')!;
const note = root.querySelector<HTMLElement>('.gallery-note')!;
const content = root.querySelector<HTMLElement>('.spell-content')!;
const skillCount = classes.reduce((total, cls) => total + cls.start.length + cls.learnable.length, 0);
const label = (id: string, c: ClassRedesign) => c.start.includes(id) ? 'Básico' as const : 'Avanzado' as const;
function section(title: string, className: string) {
  const block = document.createElement('section');
  block.className = className;
  const heading = document.createElement('h2'); heading.textContent = title;
  block.append(heading); content.append(block); return block;
}
function grid(block: HTMLElement) {
  const cards = document.createElement('div'); cards.className = 'spell-grid'; block.append(cards); return cards;
}
function insertCard(parent: HTMLElement, data: MasterCardData, start: CardState = 'normal') {
  let state = start;
  const card = masterCard(data, state, () => {
    state = state === 'selected' ? 'normal' : 'selected';
    card.setState(state); note.textContent = `${data.name} · ${state === 'selected' ? 'seleccionada' : 'deseleccionada'} (muestra, sin efectos de juego)`;
  });
  parent.append(card.element);
}
function showAtlas() {
  note.textContent = `${skillCount} iconos reales a 48×48 (1×). Selecciona un icono para ver su carta a 144×144 (3×).`;
  for (const c of classes) {
    const block = section(CLASSES[c.cls].name, 'spell-atlas-section');
    const icons = document.createElement('div'); icons.className = 'spell-atlas-grid'; block.append(icons);
    for (const id of [...c.start, ...c.learnable]) {
      const d = SPELLS[id]!;
      const art = spellIconAsset(d);
      if (!art) throw Error(`Falta ilustración propia para ${id}`);
      const tile = document.createElement('button'); tile.type = 'button'; tile.className = 'spell-atlas-tile'; tile.dataset.spellId = id; tile.title = id;
      const image = document.createElement('img'); image.src = art; image.alt = ''; image.width = image.height = 48;
      const name = document.createElement('span'); name.textContent = d.name;
      const type = document.createElement('small'); type.textContent = label(id, c);
      tile.append(image, name, type); icons.append(tile);
      tile.addEventListener('click', () => {
        open(c.cls);
        const card = content.querySelector<HTMLElement>(`[data-card-id="${id}"]`)!;
        card.scrollIntoView({ block: 'center' }); card.querySelector('button')?.focus({ preventScroll: true });
      });
    }
  }
}
function showClass(c: ClassRedesign) {
  note.textContent = `${CLASSES[c.cls].name} · ${c.start.length} básicos + ${c.learnable.length} avanzados · arte original a 3×`;
  for (const [title, ids] of [['Habilidades básicas', c.start], ['Habilidades avanzadas', c.learnable]] as const) {
    const cards = grid(section(title, 'spell-card-section'));
    for (const id of ids) insertCard(cards, spellMasterData(SPELLS[id]!, { cls: c.cls, role: label(id, c), upgrades: 0 }));
  }
}
function showComparisons() {
  note.textContent = 'Vista de revisión: el motor resuelve los valores de la misma habilidad; no se modifica una expedición.';
  const base = SPELLS.a2_lanza!;
  const up = 'pot';
  if (!canUpgrade(base, [], up)) throw Error('Mejora no compatible con la muestra');
  const upgraded = tuned(base, { ups: [up] });
  /** Engarza en orden con la validación del juego: la muestra nunca enseña una combinación imposible. */
  const engrave = (def: typeof upgraded, ids: readonly string[], cls: string): SkillRunes => ids.reduce<SkillRunes>((acc, id) => {
    const problem = placeProblem(RUNES2[id], def, cls, acc);
    if (problem) throw Error(`Engarce no compatible con la muestra: ${id} · ${problem}`);
    return [...acc, id];
  }, []);
  const sockets = engrave(upgraded, ['r2_sacrificio', 'r2_a_resonancia'], 'arquitecto');
  const resolved = resolveSkillTrace(upgraded, sockets, 'arquitecto');
  const changes = resolved.traces.map(t => `${t.name}: ${t.changes.join(' · ') || RUNES2[t.rune]!.text}`);
  const compare = grid(section('Lanza conductora · base, mejora y dos runas', 'spell-card-section'));
  insertCard(compare, spellMasterData(base, { cls: 'arquitecto', role: 'Básico', upgrades: 0 }));
  insertCard(compare, spellMasterData(upgraded, { cls: 'arquitecto', role: 'Mejora', upgrades: 1, notes: [`${UPGRADES[up]!.name}: ${UPGRADES[up]!.text}`], descriptionLabel: 'Descripción base' }));
  insertCard(compare, spellMasterData(resolved.spell, { cls: 'arquitecto', role: 'Mejora', upgrades: 1, sockets, notes: [...changes], descriptionLabel: 'Descripción base' }), 'selected');
  // Sistema Rúnico 2.0 sin límite: más de dos runas en una habilidad (geometría estable de la carta)
  const many = grid(section('Lanza conductora · cuatro runas engarzadas', 'spell-card-section'));
  const manySockets = engrave(upgraded, ['r2_sacrificio', 'r2_a_penetracion', 'r2_a_resonancia', 'r2_a_doblepulso'], 'arquitecto');
  const manyResolved = resolveSkillTrace(upgraded, manySockets, 'arquitecto');
  insertCard(many, spellMasterData(manyResolved.spell, { cls: 'arquitecto', role: 'Mejora', upgrades: 1, sockets: manySockets, notes: manyResolved.traces.map(t => `${t.name}: ${t.changes.join(' · ') || RUNES2[t.rune]!.text}`), descriptionLabel: 'Descripción base' }), 'selected');
  const states = grid(section('Estados de aprendizaje y disponibilidad · ejemplos', 'spell-card-section'));
  insertCard(states, spellMasterData(SPELLS.r2_perforante!, { cls: 'arquero', role: 'Básico', upgrades: 0 }), 'acquired');
  insertCard(states, spellMasterData(SPELLS.r2_horizonte!, { cls: 'arquero', role: 'Avanzado', upgrades: 0, stateReason: 'Habilidad avanzada aún no aprendida (muestra).' }), 'locked');
  insertCard(states, spellMasterData(SPELLS.p2_fusion!, { cls: 'pistolero', role: 'Básico', upgrades: 0, stateReason: 'Faltan las dos balas requeridas (muestra).' }), 'unavailable');
}
function showLong() {
  note.textContent = 'Textos extensos del catálogo, sin recortar contenido funcional.';
  const entries = classes.flatMap(c => [...c.start, ...c.learnable].map(id => ({c,d:SPELLS[id]!})))
    .sort((a,b) => b.d.text.length - a.d.text.length).slice(0,3);
  const cards = grid(section('Las tres descripciones más extensas', 'spell-card-section'));
  for (const {c,d} of entries) insertCard(cards, spellMasterData(d, { cls:c.cls, role:label(d.id,c), upgrades:0 }));
}
type View = 'atlas' | 'compare' | 'long' | ClassRedesign['cls'];
function open(view: View) {
  content.replaceChildren();
  for (const button of nav.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.view === view));
  if (view === 'atlas') showAtlas();
  else if (view === 'compare') showComparisons();
  else if (view === 'long') showLong();
  else showClass(REDESIGNS[view]!);
  window.scrollTo(0, 0);
}
const short: Record<string, string> = { arquitecto: 'Arquitecto', esferas: 'Tejedora', carcelero: 'Carcelero', arquero: 'Arquero', zorro: 'Zorro', barbaro: 'Bárbaro', acechador: 'Acechador', pistolero: 'Pistolero' };
for (const [id, text] of [['atlas', `Atlas (${skillCount})`], ...classes.map(c => [c.cls, short[c.cls]!]), ['compare', 'Mejoras'], ['long', 'Textos largos']] as [View, string][]) {
  const button = document.createElement('button'); button.type = 'button'; button.className = 'gallery-tab'; button.dataset.view = id;
  button.textContent = text; button.addEventListener('click', () => open(id)); nav.append(button);
  if (id !== 'atlas' && id !== 'compare' && id !== 'long') button.setAttribute('aria-label', CLASSES[id].name);
}
open('atlas');
