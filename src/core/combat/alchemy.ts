import type { SpellDef } from '../classes/spells';
import { DOT } from '../statuses';
import type { AlchemyKind, CombatState, GameEvent, Pos, Unit } from '../state';
import { heroDmg } from './circuits';
import { alive, dist, isFree, unitAt } from './grid';
import type { TacticalContext, TacticalOpts } from './tacticalTypes';

export const CONDITIONS: readonly AlchemyKind[] = ['burn','slow','poison','vuln'];
export const ALCHEMY_NAMES: Record<AlchemyKind,string> = {burn:'Combustión',slow:'Prisión espiritual',poison:'Contagio espiritual',vuln:'Ruptura espiritual'};
export const isCondition = (v: unknown): v is AlchemyKind => CONDITIONS.some((k) => k === v);
export const isAlchemist = (u: Unit): boolean => !!u.traits?.includes('alquimia2');
export const compatible = (u: Unit): AlchemyKind[] => CONDITIONS.filter((k) => (u.statuses[k]?.turns ?? 0) > 0);
const alchemy = (u: Unit) => u.alchemy2 ??= { count:0 };
const around = (s: CombatState, u: Unit, at: Pos, r: number): Unit[] =>
  s.units.filter((t) => alive(t) && t.team !== u.team && dist(t.pos,at) <= r).sort((a,b) => dist(a.pos,at)-dist(b.pos,at) || a.id-b.id);
const canReceive = (u: Unit, k: AlchemyKind): boolean =>
  !u.statuses.immune && (k !== 'burn' || !u.traits?.includes('ignifugo'));
export const burnPending = (u: Unit): number => {
  const b=u.statuses.burn;
  return b ? b.turns*(DOT.burn+DOT.burnPerStack*Math.max(0,b.stacks-1)) : 0;
};
export const alchemyEffect = (u: Unit, k: AlchemyKind): string =>
  k === 'burn' ? burnPending(u) + ' de daño pendiente' : k === 'slow' ? 'Inmoviliza durante un turno'
  : k === 'poison' ? 'Propaga Veneno reducido a enemigos cercanos' : heroDmg(8) + ' de daño inmediato';

export function alchemyProblem(s: CombatState, u: Unit, d: SpellDef, at: Pos, opts: TacticalOpts): string | null {
  const t=unitAt(s,at);
  if (d.id === 'z2_paso' || d.id === 'z2_danza') return isFree(s,at) && !u.statuses.rooted ? null : 'Destino no disponible';
  if (d.id === 'z2_eclipse') {
    const targets=around(s,u,at,2).filter((v) => compatible(v).length);
    const choices=opts.conditions ?? [];
    return targets.length && choices.length <= 3 && new Set(choices.map((x)=>x.unit)).size===choices.length
      && choices.every((x)=>targets.some((v)=>v.id===x.unit && compatible(v).includes(x.condition))) ? null : 'Elige hasta tres enemigos con estados compatibles';
  }
  if (d.id !== 'z2_transmutacion' && d.id !== 'z2_espejo' && d.id !== 'z2_maldicion') return null;
  const source=d.id==='z2_maldicion' && opts.anchor ? unitAt(s,opts.anchor) : t;
  if (!source || (d.id==='z2_espejo' ? source.team!==u.team : source.team===u.team)) return 'Objetivo no compatible';
  const available=compatible(source);
  const condition=opts.condition ?? (available.length===1 ? available[0] : undefined);
  if (!condition || !available.includes(condition)) return available.length ? 'Selecciona un estado compatible' : 'No tiene estados compatibles';
  if (d.id==='z2_maldicion' && (!opts.anchor || !t || t===source || t.team===u.team || dist(u.pos,source.pos)>d.range[1]
    || !canReceive(t,condition) || t.statuses[condition] || t.statuses.ward)) return 'Elige otro enemigo que pueda recibir ese estado';
  if (d.id==='z2_transmutacion' && condition==='slow' && (source.statuses.immune || source.statuses.ward)) return 'El objetivo resiste la inmovilización';
  return null;
}

function burn(u: Unit, target: Unit, turns: number, spreads: boolean, ctx: TacticalContext, ev: GameEvent[]): void {
  if (ctx.status(target,'burn',turns,1,ev)) target.foxBurn={owner:u.id,spreads};
}

export function alchemyDeath(s: CombatState, t: Unit, ctx: TacticalContext, ev: GameEvent[]): void {
  if (!t.statuses.burn || !t.foxBurn?.spreads) return;
  const owner=s.units.find((u)=>u.id===t.foxBurn!.owner && alive(u));
  if (!owner) return;
  for (const other of around(s,owner,t.pos,1)) if (!other.statuses.burn) burn(owner,other,1,false,ctx,ev);
}

