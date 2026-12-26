/**
 * Tejedora de Esferas 2.0: billar táctico (esferas astrales, trayectorias, colisiones y gravedad).
 *
 * Modelo (determinista, sin azar propio):
 * - Una ESFERA es una marca del tablero (kind 'orb') de una Tejedora: dura `turns` turnos propios, no bloquea el paso y
 *   no comparte casilla con otra esfera suya. Como mucho 3 (4 con la evolución Orbital): la nueva sustituye a la más antigua.
 *   Cada Tejedora controla solo sus esferas (son marcas con `owner`) y solo las suyas chocan entre sí.
 * - Una esfera que se DESPLAZA avanza casilla a casilla: los obstáculos sólidos y los bordes la detienen (o la hacen
 *   rebotar, con Rebote), atraviesa a las unidades y daña una vez a cada enemigo que cruza.
 * - COLISIÓN (pasiva Resonancia cinética): si entra en la casilla de otra esfera suya, las dos se consumen y estallan:
 *   12 de daño a los enemigos de esa casilla y de las adyacentes. Una colisión nunca provoca otra (las esferas ya no están).
 * - Esfera en órbita (Órbita letal): va sobre la Tejedora y la sigue al moverse; al empezar su turno daña a los enemigos
 *   pegados. Una esfera lanzada contra ella también choca.
 *
 * Orden al empezar el turno de la Tejedora: 1) caducan sus esferas (de la más antigua a la más nueva, sin efecto);
 * 2) la órbita se recoloca sobre ella y golpea; 3) evolución Orbital: cada esfera pegada a un enemigo le hace daño.
 * Cada efecto daña a cada enemigo como mucho una vez (salvo las explosiones: como mucho dos por lanzamiento).
 *
 * La previsualización (astralPlan) ejecuta exactamente este código sobre una copia del combate, con un daño estimado
 * sin azar: la interfaz y la IA ven lo mismo que hará el motor.
 */
import type { SpellDef } from '../classes/spells';
import { captureRuneResults, heroDmg } from './circuits';
import type { BoardMark, CombatState, GameEvent, Pos, Unit } from '../state';
import { key } from '../state';
import { alive, isFree, same, unitAt } from './grid';
import { marksOf, removeMark } from './marks';
import { relicSpellShield } from './relicEffects';

/**
 * Parámetros de la Tejedora 2.0 (provisionales: aquí se equilibra todo). Los daños son los del diseño y se aplican en la
 * escala de los hechizos de héroe (heroDmg: ×HERO_DMG_MULT, como el resto de hechizos de los héroes).
 */
export const ASTRAL = {
  maxOrbs: 3,
  /** con la evolución Orbital */
  maxOrbsEvo: 4,
  orbTurns: 3,
  /** Resonancia cinética: explosión de colisión (casilla de impacto y adyacentes) */
  collision: 12,
  collisionRadius: 1,
  /** explosiones que puede recibir un enemigo en un mismo lanzamiento */
  maxBlasts: 2,
  /** Impulso cinético */
  pushTravel: 4,
  passDmg: 6,
  /** Colapso gravitatorio */
  collapseDmg: 8,
  collapseRadius: 1,
  pullRadius: 2,
  /** Rebote astral */
  bounceTravel: 6,
  maxBounces: 2,
  /** Singularidad (habilidad) */
  wellRadius: 3,
  wellDmg: 5,
  /** Fragmentación */
  shardDmg: 7,
  shardRange: 4,
  /** Órbita letal */
  orbitDmg: 6,
  /** runas */
  orbitShield: 4,
  refractDmg: 6,
  refractRange: 3,
  /** evoluciones */
  colliderBonus: 4,
  orbitalTouch: 4,
} as const;

