/**
 * Sistema Rúnico 2.0: las runas se engarzan en las HABILIDADES, no en el personaje.
 *
 * - Cada habilidad permanente tiene dos ranuras independientes: «mod» (Modificación: propiedades y efectos secundarios
 *   controlados) y «tf» (Transformación: comportamiento). Como mucho una runa por ranura, así que nunca hay dos
 *   transformaciones en la misma habilidad ni la misma runa dos veces en ella.
 * - Compatibilidad declarativa: cada habilidad expone etiquetas derivadas de su definición (spellTags) y cada runa declara
 *   categoría (universal / especializada / exclusiva), clases, habilidades, etiquetas requeridas e incompatibles y ranura.
 *   `runeProblem` es la ÚNICA función que decide si una runa encaja y explica por qué no: la usan recompensas, tienda,
 *   Grimorio, motor (resolveSkill) y la validación del anfitrión.
 * - Las operaciones son las del sistema anterior (core/runes.ts, applyRuneOp) más alguna propia; los efectos de combate
 *   (runeFx) los ejecuta core/combat/runefx.ts con sus límites de activación.
 * - Las familias (Vida, Muerte, Tiempo, Materia) son identidad narrativa y visual: aquí no hay sinergias automáticas.
 * - Datos y lógica separados del sistema anterior: las partidas antiguas siguen usando core/runes.ts tal cual.
 *
 * Orden de resolución de una habilidad (resolveSkill), siempre sobre una copia (las definiciones no se tocan):
 *   1. definición base (SPELLS)
 *   2. mejoras de habilidad (tuned: lo hace quien llama)
 *   3. runa de Transformación (cambia la forma: área, trayectoria, golpes secundarios…)
 *   4. runa de Modificación (ajusta los números de la habilidad ya transformada: así «+1 de área» vale también para el
 *      área que crea una transformación)
 *   5. evoluciones activas (core/evolutions.ts; punto de enganche, sin evoluciones todavía)
 *   Después, el motor aplica lo que depende del estado del momento (apCost: descuentos y gratuidades del turno; estados
 *   temporales como Alcance). La previsualización usa la misma función y nunca toca el estado ni el azar.
 */
import { heroText, type SpellDef } from './classes/spells';
import type { RuneFamily, RuneOp } from './runeCatalog';
import { applyRuneOp } from './runes';
import { applyEvolutions } from './evolutions';

export type RuneSlotKind = 'mod' | 'tf';
export const SLOT_NAME2: Record<RuneSlotKind, string> = { mod: 'Modificación', tf: 'Transformación' };
export type RuneCategory = 'universal' | 'specialized' | 'exclusive';
export const CATEGORY_NAME: Record<RuneCategory, string> = { universal: 'Universal', specialized: 'Especializada', exclusive: 'Exclusiva' };
export type Rarity2 = 'common' | 'rare' | 'legendary';
export const RARITY2_NAME: Record<Rarity2, string> = { common: 'Común', rare: 'Rara', legendary: 'Legendaria' };
/** Para reutilizar los estilos de rareza del sistema anterior (rr1 … rr5). */
export const RARITY2_CSS: Record<Rarity2, number> = { common: 1, rare: 3, legendary: 5 };

/** Etiquetas funcionales de una habilidad (derivadas de su definición). */
export type SpellTag =
  | 'damage' | 'melee' | 'ranged' | 'projectile' | 'area' | 'line' | 'cone' | 'singleTarget'
  | 'heal' | 'shield' | 'push' | 'pull' | 'teleport' | 'summon' | 'status' | 'persistentEntity' | 'classResource'
  | 'costly' | 'cooldown' | 'delayedAction';

/** Límite de activación de un efecto: veces por turno del dueño, por ronda o por combate. */
export interface RuneLimit { per: 'turn' | 'round' | 'combat'; n: number }

/** Operaciones propias del 2.0 (además de las del sistema anterior). */
export type Rune2Op = RuneOp | { op: 'selfHp'; v: number } | CircuitOp;

/**
 * Arquitecto 2.0: operaciones de las runas exclusivas sobre los campos de circuito de la habilidad (ver
 * core/combat/circuits.ts). `add` suma al valor actual; si no, lo fija. `grant` da una acción auxiliar.
 */
export type CircuitField = 'nodeTurns' | 'nodeVolatile' | 'netReach' | 'netEcho' | 'cleanseOne' | 'protector' | 'fortress'
  // Tejedora de Esferas 2.0 (core/combat/astral.ts)
  | 'orbTurns' | 'orbTwin' | 'orbNear' | 'orbBounce' | 'orbTravel' | 'refract' | 'pullBonus' | 'keepOrb' | 'chainBlast'
  // Pistolero Arcano 2.0 (core/combat/drum.ts); retreat es el campo común de retroceso
  | 'retreat' | 'drumBonus' | 'tactical' | 'pureAlchemy' | 'catalyst' | 'residual' | 'trifusion' | 'replica'
  | 'echoBleed' | 'echoDouble' | 'echoDuration' | 'echoDecoy' | 'echoCapacity' | 'echoSwift' | 'echoResidual' | 'echoEternal'
  | 'mutationBleed' | 'mutationDevour' | 'mutationPush' | 'mutationRefund' | 'mutationDiscount' | 'mutationRegen' | 'mutationUpgrade' | 'tacticMod' | 'tacticRare' | 'tacticLegend';
