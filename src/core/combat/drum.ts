/**
 * Pistolero Arcano 2.0: tambor alquímico (munición elemental, orden FIFO y reacciones por fusión).
 *
 * Modelo (determinista):
 * - Cada Pistolero lleva su tambor en su unidad (`Unit.drum`: lista de balas, la primera es la que se dispara). Vive solo
 *   durante el combate (la unidad se crea de nuevo en cada uno), así que la munición se reinicia entre combates.
 * - Capacidad 4 (+1 con la runa Reserva). Nunca se supera: lo que no cabe no se carga.
 * - Las balas son ids estables: 'fire' (Ígnea), 'ice' (Glacial), 'volt' (Voltaica). El jugador las elige al cargar
 *   (`CastOpts.ammo`, validadas por el anfitrión); sin elección, se usa una por defecto (IA, pruebas).
 * - Una FUSIÓN consume las dos primeras balas; la reacción depende del par sin orden (REACTIONS con clave ordenada).
 * - Límites por turno propio en `Unit.drumTurn` (sello `ronda:turno`): Improvisación, Reacción residual, Réplica,
 *   Fantasma del gatillo, Tambor imposible. Una fusión devuelve como mucho UNA bala (Tambor imposible o Reacción
 *   residual, por ese orden), así que no hay bucles: Fusión balística es una vez por turno y nada la vuelve a lanzar.
 * - Los efectos secundarios (propagación voltaica, explosiones de Corazón de pólvora, segundo impacto de Réplica) nunca
 *   provocan otros efectos secundarios.
 *
 * La previsualización (drumPlan) ejecuta este mismo código sobre una copia del combate con daño estimado (armadura
 * restada, sin críticos ni azar).
 */
import { heroText, type SpellDef } from '../classes/spells';
import { heroDmg } from './circuits';
import type { CombatState, GameEvent, Pos, StatusKind, Unit } from '../state';
import { key } from '../state';
import { alive, isFree, reachable, same } from './grid';

/** El kit clásico comparte los efectos de disparo sin adquirir un tambor elemental. */
export const CLASSIC_GUN_SHOTS = ['g_disparo', 'g_rebote', 'g_rodilla', 'g_trazadora', 'g_certero', 'g_tambor', 'g_bengala', 'g_abanico'] as const;
export type Bullet = 'fire' | 'ice' | 'volt';
export const BULLETS: readonly Bullet[] = ['fire', 'ice', 'volt'];
export const isBullet = (x: unknown): x is Bullet => x === 'fire' || x === 'ice' || x === 'volt';
/** Nombre, símbolo y color de cada bala (la interfaz no depende solo del color). */
export const BULLET_INFO: Record<Bullet, { name: string; icon: string; color: string; text: string }> = {
  fire: { name: 'Ígnea', icon: '🔥', color: '#ff6a3a', text: 'aplica Quemadura' },
  ice: { name: 'Glacial', icon: '❄', color: '#8fd8ff', text: 'aplica Ralentizado' },
  volt: { name: 'Voltaica', icon: '⚡', color: '#ffe03a', text: 'propaga daño a enemigos cercanos' },
};

/**
 * Parámetros del Pistolero 2.0 (provisionales: aquí se equilibra todo). Los daños son los de la especificación y se
 * aplican en la escala de los hechizos de héroe (heroDmg: ×HERO_DMG_MULT), igual que Disparo arcano (8-10 → fijo 18).
 */
export const DRUM = {
  capacity: 4,
  /** bala Ígnea: Quemadura */
  burnTurns: 2,
  /** bala Glacial: Ralentizado (-1 PM por carga) */
  slowTurns: 1,
  /** bala Voltaica: daño propagado a los enemigos más cercanos al objetivo */
  voltDmg: 4,
  voltJumps: 2,
  voltRange: 2,
  /** Disparo arcano con el tambor vacío */
  emptyDmg: [6, 8] as [number, number],
  /** Réplica: segundo impacto */
  replica: 0.5,
  /** Última palabra: daño por bala */
  lastWord: 5,
  /** Paso de pólvora */
  stepRange: 3,
  /** Fantasma del gatillo */
  ghostSteps: 2,
  /** Corazón de pólvora */
  powderBlast: 6,
  /** Trifusión: Cataclismo elemental */
  cataclysm: 22,
  cataclysmRadius: 1,
  cataclysmJump: 8,
  /** Catalizador (runa): armadura ignorada por las fusiones */
  catalyst: 2,
} as const;

