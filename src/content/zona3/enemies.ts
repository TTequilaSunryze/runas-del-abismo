// Zona 3: Las Ruinas de Ceniza. Enemigos.
import type { EnemyDef } from '../enemies';

export const ZONA3_ENEMIES: Record<string, EnemyDef> = {
  sabueso: { id: 'sabueso', name: 'Sabueso de ceniza', hp: 34, armor: 0, ap: 3, mp: 5, initiative: 16, ai: 'melee', spell: 'e_dentellada', resist: { fire: 60, ice: -30 }, traits: ['pack'] },
  ceniciento: { id: 'ceniciento', name: 'Ceniciento', hp: 46, armor: 2, ap: 3, mp: 3, initiative: 9, ai: 'melee', spell: 'e_espadazo', resist: { fire: 40 }, traits: ['devour'] },
  piromante: { id: 'piromante', name: 'Piromante', hp: 30, armor: 0, ap: 3, mp: 2, initiative: 12, ai: 'ranged', spell: 'e_bola', more: ['e_avivar'], resist: { fire: 75, ice: -30 } },
  escoria: { id: 'escoria', name: 'Gólem de escoria', hp: 72, armor: 3, ap: 3, mp: 2, initiative: 3, ai: 'melee', spell: 'e_escoria', resist: { fire: 75, ice: -40 }, traits: ['puddle', 'guard'] },
  verdugo: { id: 'verdugo', name: 'Verdugo de ceniza', hp: 130, armor: 3, ap: 6, mp: 3, initiative: 10, ai: 'melee', spell: 'e_espadazo', scales: true, resist: { fire: 50 }, traits: ['guard'] },
  rey: { id: 'rey', name: 'El Rey Calcinado', hp: 240, armor: 2, ap: 6, mp: 2, initiative: 7, ai: 'boss', spell: 'e_pira', more: ['e_cataclismo'], scales: true, resist: { fire: 75, ice: -30 } },
  salamandra: { id: 'salamandra', name: 'Salamandra', hp: 26, armor: 0, ap: 3, mp: 4, initiative: 14, ai: 'melee', spell: 'e_dentellada', resist: { fire: 75, ice: -40 }, traits: ['bomb'] },
  forjador: { id: 'forjador', name: 'Forjador caído', hp: 52, armor: 2, ap: 3, mp: 3, initiative: 8, ai: 'melee', spell: 'e_martillo', resist: { fire: 60 }, traits: ['enrage', 'guard'] },
  tirador: { id: 'tirador', name: 'Tirador de ceniza', hp: 30, armor: 0, ap: 4, mp: 3, initiative: 13, ai: 'ranged', spell: 'e_ascua', resist: { fire: 60, ice: -30 }, traits: ['trapper'] },
  ascua: { id: 'ascua', name: 'Ascua viva', hp: 40, armor: 0, ap: 3, mp: 3, initiative: 11, ai: 'melee', spell: 'e_dentellada', resist: { fire: 75, ice: -40 }, traits: ['split', 'regen'] },
  inquisidor: { id: 'inquisidor', name: 'Inquisidor de ceniza', hp: 115, armor: 2, ap: 6, mp: 3, initiative: 12, ai: 'ranged', spell: 'e_bola', more: ['e_avivar'], scales: true, resist: { fire: 60 }, traits: ['enrage', 'trapper'] },
  fundidora: { id: 'fundidora', name: 'La Fundidora', hp: 230, armor: 3, ap: 6, mp: 2, initiative: 8, ai: 'boss', spell: 'e_ascua', more: ['e_fundir'], scales: true, resist: { fire: 75, ice: -30 }, traits: ['enrage'] },
  brasero: { id: 'brasero', name: 'Brasero eterno', hp: 56, armor: 3, ap: 0, mp: 0, initiative: 1, ai: 'pillar', spell: 'e_escoria', resist: { fire: 75, ice: -40 } },
  // Q1: objetivos estructurales de los jefes de la zona
  brasero_pira: { id: 'brasero_pira', name: 'Brasero de la Pira', hp: 26, armor: 2, ap: 0, mp: 0, initiative: 1, ai: 'pillar', spell: 'e_escoria', resist: { fire: 75, ice: -50 } },
  valvula: { id: 'valvula', name: 'Válvula del crisol', hp: 22, armor: 2, ap: 0, mp: 0, initiative: 1, ai: 'pillar', spell: 'e_escoria', resist: { fire: 75 } },
};

/** Kits 2.0 de Ceniza. Los encuentros anteriores siguen usando el catálogo clásico. */
export const ASH_ENEMIES: Record<string, string[]> = {
  sabueso: ['e_dentellada'], ceniciento: ['e_espadazo'],
  piromante: ['e_c_bola', 'e_c_incendio'], escoria: ['e_escoria', 'e_c_ruptura'],
  salamandra: ['e_dentellada'], forjador: ['e_martillo', 'e_c_arma', 'e_c_coraza'],
  tirador: ['e_c_proyectil', 'e_c_municion'], ascua: ['e_dentellada'],
  verdugo: ['e_c_hachazo', 'e_c_barrido', 'e_c_quebranto', 'e_c_ejecucion'],
  inquisidor: ['e_c_llama', 'e_c_condena', 'e_c_propagacion', 'e_c_juicio'],
};