export const ORB = 'orb';
/** Rasgo de la mecánica (lo pone heroSpec a la Tejedora 2.0). */
export const ASTRAL_TRAIT = 'astral';
export const isAstralUnit = (u: Pick<Unit, 'traits'>): boolean => !!u.traits?.includes(ASTRAL_TRAIT);
const hasEvo = (u: Pick<Unit, 'evolutions'>, id: string): boolean => !!u.evolutions?.includes(id);
export const EVO_COLISION = 't2_colisionadora', EVO_GRAVEDAD = 't2_gravitacional', EVO_ORBITAL = 't2_orbital';
export const maxOrbs = (u: Pick<Unit, 'evolutions'>): number => (hasEvo(u, EVO_ORBITAL) ? ASTRAL.maxOrbsEvo : ASTRAL.maxOrbs);
const pullSteps = (u: Unit): number => (hasEvo(u, EVO_GRAVEDAD) ? 2 : 1);

/** Primitivas del motor (las pasa engine.ts; la previsualización pasa una versión sin azar). */
export interface AstralCtx {
  hurt: (s: CombatState, u: Unit, raw: number, ev: GameEvent[], source: string) => number;
  stepToward: (s: CombatState, t: Unit, to: Pos, ev: GameEvent[]) => void;
  defOf: (u: Unit, id: string) => SpellDef | undefined;
}

export const orbsOfOwner = (s: CombatState, owner: number): BoardMark[] => marksOf(s, ORB, owner);
export const ownOrbAt = (s: CombatState, u: Pick<Unit, 'id'>, at: Pos): BoardMark | undefined => (s.marks ?? []).find((m) => m.kind === ORB && m.owner === u.id && same(m.pos, at));
const cheb = (a: Pos, b: Pos): number => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const inside = (s: CombatState, p: Pos): boolean => p.x >= 0 && p.y >= 0 && p.x < s.w && p.y < s.h;
/** Las esferas flotan: solo las paran los bordes y los obstáculos sólidos. */
const solid = (s: CombatState, p: Pos): boolean => !inside(s, p) || s.obstacles.includes(key(p));
const foesOf = (u: Unit) => (x: Unit): boolean => alive(x) && x.team !== u.team && x.ai !== 'decoy';
const foesNear = (s: CombatState, u: Unit, at: Pos, r: number): Unit[] => s.units.filter((x) => foesOf(u)(x) && cheb(x.pos, at) <= r).sort((a, b) => a.id - b.id);

// ---------------------------------------------------------------------------------------------------------
// Esferas: crear, quitar, explotar
// ---------------------------------------------------------------------------------------------------------

/** Crea una esfera (con el máximo alcanzado, primero desaparece la más antigua). */
export function spawnOrb(s: CombatState, u: Unit, at: Pos, turns: number, ev: GameEvent[], sub?: string): BoardMark {
  const mine = orbsOfOwner(s, u.id);
  for (let i = 0; i <= mine.length - maxOrbs(u); i++) removeMark(s, mine[i]!, ev);
  const m: BoardMark = { id: s.nextId++, kind: ORB, pos: { ...at }, team: u.team, turns, owner: u.id, ...(sub ? { sub } : {}) };
  (s.marks ??= []).push(m);
  ev.push({ t: 'markAdd', kind: ORB, at: { ...at }, node: m.id });
  return m;
}

/** Contador de explosiones por enemigo de un mismo lanzamiento. */
type Blasts = Map<number, number>;

/** Explosión de esfera (colisión, Supernova…): enemigos de la casilla y de las adyacentes. */
function blast(s: CombatState, u: Unit, at: Pos, dmg: number, ctx: AstralCtx, ev: GameEvent[], hits: Blasts, kind: 'collision' | 'nova', delay = 0): void {
  const collider = hasEvo(u, EVO_COLISION);
  const visual = { at: { ...at }, kind, delay, end: 0 };
  ev.push({ t: 'explode', unit: u.id, astral: visual });
  ev.push({ t: 'markAdd', kind: 'pulse', at: { ...at } });
  for (const t of foesNear(s, u, at, ASTRAL.collisionRadius)) {
    const n = hits.get(t.id) ?? 0;
    if (n >= ASTRAL.maxBlasts || s.over) continue;
    hits.set(t.id, n + 1);
    ctx.hurt(s, t, heroDmg(dmg + (collider ? ASTRAL.colliderBonus : 0)), ev, 'resonancia');
    // Colisionadora: la onda aparta una casilla (los élites y jefes no se mueven)
    if (collider && alive(t) && !t.rank && !same(t.pos, at)) {
      const p = { x: t.pos.x + Math.sign(t.pos.x - at.x), y: t.pos.y + Math.sign(t.pos.y - at.y) };
      if (isFree(s, p)) { const astralFrom = { ...t.pos }; t.pos = p; ev.push({ t: 'push', unit: t.id, to: { ...p }, astralFrom }); }
    }
  }
  visual.end = ev.length;
}

