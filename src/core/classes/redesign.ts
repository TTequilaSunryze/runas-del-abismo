/**
 * Rediseños de clase (versión 2 de cada personaje).
 *
 * Un héroe con `classV: 2` (HeroSave) usa el kit rediseñado de su clase: 3 habilidades básicas fijas, un repertorio de
 * habilidades avanzadas que se aprenden durante la expedición (se guardan en `boons`, como las habilidades de bendición) y
 * un máximo de habilidades. Los héroes sin `classV` (partidas antiguas o expediciones clásicas) conservan su kit de
 * siempre: aquí no se toca nada de la versión anterior.
 */
import type { ClassId } from '../state';
import { heroText } from './spells';

export interface ClassRedesign {
  cls: ClassId;
  /** habilidades básicas (siempre las tiene; no se pueden sustituir) */
  start: string[];
  /** habilidades avanzadas que puede aprender */
  learnable: string[];
  /** máximo de habilidades (básicas + aprendidas) */
  maxSkills: number;
  /** rasgo de su mecánica de clase */
  trait: string;
  /** pasiva de la versión 2 (sustituye a la de CLASS_PASSIVE en la interfaz) */
  passive: { name: string; icon: string; text: string };
  /** acciones auxiliares fijas (no cuentan como habilidad ni admiten runas) */
  aux?: string[];
}

export const REDESIGNS: Partial<Record<ClassId, ClassRedesign>> = {
  arquitecto: {
    cls: 'arquitecto',
    start: ['a2_inscripcion', 'a2_lanza', 'a2_bastion'],
    learnable: ['a2_pulso', 'a2_sobrecarga', 'a2_transposicion', 'a2_ciudadela', 'a2_sello', 'a2_prisma'],
    maxSkills: 6,
    trait: 'circuitos',
    passive: { name: 'Geometría Bélica', icon: '🔶', text: 'Al empezar tu turno sobre tu red o junto a uno de tus nodos: +4 de escudo. La primera activación de tu red en cada turno hace {2} más de daño o da 2 más de escudo.' },
  },
  esferas: {
    cls: 'esferas',
    start: ['o2_pulso', 'o2_impulso', 'o2_colapso'],
    learnable: ['o2_rebote', 'o2_singularidad', 'o2_intercambio', 'o2_fragmentacion', 'o2_orbita', 'o2_supernova'],
    maxSkills: 6,
    trait: 'astral',
    passive: { name: 'Resonancia cinética', icon: '🔮', text: 'Si una de tus esferas choca con otra tuya, las dos se consumen y estallan: {12} de daño a los enemigos de la casilla de impacto y de las adyacentes.' },
  },
  carcelero: {
    cls: 'carcelero', start: ["k2_cadena","k2_liberacion","k2_siega"],
    learnable: ["k2_pacto","k2_guadana","k2_redencion","k2_destino","k2_prision","k2_juicio"], maxSkills: 6, trait: 'prision2', aux: ['k2_inicial'],
    passive: { name: 'Guardián del purgatorio', icon: '◆', text: 'Elige un alma al inicio del combate y captura las de los enemigos que marcaste.' },
  },
  arquero: {
    cls: 'arquero', start: ["r2_perforante","r2_rebote","r2_ejecucion"],
    learnable: ["r2_parabolica","r2_anclaje","r2_salto","r2_bifurcada","r2_arrastre","r2_horizonte"], maxSkills: 6, trait: 'balistica2',
    passive: { name: 'Geometría letal', icon: '◆', text: 'El primer tiro táctico exitoso de cada ciclo causa {3} de daño adicional.' },
  },
  zorro: {
    cls: 'zorro', start: ["z2_llama","z2_transmutacion","z2_paso"],
    learnable: ["z2_espejo","z2_maldicion","z2_fuego","z2_fractura","z2_danza","z2_eclipse"], maxSkills: 6, trait: 'alquimia2',
    passive: { name: 'Resonancia espiritual', icon: '◆', text: 'La primera transmutación del turno devuelve 1 PA. Cada tercera potencia el siguiente ataque directo en {4} de daño.' },
  },
  barbaro: {
    cls: 'barbaro',
    start: ['b2_desgarrar', 'b2_embestida', 'b2_sacrificio'],
    learnable: ['b2_mandibula', 'b2_salto', 'b2_espinas', 'b2_rugido', 'b2_hemorragia', 'b2_catastrofe'],
    maxSkills: 6,
    trait: 'metamorfosis',
    passive: { name: 'Instinto de supervivencia', icon: '◆', text: 'Cada golpe que asestas a un enemigo te cura 4 PV desde el inicio del combate, sin superar tu vida máxima. Al rematar recuperas además 2 PV por parte sacrificada.' },
  },
  acechador: {
    cls: 'acechador',
    start: ['s2_incision', 's2_presencia', 's2_ocaso'],
    learnable: ['s2_reflejo', 's2_paso', 's2_corte', 's2_lluvia', 's2_errante', 's2_sentencia'],
    maxSkills: 6,
    trait: 'ecosumbríos',
    passive: { name: 'Ataque desde lo imposible', icon: '◆', text: 'Dos sombras que golpean al mismo enemigo durante Hora del ocaso causan {4} de daño adicional. La primera emboscada exitosa de cada turno da 1 PM.' },
  },
  pistolero: {
    cls: 'pistolero',
    start: ['p2_disparo', 'p2_recarga', 'p2_fusion'],
    learnable: ['p2_camara', 'p2_giro', 'p2_paso', 'p2_ruptura', 'p2_reaccion', 'p2_ultima'],
    maxSkills: 6,
    trait: 'tambor',
    aux: ['p2_inicial'],
    passive: { name: 'Improvisación arcana', icon: '🧪', text: 'Al empezar cada combate eliges dos balas iniciales. La primera fusión de elementos distintos de cada turno te da 1 PM.' },
  },
};

// los daños de las pasivas ({12}) en la escala de héroe, como en los hechizos
for (const r of Object.values(REDESIGNS)) r.passive = { ...r.passive, text: heroText(r.passive.text) };

/** Rediseño que usa el héroe, si lo tiene. */
export const redesignOf = (h: { cls: string; classV?: number }): ClassRedesign | undefined => (h.classV === 2 ? REDESIGNS[h.cls as ClassId] : undefined);
/** Habilidades aprendidas del rediseño (en el orden en que se aprendieron). */
export const learnedOf = (h: { cls: string; classV?: number; boons: readonly string[] }): string[] => {
  const r = redesignOf(h);
  return r ? h.boons.filter((b) => r.learnable.includes(b)) : [];
};
/** Habilidades del rediseño que el héroe tiene (básicas + aprendidas). */
export const skillsOf = (h: { cls: string; classV?: number; boons: readonly string[] }): string[] => {
  const r = redesignOf(h);
  return r ? [...r.start, ...learnedOf(h)] : [];
};
/** Habilidades avanzadas que aún puede aprender. */
export const learnablePool = (h: { cls: string; classV?: number; boons: readonly string[] }): string[] => {
  const r = redesignOf(h);
  return r ? r.learnable.filter((id) => !h.boons.includes(id)) : [];
};
/** ¿Necesita sustituir una habilidad para aprender otra? */
export const skillsFull = (h: { cls: string; classV?: number; boons: readonly string[] }): boolean => {
  const r = redesignOf(h);
  return !!r && skillsOf(h).length >= r.maxSkills;
};
