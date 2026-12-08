import { PRISON_SOUL_FILE, soulRow } from '../render/prisonFx';
import { aimConditions } from '../render/targeting';
import { ALCHEMY_NAMES, alchemyEffect, compatible, isAlchemist } from '../core/combat/alchemy';
import { isBallistic, shotPlan, shotRange } from '../core/combat/ballistics';
import { heroDmg } from '../core/combat/circuits';
import { canExtract, isJailer, JUDGMENT, PRISON_CAP, prisonMarked, SOUL_EFFECTS, SOULS, soulKind } from '../core/combat/prison';
import type { TacticalOpts } from '../core/combat/tacticalTypes';
import type { Board } from '../render/board';
import { apCost, castProblem, essenceNeed, scytheBonus, SOUL_ARMOR, SOULS_PER_ARMOR, spellOf } from '../core/combat/engine';
import { alive, dist, lineCells, unitAt } from '../core/combat/grid';
import { marksOf } from '../core/combat/marks';
import { SPELLS } from '../core/classes/spells';
import type { CombatState, Pos, SoulKind, Unit } from '../core/state';
import { esc, tip } from './ctx';
import { spellIcon } from './icons';

const icon = (id: string): string => spellIcon(SPELLS[id]!, false);
function panel(title: string, counter: string, content: string): string {
  return `<section class="class-mechanic specialty-panel hud-frame" aria-label="${title}"><header><strong>${title}</strong><span>${counter}</span></header>${content}</section>`;
}

/** Medidor gráfico del HUD; el contador y el límite proceden del motor. */
export function resourcePips(count: number, cap: number): string {
  return `<div class="combat-pips" role="img" aria-label="${count} de ${cap}">${Array.from({ length: cap }, (_, i) => `<i class="${i < count ? 'filled' : ''}" aria-hidden="true"></i>`).join('')}</div>`;
}

function soulPanel(c: CombatState, me: Unit): string {
  const total = me.souls ?? 0, bank = me.soulBank ?? 0;
  const souls = marksOf(c, 'soul').filter((mark) => mark.team === me.team).length;
  const next = SOULS_PER_ARMOR - total % SOULS_PER_ARMOR;
  const armor = Math.floor(total / SOULS_PER_ARMOR) * SOUL_ARMOR;
  const hasScythe = me.spells.some((sp) => sp.id === 'k_guadana');
  const charge = Math.min(3, me.scytheCharge ?? 0);
  return panel('Cosecha de almas', total + ' capturadas', `<div class="specialty-cards">
    <div class="specialty-card">${icon('k_cosecha')}<span><b>${bank}</b> para gastar</span></div>
    <div class="specialty-card">${icon('k_alma')}<span><b>${souls}</b> en el tablero</span></div>
    <div class="specialty-card" ${tip('Bonificación acumulada antes de redondear la armadura efectiva.')}>
      ${icon('k_huesos')}<span><b>+${armor}</b> armadura</span></div></div>
    <footer><span>Próxima mejora en ${next}</span>${hasScythe ? `<span>Guadaña ${charge}/3 · +${scytheBonus(me)} daño</span>` : ''}</footer>`);
}

function foxPanel(me: Unit): string {
  const need = essenceNeed(me), count = Math.min(need, me.essence ?? 0), full = count >= need;
  return panel('Robo de esencia', count + '/' + need, `<div class="specialty-charge ${full ? 'is-ready' : ''}">
    ${Array.from({ length: need }, (_, i) => `<span class="${i < count ? 'is-filled' : ''}" aria-hidden="true"><img src="${import.meta.env.BASE_URL}icons/zorro/esencia.png" width="22" height="22" alt=""></span>`).join('')}
    <b>${full ? 'Curación lista' : 'Esencia acumulada'}</b></div>
    <footer><span>${full ? 'La próxima habilidad de daño activa la curación' : 'Acumula esencia al acertar'}</span>${me.symphony ? '<span>Sinfonía lista</span>' : ''}</footer>`);
}

export function archerShotInfo(c: CombatState, me: Unit, spell: string | null, at: Pos | null, opts: TacticalOpts = {}): string {
  const def = spell ? spellOf(me, spell) : undefined;
  if (!def) return 'Selecciona una habilidad para consultar su alcance';
  if (isBallistic(me) && def.id.startsWith('r2_')) {
    const range = shotRange(me,def);
    const hint = ['r2_rebote','r2_bifurcada'].includes(def.id) && !opts.anchor
      ? (def.id==='r2_rebote' ? 'Selecciona la superficie de rebote' : 'Selecciona la primera dirección') : '';
    const plan = at && shotPlan(c,me,def,at,opts);
    return `${esc(def.name)} · ${apCost(me,def.id,c)} PA · Alcance ${range}${hint ? ' · '+hint : plan ? ' · '+plan.hits.length+' objetivos' : ''}`;
  }
  const reach = def.range[1] > 1 ? me.statuses.reach?.stacks ?? 0 : 0;
  const range = def.range[1] ? `Alcance ${def.range[0]}–${def.range[1] + reach}` : 'Sobre ti';
  const summary = `${esc(def.name)} · ${apCost(me, def.id, c)} PA · ${range}`;
  if (!at) return summary;
  const issue = castProblem(c, me, def, at);
  if (issue) return summary + ' · ' + esc(issue);
  if (!def.line) return summary + ' · ' + (def.range[1] ? dist(me.pos, at) + ' casillas' : 'Listo');
  const targets = lineCells(me.pos, at).map((p) => unitAt(c, p)).filter((u) => u && u.team !== me.team);
  return summary + ' · ' + targets.length + (targets.length === 1 ? ' objetivo en línea' : ' objetivos en línea');
}

