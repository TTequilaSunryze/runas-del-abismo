/**
 * ART.MAP.POC.03 / ART.MAP.POC.04 / ART.MAP.07 — Asignación de los escenarios ilustrados a todos los combates.
 *
 * Desde ART.MAP.POC.04 los escenarios son el único tablero de combate del juego: el tablero clásico generado se retiró.
 * Desde ART.MAP.07 cada zona juega en sus cinco escenarios (veinte en total). Este módulo decide en qué sala se juega cada encuentro y adapta a ella lo que venía pensado para un rectángulo:
 *  - `stageCandidates`/`stageFor`: sala de un encuentro según su tipo y su tamaño (determinista, sin gastar el azar de
 *    la expedición: la misma clave da siempre la misma sala, también en cooperativo, donde sólo el anfitrión la calcula);
 *  - `stagedRoom`: una sala creada (editor) trasladada a un escenario, conservando enemigos, oleadas, objetivo e historia;
 *  - `relocateCombat`: migración de un combate guardado en el tablero clásico a un escenario, sin perder nada de su estado.
 *
 * No crea encuentros ni toca su composición: los enemigos, su escalado, los objetivos del jefe, las oleadas, las
 * recompensas y la progresión siguen saliendo del mismo código (`buildFight`). Lo único que cambia es el tablero.
 */
import type { CombatState, Pos } from '../core/state';
import type { RoomDef, RoomEnemy } from './salas';
import { engineCell, STAGES, stageGeometry, stageRoom, type StageDef } from './stages';

export type StageRole = 'combat' | 'elite' | 'boss';

/**
 * Salas preferidas por tipo de encuentro (dirección artística, ART.MAP.POC.04):
 * - Osario y Capilla Profanada: combates normales y élites;
 * - Cripta Inundada: encuentros de menor tamaño (su capacidad la deja fuera de los grandes);
 * - Mazmorras del Olvido: normales, élites y los que piden más superficie;
 * - Santuario Abisal: el jefe de la Zona 1.
 * Desde ART.MAP.07 son las salas de la Zona 1; cada zona tiene las suyas en `ZONE_STAGE_ROLES`.
 */
export const STAGE_ROLES: Record<StageRole, readonly string[]> = {
  combat: ['osario', 'capilla', 'cripta', 'mazmorras'],
  elite: ['mazmorras', 'osario', 'capilla'],
  boss: ['mazmorras', 'osario', 'santuario'],
};
/** Jefe de la Zona 1 (índice 0): siempre el Santuario Abisal si cabe. */
export const ZONE1_BOSS_STAGES: readonly string[] = ['santuario'];

/**
 * ART.MAP.07 — reparto por zona (índice de ZONES) y tipo de encuentro, según la asignación de MNT.01 §6.E: cuatro salas
 * para los combates normales, cuatro para las élites (incluida la del jefe, la más amplia) y la sala del jefe para los
 * dos jefes de cada zona. La Zona 1 conserva exactamente el reparto anterior.
 */
export const ZONE_STAGE_ROLES: readonly Readonly<Record<StageRole, readonly string[]>>[] = [
  { ...STAGE_ROLES, boss: ZONE1_BOSS_STAGES },
  {
    combat: ['bosque_claro', 'bosque_hondonada', 'bosque_templo', 'bosque_nido'],
    elite: ['bosque_claro', 'bosque_templo', 'bosque_nido', 'bosque_corazon'],
    boss: ['bosque_corazon'],
  },
  {
    combat: ['ceniza_plaza', 'ceniza_forja', 'ceniza_catedral', 'ceniza_falla'],
    elite: ['ceniza_plaza', 'ceniza_forja', 'ceniza_catedral', 'ceniza_trono'],
    boss: ['ceniza_trono'],
  },
  {
    combat: ['abismo_umbral', 'abismo_entranas', 'abismo_santuario', 'abismo_prision'],
    elite: ['abismo_umbral', 'abismo_santuario', 'abismo_prision', 'abismo_corazon'],
    boss: ['abismo_corazon'],
  },
];