export type CircuitOp = { op: 'circuit'; field: CircuitField; v: number; add?: boolean } | { op: 'grant'; spell: string };
const CIRCUIT_TEXT: Record<CircuitField, (v: number) => string> = {
  mutationBleed: () => 'Con Brazos, aplica Sangrado durante dos turnos.',
  mutationDevour: () => 'El primer remate por turno genera un golpe secundario al 50%.',
  mutationPush: () => 'Empuja a los enemigos alcanzados a una casilla lateral libre.',
  mutationRefund: () => 'Con Piernas, la primera Embestida que remata devuelve sus PA.',
  mutationDiscount: () => 'Reduce en dos PV el coste de Sacrificio.',
  mutationRegen: () => 'Recupera dos PV al inicio de los próximos dos turnos.',
  mutationUpgrade: () => 'Permite un segundo nivel de mutación por región.',
  tacticMod: () => 'modificador exclusivo', tacticRare: () => 'transformación rara', tacticLegend: () => 'transformación legendaria',
  echoBleed: (v) => `Sangrado durante ${v} turnos`, echoDouble: () => 'alcanza la casilla posterior',
  echoDuration: () => '+1 turno de sombra', echoDecoy: () => 'la primera sombra es un señuelo', echoCapacity: () => '+1 sombra',
  echoSwift: () => '+1 PM al activar al menos dos sombras', echoResidual: () => 'conserva la primera sombra vacía',
  echoEternal: () => 'conserva los ataques que no impactan',
  nodeTurns: (v) => `los nodos duran ${v} turnos`, nodeVolatile: (v) => `el nodo que desaparece hace ${v} de daño alrededor`,
  netReach: (v) => `alcanza a ${v} casilla de la red`, netEcho: (v) => `repite la activación al ${Math.round(v * 100)}%`,
  cleanseOne: () => 'quita un estado negativo', protector: (v) => `${v} de escudo al cruzar cada conductor`, fortress: (v) => `${Math.round(v * 100)}% de lo absorbido potencia la Lanza`,
  orbTurns: (v) => `las esferas duran ${v} turnos`, orbTwin: () => 'genera dos esferas', orbNear: () => 'la esfera aparece junto a ti y te escuda',
  orbBounce: () => 'la esfera rebota', orbTravel: (v) => `+${v} casillas de recorrido`, refract: () => 'dos rayos al detenerse',
  pullBonus: (v) => `+${v} de radio de atracción`, keepOrb: () => 'no consume la esfera y atrae a las demás', chainBlast: () => 'estallan las esferas cercanas',
  retreat: (v) => `retrocedes ${v} casilla`, drumBonus: (v) => `+${v} ranura en el tambor`, tactical: () => 'puede sustituir una bala', pureAlchemy: () => 'la primera recarga da una bala más',
  catalyst: (v) => `las fusiones ignoran ${v} de armadura`, residual: () => 'devuelve una bala', trifusion: () => 'tres balas distintas: Cataclismo', replica: () => 'segundo impacto al 50%',
};

export interface Rune2Def {
  /** id estable (con prefijo r2_: no se confunde con las runas del sistema anterior) */
  id: string;
  name: string;
  family: RuneFamily;
  rarity: Rarity2;
  slot: RuneSlotKind;
  category: RuneCategory;
  /** efecto, tal cual funciona (breve) */
  text: string;
  /** clases permitidas (obligatorio en las exclusivas) */
  classes?: string[];
  /** habilidades permitidas (ids) */
  spells?: string[];
  /** etiquetas que debe tener la habilidad (todas) */
  requires?: SpellTag[];
  /** basta con una de estas */
  requiresAny?: SpellTag[];
  /** etiquetas incompatibles */
  excludes?: SpellTag[];
  ops: Rune2Op[];
  /** límite de activación de sus efectos de combate */
  limit?: RuneLimit;
  /** no sale en recompensas ni tiendas (pruebas, catálogos futuros) */
  hidden?: boolean;
}

/** Los daños del texto ({6}) se muestran en la escala de héroe (heroText). */
const D = (d: Rune2Def): Rune2Def => ({ ...d, text: heroText(d.text) });

/**
 * Catálogo (27): 4 universales, 14 especializadas y 9 exclusivas del Arquitecto Rúnico 2.0 (3 por habilidad básica:
 * una común de modificación, una rara y una rara o legendaria de transformación). Las exclusivas de otras clases
 * llegarán con su rediseño.
 */