function prisonHud(c: CombatState, me: Unit, board: Board, myTurn: boolean): string {
  const stock = me.prison2?.souls ?? [], initial = !me.prison2?.initial;
  const choice = board.tactical.soul;
  const def = board.sel ? spellOf(me,board.sel) : undefined;
  const canPick = myTurn && !!def && ['k2_inicial','k2_liberacion','k2_prision','k2_cadena','k2_siega'].includes(def.id);
  const art = (kind: SoulKind) => `<span class="prison-soul-art" data-soul="${kind}" aria-hidden="true"
    style="--soul-row:${soulRow(kind)*50}%;--soul-file:url('${import.meta.env.BASE_URL}${PRISON_SOUL_FILE}')"></span>`;
  const slots = Array.from({ length: PRISON_CAP }, (_, i) => {
    const soul = stock[i];
    return `<span class="prison-stock-slot" role="listitem" aria-label="Ranura ${i+1}: ${soul ?? 'vacía'}"${soul ? ` data-kind="${soul}"` : ''}>${soul ? art(soul) : ''}</span>`;
  }).join('');
  const picked = SOULS.map((kind) => {
    const usable = canPick && (def!.id === 'k2_inicial' || def!.id === 'k2_cadena' || def!.id === 'k2_siega' || stock.includes(kind));
    const n=stock.filter((s)=>s===kind).length;
    return `<button class="tactical-card prison-choice" type="button" data-act="soulpick" data-id="${kind}" aria-pressed="${choice===kind}" ${usable?'':'disabled'}>${art(kind)}<span>${kind}</span><small>${n} en prisión</small></button>`;
  }).join('');
  const convert = myTurn && def?.id==='k2_liberacion' && def.tacticRare && choice && stock.includes(choice)
    ? `<div class="tactical-buttons">Convertir en ${SOULS.filter((s)=>s!==choice).map((kind)=>`<button data-act="soulconvert" data-id="${kind}">${kind}</button>`).join('')}</div>` : '';
  const mercy = me.evolutions?.includes('k2_segunda')
    ? `<button data-act="soulmercy" ${me.prison2?.mercyUsed?'disabled':''}>${me.prison2?.mercyUsed?'Segunda vida gastada':me.prison2?.mercyDisabled?'Segunda vida inactiva':'Segunda vida activa'}</button>` : '';
  const target = board.hoverCell() ? unitAt(c,board.hoverCell()!) : undefined;
  const enemy = target && target.team!==me.team;
  const extraction = enemy ? `${esc(target.name)} · ${target.ai==='boss'?'alma a elegir':soulKind(target)} · ${canExtract(c,me,target)?(prisonMarked(me,target)?'marcado':'disponible'):'agotado'}` : '';
  const summary = def?.id==='k2_juicio' ? `Juicio · ${stock.filter((x)=>x==='vital').length*JUDGMENT.vital} curación · ${stock.filter((x)=>x==='atormentada').length*heroDmg(JUDGMENT.atormentada)} daño base · ${stock.filter((x)=>x==='protectora').length*JUDGMENT.protectora} escudo`
    : def?.id==='k2_liberacion' && choice ? (choice==='vital'?'Curación '+(SOUL_EFFECTS.vital+(def.tacticMod??0)):choice==='protectora'?'Escudo '+(SOUL_EFFECTS.protectora+(def.tacticMod??0)):'Daño base '+heroDmg(SOUL_EFFECTS.atormentada+(def.tacticMod??0)))
    : initial?'Usa Alma inicial para elegir tu primera alma':def?.id==='k2_destino'?(board.tactical.anchor?'Elige el segundo enemigo':'Elige el primer enemigo'):'Selecciona un alma o apunta a un enemigo';
  return panel('Prisión de condenados',stock.length+'/'+PRISON_CAP,`<div class="prison-stock" role="list" aria-label="Almas en orden de almacenamiento">${slots}</div>
    <div class="specialty-cards">${picked}</div>
    <footer><span id="tactical-extraction">${extraction || summary}</span>${me.evolutions?.includes('k2_rey')?`<span>Onda ${me.prison2?.consumed??0}/3</span>`:''}${mercy}</footer>${convert}`);
}