/** Dos esferas chocan en `at`: se consumen las dos y estalla la Resonancia cinética. */
function collide(s: CombatState, u: Unit, a: BoardMark, b: BoardMark, at: Pos, ctx: AstralCtx, ev: GameEvent[], hits: Blasts, delay = 0): void {
  removeMark(s, a, ev);
  removeMark(s, b, ev);
  ev.push({ t: 'note', text: 'Resonancia cinética: dos esferas chocan.' });
  blast(s, u, at, ASTRAL.collision, ctx, ev, hits, 'collision', delay);
}

// ---------------------------------------------------------------------------------------------------------
// Trayectorias
// ---------------------------------------------------------------------------------------------------------

export interface Travel { path: Pos[]; hit: Unit[]; collided: boolean; end: Pos }

/**
 * Mueve una esfera `steps` casillas en la dirección (dx, dy). Rebota contra bordes y obstáculos `bounces` veces (si no,
 * se detiene). Daña `pass` a cada enemigo que atraviesa (una vez). Si entra en otra esfera suya, chocan.
 */
function travel(s: CombatState, u: Unit, m: BoardMark, dir: Pos, steps: number, bounces: number, pass: number, ctx: AstralCtx, ev: GameEvent[], hits: Blasts): Travel {
  const out: Travel = { path: [], hit: [], collided: false, end: { ...m.pos } };
  let dx = dir.x, dy = dir.y, left = bounces;
  const from = { ...m.pos };
  if (m.sub === 'orbit') delete m.sub; // al lanzarla deja de orbitar
  for (let i = 0; i < steps && !s.over; i++) {
    let n = { x: m.pos.x + dx, y: m.pos.y + dy };
    if (solid(s, n)) {
      if (left <= 0) break;
      left--;
      // rebote: se invierte la componente que choca (las dos en una esquina)
      const bx = solid(s, { x: m.pos.x + dx, y: m.pos.y }), by = solid(s, { x: m.pos.x, y: m.pos.y + dy });
      if (dx && dy) { if (bx || !by) dx = -dx; if (by || !bx) dy = -dy; } else { dx = -dx; dy = -dy; }
      n = { x: m.pos.x + dx, y: m.pos.y + dy };
      if (solid(s, n)) break;
    }
    const other = ownOrbAt(s, u, n);
    if (other && other !== m) {
      out.path.push(n); out.end = n; out.collided = true;
      ev.push({ t: 'markMove', kind: ORB, from, to: { ...n }, node: m.id, path: out.path });
      collide(s, u, m, other, n, ctx, ev, hits, out.path.length * 52);
      return out;
    }
    m.pos = n;
    out.path.push(n); out.end = n;
    for (const t of s.units.filter((x) => foesOf(u)(x) && same(x.pos, n) && !out.hit.includes(x))) { out.hit.push(t); if (pass > 0) ctx.hurt(s, t, heroDmg(pass), ev, 'impulso'); }
  }
  if (out.path.length) ev.push({ t: 'markMove', kind: ORB, from, to: { ...m.pos }, node: m.id, path: out.path });
  return out;
}

/**
 * Esfera que se lanza hacia `at`: la propia más cercana alineada con la casilla (en ortogonal o, en `diag`, en diagonal
 * exacta), a `reach` casillas o menos (sin límite si rebota). Empates: la más antigua.
 */
