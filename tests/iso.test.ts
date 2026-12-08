import { describe, expect, it } from 'vitest';
import { isoCell, isoPoint, isoSize, setStageProjection } from '../src/render/board';
import { STAGES, stageGeometry } from '../src/game/stages';

// ART.MAP.POC.04: la única proyección es la de los escenarios ilustrados (la isométrica generada se retiró).
describe('proyección de los escenarios', () => {
  it('casilla → imagen → casilla devuelve la misma casilla en las cinco salas', () => {
    for (const def of Object.values(STAGES)) {
      const g = stageGeometry(def);
      setStageProjection(def);
      for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
        const p = isoPoint(x + 0.5, y + 0.5), q = isoCell(p.x, p.y);
        expect(Math.floor(q.x), def.id).toBe(x); expect(Math.floor(q.y), def.id).toBe(y);
      }
    }
    setStageProjection(null);
  });
  it('todas las casillas pisables caen dentro de la ilustración', () => {
    for (const def of Object.values(STAGES)) {
      const g = stageGeometry(def), s = (setStageProjection(def), isoSize());
      expect([s.w, s.h]).toEqual([...def.size]);
      for (const k of g.walk) {
        const [x, y] = k.split(',').map(Number) as [number, number], p = isoPoint(x + 0.5, y + 0.5);
        expect(p.x, `${def.id} ${k}`).toBeGreaterThanOrEqual(0); expect(p.x).toBeLessThanOrEqual(s.w);
        expect(p.y, `${def.id} ${k}`).toBeGreaterThanOrEqual(0); expect(p.y).toBeLessThanOrEqual(s.h);
      }
    }
    setStageProjection(null);
  });
});

import { sheetDir } from '../src/render/board';
describe('hojas de 8 direcciones', () => {
  // filas: S, SE, E, NE, N, NW, W, SW
  it('cada desplazamiento en casillas mira hacia donde se ve en pantalla', () => {
    expect(sheetDir(1, 1)).toBe(0); // abajo en pantalla: S
    expect(sheetDir(1, 0)).toBe(1); // abajo a la derecha: SE
    expect(sheetDir(1, -1)).toBe(2); // derecha: E
    expect(sheetDir(0, -1)).toBe(3); // arriba a la derecha: NE
    expect(sheetDir(-1, -1)).toBe(4); // arriba: N
    expect(sheetDir(-1, 0)).toBe(5); // arriba a la izquierda: NW
    expect(sheetDir(-1, 1)).toBe(6); // izquierda: W
    expect(sheetDir(0, 1)).toBe(7); // abajo a la izquierda: SW
  });
});
