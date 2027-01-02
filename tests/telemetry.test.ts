// Fase 1.1: telemetría de combate y experimentos de equilibrio.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { makeHero } from '../src/core/classes/factory';
import { createCombat, startCombat, strike } from '../src/core/combat/engine';
import { deserialize, serialize, type CombatState, type GameEvent, type Unit } from '../src/core/state';
import { ENEMY_SCALING } from '../src/core/tuning';
import { makeEnemy } from '../src/content/enemies';
import { buildFight, championUnit, loadable, newRun, newTraining, trainingDummy, type RunState } from '../src/game/run';
import {
  CombatTelemetry, OFFICIAL_FLAT_HP, PerspectiveTelemetry, applyRunExperiment, combatId, combatsCsv, experimentOf, exportJson, perspectivesCsv,
  restoreOfficialScaling, spellAvailability, COMBAT_CSV_HEAD,
} from '../src/game/telemetry';
import {
  TelemetryHub, combatRecords, exportText, flushTelemetry, newRunExperiment, perspectiveRecords, putCombat, selectExperiment, setLabExperiment, setTelemetryStorage,
  TELEMETRY_KEY, type StorageLike,
} from '../src/game/telemetryStore';
import { autoplay } from './helpers';

/** Almacenamiento en memoria (con fallos a voluntad). */
function memStorage(opts: { failSet?: number; corrupt?: boolean } = {}): StorageLike & { map: Map<string, string>; sets: number } {
  const map = new Map<string, string>();
  if (opts.corrupt) map.set(TELEMETRY_KEY, '{no es json');
  let fails = opts.failSet ?? 0;
  return {
    map, sets: 0,
    getItem(k: string) { return map.get(k) ?? null; },
    setItem(k: string, v: string) { this.sets++; if (fails > 0) { fails--; throw new Error('QuotaExceededError'); } map.set(k, v); },
  };
}
/** Reloj manual. */
function manualClock(start = 1000): { now: () => number; add: (ms: number) => void } {
  let t = start;
  return { now: () => t, add: (ms) => { t += ms; } };
}

const players = (n: number) => (['zorro', 'barbaro', 'arquero', 'carcelero'] as const).slice(0, n).map((cls, i) => ({ owner: `owner-secreto-${i}`, name: `Nombre Real ${i}`, cls, routes: ['base'] }));
function fightOf(seed: number, n = 2): { run: RunState; c: CombatState } {
  const run = newRun('CODIGOSALA', seed, players(n));
  const c = createCombat(buildFight(run)).state;
  run.combat = c;
  run.phase = 'combat';
  return { run, c };
}

/** Combate mínimo hecho a mano para comprobar la atribución evento a evento. */
function handmade(): { c: CombatState; h1: Unit; h2: Unit; e1: Unit; e2: Unit; sum: Unit } {
  const hero = (owner: string, x: number) => makeHero({ cls: 'zorro', name: owner, owner, routes: ['base'], pos: { x, y: 1 } });
  const foe = (x: number) => makeEnemy('esqueleto', { x, y: 3 });
  const { state: c } = createCombat({ seed: 7, w: 8, h: 6, obstacles: [], units: [hero('a', 1), hero('b', 2), foe(5), foe(6)] });
  const [h1, h2, e1, e2] = c.units as [Unit, Unit, Unit, Unit];
  // invocación del héroe 1 (cuenta para su puesto)
  const sum: Unit = { ...structuredClone(e1), id: 99, team: 'hero', owner: null, summoner: h1.id, ai: 'melee', kind: 'lobo', pos: { x: 3, y: 3 } };
  c.units.push(sum);
  e1.hp = e1.maxHp = 20; e2.hp = e2.maxHp = 30;
  return { c, h1, h2, e1, e2, sum };
}

beforeEach(() => { setTelemetryStorage(memStorage()); restoreOfficialScaling(); selectExperiment('A'); });
afterEach(() => { restoreOfficialScaling(); selectExperiment('A'); });