export function orbToward(s: CombatState, u: Unit, at: Pos, reach: number, diag: boolean): BoardMark | undefined {
  return orbsOfOwner(s, u.id).filter((m) => {
    const ax = Math.abs(at.x - m.pos.x), ay = Math.abs(at.y - m.pos.y), d = Math.max(ax, ay);
    const aligned = diag ? ax === ay && ax > 0 : (ax === 0) !== (ay === 0);
    return aligned && d >= 1 && d <= reach;
  }).sort((a, b) => cheb(a.pos, at) - cheb(b.pos, at) || a.id - b.id)[0];
}
const dirTo = (a: Pos, b: Pos): Pos => ({ x: Math.sign(b.x - a.x), y: Math.sign(b.y - a.y) });

/**
 * Atrae hacia `at` a los enemigos (élites y jefes resisten; del más cercano al más lejano) y/o a las esferas propias (de la
 * más lejana a la más cercana: así las de fuera chocan con las de dentro). En orden estable.
 */
function pull(s: CombatState, u: Unit, at: Pos, radius: number, steps: number, what: { foes: boolean; orbs: boolean }, ctx: AstralCtx, ev: GameEvent[], hits: Blasts): Unit[] {
  const moved: Unit[] = [];
  const foes = !what.foes ? [] : s.units.filter((x) => foesOf(u)(x) && !same(x.pos, at) && cheb(x.pos, at) <= radius).sort((a, b) => cheb(a.pos, at) - cheb(b.pos, at) || a.id - b.id);
  for (const t of foes) {
    if (t.rank) { ev.push({ t: 'resist', unit: t.id, what: 'Resiste la atracción' }); continue; }
    const p0 = { ...t.pos };
    for (let i = 0; i < steps; i++) {
      const from = { ...t.pos }, start = ev.length;
      ctx.stepToward(s, t, at, ev);
      for (let j = start; j < ev.length; j++) {
        const step = ev[j];
        if (step?.t === 'push' && step.unit === t.id) { step.astralFrom = from; break; }
      }
    }
    if (!same(p0, t.pos)) moved.push(t);
  }
  if (what.orbs) for (const m of orbsOfOwner(s, u.id).filter((o) => !same(o.pos, at) && cheb(o.pos, at) <= radius).sort((a, b) => cheb(b.pos, at) - cheb(a.pos, at) || a.id - b.id)) {
    if ((s.marks ?? []).includes(m)) travel(s, u, m, dirTo(m.pos, at), Math.min(steps, cheb(m.pos, at)), 0, 0, ctx, ev, hits);
  }
  return moved;
}

// ---------------------------------------------------------------------------------------------------------
// Habilidades
// ---------------------------------------------------------------------------------------------------------

/** Casillas donde Pulso astral puede generar esferas: la objetivo si está vacía; si no, las adyacentes libres (la más cercana a la Tejedora primero). */
export function pulseCells(s: CombatState, u: Unit, at: Pos): Pos[] {
  const free = (p: Pos): boolean => !solid(s, p) && !(s.marks ?? []).some((m) => m.kind === ORB && same(m.pos, p)) && !s.units.some((x) => alive(x) && same(x.pos, p));
  if (free(at)) return [{ ...at }];
  return [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }].map((d) => ({ x: at.x + d.x, y: at.y + d.y })).filter(free)
    .sort((a, b) => cheb(a, u.pos) - cheb(b, u.pos));
}

/** Pulso astral, después del daño normal del motor: genera la esfera (o dos, con Gemela). */
export function pulseSpawn(s: CombatState, u: Unit, def: SpellDef, at: Pos, ev: GameEvent[]): void {
  const turns = def.orbTurns ?? ASTRAL.orbTurns;
  // Órbita (runa): la esfera aparece junto a la Tejedora, del lado del objetivo, y le da escudo
  const cells = def.orbNear ? pulseCells(s, u, { x: u.pos.x + Math.sign(at.x - u.pos.x), y: u.pos.y + Math.sign(at.y - u.pos.y) }) : pulseCells(s, u, at);
  for (const p of cells.slice(0, def.orbTwin ? 2 : 1)) spawnOrb(s, u, p, turns, ev);
  if (def.orbNear && cells.length) { const amount=relicSpellShield(u,u,ASTRAL.orbitShield);u.shield += amount; ev.push({ t: 'shield', unit: u.id, amount }); }
}

