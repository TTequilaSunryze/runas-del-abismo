import { SPELLS } from '../src/core/classes/spells';
import { runAiTurn } from '../src/core/combat/ai';
import { cast, castProblem, current, endTurn, move, startCombat, type ActionResult } from '../src/core/combat/engine';
import { alive, dist, reachable } from '../src/core/combat/grid';
import type { CombatState, GameEvent } from '../src/core/state';

/** Fase 1.1: ganchos opcionales para observar el combate (telemetría) sin cambiar cómo se juega. */
export interface AutoplayHooks {
  /** cada tanda de eventos, en el orden en que ocurre */
  onEvents?: (events: GameEvent[]) => void;
  /** justo antes de que un héroe sin IA termine su turno */
  beforeEnd?: (unitId: number) => void;
}

/**
 * Juega un combate entero: IA para enemigos y un jugador sencillo para los héroes
 * (cura a quien lo necesita, rompe pilares, usa primero los hechizos más fuertes y remata).
 */
export function autoplay(s: CombatState, maxTurns = 600, info?: Parameters<typeof runAiTurn>[1], hooks: AutoplayHooks = {}): void {
  const emit = (r: ActionResult | GameEvent[]): void => { const ev = Array.isArray(r) ? r : r.ok ? r.events : null; if (ev) hooks.onEvents?.(ev); };
  if (s.deploy) emit(startCombat(s));
  for (let i = 0; i < maxTurns && !s.over; i++) {
    const u = current(s)!;
    if (u.ai) { emit(runAiTurn(s, info)); continue; }
    for (let n = 0; n < 10 && !s.over && current(s)?.id === u.id; n++) {
      const spells = u.spells.map((sp) => SPELLS[sp.id]!).sort((a, b) => b.ap - a.ap);
      const hurt = s.units.filter((h) => h.team === 'hero' && alive(h) && h.hp < h.maxHp * 0.55).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
      const help = spells.filter((d) => d.heal || (d.shield && !d.dmg)).flatMap((d) => [...hurt, u].map((h) => ({ d, at: d.range[1] === 0 ? u.pos : h.pos })))
        .find(({ d, at }) => hurt.length && !castProblem(s, u, d, at));
      if (help) { emit(cast(s, u.id, help.d.id, help.at)); continue; }
      const foes = s.units.filter((e) => e.team === 'enemy' && alive(e))
        .sort((a, b) => Number(b.ai === 'pillar') - Number(a.ai === 'pillar') || a.hp - b.hp);
      const opt = spells.filter((d) => d.target === 'enemy' && d.dmg)
        .flatMap((d) => (d.range[1] === 0 ? [{ d, at: u.pos }] : foes.map((f) => ({ d, at: f.pos })))).find(({ d, at }) => !castProblem(s, u, d, at));
      if (opt) { emit(cast(s, u.id, opt.d.id, opt.at)); continue; }
      const goal = foes.sort((a, b) => Number(b.ai === 'pillar') - Number(a.ai === 'pillar') || dist(a.pos, u.pos) - dist(b.pos, u.pos))[0];
      if (u.mp > 0 && goal) {
        const reach = reachable(s, u.pos, u.mp);
        const atk = spells.filter((d) => d.target === 'enemy' && d.dmg && d.ap <= u.ap);
        const home = { ...u.pos };
        // mejor casilla: desde la que pueda atacar a alguien; si no, la más cercana al objetivo
        const score = (x: number, y: number): number => {
          u.pos = { x, y };
          const hit = atk.some((d) => foes.some((f) => !castProblem(s, u, d, d.range[1] === 0 ? u.pos : f.pos)));
          u.pos = home;
          return (hit ? 0 : 100) + dist({ x, y }, goal.pos);
        };
        const best = [...reach.cost.keys()].filter((k) => !s.obstacles.includes(k)).map((k) => k.split(',').map(Number) as [number, number])
          .sort((a, b) => score(a[0], a[1]) - score(b[0], b[1]))[0]!;
        if (best[0] !== u.pos.x || best[1] !== u.pos.y) { emit(move(s, u.id, { x: best[0], y: best[1] })); continue; }
      }
      break;
    }
    if (!s.over && current(s)?.id === u.id) { hooks.beforeEnd?.(u.id); emit(endTurn(s, u.id)); }
  }
}