export const RUNE2_LIST: Rune2Def[] = [
  // ---------- universales ----------
  D({ id: 'r2_verdugo', name: 'Verdugo', family: 'muerte', rarity: 'common', slot: 'mod', category: 'universal', requires: ['damage'],
    text: 'Eliminar a un enemigo con esta habilidad recupera 1 PA (una vez por turno).', ops: [{ op: 'trigger', t: 'hasteOnKill', v: 1 }], limit: { per: 'turn', n: 1 } }),
  D({ id: 'r2_persecucion', name: 'Persecución', family: 'tiempo', rarity: 'common', slot: 'mod', category: 'universal', requires: ['damage'],
    text: 'Eliminar a un enemigo con esta habilidad recupera 2 PM (una vez por turno).', ops: [{ op: 'trigger', t: 'mpOnKill', v: 2 }], limit: { per: 'turn', n: 1 } }),
  D({ id: 'r2_sacrificio', name: 'Sacrificio', family: 'muerte', rarity: 'rare', slot: 'mod', category: 'universal', requires: ['damage', 'costly'],
    text: 'Cuesta 1 PA menos (mínimo 1) a cambio de 4 de vida.', ops: [{ op: 'apCost', v: -1 }, { op: 'selfHp', v: 4 }] }),
  D({ id: 'r2_ruptura', name: 'Ruptura', family: 'materia', rarity: 'rare', slot: 'mod', category: 'universal', requires: ['damage'],
    text: 'Si rompe el escudo del objetivo, queda Vulnerable 1 turno.', ops: [{ op: 'trigger', t: 'shieldBreak', v: 1 }] }),
  // ---------- especializadas: modificación ----------
  D({ id: 'r2_expansion', name: 'Expansión', family: 'materia', rarity: 'common', slot: 'mod', category: 'specialized', requires: ['area'],
    text: '+1 de área.', ops: [{ op: 'area', v: 1 }] }),
  D({ id: 'r2_persistencia', name: 'Persistencia', family: 'tiempo', rarity: 'common', slot: 'mod', category: 'specialized', requires: ['status'],
    text: 'Los estados que aplica duran 1 turno más.', ops: [{ op: 'statusTurns', v: 1 }] }),
  D({ id: 'r2_repulsion', name: 'Repulsión', family: 'materia', rarity: 'common', slot: 'mod', category: 'specialized', requires: ['push'],
    text: 'Empuja 1 casilla más.', ops: [{ op: 'push', v: 1 }] }),
  D({ id: 'r2_presteza', name: 'Presteza', family: 'tiempo', rarity: 'common', slot: 'mod', category: 'specialized', requires: ['ranged'],
    text: '+1 de alcance máximo.', ops: [{ op: 'range', v: 1 }] }),
  D({ id: 'r2_penetracion', name: 'Penetración', family: 'materia', rarity: 'common', slot: 'mod', category: 'specialized', requires: ['damage'],
    text: 'Ignora 3 de armadura.', ops: [{ op: 'armorIgnore', v: 3 }] }),
  D({ id: 'r2_balsamo', name: 'Bálsamo', family: 'vida', rarity: 'common', slot: 'mod', category: 'specialized', requires: ['heal'],
    text: 'Cura un 35% más.', ops: [{ op: 'healMul', v: 1.35 }] }),
  // ---------- especializadas: transformación ----------
  D({ id: 'r2_brasa', name: 'Brasa', family: 'materia', rarity: 'common', slot: 'tf', category: 'specialized', requires: ['damage'],
    text: 'El daño pasa a ser de fuego y aplica Quemadura (2 turnos).', ops: [{ op: 'element', el: 'fire' }, { op: 'status', kind: 'burn', turns: 2, stacks: 1 }] }),
  D({ id: 'r2_fragmentacion', name: 'Fragmentación', family: 'materia', rarity: 'rare', slot: 'tf', category: 'specialized', requires: ['singleTarget'],
    text: 'El golpe salta a otro enemigo a 2 casillas al 50%.', ops: [{ op: 'trigger', t: 'splinter', v: 0.5, n: 1 }] }),
  D({ id: 'r2_perforacion', name: 'Perforación', family: 'materia', rarity: 'rare', slot: 'tf', category: 'specialized', requires: ['projectile'],
    text: 'El proyectil atraviesa al enemigo de detrás (70%) e ignora 2 de armadura.', ops: [{ op: 'trigger', t: 'pierceBehind', v: 0.7 }, { op: 'armorIgnore', v: 2 }] }),
  D({ id: 'r2_reflejo', name: 'Reflejo', family: 'vida', rarity: 'rare', slot: 'tf', category: 'specialized', requires: ['shield'],
    text: 'El escudo también da Baluarte prismático (2 turnos: devuelve parte del daño) y es un 20% mayor.', ops: [{ op: 'trigger', t: 'reflect', v: 2 }, { op: 'shieldMul', v: 1.2 }] }),
  D({ id: 'r2_contagio', name: 'Contagio', family: 'vida', rarity: 'rare', slot: 'tf', category: 'specialized', requires: ['damage'],
    text: 'Al rematar, los estados negativos del objetivo saltan a los enemigos pegados.', ops: [{ op: 'trigger', t: 'spreadOnKill', v: 1 }] }),
  D({ id: 'r2_metralla', name: 'Metralla', family: 'materia', rarity: 'legendary', slot: 'tf', category: 'specialized', requires: ['singleTarget'],
    text: 'El golpe rebota a 2 enemigos más (a 3 casillas) al 60%.', ops: [{ op: 'trigger', t: 'chain', v: 0.6, n: 2 }] }),
  D({ id: 'r2_supernova', name: 'Supernova', family: 'materia', rarity: 'legendary', slot: 'tf', category: 'specialized', requires: ['singleTarget'],
    text: 'El golpe a un objetivo estalla en un área cuadrada (radio 1) a daño completo. +1 PA.', ops: [{ op: 'mutate', m: 'nova', v: 1 }] }),
  // ---------- exclusivas del Arquitecto Rúnico 2.0 (parámetros en core/combat/circuits.ts) ----------
  D({ id: 'r2_a_persistencia', name: 'Persistencia', family: 'tiempo', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['arquitecto'], spells: ['a2_inscripcion'],
    text: 'Tus nodos duran 1 turno propio más.', ops: [{ op: 'circuit', field: 'nodeTurns', v: 1, add: true }] }),
  D({ id: 'r2_a_volatil', name: 'Volátil', family: 'materia', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['arquitecto'], spells: ['a2_inscripcion'],
    text: 'Cuando uno de tus nodos desaparece, hace {6} de daño a los enemigos pegados a él.', ops: [{ op: 'circuit', field: 'nodeVolatile', v: 6 }] }),
  D({ id: 'r2_a_espacial', name: 'Arquitectura viviente', family: 'tiempo', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['arquitecto'], spells: ['a2_inscripcion'],
    text: 'Reposiciona gratuitamente hasta 2 nodos por turno.', ops: [{ op: 'grant', spell: 'a2_recolocar' }] }),
  D({ id: 'r2_a_penetracion', name: 'Penetración', family: 'materia', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['arquitecto'], spells: ['a2_lanza'],
    text: 'Lanza conductora ignora 2 de armadura (también en la red).', ops: [{ op: 'armorIgnore', v: 2 }] }),
  D({ id: 'r2_a_resonancia', name: 'Resonancia', family: 'materia', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['arquitecto'], spells: ['a2_lanza'],
    text: 'La activación de red alcanza también a los enemigos pegados a los conductores y nodos.', ops: [{ op: 'circuit', field: 'netReach', v: 1 }] }),
  D({ id: 'r2_a_doblepulso', name: 'Doble pulso', family: 'tiempo', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['arquitecto'], spells: ['a2_lanza'],
    text: 'La activación de red se repite al 50% sobre los mismos enemigos.', ops: [{ op: 'circuit', field: 'netEcho', v: 0.5 }] }),
  D({ id: 'r2_a_refugio', name: 'Refugio', family: 'vida', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['arquitecto'], spells: ['a2_bastion'],
    text: 'Bastión también quita un estado negativo a cada protegido.', ops: [{ op: 'circuit', field: 'cleanseOne', v: 1 }] }),
  D({ id: 'r2_a_protectora', name: 'Protectora', family: 'vida', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['arquitecto'], spells: ['a2_bastion'],
    text: 'El primer aliado que cruza cada uno de tus conductores en la ronda recibe 4 de escudo.', ops: [{ op: 'circuit', field: 'protector', v: 4 }] }),
  D({ id: 'r2_a_fortaleza', name: 'Fortaleza', family: 'vida', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['arquitecto'], spells: ['a2_bastion'],
    text: 'El 25% del daño que absorben tus escudos de Bastión potencia tu siguiente Lanza conductora (máx. +6).', ops: [{ op: 'circuit', field: 'fortress', v: 0.25 }] }),
  // ---------- exclusivas de la Tejedora de Esferas 2.0 (parámetros en core/combat/astral.ts) ----------
  D({ id: 'r2_t_persistencia', name: 'Persistencia astral', family: 'tiempo', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['esferas'], spells: ['o2_pulso'],
    text: 'Las esferas de Pulso astral duran 1 turno propio más.', ops: [{ op: 'circuit', field: 'orbTurns', v: 1, add: true }] }),
  D({ id: 'r2_t_orbita', name: 'Órbita', family: 'vida', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['esferas'], spells: ['o2_pulso'],
    text: 'La esfera aparece pegada a ti, del lado del objetivo, y te da 4 de escudo.', ops: [{ op: 'circuit', field: 'orbNear', v: 1 }] }),
  D({ id: 'r2_t_gemela', name: 'Gemela', family: 'materia', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['esferas'], spells: ['o2_pulso'],
    text: 'Pulso astral genera dos esferas (en casillas distintas).', ops: [{ op: 'circuit', field: 'orbTwin', v: 1 }] }),
  D({ id: 'r2_t_aceleracion', name: 'Aceleración', family: 'tiempo', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['esferas'], spells: ['o2_impulso'],
    text: 'Impulso cinético recorre 2 casillas más.', ops: [{ op: 'circuit', field: 'orbTravel', v: 2, add: true }] }),
  D({ id: 'r2_t_rebote', name: 'Rebote', family: 'materia', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['esferas'], spells: ['o2_impulso'],
    text: 'La esfera rebota hasta dos veces en paredes y obstáculos y recorre siempre toda su distancia.', ops: [{ op: 'circuit', field: 'orbBounce', v: 1 }] }),
  D({ id: 'r2_t_refraccion', name: 'Refracción', family: 'materia', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['esferas'], spells: ['o2_impulso'],
    text: 'Al detenerse sin chocar, la esfera lanza dos rayos perpendiculares ({6} de daño al primer enemigo de cada lado, hasta 3 casillas).', ops: [{ op: 'circuit', field: 'refract', v: 1 }] }),
  D({ id: 'r2_t_gravedad', name: 'Gravedad', family: 'materia', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['esferas'], spells: ['o2_colapso'],
    text: 'Colapso gravitatorio atrae desde 1 casilla más lejos.', ops: [{ op: 'circuit', field: 'pullBonus', v: 1, add: true }] }),
  D({ id: 'r2_t_singularidad', name: 'Singularidad', family: 'tiempo', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['esferas'], spells: ['o2_colapso'],
    text: 'La esfera no se consume: atrae una casilla a tus otras esferas a 3 o menos (si chocan con ella, estallan).', ops: [{ op: 'circuit', field: 'keepOrb', v: 1 }] }),
  D({ id: 'r2_t_supernova', name: 'Supernova', family: 'muerte', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['esferas'], spells: ['o2_colapso'],
    text: 'Tras el Colapso, tus esferas a 2 casillas o menos estallan ({12} de daño alrededor; máx. dos explosiones por enemigo).', ops: [{ op: 'circuit', field: 'chainBlast', v: 1 }] }),
  D({ id: 'r2_s_filo', name: 'Filo oscuro', family: 'materia', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['acechador'], spells: ['s2_incision'],
    text: 'Aumenta el alcance en una casilla.', ops: [{ op: 'range', v: 1 }] }),
  D({ id: 'r2_s_herida', name: 'Herida espectral', family: 'tiempo', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['acechador'], spells: ['s2_incision'],
    text: 'Aplica Sangrado durante dos turnos.', ops: [{ op: 'circuit', field: 'echoBleed', v: 2 }] }),
  D({ id: 'r2_s_doble', name: 'Doble incisión', family: 'muerte', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['acechador'], spells: ['s2_incision'],
    text: 'Alcanza también la casilla detrás del objetivo.', ops: [{ op: 'circuit', field: 'echoDouble', v: 1 }] }),
  D({ id: 'r2_s_persistencia', name: 'Persistencia', family: 'materia', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['acechador'], spells: ['s2_presencia'],
    text: 'Las sombras duran un turno más.', ops: [{ op: 'circuit', field: 'echoDuration', v: 1 }] }),
  D({ id: 'r2_s_espejismo', name: 'Espejismo', family: 'tiempo', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['acechador'], spells: ['s2_presencia'],
    text: 'La primera sombra del combate es un señuelo.', ops: [{ op: 'circuit', field: 'echoDecoy', v: 1 }] }),
  D({ id: 'r2_s_legion', name: 'Legión', family: 'muerte', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['acechador'], spells: ['s2_presencia'],
    text: 'Puedes mantener cuatro sombras.', ops: [{ op: 'circuit', field: 'echoCapacity', v: 1 }] }),
  D({ id: 'r2_s_veloz', name: 'Ocaso veloz', family: 'materia', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['acechador'], spells: ['s2_ocaso'],
    text: 'Ganas 1 PM si activas al menos dos sombras.', ops: [{ op: 'circuit', field: 'echoSwift', v: 1 }] }),
  D({ id: 'r2_s_residual', name: 'Eco residual', family: 'tiempo', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['acechador'], spells: ['s2_ocaso'],
    text: 'Conserva vacía la primera sombra activada.', ops: [{ op: 'circuit', field: 'echoResidual', v: 1 }] }),
  D({ id: 'r2_s_noche', name: 'Noche eterna', family: 'muerte', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['acechador'], spells: ['s2_ocaso'],
    text: 'Conserva las sombras que no alcanzan enemigos.', ops: [{ op: 'circuit', field: 'echoEternal', v: 1 }] }),
  D({ id: 'r2_b_colmillo', name: 'Colmillo', family: 'materia', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['barbaro'], spells: ['b2_desgarrar'],
    text: 'Ignora dos puntos adicionales de armadura.', ops: [{ op: 'armorIgnore', v: 2 }] }),
  D({ id: 'r2_b_carniceria', name: 'Carnicería', family: 'vida', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['barbaro'], spells: ['b2_desgarrar'],
    text: 'Con Brazos, aplica Sangrado durante dos turnos.', ops: [{ op: 'circuit', field: 'mutationBleed', v: 2 }] }),
  D({ id: 'r2_b_devoradora', name: 'Devoradora', family: 'muerte', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['barbaro'], spells: ['b2_desgarrar'],
    text: 'El primer remate por turno genera un golpe secundario al 50%.', ops: [{ op: 'circuit', field: 'mutationDevour', v: 1 }] }),
  D({ id: 'r2_b_tendones', name: 'Tendones reforzados', family: 'materia', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['barbaro'], spells: ['b2_embestida'],
    text: 'Aumenta el alcance en una casilla.', ops: [{ op: 'range', v: 1 }] }),
  D({ id: 'r2_b_arrolladora', name: 'Arrolladora', family: 'vida', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['barbaro'], spells: ['b2_embestida'],
    text: 'Empuja a los enemigos alcanzados a una casilla lateral libre.', ops: [{ op: 'circuit', field: 'mutationPush', v: 1 }] }),
  D({ id: 'r2_b_depredador', name: 'Depredador', family: 'muerte', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['barbaro'], spells: ['b2_embestida'],
    text: 'Con Piernas, la primera Embestida que remata devuelve sus PA.', ops: [{ op: 'circuit', field: 'mutationRefund', v: 1 }] }),
  D({ id: 'r2_b_adaptativa', name: 'Sangre adaptativa', family: 'materia', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['barbaro'], spells: ['b2_sacrificio'],
    text: 'Reduce en dos PV el coste de Sacrificio.', ops: [{ op: 'circuit', field: 'mutationDiscount', v: 2 }] }),
  D({ id: 'r2_b_corrupta', name: 'Regeneración corrupta', family: 'vida', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['barbaro'], spells: ['b2_sacrificio'],
    text: 'Recupera dos PV al inicio de los próximos dos turnos.', ops: [{ op: 'circuit', field: 'mutationRegen', v: 2 }] }),
  D({ id: 'r2_b_aberrante', name: 'Evolución aberrante', family: 'muerte', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['barbaro'], spells: ['b2_sacrificio'],
    text: 'Permite un segundo nivel de mutación por región.', ops: [{ op: 'circuit', field: 'mutationUpgrade', v: 1 }] }),
  D({ id: 'r2_k2_extendida', name: 'Cadena extendida', family: 'materia', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['carcelero'], spells: ['k2_cadena'],
    text: '+1 de alcance.', ops: [{ op: 'range', v: 1 }] }),
  D({ id: 'r2_k2_compartida', name: 'Condena compartida', family: 'tiempo', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['carcelero'], spells: ['k2_cadena'],
    text: 'Marca también al enemigo elegible más cercano.', ops: [{ op: 'circuit', field: 'tacticRare', v: 1 }] }),
  D({ id: 'r2_k2_exorcismo', name: 'Exorcismo', family: 'muerte', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['carcelero'], spells: ['k2_cadena'],
    text: 'La primera Cadena permite extraer sin marca.', ops: [{ op: 'circuit', field: 'tacticLegend', v: 1 }] }),
  D({ id: 'r2_k2_pura', name: 'Esencia pura', family: 'materia', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['carcelero'], spells: ['k2_liberacion'],
    text: '+2 al efecto principal del alma.', ops: [{ op: 'circuit', field: 'tacticMod', v: 2 }] }),
  D({ id: 'r2_k2_transmutacion', name: 'Transmutación', family: 'tiempo', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['carcelero'], spells: ['k2_liberacion'],
    text: 'Convierte un alma en otro tipo una vez por turno.', ops: [{ op: 'circuit', field: 'tacticRare', v: 1 }] }),
  D({ id: 'r2_k2_gemela', name: 'Alma gemela', family: 'muerte', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['carcelero'], spells: ['k2_liberacion'],
    text: 'Aplica la mitad del efecto a otro objetivo compatible.', ops: [{ op: 'circuit', field: 'tacticLegend', v: 1 }] }),
  D({ id: 'r2_k2_extensa', name: 'Guadaña extensa', family: 'materia', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['carcelero'], spells: ['k2_siega'],
    text: 'También alcanza las diagonales adyacentes.', ops: [{ op: 'circuit', field: 'tacticMod', v: 1 }] }),
  D({ id: 'r2_k2_voraz', name: 'Cosecha voraz', family: 'tiempo', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['carcelero'], spells: ['k2_siega'],
    text: 'Golpea con más daño a los marcados.', ops: [{ op: 'circuit', field: 'tacticRare', v: 1 }] }),
  D({ id: 'r2_k2_procesion', name: 'Procesión espectral', family: 'muerte', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['carcelero'], spells: ['k2_siega'],
    text: 'Al extraer, da 4 de escudo a aliados adyacentes.', ops: [{ op: 'circuit', field: 'tacticLegend', v: 1 }] }),
  D({ id: 'r2_r2_aerodinamica', name: 'Aerodinámica', family: 'materia', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['arquero'], spells: ['r2_perforante'],
    text: '+1 de alcance.', ops: [{ op: 'range', v: 1 }] }),
  D({ id: 'r2_r2_inercia', name: 'Inercia', family: 'tiempo', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['arquero'], spells: ['r2_perforante'],
    text: 'Reduce la pérdida de daño entre impactos.', ops: [{ op: 'circuit', field: 'tacticRare', v: 1 }] }),
  D({ id: 'r2_r2_infinita', name: 'Flecha infinita', family: 'muerte', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['arquero'], spells: ['r2_perforante'],
    text: 'Elimina el límite de objetivos de la trayectoria.', ops: [{ op: 'circuit', field: 'tacticLegend', v: 1 }] }),
  D({ id: 'r2_r2_preciso', name: 'Rebote preciso', family: 'materia', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['arquero'], spells: ['r2_rebote'],
    text: '+2 de distancia total.', ops: [{ op: 'range', v: 2 }] }),
  D({ id: 'r2_r2_doble', name: 'Doble rebote', family: 'tiempo', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['arquero'], spells: ['r2_rebote'],
    text: 'Permite chocar con una segunda superficie.', ops: [{ op: 'circuit', field: 'tacticRare', v: 1 }] }),
  D({ id: 'r2_r2_fragmentacion', name: 'Fragmentación balística', family: 'muerte', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['arquero'], spells: ['r2_rebote'],
    text: 'Bifurca la flecha tras rebotar. Cada rama hace el 70%.', ops: [{ op: 'circuit', field: 'tacticLegend', v: 1 }] }),
  D({ id: 'r2_r2_vigilancia', name: 'Vigilancia', family: 'materia', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['arquero'], spells: ['r2_ejecucion'],
    text: '+1 de longitud máxima.', ops: [{ op: 'range', v: 1 }] }),
  D({ id: 'r2_r2_cepo', name: 'Cepo cinético', family: 'tiempo', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['arquero'], spells: ['r2_ejecucion'],
    text: 'La interceptación reduce 2 PM.', ops: [{ op: 'circuit', field: 'tacticRare', v: 1 }] }),
  D({ id: 'r2_r2_prohibida', name: 'Zona prohibida', family: 'muerte', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['arquero'], spells: ['r2_ejecucion'],
    text: 'La línea intercepta hasta tres enemigos diferentes.', ops: [{ op: 'circuit', field: 'tacticLegend', v: 1 }] }),
  D({ id: 'r2_z2_brasa', name: 'Brasa eterna', family: 'materia', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['zorro'], spells: ['z2_llama'],
    text: '+1 turno de Quemadura.', ops: [{ op: 'circuit', field: 'tacticMod', v: 1 }] }),
  D({ id: 'r2_z2_espectral', name: 'Fuego espectral', family: 'tiempo', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['zorro'], spells: ['z2_llama'],
    text: 'Al morir el objetivo quemado, la llama se propaga una vez.', ops: [{ op: 'circuit', field: 'tacticRare', v: 1 }] }),
  D({ id: 'r2_z2_incendio', name: 'Incendio espiritual', family: 'muerte', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['zorro'], spells: ['z2_llama'],
    text: 'La primera Quemadura del turno alcanza también a enemigos adyacentes.', ops: [{ op: 'circuit', field: 'tacticLegend', v: 1 }] }),
  D({ id: 'r2_z2_foco', name: 'Esencia concentrada', family: 'materia', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['zorro'], spells: ['z2_transmutacion'],
    text: 'Combustión y Ruptura infligen 2 de daño adicional.', ops: [{ op: 'circuit', field: 'tacticMod', v: 2 }] }),
  D({ id: 'r2_z2_amplificada', name: 'Dualidad espiritual', family: 'tiempo', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['zorro'], spells: ['z2_transmutacion'],
    text: 'Conserva una versión del estado original por 1 turno. No puede volver a transmutarse.', ops: [{ op: 'circuit', field: 'tacticRare', v: 1 }] }),
  D({ id: 'r2_z2_fragmento', name: 'Alquimia prohibida', family: 'muerte', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['zorro'], spells: ['z2_transmutacion'],
    text: 'Permite transmutar hasta dos estados distintos del mismo enemigo en un lanzamiento.', ops: [{ op: 'circuit', field: 'tacticLegend', v: 1 }] }),
  D({ id: 'r2_z2_ligero', name: 'Velo ligero', family: 'materia', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['zorro'], spells: ['z2_paso'],
    text: '+1 de alcance.', ops: [{ op: 'range', v: 1 }] }),
  D({ id: 'r2_z2_onda', name: 'Rastro ilusorio', family: 'tiempo', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['zorro'], spells: ['z2_paso'],
    text: 'Ralentiza también a los enemigos adyacentes a la casilla de origen.', ops: [{ op: 'circuit', field: 'tacticRare', v: 1 }] }),
  D({ id: 'r2_z2_estela', name: 'Nueve caminos', family: 'muerte', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['zorro'], spells: ['z2_paso'],
    text: 'La primera transmutación exitosa tras Paso kitsune habilita un paso gratuito de una casilla este turno.', ops: [{ op: 'circuit', field: 'tacticLegend', v: 1 }, { op: 'grant', spell: 'z2_nueve_caminos' }] }),
  // ---------- exclusivas del Pistolero Arcano 2.0 (parámetros en core/combat/drum.ts) ----------
  D({ id: 'r2_p_perforante', name: 'Perforante', family: 'materia', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['pistolero'], spells: ['p2_disparo'],
    text: 'Disparo arcano ignora 2 de armadura más.', ops: [{ op: 'armorIgnore', v: 2 }] }),
  D({ id: 'r2_p_propulsora', name: 'Propulsora', family: 'tiempo', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['pistolero'], spells: ['p2_disparo'],
    text: 'Después de disparar, retrocedes una casilla si está libre.', ops: [{ op: 'circuit', field: 'retreat', v: 1 }] }),
  D({ id: 'r2_p_replica', name: 'Réplica', family: 'tiempo', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['pistolero'], spells: ['p2_disparo'],
    text: 'El primer disparo elemental de cada turno da un segundo impacto con el 50% del daño (sin otra bala ni otra Réplica).', ops: [{ op: 'circuit', field: 'replica', v: 1 }] }),
  D({ id: 'r2_p_reserva', name: 'Reserva', family: 'materia', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['pistolero'], spells: ['p2_recarga'],
    text: 'El tambor tiene una ranura más.', ops: [{ op: 'circuit', field: 'drumBonus', v: 1, add: true }] }),
  D({ id: 'r2_p_tactica', name: 'Recarga táctica', family: 'tiempo', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['pistolero'], spells: ['p2_recarga'],
    text: 'Al recargar puedes sustituir una bala del tambor por la primera que elijas (también con el tambor lleno).', ops: [{ op: 'circuit', field: 'tactical', v: 1 }] }),
  D({ id: 'r2_p_pura', name: 'Alquimia pura', family: 'vida', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['pistolero'], spells: ['p2_recarga'],
    text: 'La primera recarga de cada combate genera una bala más (sin pasar de la capacidad).', ops: [{ op: 'circuit', field: 'pureAlchemy', v: 1 }] }),
  D({ id: 'r2_p_catalizador', name: 'Catalizador', family: 'materia', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['pistolero'], spells: ['p2_fusion'],
    text: 'Las fusiones ignoran 2 de armadura.', ops: [{ op: 'circuit', field: 'catalyst', v: 2, add: true }] }),
  D({ id: 'r2_p_residual', name: 'Reacción residual', family: 'tiempo', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['pistolero'], spells: ['p2_fusion'],
    text: 'La fusión devuelve al tambor una de las balas consumidas (una vez por turno).', ops: [{ op: 'circuit', field: 'residual', v: 1 }] }),
  D({ id: 'r2_p_trifusion', name: 'Trifusión', family: 'muerte', rarity: 'legendary', slot: 'tf', category: 'exclusive', classes: ['pistolero'], spells: ['p2_fusion'],
    text: 'Si las tres primeras balas son distintas, la fusión las consume y desata el Cataclismo elemental ({22} de daño en área, quema, -1 PM y propaga daño).', ops: [{ op: 'circuit', field: 'trifusion', v: 1 }] }),
  D({ id: 'r2_eco', name: 'Eco', family: 'tiempo', rarity: 'legendary', slot: 'tf', category: 'specialized', requires: ['damage'], excludes: ['summon'],
    text: 'Al empezar tu siguiente turno, la habilidad vuelve a golpear la misma casilla y su área al 50%.', ops: [{ op: 'trigger', t: 'echo', v: 0.5 }] }),
];
export const RUNES2: Record<string, Rune2Def> = Object.fromEntries(RUNE2_LIST.map((r) => [r.id, r]));
export const isRune2 = (id: unknown): id is string => typeof id === 'string' && !!RUNES2[id];

