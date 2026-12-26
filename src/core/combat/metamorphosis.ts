import type { SpellDef } from '../classes/spells';
import { key, type CombatState, type GameEvent, type MetamorphosisState, type MutationRegion, type Pos, type Unit } from '../state';
import { captureRuneResults, heroDmg } from './circuits';
import { alive, dist, inBounds, isFree, same, unitAt } from './grid';
import { relicSpellShield,relicSpellHealing,relicWalk,relicThreshold } from './relicEffects';

/**
 * VS.HERO.01 · Sacrificios del Bárbaro Desatado. Cada parte del cuerpo se sacrifica una sola vez por combate (1 PA y
 * `cost` PV), sin límite por turno, y su fractura dura hasta el final del combate. `hint` es el beneficio exacto que
 * se obtiene (lo muestran el selector y los tooltips), `short` su resumen para la tarjeta del selector; `upgrade`, el del segundo nivel que permite la runa Evolución
 * aberrante (mecánica de la runa, sin cambios).
 */
export const MUTATIONS = {
  brazos: { name: 'Brazos', form: 'Garras abisales', cost: 6, short: '+4 de daño · golpes en cruz', hint: '+4 de daño en todos tus golpes. Desgarrar y Mandíbula también alcanzan los dos costados y la casilla detrás del objetivo.', upgrade: 'Alcance cuerpo a cuerpo de hasta 2 casillas.' },
  piernas: { name: 'Piernas', form: 'Tendones depredadores', cost: 6, short: '+2 PM máximos · atraviesa', hint: '+2 PM máximos, disponibles al instante. Embestida atraviesa enemigos.', upgrade: 'Mantienes +2 PM máximos y Embestida atraviesa enemigos.' },
  torso: { name: 'Torso', form: 'Coraza de espinas', cost: 6, short: 'Represalia cuerpo a cuerpo', hint: `El primer golpe cuerpo a cuerpo de cada ronda recibe ${heroDmg(5)} de daño de represalia.`, upgrade: 'Hasta dos represalias por ronda.' },
  corazon: { name: 'Corazón', form: 'Núcleo abisal', cost: 6, short: 'Cuatro partes: Avatar', hint: 'Requiere dos partes sacrificadas. Con las cuatro, despierta Avatar del Abismo.', upgrade: 'En forma Avatar, recupera 2 PA una vez por combate.' },
} as const;
export const REGIONS = Object.keys(MUTATIONS) as MutationRegion[];
export const isRegion = (region: unknown): region is MutationRegion => typeof region === 'string' && REGIONS.some((id) => id === region);
export interface MutationOpts { region?: MutationRegion }
export const isMetamorph = (u: Unit): boolean => !!u.traits?.includes('metamorfosis');
export const mutationLevel = (u: Unit, region: MutationRegion): number => u.metamorphosis?.levels[region] ?? 0;
export const mutationCount = (u: Unit): number => REGIONS.filter((region) => mutationLevel(u, region)).length;
export const isAvatar = (u: Unit): boolean => mutationCount(u) === REGIONS.length;
/** Partes sacrificadas durante el turno en curso del Bárbaro (para la devolución de PA del sacrificio total). */
export const sacrificedThisTurn = (s: CombatState, u: Unit): number => {
  const turn = u.metamorphosis?.turn;
  return turn?.stamp === s.round + ':' + s.turn ? turn.sacrificed?.length ?? 0 : 0;
};
const stateOf = (u: Unit): MetamorphosisState => u.metamorphosis ??= { levels: {} };
const nearby = (s: CombatState, u: Unit, at: Pos, radius: number): Unit[] =>
  s.units.filter((t) => alive(t) && t.team !== u.team && dist(at, t.pos) <= radius);

/**
 * Parámetros del Bárbaro. VS.HERO.01: `hitHeal` PV por golpe a un enemigo (pasiva), `armsDamage` daño plano de Brazos,
 * `legsMp` PM máximos de Piernas, `fullSacrificeAp` PA al sacrificar las cuatro partes en un mismo turno,
 * `avatarAp` PA máximos de Avatar y `avatarStep` % de daño de Avatar por cada 10 % de vida máxima que falta.
 */
export const META = { hitHeal: 4, killHeal: 2, retaliate: 5, leapDamage: 6, armsDamage: 4, legsMp: 2, fullSacrificeAp: 2,
  avatarAp: 2, avatarStep: 5, leapRadius: 1, roarRadius: 2, roarShield: 4, roarCap: 12, bloodCost: 5, bloodDamage: 6, catastropheBonus: 2 } as const;

