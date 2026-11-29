// Láminas 4x4 de los héroes: que el archivo exista, tenga la cuadrícula esperada y esté recortado
// con alfa. Si alguien regenera el arte con otro tamaño de celda, este test lo canta antes que el juego.
// @ts-expect-error: módulo de Node en los tests
import { readFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Clases con lámina en cuadrícula (deben coincidir con HERO_SHEETS en src/render/board.ts). */
const GRID_CLASSES = ['barbaro', 'carcelero', 'arquitecto', 'acechador', 'esferas', 'pistolero'];
const CELL = 112;
const COLS = 4;
const ROWS = 4;

/** Ancho y alto de un PNG, leídos de su cabecera IHDR. */
function pngSize(path: string): { w: number; h: number } {
  const b = readFileSync(path);
  expect(b.subarray(1, 4).toString('ascii'), `${path} no es un PNG`).toBe('PNG');
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}
/** Tipo de color del PNG: 6 = RGBA, 4 = gris con alfa, 3 = paleta (puede llevar tRNS). */
const pngColorType = (path: string): number => readFileSync(path).readUInt8(25);

describe('láminas 4x4 de los héroes', () => {
  for (const cls of GRID_CLASSES) {
    const file = `public/iso/units/${cls}_grid.png`;

    it(`${cls}: existe y mide ${COLS * CELL}x${ROWS * CELL}`, () => {
      expect(existsSync(file), `falta ${file}`).toBe(true);
      const { w, h } = pngSize(file);
      // 4 columnas de fotogramas x 4 filas de estado (reposo, habilidad, ataque, reacción)
      expect(w).toBe(COLS * CELL);
      expect(h).toBe(ROWS * CELL);
    });

    it(`${cls}: lleva canal alfa (el fondo está recortado)`, () => {
      expect([4, 6]).toContain(pngColorType(file));
    });
  }

  it('las esferas oscuras son una sola fila de 4 fotogramas', () => {
    const file = 'public/iso/units/orbe_grid.png';
    expect(existsSync(file), `falta ${file}`).toBe(true);
    const { w, h } = pngSize(file);
    expect(w).toBe(COLS * CELL);
    expect(h).toBe(CELL);
    expect([4, 6]).toContain(pngColorType(file));
  });

  it('todas las clases con lámina están registradas en board.ts', () => {
    const src = readFileSync('src/render/board.ts', 'utf8');
    for (const cls of GRID_CLASSES) expect(src, `${cls} sin registrar`).toContain(`gridSheet('${cls}'`);
    // el tamaño de celda del código y el del arte no pueden divergir
    expect(src).toContain(`const GRID_CELL = ${CELL};`);
    expect(src).toContain(`const ORB_CELL = ${CELL};`);
  });

  it('cada lámina mapea los cuatro estados a filas distintas', () => {
    const src = readFileSync('src/render/board.ts', 'utf8');
    for (const cls of GRID_CLASSES) {
      const m = src.match(new RegExp(`gridSheet\\('${cls}', \\{([^}]*)\\}`));
      expect(m, `${cls} sin mapa de filas`).toBeTruthy();
      const rows = [...m![1]!.matchAll(/(\w+):\s*(\d+)/g)];
      // reposo, habilidad, ataque y reacción, cada uno en su fila
      expect(rows.map(([, k]) => k).sort()).toEqual(['attack', 'cast', 'hurt', 'idle']);
      expect(new Set(rows.map(([, , v]) => v)).size, `${cls} repite fila`).toBe(4);
      for (const [, , v] of rows) expect(Number(v)).toBeLessThan(ROWS);
    }
  });
});