/** Zona cuyas salas se usan: la del combate o, si no tiene escenarios propios, la Zona 1. */
const stageZone = (zone: number): number => (ZONE_STAGE_ROLES[zone] ? zone : 0);

/** Ocupación máxima del tablero: unidades / casillas libres. 0,2 deja holgura para moverse con el grupo completo. */
export const STAGE_DENSITY = 0.2;

/** Casillas pisables y sin obstáculo de un escenario. */
export function stageFreeCells(def: StageDef): number {
  const g = stageGeometry(def), blocked = new Set(def.blocks.filter((b) => b.movement).flatMap((b) => b.cells.map((k) => { const p = engineCell(g, k); return `${p.x},${p.y}`; })));
  return [...g.walk].filter((k) => !blocked.has(k)).length;
}
/** Unidades que caben en el escenario con la ocupación máxima. */
export const stageCapacity = (def: StageDef): number => Math.floor(stageFreeCells(def) * STAGE_DENSITY);

/**
 * Hash FNV-1a de 32 bits con mezcla final (fmix32 de MurmurHash3): elige sin consumir el generador de la expedición.
 * La mezcla final hace falta porque los bits bajos de FNV-1a sólo dependen de los bits bajos de la entrada: con
 * `% 4`, claves como «…:0:0:…» y «…:1:1:…» caían siempre en la misma sala.
 */
export function stageHash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}

/** Escenarios de una zona (los de la Zona 1 para una zona sin escenarios propios). */
export const zoneStages = (zone: number): StageDef[] => Object.values(STAGES).filter((d) => d.zone === stageZone(zone));
const byCapacity = (a: StageDef, b: StageDef): number => stageCapacity(b) - stageCapacity(a) || a.id.localeCompare(b.id);

/**
 * Las salas de la zona en orden de preferencia para un encuentro de `units` unidades. La primera es la elegida; las
 * demás son el relevo si el reparto no cabe (nunca se vuelve a un tablero generado ni se sale de la zona):
 *  1. las preferidas del tipo con sitio suficiente, empezando por la que marca el hash de `key`;
 *  2. el resto de salas de la zona con sitio, de más a menos amplia;
 *  3. las que no llegan a la ocupación ideal, de más a menos amplia (el grupo cabe igual, sólo va más apretado).
 */
export function stageCandidates(zone: number, role: StageRole, key: string, units: number): StageDef[] {
  const ids = ZONE_STAGE_ROLES[stageZone(zone)]![role];
  const fits = (d: StageDef): boolean => stageCapacity(d) >= units;
  const preferred = ids.map((id) => STAGES[id]).filter((d): d is StageDef => !!d && fits(d));
  const turn = preferred.length ? stageHash(key) % preferred.length : 0;
  const first = [...preferred.slice(turn), ...preferred.slice(0, turn)];
  const rest = zoneStages(zone).filter((d) => !first.includes(d));
  return [...first, ...rest.filter(fits).sort(byCapacity), ...rest.filter((d) => !fits(d)).sort(byCapacity)];
}

/** Escenario de un encuentro (siempre hay uno: ver `stageCandidates`). */
export const stageFor = (zone: number, role: StageRole, key: string, units: number): StageDef => stageCandidates(zone, role, key, units)[0]!;

/** Tablero del motor que sale de un escenario: tamaño, obstáculos, vacíos y casillas de inicio (ya en coordenadas del motor). */
export interface StageLayout {
  def: StageDef;
  w: number;
  h: number;
  obstacles: Pos[];
  voids: Pos[];
  starts: Pos[];
}

const parseKey = (k: string): Pos => { const [x, y] = k.split(',').map(Number) as [number, number]; return { x, y }; };
const keyOf = (p: Pos): string => `${p.x},${p.y}`;

export function stageLayout(def: StageDef): StageLayout {
  const room = stageRoom(def);
  const of = (kind: string): Pos[] => Object.entries(room.cells).filter(([, v]) => v === kind).map(([k]) => parseKey(k));
  return { def, w: room.w, h: room.h, obstacles: of('wall'), voids: of('void'), starts: room.starts.map((p) => ({ ...p })) };
}

