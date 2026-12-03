/** Adaptador de datos del componente maestro (ART.UI.08.2).
 * No aplica ni simula reglas: recibe la definición efectiva que entrega el motor.
 */
import type { SpellDef } from '../core/classes/spells';
import { CLASSES } from '../core/classes/classes';
import type { ClassId } from '../core/state';
import { MAX_SPELL_UPS } from '../core/upgrades';
import { RUNES2, SLOT_NAME2, runeEligible, type SkillRunes } from '../core/runes2';
import { KIND_NAME, spellIconUrl, spellKind, spellRows } from './spellicons';
import type { MasterCardData } from './masterCard';

const asset = (path: string) => import.meta.env.BASE_URL + path;
export interface SpellCardContext {
  cls?: ClassId;
  role?: 'Básico' | 'Avanzado' | 'Mejora';
  /** Mejoras confirmadas de la habilidad, no nivel del héroe. */
  upgrades?: number;
  /** null omite ranuras si el contexto no usa el sistema 2.0. */
  sockets?: SkillRunes | null;
  /** Cambios explicados por la resolución efectiva, no recalculados en la interfaz. */
  notes?: readonly string[];
  stateReason?: string;
  /** Una definición efectiva puede conservar el relato de su versión base. */
  descriptionLabel?: string;
  density?: 'compact';
  actionLabel?: string;
}

export function spellMasterData(d: SpellDef, ctx: SpellCardContext = {}): MasterCardData {
  const rows = spellRows(d);
  const stats = rows.filter(([label]) => {
    if (label === 'Coste' || label === 'Usos' || label === 'Recarga') return false;
    // Disparo arcano depende de la munición, su texto ya explica cada caso.
    if (label === 'Daño' && d.special === 'p2shot') return false;
    // El resumen genérico de casilla libre puede llamar «trampa» a una acción especial.
    // En esas habilidades el comportamiento se conserva en su descripción real.
    if (label === 'Zona' && d.special && d.target === 'cell' && !d.summon && !d.teleport && !d.snare) return false;
    return true;
  });
  const conditions = rows.filter(([label, value]) => (label === 'Recarga' && value !== 'Ninguna') || (label === 'Usos' && !!d.perTurn))
    .map(([label, value]) => `${label}: ${value}`);
  const sockets = ctx.sockets;
  const slots = runeEligible(d) && sockets !== null ? (['mod', 'tf'] as const).map(slot => {
    const r = sockets?.[slot] ? RUNES2[sockets[slot]!] : undefined;
    return { label: r ? `${SLOT_NAME2[slot]}: ${r.name}` : SLOT_NAME2[slot], art: r ? asset(`icons/runes2/${r.id}.png`) : undefined };
  }) : undefined;
  // Los especiales sin una magnitud genérica no se etiquetan como «Control» por descarte:
  // su efecto depende de reglas particulares descritas en el catálogo.
  const kind = d.special && !d.dmg && !d.heal && !d.shield && !d.summon && !d.sphere && !d.detonate && !d.giveAp && !d.giveMp
    ? 'Efecto especial' : KIND_NAME[spellKind(d)];
  return {
    id: d.id, variant: 'spell', name: d.name,
    category: `${ctx.role ?? 'Hechizo'} · ${kind}`,
    art: spellIconUrl(d), artNative: 96, cost: `${d.ap} PA`, costIcon: asset('ui/recompensas-hechizos/badge-pa.png'),
    stats, conditions: [...conditions, ...(ctx.notes ?? [])], description: d.text, descriptionLabel: ctx.descriptionLabel,
    detail: ctx.cls ? CLASSES[ctx.cls].name : undefined,
    progress: ctx.upgrades === undefined ? undefined : `Mejoras: ${ctx.upgrades}/${MAX_SPELL_UPS}${ctx.upgrades === 0 ? ' (base)' : ''}`,
    slots, stateReason: ctx.stateReason, density: ctx.density, actionLabel: ctx.actionLabel,
  };
}
