/** Galería aislada ART.UI.08.1. No importa ni inicia la aplicación, la sesión o el almacenamiento. */
import { masterCard, type MasterCardData, type CardState } from '../ui/masterCard';
import './masterCards.css';
import { SPELLS } from '../core/classes/spells';
import { CLASSES } from '../core/classes/classes';
import { REDESIGNS } from '../core/classes/redesign';
import type { ClassId } from '../core/state';
import { spellMasterData } from '../ui/spellMasterCard';
import { RUNE2_LIST, RUNES2, RARITY2_NAME, CATEGORY_NAME, SLOT_NAME2, TAG_NAME, runeProblem, type Rune2Def } from '../core/runes2';
import { FAMILY_NAME } from '../core/runeCatalog';
import { EVOLUTIONS, EVOLUTIONS_PER_RUN } from '../core/evolutions';
import { RELICS } from '../content/relics';
import { CONSUMABLES, MAX_CONSUMABLE } from '../content/boons';
import { ZONA3_EVENTS } from '../content/zona3/content';
import { EMOJI_ICON } from '../ui/gameicons';

const asset = (path: string) => import.meta.env.BASE_URL + path;
const className = (id: string) => CLASSES[id as ClassId]?.name ?? id;
const currentSkills = Object.values(REDESIGNS).flatMap(c => [...c.start, ...c.learnable].map(id => ({ id, cls: c.cls })));

function spell(id: string): MasterCardData {
  const d = SPELLS[id]!;
  const cls = currentSkills.find(s => s.id === id)?.cls;
  return spellMasterData(d, { cls, upgrades: 0 });
}
function rune(r: Rune2Def): MasterCardData {
  const compatible = currentSkills.filter(({ id, cls }) => !runeProblem(r, SPELLS[id], cls));
  const conditions = [
    ...(r.classes?.length ? ['Clase: ' + r.classes.map(className).join(', ')] : []),
    ...(r.spells?.length ? ['Habilidad: ' + r.spells.map(id => SPELLS[id]?.name ?? id).join(', ')] : []),
    ...(r.requires?.length ? ['Requiere habilidad ' + r.requires.map(t => TAG_NAME[t]).join(' y ')] : []),
    ...(r.requiresAny?.length ? ['Requiere habilidad ' + r.requiresAny.map(t => TAG_NAME[t]).join(' o ')] : []),
    ...(r.excludes?.length ? ['No admite habilidad ' + r.excludes.map(t => TAG_NAME[t]).join(' o ')] : []),
  ];
  if (!r.spells?.length) {
    conditions.push(`Compatibilidad 2.0: ${compatible.length} habilidades de catálogo.`);
  }
  return {
    id: r.id, name: r.name, category: `${RARITY2_NAME[r.rarity]} · ${FAMILY_NAME[r.family]}`, variant: `rune-${r.rarity}`,
    art: asset(`icons/runes2/${r.id}.png`), artNative: 128,
    description: r.text, conditions, detail: `${CATEGORY_NAME[r.category]} · ${SLOT_NAME2[r.slot]}`,
  };
}
function evolution(id: string, art = `ui/evoluciones/${id}.png`): MasterCardData {
  const e = EVOLUTIONS[id]!;
  return {
    id, name: e.name, variant: 'evolution', category: 'Evolución · ' + className(e.cls),
    art: asset(art), artNative: 96, description: e.text,
    detail: `No ocupa engarces · máximo ${EVOLUTIONS_PER_RUN} por expedición`,
  };
}
function relic(id: string): MasterCardData {
  const r = RELICS[id]!;
  const art = EMOJI_ICON[r.icon.replace(/\uFE0F/g, '')]!;
  return { id, name: r.name, variant: 'relic', category: r.rare ? 'Reliquia personal · Rara' : 'Reliquia personal', art: asset(`icons/${art}.png`), artNative: 64, description: r.text };
}
function consumable(id: string): MasterCardData {
  const c = CONSUMABLES[id]!;
  return { id, name: c.name, variant: 'consumable', category: 'Consumible', art: asset(`icons/${id}.png`), artNative: 64,
    description: SPELLS[id]!.text, cost: `${c.price} oro`, costIcon: asset('icons/oro.png'), detail: `Máximo por tipo: ${MAX_CONSUMABLE}` };
}
const event = ZONA3_EVENTS.find(e => e.id === 'forja')!;
const narrative: MasterCardData = {
  id: event.id, variant: 'narrative', name: event.title, category: 'Encuentro · Las Ruinas de Ceniza',
  art: asset('bg/forja_abismo.jpg'),
  description: [event.text, ...(event.npc ? event.npc.lines.map(line => `${event.npc!.name}: «${line}»`) : [])].join('\n\n'),
  options: event.options,
};
const overview = [
  spell('a2_lanza'), rune(RUNES2.r2_verdugo!), rune(RUNES2.r2_sacrificio!), rune(RUNES2.r2_a_espacial!),
  consumable('c_fuego'), evolution('r2_geometria'), relic('reloj'), consumable('c_vida'), narrative,
];
const states: ReadonlyArray<readonly [MasterCardData, CardState]> = [
  [rune(RUNES2.r2_sacrificio!), 'normal'], [rune(RUNES2.r2_sacrificio!), 'selected'],
  [{ ...rune(RUNES2.r2_sacrificio!), stateReason: runeProblem(RUNES2.r2_sacrificio, SPELLS.a2_inscripcion, 'arquitecto') ?? undefined }, 'locked'],
  [rune(RUNES2.r2_sacrificio!), 'sold'],
  [evolution('r2_geometria'), 'acquired'], [{ ...consumable('c_vida'), stateReason: 'Mochila al máximo' }, 'unavailable'],
];