// ---------------------------------------------------------------------------------------------------------
// Etiquetas de las habilidades
// ---------------------------------------------------------------------------------------------------------

const CONTROL = new Set(['stun', 'frozen']);
/** Etiquetas funcionales derivadas de la definición (sin condiciones por id de habilidad). */
export function spellTags(s: SpellDef): Set<SpellTag> {
  const t = new Set<SpellTag>();
  const dmg = !!s.dmg || !!s.followUp || !!s.detonate || !!s.sphereHit || !!s.consume;
  if (dmg) t.add('damage');
  if (s.dmg && s.target === 'enemy' && s.range[1] > 0 && s.range[1] <= 1) t.add('melee');
  if (s.range[1] >= 2 && s.target !== 'self') t.add('ranged');
  if (s.dmg && s.range[1] >= 2 && (s.target === 'enemy' || s.target === 'ground') && !s.cone && !s.area && (s.los || s.straight) && !s.special) t.add('projectile');
  if (s.area) t.add('area');
  if (s.line) t.add('line');
  if (s.cone) t.add('cone');
  if (s.dmg && (s.target === 'enemy' || s.target === 'ground') && !s.area && !s.line && !s.cone && !s.special && s.range[1] > 0) t.add('singleTarget');
  if (s.heal || s.healPct || s.lantern?.heal) t.add('heal');
  if (s.shield || s.selfShield || s.lantern) t.add('shield');
  if (s.push) t.add('push');
  if (s.pull || s.hook) t.add('pull');
  if (s.dash || s.teleport || s.swapShadow || s.lanternJump || s.behind) t.add('teleport');
  if (s.summon) t.add('summon');
  if ([s.status, s.extraStatus, s.buff].some((x) => x && !CONTROL.has(x.kind))) t.add('status');
  if (s.sphere || s.snare || s.lantern || s.shadow || s.special === 'seed' || s.special === 'glyph') t.add('persistentEntity');
  if (s.furyCost || s.consume || s.soulShield || s.sphereShield || s.gun || s.needSphere || s.special === 'soulburst') t.add('classResource');
  if (s.ap >= 2) t.add('costly');
  if (s.cd > 0) t.add('cooldown');
  if (s.special === 'deathmark' || s.shadow) t.add('delayedAction');
  return t;
}