export interface AstralResult { handled: boolean; targets: Unit[]; killed: Unit[] }

/**
 * Ejecuta una habilidad de la Tejedora 2.0. `handled = false` deja seguir al motor (Pulso astral: daño normal y después
 * pulseSpawn). Ninguna habilidad se llama a sí misma; las colisiones no provocan otras colisiones.
 */
export function castAstral(s: CombatState, u: Unit, def: SpellDef, at: Pos, ctx: AstralCtx, ev: GameEvent[]): AstralResult {
  const res: AstralResult = { handled: true, targets: [], killed: [] };
  const before = s.units.filter((x) => foesOf(u)(x));
  const hits: Blasts = new Map();
  const sp = def.special;
  const orb = ownOrbAt(s, u, at);
  if (sp === 'o2pulse') { res.handled = false; return res; }
  if (sp === 'o2push' || sp === 'o2bounce') {
    const diag = sp === 'o2bounce', bounce = diag || !!def.orbBounce;
    const steps = (diag ? ASTRAL.bounceTravel : ASTRAL.pushTravel) + (def.orbTravel ?? 0);
    const m = orbToward(s, u, at, bounce ? 99 : steps, diag)!;
    const dir = dirTo(m.pos, at);
    const go = bounce ? steps : Math.min(steps, cheb(m.pos, at));
    const r = travel(s, u, m, dir, go, bounce ? ASTRAL.maxBounces : 0, ASTRAL.passDmg, ctx, ev, hits);
    res.targets.push(...r.hit);
    // Refracción (runa): al detenerse, dos rayos perpendiculares
    if (def.refract && !r.collided && (s.marks ?? []).includes(m)) for (const d of [{ x: dir.y, y: dir.x }, { x: -dir.y, y: -dir.x }]) {
      for (let k = 1; k <= ASTRAL.refractRange; k++) {
        const p = { x: m.pos.x + d.x * k, y: m.pos.y + d.y * k };
        if (solid(s, p)) break;
        const t = s.units.find((x) => foesOf(u)(x) && same(x.pos, p));
        if (t) { ctx.hurt(s, t, heroDmg(ASTRAL.refractDmg), ev, 'refraccion'); res.targets.push(t); break; }
      }
    }
  } else if (sp === 'o2collapse' && orb) {
    const radius = ASTRAL.pullRadius + (def.pullBonus ?? 0);
    pull(s, u, orb.pos, radius, pullSteps(u), { foes: true, orbs: false }, ctx, ev, hits);
    const area = ASTRAL.collapseRadius + (hasEvo(u, EVO_GRAVEDAD) ? 1 : 0);
    for (const t of foesNear(s, u, orb.pos, area)) { ctx.hurt(s, t, heroDmg(ASTRAL.collapseDmg), ev, 'colapso'); res.targets.push(t); }
    const center = { ...orb.pos };
    // Singularidad (runa): la esfera no se consume y atrae a las demás (pueden chocar con ella)
    if (def.keepOrb) pull(s, u, center, 3, 1, { foes: false, orbs: true }, ctx, ev, hits);
    else removeMark(s, orb, ev);
    // Supernova (runa): estallan también las esferas propias a 2 casillas
    if (def.chainBlast) for (const o of orbsOfOwner(s, u.id).filter((x) => cheb(x.pos, center) <= 2)) { const p = { ...o.pos }; removeMark(s, o, ev); blast(s, u, p, ASTRAL.collision, ctx, ev, hits, 'nova'); }
  } else if (sp === 'o2well') {
    pull(s, u, at, ASTRAL.wellRadius, pullSteps(u), { foes: true, orbs: true }, ctx, ev, hits);
    for (const t of foesNear(s, u, at, 1)) { ctx.hurt(s, t, heroDmg(ASTRAL.wellDmg), ev, 'singularidad'); res.targets.push(t); }
  } else if (sp === 'o2swap' && orb) {
    const from = { ...u.pos };
    u.pos = { ...orb.pos };
    ev.push({ t: 'blink', unit: u.id, to: { ...u.pos } });
    // la esfera ocupa el sitio de la Tejedora (si allí estaba su órbita, chocan)
    const there = (s.marks ?? []).find((m) => m.kind === ORB && m.owner === u.id && m !== orb && same(m.pos, from));
    ev.push({ t: 'markMove', kind: ORB, from: { ...orb.pos }, to: from, node: orb.id });
    orb.pos = from;
    if (there) collide(s, u, orb, there, from, ctx, ev, hits);
    // la órbita que llevaba encima sigue con ella
    else for (const o of orbsOfOwner(s, u.id)) if (o.sub === 'orbit') o.pos = { ...u.pos };
  } else if (sp === 'o2shards' && orb) {
    const c = { ...orb.pos };
    removeMark(s, orb, ev);
    for (const d of [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }]) {
      for (let k = 1; k <= ASTRAL.shardRange; k++) {
        const p = { x: c.x + d.x * k, y: c.y + d.y * k };
        if (solid(s, p)) break;
        const t = s.units.find((x) => foesOf(u)(x) && same(x.pos, p));
        if (t) { ctx.hurt(s, t, heroDmg(ASTRAL.shardDmg), ev, 'fragmentacion'); res.targets.push(t); break; }
      }
    }
  } else if (sp === 'o2orbit') {
    // la esfera más cercana pasa a orbitar (si no hay ninguna, se crea): va sobre la Tejedora y renueva su duración
    const m = [...orbsOfOwner(s, u.id)].sort((a, b) => cheb(a.pos, u.pos) - cheb(b.pos, u.pos) || a.id - b.id)[0] ?? spawnOrb(s, u, u.pos, ASTRAL.orbTurns, ev);
    for (const o of orbsOfOwner(s, u.id)) if (o !== m && o.sub === 'orbit') delete o.sub;
    if (!same(m.pos, u.pos)) ev.push({ t: 'markMove', kind: ORB, from: { ...m.pos }, to: { ...u.pos }, node: m.id });
    m.pos = { ...u.pos }; m.sub = 'orbit'; m.turns = Math.max(m.turns, ASTRAL.orbTurns);
  } else if (sp === 'o2nova') {
    for (const o of [...orbsOfOwner(s, u.id)]) { if (s.over) break; const p = { ...o.pos }; removeMark(s, o, ev); blast(s, u, p, ASTRAL.collision, ctx, ev, hits, 'nova'); }
  }
  res.targets = [...new Set([...res.targets, ...before.filter((x) => hits.has(x.id))])].sort((a, b) => a.id - b.id);
  res.killed = before.filter((x) => !alive(x));
  return res;
}

