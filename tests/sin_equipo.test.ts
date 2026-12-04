// Fase 2.0: expediciones sin equipamiento tradicional (armas, armaduras y accesorios).
import { describe, expect, it } from 'vitest';
import { createCombat } from '../src/core/combat/engine';
import { RUNES2 } from '../src/core/runes2';
import { COMMON_EVENTS } from '../src/content/commonEvents';
import { SPECIAL_EVENTS } from '../src/content/specialEvents';
import { ZONES } from '../src/content/zones';
import { enterRoom, roomAction } from '../src/game/rooms';
import {
  buildFight, chooseNode, finishFight, gearless, giveItem, giveReward, heroSpec, loadable, metaAction, newRun, newTraining, pendingOf, rewardHint, statBreakdown,
  type HeroSave, type RunState,
} from '../src/game/run';
import { newRunClassic } from './helpers';

const two = [{ owner: 'h', name: 'Ana', cls: 'zorro' as const, routes: ['base'] }, { owner: 'c', name: 'Bea', cls: 'barbaro' as const, routes: ['base'] }];
const noItems = (h: HeroSave): boolean => Object.keys(h.equip).length === 0 && h.bag.length === 0;
function winFight(run: RunState, kind: 'combat' | 'elite' | 'boss' = 'combat'): void {
  run.kind = kind; run.omen = null;
  run.combat = createCombat(buildFight(run)).state;
  run.phase = 'combat';
  run.combat.over = 'win';
  finishFight(run);
  // resuelve lo pendiente como lo haría un jugador (runa y mejora: la primera opción)
  for (const h of run.heroes) {
    h.runeOffers = [];
    if (h.bossOffer) expect(metaAction(run, h.owner, { a: 'bossreward', idx: 0 })).toBeNull();
  }
}
/** Lleva la partida a una sala de un tipo (sin pasar por el camino del mapa). */
function enterNode(run: RunState, kind: string): boolean {
  const l = run.map.findIndex((row) => row.includes(kind as never));
  if (l < 0) return false;
  run.step = l; run.at = -1; run.phase = 'map';
  for(const h of run.heroes)h.relicOffers=[];
  chooseNode(run, run.map[l]!.indexOf(kind as never));
  return true;
}

describe('expediciones nuevas sin equipamiento', () => {
  it('las nuevas no usan equipo; las clásicas (partidas anteriores) sí', () => {
    expect(gearless(newRun('N', 1, two))).toBe(true);
    expect(gearless(newRunClassic('N', 1, two))).toBe(false);
    // también en el laboratorio y en los diarios con el ritmo nuevo
    expect(gearless(newTraining('L', 1, 'h', 'h', 'zorro', { heroes: ['zorro'], level: 1, zone: 0, asc: 0, gear: 3, depth: 0 }))).toBe(true);
    expect(gearless(newRun('D', 1, two, { daily: '2026-11-30' }))).toBe(false);
  });

  it('una expedición nueva no genera equipo en combates, élites ni jefes, y el botín se cobra en oro', () => {
    const run = newRun('G', 5, two);
    let goldLoot = 0;
    for (const kind of ['combat', 'combat', 'elite', 'combat', 'boss'] as const) {
      winFight(run, kind);
      goldLoot += run.report!.loot.filter((l) => l.icon === '💰').length;
      expect(run.report!.items).toEqual([]);
      if (run.zoneClear) delete run.zoneClear;
      run.phase = 'map';
    }
    expect(goldLoot).toBeGreaterThan(0);
    for (const h of run.heroes) expect(noItems(h)).toBe(true);
    expect(run.stash ?? []).toEqual([]);
  });

  it('las estadísticas no reciben bonificaciones de equipo', () => {
    const run = newRun('S', 6, two);
    for (let i = 0; i < 3; i++) { winFight(run); run.phase = 'map'; }
    for (const h of run.heroes) {
      const equipPart = statBreakdown(h).flatMap((r) => r.parts).filter(([name]) => /equipo/i.test(name));
      expect(equipPart.every(([, v]) => v === 0)).toBe(true);
      // lo que da el equipo en heroSpec es la suma de h.equip: vacía
      expect(Object.values(h.equip)).toEqual([]);
      expect(heroSpec(h).maxHp).toBeGreaterThan(0);
    }
  });

  it('las acciones de equipo se rechazan sin romper nada', () => {
    const run = newRun('A', 7, two);
    for (const a of [{ a: 'equip', idx: 0 }, { a: 'unequip', slot: 'arma' }, { a: 'sell', idx: 0 }, { a: 'pick', idx: 0 }, { a: 'stash', idx: 0, op: 'bag' }, { a: 'give', idx: 0, to: 'c' }, { a: 'drop', idx: 0 }] as const) {
      expect(metaAction(run, 'h', a as never)).toBe('Esta expedición no usa equipamiento');
    }
    // lo demás sigue funcionando (con la runa inicial ya elegida)
    run.heroes[0]!.runeOffers = [];
    run.heroes[0]!.relicOffers = [];
    expect(metaAction(run, 'h', { a: 'ready' })).toBeNull();
  });
});

