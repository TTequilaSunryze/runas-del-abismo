import { SPELLS, type SpellDef } from '../classes/spells';
import { type CombatState, type GameEvent, type Pos, type PrisonEffect, type SoulKind, type Unit } from '../state';
import { captureRuneResults, heroDmg } from './circuits';
import { alive, dist, isAlone, same, unitAt } from './grid';
import type { TacticalContext, TacticalOpts } from './tacticalTypes';
import { relicSpellShield,relicSpellHealing } from './relicEffects';

export const SOULS: readonly SoulKind[] = ['vital','atormentada','protectora'];
export const isSoul = (v: unknown): v is SoulKind => SOULS.some((kind) => kind === v);
export const isJailer = (u: Unit): boolean => !!u.traits?.includes('prision2');
export const prisonOf = (u: Unit) => u.prison2 ??= { souls: [], marks: [], extracted: {} };
export const PRISON_CAP = 4;
export const SOUL_EFFECTS = { vital:10, atormentada:12, protectora:12 } as const;
export const JUDGMENT = { vital:5, atormentada:6, protectora:6 } as const;
export const soulKind = (t: Unit): SoulKind => t.spells.some((x) => (SPELLS[x.id]?.heal ?? 0)>0) || t.traits?.includes('mender') ? 'vital'
  : t.ai === 'pillar' || t.armor >= 4 || t.traits?.includes('guard') || t.traits?.includes('thorns') ? 'protectora' : 'atormentada';
export const prisonMarked = (u: Unit, target: Unit): boolean => !!u.prison2?.marks.includes(target.id);
export function canExtract(s: CombatState, u: Unit, t: Unit): boolean {
  const last = u.prison2?.extracted[t.id];
  return t.summoner === undefined && t.ai !== 'pillar' && (last === undefined || (t.ai === 'boss' && s.round - last >= 2));
}

function show(ev: GameEvent[], u: Unit, at: Pos, effect: PrisonEffect, from?: Pos): void {
  ev.push({ t: 'prisonFx', unit: u.id, at: { ...at }, from: from && { ...from }, effect });
}

function capture(s: CombatState, u: Unit, t: Unit, kind: SoulKind, ev: GameEvent[]): boolean {
  const p = prisonOf(u);
  if (p.souls.length >= PRISON_CAP || !canExtract(s,u,t)) return false;
  p.souls.push(kind);
  p.marks = p.marks.filter((id) => id !== t.id);
  p.extracted[t.id] = s.round;
  show(ev, u, t.pos, { kind: 'capture', soul: kind }, u.pos);
  ev.push({ t:'note', text: u.name + ' captura un alma ' + kind + '.' });
  return true;
}

export function prisonDeath(s: CombatState, target: Unit, ev: GameEvent[], caster?: number, picked?: SoulKind): void {
  for (const u of s.units) {
    if (!alive(u) || u.team === target.team || !prisonMarked(u,target)) continue;
    capture(s,u,target,target.ai==='boss' && caster===u.id && picked ? picked : soulKind(target),ev);
  }
}

export const fixedSoul = (id: string): SoulKind | undefined =>
  id === 'k2_pacto' ? 'protectora' : id === 'k2_guadana' ? 'atormentada' : id === 'k2_redencion' ? 'vital' : undefined;

