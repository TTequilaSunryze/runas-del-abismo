// VS.MAP.02.05–08: comprobaciones mínimas del catálogo completo de las Catacumbas y de sus mecánicas reutilizables.
import { describe, expect, it } from 'vitest';
import { NARRATIVE_EVENTS, type NarrativeEvent } from '../src/content/narrativeEvents';
import { CATACOMB_CHAINS, chainCanAppear } from '../src/game/narrativeChains';
import { decideEvent, narrativeControls, narrativePick, openEvent, settleEvent2, type EventDecision } from '../src/game/events2';
import { addLink, applyEventCombatFx, applyFx, linkCandidates, makeTreasure, reveal, revealable, settleEventFx, treasureCandidates } from '../src/game/eventEffects';
import { buildFight, finishFight, heroMaxHp, leaveNode, newRun, type RunState } from '../src/game/run';
import { expeditionNodeId } from '../src/game/expeditionMap';
import { EVENT_SCENES } from '../src/render/eventScenes';
import { createCombat } from '../src/core/combat/engine';
import { eventLethal } from '../src/core/combat/eventMechanics';
import { PLAYABLE } from '../src/core/classes/classes';
import type { ClassId } from '../src/core/state';

const all = Object.values(NARRATIVE_EVENTS) as NarrativeEvent[];
const continuations = new Set<string>(Object.values(CATACOMB_CHAINS));
const independent = all.filter((e) => !e.internal && !continuations.has(e.id));

function at(classes: ClassId[], id: string): RunState {
  const run = newRun('PRUEBA', 4242, classes.map((cls, i) => ({ owner: 'p' + i, name: 'H' + i, cls, routes: ['base'] })));
  for (const h of run.heroes) { h.relicOffers = []; h.runeOffers = []; h.gold = 300; h.escofinas = 20; h.bag2.c_vida = 2; }
  run.step = 1; run.at = run.trail[0] ?? 0; run.trail = [run.at];
  const index = run.map[run.step]!.findIndex((k) => k === 'event');
  run.at = index >= 0 ? index : 0; run.trail[1] = run.at;
  if (continuations.has(id)) {
    const origin = Object.entries(CATACOMB_CHAINS).find(([, c]) => c === id)![0] as keyof typeof CATACOMB_CHAINS;
    const def = NARRATIVE_EVENTS[id]!;
    (run.narrativeChains ??= []).push({ id: origin, origin, title: origin, continuation: id, zone: 0, rarity: def.rarity, originInstance: 'x',
      reserved: { id: expeditionNodeId(0, run.step, run.at), depth: run.step, index: run.at }, mode: def.mode === 'individual' ? 'individual' : 'group', status: 'active',
      accepted: Object.fromEntries(run.heroes.map((h) => [h.owner, { decision: 'hierro', result: '', receipt: { id: '', outcome: '', consequences: [] }, hint: 'h', lostText: 'l' }])) });
  }
  run.phase = 'event'; run.event = openEvent(run, id);
  return run;
}
const act = (run: RunState, op: EventDecision['op'], option: string): EventDecision => ({ a: 'event2', instance: run.event!.v2!.instance, op, option });

/** Recorre una decisión completa con el motor real: elegir (y seleccionar), continuar y salir de la sala. */
function play(run: RunState, option: string): void {
  const def = NARRATIVE_EVENTS[run.event!.id]!;
  const owners = run.event!.v2!.participants.map((p) => p.owner);
  for (const owner of owners) {
    if (def.mode === 'individual') {
      expect(decideEvent(run, owner, act(run, 'choose', option))).toBeNull();
      for (let i = 0; i < 3; i++) { const pick = narrativePick(run, owner); if (!pick) break; decideEvent(run, owner, act(run, 'pick', pick.options.find((o) => !o.disabled)!.id)); }
    } else expect(decideEvent(run, owner, act(run, 'vote', option))).toBeNull();
  }
  settleEvent2(run, 'p0', owners);
  for (const owner of owners) { const c = narrativeControls(run, owner).find((x) => x.op === 'pay'); if (c) decideEvent(run, owner, act(run, 'pay', c.id)); }
  settleEvent2(run, 'p0', owners, true);
  for (const p of run.event!.v2!.participants) { expect(p.receipt).toBeDefined(); decideEvent(run, p.owner, act(run, 'continue', p.receipt!.id)); }
  expect(settleEvent2(run, 'p0', owners)).toBe(true);
  leaveNode(run);
}