const root = document.querySelector<HTMLElement>('#card-gallery')!;
root.innerHTML = `<header class="gallery-heading"><div><p>RUNAS DEL ABISMO · ARCHIVO ARTÍSTICO</p><h1>Cartas maestras</h1></div><div class="gallery-phase">ART.UI.08.1 · A–E<br>Propuesta aislada</div></header>
<nav aria-label="Muestras" class="gallery-nav"></nav><p class="gallery-note" role="status"></p><section class="gallery-grid" aria-label="Cartas"></section>`;
const nav = root.querySelector<HTMLElement>('nav')!;
const note = root.querySelector<HTMLElement>('.gallery-note')!;
const grid = root.querySelector<HTMLElement>('.gallery-grid')!;
const tabs = [
  { id: 'familias', label: 'Familias', note: 'Ocho variantes · datos del catálogo · selección local sin efectos de juego', cards: overview.map(d => [d, 'normal'] as const) },
  { id: 'estados', label: 'Estados', note: 'Comparación de la misma runa · pasa el puntero o pulsa Tab para comprobar hover y foco.', cards: states },
  { id: 'runas', label: `Runas (${RUNE2_LIST.length})`, note: 'Catálogo completo · imágenes originales por ID, sin alterar datos ni rarezas.', cards: RUNE2_LIST.map(r => [rune(r), 'normal'] as const) },
  { id: 'evoluciones', label: 'Evoluciones', note: 'CARD.001 · extremos de texto del catálogo: muestras estructurales, no rediseño 08.4.', cards: [
    evolution('a2_nucleo','icons/arquitecto2/sobrecarga.png'), evolution('a2_viviente','icons/arquitecto2/bastion.png'),
    evolution('a2_imposible','icons/arquitecto2/prisma.png'), evolution('z2_contagio','icons/zorro2/maldicion.png'),
  ].map(d=>[d,'normal'] as const) },
  { id: 'reliquias', label: 'Reliquias', note: 'CARD.001 · textos cortos y largos del catálogo.', cards: ['reloj','dado','muralla'].map(id=>[relic(id),'normal'] as const) },
  { id: 'consumibles', label: 'Consumibles', note: 'CARD.001 · las cuatro provisiones reales.', cards: Object.keys(CONSUMABLES).map(id=>[consumable(id),'normal'] as const) },
  { id: 'textos', label: 'Textos largos', note: 'Contenido sin recortes · hechizos, runas, evolución y decisión narrativa.', cards: [
    ...[...currentSkills].sort((a,b) => SPELLS[b.id]!.text.length - SPELLS[a.id]!.text.length).slice(0, 3).map(s => [spell(s.id), 'normal'] as const),
    ...[...RUNE2_LIST].sort((a,b) => b.text.length - a.text.length).slice(0, 3).map(r => [rune(r), 'normal'] as const),
    [evolution('r2_horizonte_evo'), 'normal'] as const, [narrative, 'normal'] as const,
  ] },
];
function show(tab: typeof tabs[number]) {
  grid.replaceChildren();
  note.textContent = tab.note;
  for (const btn of nav.querySelectorAll('button')) btn.setAttribute('aria-pressed', String(btn.dataset.tab === tab.id));
  for (const [data, initial] of tab.cards) {
    let active = initial === 'selected';
    let selectedOption: number | undefined;
    const card = masterCard(data, initial, (_, option) => {
      active = option === undefined ? !active : !active || option !== selectedOption;
      selectedOption = active ? option : undefined;
      card.setState(active ? 'selected' : 'normal', selectedOption);
      note.textContent = option === undefined ? `${data.name}: ${active ? 'seleccionada' : 'deseleccionada'} (muestra).` : `${data.options![option]!.label} · muestra sin efectos.`;
    });
    grid.append(card.element);
  }
}
for (const tab of tabs) {
  const button = document.createElement('button'); button.type = 'button'; button.className = 'gallery-tab'; button.dataset.tab = tab.id;
  button.textContent = tab.label; button.addEventListener('click', () => show(tab)); nav.append(button);
}
show(tabs[0]!);