/** Comprobaciones de la Tejedora 2.0. undefined = no es asunto suyo; null = se puede; texto = el motivo. */
export function astralProblem(s: CombatState, u: Unit, def: SpellDef, at: Pos): string | null | undefined {
  const sp = def.special;
  if (!sp?.startsWith('o2')) return undefined;
  if (sp === 'o2pulse') return pulseCells(s, u, at).length ? undefined : 'No hay sitio para la esfera';
  if (sp === 'o2push' || sp === 'o2bounce') {
    const diag = sp === 'o2bounce', bounce = diag || !!def.orbBounce;
    const reach = bounce ? 99 : ASTRAL.pushTravel + (def.orbTravel ?? 0);
    return orbToward(s, u, at, reach, diag) ? null : diag ? 'Ninguna esfera tuya en diagonal con esa casilla' : 'Ninguna esfera tuya alineada con esa casilla';
  }
  // dos unidades nunca comparten casilla: si otra pisó la esfera, no hay sitio al que ir
  if (sp === 'o2swap' && ownOrbAt(s, u, at)) { const other = unitAt(s, at); if (other && other !== u) return 'Hay alguien en la casilla de esa esfera'; }
  if (sp === 'o2collapse' || sp === 'o2swap' || sp === 'o2shards') return ownOrbAt(s, u, at) ? null : 'Elige una de tus esferas';
  if (sp === 'o2nova') return orbsOfOwner(s, u.id).length ? undefined : 'No tienes esferas';
  return undefined;
}