/** Las seis reacciones (clave: par ordenado alfabéticamente, así el orden de las balas no cambia el resultado). */
export interface Reaction {
  id: string;
  name: string;
  text: string;
  dmg: number;
  /** forma del golpe principal */
  shape: 'single' | 'cross';
  status?: { kind: StatusKind; turns: number; stacks: number };
  /** saltos a enemigos cercanos (con el mismo daño y estado) */
  jumps?: number;
  /** Ralentizado también a los enemigos pegados al objetivo */
  slowAround?: number;
  armorIgnore?: number;
}
export const REACTIONS: Record<string, Reaction> = {
  'fire+fire': { id: 'incineracion', name: 'Incineración', text: '{14} de daño y Quemadura 2 turnos', dmg: 14, shape: 'single', status: { kind: 'burn', turns: 2, stacks: 1 } },
  'fire+ice': { id: 'choque', name: 'Choque térmico', text: '{12} de daño en cruz', dmg: 12, shape: 'cross' },
  'fire+volt': { id: 'tormenta', name: 'Tormenta incendiaria', text: '{10} de daño, salta a dos enemigos cercanos y quema', dmg: 10, shape: 'single', jumps: 2, status: { kind: 'burn', turns: 2, stacks: 1 } },
  'ice+ice': { id: 'cero', name: 'Cero absoluto', text: '{10} de daño y -2 PM 1 turno', dmg: 10, shape: 'single', status: { kind: 'slow', turns: 1, stacks: 2 } },
  'ice+volt': { id: 'paralisis', name: 'Parálisis conductora', text: '{10} de daño y -1 PM al objetivo y a los enemigos pegados', dmg: 10, shape: 'single', status: { kind: 'slow', turns: 1, stacks: 1 }, slowAround: 1 },
  'volt+volt': { id: 'sobretension', name: 'Sobretensión', text: '{16} de daño, ignora 3 de armadura', dmg: 16, shape: 'single', armorIgnore: 3 },
};
export const reactionOf = (a: Bullet, b: Bullet): Reaction => REACTIONS[[a, b].sort().join('+')]!;
export const CATACLYSM = { id: 'cataclismo', name: 'Cataclismo elemental', text: '{22} de daño en área, quema, -1 PM y propaga daño' } as const;

export const DRUM_TRAIT = 'tambor';
export const isDrumUnit = (u: Pick<Unit, 'traits'>): boolean => !!u.traits?.includes(DRUM_TRAIT);
const hasEvo = (u: Pick<Unit, 'evolutions'>, id: string): boolean => !!u.evolutions?.includes(id);
export const EVO_POLVORA = 'p2_polvora', EVO_FANTASMA = 'p2_fantasma', EVO_IMPOSIBLE = 'p2_imposible';

/** Elección del jugador que acompaña al lanzamiento (validada por el motor). */
export interface CastOpts { ammo?: Bullet[]; slot?: number }
/** Limpia lo que llega de un cliente: como mucho 3 balas válidas y una ranura entera. */
export function cleanCastOpts(x: { ammo?: unknown; slot?: unknown }): CastOpts {
  const out: CastOpts = {};
  if (Array.isArray(x.ammo)) { const a = x.ammo.filter(isBullet).slice(0, 3); if (a.length) out.ammo = a; }
  if (typeof x.slot === 'number' && Number.isInteger(x.slot) && x.slot >= 0 && x.slot < 8) out.slot = x.slot;
  return out;
}

/** Primitivas del motor (la previsualización pasa una versión sin azar). */
export interface DrumCtx {
  hurt: (s: CombatState, u: Unit, raw: number, ev: GameEvent[], source: string, opts?: { armorFlat?: number }) => number;
  addStatus: (u: Unit, kind: StatusKind, turns: number, stacks: number, ev: GameEvent[]) => void;
  /** pisa una casilla (trampas, cepos…); true si el movimiento debe detenerse */
  walk: (s: CombatState, u: Unit, p: Pos, ev: GameEvent[]) => boolean;
  defOf: (u: Unit, id: string) => SpellDef | undefined;
}

