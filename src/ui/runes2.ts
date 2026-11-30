// Sistema Rúnico 2.0 en la interfaz: Grimorio centrado en habilidades (dos ranuras por habilidad) y elección de las
// recompensas de runa: elegir runa → elegir habilidad compatible → comparar si la ranura está ocupada → confirmar o
// cancelar. Cancelar no consume nada (es solo la selección de la interfaz); rechazar la recompensa da un poco de oro.
// Toda la validación real la hace el anfitrión (metaAction → runeAction2); aquí solo se proponen opciones válidas.
import { spellOf } from '../core/combat/engine';
import { FAMILY_COLOR, FAMILY_ICON, FAMILY_NAME } from '../core/runeCatalog';
import {
  CATEGORY_NAME, RARITY2_CSS, RARITY2_NAME, RUNES2, SLOT_NAME2, placeProblem, resolveSkillTrace, runeProblem, type Rune2Def, type RuneSlotKind,
} from '../core/runes2';
import { heroSpec, runeSkills, type HeroSave, type RunState } from '../game/run';
import { SOURCE_NAME } from '../game/runeLoot';
import { rejectGold } from '../game/runes2Loot';
import { esc, mine, tip, ui } from './ctx';
import { spellIcon, spellTip } from './icons';
import { spellSummary } from './spellicons';

const GLYPHS = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
const glyph = (id: string): string => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return [...GLYPHS][h % [...GLYPHS].length]!; };

/** Ficha breve de una runa del 2.0 (tooltip). */
export function rune2Tip(r: Rune2Def, extra = ''): string {
  return `<b style="color:${FAMILY_COLOR[r.family]}">${esc(r.name)}</b><div class="sm dim">${FAMILY_ICON[r.family]} ${FAMILY_NAME[r.family]} · <span class="rr${RARITY2_CSS[r.rarity]}t">${RARITY2_NAME[r.rarity]}</span> · ${SLOT_NAME2[r.slot]} · ${CATEGORY_NAME[r.category]}</div><div class="sm">${esc(r.text)}</div>${extra}`;
}
/** Piedra rúnica del 2.0 (mismo aspecto que las del sistema anterior; el borde marca la rareza y la marca, la ranura). */
export function rune2Stone(id: string | undefined, attrs = '', big = false, sel = false, slot?: RuneSlotKind): string {
  const r = id ? RUNES2[id] : undefined;
  if (!r) return `<button class="runestone empty ${big ? 'big' : ''}" ${attrs || 'disabled'} ${slot ? tip(`<b>Ranura de ${SLOT_NAME2[slot]}</b><div class="sm">${slot === 'mod' ? 'Propiedades: alcance, área, coste, estados…' : 'Comportamiento: golpes secundarios, trayectoria, estallidos…'}</div>`) : ''}><i>${slot === 'tf' ? '✦' : '+'}</i></button>`;
  return `<button class="runestone rr${RARITY2_CSS[r.rarity]} ${big ? 'big' : ''} ${sel ? 'sel' : ''}" style="--fam:${FAMILY_COLOR[r.family]}" ${attrs} ${tip(rune2Tip(r))}><i>${glyph(r.id)}</i><small>${r.slot === 'tf' ? '✦' : '◆'}</small></button>`;
}