describe('atribución', () => {
  it('daño directo, exceso, escudo, curación, estados, invocaciones, réplicas y bajas', () => {
    const { c, h1, h2, e1, e2, sum } = handmade();
    const tel = CombatTelemetry.begin(null, c, { mode: 'sim' }, null);
    const turn = (u: Unit): GameEvent => ({ t: 'turn', unit: u.id, round: 1 });
    // turno de h1: golpea a e1 con exceso (25 contra 20 de vida, 3 absorbidos), escuda y cura a h2
    e1.hp = 0;
    tel.observe(c, [turn(h1), { t: 'cast', unit: h1.id, spell: 'z_orbe', at: e1.pos }, { t: 'damage', unit: e1.id, amount: 25, absorbed: 3, crit: false, source: 'z_orbe' },
      { t: 'death', unit: e1.id }, { t: 'shield', unit: h2.id, amount: 5 }, { t: 'heal', unit: h2.id, amount: 4 }]);
    // réplica rúnica del mismo héroe
    e2.hp = 22;
    tel.observe(c, [{ t: 'cast', unit: h1.id, spell: 'z_orbe', at: e2.pos, echo: true }, { t: 'damage', unit: e2.id, amount: 8, absorbed: 0, crit: false, source: 'z_orbe' }]);
    // turno de la invocación: su daño es de h1 (invocaciones)
    e2.hp = 16;
    tel.observe(c, [turn(sum), { t: 'cast', unit: sum.id, spell: 'e_golpe', at: e2.pos }, { t: 'damage', unit: e2.id, amount: 6, absorbed: 0, crit: false, source: 'e_golpe' }]);
    // turno de e2: la quemadura de su inicio no tiene dueño; luego golpea a h1 (2 absorbidos)
    e2.hp = 12; h1.hp -= 7;
    tel.observe(c, [turn(e2), { t: 'damage', unit: e2.id, amount: 4, absorbed: 0, crit: false, source: 'burn' },
      { t: 'cast', unit: e2.id, spell: 'e_golpe', at: h1.pos }, { t: 'damage', unit: h1.id, amount: 7, absorbed: 2, crit: false, source: 'e_golpe' }]);
    const r = tel.record, p1 = r.heroes[0]!, p2 = r.heroes[1]!;
    expect(r.heroes.map((h) => h.seat)).toEqual(['P1', 'P2']);
    expect(p1.dmgDirect).toBe(20);
    expect(p1.overkill).toBe(5);
    expect(p1.dmgIntoShield).toBe(3);
    expect(p1.dmgEcho).toBe(8);
    expect(p1.dmgSummon).toBe(6);
    expect(p1.kills).toBe(1);
    expect(p1.shieldGiven).toBe(5);
    expect(p2.shieldReceived).toBe(5);
    expect(p1.healDone).toBe(4);
    expect(p2.healReceived).toBe(4);
    expect(p1.casts).toEqual({ z_orbe: 1 });
    expect(r.unattributed.statusToEnemies).toBe(4);
    expect(p1.dmgTaken).toBe(7);
    expect(p1.absorbedTaken).toBe(2);
    expect(r.enemyDmg).toBe(9);
    expect(r.enemyCasts).toBe(1);
    expect(r.enemiesKilled).toBe(1);
  });

  it('varios cambios de turno en una misma tanda se atribuyen en orden', () => {
    const { c, h1, h2, e1, e2 } = handmade();
    const tel = CombatTelemetry.begin(null, c, { mode: 'sim' }, null);
    // h1 actúa; luego, en la misma tanda: termina, e1 pierde el turno (aturdido), e2 juega entero y empieza h2, que actúa
    e2.hp = 25;
    tel.observe(c, [
      { t: 'turn', unit: h1.id, round: 1 }, { t: 'move', unit: h1.id, path: [{ x: 1, y: 2 }], walk: true },
      { t: 'turn', unit: e1.id, round: 1 }, { t: 'skip', unit: e1.id, reason: 'stun' },
      { t: 'turn', unit: e2.id, round: 1 }, { t: 'cast', unit: e2.id, spell: 'e_golpe', at: h2.pos }, { t: 'damage', unit: h2.id, amount: 3, absorbed: 0, crit: false, source: 'e_golpe' },
      { t: 'turn', unit: h2.id, round: 1 }, { t: 'cast', unit: h2.id, spell: 'z_orbe', at: e2.pos }, { t: 'damage', unit: e2.id, amount: 5, absorbed: 0, crit: false, source: 'z_orbe' },
      { t: 'turn', unit: h1.id, round: 2 },
    ]);
    const [p1, p2] = tel.record.heroes as [typeof tel.record.heroes[0], typeof tel.record.heroes[0]];
    expect(p1.turns).toBe(1);
    expect(p1.noImpact).toBe(1);
    expect(p1.moveOnly).toBe(1);
    expect(p2.turns).toBe(1);
    expect(p2.dmgTaken).toBe(3);
    expect(p2.dmgDirect).toBe(5);
    expect(p2.casts).toEqual({ z_orbe: 1 });
    expect(p1.casts).toEqual({});
    // el turno perdido por aturdimiento no cuenta como turno enemigo
    expect(tel.record.enemyTurns).toBe(1);
    expect(tel.record.enemyDmg).toBe(3);
  });

  it('turnos sin acciones y sin impacto se distinguen; los automáticos se cuentan', () => {
    const { c, h1, e1 } = handmade();
    const tel = CombatTelemetry.begin(null, c, { mode: 'sim' }, null);
    tel.observe(c, [{ t: 'turn', unit: h1.id, round: 1 }]);
    tel.beforeEnd(c, h1.id, 'timeout');
    tel.observe(c, [{ t: 'turn', unit: e1.id, round: 1 }]);
    const p1 = tel.record.heroes[0]!;
    expect(p1.turns).toBe(1);
    expect(p1.noAction).toBe(1);
    expect(p1.noImpact).toBe(0);
    expect(p1.autoEnded).toBe(1);
    expect(p1.endSamples).toBe(1);
    expect(p1.apLeft).toBe(h1.ap);
  });
});