describe('recompensas, tiendas, tesoros y eventos', () => {
  it('giveReward sustituye el objeto por consumible, runa o runa rara; con equipamiento da el objeto', () => {
    const run = newRun('R', 8, two), h = run.heroes[0]!;
    const runes0 = h.runeOffers?.length ?? 0, cons0 = Object.values(h.bag2).reduce((a, b) => a + b, 0);
    giveReward(run, h, 'combat');
    expect(Object.values(h.bag2).reduce((a, b) => a + b, 0)).toBe(cons0 + 1);
    giveReward(run, h, 'combat', 1);
    expect(h.runeOffers!.length).toBe(runes0 + 1);
    giveReward(run, h, 'boss', 2);
    expect(h.runeOffers!.length).toBe(runes0 + 2);
    // Fase 3.0: runas del 2.0; «rara» = rara o legendaria
    expect(h.runeOffers!.at(-1)!.runes.every((id) => RUNES2[id]!.rarity !== 'common')).toBe(true);
    expect(noItems(h)).toBe(true);
    // lleno de consumibles: oro
    for (const id of Object.keys(h.bag2)) h.bag2[id] = 99;
    const g = h.gold;
    expect(giveReward(run, h, 'combat').name).toMatch(/oro/);
    expect(h.gold).toBeGreaterThan(g);
    // partida anterior: el objeto de siempre
    const old = newRunClassic('R', 8, two);
    giveReward(old, old.heroes[0]!, 'combat');
    expect(Object.keys(old.heroes[0]!.equip).length + old.heroes[0]!.bag.length).toBe(1);
  });

  it('la tienda vende runas, una mejora por jugador y consumibles; nada de equipo', () => {
    let run: RunState | null = null;
    for (let seed = 1; seed < 40 && !run; seed++) { const r = newRun('T', seed, two); if (enterNode(r, 'shop')) run = r; }
    expect(run?.phase).toBe('shop');
    const shop = run!.shop!;
    expect(shop.some((sl) => sl.item)).toBe(false);
    const runes = shop.filter((sl) => sl.rune), up = shop.findIndex((sl) => sl.upgrade);
    expect(runes).toHaveLength(3);
    expect(runes.every((sl) => RUNES2[sl.rune!] && sl.price > 0)).toBe(true);
    expect(up).toBeGreaterThanOrEqual(0);
    expect(shop.filter((sl) => sl.consumable).length).toBeGreaterThan(0);
    for (const h of run!.heroes) h.gold = 1000;
    // comprar una runa: oferta de runa y se agota
    const ri = shop.findIndex((sl) => sl.rune), [a, b] = run!.heroes as [HeroSave, HeroSave];
    expect(metaAction(run!, a.owner, { a: 'buy', idx: ri })).toBeNull();
    expect(a.runeOffers!.at(-1)!.runes).toEqual([shop[ri]!.rune]);
    expect(metaAction(run!, b.owner, { a: 'buy', idx: ri })).toBe('Ya no está a la venta');
    // la mejora: una por jugador, con dos opciones (o las que queden)
    expect(metaAction(run!, a.owner, { a: 'buy', idx: up })).toBeNull();
    expect(a.bossOffer!.length).toBeGreaterThan(0);
    expect(a.bossOffer!.every((o) => o.kind === 'up' || o.kind === 'spell')).toBe(true);
    expect(metaAction(run!, a.owner, { a: 'buy', idx: up })).not.toBeNull();
    expect(metaAction(run!, b.owner, { a: 'buy', idx: up })).toBeNull();
    // las elecciones se pueden resolver (nada bloqueado)
    expect(metaAction(run!, a.owner, { a: 'bossreward', idx: 0 })).toBeNull();
    expect(pendingOf(run!, a).filter((p) => !p.startsWith('runa'))).toEqual([]);
    // la tienda de una partida anterior sigue vendiendo equipo
    let old: RunState | null = null;
    for (let seed = 1; seed < 40 && !old; seed++) { const r = newRunClassic('T', seed, two); if (enterNode(r, 'shop')) old = r; }
    expect(old!.shop!.some((sl) => sl.item)).toBe(true);
  });

  it('el tesoro no da objetos', () => {
    const run = newRun('C', 9, two);
    enterRoom(run, 'chest');
    run.phase = 'room';
    // cofre sin maldición (si la tuviera, la maldición sustituye al botín)
    for (let i = 0; i < 5 && (run.room as { cursed?: unknown }).cursed; i++) { enterRoom(run, 'chest'); }
    expect(roomAction(run, run.heroes[0]!, { op: 'open' } as never)).toBeNull();
    for (const h of run.heroes) expect(noItems(h)).toBe(true);
  });

  it('ningún evento entrega objetos y sus pistas ya no los mencionan', () => {
    const all = [...COMMON_EVENTS, ...SPECIAL_EVENTS, ...ZONES.flatMap((z) => z.events)];
    let checked = 0;
    for (const ev of all) for (const o of ev.options) {
      if (!/objeto/.test(o.hint)) continue;
      const run = newRun('E', 10 + checked, two);
      for (const h of run.heroes) h.gold = 500;
      expect(rewardHint(run, o.hint)).not.toMatch(/objeto/);
      expect(() => o.apply(run)).not.toThrow();
      for (const h of run.heroes) expect(noItems(h)).toBe(true);
      expect(run.stash ?? []).toEqual([]);
      checked++;
    }
    expect(checked).toBeGreaterThanOrEqual(10);
    // en una partida anterior la pista no cambia
    expect(rewardHint(newRunClassic('E', 1, two), 'Cada uno gana un objeto aleatorio')).toBe('Cada uno gana un objeto aleatorio');
  });

  it('la recompensa de las salas creadas con objeto da una runa', () => {
    const run = newRun('W', 11, two);
    run.kind = 'combat'; run.omen = null;
    run.combat = createCombat(buildFight(run)).state;
    run.combat.reward = { item: 2 };
    run.phase = 'combat'; run.combat.over = 'win';
    const before = run.heroes.map((h) => h.runeOffers?.length ?? 0);
    finishFight(run);
    expect(run.heroes.map((h) => h.runeOffers?.length ?? 0).every((n, i) => n > before[i]!)).toBe(true);
    expect(run.report!.items).toEqual([]);
    for (const h of run.heroes) expect(noItems(h)).toBe(true);
  });
});

