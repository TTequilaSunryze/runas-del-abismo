// Simulación de equilibrio: partidas completas con héroes llevados por la IA de campeón.
// Larga: solo corre con SIMN=<partidas> (p. ej. `SIMN=60 npx vitest run tests/sim.test.ts`).
// La versión corta comprueba siempre que las clases nuevas no atascan los combates.
import { expect, it } from 'vitest';
import { availableNodes, heroMaxHp, DIFF, bossInfo, chooseNode, finishFight, leaveNode, metaAction, newRun, resolveEvent, type RunState } from '../src/game/run';
import { autoplay, roomStep } from './helpers';
import type { ClassId } from '../src/core/state';
import { ENEMY_SCALING } from '../src/core/tuning';
import { PLAYABLE } from '../src/core/classes/classes';
import { CombatTelemetry, EXPERIMENTS, OFFICIAL_FLAT_HP, applyRunExperiment, combatsCsv, exportJson, restoreOfficialScaling, type CombatRecord, type ExperimentId } from '../src/game/telemetry';

type Env = Record<string, string | undefined>;
const ENV: Env = (globalThis as unknown as { process?: { env: Env } }).process?.env ?? {};

/**
 * Juega una expedición entera. Fase 1.1: con `exp`, la expedición lleva ese experimento (como la de un creador);
 * con `flatHp`, se fuerza ese multiplicador (variable FLATHP). Devuelve también la telemetría de cada combate
 * (sin tiempos: el tiempo de una simulación no es el de una partida humana).
 */
function play(classes: ClassId[], seed: number, o: { exp?: ExperimentId; flatHp?: number; map?: boolean } = {}): { run: RunState; stalls: number; fights: CombatRecord[] } {
  // el experimento de vida (A/B/C) se fija al crear la expedición, como en el juego
  const id = o.exp ?? 'A';
  const exp = id !== 'A' ? { id, flatHp: EXPERIMENTS[id].flatHp } : undefined;
  // Fase 1.3: el ritmo nuevo es el predeterminado; SIMPACE=classic simula el anterior
  const run = newRun('SIM', seed, classes.map((cls, i) => ({ owner: `p${i}`, name: `H${i}`, cls, routes: ['base'] })), { exp, ...(o.map === false ? { rhythm: 'classic' as const } : {}) });
  const fights: CombatRecord[] = [];
  const scale = (): void => { applyRunExperiment(run); if (o.flatHp) ENEMY_SCALING.flatHp = o.flatHp; };
  scale();
  let stalls = 0;
  for (let step = 0; step < 200 && run.phase !== 'won' && run.phase !== 'lost'; step++) {
    scale();
    for (const h of run.heroes) {
      if (h.bossOffer) metaAction(run, h.owner, { a: 'bossreward', idx: 0 });
      for (let k = 0; k < 6 && h.boonOffer; k++) metaAction(run, h.owner, { a: 'boon', idx: k % 3 } as never);
    }
    if (run.phase === 'map' && run.zoneClear) leaveNode(run);
    else if (run.phase === 'map') {
      // alijo: cada objeto al primero que tenga libre esa ranura; si no, se reparte
      while (run.stash?.length) { const it = run.stash[0]!; metaAction(run, it.owner ?? run.heroes[0]!.owner, { a: 'stash', idx: 0, op: 'split' }); }
      for (const h of run.heroes) { if (run.offers[h.owner]) metaAction(run, h.owner, { a: 'pick', idx: 0 }); if (h.bag.length) metaAction(run, h.owner, { a: 'equip', idx: 0 }); }
      const nodes = run.map[run.step]!, av = availableNodes(run);
      const low = run.heroes.reduce((a, h) => a + h.hp / heroMaxHp(h), 0) / run.heroes.length < 0.7;
      const pref = low ? ['rest', 'treasure', 'shrine', 'event', 'shop', 'combat', 'elite'] : ['treasure', 'shrine', 'combat', 'event', 'rest', 'shop', 'elite'];
      chooseNode(run, av.slice().sort((a, b) => pref.indexOf(nodes[a]!) - pref.indexOf(nodes[b]!))[0]!);
    } else if (run.phase === 'event') {
      for (const h of run.heroes) metaAction(run, h.owner, { a: 'vote', idx: 0 });
      resolveEvent(run, 'p0'); leaveNode(run);
    } else if (run.phase === 'room') {
      roomStep(run);
    } else if (run.phase === 'shop') {
      for (const h of run.heroes) metaAction(run, h.owner, { a: 'potion' });
      leaveNode(run);
    } else {
      // todos los héroes los juega la IA de campeón: usa todos los hechizos (también los de suelo y cono)
      for (const u of run.combat!.units) if (u.team === 'hero' && u.ai === null) u.ai = 'champ';
      const c = run.combat!, tel = CombatTelemetry.begin(run, c, { mode: 'sim', day: 'sim' }, null);
      autoplay(c, 1500, bossInfo(run), { onEvents: (ev) => tel.observe(c, ev) });
      if (!c.over) { stalls++; tel.finish('abandon', c); c.over = 'lose'; }
      fights.push(tel.record);
      finishFight(run);
    }
  }
  return { run, stalls, fights };
}