// ---------------------------------------------------------------------------------------------------------
// Turno y movimiento
// ---------------------------------------------------------------------------------------------------------

/** Al empezar el turno de la Tejedora (orden en la cabecera). */
export function astralTurnStart(s: CombatState, u: Unit, ctx: AstralCtx, ev: GameEvent[]): void {
  for (const m of orbsOfOwner(s, u.id)) if (--m.turns <= 0) removeMark(s, m, ev);
  if (!alive(u) || !isAstralUnit(u)) return;
  const touch = (m: BoardMark, t: Unit, raw: number, source: string): void => {
    const index = ev.length;
    const visual: NonNullable<Extract<GameEvent, { t: 'cast' }>['runeVisual']> = { mode: 'direct', cells: [m.pos], links: [], results: [] };
    ev.push({ t: 'runeContact', kind: 'astralTouch', at: { ...m.pos }, results: visual.results });
    ctx.hurt(s, t, raw, ev, source);
    captureRuneResults(visual, ev, index + 1, m.pos, s);
    for (const result of visual.results) result.index -= index;
  };
  const orbit = orbsOfOwner(s, u.id).find((m) => m.sub === 'orbit');
  if (orbit) {
    orbit.pos = { ...u.pos };
    for (const t of foesNear(s, u, u.pos, 1)) if (!s.over) touch(orbit, t, heroDmg(ASTRAL.orbitDmg), 'orbita');
  }
  if (hasEvo(u, EVO_ORBITAL)) {
    const done = new Set<number>();
    for (const m of orbsOfOwner(s, u.id)) for (const t of foesNear(s, u, m.pos, 1)) if (!done.has(t.id) && !s.over) { done.add(t.id); touch(m, t, heroDmg(ASTRAL.orbitalTouch), 'orbital'); }
  }
}

/** Cada paso de la Tejedora: su esfera en órbita la acompaña. */
export function astralStep(s: CombatState, u: Unit, p: Pos): void {
  for (const m of s.marks ?? []) if (m.kind === ORB && m.owner === u.id && m.sub === 'orbit') m.pos = { ...p };
}

// ---------------------------------------------------------------------------------------------------------
// Previsualización
// ---------------------------------------------------------------------------------------------------------

export interface AstralPlan {
  /** recorrido de la esfera lanzada o casillas donde aparecerán */
  path: Pos[];
  /** casillas que estallan */
  blasts: Pos[];
  /** daño previsto a cada enemigo (sin azar ni críticos) */
  targets: Array<{ unit: number; amount: number; kind: 'dmg' | 'move' }>;
  /** esferas nuevas */
  spawns: Pos[];
}

/**
 * Lo que hará la habilidad sobre `at`: ejecuta castAstral sobre una copia del combate con un daño estimado (armadura
 * restada, sin críticos ni azar). Pura: no toca el estado ni el azar. null si no es una habilidad de la Tejedora o no se puede.
 */
export function astralPlan(s: CombatState, u: Unit, def: SpellDef, at: Pos): AstralPlan | null {
  if (!def.special?.startsWith('o2') || astralProblem(s, u, def, at)) return null;
  const c: CombatState = structuredClone(s), me = c.units.find((x) => x.id === u.id)!;
  const dealt = new Map<number, number>(), moved = new Set<number>();
  const ctx: AstralCtx = {
    hurt: (_s, t, raw) => { const n = Math.max(1, Math.round(raw) - Math.max(0, t.armor - (t.statuses.exposed?.stacks ?? 0))); t.hp -= n; dealt.set(t.id, (dealt.get(t.id) ?? 0) + n); return n; },
    stepToward: (cs, t, to) => { if (same(t.pos, to)) return; const d = dirTo(t.pos, to), p = { x: t.pos.x + d.x, y: t.pos.y + d.y }; if (isFree(cs, p)) { t.pos = p; moved.add(t.id); } },
    defOf: () => undefined,
  };
  const ev: GameEvent[] = [];
  const orbsBefore = new Set(orbsOfOwner(c, me.id).map((m) => m.id));
  const plan: AstralPlan = { path: [], blasts: [], targets: [], spawns: [] };
  if (def.special === 'o2pulse') {
    const t = c.units.find((x) => foesOf(me)(x) && same(x.pos, at));
    if (t) ctx.hurt(c, t, def.dmg?.[0] ?? 0, ev, def.id);
    pulseSpawn(c, me, def, at, ev);
  } else castAstral(c, me, def, at, ctx, ev);
  for (const e of ev) {
    if (e.t === 'markMove' && e.kind === ORB) plan.path.push(...(e.path ?? [e.to]));
    if (e.t === 'markAdd' && e.kind === 'pulse') plan.blasts.push(e.at);
  }
  plan.spawns = orbsOfOwner(c, me.id).filter((m) => !orbsBefore.has(m.id)).map((m) => m.pos);
  plan.targets = [...[...dealt].map(([unit, amount]) => ({ unit, amount, kind: 'dmg' as const })), ...[...moved].filter((id) => !dealt.has(id)).map((unit) => ({ unit, amount: 0, kind: 'move' as const }))];
  return plan;
}

