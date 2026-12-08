import './runes2.css';
// Grimorio y recompensas del Sistema Rúnico 2.0. El anfitrión valida el engarce.
import { spellOf } from '../core/combat/engine';
import { FAMILY_COLOR, FAMILY_ICON, FAMILY_NAME } from '../core/runeCatalog';
import {
  CATEGORY_NAME, RARITY2_CSS, RARITY2_NAME, RUNES2, SLOT_NAME2, placeProblem, resolveSkillTrace, skillRuneIds, type Rune2Def,
} from '../core/runes2';
import { heroSpec, initialRunePending, runeSkills, type HeroSave, type RunState } from '../game/run';
import { SOURCE_NAME } from '../game/runeLoot';
import { offerKey2, rejectGold } from '../game/runes2Loot';
import { esc, mine, tip, ui } from './ctx';
import { spellIcon, spellTip } from './icons';
import { spellSummary } from './spellicons';
import { runeCompatibility, runeMasterCard, runeOrnamentalCard, type RuneTarget } from './runeMasterCard';
import { sfx } from '../audio/sfx';
import type { Session } from '../game/session';
import './runeRewardArt.css';

const runeArt = (r: Rune2Def): string => `<img class="rune-art" src="${import.meta.env.BASE_URL}icons/runes2/${r.id}.png" alt="">`;
const runeDefs = (ids: unknown): Rune2Def[] => skillRuneIds(ids).flatMap((id) => (RUNES2[id] ? [RUNES2[id]!] : []));
/** Runas que caben en la esquina de un botón de habilidad del HUD; con más, la segunda pieza resume el resto. */
const COMBAT_RUNES_VISIBLE = 2;

/**
 * Engarces de una habilidad en el HUD de combate y en la inspección: una pieza por runa (hasta dos); con más, la
 * primera runa y un contador «+N». Sin runas, un engarce vacío. La lista completa está en el tooltip.
 */
export function combatRuneSlots(ids: readonly string[] | undefined): string {
  const runes = runeDefs(ids);
  if (!runes.length) return '<i class="combat-rune-slot empty" aria-hidden="true"></i>';
  const shown = runes.length > COMBAT_RUNES_VISIBLE ? runes.slice(0, COMBAT_RUNES_VISIBLE - 1) : runes;
  const more = runes.length - shown.length;
  return shown.map((r) => `<i class="combat-rune-slot rr${RARITY2_CSS[r.rarity]}" aria-hidden="true">${runeArt(r)}</i>`).join('')
    + (more ? `<i class="combat-rune-slot more" aria-hidden="true">+${more}</i>` : '');
}

/** Detalle de las runas de una habilidad para su tooltip (todas, en orden de engarce). */
export function combatRuneDetails(ids: readonly string[] | undefined): string {
  const runes = runeDefs(ids);
  return runes.length ? runes.map((r) => `<div class="sm">${rune2Tip(r)}</div>`).join('') : '<div class="sm dim">Sin runas engarzadas</div>';
}

/** Ficha breve de una runa del 2.0 (tooltip). */
export function rune2Tip(r: Rune2Def, extra = ''): string {
  return `<div class="rune2-tip"><span class="rune2-tip-art">${runeArt(r)}</span><div><b style="color:${FAMILY_COLOR[r.family]}">${esc(r.name)}</b><div class="sm dim">${FAMILY_ICON[r.family]} ${FAMILY_NAME[r.family]} · <span class="rr${RARITY2_CSS[r.rarity]}t">${RARITY2_NAME[r.rarity]}</span> · ${SLOT_NAME2[r.slot]} · ${CATEGORY_NAME[r.category]}</div><div class="sm">${esc(r.text)}</div></div></div>${extra}`;
}
/** Runa del 2.0 con su ilustración y un marco según la rareza. */
export function rune2Stone(id: string | undefined, attrs = '', big = false, sel = false, emptyTip = false): string {
  const r = id ? RUNES2[id] : undefined;
  if (!r) return `<button class="runestone empty ${big ? 'big' : ''}" ${attrs || 'disabled'} ${emptyTip ? tip('<b>Sin runas</b><div class="sm">Admite varias runas compatibles: Modificación (propiedades: alcance, área, coste, estados…) y Transformación (comportamiento: golpes secundarios, trayectoria, estallidos…).</div>') : ''}><i>+</i></button>`;
  return `<button class="runestone rune2-token rr${RARITY2_CSS[r.rarity]} ${big ? 'big' : ''} ${sel ? 'sel' : ''}" aria-label="${esc(r.name)} · ${SLOT_NAME2[r.slot]}" ${attrs} ${tip(rune2Tip(r))}>${runeArt(r)}</button>`;
}