import { leaveNode, metaAction, newRun, type RunState } from '../src/game/run';
/**
 * Fase 1.3: expedición con el ritmo CLÁSICO (15 salas por zona y tiempos anteriores). Para las pruebas de sistemas que
 * dependen de mapas concretos por semilla o de reglas del ritmo anterior; el nuevo ritmo se prueba en ritmo.test.ts.
 */
export const newRunClassic = (...[code, seed, players, opts]: Parameters<typeof newRun>): RunState => newRun(code, seed, players, { ...(opts ?? {}), rhythm: 'classic' });
/** Resuelve una sala especial como lo haría un grupo de bots (abrir cofre, descansar, salir de la forja). */
export function roomStep(run: RunState): RunState {
  if (run.phase !== 'room' || !run.room) return run;
  const r = run.room;
  if (r.kind === 'chest') metaAction(run, run.heroes[0]!.owner, { a: 'room', op: 'open' });
  if (r.kind === 'rest') for (const h of run.heroes) metaAction(run, h.owner, { a: 'room', op: 'rest', idx: 0 });
  leaveNode(run);
  return run;
}

import { arrivalCells, summon } from '../src/core/combat/engine';
/**
 * Q1: en el desgaste el jefe llega en la 3.ª oleada. Para las pruebas que juegan turnos sueltos del jefe,
 * hace entrar ya todas las oleadas pendientes (en casillas válidas) y devuelve el jefe.
 */
export function bringBoss(s: CombatState): ReturnType<typeof current> {
  for (const w of s.waves ?? []) for (const spec of w.units) { const at = arrivalCells(s, 1)[0]; if (at) summon(s, spec, at, []); }
  delete s.waves;
  if (s.encounter) s.encounter.bossIn = true;
  return s.units.find((u) => u.rank === 'boss');
}

import { afterAll, beforeAll } from 'vitest';
import { NARRATIVE_EVENTS } from '../src/content/narrativeEvents';
/**
 * VS.MAP.02.05–08: las pruebas de infraestructura de VS.MAP.02.03/04 se escribieron con el piloto como único
 * acontecimiento. Las aísla del catálogo completo (sólo EVC.001 durante el archivo) y lo restaura al terminar.
 */
export function isolateNarrativeCatalog(): void {
  const catalog = NARRATIVE_EVENTS as Record<string, unknown>;
  const saved: Record<string, unknown> = {};
  beforeAll(() => { for (const id of Object.keys(catalog)) if (id !== 'EVC.001') { saved[id] = catalog[id]; delete catalog[id]; } });
  afterAll(() => { for (const [id, e] of Object.entries(saved)) catalog[id] = e; });
}

import type { NodeKind } from '../src/game/run';
import { chooseNode, heroMaxHp, resolveEvent, runeSkills, vote } from '../src/game/run';
import { activeEvent2, eventControls, narrativePick, settleEvent2 } from '../src/game/events2';
import { relicOfferKey } from '../src/game/relicLoot';
import { compatibleSkills, offerKey2 } from '../src/game/runes2Loot';
import { restUpgrades } from '../src/game/rooms';
import { learnedOf, skillsFull } from '../src/core/classes/redesign';
import { RUNES2 } from '../src/core/runes2';

/** Elige la reliquia inicial de cada héroe (obligatoria antes de la primera sala en las expediciones vigentes). */
export function takeOpening<T extends RunState>(run: T): T {
  for (const h of run.heroes) while (h.relicOffers?.[0]?.source === 'start') {
    const o = h.relicOffers[0], error = metaAction(run, h.owner, { a: 'relic', op: 'take', key: relicOfferKey(o, h.relicOffers.length), id: o.ids[0]! });
    if (error) throw new Error(error);
  }
  return run;
}

