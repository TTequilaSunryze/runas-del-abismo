// Ritmo de juego. Dos perfiles, independientes de los multiplicadores de vida A/B/C:
//  - «map»   (mapa compacto): 9 salas por zona contando el jefe, con economía y escalado compensados.
//  - «tempo» (tiempos ágiles): menos espera entre turnos de la IA y unidades auxiliares, despliegue cooperativo con
//    límite y fin de turno automático opcional (preferencia de cada jugador, apagada por defecto).
//
// Fase 1.3: los dos son el ritmo PREDETERMINADO de las expediciones nuevas (RunState.rhythm = RHYTHM). Las partidas
// guardadas antes no tienen esa marca y terminan con su configuración original: ritmo clásico, o el de su experimento de
// la Fase 1.2 (RunState.exp.map / exp.tempo). La marca viaja con la partida (reanudación y sincronización cooperativa).
//
// Todos los valores están aquí. Revertir a la Fase 1.2: que newRun no ponga la marca (ver rhythmFor).

import { SPELLS } from '../core/classes/spells';
import { castProblem, usableMp } from '../core/combat/engine';
import type { CombatState, Unit } from '../core/state';
import { COMPACT_MAP, OFFICIAL_MAP, type MapProfile } from './map';
import type { RunState } from './run';

export interface Pace { map: boolean; tempo: boolean }

/** Fase 1.3: versión de ritmo con la que se crean las expediciones nuevas (mapa compacto y tiempos ágiles). */
export const RHYTHM = 2;
/**
 * Retos diarios: los de esta fecha en adelante se juegan con el nuevo ritmo; los anteriores, con el clásico, para no
 * cambiar de forma retroactiva un reto ni su clasificación (la puntuación depende de las salas y las bajas).
 * Ajustar a la fecha en que se publique esta versión.
 */
export const DAILY_RHYTHM_FROM = '2026-12-01';
/** Marca de ritmo para una expedición nueva (undefined = ritmo clásico). */
export const rhythmFor = (opts: { daily?: string | null; classic?: boolean } = {}): number | undefined =>
  (opts.classic || (opts.daily && opts.daily < DAILY_RHYTHM_FROM) ? undefined : RHYTHM);

type PaceRun = Pick<RunState, 'exp'> & Partial<Pick<RunState, 'daily' | 'arena' | 'rhythm'>>;

/**
 * Perfiles activos de una partida. Nunca en duelos. Las expediciones con la marca de la Fase 1.3 usan los dos; las
 * anteriores, solo los de su experimento de la Fase 1.2 (que no existían en el reto diario).
 */
export function paceOf(run: PaceRun | null | undefined): Pace {
  if (!run || run.arena) return { map: false, tempo: false };
  if (run.rhythm === RHYTHM) return { map: true, tempo: true };
  if (!run.exp || run.daily) return { map: false, tempo: false };
  return { map: run.exp.map === true, tempo: run.exp.tempo === true };
}
/** Etiqueta del perfil para la telemetría ('' = oficial). */
export const paceLabel = (p: Pace): string => [p.map ? 'map' : '', p.tempo ? 'tempo' : ''].filter(Boolean).join('+');

// ---------------------------------------------------------------------------------------------------------
// Mapa compacto: economía, recompensas y escalado
// ---------------------------------------------------------------------------------------------------------

/**
 * Compensaciones del mapa compacto (≈5 combates por zona en vez de ≈8): mismo oro y objetos por zona,
 * misma curva de profundidad hasta el jefe y una runa extra en lugar de la segunda élite.
 */
export const COMPACT = {
  /** multiplicador del oro de cada combate ganado */
  goldMul: 1.5,
  /** probabilidad extra de objeto en combates normales (élites y jefes ya sueltan siempre) y su tope */
  dropBonus: 0.25,
  dropCap: 0.95,
  /** profundidad de los enemigos: ⌊combates de la zona × 1,5⌋ (con el mismo tope de siempre) */
  depthMul: 1.5,
  /** opciones de la mejora de habilidad tras el segundo combate ganado de la zona */
  upgradeChoices: 2,
} as const;

