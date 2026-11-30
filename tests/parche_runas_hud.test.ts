// Parche «runas y otros fixes»: ecos que se ven como el lanzamiento, frecuencia de runas, Sala de los Pactos y Santuario.
import { describe, expect, it } from 'vitest';
import { SPELLS } from '../src/core/classes/spells';
import { createCombat } from '../src/core/combat/engine';
import { runEchoes } from '../src/core/combat/runefx';
import type { GameEvent } from '../src/core/state';
import { enterRoom, roomDone } from '../src/game/rooms';
import { advanceZone, chooseNode, finishFight, heroSpec, leaveNode, metaAction, pendingOf, runeKindOf } from '../src/game/run';
import { newRunClassic } from './helpers';

const P = [{ owner: 'a', name: 'A', cls: 'zorro' as const, routes: ['base'] }];

describe('ecos rúnicos: la réplica se anima como el lanzamiento', () => {
  it('cada eco emite un lanzamiento marcado como eco antes de su daño', () => {
    const run = newRunClassic('ECO', 1, P);
    const h = run.heroes[0]!;
    const st = createCombat({ seed: 1, w: 8, h: 5, obstacles: [], units: [heroSpec(h, { x: 1, y: 1 })] }).state;
    const me = st.units[0]!;
    const foe = { ...me, id: 99, team: 'enemy' as const, owner: null, name: 'Muñeco', pos: { x: 3, y: 1 }, hp: 50, maxHp: 50, statuses: {}, runeEchoes: undefined };
    st.units.push(foe);
    const spell = Object.values(SPELLS).find((d) => d.dmg && !d.area)!;
    me.runeEchoes = [{ spell: spell.id, at: { ...foe.pos }, pct: 0.5 }];
    const ev: GameEvent[] = [];
    const ctx = { hurt: (_s: unknown, u: { hp: number }, raw: number, e: GameEvent[]) => { const d = Math.round(raw); u.hp -= d; e.push({ t: 'damage', unit: 99, amount: d } as GameEvent); return d; }, addStatus: () => {}, heal: () => 0 };
    runEchoes(st, me, () => spell, () => 0, (a) => a, ctx as never, ev);
    const cast = ev.findIndex((e) => e.t === 'cast');
    expect(cast).toBeGreaterThanOrEqual(0);
    expect(ev[cast]).toMatchObject({ t: 'cast', unit: me.id, spell: spell.id, echo: true });
    expect(ev.findIndex((e) => e.t === 'damage')).toBeGreaterThan(cast);
    // no se vuelven a programar
    expect(me.runeEchoes).toBeUndefined();
  });
});

describe('las runas solo salen de élites, jefes y la runa inicial', () => {
  /** Gana un combate del tipo indicado y devuelve las ofertas de runa que ha dejado. */
  const winAs = (kind: 'combat' | 'elite' | 'boss', seed: number) => {
    const run = newRunClassic('RUNAS', seed, P);
    run.kind = kind;
    const h = run.heroes[0]!;
    h.runeOffers = [];
    run.combat = createCombat({ seed: 1, w: 8, h: 5, obstacles: [], units: [heroSpec(h, { x: 1, y: 1 })] }).state;
    run.combat.over = 'win';
    run.phase = 'combat';
    finishFight(run);
    return h.runeOffers!;
  };

  it('un élite siempre deja su runa, en cualquier semilla', () => {
    for (const seed of [1, 7, 13, 42, 99]) expect(winAs('elite', seed).some((o) => o.src === 'elite')).toBe(true);
  });

  it('un jefe de zona siempre deja su runa', () => {
    for (const seed of [2, 8, 21]) expect(winAs('boss', seed).some((o) => o.src === 'boss')).toBe(true);
  });

  it('un combate normal no deja ninguna runa, en ninguna semilla', () => {
    for (const seed of [1, 5, 11, 30, 77]) expect(winAs('combat', seed)).toHaveLength(0);
  });

  it('una emboscada cuenta como élite y por tanto sí deja runa', () => {
    expect(runeKindOf({ kind: 'combat', ambush: true, zone: 0, abyss: false })).toBe('elite');
  });

  it('la expedición arranca con una oferta de runa inicial', () => {
    const run = newRunClassic('INICIO', 5, P);
    expect(run.heroes[0]!.runeOffers!.some((o) => o.src === 'start')).toBe(true);
  });
});