/**
 * Avatar del Abismo: +5 % de daño por cada 10 % completo de vida máxima que falta (100 % → 0, 90 % → +5, 10 % → +45).
 * Se calcula con la vida del momento: sube al perder vida y baja al recuperarla. Fuera de Avatar, 0.
 */
export function avatarDamagePct(u: Unit): number {
  if (!isAvatar(u) || u.maxHp <= 0) return 0;
  const missingTenths = Math.floor((Math.max(0, u.maxHp - Math.max(0, u.hp)) * 10) / u.maxHp);
  return missingTenths * META.avatarStep;
}

/**
 * Daño de un golpe del Bárbaro a un enemigo con sus fracturas: primero el daño plano de Brazos y después el porcentaje
 * de Avatar. A aliados u otros objetivos, sin cambios. Lo usa el motor (MutationContext.hit) en todos sus golpes.
 */
export function mutationDamage(u: Unit, target: Unit, raw: number): number {
  if (!isMetamorph(u) || target.team === u.team || raw <= 0) return raw;
  const flat = mutationLevel(u, 'brazos') ? META.armsDamage : 0;
  return (raw + flat) * (1 + avatarDamagePct(u) / 100);
}

/** ¿Cuenta este objetivo para la curación por golpe? Solo enemigos reales: ni aliados, ni el propio Bárbaro, ni objetos. */
export const healsOnHit = (u: Unit, target: Unit): boolean =>
  isMetamorph(u) && target !== u && target.team !== u.team && target.ai !== 'pillar' && target.ai !== 'decoy';

export interface MutationContext {
  hit: (s: CombatState, u: Unit, target: Unit, source: string, raw: number, ev: GameEvent[], armor?: number, direct?: boolean) => boolean;
  heal: (u: Unit, amount: number, ev: GameEvent[], mutationRegen?: true) => void;
  bleed: (u: Unit, turns: number, ev: GameEvent[]) => void;
  walk: (s: CombatState, u: Unit, to: Pos, ev: GameEvent[]) => void;
  slide: (s: CombatState, u: Unit, dx: number, dy: number, ev: GameEvent[]) => void;
}

export function mutationOption(u: Unit, def: SpellDef, region: MutationRegion): { cost: number; level: number; reason: string | null } {
  const level = mutationLevel(u, region);
  const cost = Math.max(1, (level ? 8 : MUTATIONS[region].cost) - (def.mutationDiscount ?? 0));
  let reason = null;
  if (level >= 2 || (level && !def.mutationUpgrade)) reason = level >= 2 ? 'Ya alcanzó su nivel máximo' : 'Ya sacrificada en este combate';
  else if (region === 'corazon' && !level && mutationCount(u) < 2) reason = 'Requiere dos partes sacrificadas';
  else if (u.hp <= cost) reason = 'Vida insuficiente';
  return { cost, level, reason };
}

function turnOf(s: CombatState, u: Unit): NonNullable<MetamorphosisState['turn']> {
  const meta = stateOf(u), stamp = s.round + ':' + s.turn;
  if (meta.turn?.stamp !== stamp) meta.turn = { stamp };
  return meta.turn;
}

function shield(u: Unit, amount: number, ev: GameEvent[]): void {
  if (!amount || !alive(u)) return;
  u.shield += amount;
  ev.push({ t: 'shield', unit: u.id, amount });
}

function payLife(u: Unit, amount: number, ev: GameEvent[]): void {
  const before=u.hp;
  u.hp -= amount;
  ev.push({ t: 'damage', unit: u.id, amount, absorbed: 0, crit: false, source: 'sacrificio voluntario' });
  relicThreshold(u,before,ev);
}

/**
 * Sacrificio de una parte del cuerpo: paga la vida, fija la fractura para el resto del combate y aplica sus beneficios
 * al instante. No acaba el turno. Sacrificar las cuatro partes en un mismo turno devuelve 2 PA (una vez); tener las
 * cuatro, en uno o varios turnos, despierta Avatar del Abismo una sola vez (+2 PA máximos).
 */
