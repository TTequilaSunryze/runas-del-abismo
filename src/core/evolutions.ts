/**
 * Evoluciones mayores (infraestructura; sin evoluciones definitivas todavía).
 *
 * Una evolución es independiente de las runas: no ocupa ranuras, cambia reglas generales del personaje, persiste toda la
 * expedición (HeroSave.evolutions) y se sincroniza con la partida. En combate, la unidad lleva sus ids (Unit.evolutions).
 *
 * Puntos de integración preparados:
 *  - `spell`: transforma la versión efectiva de una habilidad (lo llama core/runes2.ts, último paso de resolveSkill).
 *  - `unit`: ajusta la unidad al crearla (lo llama heroSpec en game/run.ts).
 * Los enganches a eventos de combate se añadirán con la primera evolución que los necesite (reutilizando los puntos de
 * core/combat/runefx.ts), para no construir abstracciones sin uso.
 */
import type { SpellDef } from './classes/spells';
import type { Unit } from './state';

export interface EvolutionDef {
  id: string;
  name: string;
  /** clase a la que pertenece (las evoluciones son de personaje) */
  cls: string;
  text: string;
  /** cambia la versión efectiva de una habilidad (sobre una copia) */
  spell?: (s: SpellDef) => SpellDef;
  /** ajusta la unidad al crearla para el combate */
  unit?: (u: Omit<Unit, 'id'>) => void;
}

const E = (d: EvolutionDef): EvolutionDef => d;
/**
 * Registro de evoluciones. Las del Arquitecto 2.0 cambian reglas de sus circuitos; sus efectos están en
 * core/combat/circuits.ts (hasEvo), así que aquí solo se declaran.
 */
export const EVOLUTIONS: Record<string, EvolutionDef> = Object.fromEntries([
  E({ id: 'a2_nucleo', name: 'Núcleo inestable', cls: 'arquitecto', text: 'Cuando uno de tus nodos caduca o es sustituido, los nodos conectados a él estallan en cadena (6 de daño a los enemigos pegados a cada uno) y desaparecen. Cada nodo estalla una sola vez.' }),
  E({ id: 'a2_viviente', name: 'Fortaleza viviente', cls: 'arquitecto', text: 'Al empezar tu turno, los aliados que estén sobre tu red reciben 4 de escudo.' }),
  E({ id: 'a2_imposible', name: 'Geometría imposible', cls: 'arquitecto', text: 'Puedes mantener 5 nodos y todos ellos se conectan también en diagonal.' }),
].map((e) => [e.id, e]));
/** Evoluciones de una clase (en orden de catálogo). */
export const evolutionsOf = (cls: string): EvolutionDef[] => Object.values(EVOLUTIONS).filter((e) => e.cls === cls);
/** Evoluciones previstas por expedición completa (objetivo de diseño). */
export const EVOLUTIONS_PER_RUN = 2;

/** Ids válidos y sin repetir de una lista guardada. */
export function cleanEvolutions(ids: unknown, cls: string): string[] {
  if (!Array.isArray(ids)) return [];
  return [...new Set(ids.filter((x): x is string => typeof x === 'string' && EVOLUTIONS[x]?.cls === cls))];
}

/** Aplica las evoluciones a una habilidad ya resuelta (la recibe copiada). */
export function applyEvolutions(s: SpellDef, ids: readonly string[]): SpellDef {
  let out = s;
  for (const id of ids) { const e = EVOLUTIONS[id]; if (e?.spell) out = e.spell(out); }
  return out;
}