describe('VS.MAP.02.05–08 · catálogo de las Catacumbas', () => {
  it('registra 50 acontecimientos y 5 continuaciones con sus 55 ilustraciones', () => {
    expect(independent).toHaveLength(50);
    expect(all.filter((e) => continuations.has(e.id))).toHaveLength(5);
    const count = (r: string) => independent.filter((e) => e.rarity === r).length;
    expect([count('common'), count('rare'), count('legendary')]).toEqual([30, 15, 5]);
    for (const e of all) { expect(e.zone).toBe(0); expect(EVENT_SCENES[e.sceneId], e.id).toBeDefined(); }
    for (const e of all.filter((x) => !x.internal)) expect(e.sceneId).toBe(e.id);
  });

  for (const e of all.filter((x) => !x.internal)) it(`${e.id}: cada decisión disponible se resuelve con el motor real`, () => {
    const classes: ClassId[] = e.mode === 'individual' ? ['arquitecto'] : ['arquitecto', 'carcelero'];
    for (const option of e.options) {
      const run = at(classes, e.id);
      if (narrativeControls(run, 'p0').find((c) => c.id === option.id)?.disabled) continue;
      play(run, option.id);
      expect(['map', 'combat']).toContain(run.phase);
      if (run.phase === 'combat') { run.combat!.over = 'win'; finishFight(run); expect(['map', 'event']).toContain(run.phase); }
    }
  });

  it('las cinco historias pueden aparecer cuando existe una sala desconocida posterior', () => {
    for (const id of Object.keys(CATACOMB_CHAINS)) {
      let ok = false;
      for (let seed = 1; seed < 400 && !ok; seed++) {
        const run = newRun('CADENA', seed, [{ owner: 'p0', name: 'H', cls: 'arquero', routes: ['base'] }]);
        run.step = 0; run.at = 0; run.trail = [0];
        ok = chainCanAppear(run, id);
      }
      expect(ok, id).toBe(true);
    }
  });
});

