import { CONSUMABLES } from '../content/boons';
import { CATACOMB_EVENTS, catacombEvents } from '../content/zona1/redesignedEvents';
import { clear, giveKey, hasMark, mark } from '../content/branching';
import { EVENT_PILOTS, type Event2Def, type EventCost, type PersonalEffect, type SharedOption } from '../content/eventPilots';
import { boon, healPct } from '../content/zona1/events';
import type { GroupEvent, HeroSave, RunState } from './run';

interface Participant {
  owner: string;
  vote?: string;
  choice?: string;
  contribution?: 'pay' | 'pass';
  paid?: number;
  result?: string;
}

export interface Event2State {
  instance: string;
  participants: Participant[];
  protagonist?: string;
  winner?: string;
}

export type EventDecision = { a: 'event2'; instance: string; op: 'choose' | 'vote' | 'pay' | 'pass'; option: string };

function definition(run: RunState, id: string): Event2Def | undefined {
  if (catacombEvents(run) && Object.hasOwn(CATACOMB_EVENTS, id)) return CATACOMB_EVENTS[id];
  return Object.hasOwn(EVENT_PILOTS, id) ? EVENT_PILOTS[id] : undefined;
}

export function openEvent(run: RunState, id: string): GroupEvent {
  const event: GroupEvent = { id, votes: {} };
  const def = run.eventV && !run.arena ? definition(run, id) : undefined;
  if (!def) return event;
  const participants = run.heroes.filter((h) => h.hp > 0)
    .sort((a, b) => b.hp - a.hp || (a.owner < b.owner ? -1 : Number(a.owner > b.owner)))
    .map(({ owner }) => ({ owner }));
  event.v2 = { instance: `${run.eventV}:${run.zone}:${run.step}:${run.at}:${id}`, participants };
  if (def.mode === 'protagonist') event.v2.protagonist = participants[0]?.owner;
  return event;
}

export function activeEvent2(run: RunState): { event: GroupEvent; state: Event2State; def: Event2Def } | undefined {
  const event = run.event;
  const def = event && definition(run, event.id);
  if (run.phase === 'event' && event?.v2 && def) return { event, state: event.v2, def };
}

function sharedProblem(run: RunState, option: SharedOption): string | undefined {
  const rule = option.requires;
  if (rule && !hasMark(run, rule.mark) && !run.flags.includes(rule.orFlag)) return rule.need;
  return option.problem?.(run);
}

export function costAmount(hero: HeroSave, cost: EventCost): number {
  return cost.life !== undefined ? Math.ceil(hero.hp * cost.life) : cost.gold ?? 1;
}

export function costUnit(cost?: EventCost): string {
  if (cost?.item) return CONSUMABLES[cost.item]!.name.toLowerCase();
  return cost?.gold !== undefined ? 'oro' : 'vida';
}

function costProblem(hero: HeroSave, cost?: EventCost): string | undefined {
  if (!cost) return;
  const amount = costAmount(hero, cost);
  if (cost.item && !hero.bag2[cost.item]) return 'No tienes este consumible';
  if (cost.gold !== undefined && hero.gold < amount) return 'Oro insuficiente';
  if (cost.life !== undefined && hero.hp <= amount) return 'Vida insuficiente';
}

function pay(hero: HeroSave, cost: EventCost): number {
  const amount = costAmount(hero, cost);
  if (cost.gold !== undefined) hero.gold -= amount;
  else if (cost.item) hero.bag2[cost.item] = (hero.bag2[cost.item] ?? 0) - amount;
  else hero.hp -= amount;
  return amount;
}

function applyPersonal(hero: HeroSave, effect: PersonalEffect): void {
  if (effect.kind === 'heal') healPct(hero, effect.fraction);
  else if (effect.kind === 'gold') hero.gold += effect.amount;
  else boon(hero, effect.stat, effect.amount);
}

function applyShared(run: RunState, option: SharedOption): void {
  for (const effect of option.effects ?? []) {
    switch (effect.kind) {
      case 'ambush': run.ambush = true; break;
      case 'secret': giveKey(run); break;
      case 'mark': mark(run, effect.key); break;
      case 'clear': clear(run, effect.key); break;
      case 'party':
        for (const hero of run.heroes) if (hero.hp > 0) applyPersonal(hero, effect.effect);
        break;
    }
  }
}