describe('habilidades pagables y utilizables', () => {
  it('distingue pagable de utilizable por alcance y objetivo', () => {
    const { c, h1, e1, e2 } = handmade();
    // enemigos lejos: el orbe (alcance 5, en línea recta) se puede pagar pero no tiene objetivo
    e1.pos = { x: 7, y: 5 }; e2.pos = { x: 7, y: 4 };
    h1.ap = 6;
    let av = spellAvailability(c, h1);
    expect(av.affordable).toContain('z_orbe');
    expect(av.usable).not.toContain('z_orbe');
    // en línea y a tiro: ya es utilizable
    e1.pos = { x: 4, y: 1 };
    av = spellAvailability(c, h1);
    expect(av.usable).toContain('z_orbe');
    // sin PA: nada pagable
    h1.ap = 0;
    av = spellAvailability(c, h1);
    expect(av.affordable.filter((id) => id === 'z_orbe')).toEqual([]);
  });
});

describe('determinismo', () => {
  it('el combate es idéntico con y sin telemetría (estado, eventos y azar)', () => {
    const play = (withTel: boolean): { state: string; events: string } => {
      const { run, c } = fightOf(4242, 3);
      const all: GameEvent[] = [];
      const clock = manualClock();
      const tel = withTel ? CombatTelemetry.begin(run, c, { mode: 'run' }, clock.now) : null;
      autoplay(c, 800, undefined, {
        onEvents: (ev) => { all.push(...ev); clock.add(500); tel?.observe(c, ev); },
        beforeEnd: (id) => tel?.beforeEnd(c, id),
      });
      return { state: serialize(c), events: JSON.stringify(all) };
    };
    const a = play(false), b = play(true);
    expect(b.state).toBe(a.state);
    expect(b.events).toBe(a.events);
  });
});

describe('resultado del combate', () => {
  it('victoria', () => {
    const { run, c } = fightOf(11, 4);
    const tel = CombatTelemetry.begin(run, c, { mode: 'run' }, null);
    autoplay(c, 1500, undefined, { onEvents: (ev) => tel.observe(c, ev) });
    expect(c.over).toBe('win');
    expect(tel.record.status).toBe('win');
    expect(tel.record.rounds).toBe(c.round);
    expect(tel.record.heroes.reduce((a, h) => a + h.turns, 0)).toBeGreaterThan(0);
    expect(tel.record.enemiesKilled).toBeGreaterThan(0);
  });
  it('derrota', () => {
    const { run, c } = fightOf(12, 2);
    if (c.deploy) startCombat(c);
    const tel = CombatTelemetry.begin(run, c, { mode: 'run' }, null);
    const ev: GameEvent[] = [];
    for (const u of c.units.filter((x) => x.team === 'hero')) strike(c, u, 99999, ev, 'abismo', { pierce: true });
    tel.observe(c, ev);
    expect(c.over).toBe('lose');
    expect(tel.record.status).toBe('lose');
    expect(tel.record.heroes.every((h) => h.falls === 1)).toBe(true);
  });
  it('abandono: salir con el combate abierto lo cierra como abandonado', () => {
    const { run, c } = fightOf(13, 2);
    const hub = new TelemetryHub('owner-secreto-0', true, { enabled: () => true, clock: manualClock().now });
    hub.onState(run, []);
    hub.close();
    const recs = combatRecords();
    expect(recs).toHaveLength(1);
    expect(recs[0]!.status).toBe('abandon');
    expect(perspectiveRecords()[0]!.status).toBe('abandon');
    void c;
  });
});