function mutate(s: CombatState, u: Unit, def: SpellDef, region: MutationRegion, ev: GameEvent[]): void {
  const { cost, level } = mutationOption(u, def, region);
  const meta = stateOf(u);
  const turn = turnOf(s, u);
  payLife(u, cost, ev);
  meta.levels[region] = level ? 2 : 1;
  if (def.mutationRegen) meta.regen = 2;
  ev.push({ t: 'note', text: level ? `${MUTATIONS[region].form} (nivel II): ${MUTATIONS[region].upgrade}` : `Sacrificio de ${MUTATIONS[region].name} (${cost} PV): ${MUTATIONS[region].hint}` });
  if (!level) {
    (turn.sacrificed ??= []).push(region);
    if (region === 'piernas') {
      u.maxMp += META.legsMp; u.mp += META.legsMp;
      ev.push({ t: 'drain', unit: u.id, ap: 0, mp: META.legsMp });
    }
    if (REGIONS.every((r) => turn.sacrificed!.includes(r)) && !meta.fullSacrifice) {
      meta.fullSacrifice = true;
      u.ap += META.fullSacrificeAp;
      ev.push({ t: 'drain', unit: u.id, ap: META.fullSacrificeAp, mp: 0 });
      ev.push({ t: 'note', text: `¡Sacrificio total! Recuperas ${META.fullSacrificeAp} PA.` });
    }
  }
  if (isAvatar(u) && !meta.avatar) {
    meta.avatar = true;
    u.maxAp += META.avatarAp;
    ev.push({ t: 'note', text: `¡Avatar del Abismo! +${META.avatarAp} PA máximos y +${META.avatarStep}% de daño por cada 10% de vida que te falta, hasta el final del combate.` });
    ev.push({ t: 'markAdd', kind: 'mutation-avatar', at: { ...u.pos } });
  } else ev.push({ t: 'markAdd', kind: 'mutation', at: { ...u.pos } });
  if (region === 'corazon' && level === 1 && meta.avatar && !meta.heartAp) {
    meta.heartAp = true;
    u.ap += 2;
    ev.push({ t: 'drain', unit: u.id, ap: 2, mp: 0 });
  }
}

export function mutationSpell(u: Unit, def: SpellDef): SpellDef {
  if (!isMetamorph(u) || !def.special?.startsWith('b2')) return def;
  const arm = mutationLevel(u, 'brazos');
  const buffs: string[] = [];
  if (arm && (def.special === 'b2rend' || def.special === 'b2bite')) {
    buffs.push('Garras: también alcanza los dos costados y la casilla detrás del objetivo.');
    if (def.special === 'b2bite') buffs.push('Mandíbula mutada: cura 8 PV al impactar.');
  }
  if (arm && (def.dmg || def.special === 'b2leap' || def.special === 'b2charge')) buffs.push(`Brazos: +${META.armsDamage} de daño por golpe.`);
  if (def.special === 'b2charge' && mutationLevel(u, 'piernas')) buffs.push('Piernas: puede atravesar enemigos.');
  if (def.special === 'b2leap' && mutationLevel(u, 'piernas')) buffs.push('Piernas: aterrizaje con ' + heroDmg(META.leapDamage) + ' de daño en radio ' + META.leapRadius + '.');
  if (mutationLevel(u, 'torso')) {
    if (def.special === 'b2thorns') buffs.push('Torso: el siguiente atacante sufre Sangrado durante dos turnos.');
    if (def.special === 'b2roar') buffs.push('Torso: ' + META.roarShield + ' de escudo por enemigo provocado, hasta ' + META.roarCap + '.');
  }
  if (def.special === 'b2catastrophe' && mutationCount(u) >= 2) buffs.push('Daño actual: ' + ((def.dmg?.[0] ?? 0) + heroDmg(META.catastropheBonus * mutationCount(u))) + '.');
  if (isAvatar(u) && (def.dmg || def.special === 'b2leap' || def.special === 'b2charge')) buffs.push(`Avatar: +${avatarDamagePct(u)}% de daño con tu vida actual.`);
  return { ...def, ...(arm === 2 && (def.special === 'b2rend' || def.special === 'b2bite') ? { range: [1, 2] } : {}), text: [def.text, ...buffs].join(' ') };
}

function walkable(s: CombatState, at: Pos): boolean {
  return inBounds(s, at) && !s.obstacles.includes(key(at)) && !(s.braziers ?? []).includes(key(at)) && !(s.abyss ?? []).includes(key(at));
}

