import './runes2.css';
// Grimorio y recompensas del Sistema Rúnico 2.0. El anfitrión valida el engarce.
import { spellOf } from '../core/combat/engine';
import { FAMILY_COLOR, FAMILY_ICON, FAMILY_NAME } from '../core/runeCatalog';
import {
  CATEGORY_NAME, RARITY2_CSS, RARITY2_NAME, RUNES2, SLOT_NAME2, placeProblem, resolveSkillTrace, runeProblem, type Rune2Def, type RuneSlotKind,
} from '../core/runes2';
import { heroSpec, initialRunePending, runeSkills, type HeroSave, type RunState } from '../game/run';
import { SOURCE_NAME } from '../game/runeLoot';
import { offerKey2, rejectGold } from '../game/runes2Loot';
import { esc, mine, tip, ui } from './ctx';
import { spellIcon, spellTip } from './icons';
import { spellEffects, spellRows, spellSummary } from './spellicons';
import { runeMasterCard } from './runeMasterCard';
import './runeRewardArt.css';

const runeArt = (r: Rune2Def): string => `<img class="rune-art" src="${import.meta.env.BASE_URL}icons/runes2/${r.id}.png" alt="">`;

export function combatRuneSlots(slots: Partial<Record<RuneSlotKind, string>>): string {
  return (['mod', 'tf'] as const).map((k) => {
    const r = slots[k] ? RUNES2[slots[k]!] : undefined;
    return `<i class="combat-rune-slot ${r ? `rr${RARITY2_CSS[r.rarity]}` : 'empty'}" aria-hidden="true">${r ? runeArt(r) : ''}</i>`;
  }).join('');
}

export function combatRuneDetails(slots: Partial<Record<RuneSlotKind, string>>): string {
  return (['mod', 'tf'] as const).map((k) => {
    const r = slots[k] ? RUNES2[slots[k]!] : undefined;
    return r ? `<div class="sm">${rune2Tip(r)}</div>` : `<div class="sm dim">${SLOT_NAME2[k]} · Vacía</div>`;
  }).join('');
}

/** Ficha breve de una runa del 2.0 (tooltip). */
export function rune2Tip(r: Rune2Def, extra = ''): string {
  return `<div class="rune2-tip"><span class="rune2-tip-art">${runeArt(r)}</span><div><b style="color:${FAMILY_COLOR[r.family]}">${esc(r.name)}</b><div class="sm dim">${FAMILY_ICON[r.family]} ${FAMILY_NAME[r.family]} · <span class="rr${RARITY2_CSS[r.rarity]}t">${RARITY2_NAME[r.rarity]}</span> · ${SLOT_NAME2[r.slot]} · ${CATEGORY_NAME[r.category]}</div><div class="sm">${esc(r.text)}</div></div></div>${extra}`;
}
/** Runa del 2.0 con su ilustración y un marco según la rareza. */
export function rune2Stone(id: string | undefined, attrs = '', big = false, sel = false, slot?: RuneSlotKind): string {
  const r = id ? RUNES2[id] : undefined;
  if (!r) return `<button class="runestone empty ${big ? 'big' : ''}" ${attrs || 'disabled'} ${slot ? tip(`<b>Ranura de ${SLOT_NAME2[slot]}</b><div class="sm">${slot === 'mod' ? 'Propiedades: alcance, área, coste, estados…' : 'Comportamiento: golpes secundarios, trayectoria, estallidos…'}</div>`) : ''}><i>${slot === 'tf' ? '✦' : '+'}</i></button>`;
  return `<button class="runestone rune2-token rr${RARITY2_CSS[r.rarity]} ${big ? 'big' : ''} ${sel ? 'sel' : ''}" aria-label="${esc(r.name)} · ${SLOT_NAME2[r.slot]}" ${attrs} ${tip(rune2Tip(r))}>${runeArt(r)}</button>`;
}