describe('integridad: duplicados, reconexión y reanudación', () => {
  it('sincronizaciones repetidas y latidos no duplican nada', () => {
    const { run, c } = fightOf(21, 2);
    if (c.deploy) startCombat(c);
    const clock = manualClock();
    const host = new TelemetryHub('owner-secreto-0', true, { enabled: () => true, clock: clock.now });
    const client = new TelemetryHub('owner-secreto-1', false, { enabled: () => true, clock: clock.now });
    for (let i = 0; i < 5; i++) { clock.add(3000); host.onState(run, []); client.onState(structuredClone(run), []); client.onState(structuredClone(run), []); }
    flushTelemetry();
    expect(combatRecords()).toHaveLength(1);
    // los clientes no escriben el registro del combate, solo su perspectiva
    expect(perspectiveRecords().map((p) => p.role).sort()).toEqual(['client', 'host']);
    expect(combatRecords()[0]!.heroes.reduce((a, h) => a + h.turns, 0)).toBe(0);
  });

  it('el mismo combate tiene siempre el mismo id y putCombat sustituye', () => {
    const { run, c } = fightOf(22, 2);
    expect(combatId(run, c)).toBe(combatId(structuredClone(run), deserialize(serialize(c))));
    const rec = CombatTelemetry.begin(run, c, { mode: 'run' }, null).record;
    putCombat(rec); putCombat({ ...rec, rounds: 9 }); putCombat(rec);
    expect(combatRecords()).toHaveLength(1);
  });

  it('reanudar (recarga del anfitrión) continúa el mismo registro sin perder ni duplicar', () => {
    const mem = memStorage();
    setTelemetryStorage(mem);
    const { run, c } = fightOf(23, 2);
    const clock = manualClock();
    const hub = new TelemetryHub('owner-secreto-0', true, { enabled: () => true, clock: clock.now });
    hub.onState(run, []);
    const ev = startCombat(c);
    clock.add(1000);
    hub.onState(run, ev);
    flushTelemetry();
    const before = JSON.parse(mem.map.get(TELEMETRY_KEY)!).combats[0];
    // «se cierra el juego» 2 horas y se reanuda desde el guardado: memoria nueva, mismo almacenamiento
    setTelemetryStorage(mem);
    clock.add(2 * 3600 * 1000);
    const saved = JSON.parse(JSON.stringify(run)) as RunState;
    const hub2 = new TelemetryHub('owner-secreto-0', true, { enabled: () => true, clock: clock.now });
    hub2.onState(saved, []);
    clock.add(2000);
    hub2.onState(saved, []);
    flushTelemetry();
    const recs = combatRecords();
    expect(recs).toHaveLength(1);
    expect(recs[0]!.resumed).toBe(1);
    // el tiempo con el juego cerrado no cuenta como activo
    expect(recs[0]!.activeMs!).toBeLessThan(before.activeMs + 10_000);
    expect(recs[0]!.deployMs).toBe(before.deployMs);
  });

  it('un hueco largo sin observaciones no cuenta como tiempo activo', () => {
    const { run, c } = fightOf(24, 1);
    if (c.deploy) startCombat(c);
    const clock = manualClock();
    const tel = CombatTelemetry.begin(run, c, { mode: 'run' }, clock.now);
    clock.add(1000); tel.observe(c, []);
    clock.add(60 * 60 * 1000); tel.observe(c, []);
    expect(tel.record.activeMs).toBe(1000);
    expect(tel.record.gaps).toBe(1);
  });

  it('perspectiva: espera, turno propio y primera acción con el reloj local', () => {
    const { c, h1, e1 } = handmade();
    const clock = manualClock();
    const set = (id: number): void => { c.turn = c.order.indexOf(id); };
    set(h1.id);
    const p = PerspectiveTelemetry.begin(null, c, 'a', 'client', clock.now)!;
    p.observe(c, [], 'a');
    clock.add(4000);
    p.observe(c, [{ t: 'move', unit: h1.id, path: [], walk: true }], 'a');
    clock.add(2000);
    set(e1.id); p.observe(c, [], 'a');
    p.observe(c, [], 'a'); // estado repetido (resincronización): no cuenta
    clock.add(9000);
    c.round++; set(h1.id); p.observe(c, [], 'a');
    expect(p.record.myTurns).toBe(1);
    expect(p.record.myTurnMs).toEqual([6000]);
    expect(p.record.firstActionMs).toEqual([4000]);
    expect(p.record.waitMs).toEqual([9000]);
    p.noteAnimation(800); clock.add(300); p.noteAnimation(400);
    expect(p.record.anim).toMatchObject({ batches: 2, estMs: 1200, maxMs: 800, overlaps: 1, overlapMs: 500 });
  });
});

