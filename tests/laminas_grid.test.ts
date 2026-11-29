// Láminas en rejilla de los héroes (4×4), de la Esfera oscura (4×1) y de la Semilla oscura (4×3).
//
// Comprueba el contrato entre el arte y el motor (src/render/gridrig.ts):
//  - el motor recorta con ancho = imagen / columnas y alto = imagen / filas, así que la imagen debe dividirse
//    exacta entre su rejilla (el tamaño en píxeles no está fijado en ningún sitio);
//  - cada hechizo de cada clase tiene su animación, y las filas que pide existen en la lámina;
//  - la línea temporal (fotograma de impacto, duración, bucles) nunca devuelve una columna inexistente,
//    que era lo que hacía desaparecer al personaje.
// @ts-expect-error: módulo de Node en los tests
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SPELLS } from '../src/core/classes/spells';
import { GRID_RIGS, ORB_RIG, SEED_RIG, frameSize, hurtMs, rigFrame, rigLoop, rigSequence, rigSpan, rigTiming } from '../src/render/gridrig';

/** Ancho y alto de un PNG, leídos de su cabecera IHDR. */
function pngSize(path: string): { w: number; h: number } {
  const b = readFileSync(path);
  expect(b.subarray(1, 4).toString('ascii'), `${path} no es un PNG`).toBe('PNG');
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}
/** Tipo de color del PNG: 6 = RGBA, 4 = gris con alfa, 3 = paleta (lleva tRNS si tiene transparencia). */
function hasAlpha(path: string): boolean {
  const b = readFileSync(path);
  const type = b.readUInt8(25);
  // el bloque tRNS (transparencia de una paleta) se busca por su nombre en ASCII
  return type === 4 || type === 6 || (type === 3 && b.toString('latin1').includes('tRNS'));
}

/** Prefijo de los hechizos de cada clase en el catálogo. */
const PREFIX: Record<string, string> = { barbaro: 'b_', carcelero: 'k_', acechador: 's_', esferas: 't_', pistolero: 'g_', arquitecto: 'r_' };

describe('láminas: archivo y rejilla', () => {
  const all = [
    ...Object.entries(GRID_RIGS).map(([k, r]) => [k, r.file, r.cols, r.rows] as const),
    ['esfera oscura', ORB_RIG.file, ORB_RIG.cols, ORB_RIG.rows] as const,
    ['semilla oscura', SEED_RIG.file, SEED_RIG.cols, SEED_RIG.rows] as const,
  ];
  for (const [name, file, cols, rows] of all) {
    it(`${name}: existe, se divide exacta en ${cols}×${rows} y tiene transparencia`, () => {
      const path = `public/${file}`;
      expect(existsSync(path), `falta ${path}`).toBe(true);
      const { w, h } = pngSize(path);
      // el motor mide el fotograma en la imagen: si no se divide exacta, los fotogramas se montan unos sobre otros
      expect(w % cols, `${name}: ${w} px no se reparten en ${cols} columnas`).toBe(0);
      expect(h % rows, `${name}: ${h} px no se reparten en ${rows} filas`).toBe(0);
      expect(hasAlpha(path), `${name} sin transparencia`).toBe(true);
    });
  }

  it('el fotograma se mide en la imagen, no con medidas fijas', () => {
    expect(frameSize({ naturalWidth: 1408, naturalHeight: 832 }, 4, 4)).toEqual({ w: 352, h: 208 });
    // otra resolución de la misma lámina: el recorte se adapta solo
    expect(frameSize({ naturalWidth: 704, naturalHeight: 416 }, 4, 4)).toEqual({ w: 176, h: 104 });
  });
});