/** Ancla el calendario visual a los desplazamientos y receptores que se resolvieron. */
export function captureAstralVisual(s: CombatState, launch: Extract<GameEvent, { t: 'cast' }>, ev: GameEvent[]): void {
  const visual = launch.runeVisual!;
  const spell = launch.spell;
  const pulse = spell === 'o2_pulso', shards = spell === 'o2_fragmentacion';
  const base = pulse || shards ? 170 : 0;
  captureRuneResults(visual, ev, 1, launch.at, s);
  const routes = ev.filter((e): e is Extract<GameEvent, { t: 'markMove' }> => e.t === 'markMove' && e.kind === ORB);
  const travel = Math.max(0, ...routes.map((e) => (e.path?.length ?? 0) * 52));
  for (const result of visual.results) {
    const event = ev[result.index];
    result.delay = base;
    if (event?.t === 'damage' && (event.source === 'refraccion' || event.source === 'fragmentacion')) {
      result.from = event.source === 'refraccion' ? routes.at(-1)?.to ?? launch.at : launch.at;
      result.delay = event.source === 'refraccion' ? travel + 170 : base;
    }
    const route = routes.find((r) => r.path?.some((p) => same(p, result.at)));
    if (event?.t === 'damage' && event.source === 'impulso' && route?.path) {
      result.delay = 52 * (route.path.findIndex((p) => same(p, result.at)) + 1);
    }
  }
  for (const [index, e] of ev.entries()) {
    if (e.t === 'markAdd' && (e.kind === ORB || e.kind === 'pulse')) visual.results.push({ index, at: e.at, node: e.node, delay: base });
    if (e.t === 'markMove' && e.kind === ORB) visual.results.push({ index, at: e.to, from: e.from, node: e.node });
    if (e.t === 'push' && e.astralFrom) visual.results.push({ index, at: e.to, from: e.astralFrom });
    if (e.t === 'blink' && e.unit === launch.unit) visual.results.push({ index, at: e.to, delay: 0 });
    if (e.t !== 'explode' || !e.astral) continue;
    const { at, delay, end } = e.astral;
    visual.results.push({ index, at, delay });
    for (const result of visual.results) if (result.index > index && result.index < end) result.delay = delay;
  }
  // Caída, estados y reacciones ligados al impacto del mismo receptor.
  const timings = new Map<number, number>(), moved = new Map<number, number>();
  visual.results.sort((a, b) => a.index - b.index);
  for (const result of visual.results) {
    const e = ev[result.index];
    if (e?.t === 'push') {
      result.delay = Math.max(result.delay ?? 0, moved.get(e.unit) ?? 0);
      moved.set(e.unit, result.delay + 140);
    } else if (e?.t === 'damage') {
      result.delay = Math.max(result.delay ?? 0, moved.get(e.unit) ?? 0);
      timings.set(e.unit, result.delay);
    }
    else if (e && 'unit' in e && e.t !== 'blink' && e.t !== 'explode') result.delay = timings.get(e.unit) ?? result.delay;
  }
}