// ---------------------------------------------------------------------------------------------------------
// Tambor
// ---------------------------------------------------------------------------------------------------------

/** Capacidad del tambor (Reserva en Recarga alquímica: +1). */
export function drumCap(u: Unit, ctx?: Pick<DrumCtx, 'defOf'>): number {
  return DRUM.capacity + (ctx?.defOf(u, 'p2_recarga')?.drumBonus ?? 0);
}
export const drumOf = (u: Pick<Unit, 'drum'>): Bullet[] => (u.drum ?? []).filter(isBullet);
/** Carga balas al final del tambor, sin pasar de la capacidad. Devuelve las que entraron. */
function load(u: Unit, ammo: readonly Bullet[], cap: number, ev: GameEvent[]): Bullet[] {
  const d = (u.drum ??= []), put: Bullet[] = [];
  for (const b of ammo) { if (d.length >= cap) break; d.push(b); put.push(b); }
  if (put.length) ev.push({ t: 'note', text: `Carga ${put.map((b) => BULLET_INFO[b].icon).join('')}` });
  return put;
}

/** Sello del turno propio actual y banderas de «una vez por turno». */
const stamp = (s: CombatState): string => `${s.round}:${s.turn}`;
function flags(s: CombatState, u: Unit): string[] {
  if (u.drumTurn?.at !== stamp(s)) u.drumTurn = { at: stamp(s), used: [] };
  return u.drumTurn.used;
}
/** ¿Está libre este efecto de una vez por turno? (sin gastarlo) */
export const turnFree = (s: CombatState, u: Unit, id: string): boolean => u.drumTurn?.at !== stamp(s) || !u.drumTurn.used.includes(id);
function takeTurn(s: CombatState, u: Unit, id: string): boolean { const f = flags(s, u); if (f.includes(id)) return false; f.push(id); return true; }

const cheb = (a: Pos, b: Pos): number => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const foesOf = (u: Unit) => (x: Unit): boolean => alive(x) && x.team !== u.team && x.ai !== 'decoy';
/** Enemigos más cercanos a `t` (sin `t`), a `range` o menos, en orden estable. */
const nearest = (s: CombatState, u: Unit, t: Unit, range: number, n: number, skip: readonly Unit[] = []): Unit[] =>
  s.units.filter((x) => foesOf(u)(x) && x !== t && !skip.includes(x) && cheb(x.pos, t.pos) <= range).sort((a, b) => cheb(a.pos, t.pos) - cheb(b.pos, t.pos) || a.id - b.id).slice(0, n);

/** Efecto de una bala sobre un objetivo (los saltos voltaicos no tienen efectos secundarios). */
export function applyBullet(s: CombatState, u: Unit, t: Unit, b: Bullet, ctx: DrumCtx, ev: GameEvent[]): Unit[] {
  if (!alive(t) || s.over) return [];
  if (b === 'fire') ctx.addStatus(t, 'burn', DRUM.burnTurns, 1, ev);
  else if (b === 'ice') ctx.addStatus(t, 'slow', DRUM.slowTurns, 1, ev);
  else { const near = nearest(s, u, t, DRUM.voltRange, DRUM.voltJumps); for (const x of near) ctx.hurt(s, x, heroDmg(DRUM.voltDmg), ev, 'voltaica'); return near; }
  return [];
}

// ---------------------------------------------------------------------------------------------------------
// Fusión
// ---------------------------------------------------------------------------------------------------------

/** Lo que hará la siguiente fusión (sin cambiar nada): balas que consume y reacción. */
export function nextFusion(u: Unit, def: SpellDef | undefined): { bullets: Bullet[]; name: string; text: string; cataclysm: boolean } | null {
  const d = drumOf(u);
  if (def?.trifusion && d.length >= 3 && new Set(d.slice(0, 3)).size === 3) return { bullets: d.slice(0, 3), name: CATACLYSM.name, text: heroText(CATACLYSM.text), cataclysm: true };
  if (d.length < 2) return null;
  const r = reactionOf(d[0]!, d[1]!);
  return { bullets: d.slice(0, 2), name: r.name, text: heroText(r.text), cataclysm: false };
}