/** Casillas pisables y libres de obstáculo de un escenario, en orden estable (fila a fila). */
export function stageOpenCells(def: StageDef): Pos[] {
  const room = stageRoom(def), out: Pos[] = [];
  for (let y = 0; y < room.h; y++) for (let x = 0; x < room.w; x++) if (!room.cells[`${x},${y}`]) out.push({ x, y });
  return out;
}

/**
 * Traslado proporcional de una casilla de un tablero `fw`×`fh` a la casilla abierta más cercana del escenario que
 * cumpla `ok` (distancia de Manhattan; a igualdad, la primera en orden de fila). Null si ninguna lo cumple.
 */
function mapper(def: StageDef, fw: number, fh: number): (p: Pos, ok?: (q: Pos) => boolean) => Pos | null {
  const room = stageRoom(def), open = stageOpenCells(def);
  const sx = (room.w - 1) / Math.max(1, fw - 1), sy = (room.h - 1) / Math.max(1, fh - 1);
  return (p, ok = () => true) => {
    const t = { x: Math.round(p.x * sx), y: Math.round(p.y * sy) };
    let best: Pos | null = null, bd = Infinity;
    for (const q of open) {
      if (!ok(q)) continue;
      const d = Math.abs(q.x - t.x) + Math.abs(q.y - t.y);
      if (d < bd) { bd = d; best = q; }
    }
    return best ? { ...best } : null;
  };
}

/**
 * Sala creada (editor de salas) trasladada a un escenario. Se conservan su nombre, tipo, objetivo, historia, recompensa,
 * enemigos con sus ajustes y oleadas; las posiciones se trasladan en proporción a la casilla libre más cercana. Del
 * terreno pintado sólo pasan las trampas, charcos y raíces (no se dibujan muros, calderos ni abismos sobre una ilustración
 * que no los tiene): la forma, los obstáculos y las casillas de inicio son los del escenario.
 */
export function stagedRoom(r: RoomDef, def: StageDef): RoomDef {
  const base = stageRoom(def), map = mapper(def, r.w, r.h);
  const starts = new Set(base.starts.map(keyOf));
  const cells = { ...base.cells };
  for (const [k, v] of Object.entries(r.cells)) {
    if (v !== 'trap' && v !== 'puddle' && v !== 'root') continue;
    const p = map(parseKey(k), (q) => !starts.has(keyOf(q)) && !cells[keyOf(q)]);
    if (p) cells[keyOf(p)] = v;
  }
  // los de una misma oleada no comparten casilla; ninguno sale sobre una casilla de inicio
  const taken = new Map<number, Set<string>>();
  const enemies: RoomEnemy[] = r.enemies.map((e) => {
    const wave = Math.max(1, e.wave ?? 1), used = taken.get(wave) ?? new Set<string>();
    taken.set(wave, used);
    const p = map({ x: e.x, y: e.y }, (q) => !starts.has(keyOf(q)) && !used.has(keyOf(q)) && cells[keyOf(q)] !== 'trap')
      ?? map({ x: e.x, y: e.y }, (q) => !starts.has(keyOf(q))) ?? { x: e.x, y: e.y };
    used.add(keyOf(p));
    return { ...e, x: p.x, y: p.y };
  });
  return { ...r, w: base.w, h: base.h, cells, starts: base.starts, enemies };
}

/** Unidades que ocupa una sala creada con `players` jugadores (para elegir un escenario con sitio). */
export const roomUnits = (r: RoomDef, players: number): number => players + r.enemies.filter((e) => (e.min ?? 1) <= players && (e.wave ?? 0) <= 1).length;