export function prisonProblem(s: CombatState, u: Unit, d: SpellDef, at: Pos, opts: TacticalOpts): string | null {
  const p = u.prison2, stock = p?.souls ?? [];
  const picked = fixedSoul(d.id) ?? opts.soul ?? stock[0];
  const target = unitAt(s,at);
  if (d.id === 'k2_inicial') return !same(at,u.pos) || p?.initial || !isSoul(opts.soul) || stock.length >= PRISON_CAP ? 'Elige el alma inicial una sola vez' : null;
  if ((d.id==='k2_cadena' || d.id==='k2_siega') && target?.ai==='boss' && canExtract(s,u,target) && stock.length<PRISON_CAP
    && (prisonMarked(u,target) || (d.id==='k2_cadena' && d.tacticLegend && !p?.firstChain)) && !isSoul(opts.soul)) return 'Elige el alma que quieres extraer del jefe';
  if (d.id === 'k2_juicio') return same(at,u.pos) && stock.length ? null : 'Necesitas al menos un alma';
  if (d.id === 'k2_liberacion' && opts.convert) {
    return d.tacticRare && same(at,u.pos) && isSoul(opts.soul) && stock.includes(opts.soul) && opts.soul !== opts.convert
      && p?.converted !== s.round + ':' + s.turn ? null : 'Conversión no disponible';
  }
  if ((fixedSoul(d.id) || d.id === 'k2_liberacion' || d.id === 'k2_prision') && (!picked || !stock.includes(picked))) return 'No tienes el alma requerida';
  if (d.id === 'k2_liberacion' && (!target || (picked === 'atormentada' ? target.team === u.team : target.team !== u.team))) return 'Elige un objetivo compatible con el alma';
  if (d.id === 'k2_pacto' && (!target || (target === u && !isAlone(s,u)))) return 'Elige a otro aliado';
  if (d.id === 'k2_destino') {
    const other = opts.anchor && unitAt(s,opts.anchor);
    if (!other || other === target || other.team === u.team || dist(u.pos,other.pos) > d.range[1]) return 'Elige dos enemigos a alcance';
  }
  return null;
}

function shield(u: Unit, amount: number, ev: GameEvent[], owner?: Unit): void {
  if (!amount || !alive(u)) return;
  u.shield += amount;
  if (owner?.evolutions?.includes('k2_puertas')) u.soulShield = owner.id;
  ev.push({t:'shield',unit:u.id,amount});
}

function registerConsumption(s: CombatState, u: Unit, count: number, ctx: TacticalContext, ev: GameEvent[]): void {
  const p = prisonOf(u);
  if (!u.evolutions?.includes('k2_rey')) return;
  p.consumed = (p.consumed ?? 0) + count;
  while (p.consumed >= 3) {
    p.consumed -= 3;
    for (const v of s.units.filter((t) => alive(t) && t.team !== u.team && dist(u.pos,t.pos) <= 2)) {
      if (!s.over) ctx.hit(s,u,v,heroDmg(8),'onda del purgatorio',ev);
    }
  }
}

