import type { SpellDef } from '../classes/spells';
import { DOT } from '../statuses';
import type { AlchemyKind, CombatState, GameEvent, Pos, RuneCastVisual, Unit } from '../state';
import { captureRuneResults, heroDmg } from './circuits';
import { alive, dist, isFree, unitAt } from './grid';
import type { TacticalContext, TacticalOpts } from './tacticalTypes';

export const CONDITIONS: readonly AlchemyKind[] = ['burn','slow','poison','vuln'];
export const ALCHEMY_NAMES: Record<AlchemyKind,string> = {burn:'Combustión',slow:'Prisión espiritual',poison:'Contagio espiritual',vuln:'Ruptura espiritual'};
export const isCondition = (v: unknown): v is AlchemyKind => CONDITIONS.some((k) => k === v);
export const isAlchemist = (u: Unit): boolean => !!u.traits?.includes('alquimia2');
export const compatible = (u: Unit): AlchemyKind[] => CONDITIONS.filter((k) => (u.statuses[k]?.turns ?? 0) > 0 && !u.statuses[k]?.alchemyResidual);
const INCENDIO_RADIUS = 1;
const turnStamp = (s: CombatState): string => s.round + ':' + s.turn;
const alchemy = (u: Unit) => u.alchemy2 ??= { count:0 };
export const foxVisual = (): RuneCastVisual => ({ mode: 'direct', cells: [], links: [], results: [], fox: [] });
const around = (s: CombatState, u: Unit, at: Pos, r: number): Unit[] =>
  s.units.filter((t) => alive(t) && t.team !== u.team && dist(t.pos,at) <= r).sort((a,b) => dist(a.pos,at)-dist(b.pos,at) || a.id-b.id);
const canReceive = (u: Unit, k: AlchemyKind): boolean =>
  !u.statuses.immune && (k !== 'burn' || !u.traits?.includes('ignifugo'));
export const burnPending = (u: Unit): number => {
  const b=u.statuses.burn;
  return b ? b.turns*(DOT.burn+DOT.burnPerStack*Math.max(0,b.stacks-1)) : 0;
};
export function alchemyEffect(u: Unit, k: AlchemyKind, def?: SpellDef): string {
  const bonus = def?.id === 'z2_transmutacion' ? def.tacticMod ?? 0 : 0;
  const residual = def?.id === 'z2_transmutacion' && def.tacticRare ? ' · conserva el estado 1 turno' : '';
  if (k === 'burn') {
    const pending = burnPending(u), turns = u.statuses.burn?.turns ?? 0;
    const reserved = residual && turns > 0 ? pending / turns : 0;
    return pending - reserved + bonus + ' de daño inmediato antes de defensas' + residual;
  }
  if (k === 'slow') return (u.ai === 'boss' ? 'Reduce 2 PM de su próximo turno' : 'Inmoviliza durante un turno') + residual;
  if (k === 'poison') return 'Propaga Veneno reducido a enemigos cercanos' + residual;
  return heroDmg(8) + bonus + ' de daño inmediato antes de defensas' + residual;
}

function transmutationChoices(target: Unit, opts: TacticalOpts): AlchemyKind[] {
  if (opts.conditions?.length) return opts.conditions.map((entry) => entry.condition);
  const available = compatible(target);
  return opts.condition ? [opts.condition] : available.length === 1 ? available : [];
}

export function alchemyProblem(s: CombatState, u: Unit, d: SpellDef, at: Pos, opts: TacticalOpts): string | null {
  const t=unitAt(s,at);
  if (d.id === 'z2_nueve_caminos') {
    if (u.alchemy2?.kitsuneReady !== turnStamp(s)) return 'Transmuta después de Paso kitsune';
    return isFree(s, at) && !u.statuses.rooted ? null : 'Destino no disponible';
  }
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
  if (d.id === 'z2_transmutacion') {
    const choices = transmutationChoices(source, opts);
    if (!choices.length) return available.length ? 'Selecciona un estado compatible' : 'No tiene estados compatibles';
    if ((opts.condition && opts.conditions?.length) || choices.length > (d.tacticLegend ? 2 : 1)
      || new Set(choices).size !== choices.length || opts.conditions?.some((entry) => entry.unit !== source.id)
      || choices.some((k) => !available.includes(k))) return 'Selecciona estados distintos del mismo enemigo';
    return choices.includes('slow') && (source.statuses.immune || source.statuses.ward) ? 'El objetivo resiste la inmovilización' : null;
  }
  const condition=opts.condition ?? (available.length===1 ? available[0] : undefined);
  if (!condition || !available.includes(condition)) return available.length ? 'Selecciona un estado compatible' : 'No tiene estados compatibles';
  if (d.id==='z2_maldicion' && (!opts.anchor || !t || t===source || t.team===u.team || dist(u.pos,source.pos)>d.range[1]
    || !canReceive(t,condition) || t.statuses[condition] || t.statuses.ward)) return 'Elige otro enemigo que pueda recibir ese estado';
  return null;
}

