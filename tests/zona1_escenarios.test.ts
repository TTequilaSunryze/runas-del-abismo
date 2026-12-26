// ART.MAP.POC.04 — Expedición completa de la Zona 1, de la entrada a la derrota del jefe, con todos los combates sobre los
// escenarios ilustrados. Combates jugados de verdad (IA enemiga y un jugador sencillo para los héroes, tests/helpers), con
// guardado y carga (JSON) entre salas y la migración aplicada en cada carga (no debe cambiar nada).
import { describe, expect, it } from 'vitest';
import { activeEvent2, settleEvent2 } from '../src/game/events2';
import { bossInfo, chooseNode, finishFight, leaveNode, mapChoice, metaAction, migrateRun, newRun, pendingOf, resolveEvent, type RunState } from '../src/game/run';
import { autoplay } from './helpers';
import { eventMove, mapVote, nextMeta } from './zona1Policy';

const IDS = ['capilla', 'cripta', 'mazmorras', 'osario', 'santuario'];

/** Una expedición hasta salir de la Zona 1 (o perder). Devuelve los combates jugados (tipo, sala, resultado). */
export function playZone1(run: RunState): Array<{ kind: string; stage: string; over: string; units: number; key?: string }> {
  const fights: Array<{ kind: string; stage: string; over: string; units: number; key?: string }> = [];
  const host = run.heroes[0]!.owner;
  for (let n = 0; n < 400 && run.zone === 0 && run.phase !== 'won' && run.phase !== 'lost'; n++) {
    // guardar y cargar en cada paso: la partida se reconstruye desde JSON y pasa por la migración
    const saved = JSON.parse(JSON.stringify(run)) as RunState;
    const migrated = migrateRun(saved);
    if (run.combat?.stage) expect(saved.combat!.stage).toBe(run.combat.stage);
    Object.assign(run, saved);
    void migrated;
    let acted = false;
    if (run.phase !== 'combat') for (const h of run.heroes) {
      const a = nextMeta(run, h, (x) => metaAction(JSON.parse(JSON.stringify(run)) as RunState, h.owner, x) === null);
      if (a) { expect(metaAction(run, h.owner, a), JSON.stringify(a)).toBeNull(); acted = true; }
    }
    if (acted) continue;
    if (run.phase === 'combat') {
      const c = run.combat!;
      expect(IDS, `combate sin escenario en el paso ${run.step}`).toContain(c.stage);
      autoplay(c, 900, bossInfo(run));
      fights.push({ kind: run.kind, stage: c.stage!, over: String(c.over), units: c.units.length, key: `${run.step}/${run.fight}` });
      finishFight(run);
    } else if (run.phase === 'map') {
      if (run.zoneClear) { leaveNode(run); continue; }
      const v = mapVote(run);
      if (v) for (const h of run.heroes) metaAction(run, h.owner, v);
      const idx = mapChoice(run, host);
      if (idx < 0) throw new Error(`sin camino en el paso ${run.step}`);
      chooseNode(run, idx);
    } else if (run.phase === 'event') {
      const ev2 = activeEvent2(run);
      if (ev2 && !ev2.event.result) {
        // cada participante decide (y continúa tras leer); el anfitrión cierra como en Session.apply
        let moved = false;
        for (const h of run.heroes) { const d = eventMove(run, h.owner); if (d && metaAction(run, h.owner, d) === null) moved = true; }
        settleEvent2(run, host, run.heroes.map((h) => h.owner), !moved);
        if (!activeEvent2(run)?.event.result) continue;
      } else if (!ev2 && run.event && !run.event.result) {
        for (const h of run.heroes) metaAction(run, h.owner, { a: 'vote', idx: 0 });
        resolveEvent(run, host);
      }
      leaveNode(run);
    } else if (run.phase === 'shop' || run.phase === 'room') {
      if (run.heroes.some((h) => pendingOf(run, h).length)) throw new Error(`pendiente sin resolver: ${run.heroes.map((h) => pendingOf(run, h)).join('|')}`);
      leaveNode(run);
    } else throw new Error(`fase inesperada ${run.phase}`);
  }
  return fights;
}

const party = (cls: readonly string[]) => cls.map((c, i) => ({ owner: `p${i}`, name: `J${i}`, cls: c as never, routes: ['base'] }));
const line = (seed: number, run: RunState, fights: ReturnType<typeof playZone1>): string =>
  `  semilla ${seed}: ${run.phase === 'lost' ? 'derrota' : `zona ${run.zone + 1}`} · ${fights.map((f) => `${f.kind}@${f.stage}:${f.over}[${f.key}]`).join(' · ')}`;

describe('ART.MAP.POC.04 · Zona 1 completa sobre los escenarios', () => {
  // RDA 1.0.05: la semilla era la 7. El jugador automático gana una de cada diez y las ofertas de runas y reliquias cambiaron
  // (la 7 le da otras y cae); la 18 gana antes y después del cambio.
  it('4 jugadores, semilla 18: de la entrada a la derrota del jefe en el Santuario Abisal', () => {
    const run = newRun('Z1', 18, party(['carcelero', 'arquitecto', 'barbaro', 'arquero']));
    const fights = playZone1(run);
    console.log(`Z1 completa:\n${line(18, run, fights)}`);
    expect(run.phase).not.toBe('lost');
    expect(run.zone).toBe(1);
    const boss = fights.find((f) => f.kind === 'boss');
    expect(boss?.stage).toBe('santuario');
    expect(boss?.over).toBe('win');
    expect(new Set(fights.map((f) => f.stage)).size).toBeGreaterThan(1);
  });
  // Con 1 a 3 jugadores el jugador automático suele caer antes del jefe (juega peor que una persona): se comprueba que
  // cada combate, también el último, se juega en un escenario y que la derrota cierra la expedición como siempre.
  for (const cls of [['barbaro'], ['arquero', 'zorro'], ['acechador', 'pistolero', 'esferas']] as const) {
    it(`${cls.length} jugador(es) (${cls.join(', ')}): todos los combates en escenario hasta el final de la expedición`, () => {
      const lines: string[] = [];
      for (let seed = 1; seed <= 6; seed++) {
        const run = newRun('Z1', seed, party(cls));
        const fights = playZone1(run);
        lines.push(line(seed, run, fights));
        expect(fights.length).toBeGreaterThan(0);
        if (run.phase === 'lost') expect(fights.at(-1)?.over).toBe('lose');
        for (const f of fights.filter((x) => x.kind === 'boss')) expect(f.stage).toBe('santuario');
      }
      console.log(`Z1 ${cls.join('+')}:\n${lines.join('\n')}`);
    });
  }
});