function alchemyHud(c: CombatState, me: Unit, board: Board, myTurn: boolean): string {
  const focus=board.tacticalFocus, def=board.sel ? spellOf(me,board.sel) : undefined;
  const target=focus ? unitAt(c,focus) : undefined;
  const source=def?.id==='z2_maldicion' && board.tactical.anchor ? unitAt(c,board.tactical.anchor) : target;
  const selected=board.tactical.conditions ?? [];
  const dual = def?.id === 'z2_transmutacion' && !!def.tacticLegend;
  const group = (t: Unit, multi: boolean): string => {
    const choices = def && focus && def.id !== 'z2_eclipse' ? aimConditions(c, me, def, focus, board.tactical) : compatible(t);
    return `<div class="tactical-status"><b>${esc(t.name)}</b>${choices.map((k)=>{
      const active=multi ? selected.some((e)=>e.unit===t.id && e.condition===k) : board.tactical.condition===k;
      return `<button data-act="${multi?'eclipsepick':'alchemypick'}" data-id="${multi?t.id+':':''}${k}" aria-pressed="${active}" ${!myTurn?'disabled':''}
        ${tip(esc(alchemyEffect(t,k,def)))}>${ALCHEMY_NAMES[k]}</button>`;
    }).join('')}</div>`;
  };
  const selector = !focus || !def ? '' : def.id==='z2_eclipse'
    ? c.units.filter((u)=>alive(u)&&u.team!==me.team&&dist(u.pos,focus)<=2&&compatible(u).length).map((u)=>group(u,true)).join('')
    : source ? group(source, dual) : '';
  const summary = dual && source ? selected.map(({ condition }) => '<span>' + ALCHEMY_NAMES[condition] + ' · ' + esc(alchemyEffect(source, condition, def)) + '</span>').join('') : '';
  const canConfirm = myTurn && def && focus && !castProblem(c, me, def, focus, board.tactical);
  return panel('Alquimia espiritual',me.alchemy2?.bonus?'Resonancia lista':(me.alchemy2?.count??0)+'/3',`${resourcePips(me.alchemy2?.bonus ? 3 : me.alchemy2?.count ?? 0,3)}<div class="tactical-alchemy">
    ${def?.id==='z2_maldicion' ? (board.tactical.anchor?'Elige quién recibe el estado':'Elige el enemigo que perderá el estado') : 'Transmuta Quemadura, Ralentización, Veneno o Vulnerabilidad'}
    ${selector ? `<div class="tactical-choices">${dual ? "<span>Estados elegidos " + selected.length + "/2</span>" : ""}${selector}${summary}</div><div class="tactical-buttons"><button class="orn-btn pri" data-act="tacticalconfirm" ${!canConfirm?'disabled':''}>Confirmar</button><button data-act="tacticalcancel">Cancelar</button></div>` : ''}
    </div>`);
}

export function specialtyPanel(c: CombatState, me: Unit, board: Board, myTurn: boolean): string {
  const spell=board.sel, at=board.hoverCell();
  if (isJailer(me)) return prisonHud(c,me,board,myTurn);
  if (isAlchemist(me)) return alchemyHud(c,me,board,myTurn);
  if (isBallistic(me)) return panel('Balística imposible',me.ballistics2?.tactical?'Geometría gastada':'Geometría lista',
    `<div class="specialty-cards"><div class="specialty-card">${icon('r2_ejecucion')}<span>${me.ballistics2?.lines.length??0} líneas · ${me.ballistics2?.lines.reduce((n,l)=>n+l.remaining,0)??0} interceptaciones</span></div>
     <div class="specialty-card">${icon('r2_salto')}<span>${me.ballistics2?.reach?'+1 alcance de Salto':me.ballistics2?.bonus?'Disparo potenciado':'Sin preparación'}</span></div></div>
     <footer id="archer-shot-info">${archerShotInfo(c,me,spell,at,board.tactical)}</footer>`);
  if (me.kind === 'carcelero' && me.souls !== undefined) return soulPanel(c, me);
  if (me.kind === 'zorro' && me.essence !== undefined) return foxPanel(me);
  if (me.kind !== 'arquero') return '';
  const reach = me.statuses.reach?.stacks ?? 0;
  const companion = c.units.some((unit) => unit.summoner === me.id && alive(unit));
  return panel('Puesto de tiro', reach ? '+' + reach + ' alcance' : 'Alcance base', `<div class="specialty-cards">
    <div class="specialty-card">${icon('ojo_halcon')}<span>${reach ? 'Ojo de halcón activo' : 'Alcance normal'}</span></div>
    <div class="specialty-card">${icon('a_halcon')}<span>${companion ? 'Compañero activo' : 'Sin compañero'}</span></div></div>
    <footer id="archer-shot-info">${archerShotInfo(c, me, spell, at)}</footer>`);
}