export function chargePlan(s: CombatState, u: Unit, at: Pos): { path: Pos[]; to: Pos; through: Unit[]; target?: Unit } | null {
  if (!walkable(s, at) || same(u.pos, at) || (u.pos.x !== at.x && u.pos.y !== at.y)) return null;
  const dx = Math.sign(at.x - u.pos.x), dy = Math.sign(at.y - u.pos.y);
  const path: Pos[] = [], through: Unit[] = [];
  let to = u.pos;
  for (let i = 1; i <= dist(u.pos, at); i++) {
    const p = { x: u.pos.x + i * dx, y: u.pos.y + i * dy };
    if (!walkable(s, p)) return null;
    path.push(p);
    const unit = unitAt(s, p);
    if (!unit) { to = p; continue; }
    if (unit.team === u.team) return null;
    if (same(p, at)) return through.some((t) => dist(u.pos, t.pos) > dist(u.pos, to)) ? null : { path, to, through, target: unit };
    if (!mutationLevel(u, 'piernas')) return null;
    through.push(unit);
  }
  return { path, to, through };
}

export function mutationCells(s: CombatState, u: Unit, def: SpellDef, at: Pos): Pos[] {
  if (def.special === 'b2leap' && !mutationLevel(u, 'piernas')) return [at];
  if (def.special === 'b2leap' || def.special === 'b2catastrophe' || def.special === 'b2roar') {
    const center = def.special === 'b2leap' ? at : u.pos;
    const radius = def.special === 'b2leap' ? META.leapRadius : def.special === 'b2roar' ? META.roarRadius : (def.area ?? 2);
    const cells: Pos[] = [];
    for (let x = center.x - radius; x <= center.x + radius; x++) for (let y = center.y - radius; y <= center.y + radius; y++) {
      const p = { x, y };
      if (walkable(s, p) && dist(center, p) <= radius) cells.push(p);
    }
    return cells;
  }
  if (def.special === 'b2rend' || def.special === 'b2bite') {
    const cells = [at];
    if (mutationLevel(u, 'brazos')) {
      const dx = Math.sign(at.x - u.pos.x), dy = Math.sign(at.y - u.pos.y);
      // Garras: detrás del objetivo y sus dos costados, según la dirección del ataque (perpendicular a ella)
      cells.push({ x: at.x + dx, y: at.y + dy }, { x: at.x - dy, y: at.y + dx }, { x: at.x + dy, y: at.y - dx });
    }
    return cells.filter((p) => walkable(s, p));
  }
  return [];
}

export function mutationProblem(s: CombatState, u: Unit, def: SpellDef, at: Pos, opts: MutationOpts): string | null | undefined {
  const sp = def.special;
  if (!sp?.startsWith('b2')) return undefined;
  if (!isMetamorph(u)) return 'Esta habilidad requiere Metamorfosis abisal';
  if (dist(u.pos, at) < def.range[0] || dist(u.pos, at) > def.range[1]) return 'Fuera de alcance';
  if (sp === 'b2sacrifice') return isRegion(opts.region) ? mutationOption(u, def, opts.region).reason : 'Selecciona una región corporal';
  if (sp === 'b2blood') return u.hp > META.bloodCost ? null : 'Vida insuficiente';
  if (sp === 'b2catastrophe') return mutationCount(u) >= 2 ? null : 'Requiere dos regiones mutadas';
  if (sp === 'b2charge') {
    if (u.statuses.rooted) return 'Estás inmovilizado';
    return chargePlan(s, u, at) ? null : 'Embestida necesita una trayectoria válida en línea recta';
  }
  if (sp === 'b2leap') return !u.statuses.rooted && isFree(s, at) ? null : 'Destino inválido o inmovilizado';
  if (sp === 'b2rend' || sp === 'b2bite') {
    const target = unitAt(s, at);
    return target && target.team !== u.team && (at.x === u.pos.x || at.y === u.pos.y)
      && (dist(u.pos, at) === 1 || isFree(s, { x: (u.pos.x + at.x) / 2, y: (u.pos.y + at.y) / 2 })) ? null : 'Elige un enemigo alineado y a alcance';
  }
  return null;
}