function burn(u: Unit, target: Unit, turns: number, spreads: boolean, ctx: TacticalContext, ev: GameEvent[]): boolean {
  if (!alive(target) || !ctx.status(target, 'burn', turns, 1, ev)) return false;
  target.foxBurn = { owner: u.id, spreads };
  return true;
}

export function alchemyDeath(s: CombatState, t: Unit, ctx: TacticalContext, ev: GameEvent[]): void {
  if (!t.statuses.burn || !t.foxBurn?.spreads) return;
  const owner=s.units.find((u)=>u.id===t.foxBurn!.owner && alive(u));
  if (!owner) return;
  const index = ev.length;
  for (const other of around(s,owner,t.pos,1)) if (!other.statuses.burn) burn(owner,other,1,false,ctx,ev);
  if (!ev.slice(index).some((event) => event.t === 'status' && event.kind === 'burn')) return;
  const visual = foxVisual();
  const spread: GameEvent = { t: 'runeContact', kind: 'foxSpread', at: { ...t.pos }, results: visual.results };
  ev.splice(index, 0, spread);
  captureRuneResults(visual, ev.slice(index), 1, spread.at, s);
}

function resonate(s: CombatState, u: Unit, ctx: TacticalContext, ev: GameEvent[]): void {
  const st = alchemy(u), stamp = turnStamp(s);
  if (st.kitsuneStep === stamp) {
    delete st.kitsuneStep;
    st.kitsuneReady = stamp;
  }
  if (st.refunded!==stamp) {
    st.refunded=stamp; u.ap++;
    ev.push({t:'drain',unit:u.id,ap:1,mp:0});
    if (u.evolutions?.includes('z2_resonante')) ctx.heal(u,2,ev);
  }
  st.count++;
  if (st.count >= 3) { st.count=0; st.bonus=true; }
}
function transmute(s: CombatState, u: Unit, t: Unit, k: AlchemyKind, ctx: TacticalContext, ev: GameEvent[], bonus = 0, preserve = false): boolean {
  const original=t.statuses[k];
  if (!original || original.alchemyResidual || original.turns<=0 || (k==='slow' && (t.statuses.immune || t.statuses.ward))) return false;
  const index = ev.length, at = { ...t.pos };
  const pending = burnPending(t);
  const residualBurn = preserve && k === 'burn' ? pending / original.turns : 0;
  delete t.statuses[k];
  if (k==='burn') {
    delete t.foxBurn;
    const damage = pending - residualBurn + bonus;
    if (damage > 0) ctx.hit(s,u,t,damage,'combustión',ev,{pierce:true});
  }
  if (k==='vuln') ctx.hit(s,u,t,heroDmg(8)+bonus,'ruptura espiritual',ev);
  if (k==='slow') ctx.status(t,'rooted',1,1,ev);
  if (k==='poison') for (const other of around(s,u,t.pos,u.evolutions?.includes('z2_contagio') ? 3 : 2)) {
    if (other!==t && !other.statuses.poison) ctx.status(other,'poison',Math.max(1,original.turns-1),Math.max(1,Math.floor(original.stacks/2)),ev);
  }
  if (preserve && alive(t)) {
    t.statuses[k] = { ...original, turns: 1, alchemyResidual: true };
    ev.push({ t: 'status', unit: t.id, kind: k, turns: 1 });
  }
  resonate(s,u,ctx,ev);
  const launch = ev[0];
  if (launch?.t === 'cast' && launch.runeVisual?.fox) {
    const visual = launch.runeVisual;
    const delay = 130 + visual.fox!.length * 115;
    visual.fox!.push({ kind: 'transmute', at, state: k, residual: preserve && alive(t) });
    const start = visual.results.length;
    captureRuneResults(visual, ev, index, at, s);
    for (const result of visual.results.slice(start)) result.delay = delay;
  }
  return true;
}