/** Fila de una habilidad en el Grimorio: icono, nombre, PA, alcance, efecto y sus runas (cantidad variable). */
function skillRow(h: HeroSave, unit: ReturnType<typeof heroSpec>, id: string, opts: { pick?: Rune2Def; target?: string } = {}): string {
  const base = runeSkills(h).find((x) => x.id === id);
  if (!base) return '';
  const sr = unit.runeSlots?.[id], d = spellOf(unit, id) ?? base.def;
  const { traces } = resolveSkillTrace(base.def, sr, h.cls, unit.evolutions ?? []);
  const changed = traces.filter((t) => t.applied);
  const range = d.range[1] === 0 ? 'sobre ti' : `${d.range[0]}-${d.range[1]}`;
  const detail = `${spellTip(d, combatRuneDetails(sr))}${changed.length ? `<div class="sm dim">Original: ${esc(spellSummary(base.def))}</div><ul class="sm">${changed.map((t) => `<li><b>${esc(t.name)}</b>: ${esc(t.changes.join(' · '))}</li>`).join('')}</ul>` : ''}`;
  const pick = opts.pick;
  // durante una elección: los destinos válidos se resaltan; los demás explican por qué no
  const problem = pick ? placeProblem(pick, base.def, h.cls, h.skillRunes?.[id]) : null;
  const can = !!pick && !problem;
  const stones = runeDefs(sr).map((r) => `<span class="r2slot">${rune2Stone(r.id, 'tabindex="-1"')}</span>`).join('') || `<span class="r2slot">${rune2Stone(undefined, '', false, false, true)}</span>`;
  const action = !pick ? '' : can
    ? `<button class="orn-btn orn-sm mini pri" data-act="r2target" data-id="${esc(id)}">Engarzar aquí</button>`
    : `<span class="sm dim">${esc(problem!)}</span>`;
  return `<div class="srow rspell r2row orn-row ${pick ? (can ? 'r2ok' : 'off') : changed.length ? 'mod' : ''} ${opts.target === id ? 'sel' : ''}">
    <span ${tip(detail)}>${spellIcon(d)}</span>
    <div class="grow"><b>${esc(d.name)}</b> <span class="dim sm">${d.ap} PA · ${range}</span><div class="sm">${esc(spellSummary(d))}</div></div>
    <span class="r2stones">${stones}</span>${action}</div>`;
}

/**
 * ART.GLOBAL.03 — inventario de hechizos del Sistema Rúnico 2.0 en filas C06: nombre, coste, alcance, efecto y
 * las runas engarzadas (cantidad variable, sin límite fijo). Los hechizos que no admiten runas no muestran engarce.
 * Sólo lectura: la gestión del engarce sigue en el Grimorio (pestaña Runas) y en las recompensas.
 */
export function spellbook2(h: HeroSave): string {
  const unit = heroSpec(h);
  const runic = new Set(runeSkills(h).map((sk) => sk.id));
  const rows = unit.spells.filter((sp) => sp.charges === undefined).map((sp) => {
    if (runic.has(sp.id)) return skillRow(h, unit, sp.id);
    const d = spellOf(unit, sp.id);
    if (!d) return '';
    const range = d.range[1] === 0 ? 'sobre ti' : `${d.range[0]}-${d.range[1]}`;
    return `<div class="srow rspell r2row orn-row"><span ${tip(spellTip(d))}>${spellIcon(d)}</span><div class="grow"><b>${esc(d.name)}</b> <span class="dim sm">${d.ap} PA · ${range}</span><div class="sm">${esc(spellSummary(d))}</div></div><span class="r2stones sm dim">Sin engarces</span></div>`;
  }).join('');
  return `<div class="lbl">Hechizos <span class="dim sm">· con sus runas engarzadas</span></div>
  <div class="spells r2grim">${rows || '<div class="dim sm">No tienes hechizos.</div>'}</div>
  <div class="dim sm">Pasa el cursor o el foco por un icono para ver la ficha completa. Las runas se gestionan en la pestaña Runas.</div>`;
}

/** Grimorio: las habilidades del héroe con sus runas. Con `pick`, indica dónde puede ir esa runa y por qué no en el resto. */
export function grimoire(h: HeroSave, opts: { pick?: Rune2Def; target?: string } = {}): string {
  const unit = heroSpec(h);
  const rows = runeSkills(h).map((sk) => skillRow(h, unit, sk.id, opts)).join('');
  return `<div class="lbl">Grimorio <span class="dim sm">· Runas engarzadas</span></div>
  <div class="spells r2grim">${rows || '<div class="dim sm">No tienes habilidades que admitan runas.</div>'}</div>
  ${opts.pick ? '' : '<div class="dim sm">Cada habilidad admite varias runas, sin ranuras fijas: de Modificación (propiedades) y de Transformación (comportamiento), siempre que sus efectos sean compatibles y no se repita la misma runa. Las runas se consiguen en recompensas, tesoros, eventos y la tienda.</div>'}`;
}

