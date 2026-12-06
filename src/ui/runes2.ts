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
import { spellSummary } from './spellicons';
import { runeCompatibility, runeMasterCard, runeOrnamentalCard } from './runeMasterCard';
import { sfx } from '../audio/sfx';
import type { Session } from '../game/session';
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

export const rewardSkills = (h: HeroSave) => runeSkills(h).map(sk => ({ ...sk, cls:h.cls, slots:h.skillRunes?.[sk.id] }));

/** Revalidación de la opción pendiente y los destinos reales, sin modificar la expedición. */
export function runeRewardChoice(run: RunState, index: number) {
  const h=mine(run), o=h?.runeOffers?.[0];
  if (!h || !o || o.sys!==2 || !Number.isInteger(index)) return undefined;
  const rune=RUNES2[o.runes[index] ?? ''];
  if (!rune) return undefined;
  return { rune, key:offerKey2(o,h.runeOffers!.length), targets:runeCompatibility(rune,rewardSkills(h)).filter(sk=>!sk.problem) };
}

/** Única transición del primer paso: misma validación y misma acción que el flujo previo. */
export function activateRuneRewardChoice(session:Session|null,index:number,key:string|undefined){
  const choice=session?.run&&runeRewardChoice(session.run,index);
  if(!choice||choice.key!==key||!choice.targets.length)return undefined;
  const single=choice.targets.length===1?choice.targets[0]:undefined;
  if(single?.available){session?.act({a:'rune',op:'apply',idx:index,spell:single.id,replace:false,offer:choice.key});return 'apply';}
  ui.r2pick=index;ui.r2target=single?.id??'';ui.rerender();
  ui.root.querySelector<HTMLButtonElement>('.r2artcompact [data-act=r2target], .rs-modal [data-act=r2target], .rs-modal [data-act=r2back], .r2artcompact [data-act=r2back]')?.focus({preventScroll:true});
  return 'target';
}

function replacementCard(r: Rune2Def, label: string): string {
  return `<section class="r2compact-rune"><p>${label} · ${RARITY2_NAME[r.rarity]}</p>${runeArt(r)}<strong>${esc(r.name)}</strong><div>${esc(r.text)}</div></section>`;
}

let visibleOffer = '';
let revealedOffer = '';
const pendingRuneSelection=new WeakMap<Session,{key:string,index:number}>();

/** Las cartas son la confirmación de los engarces libres; sólo una pérdida exige otro paso. */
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
  if (!targets.length) { ui.r2pick=-1; ui.r2target=''; }
  const selected=targets.find(sk=>sk.id===ui.r2target && sk.replace);
  if (!selected) ui.r2target='';
  const oldId=selected && pick ? selected.slots?.[pick.slot] : undefined;
  const old=oldId ? RUNES2[oldId] : undefined;
  const reject = initialRunePending(run).includes(h) ? '' : `<button class="raw r2reject" data-act="r2skip" data-id="${esc(key)}">Rechazar recompensa · +${rejectGold(run.zone)} oro</button>`;
  const engraving = !!pick && targets.length > 0;
  const cards = o.runes.map((id,i) => RUNES2[id] ? `<div data-rune-card-option="${i}"></div>` : '').join('');
  const body = `<section class="panel loot runeoffer r2offer r2workbench r2artoffer ${engraving ? 'r2artcompact' : 'r2artchoose'} ${modal ? 'wide' : ''}">
    <header><h2>${engraving ? old ? 'Sustituir runa' : 'Elegir hechizo' : 'Recompensa rúnica'}</h2><p>${engraving ? `${esc(pick!.name)} · ${SLOT_NAME2[pick!.slot]}` : `Selecciona una runa para potenciar a ${esc(h.name)}. · ${o.src === 'start' ? 'Primera runa de la expedición' : esc(SOURCE_NAME[o.src])}`}</p></header>
    ${engraving && old && selected ? `<div class="r2compact-destination">${spellIcon(selected.def,false)} <strong>${esc(selected.def.name)}</strong></div>
      <div class="r2compact-comparison">${replacementCard(old,'Anterior')}${replacementCard(pick!,'Nueva')}</div>
      <p class="r2compact-warning">Al confirmar se pierde ${esc(old.name)}.</p>
      <footer class="r2artactions"><button class="raw" data-act="r2back">Cancelar</button><button class="raw pri" data-act="r2confirm" data-id="${esc(key)}" data-old="${esc(old.id)}">Confirmar sustitución</button></footer>`
    : engraving ? `<div class="r2compact-targets" aria-label="Habilidades destinatarias">${targets.map(sk=>{
        const previous=sk.slots?.[pick!.slot];
        return `<button class="raw r2compact-target" data-act="r2target" data-id="${esc(sk.id)}" data-offer="${esc(key)}">${spellIcon(sk.def,false)}<span><strong>${esc(sk.def.name)}</strong><small>${sk.replace ? `Ocupada · ${esc(RUNES2[previous ?? '']?.name ?? previous ?? '')}` : 'Ranura libre · Engarzar'}</small></span></button>`;
      }).join('')}</div><footer class="r2artactions"><button class="raw" data-act="r2back">Volver a las cartas</button></footer>`
    : `<div class="r2choices" data-rune-count="${o.runes.length}">${cards}</div><footer class="r2artactions"><span>Engarza una runa o elige su hechizo destinatario.</span>${reject}</footer>`}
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
      const compatible=runeCompatibility(r,skills).some(s=>!s.problem),disconnected=!session?.t.connected()||!session.hostPresent();
      const state=!compatible?'locked':active?active.index===index?'selected':'unavailable':disconnected?'unavailable':'normal';
      const view=runeOrnamentalCard(r,{skills,state},()=>{
        if(!session||ui.session!==session||pendingRuneSelection.has(session)||!session.t.connected()||!session.hostPresent())return;
        const selection={key,index};pendingRuneSelection.set(session,selection);sfx.click();view.setState('selected');
        for(const other of views)if(other!==view&&other.element.dataset.state==='normal')other.setState('unavailable');setFooter(true);
        const finish=()=>{if(pendingRuneSelection.get(session)!==selection)return;pendingRuneSelection.delete(session);if(ui.session===session)ui.rerender();};
        const submit=()=>{if(ui.session!==session||!session.run||runeRewardChoice(session.run,index)?.key!==key){finish();return;}const result=activateRuneRewardChoice(session,index,key);if(result==='apply')window.setTimeout(finish,2200);else{pendingRuneSelection.delete(session);if(!result&&ui.session===session)ui.rerender();}};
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