export function castAlchemy(s: CombatState, u: Unit, d: SpellDef, at: Pos, opts: TacticalOpts, ctx: TacticalContext, ev: GameEvent[]): void {
  const t=unitAt(s,at), st=alchemy(u);
  const launch = ev[0];
  const visual = launch?.t === 'cast' ? launch.runeVisual : undefined;
  const effects = visual?.fox;
  if (d.id === 'z2_transmutacion') {
    for (const condition of transmutationChoices(t!, opts)) {
      if (s.over || !alive(u) || !alive(t!)) break;
      transmute(s, u, t!, condition, ctx, ev, d.tacticMod ?? 0, !!d.tacticRare);
    }
    return;
  }
  if (d.id === 'z2_nueve_caminos') {
    delete st.kitsuneReady;
    ctx.walk(s, u, at, ev, true);
    effects?.push({ kind: 'paths', at: { ...u.pos } });
    return;
  }
  if (d.id==='z2_espejo') {
    const condition=opts.condition ?? compatible(t!)[0]!;
    delete t!.statuses[condition];
    if (condition==='burn') delete t!.foxBurn;
    t!.shield+=6; ev.push({t:'shield',unit:t!.id,amount:6});
    effects?.push({ kind: 'purify', at: { ...t!.pos }, state: condition });
    return;
  }
  if (d.id==='z2_maldicion') {
    const source=unitAt(s,opts.anchor!)!, k=opts.condition ?? compatible(source)[0]!, original=source.statuses[k]!;
    if (ctx.status(t!,k,original.turns,original.stacks,ev)) {
      t!.statuses[k]={...original};
      delete source.statuses[k];
      if (k==='burn') { t!.foxBurn=source.foxBurn; delete source.foxBurn; }
      effects?.push({ kind: 'transfer', from: { ...source.pos }, at: { ...t!.pos }, state: k });
    }
    return;
  }
  if (d.id==='z2_paso' || d.id==='z2_danza') {
    const origin = { ...u.pos };
    ctx.walk(s,u,at,ev);
    if (!alive(u) || s.over) return;
    const targets = new Set(around(s, u, at, 1));
    if (d.id === 'z2_paso' && d.tacticRare) for (const enemy of around(s, u, origin, 1)) targets.add(enemy);
    if (d.id === 'z2_paso' && d.tacticLegend) {
      st.kitsuneStep = turnStamp(s);
      if (!u.spells.some((slot) => slot.id === 'z2_nueve_caminos')) u.spells.push({ id: 'z2_nueve_caminos', cd: 0 });
    }
    for (const other of targets) {
      if (d.id==='z2_paso') ctx.status(other,'slow',1,1,ev);
      else if (other.ai!=='boss') for (const k of compatible(other)) {
        const condition=other.statuses[k]!;
        const before = condition.turns;
        condition.turns=Math.min(5,condition.turns+1);
        if (condition.turns !== before) effects?.push({ kind: 'prolong', at: { ...other.pos }, state: k });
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
    if (bonus && i === 0) effects?.push({ kind: 'resonance', at: { ...other.pos } });
    if (d.id==='z2_fractura') ctx.status(other,'vuln',d.classStatus?.turns ?? 1,1,ev);
    else {
      const applied = burn(u,other,(d.classStatus?.turns ?? 2)+(d.tacticMod ?? 0),!!d.tacticRare,ctx,ev);
      const stamp = turnStamp(s);
      if (applied && d.tacticLegend && st.spread!==stamp) {
        st.spread=stamp;
        const spread: Pos[] = [];
        for (const adjacent of around(s,u,other.pos,INCENDIO_RADIUS)) if (adjacent!==other && burn(u,adjacent,2,false,ctx,ev)) {
          spread.push({ ...adjacent.pos });
        }
        effects?.push({ kind: 'inferno', at: { ...other.pos }, spread });
      }
    }
  }
}
