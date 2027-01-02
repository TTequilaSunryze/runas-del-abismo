// Ganchos de diseño: interruptores y números que se reajustarán en las próximas fases.

/**
 * Sistemas desactivados a la espera de rediseño.
 * - resistances: resistencias elementales (fuego, hielo, veneno, sombra, sagrado). Apagadas hasta que vuelvan los daños con efecto.
 * - runes: sistema de runas (eliminado en v10; reservado para el rediseño).
 * - effectDamage: nuevos daños con efecto (quemadura, congelación… como tipo de daño propio).
 */
export const FEATURES = { resistances: false, runes: false, effectDamage: false };

export const OFFICIAL_FLAT_HP = 2.75;
export const BOMB_CAP = 20;
export const bombDamage = (hp: number): number => Math.min(BOMB_CAP, Math.round(8 + hp * 0.15));

/** RDA 1.0.06. El catálogo, la profundidad y los jefes ya crecen por zona.
 * Separar vida y potencia evita multiplicar esa progresión por segunda vez.
 * En grupo se suman también más enemigos y el jefe escala por jugador. */
export function expeditionCurve(zone: number, players: number, asc: number, boss: boolean) {
  const z = Math.max(0, Math.min(3, zone));
  const extra = Math.max(0, Math.min(3, players - 1));
  const ascent = (asc >= 1 ? 0.1 : 0) + (asc >= 9 ? 0.1 : 0);
  const base = (boss ? [0.23, 0.19, 0.18, 0.18] : [0.30, 0.20, 0.19, 0.17])[z]!;
  const group = boss ? 1 + extra * 0.39 : 1 + extra * 0.27;
  return { hpMul: base * group * (1 + ascent), power: -3 + z * 0.6 + extra * 0.4 + ascent * 5 };
}

/** Escalado de los enemigos por profundidad (3 × zona + combates de la zona). Punto único para rebalancear enemigos comunes. */
export const ENEMY_SCALING = {
  /** vida extra por punto de profundidad */
  hpPerDepth: 0.2,
  /** daño plano extra por punto de profundidad (v12) */
  powerPerDepth: 0.65,
  /** multiplicador de vida base de los enemigos comunes (no jefes, élites ni pilares) */
  commonHp: 1.1,
  /** v12: vida plana de todos los enemigos, élites y jefes (compensa quitar el azar y el daño ×2 de los héroes) */
  flatHp: OFFICIAL_FLAT_HP,
  /** Base provisional de vida de los comunes de Catacumbas 2.0. */
  catacombCommonFlatHp: 2,
  /** +15% de vida a los enemigos comunes de las listas 2 y 3 de cada zona */
  laterListHp: 1.15,
};

/** Clases que suman el Daño mágico a sus golpes; el resto suman el Daño físico. */
export const MAGIC_CLASSES: readonly string[] = ['zorro', 'esferas', 'carcelero', 'arquitecto', 'mago', 'clerigo'];
export const schoolOf = (kind: string): 'magic' | 'phys' => (MAGIC_CLASSES.includes(kind) ? 'magic' : 'phys');