export function prisonCells(s: CombatState, u: Unit, d: SpellDef, at: Pos): Pos[] {
  const radius = d.id === 'k2_juicio' || d.id === 'k2_redencion' || d.id === 'k2_guadana' ? 2 : 0;
  const center = d.id === 'k2_juicio' || d.id === 'k2_guadana' ? u.pos : at;
  const cells: Pos[] = [];
  for (let x=0;x<s.w;x++) for (let y=0;y<s.h;y++) {
    const p={x,y};
    if (dist(center,p) > radius) continue;
    if (d.id === 'k2_guadana' && (x-u.pos.x)*(at.x-u.pos.x)+(y-u.pos.y)*(at.y-u.pos.y) <= 0) continue;
    cells.push(p);
  }
  return cells;
}
const cleansable = ['burn','poison','bleed','slow','vuln','stun','rooted','weak'] as const;
export function castPrison(s: CombatState, u: Unit, d: SpellDef, at: Pos, opts: TacticalOpts, ctx: TacticalContext, ev: GameEvent[]): void {
  const p = prisonOf(u), target = unitAt(s,at);
  const stock = p.souls;
  if (d.id === 'k2_inicial') {
    p.initial = true;
    stock.push(opts.soul!);
    show(ev, u, u.pos, { kind: 'capture', soul: opts.soul! });
    return;
  }
  if (d.id === 'k2_cadena' || d.id === 'k2_siega') {
    const t = target!, marked = prisonMarked(u,t), chain = d.id === 'k2_cadena', first = !p.firstChain;
    if (chain) {
      p.firstChain = true;
      show(ev, u, t.pos, { kind: 'chain' }, u.pos);
    }
    const available = canExtract(s,u,t);
    if (available && (marked || (chain && d.tacticLegend && first))) {
      const soul = t.ai === 'boss' && opts.soul ? opts.soul : soulKind(t);
      if (capture(s, u, t, soul, ev)) {
        if (chain && d.tacticLegend && first && !marked) show(ev, u, t.pos, { kind: 'exorcism' });
        if (!chain && d.tacticLegend) for (const ally of s.units.filter((a) => alive(a) && a.team === u.team && (a === u ? isAlone(s,u) : dist(a.pos,u.pos) === 1))) {
          show(ev, u, ally.pos, { kind: 'procession', soul }, u.pos);
          shield(ally,4,ev,u);
        }
      }
    } else if (chain && available) {
      p.marks.push(t.id);
      show(ev, u, t.pos, { kind: 'condemn' });
      if (d.tacticRare) {
        const other = s.units.filter((a) => a !== t && alive(a) && a.team !== u.team && canExtract(s,u,a) && !prisonMarked(u,a) && dist(t.pos,a.pos) <= 2)
          .sort((a,b) => dist(t.pos,a.pos)-dist(t.pos,b.pos) || a.id-b.id)[0];
        if (other) {
          p.marks.push(other.id);
          show(ev, u, other.pos, { kind: 'chain' }, t.pos);
          show(ev, u, other.pos, { kind: 'condemn' });
        }
      }
    }
    ctx.hit(s,u,t,(d.dmg?.[0] ?? 0) + (!chain && marked && d.tacticRare ? heroDmg(4) : 0),d.id,ev,{direct:true});
    return;
  }
  if (d.id === 'k2_destino') {
    const other = unitAt(s,opts.anchor!)!, until=s.round+1;
    target!.soulBond = { owner:u.id,other:other.id,until };
    other.soulBond = { owner:u.id,other:target!.id,until };
    show(ev, u, target!.pos, { kind: 'chain' }, other.pos);
    show(ev, u, target!.pos, { kind: 'condemn' });
    show(ev, u, other.pos, { kind: 'condemn' });
    return;
  }
  if (d.id === 'k2_liberacion' && opts.convert) {
    stock[stock.indexOf(opts.soul!)] = opts.convert;
    p.converted = s.round + ':' + s.turn;
    show(ev, u, u.pos, { kind: 'convert', before: opts.soul!, soul: opts.convert });
    return;
  }
  const picked = fixedSoul(d.id) ?? opts.soul ?? stock[0]!;
  const spent = d.id==='k2_juicio' ? [...stock] : [picked];
  for (const kind of spent) stock.splice(stock.indexOf(kind),1);
  show(ev, u, u.pos, { kind: 'release', souls: spent },
    d.id === 'k2_liberacion' || d.id === 'k2_pacto' || d.id === 'k2_prision' ? target?.pos : undefined);
  if (d.id === 'k2_liberacion') {
    const effect = (t: Unit, scale: number): void => {
      const n = Math.round((SOUL_EFFECTS[picked] + (d.tacticMod ?? 0)) * scale);
      if (picked === 'vital') ctx.heal(t,relicSpellHealing(t,n),ev);
      else if (picked === 'protectora') shield(t,relicSpellShield(u,t,n),ev,u);
      else ctx.hit(s,u,t,heroDmg(n),d.id,ev,{direct:scale===1});
    };
    effect(target!,1);
    if (d.tacticLegend && !s.over) {
      const compatible = (v: Unit): boolean => alive(v) && v !== target && dist(v.pos,u.pos) <= d.range[1]
        && (picked === 'atormentada' ? v.team !== u.team : v.team === u.team);
      const selected = opts.twin && unitAt(s,opts.twin);
      const other = selected && compatible(selected) ? selected : s.units.find(compatible);
      if (other) {
        const start = ev.length, recipient = { ...other.pos };
        effect(other,.5);
        if (ev.slice(start).some((e) => 'unit' in e && e.unit === other.id && (e.t === 'heal' ||
          e.t === 'shield' || (e.t === 'damage' && e.amount + e.absorbed > 0)))) {
          show(ev, u, recipient, { kind: 'echo', soul: picked }, at);
        }
      }
    }
  } else if (d.id === 'k2_pacto') target!.soulGuard = { owner:u.id,until:s.round+1 };
  else if (d.id === 'k2_prision') {
    target!.soulSnare = { until:s.round+1 };
    show(ev, u, target!.pos, { kind: 'chain' }, u.pos);
    show(ev, u, target!.pos, { kind: 'condemn' });
  }
  else {
    const cells = prisonCells(s,u,d,at);
    const targets = s.units.filter((t) => alive(t) && cells.some((cell)=>same(t.pos,cell)));
    for (const t of targets) {
      if (s.over) break;
      if (d.id === 'k2_redencion' && t.team === u.team) {
        ctx.heal(t,relicSpellHealing(t,d.heal ?? 8),ev);
        const status = cleansable.find((k) => t.statuses[k]);
        if (status) {
          delete t.statuses[status];
          show(ev, u, t.pos, { kind: 'cleanse' });
        }
      }
      if (d.id === 'k2_guadana' && t.team !== u.team) ctx.hit(s,u,t,d.dmg?.[0] ?? 0,d.id,ev,{direct:true});
      if (d.id === 'k2_juicio') {
        const amount = (kind: SoulKind) => spent.filter((s) => s === kind).length;
        if (t.team === u.team) { ctx.heal(t,relicSpellHealing(t,JUDGMENT.vital*amount('vital')),ev); shield(t,relicSpellShield(u,t,JUDGMENT.protectora*amount('protectora')),ev,u); }
        else if (amount('atormentada')) ctx.hit(s,u,t,heroDmg(JUDGMENT.atormentada)*amount('atormentada'),d.id,ev,{direct:true});
      }
    }
  }
  registerConsumption(s,u,spent.length,ctx,ev);
}