export function provoke(s: CombatState, u: Unit, ev: GameEvent[]): number {
  const targets = nearby(s, u, u.pos, META.roarRadius).filter((t) => t.ai !== 'boss' && t.ai !== 'pillar' && t.rank !== 'elite' && !t.statuses.immune);
  for (const t of targets) t.provokedBy = u.id;
  if (targets.length) ev.push({ t: 'note', text: 'Enemigos provocados: ' + targets.length });
  return targets.length;
}

export function mutationTurnStart(u: Unit, ctx: MutationContext, ev: GameEvent[]): void {
  // Piernas ya suma sus PM a los máximos (se recargan cada turno con el resto): aquí solo queda la regeneración de runa
  const meta = u.metamorphosis;
  if (meta?.regen) { meta.regen--; ctx.heal(u, 2, ev, true); }
}

export function mutationSurvive(s: CombatState, u: Unit, incoming: number, ev: GameEvent[]): number {
  if (!u.evolutions?.includes('b2_titan') || incoming < u.hp || u.metamorphosis?.titan) return incoming;
  stateOf(u).titan = true;
  shield(u, 15, ev);
  if (mutationLevel(u, 'torso')) provoke(s, u, ev);
  ev.push({ t: 'resist', unit: u.id, what: '¡El último titán!' });
  return u.hp - 1;
}

export function mutationRetaliate(s: CombatState, u: Unit, attacker: Unit, origin: Pos, ctx: MutationContext, ev: GameEvent[]): void {
  const level = mutationLevel(u, 'torso');
  if (!level || !alive(attacker) || s.over) return;
  const meta = stateOf(u);
  if (meta.thorns) { delete meta.thorns; ctx.bleed(attacker, 2, ev); }
  if (dist(origin, u.pos) > 1 || !alive(u)) return;
  if (meta.retaliation?.round !== s.round) meta.retaliation = { round: s.round, count: 0 };
  if (meta.retaliation.count >= level) return;
  meta.retaliation.count++;
  ctx.hit(s, u, attacker, 'represalia abisal', heroDmg(META.retaliate), ev);
}

export function mutationKill(s: CombatState, u: Unit, target: Unit, ctx: MutationContext, ev: GameEvent[]): void {
  const count = mutationCount(u);
  if (!alive(u)) return;
  if (count) ctx.heal(u, META.killHeal * count, ev);
  const turn = turnOf(s, u);
  if (s.order[s.turn] !== u.id || turn.hunger || !u.evolutions?.includes('b2_hambre')) return;
  turn.hunger = true;
  ctx.heal(u, 8, ev);
  if (mutationLevel(u,'brazos')) for (const t of nearby(s, u, target.pos, 1)) {
    if (!s.over) ctx.hit(s, u, t, 'hambre insaciable', heroDmg(4), ev);
  }
}

