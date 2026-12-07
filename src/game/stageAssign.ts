/**
 * ART.MAP.POC.03 — Asignación de los escenarios ilustrados a los encuentros existentes.
 *
 * No crea encuentros ni toca su composición: los enemigos, su escalado, los objetivos del jefe, las oleadas, las
 * recompensas y la progresión siguen saliendo del mismo código (`buildFight`). Lo único que cambia es el tablero: en vez
 * de un rectángulo con terreno generado, la forma, los obstáculos y las casillas de inicio de una ilustración.
 *
 * Sólo se usa en expediciones creadas con la marca `stages` (parámetro de prueba `?escenarios`): las partidas oficiales y
 * las guardadas juegan exactamente igual que antes. La elección es determinista (no gasta el azar de la expedición): la
 * misma semilla, el mismo paso del mapa y el mismo combate dan siempre el mismo escenario, también en cooperativo.
 */
import type { Pos } from '../core/state';
import { engineCell, STAGES, stageGeometry, stageRoom, type StageDef } from './stages';

export type StageRole = 'combat' | 'elite' | 'boss';

/**
 * Escenarios por zona (índice de ZONES) y tipo de encuentro. Zona 1 = índice 0 (Las Catacumbas Olvidadas).
 * - combates normales: las cuatro salas comunes;
 * - élites: las salas con más superficie y obstáculos que dan juego (las Mazmorras primero);
 * - jefe: el Santuario Abisal.
 */
export const ZONE_STAGES: Partial<Record<number, Record<StageRole, string[]>>> = {
  0: { combat: ['osario', 'capilla', 'cripta', 'mazmorras'], elite: ['mazmorras', 'osario', 'capilla'], boss: ['santuario'] },
};

/** Ocupación máxima del tablero: unidades / casillas libres. 0,2 deja holgura para moverse con el grupo completo. */
export const STAGE_DENSITY = 0.2;

/** Casillas pisables y sin obstáculo de un escenario. */
export function stageFreeCells(def: StageDef): number {
  const g = stageGeometry(def), blocked = new Set(def.blocks.filter((b) => b.movement).flatMap((b) => b.cells.map((k) => { const p = engineCell(g, k); return `${p.x},${p.y}`; })));
  return [...g.walk].filter((k) => !blocked.has(k)).length;
}
/** Unidades que caben en el escenario con la ocupación máxima. */
export const stageCapacity = (def: StageDef): number => Math.floor(stageFreeCells(def) * STAGE_DENSITY);

/** Hash FNV-1a de 32 bits: elige sin consumir el generador de la expedición. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

/**
 * Escenario para un encuentro, o null si la zona no tiene o ninguno tiene sitio para `units` unidades (entonces se juega
 * en el tablero de siempre). `key` identifica el combate (semilla, zona, paso del mapa y número de combate).
 */
export function stageFor(zone: number, role: StageRole, key: string, units: number): StageDef | null {
  const ids = ZONE_STAGES[zone]?.[role] ?? [];
  const fit = ids.map((id) => STAGES[id]).filter((d): d is StageDef => !!d && stageCapacity(d) >= units);
  return fit.length ? fit[hash(key) % fit.length]! : null;
}

/** Tablero del motor que sale de un escenario: tamaño, obstáculos, vacíos y casillas de inicio (ya en coordenadas del motor). */
export interface StageLayout {
  def: StageDef;
  w: number;
  h: number;
  obstacles: Pos[];
  voids: Pos[];
  starts: Pos[];
}

export function stageLayout(def: StageDef): StageLayout {
  const room = stageRoom(def), pos = (k: string): Pos => { const [x, y] = k.split(',').map(Number) as [number, number]; return { x, y }; };
  const of = (kind: string): Pos[] => Object.entries(room.cells).filter(([, v]) => v === kind).map(([k]) => pos(k));
  return { def, w: room.w, h: room.h, obstacles: of('wall'), voids: of('void'), starts: room.starts.map((p) => ({ ...p })) };
}