const drumVisual = (ev: GameEvent[]) => {
  const launch = ev[0];
  return launch?.t === 'cast' ? launch.runeVisual?.drum : undefined;
};

/** Ejecuta la fusión sobre el objetivo `t`. Devuelve los enemigos alcanzados. */
function fuse(s: CombatState, u: Unit, def: SpellDef, t: Unit, opts: CastOpts, ctx: DrumCtx, ev: GameEvent[]): Unit[] {
  const nf = nextFusion(u, def)!;
  const used = nf.bullets;
  const visual = drumVisual(ev);
  if (visual) {
    visual.bullet = used[0];
    visual.reaction = nf.cataclysm ? CATACLYSM.id : reactionOf(used[0]!, used[1]!).id;
  }
  u.drum = drumOf(u).slice(used.length);
  const wide = !!u.drumWide; u.drumWide = false;
  const armorFlat = def.catalyst ?? 0;
  const before = s.units.filter(foesOf(u));
  const hit: Unit[] = [];
  const strike = (x: Unit, dmg: number, armor = armorFlat): void => { if (!alive(x) || s.over) return; ctx.hurt(s, x, heroDmg(dmg), ev, 'fusion', { armorFlat: armor }); if (!hit.includes(x)) hit.push(x); };
  // Cámara ardiente: el golpe principal alcanza también a los enemigos pegados al objetivo
  const around = (center: Unit): Unit[] => (wide ? s.units.filter((x) => foesOf(u)(x) && x !== center && cheb(x.pos, center.pos) <= 1).sort((a, b) => a.id - b.id) : []);
  ev.push({ t: 'note', text: `${nf.name}${wide ? ' (ampliada)' : ''}` });
  if (nf.cataclysm) {
    const area = s.units.filter((x) => foesOf(u)(x) && cheb(x.pos, t.pos) <= DRUM.cataclysmRadius + (wide ? 1 : 0)).sort((a, b) => a.id - b.id);
    for (const x of area) { strike(x, DRUM.cataclysm); ctx.addStatus(x, 'burn', DRUM.burnTurns, 1, ev); ctx.addStatus(x, 'slow', 1, 1, ev); }
    for (const x of nearest(s, u, t, 3, 2, area)) strike(x, DRUM.cataclysmJump);
  } else {
    const r = reactionOf(used[0]!, used[1]!);
    const main = r.shape === 'cross'
      ? s.units.filter((x) => foesOf(u)(x) && (same(x.pos, t.pos) || (Math.abs(x.pos.x - t.pos.x) + Math.abs(x.pos.y - t.pos.y) <= (wide ? 2 : 1) && (x.pos.x === t.pos.x || x.pos.y === t.pos.y)))).sort((a, b) => a.id - b.id)
      : [t, ...around(t)];
    for (const x of main) { strike(x, r.dmg, armorFlat + (r.armorIgnore ?? 0)); if (r.status && alive(x)) ctx.addStatus(x, r.status.kind, r.status.turns, r.status.stacks, ev); }
    if (r.jumps) for (const x of nearest(s, u, t, 3, r.jumps, main)) { strike(x, r.dmg); if (r.status && alive(x)) ctx.addStatus(x, r.status.kind, r.status.turns, r.status.stacks, ev); }
    if (r.slowAround) for (const x of s.units.filter((y) => foesOf(u)(y) && y !== t && cheb(y.pos, t.pos) <= 1)) ctx.addStatus(x, 'slow', 1, r.slowAround, ev);
  }
  // Improvisación arcana: la primera fusión de elementos distintos del turno da 1 PM
  if (new Set(used).size > 1 && takeTurn(s, u, 'improv')) { u.mp += 1; ev.push({ t: 'drain', unit: u.id, ap: 0, mp: 1 }); ev.push({ t: 'resist', unit: u.id, what: 'Improvisación arcana' }); }
  // Una bala de vuelta como mucho: Tambor imposible (la elegida) o Reacción residual (la primera consumida)
  const pick = opts.ammo?.find((b) => used.includes(b)) ?? used[0]!;
  let returned: Bullet[] | undefined;
  if (hasEvo(u, EVO_IMPOSIBLE) && takeTurn(s, u, 'imposible')) returned = load(u, [pick], drumCap(u, ctx), ev);
  else if (def.residual && takeTurn(s, u, 'residual')) returned = load(u, [used[0]!], drumCap(u, ctx), ev);
  if (visual && returned?.length) visual.returned = true;
  // Corazón de pólvora: cada enemigo que la fusión remata estalla (las explosiones no encadenan)
  if (hasEvo(u, EVO_POLVORA)) {
    const dead = before.filter((x) => !alive(x));
    const blasted = new Set<number>();
    for (const d of dead) for (const x of s.units.filter((y) => foesOf(u)(y) && cheb(y.pos, d.pos) <= 1).sort((a, b) => a.id - b.id)) {
      if (blasted.has(x.id) || s.over) continue;
      blasted.add(x.id);
      ctx.hurt(s, x, heroDmg(DRUM.powderBlast), ev, 'polvora');
      if (visual && !visual.powder?.some((p) => same(p, d.pos))) (visual.powder ??= []).push({ ...d.pos });
      if (!hit.includes(x)) hit.push(x);
    }
  }
  // Fantasma del gatillo: un desplazamiento gratuito (lo elige el jugador: acción temporal)
  if (hasEvo(u, EVO_FANTASMA) && alive(u) && takeTurn(s, u, 'fantasma') && !u.spells.some((x) => x.id === 'p2_fantasma')) u.spells.push({ id: 'p2_fantasma', cd: 0, temp: true });
  return hit;
}