describe('experimentos de equilibrio', () => {
  it('A es la predeterminada y solo el creador como anfitrión fija otra, para toda la expedición', () => {
    const creatorHost = { creator: true, host: true };
    expect(newRunExperiment(creatorHost)).toBeUndefined();
    selectExperiment('B');
    expect(newRunExperiment({ creator: false, host: true })).toBeUndefined();
    expect(newRunExperiment({ creator: true, host: false })).toBeUndefined();
    expect(newRunExperiment(creatorHost, { daily: '2026-11-29' })).toBeUndefined();
    // aunque llegue un experimento, el reto diario no lo guarda
    expect(newRun('X', 5, players(2), { daily: '2026-11-29', exp: newRunExperiment(creatorHost) }).exp).toBeUndefined();
    expect(ENEMY_SCALING.flatHp).toBe(OFFICIAL_FLAT_HP);
    const yes = newRun('X', 5, players(2), { exp: newRunExperiment(creatorHost) });
    expect(yes.exp).toEqual({ id: 'B', flatHp: 2.2 });
    expect(applyRunExperiment(yes)).toBe(2.2);
    expect(ENEMY_SCALING.flatHp).toBe(2.2);
    // cambiar la selección no cambia una expedición ya creada
    selectExperiment('C');
    expect(applyRunExperiment(yes)).toBe(2.2);
    // fuera del laboratorio no se puede cambiar a mitad
    expect(setLabExperiment(yes, 'C', { creator: true })).toBe(false);
    expect(yes.exp!.id).toBe('B');
  });

  it('reanudar conserva el experimento y lo valida contra el catálogo', () => {
    selectExperiment('C');
    const r = newRun('X', 6, players(1), { exp: newRunExperiment({ creator: true, host: true }) });
    restoreOfficialScaling();
    const saved = JSON.parse(JSON.stringify(r)) as RunState;
    expect(loadable(saved)).toBe(true);
    expect(applyRunExperiment(saved)).toBe(1.925);
    // valor manipulado: manda el catálogo
    (saved.exp as { flatHp: number }).flatHp = 9;
    expect(applyRunExperiment(saved)).toBe(1.925);
    // id desconocido: equilibrio oficial
    (saved.exp as unknown as { id: string }).id = 'Z';
    expect(experimentOf(saved)).toBeNull();
    expect(applyRunExperiment(saved)).toBe(OFFICIAL_FLAT_HP);
  });

  it('el laboratorio puede cambiarlo; una partida sin experimento vuelve al oficial', () => {
    const lab = newTraining('L', 3, 'yo', 'Yo', 'zorro');
    expect(setLabExperiment(lab, 'B', { creator: false })).toBe(false);
    expect(setLabExperiment(lab, 'B', { creator: true })).toBe(true);
    expect(ENEMY_SCALING.flatHp).toBe(2.2);
    expect(lab.exp).toEqual({ id: 'B', flatHp: 2.2, lab: true });
    expect(setLabExperiment(lab, 'A', { creator: true })).toBe(true);
    expect(lab.exp).toBeUndefined();
    setLabExperiment(lab, 'C', { creator: true });
    expect(applyRunExperiment(newRun('N', 1, players(1)))).toBe(OFFICIAL_FLAT_HP);
    setLabExperiment(lab, 'C', { creator: true });
    restoreOfficialScaling();
    expect(ENEMY_SCALING.flatHp).toBe(OFFICIAL_FLAT_HP);
  });

  it('solo escala a los enemigos: aliados, héroes, campeones y muñecos no cambian', () => {
    const base = newRun('ALI', 77, players(2)); base.zone = 1;
    base.allies = ['esqueleto', 'lobo'];
    const build = (id: 'A' | 'B' | 'C') => {
      const r = JSON.parse(JSON.stringify(base)) as RunState;
      if (id !== 'A') r.exp = { id, flatHp: id === 'B' ? 2.2 : 1.925 };
      applyRunExperiment(r);
      const setup = buildFight(r);
      return {
        enemies: setup.units.filter((u) => u.team === 'enemy' && u.ai !== 'pillar').map((u) => u.maxHp),
        allies: setup.units.filter((u) => u.team === 'hero' && u.summoner === -1).map((u) => u.maxHp),
        heroes: setup.units.filter((u) => u.team === 'hero' && u.owner).map((u) => u.maxHp),
        champ: championUnit({ owner: 'x', name: 'x', cls: 'zorro', routes: ['base'], level: 3, equip: {} } as never, { x: 0, y: 0 }, 'enemy', null).maxHp,
        dummy: trainingDummy({ x: 0, y: 0 }).maxHp,
      };
    };
    const a = build('A'), b = build('B'), c = build('C');
    restoreOfficialScaling();
    expect(a.allies.length).toBe(2);
    expect(b.heroes).toEqual(a.heroes);
    expect(c.heroes).toEqual(a.heroes);
    expect(b.champ).toBe(a.champ);
    expect(b.dummy).toBe(a.dummy);
    // aliados: salen sin el multiplicador (±1 por redondeo)
    for (const [i, hp] of a.allies.entries()) { expect(Math.abs(b.allies[i]! - hp)).toBeLessThanOrEqual(1); expect(Math.abs(c.allies[i]! - hp)).toBeLessThanOrEqual(1); }
    // enemigos: misma lista y semilla, ×0,8 y ×0,7 (±1 por redondeo)
    expect(b.enemies.length).toBe(a.enemies.length);
    for (const [i, hp] of a.enemies.entries()) { expect(Math.abs(b.enemies[i]! - hp * 0.8)).toBeLessThanOrEqual(1); expect(Math.abs(c.enemies[i]! - hp * 0.7)).toBeLessThanOrEqual(1); }
  });
  it('también escala a los comunes de la Zona 1', () => {
    const base = newRun('ALI', 77, players(2));
    const hp = (flatHp?: number): number[] => {
      const r = structuredClone(base);
      if (flatHp) r.exp = { id: flatHp === 2.2 ? 'B' : 'C', flatHp };
      applyRunExperiment(r);
      const out = buildFight(r).units.filter((u) => u.team === 'enemy' && u.ai !== 'pillar').map((u) => u.maxHp);
      restoreOfficialScaling();
      return out;
    };
    const a = hp(), b = hp(2.2), c = hp(1.925);
    expect(a.length).toBeGreaterThan(0);
    expect(b).not.toEqual(a);
    expect(c).not.toEqual(b);
    for (const [i, v] of a.entries()) expect(Math.abs(c[i]! - v * 0.7)).toBeLessThanOrEqual(1);
    for (const [i, v] of a.entries()) expect(Math.abs(b[i]! - v * 0.8)).toBeLessThanOrEqual(1);
  });
});

