// Ritmo de cada zona: entre 4 y 9 combates comunes y siempre al menos un élite antes de la sala del jefe.
// El «?» es casi siempre un evento y hay eventos comunes para todas las zonas.
import { describe, expect, it } from 'vitest';
import { allPaths, makeActMap, pathStats } from '../src/game/map';
import { COMMON_EVENTS } from '../src/content/commonEvents';
import { UNKNOWN_ODDS, newRun, resolveNode } from '../src/game/run';
import { UNKNOWN_ROOM_WEIGHTS_NO_TREASURE } from '../src/game/expeditionMap';
import { newRunClassic } from './helpers';

describe('reglas de la zona', () => {
  it('cada ruta tiene de 4 a 9 combates comunes y al menos un élite', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const m = makeActMap({ rng: seed * 104729 });
      for (const p of allPaths(m)) {
        const st = pathStats(m, p);
        expect(st.fights).toBeGreaterThanOrEqual(4);
        expect(st.fights).toBeLessThanOrEqual(9);
        expect(st.elites).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it('el «?» es un evento la mayoría de las veces', () => {
    expect(UNKNOWN_ODDS.combat + UNKNOWN_ODDS.cage + UNKNOWN_ODDS.sangre).toBeLessThan(0.25);
    // cada regla frente a su probabilidad teórica, con un margen de cuatro desviaciones típicas
    const N = 2000, P = [{ owner: 'me', name: 'Yo', cls: 'carcelero' as const, routes: ['base'] }];
    for (const [make, p] of [
      [(seed: number) => newRunClassic('Q', seed, P), 1 - Object.values(UNKNOWN_ODDS).reduce((a, b) => a + b, 0)],
      [(seed: number) => newRun('Q', seed, P), UNKNOWN_ROOM_WEIGHTS_NO_TREASURE.event / 100],
    ] as const) {
      expect(p).toBeGreaterThan(0.6);
      let events = 0;
      for (let seed = 1; seed <= N; seed++) if (resolveNode(make(seed), 'event') === 'event') events++;
      expect(Math.abs(events / N - p)).toBeLessThan(4 * Math.sqrt(p * (1 - p) / N));
    }
  });

  it('los eventos comunes se aplican sin errores', () => {
    expect(COMMON_EVENTS.length).toBeGreaterThanOrEqual(10);
    for (const ev of COMMON_EVENTS) for (let i = 0; i < ev.options.length; i++) {
      const run = newRunClassic('C', 7 + i, [{ owner: 'a', name: 'A', cls: 'carcelero', routes: ['base'] }, { owner: 'b', name: 'B', cls: 'barbaro', routes: ['base'] }]);
      const text = ev.options[i]!.apply(run);
      expect(text.length).toBeGreaterThan(0);
      for (const h of run.heroes) expect(h.hp).toBeGreaterThan(0);
    }
  });
});