function resonate(s: CombatState, u: Unit, ctx: TacticalContext, ev: GameEvent[]): void {
  const st=alchemy(u), stamp=s.round+':'+s.turn;
  if (st.refunded!==stamp) {
    st.refunded=stamp; u.ap++;
    ev.push({t:'drain',unit:u.id,ap:1,mp:0});
    if (u.evolutions?.includes('z2_resonante')) ctx.heal(u,2,ev);
  }
  st.count++;
  if (st.count >= 3) { st.count=0; st.bonus=true; }
}
function transmute(s: CombatState, u: Unit, t: Unit, k: AlchemyKind, ctx: TacticalContext, ev: GameEvent[], improved = false): boolean {
  const original=t.statuses[k];
  if (!original || original.turns<=0 || (k==='slow' && (t.statuses.immune || t.statuses.ward))) return false;
  const pending=burnPending(t);
  delete t.statuses[k];
  if (k==='burn') {
    delete t.foxBurn;
    ctx.hit(s,u,t,pending+(improved?2:0),'combustión',ev,{pierce:true});
  }
  if (k==='vuln') ctx.hit(s,u,t,heroDmg(8)+(improved?2:0),'ruptura espiritual',ev);
  if (k==='slow') ctx.status(t,'rooted',1,1,ev);
  if (k==='poison') for (const other of around(s,u,t.pos,u.evolutions?.includes('z2_contagio') ? 3 : 2)) {
    if (other!==t && !other.statuses.poison) ctx.status(other,'poison',Math.max(1,original.turns-1),Math.max(1,Math.floor(original.stacks/2)),ev);
  }
  resonate(s,u,ctx,ev);
  return true;
}

export function castAlchemy(s: CombatState, u: Unit, d: SpellDef, at: Pos, opts: TacticalOpts, ctx: TacticalContext, ev: GameEvent[]): void {
  const t=unitAt(s,at), st=alchemy(u);
  if (d.id==='z2_transmutacion') {
    if (transmute(s,u,t!,opts.condition ?? compatible(t!)[0]!,ctx,ev,!!d.tacticRare) && d.tacticLegend && alive(u)) {
      u.shield+=4; ev.push({t:'shield',unit:u.id,amount:4});
    }
    return;
  }
  if (d.id==='z2_espejo') {
    const condition=opts.condition ?? compatible(t!)[0]!;
    delete t!.statuses[condition];
    if (condition==='burn') delete t!.foxBurn;
    t!.shield+=6; ev.push({t:'shield',unit:t!.id,amount:6});
    return;
  }
  if (d.id==='z2_maldicion') {
    const source=unitAt(s,opts.anchor!)!, k=opts.condition ?? compatible(source)[0]!, original=source.statuses[k]!;
    if (ctx.status(t!,k,original.turns,original.stacks,ev)) {
      t!.statuses[k]={...original};
      delete source.statuses[k];
      if (k==='burn') { t!.foxBurn=source.foxBurn; delete source.foxBurn; }
    }
    return;
  }
  if (d.id==='z2_paso' || d.id==='z2_danza') {
    ctx.walk(s,u,at,ev);
    if (!alive(u) || s.over) return;
    for (const other of around(s,u,at,d.tacticRare ? 2 : 1)) {
      if (d.id==='z2_paso') ctx.status(other,'slow',d.tacticLegend ? 2 : 1,1,ev);
      else if (other.ai!=='boss') for (const k of compatible(other)) {
        const condition=other.statuses[k]!;
        condition.turns=Math.min(5,condition.turns+1);
      }
    }
    return;
  }
  if (d.id==='z2_eclipse') {
    const nearby=around(s,u,at,2).filter((other)=>compatible(other).length);
    const selection=opts.conditions?.length ? opts.conditions : nearby.slice(0,3).map((other)=>({unit:other.id,condition:compatible(other)[0]!}));
    for (const picked of selection) {
      if (s.over) break;
      const other=nearby.find((v)=>v.id===picked.unit);
      if (other && alive(other)) transmute(s,u,other,picked.condition,ctx,ev);
    }
    return;
  }
  const targets=d.id==='z2_fuego' ? around(s,u,at,1) : [t!];
  const bonus=st.bonus;
  if (targets.length) st.bonus=false;
  for (const [i,other] of targets.entries()) {
    if (s.over || !alive(u) || !alive(other)) break;
    ctx.hit(s,u,other,(d.dmg?.[0] ?? 0)+(bonus && i===0 ? heroDmg(u.evolutions?.includes('z2_eclipse_evo') ? 6 : 4) : 0),d.id,ev,{direct:true});
    if (d.id==='z2_fractura') ctx.status(other,'vuln',1,1,ev);
    else {
      burn(u,other,2+(d.tacticMod ?? 0),!!d.tacticRare,ctx,ev);
      const stamp=s.round+':'+s.turn;
      if (d.tacticLegend && st.spread!==stamp) {
        st.spread=stamp;
        for (const adjacent of around(s,u,other.pos,1)) if (adjacent!==other) burn(u,adjacent,2,false,ctx,ev);
      }
    }
  }
}