export function castMutation(s: CombatState, u: Unit, def: SpellDef, at: Pos, opts: MutationOpts, cost: number, ctx: MutationContext, ev: GameEvent[]): void {
  const sp = def.special;
  if (sp === 'b2sacrifice') { mutate(s, u, def, opts.region!, ev); return; }
  if (sp === 'b2blood') { payLife(u, META.bloodCost, ev); stateOf(u).blood = true; return; }
  if (sp === 'b2thorns') { shield(u,relicSpellShield(u,u,8), ev); if (mutationLevel(u, 'torso')) stateOf(u).thorns = true; return; }
  if (sp === 'b2roar') {
    const n = provoke(s, u, ev);
    if (n) ev.push({ t: 'markAdd', kind: 'mutation-wave', at: { ...u.pos } });
    if (mutationLevel(u, 'torso')) shield(u,relicSpellShield(u,u,Math.min(n * META.roarShield, META.roarCap)), ev);
    return;
  }

  const turn = turnOf(s, u);
  const raw = def.dmg?.[0] ?? 0;
  const charge = sp === 'b2charge' ? chargePlan(s, u, at) : null;
  const horizontal = u.pos.y === at.y;
  if (charge && !same(u.pos, charge.to)) {relicWalk(u,dist(u.pos,charge.to));ctx.walk(s, u, charge.to, ev);}
  if (sp === 'b2leap') ctx.walk(s, u, at, ev);
  if (!alive(u) || s.over) return;
  if (charge?.through.length && u.evolutions?.includes('b2_cazador')) {
    const gain = Math.min(2 - (turn.hunter ?? 0), charge.through.length);
    if (gain > 0) { turn.hunter = (turn.hunter ?? 0) + gain; u.mp += gain; ev.push({ t: 'drain', unit: u.id, ap: 0, mp: gain }); }
  }
  const cells = mutationCells(s, u, def, at);
  const targets = charge ? (charge.target ? [charge.target] : [])
    : s.units.filter((t) => t.team !== u.team && alive(t) && cells.some((p) => same(t.pos, p)));
  targets.sort((a, b) => Number(same(b.pos, at)) - Number(same(a.pos, at)));
  const melee = sp === 'b2rend' || sp === 'b2bite' || sp === 'b2charge';
  const direct = melee || sp === 'b2catastrophe';
  const amount = sp === 'b2leap' ? (mutationLevel(u, 'piernas') ? heroDmg(META.leapDamage) : 0)
    : sp === 'b2catastrophe' ? raw + heroDmg(META.catastropheBonus * mutationCount(u)) : raw;
  if (sp === 'b2catastrophe' || (sp === 'b2leap' && amount > 0)) {
    ev.push({ t: 'markAdd', kind: 'mutation-wave', at: { ...u.pos } });
  }
  let success = false, killed = false;
  for (const t of targets) {
    if (s.over || !alive(u)) break;
    if (!amount || !alive(t)) continue;
    const through = !!charge && t !== charge.target;
    const blood = !!u.metamorphosis?.blood && direct && !through && !success;
    if (!ctx.hit(s, u, t, def.id, (through ? heroDmg(4) : amount) + (blood ? heroDmg(META.bloodDamage) : 0), ev, def.armorIgnore, !through)) continue;
    if (blood) delete stateOf(u).blood;
    success = true;
    killed ||= !alive(t);
    if (def.mutationBleed && mutationLevel(u, 'brazos') && alive(t)) ctx.bleed(t, def.mutationBleed, ev);
    if (def.mutationPush && alive(t)) {
      const [dx, dy] = horizontal ? [0, 1] : [1, 0];
      if (isFree(s, { x: t.pos.x + dx, y: t.pos.y + dy })) ctx.slide(s, t, dx, dy, ev);
      else if (isFree(s, { x: t.pos.x - dx, y: t.pos.y - dy })) ctx.slide(s, t, -dx, -dy, ev);
    }
  }
  if (success && sp === 'b2bite' && alive(u)) ctx.heal(u,relicSpellHealing(u,mutationLevel(u, 'brazos') ? 8 : 5), ev);
  if (killed && def.mutationRefund && mutationLevel(u, 'piernas') && alive(u)) {
    u.ap += cost;
    ev.push({ t: 'drain', unit: u.id, ap: cost, mp: 0 });
  }
  if (killed && def.mutationDevour && !turn.devour && !s.over && alive(u)) {
    const foe = nearby(s, u, u.pos, def.range[1]).filter((t) => t.pos.x === u.pos.x || t.pos.y === u.pos.y)
      .sort((a, b) => dist(u.pos, a.pos) - dist(u.pos, b.pos) || a.id - b.id)[0];
    if (foe) { turn.devour = true; ctx.hit(s, u, foe, 'devoradora', amount / 2, ev, def.armorIgnore); }
  }
}

/** Anclajes de presentación tomados de la resolución host, incluidos aterrizajes y empujes. */
export function captureMutationVisual(s: CombatState, cast: Extract<GameEvent, { t: 'cast' }>,
  events: GameEvent[], region?: MutationRegion): void {
  const visual = cast.runeVisual!, mutation = visual.mutation!;
  captureRuneResults(visual, events, 1, cast.at, s);
  const hits = new Map<number, Pos>();
  for (let i = 1; i < events.length; i++) {
    const event = events[i]!;
    if (event.t === 'damage' && event.at) hits.set(event.unit, event.at);
    if (event.t === 'markAdd' && (event.kind === 'mutation' || event.kind === 'mutation-avatar')) {
      mutation.region = region;
      visual.results.push({ index: i, at: event.at, delay: event.kind === 'mutation-avatar' ? 100 : 0 });
    }
    if (event.t === 'markAdd' && event.kind === 'mutation-wave') visual.results.push({ index: i, at: event.at });
    if (event.t === 'blink' && event.unit === cast.unit) visual.results.push({ index: i, at: event.to, from: cast.from });
    if (event.t === 'push' && hits.has(event.unit)) visual.results.push({ index: i, at: event.to, from: hits.get(event.unit) });
  }
  visual.results.sort((a, b) => a.index - b.index);
}