describe('compatibilidad con guardados antiguos', () => {
  it('partidas y combates sin seed0 ni exp siguen cargando; no se inventa semilla', () => {
    const { run, c } = fightOf(31, 2);
    const old = JSON.parse(JSON.stringify(run)) as RunState;
    delete old.seed0; delete old.exp; delete old.combat!.seed0;
    expect(loadable(old)).toBe(true);
    expect(applyRunExperiment(old)).toBe(OFFICIAL_FLAT_HP);
    const oc = deserialize(serialize(old.combat!));
    expect(oc.seed0).toBeUndefined();
    const rec = CombatTelemetry.begin(old, oc, { mode: 'run' }, null).record;
    expect(rec.seed).toBeNull();
    expect(rec.runSeed).toBeNull();
    expect(rec.exp).toBe('A');
    // id estable aunque no haya semilla
    expect(combatId(old, oc)).toBe(combatId(old, deserialize(serialize(oc))));
    expect(c.seed0).toBeTypeOf('number');
    expect(run.seed0).toBe(31);
  });
});

describe('fallos del almacenamiento local', () => {
  it('escrituras que fallan, datos corruptos o sin almacenamiento: nunca lanza', () => {
    const { run } = fightOf(41, 2);
    for (const s of [memStorage({ failSet: 99 }), memStorage({ corrupt: true }), null]) {
      setTelemetryStorage(s);
      const hub = new TelemetryHub('owner-secreto-0', true, { enabled: () => true, clock: manualClock().now });
      expect(() => { hub.onState(run, []); hub.close(); flushTelemetry(); exportText('json', 'all'); }).not.toThrow();
    }
  });
  it('datos corruptos: se guarda una copia aparte y se empieza de cero', () => {
    const mem = memStorage({ corrupt: true });
    setTelemetryStorage(mem);
    expect(combatRecords()).toEqual([]);
    expect(mem.map.get(`${TELEMETRY_KEY}_corrupto`)).toBe('{no es json');
  });
  it('almacenamiento lleno: se queda con la mitad más reciente y sigue', () => {
    const mem = memStorage({ failSet: 1 });
    setTelemetryStorage(mem);
    const { run, c } = fightOf(42, 1);
    for (let i = 0; i < 6; i++) putCombat({ ...CombatTelemetry.begin(run, c, { mode: 'run' }, null).record, id: `c${i}`, status: 'win' });
    flushTelemetry();
    const saved = JSON.parse(mem.map.get(TELEMETRY_KEY)!);
    expect(saved.combats.map((x: { id: string }) => x.id)).toEqual(['c3', 'c4', 'c5']);
  });
  it('un error dentro de la telemetría no llega a la partida', () => {
    const hub = new TelemetryHub('x', true, { enabled: () => true, clock: () => { throw new Error('reloj roto'); } });
    const { run } = fightOf(43, 1);
    expect(() => hub.onState(run, [])).not.toThrow();
    expect(() => hub.noteAnimation(100)).not.toThrow();
  });
  it('desactivada (jugador normal): no escribe nada', () => {
    const mem = memStorage();
    setTelemetryStorage(mem);
    const hub = new TelemetryHub('x', true, { enabled: () => false });
    hub.onState(fightOf(44, 1).run, []);
    hub.close();
    expect(mem.sets).toBe(0);
  });
});