/** La vista presenta los mismos permisos que vuelve a comprobar el anfitrión. */
export function eventControls(run: RunState, owner: string) {
  const active = activeEvent2(run);
  if (!active || active.event.result) return [];
  const { def, state } = active;
  const hero = run.heroes.find((h) => h.owner === owner && h.hp > 0);
  const p = state.participants.find((x) => x.owner === owner);
  const unavailable = !hero || !p ? 'No participas en este encuentro' : undefined;
  if (def.mode === 'individual' || def.mode === 'protagonist') {
    return def.options.map((option) => ({
      ...option, op: 'choose' as const, reason: unavailable || (def.mode === 'protagonist' && state.protagonist !== owner ? 'Decide el protagonista' :
        p?.choice ? 'Ya elegiste' : hero && option.classes && !option.classes.ids.includes(hero.cls) ? option.classes.need :
        hero && (option.problem?.(run, hero) || costProblem(hero, option.cost))), selected: p?.choice === option.id,
    }));
  }
  const options: readonly SharedOption[] = def.options;
  if (state.winner) {
    const option = options.find((x) => x.id === state.winner);
    if (!option?.contribution) return [];
    const { cost, label, single } = option.contribution;
    const reason = unavailable || (p?.contribution ? 'Ya respondiste' : undefined);
    const funded = single && state.participants.some((x) => x.contribution === 'pay');
    return [
      { id: option.id, label, hint: 'Solo tú pagas este coste.', op: 'pay' as const, cost, reason: reason || (funded ? 'Ya se cubrió el aporte' : undefined) || sharedProblem(run, option) || (hero && costProblem(hero, cost)), selected: p?.contribution === 'pay' },
      { id: option.id, label: 'No participar', hint: 'Conservas tus recursos.', op: 'pass' as const, cost: undefined, reason, selected: p?.contribution === 'pass' },
    ];
  }
  return options.map((option) => ({
    ...option, op: 'vote' as const, cost: option.contribution?.cost,
    reason: unavailable || (p?.vote ? 'Voto confirmado' : sharedProblem(run, option)),
    selected: p?.vote === option.id,
  }));
}

export function decideEvent(run: RunState, owner: string, action: EventDecision): string | null {
  const active = activeEvent2(run);
  if (!active || active.event.result || action.instance !== active.state.instance) return 'El encuentro ya no está disponible';
  const control = eventControls(run, owner).find((x) => x.id === action.option && x.op === action.op);
  const participant = active.state.participants.find((x) => x.owner === owner);
  const hero = run.heroes.find((h) => h.owner === owner);
  if (!control || !participant || !hero) return 'Decisión no válida';
  if (control.reason) return control.reason;
  if (control.op === 'vote') participant.vote = control.id;
  else if (control.op === 'pass') participant.contribution = 'pass';
  else if (control.op === 'pay') {
    participant.paid = pay(hero, control.cost);
    participant.contribution = 'pay';
  } else {
    if (control.cost) participant.paid = pay(hero, control.cost);
    for (const effect of control.effects ?? []) applyPersonal(hero, effect);
    participant.choice = control.id;
    participant.result = control.apply?.(run, hero) ?? control.result;
  }
  return null;
}

/** Cierra solo con decisiones confirmadas. La presencia afecta la espera, no invalida votos emitidos. */
export function settleEvent2(run: RunState, host: string, present: readonly string[], force = false): boolean {
  const active = activeEvent2(run);
  if (!active || active.event.result) return false;
  const { event, state, def } = active;
  const waiting = state.participants.filter((p) => present.includes(p.owner));
  const finish = (result: string): true => { event.result = result; return true; };
  if (def.mode === 'individual') {
    if (!force && waiting.some((p) => !p.choice)) return false;
    return finish(state.participants.some((p) => p.choice) ? 'Se han aplicado las decisiones individuales.' : 'El encuentro termina sin decisiones.');
  }
  if (def.mode === 'protagonist') {
    const lead = state.participants.find((p) => p.owner === state.protagonist);
    if (lead?.result) return finish(lead.result);
    if (lead && present.includes(lead.owner)) return force ? finish('El encuentro termina sin decisión.') : false;
    if (!waiting.length) return finish('El encuentro termina sin decisión.');
    state.protagonist = waiting[0]!.owner;
    return true;
  }
  const options: SharedOption[] = def.options.filter((o) => !sharedProblem(run, o));
  if (!state.winner) {
    if (!force && waiting.some((p) => !p.vote)) return false;
    const count = (id: string) => state.participants.filter((p) => p.vote === id).length;
    const max = Math.max(0, ...options.map((o) => count(o.id)));
    if (!max) return finish('La votación termina sin una decisión.');
    const tied = options.filter((o) => count(o.id) === max);
    const hostVote = state.participants.find((p) => p.owner === host)?.vote;
    state.winner = (tied.find((o) => o.id === hostVote) ?? tied[0]!).id;
    if (options.find((o) => o.id === state.winner)?.contribution) return true;
  }
  const option = options.find((o) => o.id === state.winner);
  if (!option) return finish('La opción elegida ya no está disponible.');
  if (option.contribution) {
    const paid = state.participants.some((p) => p.contribution === 'pay');
    if (!force && !(option.contribution.single && paid) && waiting.some((p) => !p.contribution)) return false;
    if (!paid) return finish('Nadie aceptó el coste. El trato queda sin efecto.');
  }
  applyShared(run, option);
  return finish(`${option.label}. ${option.apply?.(run) ?? option.result}`);
}
