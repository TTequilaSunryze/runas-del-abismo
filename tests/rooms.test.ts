import { describe, expect, it } from 'vitest';
import { CURSES, HEAT_OVERLOAD, PACTS } from '../src/content/pacts';
import { makeActMap } from '../src/game/map';
import { availableNodes, heroSpec, migrateRun, upgradeChoices, leaveNode, metaAction, newRun, type NodeKind, type RunState } from '../src/game/run';
import { enterRoom, recalStats } from '../src/game/rooms';
import { enterNode, roomStep, newRunClassic } from './helpers';

const P = [{ owner: 'a', name: 'A', cls: 'barbaro' as const, routes: [] }, { owner: 'b', name: 'B', cls: 'zorro' as const, routes: [] }];

function into(run: RunState, kind: NodeKind): void {
  enterNode(run, kind);
  // un Tesoro puede ser cofre o santuario: para probar el cofre, se fuerza
  if (kind === 'treasure' && run.room?.kind !== 'chest') { for (const h of run.heroes) h.bossOffer = null; enterRoom(run, 'chest'); }
}

describe('salas especiales v14', () => {
  it('hay al menos 10 pactos y 5 maldiciones', () => {
    expect(PACTS.length).toBeGreaterThanOrEqual(10);
    expect(CURSES.length).toBeGreaterThanOrEqual(5);
  });
  it('ritmo clásico: la Forja del Abismo sale detrás de un «?» (como mucho una por zona) y el Tesoro es cofre o santuario', () => {
    for (let seed = 1; seed < 40; seed++) expect(makeActMap({ rng: seed * 31 }).layers.flat()).not.toContain('forge');
    const seen = { forge: 0, chest: 0, shrine: 0 };
    for (let seed = 1; seed < 120; seed++) {
      const fresh = (): RunState => newRunClassic('T', seed, P);
      const run = enterNode(fresh(), 'event');
      if (run.room?.kind === 'forge') { seen.forge++; expect(run.flags).toContain(`forja_z${run.zone}`); }
      const r2 = enterNode(fresh(), 'treasure');
      if (r2.room?.kind === 'chest') seen.chest++; else if (r2.room?.kind === 'shrine') seen.shrine++;
    }
    expect(seen.forge).toBeGreaterThan(3);
    expect(seen.chest).toBeGreaterThan(20);
    expect(seen.shrine).toBeGreaterThan(20);
  });
  it('mapa oficial: la Forja sale en el mapa o detrás de un «?», y no hay salas del tesoro', () => {
    let marked = 0, hidden = 0;
    for (let seed = 1; seed < 120; seed++) {
      const run = newRun('T', seed, P);
      expect(run.map.flat()).not.toContain('treasure');
      marked += Number(run.map.flat().includes('forge'));
      enterNode(run, 'event');
      expect(run.room?.kind).not.toBe('chest');
      if (run.room?.kind === 'forge') hidden++;
    }
    expect(marked).toBeGreaterThan(20);
    expect(hidden).toBeGreaterThan(0);
  });
  it('las expediciones nuevas empiezan en el mapa, también en clásico y diario', () => {
    for (const opts of [{}, { rhythm: 'classic' as const }, { daily: '2026-11-30' }, { daily: '2026-12-01' }]) {
      const run = newRun('T', 4, P, opts);
      expect(run).toMatchObject({ phase: 'map', step: 0, at: -1, trail: [], pactless: 1 });
      expect(run.map.flat()).not.toContain('altar');
      expect(availableNodes(run)).toEqual(run.map[0]!.map((_, i) => i));
      expect(run.pact).toBeUndefined();
    }
  });
  it('reanuda altares históricos sin volver a tirar el mapa ni aplicar bonos', () => {
    for (const pact of [undefined, 'sangre']) {
      const run = newRun('T', 4, P);
      delete run.pactless;
      const exits = availableNodes(run);
      run.map.unshift(['altar']);
      run.links.unshift([exits]);
      run.at = 0;
      run.trail = [0];
      run.phase = 'room';
      run.room = { kind: 'altar', pacts: ['sangre', 'hierro'], votes: { a: 0 } };
      run.pact = pact;
      if (pact) run.heroes[0]!.boon.power = 3;
      const { rng, heroes, links } = structuredClone(run);
      expect(migrateRun(run)).toBe(true);
      expect(run).toMatchObject({ phase: 'map', step: 1, room: null, rng, links, pact });
      expect(run.heroes).toEqual(heroes);
      expect(availableNodes(run)).toEqual(exits);
      expect(migrateRun(run)).toBe(false);
    }
  });
  it('forja: recalibrar, desguazar, templar y el calor endurece el siguiente combate', () => {
    const run = roomStep(newRun('T', 4, P));
    into(run, 'forge');
    expect(run.phase).toBe('room');
    const h = run.heroes[0]!;
    h.gold = 500;
    h.bag.push({ slot: 'arma', name: 'Hoja del Oso', rarity: 1, stats: { hp: 8, crit: 4 }, affixes: [{ kind: 'prefix', id: 'prefix_crit', name: 'Letal', stat: 'crit', value: 4 }, { kind: 'suffix', id: 'suffix_hp', name: 'del Oso', stat: 'hp', value: 8 }] });
    h.bag.push({ slot: 'botas', name: 'Botas', rarity: 3, stats: { mp: 1 } });
    expect(recalStats(h, h.bag[0]!)).toContain('powerPhys');
    expect(metaAction(run, 'a', { a: 'room', op: 'recal', ref: 'b:0', affix: 1, stat: 'powerPhys' })).toBeNull();
    expect(h.bag[0]!.stats.hp).toBeUndefined();
    expect(h.bag[0]!.stats.powerPhys).toBeGreaterThan(0);
    expect(h.gold).toBe(470);
    expect(metaAction(run, 'a', { a: 'room', op: 'scrap', idx: 1 })).toBeNull();
    expect(h.escofinas).toBe(5);
    const spell = heroSpec(h).spells.map((x) => x.id).find((id) => upgradeChoices(h, id).length)!;
    const up = upgradeChoices(h, spell)[0]!;
    expect(metaAction(run, 'a', { a: 'room', op: 'hone', spell, up })).toBeNull();
    expect(h.ups[spell]).toContain(up);
    expect(h.escofinas).toBe(2);
    expect(metaAction(run, 'a', { a: 'room', op: 'hone', spell, up })).toBeTruthy();
    expect((run.room as { heat: number }).heat).toBeGreaterThan(0);
    (run.room as { heat: number }).heat = HEAT_OVERLOAD - 1;
    expect(metaAction(run, 'b', { a: 'room', op: 'recal', ref: 'b:0', affix: 0, stat: 'initiative' })).not.toBeNull(); // b no tiene ese objeto
    metaAction(run, 'a', { a: 'room', op: 'recal', ref: 'b:0', affix: 0, stat: 'initiative' });
    expect(run.overload).toBe('overload');
    leaveNode(run);
    into(run, 'combat');
    const foes = run.combat!.units.filter((u) => u.team === 'enemy');
    expect(foes.every((u) => u.traits?.includes('ignifugo') && u.traits?.includes('pavesa'))).toBe(true);
  });
  it('cofre: siempre informa del resultado, sea botín o maldición', () => {
    let cursed = 0, loot = 0;
    for (let seed = 1; seed < 40; seed++) {
      const run = roomStep(newRun('T', seed, P));
      into(run, 'treasure');
      expect(run.room?.kind).toBe('chest');
      leaveNode(run);
      expect(run.phase).toBe('room');
      metaAction(run, 'a', { a: 'room', op: 'open' });
      const r = run.room!;
      if (r.kind !== 'chest') throw new Error();
      expect(r.opened).toBe(true);
      if (r.cursed) cursed++; else { loot++; expect(r.lines!.length).toBeGreaterThan(0); }
      leaveNode(run);
      expect(run.phase).toBe('map');
    }
    expect(cursed).toBeGreaterThan(0);
    expect(loot).toBeGreaterThan(cursed);
  });
  it('descanso: cada uno elige descansar o meditar', () => {
    const run = roomStep(newRun('T', 4, P));
    run.heroes[0]!.hp = 10;
    into(run, 'rest');
    expect(run.room?.kind).toBe('rest');
    metaAction(run, 'a', { a: 'room', op: 'rest', idx: 0 });
    metaAction(run, 'b', { a: 'room', op: 'rest', idx: 1 });
    expect(run.heroes[0]!.hp).toBeGreaterThan(10);
    expect(run.heroes[1]!.escofinas).toBe(2);
    leaveNode(run);
    expect(run.phase).toBe('map');
  });
});

import { mapChoice } from '../src/game/run';
describe('votación del camino', () => {
  it('gana la más votada; en empate, la del anfitrión', () => {
    const run = roomStep(newRunClassic('T', 4, [...P, { owner: 'c', name: 'C', cls: 'esferas' as const, routes: [] }]));
    // primero cada uno elige su runa inicial
    for (const h of run.heroes) expect(metaAction(run, h.owner, { a: 'rune', op: 'take', idx: 0 })).toBeNull();
    const av = availableNodes(run);
    expect(mapChoice(run, 'a')).toBe(-1);
    expect(metaAction(run, 'b', { a: 'mapvote', idx: av[1]! })).toBeNull();
    expect(metaAction(run, 'a', { a: 'mapvote', idx: av[0]! })).toBeNull();
    expect(mapChoice(run, 'a')).toBe(av[0]);
    metaAction(run, 'c', { a: 'mapvote', idx: av[1]! });
    expect(mapChoice(run, 'a')).toBe(av[1]);
    expect(run.ready.b).toBe(run.stamp);
  });
});