/** Perfil del generador de mapas de la partida. */
export const mapProfileOf = (run: PaceRun | null | undefined): MapProfile => (paceOf(run).map ? COMPACT_MAP : OFFICIAL_MAP);

/** Profundidad de los enemigos según los combates ganados en la zona (oficial: combates de la zona, con tope). */
export function zoneDepth(run: Pick<RunState, 'zoneFight'> & PaceRun, cap = 5): number {
  const f = paceOf(run).map ? Math.floor(run.zoneFight * COMPACT.depthMul) : run.zoneFight;
  return Math.min(cap, f);
}

/** Banderas de partida de las recompensas tempranas (una sola vez por zona, aunque se repita el cierre del combate). */
export const earlyRuneFlag = (zone: number): string => `p12_runa_z${zone}`;
export const earlyUpFlag = (zone: number): string => `p12_mejora_z${zone}`;

// ---------------------------------------------------------------------------------------------------------
// Tiempos ágiles
// ---------------------------------------------------------------------------------------------------------

/** Valores oficiales (los de la sesión) y los experimentales. */
export const OFFICIAL_TEMPO = { aiDelay: 420, rewardDelay: 1600 } as const;
export const TEMPO = {
  /** pausa antes de cada turno de la IA */
  aiDelay: 300,
  /** pausa de los pilares sin mecánica propia (solo curan al jefe) */
  passiveDelay: 100,
  /** paso de aliados e invocaciones (ms por casilla; igual que los enemigos) */
  auxStepMs: 240,
  /** del final del combate a las recompensas (la caída dura ≈900 ms); los jefes conservan el oficial */
  rewardDelay: 1000,
  /** despliegue cooperativo: límite y aviso */
  deploySeconds: 30,
  deployWarnSeconds: 10,
  /** fin de turno automático (si el jugador lo activa y no le queda ninguna acción válida) */
  autoEndMs: 1200,
} as const;

/** Clave de la preferencia de fin de turno automático (cada jugador, en su navegador; apagada por defecto). */
export const AUTO_END_KEY = 'rda_autofin';

/** Pausa antes del turno de la IA de `u`. */
export function aiDelayFor(run: PaceRun | null | undefined, u: Pick<Unit, 'ai' | 'objective'> | undefined): number {
  if (!paceOf(run).tempo) return OFFICIAL_TEMPO.aiDelay;
  return u?.ai === 'pillar' && !u.objective ? TEMPO.passiveDelay : TEMPO.aiDelay;
}
/** Espera del final del combate a las recompensas. Los jefes mantienen la oficial (caída y desenlace del encuentro). */
export function rewardDelayFor(run: (PaceRun & Pick<RunState, 'kind'>) | null | undefined): number {
  return paceOf(run).tempo && run?.kind !== 'boss' ? TEMPO.rewardDelay : OFFICIAL_TEMPO.rewardDelay;
}
/** ¿Hay límite de despliegue? Solo con tiempos ágiles y con dos o más jugadores (en solitario no se espera a nadie). */
export function deployLimited(run: PaceRun | null | undefined, c: CombatState | null | undefined): boolean {
  if (!paceOf(run).tempo || !c?.deploy) return false;
  return new Set(c.units.filter((u) => u.team === 'hero' && u.owner && u.hp > 0 && u.summoner === undefined).map((u) => u.owner)).size >= 2;
}

/**
 * ¿Le queda a `u` alguna acción válida? Usa los mismos validadores que el motor:
 * - cualquier habilidad que se pueda lanzar sobre alguna casilla del tablero (castProblem comprueba esperas, usos por
 *   turno, cargas de consumibles, PA —también los lanzamientos gratis—, Furia, objetivo, alcance, visión y restricciones);
 * - o moverse (PM utilizables tras el placaje).
 * Ante la duda responde que sí: el fin automático solo actúa cuando no hay nada que hacer.
 */
export function hasValidAction(s: CombatState, u: Unit): boolean {
  if (s.over || s.deploy) return true;
  if (usableMp(s, u) > 0) return true;
  for (const slot of u.spells) {
    const def = SPELLS[slot.id];
    if (!def) return true;
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (castProblem(s, u, def, { x, y }) === null) return true;
  }
  return false;
}