/** ¿Admite runas esta habilidad? Solo las permanentes: no los consumibles, las acciones temporales ni las de objetos o enemigos. */
export function runeEligible(s: SpellDef | undefined, slot?: { charges?: number; temp?: boolean }): boolean {
  if (!s || s.route === 'item' || s.route === 'enemy' || s.route === 'aux') return false;
  if (slot?.charges !== undefined || slot?.temp) return false;
  return true;
}

// ---------------------------------------------------------------------------------------------------------
// Compatibilidad (función central)
// ---------------------------------------------------------------------------------------------------------

export const TAG_NAME: Record<SpellTag, string> = {
  damage: 'que haga daño', melee: 'cuerpo a cuerpo', ranged: 'a distancia', projectile: 'de proyectil', area: 'de área', line: 'en línea', cone: 'en cono',
  singleTarget: 'a un solo objetivo', heal: 'que cure', shield: 'que dé escudo', push: 'que empuje', pull: 'que atraiga', teleport: 'de desplazamiento',
  summon: 'de invocación', status: 'que aplique un estado', persistentEntity: 'que deje algo en el tablero', classResource: 'que use un recurso de clase',
  costly: 'de 2 PA o más', cooldown: 'con enfriamiento', delayedAction: 'de efecto diferido',
};

/**
 * ¿Puede ir `r` en la habilidad `s` de un héroe de clase `cls`? Devuelve el motivo si no (null = compatible).
 * Solo mira la runa y la habilidad; la ocupación de la ranura la mira `placeProblem`.
 */