describe('láminas: cada hechizo tiene su animación', () => {
  for (const [cls, rig] of Object.entries(GRID_RIGS)) {
    it(`${cls}: todos sus hechizos están mapeados a filas que existen`, () => {
      const kit = Object.keys(SPELLS).filter((id) => id.startsWith(PREFIX[cls]!));
      expect(kit.length).toBeGreaterThan(0);
      const sinMapa = kit.filter((id) => !rig.spells[id]);
      expect(sinMapa, `${cls}: hechizos que caen en la animación genérica`).toEqual([]);
      for (const [id, seq] of Object.entries(rig.spells)) {
        expect(SPELLS[id], `${cls}: ${id} no existe en el catálogo`).toBeDefined();
        for (const a of seq) {
          const anim = rig.anims[a];
          expect(anim, `${cls}: ${id} pide la animación «${a}», que no existe`).toBeDefined();
          expect(anim!.row).toBeLessThan(rig.rows);
          for (const col of anim!.frames ?? [0, 1, 2, 3]) expect(col).toBeLessThan(rig.cols);
        }
      }
    });
  }

  it('fila 0 es el reposo en todas las láminas', () => {
    for (const rig of Object.values(GRID_RIGS)) expect(rig.anims[rig.idle]!.row).toBe(0);
  });

  it('la Tejedora canaliza (fila 1) y detona (fila 2) en el impacto', () => {
    const rig = GRID_RIGS.esferas!;
    expect(rigSequence(rig, 't_implosion', true).map((a) => rig.anims[a]!.row)).toEqual([1, 2]);
    expect(rigSequence(rig, 't_semilla', false).map((a) => rig.anims[a]!.row)).toEqual([1]);
  });

  it('el Carcelero barre con la guadaña, lanza la cadena y usa las almas', () => {
    const rig = GRID_RIGS.carcelero!;
    const row = (id: string): number => rig.anims[rigSequence(rig, id, !!SPELLS[id]?.dmg)[0]!]!.row;
    expect(row('k_guadana')).toBe(1);
    expect(row('k_sentencia')).toBe(2);
    expect(row('k_linterna')).toBe(3);
  });
});

describe('láminas: línea temporal', () => {
  for (const [cls, rig] of Object.entries(GRID_RIGS)) {
    it(`${cls}: ningún instante devuelve una columna o fila inexistente`, () => {
      const seqs = [...Object.values(rig.spells), rig.dmg, rig.util];
      for (const seq of seqs) {
        const { ms, hit } = rigTiming(rig, seq);
        expect(hit).toBeGreaterThanOrEqual(0);
        expect(hit).toBeLessThan(ms);
        // antes de empezar no hay fotograma (no un índice negativo); al acabar, tampoco
        expect(rigFrame(rig, seq, -50)).toBeNull();
        expect(rigFrame(rig, seq, ms + 1)).toBeNull();
        for (let t = 0; t < ms; t += 17) {
          const f = rigFrame(rig, seq, t)!;
          expect(f, `${cls} ${seq.join('+')} a ${t} ms`).not.toBeNull();
          expect(f.col).toBeGreaterThanOrEqual(0);
          expect(f.col).toBeLessThan(rig.cols);
          expect(f.row).toBeLessThan(rig.rows);
        }
      }
      // reposo en bucle, también con reloj y desfase negativos
      for (const now of [-99999, -1, 0, 1, 12345.6, 9e9]) {
        const f = rigLoop(rig, rig.idle, now, -397);
        expect(f.col).toBeGreaterThanOrEqual(0);
        expect(f.col).toBeLessThan(rig.cols);
      }
      if (rig.move) for (const k of [-1, 0, 0.5, 0.999, 1, 2]) expect(rigSpan(rig, rig.move, k).col).toBeLessThan(rig.cols);
      if (rig.hurt) expect(hurtMs(rig)).toBeGreaterThan(0);
    });
  }

  it('el golpe del ataque cae en su fotograma de impacto', () => {
    const rig = GRID_RIGS.barbaro!;
    const { hit } = rigTiming(rig, ['attack']);
    expect(rigFrame(rig, ['attack'], hit)!.col).toBe(rig.anims.attack!.hit);
  });
});