export const rewardSkills = (h: HeroSave) => runeSkills(h).map(sk => ({ ...sk, cls:h.cls, slots:h.skillRunes?.[sk.id] }));

/**
 * Revalidación de la opción pendiente y de TODOS los hechizos que admiten runas, cada uno con su motivo si no puede
 * recibirla (repite id, no encaja, choca o anularía otra). Sin modificar la expedición: el anfitrión vuelve a validar.
 */
export function runeRewardChoice(run: RunState, index: number) {
  const h=mine(run), o=h?.runeOffers?.[0];
  if (!h || !o || o.sys!==2 || !Number.isInteger(index)) return undefined;
  const rune=RUNES2[o.runes[index] ?? ''];
  if (!rune) return undefined;
  const targets=runeCompatibility(rune,rewardSkills(h),true);
  return { rune, key:offerKey2(o,h.runeOffers!.length), targets, available:targets.filter(sk=>!sk.problem) };
}

/** Única transición del primer paso: misma validación y misma acción que el flujo previo. */
export function activateRuneRewardChoice(session:Session|null,index:number,key:string|undefined){
  const choice=session?.run&&runeRewardChoice(session.run,index);
  if(!choice||choice.key!==key||!choice.available.length)return undefined;
  const single=choice.available.length===1?choice.available[0]:undefined;
  ui.r2pick=index;ui.r2target=single?.id??'';ui.rerender();
  ui.root.querySelector<HTMLButtonElement>(single?'.rs-modal [data-act=r2confirm], .r2artcompact [data-act=r2confirm]':'.rs-modal [data-act=r2target]:not([disabled]):not([aria-disabled=true]), .r2artcompact [data-act=r2target]:not([disabled])')?.focus({preventScroll:true});
  return 'target';
}

let visibleOffer = '';
let revealedOffer = '';
const pendingRuneSelection=new WeakMap<Session,{key:string,index:number}>();

/**
 * Recompensa rúnica en una sola pantalla: las cartas y, al elegir una, los hechizos de destino. Los que no pueden
 * recibirla aparecen deshabilitados con su motivo. Nada se aplica hasta confirmar «Engarzar»; no hay sustituciones.
 */
export function runeOfferRow2(run: RunState, modal = false): string {
  const h = mine(run), o = h?.runeOffers?.[0];
  if (!h || !o || o.sys !== 2) return '';
  const key = offerKey2(o, h.runeOffers!.length);
  const identity = [run.code, h.owner, key].join('|');
  if (visibleOffer !== identity) {
    visibleOffer = identity;
    ui.r2key = key;
    ui.r2pick = -1;
    ui.r2target = '';
  }
  const choice=runeRewardChoice(run,ui.r2pick);
  const pick=choice?.rune, targets=choice?.targets ?? [];
  if (!choice?.available.length) { ui.r2pick=-1; ui.r2target=''; }
  const selected=choice?.available.find(sk=>sk.id===ui.r2target);
  if (!selected) ui.r2target='';
  const reject = initialRunePending(run).includes(h) ? '' : `<button class="raw r2reject" data-act="r2skip" data-id="${esc(key)}">Rechazar recompensa · +${rejectGold(run.zone)} oro</button>`;
  const engraving = !!pick && !!choice?.available.length;
  const cards = o.runes.map((id,i) => RUNES2[id] ? `<div data-rune-card-option="${i}"></div>` : '').join('');
  const body = `<section class="panel loot runeoffer r2offer r2workbench r2artoffer ${engraving ? 'r2artcompact' : 'r2artchoose'} ${modal ? 'wide' : ''}">
    <header><h2>${engraving ? 'Elegir hechizo' : 'Recompensa rúnica'}</h2><p>${engraving ? `${esc(pick!.name)} · ${SLOT_NAME2[pick!.slot]}` : `Selecciona una runa para potenciar a ${esc(h.name)}. · ${o.src === 'start' ? 'Primera runa de la expedición' : esc(SOURCE_NAME[o.src])}`}</p></header>
    ${engraving ? `${runeTargetList(targets, ui.r2target, 'r2target', key)}
      <footer class="r2artactions"><button class="raw" data-act="r2back">Volver a las cartas</button><button class="orn-btn raw pri" data-act="r2confirm" data-id="${esc(key)}" ${selected ? '' : 'disabled'}>Engarzar</button></footer>`
    : `<div class="r2choices" data-rune-count="${o.runes.length}">${cards}</div><footer class="r2artactions"><span>Elige una runa y después el hechizo donde engarzarla.</span>${reject}</footer>`}
  </section>`;
  return modal || o.src === 'start' ? `<div class="modal runemodal">${body}</div>` : body;
}