export function runeProblem(r: Rune2Def | undefined, s: SpellDef | undefined, cls: string): string | null {
  if (!r) return 'Esa runa no existe';
  if (!s) return 'Esa habilidad no existe';
  if (!runeEligible(s)) return 'Esta habilidad no admite runas';
  if (r.category === 'exclusive' && !r.classes?.length) return 'Runa exclusiva sin clase';
  if (r.classes?.length && !r.classes.includes(cls)) return 'Es exclusiva de otra clase';
  if (r.spells?.length && !r.spells.includes(s.id)) return 'No es para esta habilidad';
  const tags = spellTags(s);
  const miss = (r.requires ?? []).find((t) => !tags.has(t));
  if (miss) return `Necesita una habilidad ${TAG_NAME[miss]}`;
  if (r.requiresAny?.length && !r.requiresAny.some((t) => tags.has(t))) return `Necesita una habilidad ${r.requiresAny.map((t) => TAG_NAME[t]).join(' o ')}`;
  const bad = (r.excludes ?? []).find((t) => tags.has(t));
  if (bad) return `No sirve en una habilidad ${TAG_NAME[bad]}`;
  return null;
}

export interface SkillRunes { mod?: string; tf?: string }

/** ¿Se puede poner `runeId` en esa habilidad ahora? Además de la compatibilidad, mira las ranuras. `replace` permite sustituir. */
export function placeProblem(r: Rune2Def | undefined, s: SpellDef | undefined, cls: string, cur: SkillRunes | undefined, replace = false): string | null {
  const p = runeProblem(r, s, cls);
  if (p) return p;
  const slot = cur?.[r!.slot];
  if (slot === r!.id) return 'Ya lleva esa runa';
  if (slot && !replace) return `La ranura de ${SLOT_NAME2[r!.slot]} está ocupada`;
  return null;
}