/** Fila de una habilidad en el Grimorio: icono, nombre, PA, alcance, efecto y sus dos ranuras. */
function skillRow(h: HeroSave, unit: ReturnType<typeof heroSpec>, id: string, opts: { pick?: Rune2Def; target?: string } = {}): string {
  const base = runeSkills(h).find((x) => x.id === id);
  if (!base) return '';
  const sr = unit.runeSlots?.[id], d = spellOf(unit, id) ?? base.def;
  const { traces } = resolveSkillTrace(base.def, sr, h.cls, unit.evolutions ?? []);
  const changed = traces.filter((t) => t.applied);
  const range = d.range[1] === 0 ? 'sobre ti' : `${d.range[0]}-${d.range[1]}`;
  const detail = `${spellTip(d)}${changed.length ? `<div class="sm dim">Original: ${esc(spellSummary(base.def))}</div><ul class="sm">${changed.map((t) => `<li><b>${esc(t.name)}</b>: ${esc(t.changes.join(' · '))}</li>`).join('')}</ul>` : ''}`;
  const pick = opts.pick;
  // durante una recompensa: solo las compatibles se resaltan y se pueden elegir
  const problem = pick ? runeProblem(pick, base.def, h.cls) : null;
  const dup = pick && !problem && sr?.[pick.slot] === pick.id;
  const can = !!pick && !problem && !dup;
  const slotBox = (k: RuneSlotKind): string => {
    const mark = can && pick!.slot === k ? 'sel' : '';
    return `<span class="r2slot ${mark}">${rune2Stone(sr?.[k], sr?.[k] ? 'tabindex="-1"' : '', false, false, k)}</span>`;
  };
  const action = !pick ? '' : can
    ? `<button class="mini pri" data-act="r2target" data-id="${esc(id)}">${sr?.[pick.slot] ? `⟲ Sustituir ${esc(RUNES2[sr[pick.slot]!]?.name ?? '')}` : `Aplicar aquí`}</button>`
    : `<span class="sm dim">${esc(dup ? 'Ya la lleva' : problem!)}</span>`;
  return `<div class="srow rspell r2row ${pick ? (can ? 'r2ok' : 'off') : changed.length ? 'mod' : ''} ${opts.target === id ? 'sel' : ''}">
    <span ${tip(detail)}>${spellIcon(d)}</span>
    <div class="grow"><b>${esc(d.name)}</b> <span class="dim sm">${d.ap} PA · ${range}</span><div class="sm">${esc(spellSummary(d))}</div></div>
    ${slotBox('mod')}${slotBox('tf')}${action}</div>`;
}

/** Grimorio: las habilidades del héroe con sus runas. Con `pick`, resalta dónde puede ir esa runa. */
export function grimoire(h: HeroSave, opts: { pick?: Rune2Def; target?: string } = {}): string {
  const unit = heroSpec(h);
  const rows = runeSkills(h).filter((sk) => !opts.pick || !placeProblem(opts.pick, sk.def, h.cls, h.skillRunes?.[sk.id], true)).map((sk) => skillRow(h, unit, sk.id, opts)).join('');
  return `<div class="lbl">📖 Grimorio <span class="dim sm">· ◆ Modificación · ✦ Transformación</span></div>
  <div class="spells r2grim">${rows || '<div class="dim sm">No tienes habilidades que admitan runas.</div>'}</div>
  ${opts.pick ? '' : '<div class="dim sm">Cada habilidad tiene dos ranuras: una de Modificación (propiedades) y una de Transformación (comportamiento). Las runas se consiguen en recompensas, tesoros, eventos y la tienda.</div>'}`;
}

/** Comparación al sustituir: runa actual frente a la nueva, con confirmar o cancelar. */
function compare(h: HeroSave, pick: Rune2Def, spellId: string): string {
  const cur = h.skillRunes?.[spellId]?.[pick.slot], old = cur ? RUNES2[cur] : undefined;
  const unit = heroSpec(h);
  const base = runeSkills(h).find((sk) => sk.id === spellId)?.def;
  if (!base || placeProblem(pick, base, h.cls, h.skillRunes?.[spellId], true)) return '';
  const before = spellOf(unit, spellId) ?? base;
  const after = resolveSkillTrace(base, { ...unit.runeSlots?.[spellId], [pick.slot]: pick.id }, h.cls, unit.evolutions ?? []);
  const card = (label: string, d: typeof before, extra = '') => `<div class="r2preview"><div class="r2eyebrow">${label}</div><div class="r2art">${spellIcon(d)}</div><h3>${esc(d.name)}</h3><div class="r2stats">${d.ap} PA · Alcance ${d.range[0]}–${d.range[1]}</div><p>${esc(spellSummary(d))}</p>${extra}</div>`;
  return `<div class="r2compare"><div class="r2previews">${card('Actual', before, old ? '<p>'+esc(old.name)+': '+esc(old.text)+'</p>' : '')}${card('Con '+esc(pick.name), after.spell, '<p class="good">'+esc(pick.text)+'</p>')}</div>
    ${old ? `<div class="sm bad">${esc(old.name)} se perderá al confirmar.</div>` : ''}
    <div class="row"><button class="pri" data-act="r2confirm">Engarzar runa</button><button data-act="r2pick" data-id="${ui.r2pick}">Volver</button></div></div>`;
}

