import { apCost, castProblem, essenceNeed, scytheBonus, SOUL_ARMOR, SOULS_PER_ARMOR, spellOf } from '../core/combat/engine';
import { alive, dist, lineCells, unitAt } from '../core/combat/grid';
import { marksOf } from '../core/combat/marks';
import { SPELLS } from '../core/classes/spells';
import type { CombatState, Pos, Unit } from '../core/state';
import { esc, tip } from './ctx';
import { spellIcon } from './icons';

const icon = (id: string): string => spellIcon(SPELLS[id]!, false);
function panel(title: string, counter: string, content: string): string {
  return `<section class="class-mechanic specialty-panel" aria-label="${title}"><header><strong>${title}</strong><span>${counter}</span></header>${content}</section>`;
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

export function archerShotInfo(c: CombatState, me: Unit, spell: string | null, at: Pos | null): string {
  const def = spell ? spellOf(me, spell) : undefined;
  if (!def) return 'Selecciona una habilidad para consultar su alcance';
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

export function specialtyPanel(c: CombatState, me: Unit, spell: string | null, at: Pos | null): string {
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