describe('el mercader no vende runas', () => {
  /** Fuerza la visita a la tienda poniendo un nodo de comerciante en la fila actual del mapa. */
  const visitShop = (seed: number) => {
    const run = newRunClassic('TIENDA', seed, P);
    run.heroes[0]!.gold = 9999;
    run.phase = 'map';
    run.map[run.step] = run.map[run.step]!.map(() => 'shop' as const);
    chooseNode(run, 0);
    return run;
  };

  it('ninguna visita pone runas ni reliquias a la venta', () => {
    for (const seed of [1, 4, 9, 16, 25, 36]) {
      const run = visitShop(seed);
      expect(run.phase).toBe('shop');
      expect(run.shop).not.toBeNull();
      expect(run.shop!.some((sl) => sl.rune)).toBe(false);
      expect(run.shop!.some((sl) => sl.relic)).toBe(false);
    }
  });

  it('sigue vendiendo equipo y consumibles', () => {
    const run = visitShop(3);
    expect(run.shop!.filter((sl) => sl.item).length).toBeGreaterThan(0);
    expect(run.shop!.some((sl) => sl.consumable)).toBe(true);
  });
});

describe('Sala de los Pactos', () => {
  const beatBoss = (seed: number) => {
    const run = newRunClassic('PACTO', seed, P); run.kind = 'boss';
    const h = run.heroes[0]!;
    run.combat = createCombat({ seed: 1, w: 8, h: 5, obstacles: [], units: [heroSpec(h, { x: 1, y: 1 })] }).state; run.combat.over = 'win'; run.phase = 'combat';
    finishFight(run);
    return { run, h };
  };
  it('tras el jefe: runa sí, bendición no; al descender, la sala ofrece la bendición sin contar como paso del mapa', () => {
    const { run, h } = beatBoss(4);
    expect(h.boonOffer).toBeNull();
    expect(run.zoneClear).toBe(true);
    h.runeOffers = [];
    leaveNode(run); // descenso
    expect(run.zone).toBe(1);
    expect(run.phase).toBe('room');
    expect(run.room?.kind).toBe('blessing');
    expect(pendingOf(run, h)).toContain('bendición');
    const offered = h.boonOffer!.spells;
    expect(offered).toHaveLength(3);
    expect(metaAction(run, 'a', { a: 'boon', idx: 0 })).toBeNull();
    expect(h.boons).toContain(offered[0]);
    expect(roomDone(run)).toBe(true);
    leaveNode(run);
    expect(run.step).toBe(0);
    expect(run.room).toBeNull();
    expect(['map', 'event']).toContain(run.phase);
  });
  it('es idempotente: descender dos veces no da dos bendiciones', () => {
    const { run, h } = beatBoss(7);
    h.runeOffers = [];
    advanceZone(run);
    const first = h.boonOffer;
    advanceZone(run); // sin zoneClear ya no hace nada
    expect(run.zone).toBe(1);
    expect(h.boonOffer).toBe(first);
  });
});

describe('Santuario', () => {
  it('una runa pendiente bloquea la salida hasta elegirla o renunciar (y la sala la muestra)', () => {
    const run = newRunClassic('SANT', 2, P);
    const h = run.heroes[0]!;
    h.runeOffers = [{ src: 'shrine', runes: ['espora'] }];
    h.bossOffer = null; h.boonOffer = null;
    enterRoom(run, 'shrine');
    expect(pendingOf(run, h)).toContain('runa');
    expect(metaAction(run, 'a', { a: 'rune', op: 'skip' })).toBeNull();
    expect(pendingOf(run, h)).toHaveLength(0);
  });
});