/** Recompensa de runa pendiente (2.0). */
export function runeOfferRow2(run: RunState, modal = false): string {
  const h = mine(run);
  const o = h?.runeOffers?.[0];
  if (!h || !o || o.sys !== 2) return '';
  // si la oferta cambió (se resolvió o llegó otra), la selección de la interfaz vuelve a empezar
  const key = `${o.src}:${o.runes.join(',')}:${h.runeOffers!.length}`;
  if (ui.r2key !== key) { ui.r2key = key; ui.r2pick = -1; ui.r2target = ''; }
  const pick = ui.r2pick >= 0 ? RUNES2[o.runes[ui.r2pick] ?? ''] : undefined;
  const skills = runeSkills(h);
  const cards = o.runes.map((id, i) => {
    const r = RUNES2[id];
    if (!r) return '';
    const compatible = skills.filter((sk) => !placeProblem(r, sk.def, h.cls, h.skillRunes?.[sk.id], true));
    const n = compatible.length;
    return `<div class="lootcard runecard rr${RARITY2_CSS[r.rarity]} ${ui.r2pick === i ? 'sel' : ''}" style="--fam:${FAMILY_COLOR[r.family]}">
      <div class="r2eyebrow">${RARITY2_NAME[r.rarity]} · ${SLOT_NAME2[r.slot]}</div><div class="r2art">${rune2Stone(r.id, 'tabindex="-1" disabled', true)}</div><h3 class="rname">${esc(r.name)}</h3>
      <div class="sm">${esc(r.text)}</div><div class="sm dim">${compatible.map(sk => esc(sk.def.name)).join(' · ') || 'Sin habilidades compatibles'}</div>
      <button class="${ui.r2pick === i ? '' : 'pri'}" data-act="r2pick" data-id="${i}" ${n ? '' : 'disabled'}>${ui.r2pick === i ? 'Elegida' : 'Elegir'}</button></div>`;
  }).join('');
  const more = h.runeOffers!.length - 1;
  const compatible = pick ? skills.filter(sk => !placeProblem(pick, sk.def, h.cls, h.skillRunes?.[sk.id], true)) : [];
  if (pick && compatible.length === 1) ui.r2target = compatible[0]!.id;
  if (ui.r2target && !compatible.some(sk => sk.id === ui.r2target)) ui.r2target = '';
  const body = `<div class="panel loot boon runeoffer r2offer ${modal ? 'wide' : ''}"><div class="row"><h3>${pick ? 'Transforma tu habilidad' : 'El despertar de las runas'}</h3><span class="grow"></span>${more ? `<span class="pill sm">+${more} pendiente</span>` : ''}<button class="mini" data-act="r2skip">Rechazar (+${rejectGold(run.zone)} oro)</button></div>
    <div class="r2eyebrow">${esc(SOURCE_NAME[o.src])}</div>
    ${!pick ? `<div class="cards c${Math.min(3, o.runes.length)} r2choices">${cards}</div>` : ui.r2target ? compare(h, pick, ui.r2target) : `<p>Elige una habilidad para ${esc(pick.name)}.</p>${grimoire(h, { pick })}<button data-act="r2pick" data-id="${ui.r2pick}">Volver</button>`}</div>`;
  return modal ? `<div class="modal runemodal">${body}</div>` : body;
}

/** Al pulsar una habilidad compatible: si la ranura está libre, se aplica; si está ocupada, se compara primero. */
export function rune2Target(run: RunState, spellId: string): { act: 'apply' | 'compare' } | null {
  const h = mine(run), o = h?.runeOffers?.[0];
  const pick = o && ui.r2pick >= 0 ? RUNES2[o.runes[ui.r2pick] ?? ''] : undefined;
  if (!h || !pick) return null;
  const base = runeSkills(h).find(sk => sk.id === spellId)?.def;
  if (placeProblem(pick, base, h.cls, h.skillRunes?.[spellId], true)) return null;
  return { act: 'compare' };
}