/** Fila de una habilidad en el Grimorio: icono, nombre, PA, alcance, efecto y sus dos ranuras. */
function skillRow(h: HeroSave, unit: ReturnType<typeof heroSpec>, id: string, opts: { pick?: Rune2Def; target?: string } = {}): string {
  const base = runeSkills(h).find((x) => x.id === id);
  if (!base) return '';
  const sr = unit.runeSlots?.[id], d = spellOf(unit, id) ?? base.def;
  const { traces } = resolveSkillTrace(base.def, sr, h.cls, unit.evolutions ?? []);
  const changed = traces.filter((t) => t.applied);
  const range = d.range[1] === 0 ? 'sobre ti' : `${d.range[0]}-${d.range[1]}`;
  const detail = `${spellTip(d, sr ? combatRuneDetails(sr) : '')}${changed.length ? `<div class="sm dim">Original: ${esc(spellSummary(base.def))}</div><ul class="sm">${changed.map((t) => `<li><b>${esc(t.name)}</b>: ${esc(t.changes.join(' · '))}</li>`).join('')}</ul>` : ''}`;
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

/** Comparación de las dos resoluciones del motor con el mismo equipo y evoluciones. */
function compare(h: HeroSave, pick: Rune2Def, spellId: string): string {
  const unit = heroSpec(h);
  const base = runeSkills(h).find((sk) => sk.id === spellId)?.def;
  const slots = unit.runeSlots?.[spellId];
  if (!base || placeProblem(pick, base, h.cls, slots, true)) return '';
  const oldId = slots?.[pick.slot], old = oldId ? RUNES2[oldId] : undefined;
  const newSlots = { ...slots, [pick.slot]: pick.id };
  const before = resolveSkillTrace(base, slots, h.cls, unit.evolutions ?? []);
  const after = resolveSkillTrace(base, newSlots, h.cls, unit.evolutions ?? []);
  const rowsFor = (d: typeof before.spell) => spellRows(d).filter(([label]) => d.special !== 'p2shot' || label !== 'Daño');
  const beforeRows = new Map(rowsFor(before.spell));
  const card = (label: string, resolved: typeof before, equipped: typeof newSlots, isResult = false): string => {
    const d = resolved.spell;
    return `<section class="r2preview ${isResult ? 'r2result' : ''}"><div class="r2eyebrow">${label}</div>
      <div class="r2skill-head"><div class="r2skill-title">${spellIcon(d, false)}<h3>${esc(d.name)}</h3></div>
      <div class="r2slots">${(['mod','tf'] as const).map(k => `<span>${rune2Stone(equipped?.[k], 'tabindex="-1" disabled', false, false, k)}${SLOT_NAME2[k]}</span>`).join('')}</div></div>
      <dl class="r2stat-list">${rowsFor(d).map(([k,v]) => `<dt>${esc(k)}</dt><dd class="${isResult && beforeRows.get(k) !== v ? 'r2changed' : ''}">${esc(v)}</dd>`).join('')}</dl>
      ${resolved.traces.filter(t => t.applied).map(t => `<p class="${isResult ? 'good' : 'dim'}"><strong>${esc(t.name)}</strong> · ${esc(t.changes.join(' · '))}</p>`).join('')}
      <details class="r2rules"><summary>Condiciones y efectos</summary>${d.text ? `<p>${esc(d.text)}</p>` : ''}${spellEffects(d).map(effect => `<div>${esc(effect)}</div>`).join('')}</details></section>`;
  };
  return `<div class="r2previews">${card('Habilidad actual', before, slots ?? {})}${card('Habilidad resultante', after, newSlots, true)}</div>
    ${old ? `<p class="r2loss bad"><strong>Al sustituir se pierde ${esc(old.name)}</strong> · ${esc(old.text)}</p>` : ''}`;
}

let visibleOffer = '';
let revealedOffer = '';

/** Dos pasos visuales, una sola oferta: elegir y comparar antes de enviar el engarce. */
export function runeOfferRow2(run: RunState, modal = false): string {
  const h = mine(run), o = h?.runeOffers?.[0];
  if (!h || !o || o.sys !== 2) return '';
  const key = offerKey2(o, h.runeOffers!.length);
  const skills = runeSkills(h);
  const compatible = (r: Rune2Def) => skills.filter(sk => !placeProblem(r, sk.def, h.cls, h.skillRunes?.[sk.id], true));
  const identity = [run.code, h.owner, key].join('|');
  if (visibleOffer !== identity) {
    visibleOffer = identity;
    ui.r2key = key;
    ui.r2pick = -1;
    ui.r2target = '';
  }
  const pick = RUNES2[o.runes[ui.r2pick] ?? ''];
  const targets = pick ? compatible(pick) : [];
  if (pick && !targets.length) { ui.r2pick = -1; ui.r2target = ''; }
  if (!targets.some(sk => sk.id === ui.r2target)) ui.r2target = targets[0]?.id ?? '';
  const reject = initialRunePending(run).includes(h) ? '' : `<button class="raw r2reject" data-act="r2skip" data-id="${esc(key)}">Rechazar recompensa · +${rejectGold(run.zone)} oro</button>`;
  const engraving = pick && targets.length > 0;
  const cards = o.runes.map((id,i) => RUNES2[id] ? `<div data-rune-card-option="${i}"></div>` : '').join('');
  const body = `<section class="panel loot runeoffer r2offer r2workbench r2artoffer ${engraving ? 'r2artengrave' : 'r2artchoose'} ${modal ? 'wide' : ''}">
    <header><h2>${engraving ? 'Engarce de la runa' : 'Recompensa rúnica'}</h2><p>${engraving ? 'Elige la habilidad destinataria y revisa el resultado antes de confirmar.' : `Selecciona una runa para potenciar a ${esc(h.name)}. · ${o.src === 'start' ? 'Primera runa de la expedición' : esc(SOURCE_NAME[o.src])}`}</p></header>
    ${engraving ? `<div class="r2selection"><strong>${esc(pick.name)} · ${SLOT_NAME2[pick.slot]}</strong>
      <div class="r2targets" aria-label="Habilidad destinataria">${targets.map(sk => `<button data-act="r2target" data-id="${esc(sk.id)}" aria-pressed="${ui.r2target === sk.id}">${esc(sk.def.name)}</button>`).join('')}</div>
      <span>${CATEGORY_NAME[pick.category]}</span></div>
    <div class="r2stage">${ui.r2target ? compare(h,pick,ui.r2target) : ''}</div>
    <footer class="r2artactions"><button class="raw" data-act="r2back">Volver a las cartas</button><button class="raw pri" data-act="r2confirm" data-id="${esc(key)}" ${ui.r2target ? '' : 'disabled'}>Engarzar runa</button>${reject}</footer>`
    : `<div class="r2choices" data-rune-count="${o.runes.length}">${cards}</div><footer class="r2artactions"><span>Selecciona una runa para continuar con el engarce.</span>${reject}</footer>`}
  </section>`;
  return modal || o.src === 'start' ? `<div class="modal runemodal">${body}</div>` : body;
}

/** Conserva los eventos delegados originales; cada carta solo representa el índice de oferta. */
export function mountRuneRewards(run: RunState): void {
  const h = mine(run), o = h?.runeOffers?.[0];
  if (!h || !o || o.sys !== 2) { visibleOffer = ''; revealedOffer = ''; return; }
  const placeholders = ui.root.querySelectorAll<HTMLElement>('[data-rune-card-option]');
  if (!placeholders.length) return;
  const reveal = revealedOffer !== visibleOffer;
  const skills = runeSkills(h).map(sk => ({ ...sk, cls:h.cls, slots:h.skillRunes?.[sk.id] }));
  for (const placeholder of placeholders) {
    const index = Number(placeholder.dataset.runeCardOption), r = RUNES2[o.runes[index] ?? ''];
    if (!r) continue;
    const view = runeMasterCard(r,{skills,reveal},()=>{});
    const button = view.element.querySelector<HTMLButtonElement>('.mc-action')!;
    if (button.getAttribute('aria-disabled') === 'true') button.disabled = true;
    else { button.dataset.act = 'r2pick'; button.dataset.id = String(index); }
    placeholder.replaceWith(view.element);
  }
  revealedOffer = visibleOffer;
}

export function rune2Target(run: RunState, spellId: string): boolean {
  const h = mine(run), o = h?.runeOffers?.[0];
  if (!h || !o || o.sys !== 2) return false;
  const pick = RUNES2[o.runes[ui.r2pick] ?? ''];
  const base = runeSkills(h).find(sk => sk.id === spellId)?.def;
  return !!pick && !placeProblem(pick, base, h.cls, h.skillRunes?.[spellId], true);
}