export function soulMercy(s: CombatState, u: Unit, damage: number, ctx: TacticalContext, ev: GameEvent[]): number {
  if (damage < u.hp) return damage;
  // en solitario, el pacto se vuelve hacia el propio Carcelero
  const self = isJailer(u) && isAlone(s,u);
  if (!self && (!u.soulGuard || s.round > u.soulGuard.until)) return damage;
  const owner = self ? u : s.units.find((t) => t.id === u.soulGuard!.owner && alive(t));
  const p = owner?.prison2;
  if (!owner?.evolutions?.includes('k2_segunda') || !p || p.mercyDisabled || p.mercyUsed || !p.souls.includes('vital')) return damage;
  p.mercyUsed = true;
  p.souls.splice(p.souls.indexOf('vital'),1);
  show(ev, owner, owner.pos, { kind: 'release', souls: ['vital'] }, u.pos);
  registerConsumption(s,owner,1,ctx,ev);
  if (u.hp < 10) ctx.heal(u,10-u.hp,ev);
  ev.push({t:'resist',unit:u.id,what:'Pacto de segunda vida'});
  return Math.max(0,u.hp-10);
}

export function soulShieldBreak(s: CombatState, u: Unit, ev: GameEvent[]): void {
  const owner = s.units.find((t) => t.id === u.soulShield && alive(t));
  delete u.soulShield;
  if (!owner?.evolutions?.includes('k2_puertas')) return;
  const p = prisonOf(owner);
  if (p.doorRound !== s.round) { p.doorRound=s.round; p.doorCount=0; }
  if ((p.doorCount ?? 0) >= 2) return;
  const ally = isAlone(s,u) ? u : s.units.find((t) => alive(t) && t.team === u.team && t !== u && dist(u.pos,t.pos) <= 2);
  if (ally) { p.doorCount=(p.doorCount ?? 0)+1; shield(ally,4,ev); }
}

/** Los números, estados y efectos de una acción comparten su instante de confirmación. */
export function capturePrisonVisual(s: CombatState, cast: Extract<GameEvent, { t: 'cast' }>, events: GameEvent[]): void {
  const visual = cast.runeVisual!;
  captureRuneResults(visual, events, 1, cast.at, s);
  for (let i = 1; i < events.length; i++) {
    const event = events[i]!;
    if (event.t !== 'prisonFx') continue;
    const kind = event.effect.kind;
    const delay = kind === 'procession' || (kind === 'release' && event.from) ? -100
      : kind === 'chain' || kind === 'echo' ? -90 : 0;
    visual.results.push({ index: i, at: event.at, from: event.from, delay });
  }
  visual.results.sort((a, b) => a.index - b.index);
}
