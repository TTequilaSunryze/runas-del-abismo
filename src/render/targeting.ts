import type { SpellDef } from '../core/classes/spells';
import { compatible } from '../core/combat/alchemy';
import { ownNodeAt } from '../core/combat/circuits';
import { shotRange } from '../core/combat/ballistics';
import type { CastOpts } from '../core/combat/drum';
import { castProblem } from '../core/combat/engine';
import { dist, hasLineOfSight, lineCells, unitAt } from '../core/combat/grid';
import type { MutationOpts } from '../core/combat/metamorphosis';
import type { ShadowOpts } from '../core/combat/shadowEchoes';
import type { TacticalOpts } from '../core/combat/tacticalTypes';
import { key, type CombatState, type Pos, type Unit } from '../core/state';

export type AimOptions = CastOpts & MutationOpts & ShadowOpts & TacticalOpts;

export function firstAim(def: SpellDef, opts: AimOptions): boolean {
  return !opts.anchor && ['r2_rebote', 'r2_bifurcada', 'k2_destino', 'z2_maldicion', 'a2_recolocar'].includes(def.id);
}

export function aimRange(u: Unit, def: SpellDef): number {
  if (def.id.startsWith('r2_')) return shotRange(u, def);
  if (/^[kzb]2_/.test(def.id)) return def.range[1];
  return def.range[1] + (def.range[1] > 1 ? u.statuses.reach?.stacks ?? 0 : 0);
}

export function aimProblem(s: CombatState, u: Unit, def: SpellDef, at: Pos, opts: AimOptions): string | null {
  if (firstAim(def, opts)) {
    const target = unitAt(s, at);
    const enemy = def.target === 'enemy';
    const bounce = def.id === 'r2_rebote';
    const distance = bounce ? lineCells(u.pos, at).length : dist(u.pos, at);
    if (bounce && !s.obstacles.includes(key(at)) && !(s.braziers ?? []).includes(key(at))
      && (!u.evolutions?.includes('r2_geometria') || u.ballistics2?.magic || target)) return 'Elige una superficie de rebote';
    if (def.special === 'a2move' && !ownNodeAt(s, u, at)) return 'Elige uno de tus nodos';
    if (def.special !== 'a2move' && ((enemy && (!target || target.team === u.team || target.statuses.invis))
      || distance < def.range[0] || distance > aimRange(u, def)
      || (def.los && !hasLineOfSight(s, u.pos, at)))) return 'Primer objetivo fuera de alcance o inválido';
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
      if (!aimProblem(s, u, def, { x, y }, { ...opts, anchor: at })) return null;
    }
    return 'No hay una segunda selección válida desde aquí';
  }
  const problem = castProblem(s, u, def, at, opts);
  return problem && !opts.condition && !opts.conditions?.length && aimConditions(s, u, def, at, opts).length ? null : problem;
}

export function aimConditions(s: CombatState, u: Unit, def: SpellDef, at: Pos, opts: AimOptions): NonNullable<TacticalOpts['condition']>[] {
  if (!['z2_transmutacion', 'z2_espejo', 'z2_maldicion'].includes(def.id)) return [];
  const sourceAt = def.id === 'z2_maldicion' ? opts.anchor : at;
  const source = sourceAt && unitAt(s, sourceAt);
  return source ? compatible(source).filter((condition) => !castProblem(s, u, def, at, { ...opts, condition, conditions: undefined })) : [];
}
