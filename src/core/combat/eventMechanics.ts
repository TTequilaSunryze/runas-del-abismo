/**
 * VS.MAP.02.08 · Mecánicas de combate de los acontecimientos de las Catacumbas.
 *
 * Se activan exclusivamente con rasgos `ev_*` que la expedición pone en las unidades al crear el combate, así que los
 * combates sin acontecimientos no cambian. Todo es determinista (sin azar) y se registra en eventos del combate.
 * Los valores son PROVISIONALES (pendientes de balance) y se centralizan en `EVENT_COMBAT`.
 */
import type { CombatState, GameEvent, Unit } from '../state';
import { dist } from './grid';

export const EVENT_COMBAT = {
  threadThreshold: 0.25, threadHeal: 0.15,
  pactThreshold: 0.3, pactShield: 10, vengeance: 3,
  reviveHeal: 0.3,
  commanderRadius: 2, commanderShield: 4,
  executionerMax: 5,
  monarchRegen: 0.5,
} as const;

const has = (u: Unit, t: string) => !!u.traits?.includes(t);
const used = (u: Unit, k: string) => !!u.evUsed?.includes(k);
const use = (u: Unit, k: string) => { (u.evUsed ??= []).push(k); };
const live = (u: Unit) => u.hp > 0;
/** Héroes reales (no invocaciones ni aliados prestados). */
const hero = (u: Unit) => u.team === 'hero' && u.summoner === undefined && u.owner !== null;

/**
 * Golpe letal: resurrección de un solo uso (EVL.005) y regeneración del Monarca mientras queden sellos (EVL.003.B).
 * Se ejecuta antes de comprobar la derrota del grupo. Devuelve el daño que finalmente se aplica.
 */
export function eventLethal(s: CombatState, u: Unit, dmg: number, ev: GameEvent[]): number {
  if (dmg < u.hp) return dmg;
  if (has(u, 'ev_revive') && !used(u, 'ev_revive')) {
    use(u, 'ev_revive');
    u.hp = Math.max(1, Math.ceil(u.maxHp * EVENT_COMBAT.reviveHeal));
    ev.push({ t: 'resist', unit: u.id, what: '¡Segunda oportunidad!' });
    return 0;
  }
  if (has(u, 'ev_monarca') && s.units.some((x) => x !== u && live(x) && x.team === u.team && x.kind === 'sello')) {
    u.hp = Math.max(1, Math.ceil(u.maxHp * EVENT_COMBAT.monarchRegen));
    ev.push({ t: 'resist', unit: u.id, what: 'Los sellos lo devuelven a la vida' });
    return 0;
  }
  return dmg;
}

/** Umbrales de vida tras recibir daño: hilo rojo, pactos de protección y de venganza. */
export function eventThreshold(s: CombatState, u: Unit, before: number, ev: GameEvent[]): void {
  const crossed = (pct: number) => before >= u.maxHp * pct && u.hp < u.maxHp * pct;
  if (live(u)) {
    if (has(u, 'ev_thread') && !used(u, 'ev_thread') && crossed(EVENT_COMBAT.threadThreshold)) {
      use(u, 'ev_thread');
      const amount = Math.min(u.maxHp - u.hp, Math.ceil(u.maxHp * EVENT_COMBAT.threadHeal));
      u.hp += amount;
      ev.push({ t: 'heal', unit: u.id, amount });
    }
    if (has(u, 'ev_pactProtect') && !used(u, 'ev_pactProtect') && crossed(EVENT_COMBAT.pactThreshold)) {
      use(u, 'ev_pactProtect');
      u.shield += EVENT_COMBAT.pactShield;
      ev.push({ t: 'shield', unit: u.id, amount: EVENT_COMBAT.pactShield });
    }
    if (has(u, 'ev_soloVengeance') && !used(u, 'ev_soloVengeance') && crossed(EVENT_COMBAT.pactThreshold)) {
      use(u, 'ev_soloVengeance');
      u.power += EVENT_COMBAT.vengeance;
      ev.push({ t: 'resist', unit: u.id, what: `Venganza: +${EVENT_COMBAT.vengeance} de daño` });
    }
  } else if (before > 0 && hero(u)) {
    for (const ally of s.units) {
      if (ally === u || !live(ally) || !hero(ally) || !has(ally, 'ev_pactVengeance') || used(ally, 'ev_pactVengeance')) continue;
      use(ally, 'ev_pactVengeance');
      ally.power += EVENT_COMBAT.vengeance;
      ev.push({ t: 'resist', unit: ally.id, what: `Venganza: +${EVENT_COMBAT.vengeance} de daño` });
    }
  }
}

/** Final de turno: acumulaciones del verdugo (EVR.008) y protección del comandante (EVR.003). */
export function eventEndTurn(s: CombatState, u: Unit, ev: GameEvent[]): void {
  if (!live(u)) return;
  if (has(u, 'ev_verdugo')) {
    const near = s.units.some((x) => live(x) && x.team !== u.team && dist(x.pos, u.pos) <= 1);
    const stacks = u.evStacks ?? 0;
    if (near && stacks < EVENT_COMBAT.executionerMax) { u.evStacks = stacks + 1; u.power += 1; ev.push({ t: 'resist', unit: u.id, what: `Sed de sangre ${stacks + 1}` }); }
    else if (!near && stacks) { u.power -= stacks; u.evStacks = 0; ev.push({ t: 'resist', unit: u.id, what: 'La sed de sangre se calma' }); }
  }
  if (has(u, 'ev_comandante')) {
    for (const x of s.units) {
      if (x === u || !live(x) || x.team !== u.team || dist(x.pos, u.pos) > EVENT_COMBAT.commanderRadius) continue;
      x.shield += EVENT_COMBAT.commanderShield;
      ev.push({ t: 'shield', unit: x.id, amount: EVENT_COMBAT.commanderShield });
    }
  }
}