/**
 * Lista de hechizos de destino (recompensas y mercader): todos los que admiten runas, con sus runas actuales. Los
 * disponibles se seleccionan (aria-pressed); los demás quedan deshabilitados y muestran el motivo.
 */
export function runeTargetList(targets: readonly RuneTarget[], selected: string, act: string, key: string): string {
  return `<div class="r2compact-targets" role="group" aria-label="Hechizos de destino">${targets.map(sk=>{
    const on = sk.id === selected && !sk.problem;
    const runes = runeDefs(sk.slots).map(r => `<i class="r2target-rune rr${RARITY2_CSS[r.rarity]}" title="${esc(r.name)}">${runeArt(r)}</i>`).join('');
    return `<button class="raw r2compact-target${on ? ' sel' : ''}" data-act="${act}" data-id="${esc(sk.id)}" data-offer="${esc(key)}" aria-pressed="${on}" ${sk.problem ? 'disabled' : ''}>${spellIcon(sk.def,false)}<span><strong>${esc(sk.def.name)}</strong><small>${sk.problem ? esc(sk.problem) : on ? 'Seleccionado' : 'Disponible'}</small></span>${runes ? `<span class="r2target-runes" aria-label="Runas engarzadas: ${esc(runeDefs(sk.slots).map(r => r.name).join(', '))}">${runes}</span>` : ''}</button>`;
  }).join('')}</div>`;
}

/** Conserva los eventos delegados originales; cada carta solo representa el índice de oferta. */
export function mountRuneRewards(run: RunState): void {
  const h = mine(run), o = h?.runeOffers?.[0];
  if (!h || !o || o.sys !== 2) { visibleOffer = ''; revealedOffer = ''; return; }
  const placeholders = ui.root.querySelectorAll<HTMLElement>('[data-rune-card-option]');
  if (!placeholders.length) return;
  const reveal = revealedOffer !== visibleOffer;
  const skills = rewardSkills(h);
  const session=ui.session,key=offerKey2(o,h.runeOffers!.length);
  const pending=session&&pendingRuneSelection.get(session);
  if(session&&pending&&pending.key!==key)pendingRuneSelection.delete(session);
  const active=pending?.key===key?pending:undefined;
  const views:ReturnType<typeof runeOrnamentalCard>[]=[];
  const setFooter=(disabled:boolean)=>{for(const b of ui.root.querySelectorAll<HTMLButtonElement>('.ornamental-stage[data-reward-kind=rune] .rs-footer button'))b.disabled=disabled;};
  for (const placeholder of placeholders) {
    const index = Number(placeholder.dataset.runeCardOption), r = RUNES2[o.runes[index] ?? ''];
    if (!r) continue;
    if(placeholder.closest('.ornamental-stage[data-reward-kind=rune]')){
      const compatible=runeCompatibility(r,skills,true).some(s=>!s.problem),disconnected=!session?.t.connected()||!session.hostPresent();
      const state=!compatible?'locked':active?active.index===index?'selected':'unavailable':disconnected?'unavailable':'normal';
      const view=runeOrnamentalCard(r,{skills,state},()=>{
        if(!session||ui.session!==session||pendingRuneSelection.has(session)||!session.t.connected()||!session.hostPresent())return;
        const selection={key,index};pendingRuneSelection.set(session,selection);sfx.click();view.setState('selected');
        for(const other of views)if(other!==view&&other.element.dataset.state==='normal')other.setState('unavailable');setFooter(true);
        const finish=()=>{if(pendingRuneSelection.get(session)!==selection)return;pendingRuneSelection.delete(session);if(ui.session===session)ui.rerender();};
        const submit=()=>{if(ui.session!==session||!session.run||runeRewardChoice(session.run,index)?.key!==key){finish();return;}pendingRuneSelection.delete(session);const result=activateRuneRewardChoice(session,index,key);if(!result&&ui.session===session)ui.rerender();};
        if(matchMedia('(prefers-reduced-motion: reduce)').matches)submit();else window.setTimeout(submit,280);
      });
      views.push(view);const button=view.element.querySelector<HTMLButtonElement>('.orc-select')!;button.dataset.runePick=String(index);button.dataset.offer=key;placeholder.replaceWith(view.element);continue;
    }
    const view = runeMasterCard(r,{skills,reveal},()=>{});
    const button = view.element.querySelector<HTMLButtonElement>('.mc-action')!;
    if (button.getAttribute('aria-disabled') === 'true') button.disabled = true;
    else { button.dataset.act = 'r2pick'; button.dataset.id = String(index); button.dataset.offer=offerKey2(o,h.runeOffers!.length); }
    placeholder.replaceWith(view.element);
  }
  if(active)setFooter(true);
  revealedOffer = visibleOffer;
}