// ---------------------------------------------------------------------------------------------------------
// Habilidades
// ---------------------------------------------------------------------------------------------------------

export interface DrumResult { handled: boolean; targets: Unit[]; killed: Unit[] }
const defaultAmmo = (n: number): Bullet[] => (['fire', 'volt', 'ice'] as Bullet[]).slice(0, n);

/**
 * Ejecuta una habilidad del Pistolero 2.0. `handled = false` deja seguir al motor (Disparo arcano y Disparo de ruptura:
 * daño normal; después, drumAfterHit consume la bala y aplica su efecto).
 */
export function castDrum(s: CombatState, u: Unit, def: SpellDef, at: Pos, opts: CastOpts, ctx: DrumCtx, ev: GameEvent[]): DrumResult {
  const res: DrumResult = { handled: true, targets: [], killed: [] };
  const before = s.units.filter(foesOf(u));
  const sp = def.special;
  const t = s.units.find((x) => foesOf(u)(x) && same(x.pos, at));
  const cap = drumCap(u, ctx);
  if (sp === 'p2shot') { res.handled = false; return res; }
  if (sp === 'p2break') {
    // Ruptura: rompe el escudo del objetivo antes del impacto
    if (t && t.shield > 0) { ev.push({ t: 'resist', unit: t.id, what: `Escudo roto (${t.shield})`, shieldLost: t.shield }); t.shield = 0; }
    res.handled = false;
    return res;
  }
  if (sp === 'p2init') {
    u.drum = [];
    load(u, opts.ammo?.slice(0, 2) ?? defaultAmmo(2), cap, ev);
    u.drumInit = true;
    u.spells = u.spells.filter((x) => x.id !== def.id);
  } else if (sp === 'p2reload') {
    const ammo = opts.ammo?.length ? opts.ammo : defaultAmmo(2);
    // Recarga táctica: la primera bala elegida sustituye a la de la ranura indicada
    let rest = ammo.slice(0, 2);
    if (def.tactical && opts.slot !== undefined && opts.slot < drumOf(u).length) { u.drum![opts.slot] = rest[0]!; ev.push({ t: 'note', text: `Sustituye la bala ${opts.slot + 1} por ${BULLET_INFO[rest[0]!].icon}` }); rest = rest.slice(1); }
    // Alquimia pura: la primera recarga del combate genera una bala más (la tercera elegida o, si no, la primera)
    if (def.pureAlchemy && !u.drumPure) { u.drumPure = true; rest = [...rest, ammo[2] ?? ammo[0]!]; }
    load(u, rest, cap, ev);
    u.mp += 1; ev.push({ t: 'drain', unit: u.id, ap: 0, mp: 1 });
  } else if (sp === 'p2fusion' && t && nextFusion(u, def)) {
    res.targets = fuse(s, u, def, t, opts, ctx, ev);
  } else if (sp === 'p2chamber') {
    u.drum = drumOf(u).map(() => 'fire' as Bullet);
    u.drumWide = true;
    ev.push({ t: 'note', text: 'Cámara ardiente: toda la munición es ígnea y la siguiente fusión se amplía.' });
  } else if (sp === 'p2spin') {
    const d = drumOf(u);
    u.drum = [...d.slice(1), d[0]!];
  } else if (sp === 'p2step') {
    const from = { ...u.pos };
    const dir = { x: Math.sign(at.x - u.pos.x), y: Math.sign(at.y - u.pos.y) }, n = cheb(u.pos, at), path: Pos[] = [];
    for (let i = 0; i < n; i++) {
      const p = { x: u.pos.x + dir.x, y: u.pos.y + dir.y };
      if (!isFree(s, p)) break;
      path.push(p);
      if (ctx.walk(s, u, p, ev)) break;
    }
    if (path.length) ev.push({ t: 'move', unit: u.id, path, walk: true, from });
    if (alive(u)) load(u, opts.ammo?.slice(0, 1) ?? defaultAmmo(1), cap, ev);
  } else if (sp === 'p2react' && t) {
    const b = drumOf(u)[0]!;
    const visual = drumVisual(ev);
    if (visual) visual.bullet = b;
    res.targets = [t, ...applyBullet(s, u, t, b, ctx, ev)];
  } else if (sp === 'p2last' && t) {
    const d = drumOf(u);
    u.drum = [];
    const visual = drumVisual(ev);
    for (const b of d) {
      if (!alive(t) || s.over) break;
      if (visual) (visual.volley ??= []).push({ index: ev.length, bullet: b });
      ctx.hurt(s, t, heroDmg(DRUM.lastWord), ev, 'ultima');
      res.targets.push(t, ...applyBullet(s, u, t, b, ctx, ev));
    }
  } else if (sp === 'p2ghost') {
    const from = { ...u.pos };
    u.pos = { ...at };
    ev.push({ t: 'move', unit: u.id, path: [{ ...at }], walk: true, from });
    ctx.walk(s, u, at, ev);
    u.spells = u.spells.filter((x) => x.id !== def.id);
  }
  res.targets = [...new Set(res.targets)].sort((a, b) => a.id - b.id);
  res.killed = before.filter((x) => !alive(x));
  return res;
}