describe('exportación', () => {
  it('JSON y CSV correctos y sin datos personales', () => {
    const { run, c } = fightOf(51, 3);
    const clock = manualClock();
    const host = new TelemetryHub('owner-secreto-0', true, { enabled: () => true, clock: clock.now });
    host.onState(run, []);
    autoplay(c, 1500, undefined, { onEvents: (ev) => { clock.add(700); host.onState(run, ev); } });
    flushTelemetry();
    const json = exportText('json', 'all'), csvText = exportText('csv', 'all');
    for (const secret of ['owner-secreto', 'Nombre Real', 'CODIGOSALA']) { expect(json).not.toContain(secret); expect(csvText).not.toContain(secret); }
    const parsed = JSON.parse(json) as ReturnType<typeof exportJson>;
    expect(parsed.format).toBe('rda-telemetria');
    expect(parsed.combats).toHaveLength(1);
    expect(parsed.combats[0]!.status).toBe('win');
    const lines = combatsCsv(parsed.combats).trim().split('\n');
    expect(lines[0]!.split(',')).toEqual(COMBAT_CSV_HEAD);
    expect(lines).toHaveLength(1 + 3);
    expect(perspectivesCsv(parsed.perspectives).trim().split('\n')).toHaveLength(2);
    // un tester solo exporta su perspectiva
    const own = JSON.parse(exportText('json', 'own')) as ReturnType<typeof exportJson>;
    expect(own.combats).toEqual([]);
    expect(own.perspectives).toHaveLength(1);
  });
});
