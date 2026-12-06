/** Adaptador de datos del componente maestro (ART.UI.08.2).
 * No aplica ni simula reglas: recibe la definición efectiva que entrega el motor.
 */
import type { SpellDef } from '../core/classes/spells';
import { CLASSES } from '../core/classes/classes';
import type { ClassId } from '../core/state';
import { MAX_SPELL_UPS } from '../core/upgrades';
import { RUNES2, SLOT_NAME2, runeEligible, skillRuneIds } from '../core/runes2';
import { KIND_NAME, spellIconUrl, spellKind, spellRows } from './spellicons';
import type { CardMetric, MasterCardData } from './masterCard';

const asset = (path: string) => import.meta.env.BASE_URL + path;
export interface SpellCardContext {
  cls?: ClassId;
  role?: 'Básico' | 'Avanzado' | 'Mejora';
  /** Mejoras confirmadas de la habilidad, no nivel del héroe. */
  upgrades?: number;
  /** Runas engarzadas (ids en orden de engarce). null omite el bloque si el contexto no usa el sistema 2.0. */
  sockets?: readonly string[] | null;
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
  const relevant = rows.filter(([label]) => {
    if (label === 'Coste' || label === 'Usos' || label === 'Recarga') return false;
    // Disparo arcano depende de la munición, su texto ya explica cada caso.
    if (label === 'Daño' && d.special === 'p2shot') return false;
    // El resumen genérico de casilla libre puede llamar «trampa» a una acción especial.
    // En esas habilidades el comportamiento se conserva en su descripción real.
    if (label === 'Zona' && d.special && d.target === 'cell' && !d.summon && !d.teleport && !d.snare) return false;
    return true;
  });
  const metrics: CardMetric[] = [{ key: 'pa', label: 'PA', value: String(d.ap), icon: asset('ui/recompensas-hechizos/badge-pa.png') }];
  const iconFor = { Daño: ['damage', 'icons/espada.png'], Curación: ['heal', 'icons/curacion.png'], Escudo: ['shield', 'icons/escudo.png'] } as const;
  for (const [label, value] of relevant) {
    if (label === 'Alcance') {
      const number = d.range[1] === 0 ? '0' : d.range[0] === d.range[1] ? String(d.range[1]) : `${d.range[0]}–${d.range[1]}`;
      const detail = d.range[1] === 0 ? value : value.replace(/^\d+(?:-\d+)? casillas(?: · )?/, '');
      metrics.push({ key: 'range', label: 'Alcance', value: number, icon: asset('ui/recompensas-hechizos/badge-alcance.png'), detail: detail || undefined });
    } else if (label === 'Daño' || label === 'Curación' || label === 'Escudo') {
      const [key, icon] = iconFor[label];
      const match = /^(\d+(?:[-–]\d+)?)(.*)$/.exec(value);
      metrics.push({ key, label, value: match?.[1] ?? value, detail: match?.[2]?.trim() || undefined, icon: asset(icon) });
    }
  }
  const stats = relevant.filter(([label]) => !['Daño', 'Curación', 'Escudo', 'Alcance'].includes(label));
  const conditions = rows.filter(([label, value]) => (label === 'Recarga' && value !== 'Ninguna') || (label === 'Usos' && !!d.perTurn))
    .map(([label, value]) => `${label}: ${value}`);
  const sockets = ctx.sockets;
  // Cantidad variable de runas: una pieza por runa (tipo, nombre y arte); sin runas, un engarce vacío.
  const runes = skillRuneIds(sockets).flatMap(id => RUNES2[id] ? [RUNES2[id]!] : []);
  const slots = runeEligible(d) && sockets !== null
    ? runes.length ? runes.map(r => ({ label: SLOT_NAME2[r.slot], name: r.name, art: asset(`icons/runes2/${r.id}.png`) })) : [{ label: 'Sin runas' }]
    : undefined;
  // Los especiales sin una magnitud genérica no se etiquetan como «Control» por descarte:
  // su efecto depende de reglas particulares descritas en el catálogo.
  const kind = d.special && !d.dmg && !d.heal && !d.shield && !d.summon && !d.sphere && !d.detonate && !d.giveAp && !d.giveMp
    ? 'Efecto especial' : KIND_NAME[spellKind(d)];
  return {
    id: d.id, variant: 'spell', name: d.name,
    category: `${ctx.role ?? 'Hechizo'} · ${kind}`,
    art: spellIconUrl(d), artNative: 144, metrics,
    stats, conditions: [...conditions, ...(ctx.notes ?? [])], description: d.text, descriptionLabel: ctx.descriptionLabel,
    detail: ctx.cls ? CLASSES[ctx.cls].name : undefined,
    progressTrack: ctx.upgrades === undefined ? undefined : { current: ctx.upgrades, total: MAX_SPELL_UPS },
    slots, stateReason: ctx.stateReason, density: ctx.density, actionLabel: ctx.actionLabel,
  };
}