describe('VS.MAP.02.08 · mecánicas reutilizables', () => {
  it('el daño porcentual usa la vida máxima y nunca mata; la decisión no se repite', () => {
    const run = at(['pistolero'], 'EVC.026');
    const h = run.heroes[0]!, max = heroMaxHp(h);
    h.hp = max;
    play(run, 'espada');
    expect(h.hp).toBe(max - Math.ceil(max * 0.1));
    applyFx(run, h, { kind: 'hurt', fraction: 5 }, { notes: [], src: 't' });
    expect(h.hp).toBe(1);
  });

  it('efectos temporales: se aplican al combate y se descuentan una sola vez por combate', () => {
    const run = newRun('TEMP', 7, [{ owner: 'p0', name: 'H', cls: 'barbaro', routes: ['base'] }]);
    const h = run.heroes[0]!;
    for (const fx of [{ stat: 'power', amount: 2 }, { stat: 'shield', amount: 5 }, { stat: 'ap1', amount: -1 }] as const)
      applyFx(run, h, { kind: 'temp', ...fx, fights: 2 }, { notes: [], src: 't' });
    const u = { power: 0, armor: 0, shield: 0, apMod: 0, mpMod: 0 };
    applyEventCombatFx(h, u);
    expect(u).toMatchObject({ power: 2, shield: 5, apMod: -1 });
    settleEventFx(run, h, [], 30); settleEventFx(run, h, [], 30);
    expect(h.eventFx!.every((t) => t.fights === 1)).toBe(true);
    const setup = buildFight(run);
    expect(setup.units.find((x) => x.owner === 'p0')!.shield).toBeGreaterThanOrEqual(5);
  });

  it('resurrección automática: una sola vez y antes de la derrota', () => {
    const run = newRun('REV', 9, [{ owner: 'p0', name: 'H', cls: 'arquero', routes: ['base'] }]);
    run.heroes[0]!.eventTriggers = ['revive'];
    const c = createCombat(buildFight(run)).state;
    const u = c.units.find((x) => x.owner === 'p0')!;
    expect(eventLethal(c, u, u.hp + 50, [])).toBe(0);
    expect(u.hp).toBe(Math.ceil(u.maxHp * 0.3));
    expect(eventLethal(c, u, u.hp + 50, [])).toBe(u.hp + 50);
  });

  it('selector integrado persistente: la elección sobrevive a la recarga y no puede cambiarse', () => {
    const run = at(['zorro'], 'EVC.016');
    const h = run.heroes[0]!;
    h.relics = ['C01'];
    expect(decideEvent(run, 'p0', act(run, 'choose', 'reliquia'))).toBeNull();
    const saved: RunState = JSON.parse(JSON.stringify(run));
    expect(decideEvent(saved, 'p0', act(saved, 'choose', 'sangre'))).not.toBeNull();
    expect(narrativePick(saved, 'p0')!.options.map((o) => o.id)).toEqual(['C01']);
    expect(decideEvent(saved, 'p0', act(saved, 'pick', 'C01'))).toBeNull();
    const after = saved.heroes[0]!.relics;
    expect(after).not.toContain('C01');
    expect(after).toHaveLength(1);
    expect(decideEvent(saved, 'p0', act(saved, 'pick', 'C01'))).not.toBeNull();
  });

  it('colectivo: la tirada se resuelve una vez y un combate especial no añade salas', () => {
    const run = at(['arquero', 'zorro'], 'EVC.025');
    const step = run.step;
    play(run, 'robar');
    expect(run.phase).toBe('combat');
    expect(run.eventFight?.source).toBe('EVC.025');
    const relics = run.heroes.map((h) => h.relics.length);
    run.combat!.over = 'win'; finishFight(run);
    expect(run.step).toBe(step + 1);
    expect(run.heroes.map((h) => h.relics.length)).toEqual(relics.map((n) => n + 1));
    expect(run.eventFight).toBeUndefined();
  });

  it('mapa: pasadizos válidos, tesoros sólo en combates y revelación sin reservas', () => {
    const run = newRun('MAPA', 21, [{ owner: 'p0', name: 'H', cls: 'arquero', routes: ['base'] }]);
    run.step = 0; run.at = 0;
    const links = linkCandidates(run).length;
    if (links) { expect(addLink(run)).toBe(true); expect(linkCandidates(run)).toHaveLength(links - 1); }
    const before = treasureCandidates(run).length;
    if (before) { makeTreasure(run); expect(treasureCandidates(run)).toHaveLength(before - 1); }
    const open = revealable(run);
    if (open.length) {
      (run.narrativeChains ??= []).push({ status: 'active', reserved: { id: open[0]!.id } } as never);
      reveal(run, 3);
      expect(run.mapRevealed?.[open[0]!.id]).toBeUndefined();
    }
  });

  it('los ocho héroes pueden recibir cualquier recompensa sin errores', () => {
    for (const cls of PLAYABLE) {
      const run = at([cls], 'EVL.005');
      const h = run.heroes[0]!;
      for (const fx of [{ kind: 'relic', rarity: 'legendary' }, { kind: 'rune', rarity: 'rare', choices: 3 }, { kind: 'learn', choices: 3 }, { kind: 'upgrade', count: 2 }, { kind: 'upgrade', random: true, levels: 'max' }] as const)
        applyFx(run, h, fx, { notes: [], src: 't' });
      expect(h.relics.length).toBeGreaterThan(0);
    }
  });
});