/** Limpia las runas de una habilidad: solo ids que existen, en su ranura y compatibles (para restaurar partidas). */
export function cleanSkillRunes(sr: unknown, s: SpellDef | undefined, cls: string): SkillRunes | null {
  if (!sr || typeof sr !== 'object' || !s) return null;
  const out: SkillRunes = {};
  for (const k of ['mod', 'tf'] as const) {
    const id = (sr as Record<string, unknown>)[k];
    const r = isRune2(id) ? RUNES2[id] : undefined;
    if (r && r.slot === k && !runeProblem(r, s, cls)) out[k] = r.id;
  }
  return out.mod || out.tf ? out : null;
}

// ---------------------------------------------------------------------------------------------------------
// Resolución de la habilidad efectiva
// ---------------------------------------------------------------------------------------------------------

export interface Resolve2Trace { rune: string; name: string; slot: RuneSlotKind; changes: string[]; applied: boolean }

function applyOp2(s: SpellDef, op: Rune2Op): string | null {
  if (op.op === 'selfHp') { s.selfDmg = (s.selfDmg ?? 0) + op.v; return `cuesta ${s.selfDmg} de vida`; }
  if (op.op === 'circuit') { const v = op.add ? (s[op.field] ?? 0) + op.v : op.v; s[op.field] = v; return CIRCUIT_TEXT[op.field](v); }
  if (op.op === 'grant') { s.grantAux = op.spell; return 'da una acción auxiliar'; }
  return applyRuneOp(s, op);
}

