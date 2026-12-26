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
import { heroText, type SpellDef } from './classes/spells';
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

/** Los daños del texto ({6}) se muestran en la escala de héroe (heroText). */
const E = (d: EvolutionDef): EvolutionDef => ({ ...d, text: heroText(d.text) });
/**
 * Registro de evoluciones. Las del Arquitecto 2.0 cambian reglas de sus circuitos; sus efectos están en
 * core/combat/circuits.ts (hasEvo), así que aquí solo se declaran.
 */
export const EVOLUTIONS: Record<string, EvolutionDef> = Object.fromEntries([
  E({ id: 'a2_nucleo', name: 'Núcleo inestable', cls: 'arquitecto', text: 'Cuando uno de tus nodos caduca o es sustituido, los nodos conectados a él estallan en cadena ({6} de daño a los enemigos pegados a cada uno) y desaparecen. Cada nodo estalla una sola vez.' }),
  E({ id: 'a2_viviente', name: 'Fortaleza viviente', cls: 'arquitecto', text: 'Al empezar tu turno, los aliados que estén sobre tu red reciben 4 de escudo. Si combates en solitario, lo recibes tú.' }),
  E({ id: 'a2_imposible', name: 'Geometría imposible', cls: 'arquitecto', text: 'Puedes mantener 5 nodos y todos ellos se conectan también en diagonal.' }),
  // Tejedora de Esferas 2.0 (efectos en core/combat/astral.ts; valores provisionales)
  E({ id: 't2_colisionadora', name: 'Colisionadora', cls: 'esferas', text: 'Tus explosiones de esfera hacen {4} más y apartan una casilla a los enemigos alcanzados (élites y jefes no se mueven).' }),
  E({ id: 't2_gravitacional', name: 'Gravitacional', cls: 'esferas', text: 'Tus atracciones mueven dos casillas y el daño del Colapso alcanza una casilla más.' }),
  E({ id: 'k2_segunda', name: 'Pacto de segunda vida', cls: 'carcelero', text: 'Consume un alma vital para salvar una vez a un aliado protegido y dejarlo con hasta 10 PV. Si combates en solitario, te salva a ti.' }),
  E({ id: 'k2_puertas', name: 'Guardián de las puertas', cls: 'carcelero', text: 'Al romperse un escudo que otorgaste, otro aliado cercano recibe 4 de escudo. Hasta dos veces por ronda. Si combates en solitario, lo recibes tú.' }),
  E({ id: 'k2_rey', name: 'Rey del purgatorio', cls: 'carcelero', text: 'Cada tres almas gastadas, una onda inflige {8} de daño a enemigos en radio dos.' }),
  E({ id: 'r2_horizonte_evo', name: 'Más allá del horizonte', cls: 'arquero', text: 'Tus flechas perforantes conservan su daño y acumulan hasta {3} para el siguiente disparo.' }),
  E({ id: 'r2_geometria', name: 'Geometría trascendente', cls: 'arquero', text: 'Una vez por turno puedes elegir una casilla libre como punto de rebote.' }),
  E({ id: 'r2_cazador', name: 'Cazador omnipresente', cls: 'arquero', text: 'Hasta dos líneas simultáneas. Interceptar da 1 PA al comenzar tu siguiente turno.' }),
  E({ id: 'z2_resonante', name: 'Pulso resonante', cls: 'zorro', text: 'La primera transmutación de cada turno también te cura 2 PV.' }),
  E({ id: 'z2_contagio', name: 'Contagio del umbral', cls: 'zorro', text: 'Contagio espiritual se propaga en radio tres.' }),
  E({ id: 'z2_eclipse_evo', name: 'Eco del eclipse', cls: 'zorro', text: 'La carga de Resonancia potencia el siguiente ataque directo en {6}.' }),
  E({ id: 'b2_hambre', name: 'Hambre insaciable', cls: 'barbaro', text: 'El primer remate de tu turno cura 8 PV adicionales. Con Brazos, hace {4} de daño a los enemigos adyacentes.' }),
  E({ id: 'b2_cazador', name: 'Cazador primigenio', cls: 'barbaro', text: 'Atravesar enemigos mediante Embestida da 1 PM por enemigo, hasta 2 PM por turno.' }),
  E({ id: 'b2_titan', name: 'El último titán', cls: 'barbaro', text: 'El primer golpe enemigo letal te deja a 1 PV y da 15 de escudo. Con Torso, provoca a los enemigos cercanos.' }),
  E({ id: 's2_muerte', name: 'La muerte anticipada', cls: 'acechador', text: 'El primer remate de una emboscada en cada turno te devuelve 2 PA.' }),
  E({ id: 's2_ejercito', name: 'Ejército de nadie', cls: 'acechador', text: 'Al empezar tu turno sin sombras, creas una sombra vacía en una casilla adyacente válida.' }),
  E({ id: 's2_eclipse', name: 'Eclipse perpetuo', cls: 'acechador', text: 'La primera sombra preparada que caduca en tu turno ejecuta su ataque.' }),
  // Pistolero Arcano 2.0 (efectos en core/combat/drum.ts)
  E({ id: 'p2_polvora', name: 'Corazón de pólvora', cls: 'pistolero', text: 'Cuando una fusión elimina a un enemigo, estalla: {6} de daño a los enemigos pegados (las explosiones no encadenan).' }),
  E({ id: 'p2_fantasma', name: 'Fantasma del gatillo', cls: 'pistolero', text: 'Tras una fusión puedes desplazarte hasta 2 casillas gratis, eligiendo el destino. Una vez por turno.' }),
  E({ id: 'p2_imposible', name: 'Tambor imposible', cls: 'pistolero', text: 'La primera fusión de cada turno devuelve al tambor una de las balas consumidas, la que elijas (no se suma a Reacción residual).' }),
  E({ id: 't2_orbital', name: 'Orbital', cls: 'esferas', text: 'Puedes mantener 4 esferas y, al empezar tu turno, cada esfera pegada a un enemigo le hace {4} de daño (una vez por enemigo).' }),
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