/**
 * Después del daño normal del motor (Disparo arcano, Disparo de ruptura): consume la primera bala y aplica su efecto.
 * Réplica: el primer disparo elemental de cada turno da un segundo impacto (50%), sin otra bala ni otra Réplica.
 */
export function drumAfterHit(s: CombatState, u: Unit, def: SpellDef, main: Unit | undefined, dealt: number, ctx: DrumCtx, ev: GameEvent[]): void {
  const b = drumOf(u)[0];
  if (!b) return;
  u.drum = drumOf(u).slice(1);
  const visual = drumVisual(ev);
  if (visual) visual.bullet = b;
  if (!main) return;
  applyBullet(s, u, main, b, ctx, ev);
  if (def.replica && def.special === 'p2shot' && dealt > 0 && alive(main) && takeTurn(s, u, 'replica')) {
    ev.push({ t: 'note', text: 'Réplica' });
    ctx.hurt(s, main, Math.max(1, Math.round(dealt * DRUM.replica)), ev, 'replica', { armorFlat: 99 });
  }
}

/** Disparo arcano con el tambor vacío: disparo básico (6-8) sin efecto. La usa el motor al resolver la habilidad. */
export function drumDef(u: Unit, def: SpellDef): SpellDef {
  // en la escala v12 de los hechizos de héroe: daño fijo, la media del rango por HERO_DMG_MULT
  const v = heroDmg((DRUM.emptyDmg[0] + DRUM.emptyDmg[1]) / 2);
  return def.special === 'p2shot' && !drumOf(u).length ? { ...def, dmg: [v, v] } : def;
}

