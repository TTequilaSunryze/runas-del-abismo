import type { SpellDef } from '../classes/spells';
import type { CombatState, GameEvent, Pos, Unit } from '../state';
import { alive, dist, hasLineOfSight, inBounds, isAlone, unitAt } from './grid';
import { alchemyProblem, castAlchemy, isAlchemist, isCondition } from './alchemy';
import { fireShot, isBallistic, shotPlan } from './ballistics';
import { castPrison, isJailer, isSoul, prisonProblem } from './prison';
import type { TacticalContext, TacticalOpts } from './tacticalTypes';

export function cleanTacticalOpts(input: TacticalOpts): TacticalOpts {
  const pos = (p: Pos | undefined): Pos | undefined => p && Number.isSafeInteger(p.x) && Number.isSafeInteger(p.y) ? {x:p.x,y:p.y} : undefined;
  const conditions = Array.isArray(input.conditions) ? input.conditions.slice(0,3).filter((e) =>
    e && Number.isSafeInteger(e.unit) && isCondition(e.condition)).map((e) => ({unit:e.unit,condition:e.condition})) : undefined;
  return { soul:isSoul(input.soul) ? input.soul : undefined, convert:isSoul(input.convert) ? input.convert : undefined,
    condition:isCondition(input.condition) ? input.condition : undefined, anchor:pos(input.anchor), relocation: typeof input.relocation === 'string' && /^\d+:\d+:[01]$/.test(input.relocation) ? input.relocation : undefined, twin:pos(input.twin), conditions };
}

export function tacticalProblem(s: CombatState, u: Unit, d: SpellDef, at: Pos, opts: TacticalOpts): string | null {
  if (!inBounds(s,at)) return 'Casilla fuera del tablero';
  if (d.id.startsWith('r2_')) return isBallistic(u) && shotPlan(s,u,d,at,opts) ? null : 'Trayectoria inválida';
  const prison=d.id.startsWith('k2_');
  if (prison ? !isJailer(u) : !isAlchemist(u)) return 'Habilidad incompatible con esta unidad';
  const range=dist(u.pos,at), target=unitAt(s,at);
  const diagonal = d.id === 'k2_siega' && d.tacticMod && Math.abs(at.x-u.pos.x) === 1 && Math.abs(at.y-u.pos.y) === 1;
  // en solitario, el Carcelero sella el pacto consigo mismo
  const pact = d.id === 'k2_pacto' && range === 0 && isAlone(s,u);
  if (!diagonal && !pact && (range<d.range[0] || range>d.range[1])) return 'Fuera de alcance';
  if (d.los && !hasLineOfSight(s,u.pos,at)) return 'Sin línea de visión';
  if ((d.target==='enemy' || d.target==='ally') && (!target || !alive(target) || (target.team===u.team)!==(d.target==='ally')
    || (d.target==='enemy' && target.statuses.invis))) return 'Elige un objetivo válido';
  return prison ? prisonProblem(s,u,d,at,opts) : alchemyProblem(s,u,d,at,opts);
}

export function castTactical(s: CombatState,u: Unit,d: SpellDef,at: Pos,opts: TacticalOpts,ctx: TacticalContext,ev: GameEvent[]): void {
  if (d.id.startsWith('k2_')) castPrison(s,u,d,at,opts,ctx,ev);
  else if (d.id.startsWith('r2_')) fireShot(s,u,d,at,opts,ctx,ev);
  else castAlchemy(s,u,d,at,opts,ctx,ev);
}