describe('compatibilidad', () => {
  it('una partida anterior con equipo se abre y lo conserva (sus estadísticas también)', () => {
    const old = newRunClassic('O', 12, two);
    const h = old.heroes[0]!;
    const it = giveItem(old, h, 'boss', 3);
    const saved = JSON.parse(JSON.stringify(old)) as RunState;
    delete saved.noGear; delete saved.rhythm; delete saved.seed0;
    expect(loadable(saved)).toBe(true);
    expect(gearless(saved)).toBe(false);
    expect(Object.values(saved.heroes[0]!.equip).map((x) => x!.name)).toContain(it.name);
    const withGear = heroSpec(saved.heroes[0]!), bare = heroSpec({ ...saved.heroes[0]!, equip: {} });
    const sum = (u: typeof withGear): number => u.maxHp + u.armor + u.power + (u.powerPhys ?? 0) + (u.powerMagic ?? 0) + u.crit + u.maxAp + u.maxMp;
    expect(sum(withGear)).toBeGreaterThan(sum(bare));
    // sigue pudiendo usar su equipo
    expect(metaAction(saved, 'h', { a: 'unequip', slot: it.slot })).toBeNull();
  });

  it('la marca viaja con la partida (cooperativo y reanudación)', () => {
    const run = newRun('K', 13, two);
    const client = JSON.parse(JSON.stringify(run)) as RunState;
    expect(gearless(client)).toBe(true);
    expect(loadable(client)).toBe(true);
  });
});