/**
 * Versión efectiva de una habilidad (ya con sus mejoras) con sus dos runas y las evoluciones de quien la usa.
 * Pura: copia la definición; nunca muta SPELLS ni `base`, no consume recursos ni avanza el azar.
 */
export function resolveSkillTrace(base: SpellDef, sr: SkillRunes | undefined, cls: string, evolutions: readonly string[] = []): { spell: SpellDef; traces: Resolve2Trace[] } {
  const traces: Resolve2Trace[] = [];
  if (!runeEligible(base) || ((!sr?.mod && !sr?.tf) && !evolutions.length)) return { spell: base, traces };
  const spell: SpellDef = structuredClone(base);
  for (const k of ['tf', 'mod'] as const) {
    const r = sr?.[k] ? RUNES2[sr[k]!] : undefined;
    if (!r || r.slot !== k || runeProblem(r, base, cls)) continue;
    const changes: string[] = [];
    for (const op of r.ops) {
      const before = spell.runeFx?.length ?? 0;
      const text = applyOp2(spell, op);
      if (text) changes.push(text);
      // efecto de combate nuevo: quién lo da y su límite de activación
      if (op.op === 'trigger') { const fx = spell.runeFx?.find((x) => x.t === op.t); if (fx && (spell.runeFx!.length > before || !fx.src)) { fx.src = r.id; if (r.limit) fx.lim = { ...r.limit }; } }
    }
    traces.push({ rune: r.id, name: r.name, slot: k, changes, applied: changes.length > 0 });
  }
  return { spell: applyEvolutions(spell, evolutions), traces };
}
export function resolveSkill(base: SpellDef, sr: SkillRunes | undefined, cls: string, evolutions: readonly string[] = []): SpellDef {
  return resolveSkillTrace(base, sr, cls, evolutions).spell;
}