/** Escribe un archivo (solo en Node; las pruebas no dependen de los tipos de Node). */
async function writeOut(path: string, text: string): Promise<void> {
  const mod = 'node:fs';
  const fs = (await import(/* @vite-ignore */ mod)) as { writeFileSync: (p: string, d: string) => void };
  fs.writeFileSync(path, text);
}

it.skipIf(!(globalThis as unknown as { process?: { env: Record<string, string | undefined> } }).process?.env.SIMN)('simulación de equilibrio (3 y 4 jugadores)', () => {
  const comps: Record<string, ClassId[][]> = {
    '3 arq+carc+arq': [['arquero', 'carcelero', 'arquero']],
    '3 arq+carc+zorro': [['arquero', 'carcelero', 'zorro']],
    '3 arq+carc+esferas': [['arquero', 'carcelero', 'esferas']],
    '3 arq+carc+acechador': [['arquero', 'carcelero', 'acechador']],
    '3 arq+carc+barbaro': [['arquero', 'carcelero', 'barbaro']],
    '3 nuevas zorro+esferas+barbaro': [['zorro', 'esferas', 'barbaro']],
    '4 nuevas carc+esferas+zorro+acechador': [['carcelero', 'esferas', 'zorro', 'acechador']],
    '4 nuevas barbaro+acechador+zorro+carc': [['barbaro', 'acechador', 'zorro', 'carcelero']],
  };
  const env = (globalThis as unknown as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
  // Fase 1.1: FLATHP=<n> fuerza el multiplicador de vida plano de los enemigos (sin tocar el equilibrio oficial)
  const flatHp = env.FLATHP ? Number(env.FLATHP) : undefined;
  if (env.DBASE) DIFF.base = Number(env.DBASE);
  if (env.DZONE) DIFF.perZone = Number(env.DZONE);
  const only = (globalThis as unknown as { process?: { env: Record<string, string | undefined> } }).process?.env.SIMONLY;
  if (only) for (const k of Object.keys(comps)) if (!k.includes(only)) delete comps[k];
  const N = Number((globalThis as unknown as { process?: { env: Record<string, string | undefined> } }).process?.env.SIMN ?? 30);
  for (const [name, list] of Object.entries(comps)) {
    let wins = 0, stalls = 0; const zones = [0, 0, 0, 0, 0];
    for (let seed = 1; seed <= N; seed++) {
      const { run, stalls: st } = play(list[0]!, seed * 7919, { flatHp });
      stalls += st;
      if (run.phase === 'won') wins++; else zones[run.zone]!++;
    }
    console.log(`SIM ${name}${flatHp ? ` (flatHp ${flatHp})` : ''}: victorias ${wins}/${N} (${Math.round((100 * wins) / N)}%) · derrotas por zona ${zones.slice(0, 4).join('/')} · atascos ${stalls}`);
  }
  restoreOfficialScaling();
}, 600000);

/**
 * Fase 1.1: comparación de configuraciones de vida enemiga (A 2,75 · B 2,20 · C 1,925) con las MISMAS semillas y
 * composiciones, para grupos de 1 a 4 jugadores y las ocho clases activas. Solo corre con SIMEXP.
 *   SIMEXP=A,B,C  configuraciones (o FLATHP=<n> para un valor suelto)
 *   SIMN=<n>      expediciones por composición y configuración (por defecto 6)
 *   SIMSIZE=1,2   tamaños de grupo (por defecto 1,2,3,4)
 *   SIMONLY=txt   solo las composiciones que contienen ese texto
 *   TELEM_OUT=ruta.json|ruta.csv   vuelca la telemetría de todos los combates (y un resumen .summary.json)
 *   SIMPACE=classic   Fase 1.3: simula el ritmo anterior (15 salas); por defecto, el nuevo (9 salas)
 */
export const SIM_COMPS: Record<number, ClassId[][]> = {
  1: PLAYABLE.map((c) => [c]),
  2: [['zorro', 'esferas'], ['acechador', 'carcelero'], ['barbaro', 'arquitecto'], ['pistolero', 'arquero']],
  3: [['zorro', 'esferas', 'acechador'], ['carcelero', 'barbaro', 'arquitecto'], ['pistolero', 'arquero', 'zorro']],
  4: [['zorro', 'esferas', 'acechador', 'carcelero'], ['barbaro', 'arquitecto', 'pistolero', 'arquero']],
};

interface SimRow {
  config: string; flatHp: number; size: number; comp: string; runs: number; wins: number; lossesByZone: number[]; stalls: number;
  fights: number; roundsAvg: number; heroTurns: number; apLeftAvg: number; mpLeftAvg: number; usableAvg: number; noActionPct: number; noImpactPct: number;
  dmgTakenPerFight: number; overkillPct: number; spells: Record<string, number>;
}
const r2 = (x: number): number => Math.round(x * 100) / 100;
function summarizeSim(config: string, flat: number, size: number, comp: string, results: Array<{ run: RunState; stalls: number; fights: CombatRecord[] }>): SimRow {
  const fights = results.flatMap((r) => r.fights), hs = fights.flatMap((f) => f.heroes);
  const turns = hs.reduce((a, h) => a + h.turns, 0), ends = hs.reduce((a, h) => a + h.endSamples, 0) || 1;
  const dealt = hs.reduce((a, h) => a + h.dmgDirect + h.dmgSummon + h.dmgEcho, 0), over = hs.reduce((a, h) => a + h.overkill, 0);
  const spells: Record<string, number> = {};
  for (const h of hs) for (const [k, n] of Object.entries(h.casts)) spells[k] = (spells[k] ?? 0) + n;
  const lossesByZone = [0, 0, 0, 0];
  for (const r of results) if (r.run.phase !== 'won') lossesByZone[Math.min(3, r.run.zone)]!++;
  return {
    config, flatHp: flat, size, comp, runs: results.length, wins: results.filter((r) => r.run.phase === 'won').length, lossesByZone, stalls: results.reduce((a, r) => a + r.stalls, 0),
    fights: fights.length, roundsAvg: r2(fights.reduce((a, f) => a + f.rounds, 0) / (fights.length || 1)), heroTurns: turns,
    apLeftAvg: r2(hs.reduce((a, h) => a + h.apLeft, 0) / ends), mpLeftAvg: r2(hs.reduce((a, h) => a + h.mpLeft, 0) / ends), usableAvg: r2(hs.reduce((a, h) => a + h.usableAtEnd, 0) / ends),
    noActionPct: turns ? Math.round((100 * hs.reduce((a, h) => a + h.noAction, 0)) / turns) : 0, noImpactPct: turns ? Math.round((100 * hs.reduce((a, h) => a + h.noImpact, 0)) / turns) : 0,
    dmgTakenPerFight: Math.round(hs.reduce((a, h) => a + h.dmgTaken, 0) / (fights.length || 1)), overkillPct: dealt + over ? Math.round((100 * over) / (dealt + over)) : 0, spells,
  };
}

it.skipIf(!ENV.SIMEXP && !ENV.FLATHP)('simulación comparativa de vida enemiga (A/B/C) por tamaño de grupo', async () => {
  const configs: Array<{ name: string; exp?: ExperimentId; flatHp?: number }> = ENV.FLATHP
    ? [{ name: `F${ENV.FLATHP}`, flatHp: Number(ENV.FLATHP) }]
    : (ENV.SIMEXP ?? 'A,B,C').split(',').map((x) => x.trim().toUpperCase()).filter((x): x is ExperimentId => x in EXPERIMENTS).map((id) => ({ name: id, exp: id }));
  const sizes = (ENV.SIMSIZE ?? '1,2,3,4').split(',').map(Number).filter((n) => SIM_COMPS[n]);
  const N = Number(ENV.SIMN ?? 6);
  const rows: SimRow[] = [], all: CombatRecord[] = [];
  try {
    for (const size of sizes) for (const comp of SIM_COMPS[size]!) {
      const name = comp.join('+');
      if (ENV.SIMONLY && !name.includes(ENV.SIMONLY)) continue;
      for (const cfg of configs) {
        const results = [];
        // mismas semillas para todas las configuraciones
        for (let i = 1; i <= N; i++) results.push(play(comp, i * 7919, { exp: cfg.exp, flatHp: cfg.flatHp, map: ENV.SIMPACE !== 'classic' }));
        restoreOfficialScaling();
        const flat = cfg.flatHp ?? (cfg.exp ? EXPERIMENTS[cfg.exp].flatHp : OFFICIAL_FLAT_HP);
        const row = summarizeSim(ENV.SIMPACE === 'classic' ? `${cfg.name}·clásico` : cfg.name, flat, size, name, results);
        rows.push(row);
        all.push(...results.flatMap((r) => r.fights));
        console.log(`SIMEXP ${cfg.name} · ${size}J ${name}: victorias ${row.wins}/${row.runs} · derrotas por zona ${row.lossesByZone.join('/')} · atascos ${row.stalls} · rondas ${row.roundsAvg} · PA sobrantes ${row.apLeftAvg} · utilizables ${row.usableAvg} · sin efecto ${row.noImpactPct + row.noActionPct}%`);
      }
    }
  } finally { restoreOfficialScaling(); }
  expect(ENEMY_SCALING.flatHp).toBe(OFFICIAL_FLAT_HP);
  if (ENV.TELEM_OUT) {
    const out = ENV.TELEM_OUT;
    await writeOut(out, out.endsWith('.csv') ? combatsCsv(all) : JSON.stringify(exportJson(all, []), null, 1));
    await writeOut(out.replace(/\.(json|csv)$/, '') + '.summary.json', JSON.stringify({ seeds: Array.from({ length: N }, (_, i) => (i + 1) * 7919), rows }, null, 1));
  }
}, 3600000);

it('partidas con las clases nuevas terminan sin atascos (3 y 4 jugadores)', () => {
  for (const [list, seed] of [[['esferas', 'zorro', 'barbaro'], 101], [['carcelero', 'esferas', 'barbaro', 'acechador'], 202]] as const) {
    const { run, stalls } = play([...list] as ClassId[], seed);
    expect(['won', 'lost']).toContain(run.phase);
    expect(stalls).toBe(0);
  }
}, 120000);