/**
 * Migración de un combate guardado en el tablero clásico (sin `stage`) a un escenario. No gasta azar ni cambia ninguna
 * cifra: vida, estados, turnos, ronda, oleadas, marcas y objetivos quedan igual; sólo cambian las casillas.
 *  - forma, muros y vacíos: los del escenario; el terreno generado que la ilustración no muestra (muros, braseros,
 *    abismos, raíces y fuego del tablero anterior) desaparece; trampas, charcos y cepos se trasladan;
 *  - posiciones: traslado proporcional a la casilla libre más cercana; las unidades vivas nunca comparten casilla;
 *  - colocación inicial pendiente: los héroes vuelven a las casillas de inicio del escenario.
 * Las posiciones anidadas (marcas, ecos, ataques anunciados, oleadas…) se trasladan con el mismo criterio; los
 * desplazamientos relativos (`offset`) no son casillas y no se tocan.
 */
export function relocateCombat(c: CombatState, def: StageDef): void {
  const fw = c.w, fh = c.h, layout = stageLayout(def), map = mapper(def, fw, fh);
  const open = new Set(stageOpenCells(def).map(keyOf));
  const starts = layout.starts.map(keyOf);
  const remap = (p: Pos): Pos => map(p) ?? { ...layout.starts[0]! };
  const remapKey = (k: string): string => keyOf(remap(parseKey(k)));
  // unidades vivas: casillas propias; con la colocación pendiente, los héroes a las de inicio
  const used = new Set<string>();
  const alive = c.units.filter((u) => u.hp > 0);
  const deploying = !!c.deploy;
  if (deploying) {
    alive.filter((u) => u.team === 'hero').forEach((u, i) => {
      const k = starts.find((s) => !used.has(s)) ?? starts[i % starts.length]!;
      u.pos = parseKey(k); used.add(k);
    });
  }
  for (const u of alive) {
    if (deploying && u.team === 'hero') continue;
    u.pos = map(u.pos, (q) => !used.has(keyOf(q)) && (!deploying || !starts.includes(keyOf(q)))) ?? remap(u.pos);
    used.add(keyOf(u.pos));
  }
  for (const u of c.units.filter((x) => x.hp <= 0)) u.pos = remap(u.pos);
  // terreno
  const free = (k: string): boolean => open.has(k) && !used.has(k);
  const moveList = (list: string[] | undefined): string[] => [...new Set((list ?? []).map(remapKey).filter(free))];
  c.traps = moveList(c.traps);
  c.puddles = moveList(c.puddles);
  c.abyss = []; c.braziers = []; c.roots = []; c.fire = {};
  c.voids = layout.voids.map(keyOf);
  c.obstacles = [...layout.obstacles.map(keyOf), ...c.voids];
  if (c.snares) c.snares = c.snares.map((s) => ({ ...s, k: remapKey(s.k) }));
  if (c.deploy) c.deploy = { ...c.deploy, cells: starts.filter((k) => !c.units.some((u) => u.hp > 0 && u.team !== 'hero' && keyOf(u.pos) === k)) };
  if (c.circuitSeals) c.circuitSeals = c.circuitSeals.map((s) => ({ ...s, cells: [...new Set(s.cells.map(remapKey))] }));
  // posiciones anidadas: cualquier objeto { x, y } numérico fuera de `offset` y de `pos` de las unidades (ya hechas)
  const seen = new Set<object>(c.units.map((u) => u.pos));
  const walk = (v: unknown, keyName: string): void => {
    if (!v || typeof v !== 'object' || seen.has(v as object)) return;
    seen.add(v as object);
    if (Array.isArray(v)) { v.forEach((x) => walk(x, keyName)); return; }
    const o = v as Record<string, unknown>;
    if (keyName !== 'offset' && typeof o.x === 'number' && typeof o.y === 'number' && Object.keys(o).length === 2) {
      const p = remap({ x: o.x, y: o.y }); o.x = p.x; o.y = p.y; return;
    }
    for (const [k, x] of Object.entries(o)) walk(x, k);
  };
  walk(c.units, 'units'); walk(c.marks, 'marks'); walk(c.waves, 'waves'); walk(c.catacombHazards, 'catacombHazards');
  c.w = layout.w; c.h = layout.h;
  c.stage = def.id;
  c.biome = def.name;
}
