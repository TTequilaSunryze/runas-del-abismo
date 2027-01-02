import { describe, expect, it } from 'vitest';
import { makeEnemy } from '../src/content/enemies';
import { PLAYABLE } from '../src/core/classes/classes';
import { cast, createCombat, current, endTurn, strike } from '../src/core/combat/engine';
import { runAiTurn } from '../src/core/combat/ai';
import type { ClassId, GameEvent } from '../src/core/state';
import { buildFight, heroSpec, newRun, zoneOpts } from '../src/game/run';

const solo = (cls: ClassId) => newRun('R106', 77, [{ owner: 'a', name: 'H', cls, routes: ['base'] }]);
const origin = { x: 1, y: 3 };

describe('RDA 1.0.06 · equilibrio', () => {
  it('el guardado sin versión conserva la curva histórica del Abismo', () => {
    const run = solo('arquero');
    run.zone = 3; run.zoneFight = 5; run.kind = 'boss'; run.bossPick[3] = 0;
    const hp = () => buildFight(structuredClone(run)).units.find(u => u.ai === 'boss')!.maxHp;
    expect(run.balanceV).toBe(1);
    expect(hp()).toBeLessThan(300);
    delete run.balanceV;
    expect(hp()).toBe(2394);
  });

  it.each(PLAYABLE)('Explosivo de 2782 PV frente a %s a vida completa', cls => {
    const hero = heroSpec(solo(cls).heroes[0]!, origin);
    const bomb = makeEnemy('esqueleto', { x: 2, y: 3 }, 0, 1, { affixes: ['explosivo'] });
    bomb.hp = bomb.maxHp = 2782;
    const { state: s } = createCombat({ seed: 1, w: 9, h: 7, obstacles: [], units: [hero, bomb] });
    const h = s.units[0]!, events: GameEvent[] = [];
    strike(s, s.units[1]!, 5000, events, 'prueba');
    expect(events.filter(e => e.t === 'explode')).toHaveLength(1);
    expect(h.hp).toBeGreaterThan(0);
    expect(h.maxHp - h.hp).toBeLessThanOrEqual(20);
    expect(h.hp).toBeLessThan(h.maxHp);
  });

  it('Eco recuerda los 14 de Disparo arcano con tambor vacío aunque se recargue', () => {
    const save = solo('pistolero').heroes[0]!;
    save.skillRunes = { p2_disparo: ['r2_eco'] };
    const h = { ...heroSpec(save, origin), initiative: 99, crit: 0, power: 0, powerPhys: 0, powerMagic: 0 };
    const foe = makeEnemy('arquero', { x: 4, y: 3 });
    foe.hp = foe.maxHp = 500;
    const { state: s } = createCombat({ seed: 7, w: 9, h: 7, obstacles: [], units: [h, foe] });
    const u = s.units[0]!, target = s.units[1]!;
    u.drum = [];
    expect(cast(s, u.id, 'p2_disparo', target.pos).ok).toBe(true);
    expect(target.hp).toBe(486);
    u.drum = ['fire'];
    do endTurn(s, current(s)!.id); while (!s.over && current(s) !== u);
    expect(target.hp).toBe(479);
  });

  it('el Piromante puede atacar al resolver terreno sin impacto', () => {
    const hero = { ...heroSpec(solo('arquero').heroes[0]!, origin), initiative: 1 };
    const foe = makeEnemy('piromante', { x: 5, y: 3 }, 0, 1, zoneOpts(2, 0, 1, 'piromante'));
    const { state: s } = createCombat({ seed: 7, w: 9, h: 7, obstacles: [], units: [hero, foe] });
    runAiTurn(s);
    expect(s.units[1]!.ash?.intent).toBe('e_c_incendio');
    endTurn(s, s.units[0]!.id);
    expect(runAiTurn(s).some(e => e.t === 'cast' && e.spell === 'e_c_bola')).toBe(true);
  });
});