/** Comprobaciones del Pistolero 2.0. undefined = no es asunto suyo; null = se puede; texto = el motivo. */
export function drumProblem(s: CombatState, u: Unit, def: SpellDef, at: Pos, ctx: Pick<DrumCtx, 'defOf'>): string | null | undefined {
  const sp = def.special;
  if (!sp?.startsWith('p2')) return undefined;
  const n = drumOf(u).length;
  if (sp === 'p2init') return u.drumInit ? 'Ya elegiste tus balas iniciales' : undefined;
  if (sp === 'p2reload') return n >= drumCap(u, ctx) && !ctx.defOf(u, 'p2_recarga')?.tactical ? 'El tambor está lleno' : undefined;
  if (sp === 'p2fusion') return nextFusion(u, ctx.defOf(u, 'p2_fusion') ?? def) ? undefined : 'Necesitas dos balas en el tambor';
  if (sp === 'p2spin') return n >= 2 ? undefined : 'Necesitas dos balas para girar el tambor';
  if (sp === 'p2chamber' || sp === 'p2break' || sp === 'p2react' || sp === 'p2last') return n >= 1 ? undefined : 'El tambor está vacío';
  if (sp === 'p2step') {
    if (at.x !== u.pos.x && at.y !== u.pos.y) return 'Solo en línea recta';
    const dir = { x: Math.sign(at.x - u.pos.x), y: Math.sign(at.y - u.pos.y) };
    for (let i = 1; i <= cheb(u.pos, at); i++) if (!isFree(s, { x: u.pos.x + dir.x * i, y: u.pos.y + dir.y * i })) return 'El camino está bloqueado';
    return null;
  }
  if (sp === 'p2ghost') return reachable(s, u.pos, DRUM.ghostSteps).cost.has(key(at)) && isFree(s, at) ? null : 'Fuera del alcance del desplazamiento';
  return undefined;
}

// ---------------------------------------------------------------------------------------------------------
// Previsualización
// ---------------------------------------------------------------------------------------------------------

export interface DrumPlan {
  /** balas que se consumen (en orden) */
  spend: Bullet[];
  /** nombre de la reacción (fusiones) */
  reaction?: string;
  targets: Array<{ unit: number; amount: number }>;
  /** tambor resultante */
  drum: Bullet[];
}

/**
 * Lo que hará la habilidad (fusiones, Reacción alquímica, Última palabra): el mismo código sobre una copia, con daño
 * estimado sin azar. Pura. null si no es una de esas habilidades o no se puede.
 */
export function drumPlan(s: CombatState, u: Unit, def: SpellDef, at: Pos, opts: CastOpts = {}): DrumPlan | null {
  if (!def.special || !['p2fusion', 'p2react', 'p2last', 'p2shot', 'p2break'].includes(def.special)) return null;
  const c: CombatState = structuredClone(s), me = c.units.find((x) => x.id === u.id)!;
  const t = c.units.find((x) => foesOf(me)(x) && same(x.pos, at));
  if (!t) return null;
  const dealt = new Map<number, number>();
  const ctx: DrumCtx = {
    hurt: (_s, x, raw, _e, _src, o) => { const n = Math.max(1, Math.round(raw) - Math.max(0, x.armor - (o?.armorFlat ?? 0))); x.hp -= n; dealt.set(x.id, (dealt.get(x.id) ?? 0) + n); return n; },
    addStatus: () => undefined, walk: () => false, defOf: () => undefined,
  };
  const before = drumOf(me), ev: GameEvent[] = [];
  const nf = def.special === 'p2fusion' ? nextFusion(me, def) : null;
  if ((def.special === 'p2fusion' && !nf) || ((def.special === 'p2react' || def.special === 'p2last') && !before.length)) return null;
  if (def.special === 'p2shot' || def.special === 'p2break') {
    const d = drumDef(me, def);
    ctx.hurt(c, t, d.dmg?.[0] ?? 0, ev, def.id, { armorFlat: def.armorIgnore });
    drumAfterHit(c, me, def, t, dealt.get(t.id) ?? 0, ctx, ev);
  } else castDrum(c, me, def, at, opts, ctx, ev);
  const after = drumOf(me);
  return { spend: def.special === 'p2last' ? before : nf ? nf.bullets : def.special === 'p2react' ? [] : before.slice(0, before.length - after.length), ...(nf ? { reaction: nf.name } : {}), targets: [...dealt].map(([unit, amount]) => ({ unit, amount })), drum: after };
}