/** Entra en una sala del tipo pedido, sin depender de qué tipo de sala da el mapa con esa semilla. */
export function enterNode<T extends RunState>(run: T, kind: NodeKind): T {
  takeOpening(run);
  run.map[run.step] = [kind];
  run.at = -1;
  chooseNode(run, 0);
  return run;
}

/** Resuelve todo lo pendiente fuera del combate: ofertas de cada héroe, acontecimientos (antiguos y nuevos) y salas. */
export function settleChoices(run: RunState): void {
  for (let n = 0; n < 60; n++) {
    let acted = false;
    for (const h of run.heroes) { const e = nextChoice(run, h.owner); if (e === null) acted = true; else if (e !== undefined) throw new Error(`${run.phase}/${run.event?.id ?? run.room?.kind ?? ''}: ${e}`); }
    if (activeEvent2(run) && settleEvent2(run, run.heroes[0]!.owner, run.heroes.map((h) => h.owner))) acted = true;
    if (!acted) break;
  }
  if (run.phase === 'event' && !activeEvent2(run) && !run.event!.result) { for (const h of run.heroes) vote(run, h.owner, 0); resolveEvent(run, run.heroes[0]!.owner); }
}

/** Una elección del héroe: null = hecha, undefined = nada pendiente, texto = la regla que la rechazó. */
function nextChoice(run: RunState, owner: string): string | null | undefined {
  const h = run.heroes.find((x) => x.owner === owner)!;
  const act = (m: Parameters<typeof metaAction>[2]): string | null => metaAction(run, owner, m);
  if (h.relicOffers?.length) { const o = h.relicOffers[0]!; return act({ a: 'relic', op: 'take', key: relicOfferKey(o, h.relicOffers.length), id: o.ids[0]! }); }
  if (h.runeOffers?.length && run.runeSys === 2) {
    const offer = offerKey2(h.runeOffers[0]!, h.runeOffers.length), skills = runeSkills(h);
    for (const [idx, id] of h.runeOffers[0]!.runes.entries()) { const sk = compatibleSkills(h, skills, RUNES2[id]!)[0]; if (sk) return act({ a: 'rune', op: 'apply', idx, spell: sk.id, offer }); }
    return act({ a: 'rune', op: 'skip', offer });
  }
  if (h.evoOffer?.length) return act({ a: 'evolve', idx: 0 });
  if (h.boonOffer) return act({ a: 'boon', idx: 0 });
  if (h.bossOffer) {
    const first = h.bossOffer.findIndex((x) => x.kind !== 'spell'), idx = skillsFull(h) && first >= 0 ? first : 0, o = h.bossOffer[idx]!;
    return act({ a: 'bossreward', idx, ...(o.kind === 'spell' && (o.swap || skillsFull(h)) ? { replace: learnedOf(h)[0]! } : {}) });
  }
  const ev = activeEvent2(run);
  if (ev) {
    const p = ev.state.participants.find((x) => x.owner === owner), instance = ev.state.instance;
    if (!p) return undefined;
    if (p.receipt) return p.receipt.continued ? undefined : act({ a: 'event2', instance, op: 'continue', option: p.receipt.id });
    const pick = narrativePick(run, owner)?.options.find((x) => !x.disabled);
    if (pick) return act({ a: 'event2', instance, op: 'pick', option: pick.id });
    const c = eventControls(run, owner).filter((x) => !x.reason), pay = c.find((x) => x.op === 'pay' || x.op === 'pass');
    if (!c.length || p.contribution || (p.vote && !pay)) return undefined;
    const go = p.vote ? pay! : c[0]!;
    return act({ a: 'event2', instance, op: go.op, option: go.id });
  }
  if (run.phase === 'room' && run.room?.kind === 'rest' && run.room.picks[owner] === undefined) {
    const up = run.mapV === 1 ? restUpgrades(h)[0] : undefined;
    return act(up && h.hp / heroMaxHp(h) > 0.7 ? { a: 'room', op: 'rest', idx: 2, spell: up.spell, up: up.up } : { a: 'room', op: 'rest', idx: 0 });
  }
  return undefined;
}
