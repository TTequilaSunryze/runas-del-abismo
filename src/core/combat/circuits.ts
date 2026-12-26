/**
 * Arquitecto Rúnico 2.0: circuitos rúnicos.
 *
 * Modelo (determinista, sin física):
 * - Un NODO es una marca del tablero (kind 'node') de un Arquitecto: dura `turns` turnos propios, no bloquea el paso y no
 *   comparte casilla con otro nodo. Cada Arquitecto tiene su propia red (las marcas llevan su `owner`).
 * - Dos nodos del mismo dueño se CONECTAN si están en la misma fila o columna (o en diagonal exacta, si uno es un prisma o
 *   el dueño tiene Geometría imposible), a 1-4 casillas, sin obstáculos sólidos ni otro nodo suyo entre ellos. Las casillas
 *   intermedias de cada conexión son el CONDUCTOR. Los conductores no hacen nada por sí mismos.
 * - La red se calcula a partir de las marcas cada vez que se consulta, así que crear, destruir, mover o caducar un nodo
 *   la recalcula siempre (y la interfaz ve exactamente lo mismo que el motor).
 * - ACTIVAR un nodo con una habilidad compatible afecta a toda su componente conectada: las casillas de sus nodos y de sus
 *   conductores. Cada unidad recibe el efecto una sola vez por activación, aunque esté en un cruce.
 *
 * Orden explícito al empezar el turno del Arquitecto (después de que el motor reinicie su escudo):
 *   1. caducan sus nodos, del más antiguo al más nuevo (cada uno resuelve sus efectos al desaparecer: Volátil y la reacción
 *      en cadena de Núcleo inestable, con cada nodo procesado una sola vez);
 *   2. caducan sus Sellos de inercia;
 *   3. Geometría Bélica: +4 de escudo si está sobre su red o pegado a uno de sus nodos;
 *   4. Fortaleza viviente: +4 de escudo a los aliados sobre sus conductores.
 * Orden de una activación: se calcula la componente → objetivos (únicos, por id) → efecto principal (+2 de Geometría Bélica
 * en la primera activación del turno, una vez por activación, no por nodo ni por conexión) → efectos secundarios (Doble
 * pulso, runas). Los efectos secundarios nunca vuelven a activar la red ni la pasiva.
 */
import { HERO_DMG_MULT, type SpellDef } from '../classes/spells';
import type { BoardMark, CombatState, GameEvent, Pos, RuneCastVisual, StatusKind, Unit } from '../state';
import { key } from '../state';
import { NEGATIVE_STATUSES } from '../statuses';
import { relicSpellShield } from './relicEffects';
import { alive, isAlone, same } from './grid';
import { marksOf, removeMark } from './marks';

/** Parámetros del Arquitecto 2.0 (provisionales: aquí se equilibra todo). */
export const CIRCUIT = {
  maxNodes: 4,
  /** con Geometría imposible */
  maxNodesEvo: 5,
  nodeTurns: 3,
  linkMax: 4,
  /** Geometría Bélica */
  geoShield: 4,
  geoBonus: 2,
  /** activaciones de red */
  lanceNet: 6,
  bastionNet: 6,
  overloadDmg: 12,
  overloadRadius: 1,
  overloadMaxHits: 2,
  /** Pulso gravitatorio: los enemigos a esta distancia (o menos) del nodo se acercan una casilla */
  pulseRadius: 2,
  citadelShield: 10,
  citadelBrace: 2,
  sealDmg: 5,
  sealMp: 1,
  /** runas y evoluciones */
  volatileDmg: 6,
  chainDmg: 6,
  livingShield: 4,
  protectorShield: 4,
  fortressRate: 0.25,
  fortressCap: 6,
} as const;

/**
 * Daño de los circuitos en la escala de los hechizos de héroe (v12: los hechizos de los héroes hacen el doble; ver
 * HERO_DMG_MULT en spells.ts). Los valores de CIRCUIT son los del diseño; el escudo no se escala.
 */
export const heroDmg = (n: number): number => Math.round(n * HERO_DMG_MULT);

export const NODE = 'node';
/** Rasgo de la mecánica de circuitos (lo pone heroSpec al Arquitecto 2.0). */
export const CIRCUIT_TRAIT = 'circuitos';
export const isCircuitUnit = (u: Pick<Unit, 'traits'>): boolean => !!u.traits?.includes(CIRCUIT_TRAIT);
export const hasEvo = (u: Pick<Unit, 'evolutions'>, id: string): boolean => !!u.evolutions?.includes(id);
export const EVO_NUCLEO = 'a2_nucleo', EVO_VIVIENTE = 'a2_viviente', EVO_IMPOSIBLE = 'a2_imposible';
export const maxNodes = (u: Pick<Unit, 'evolutions'>): number => (hasEvo(u, EVO_IMPOSIBLE) ? CIRCUIT.maxNodesEvo : CIRCUIT.maxNodes);

/** Primitivas del motor que necesitan los efectos (las pasa engine.ts para no crear dependencias circulares). */
export interface CircuitCtx {
  hurt: (s: CombatState, u: Unit, raw: number, ev: GameEvent[], source: string, opts?: { pierce?: boolean; armorFlat?: number; relicDirect?: boolean }) => number;
  addStatus: (u: Unit, kind: StatusKind, turns: number, stacks: number, ev: GameEvent[]) => void;
  stepToward: (s: CombatState, t: Unit, to: Pos, ev: GameEvent[]) => void;
  /** versión efectiva de una habilidad de la unidad (runas incluidas) */
  defOf: (u: Unit, id: string) => SpellDef | undefined;
}

// ---------------------------------------------------------------------------------------------------------
// Red: nodos, conexiones, componentes
// ---------------------------------------------------------------------------------------------------------

export interface CircuitLink { a: number; b: number; cells: Pos[]; diag: boolean }
export interface Component { nodes: BoardMark[]; links: CircuitLink[]; cells: Pos[] }

export const nodesOf = (s: CombatState, owner: number): BoardMark[] => marksOf(s, NODE, owner);
export const nodeAt = (s: CombatState, at: Pos): BoardMark | undefined => (s.marks ?? []).find((m) => m.kind === NODE && same(m.pos, at));
export const ownNodeAt = (s: CombatState, u: Pick<Unit, 'id'>, at: Pos): BoardMark | undefined => (s.marks ?? []).find((m) => m.kind === NODE && m.owner === u.id && same(m.pos, at));

/** Conexiones de una lista de nodos de un dueño (pura: sirve también para previsualizar un nodo que aún no existe). */
export function linksFor(s: CombatState, owner: Pick<Unit, 'evolutions'>, nodes: readonly Pick<BoardMark, 'id' | 'pos' | 'sub'>[]): CircuitLink[] {
  const out: CircuitLink[] = [];
  const solid = new Set(s.obstacles);
  const at = new Set(nodes.map((n) => key(n.pos)));
  const anyDiag = hasEvo(owner, EVO_IMPOSIBLE);
  const sorted = [...nodes].sort((a, b) => a.id - b.id);
  for (let i = 0; i < sorted.length; i++) for (let j = i + 1; j < sorted.length; j++) {
    const A = sorted[i]!, B = sorted[j]!;
    const dx = B.pos.x - A.pos.x, dy = B.pos.y - A.pos.y, ax = Math.abs(dx), ay = Math.abs(dy);
    const orth = ax === 0 || ay === 0, diag = ax === ay && ax > 0;
    if (!orth && !(diag && (anyDiag || A.sub === 'prism' || B.sub === 'prism'))) continue;
    const d = Math.max(ax, ay);
    if (d < 1 || d > CIRCUIT.linkMax) continue;
    const sx = Math.sign(dx), sy = Math.sign(dy), cells: Pos[] = [];
    let ok = true;
    for (let k = 1; k < d && ok; k++) {
      const p = { x: A.pos.x + sx * k, y: A.pos.y + sy * k };
      // un obstáculo sólido corta; otro nodo en medio también (la conexión va al más cercano)
      if (solid.has(key(p)) || at.has(key(p))) ok = false;
      else cells.push(p);
    }
    if (ok) out.push({ a: A.id, b: B.id, cells, diag: !orth });
  }
  return out;
}
export const circuitLinks = (s: CombatState, owner: Unit): CircuitLink[] => linksFor(s, owner, nodesOf(s, owner.id));

/** Componentes conectadas de la red de un Arquitecto (ordenadas por su nodo más antiguo). */
export function components(s: CombatState, owner: Unit): Component[] {
  const nodes = nodesOf(s, owner.id), links = linksFor(s, owner, nodes);
  const parent = new Map(nodes.map((n) => [n.id, n.id]));
  const find = (x: number): number => { while (parent.get(x)! !== x) x = parent.get(x)!; return x; };
  for (const l of links) { const a = find(l.a), b = find(l.b); if (a !== b) parent.set(Math.max(a, b), Math.min(a, b)); }
  const groups = new Map<number, BoardMark[]>();
  for (const n of nodes) { const r = find(n.id); (groups.get(r) ?? groups.set(r, []).get(r)!).push(n); }
  return [...groups.values()].map((ns) => {
    const ids = new Set(ns.map((n) => n.id));
    const ls = links.filter((l) => ids.has(l.a));
    return { nodes: ns, links: ls, cells: uniqueCells([...ns.map((n) => n.pos), ...ls.flatMap((l) => l.cells)]) };
  }).sort((a, b) => a.nodes[0]!.id - b.nodes[0]!.id);
}
export function componentOf(s: CombatState, owner: Unit, node: Pick<BoardMark, 'id'>): Component | undefined {
  return components(s, owner).find((c) => c.nodes.some((n) => n.id === node.id));
}
/** Todas las casillas de la red (nodos y conductores) de un Arquitecto. */
export const networkCells = (s: CombatState, owner: Unit): Pos[] => uniqueCells(components(s, owner).flatMap((c) => c.cells));
/** Casillas de conductor (las intermedias de cada conexión), sin los nodos. */
export const conductorCells = (s: CombatState, owner: Unit): Pos[] => uniqueCells(circuitLinks(s, owner).flatMap((l) => l.cells));

function uniqueCells(list: Pos[]): Pos[] {
  const seen = new Map<string, Pos>();
  for (const p of list) if (!seen.has(key(p))) seen.set(key(p), { x: p.x, y: p.y });
  return [...seen.values()].sort((a, b) => a.y - b.y || a.x - b.x);
}
const cheb = (a: Pos, b: Pos): number => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/** Unidades vivas de un bando sobre unas casillas (o a `reach` de ellas), una vez cada una, por id. */
export function unitsOn(s: CombatState, cells: readonly Pos[], pred: (u: Unit) => boolean, reach = 0): Unit[] {
  return s.units.filter((x) => alive(x) && pred(x) && cells.some((c) => cheb(c, x.pos) <= reach)).sort((a, b) => a.id - b.id);
}
const foesOf = (u: Unit) => (x: Unit): boolean => x.team !== u.team && x.ai !== 'decoy';
const alliesOf = (u: Unit) => (x: Unit): boolean => x.team === u.team && x.ai !== 'pillar';

// ---------------------------------------------------------------------------------------------------------
// Geometría Bélica y Fortaleza (recursos por turno)
// ---------------------------------------------------------------------------------------------------------

const turnStamp = (s: CombatState): string => `${s.round}:${s.turn}`;
/** +2 de la primera activación de la red en este turno propio (sin gastarlo: para la previsualización). */
export const geoBonusReady = (s: CombatState, u: Unit): boolean => isCircuitUnit(u) && u.netBonusAt !== turnStamp(s);
function takeGeoBonus(s: CombatState, u: Unit): number {
  if (!geoBonusReady(s, u)) return 0;
  u.netBonusAt = turnStamp(s);
  return CIRCUIT.geoBonus;
}
/** Daño extra acumulado por Fortaleza (se gasta en la siguiente Lanza conductora). */
export const fortressBank = (u: Unit): number => Math.floor(u.fortBank ?? 0);
export function takeFortress(u: Unit): number { const n = fortressBank(u); u.fortBank = 0; return n; }
/** Fortaleza: parte del daño absorbido por un escudo de Bastión pasa al Arquitecto que lo dio (lo llama hurt). */
export function onShieldAbsorb(s: CombatState, t: Unit, absorbed: number): void {
  if (absorbed <= 0 || !t.bastionLeft || t.bastionBy === undefined) return;
  const a = Math.min(absorbed, t.bastionLeft);
  t.bastionLeft -= a;
  const owner = s.units.find((x) => x.id === t.bastionBy);
  if (owner && alive(owner)) owner.fortBank = Math.min(CIRCUIT.fortressCap, (owner.fortBank ?? 0) + a * CIRCUIT.fortressRate);
}

/** Los contactos autónomos viajan con los eventos, sin formar parte del guardado. */
function runeContact(ev: GameEvent[], kind: Extract<GameEvent, { t: 'runeContact' }>['kind'], at: Pos, node?: number) {
  const start = ev.length;
  const event: Extract<GameEvent, { t: 'runeContact' }> = { t: 'runeContact', kind, at: { ...at }, node, results: [] };
  ev.push(event);
  return { start, event };
}

function finishContact(contact: ReturnType<typeof runeContact>, ev: GameEvent[], s: CombatState): void {
  const { start, event } = contact;
  const visual: RuneCastVisual = { mode: 'direct', cells: [event.at], links: [], results: event.results };
  captureRuneResults(visual, ev, start + 1, event.at, s);
  for (const result of event.results) result.index -= start;
}

function giveShield(t: Unit, n: number, ev: GameEvent[]): void {
  if (n <= 0 || !alive(t)) return;
  t.shield += n;
  ev.push({ t: 'shield', unit: t.id, amount: n });
}
/** Refugio: quita un estado negativo (el primero, en orden estable). */
function cleanseOne(t: Unit, ev: GameEvent[]): void {
  const k = (Object.keys(t.statuses) as StatusKind[]).filter((x) => NEGATIVE_STATUSES.has(x)).sort()[0];
  if (!k) return;
  delete t.statuses[k];
  ev.push({ t: 'resist', unit: t.id, what: 'Refugio' });
}
/** Bastión con Fortaleza: el escudo dado queda marcado para atribuir lo que absorba. */
export function markBastionShield(def: SpellDef, giver: Unit, t: Unit, n: number): void {
  if (!def.fortress || n <= 0) return;
  t.bastionLeft = (t.bastionLeft ?? 0) + n;
  t.bastionBy = giver.id;
}

// ---------------------------------------------------------------------------------------------------------
// Nodos: colocar, quitar (con sus efectos), mover
// ---------------------------------------------------------------------------------------------------------

/** Cómo desaparece un nodo: caduca, lo sustituye uno nuevo, lo destruye una habilidad o muere su dueño. */
export type NodeEnd = 'expire' | 'replace' | 'destroy';

/** Inscripción efectiva del dueño (para las runas que cambian sus nodos). */
const inscription = (ctx: CircuitCtx, owner: Unit): SpellDef | undefined => ctx.defOf(owner, 'a2_inscripcion');

/**
 * Quita un nodo y resuelve lo que provoca. Núcleo inestable (al caducar o ser sustituido): los nodos conectados también
 * estallan y desaparecen en cadena; `done` garantiza que cada nodo se procesa una sola vez por reacción.
 */
export function removeNode(s: CombatState, owner: Unit, m: BoardMark, why: NodeEnd, ctx: CircuitCtx, ev: GameEvent[], done: Set<number> = new Set(), alreadyBurst = false): void {
  if (done.has(m.id) || !(s.marks ?? []).includes(m)) return;
  done.add(m.id);
  // la reacción en cadena se decide con la red de antes de quitar el nodo
  const chain = hasEvo(owner, EVO_NUCLEO) && (why === 'expire' || why === 'replace') ? (componentOf(s, owner, m)?.nodes ?? []).filter((n) => n.id !== m.id) : [];
  removeMark(s, m, ev);
  const gone = ev[ev.length - 1];
  if (gone?.t === 'markGone') Object.assign(gone, { node: m.id, reason: why });
  const vol = inscription(ctx, owner)?.nodeVolatile ?? 0;
  if (vol > 0 && !s.over) {
    const contact = alreadyBurst ? undefined : runeContact(ev, 'burst', m.pos, m.id);
    for (const t of unitsOn(s, [m.pos], foesOf(owner), 1)) ctx.hurt(s, t, heroDmg(vol), ev, 'volatil', { pierce: true });
    if (contact) finishContact(contact, ev, s);
  }
  for (const n of chain) {
    if (done.has(n.id) || s.over) continue;
    ev.push({ t: 'note', text: 'Núcleo inestable: el circuito estalla en cadena.' });
    const contact = runeContact(ev, 'burst', n.pos, n.id);
    for (const t of unitsOn(s, [n.pos], foesOf(owner), 1)) ctx.hurt(s, t, heroDmg(CIRCUIT.chainDmg), ev, 'nucleo', { pierce: true });
    removeNode(s, owner, n, 'destroy', ctx, ev, done, true);
    finishContact(contact, ev, s);
  }
}

/** Coloca un nodo (Inscripción). Con el máximo alcanzado, primero desaparece el más antiguo. */
export function placeNode(s: CombatState, u: Unit, def: SpellDef, at: Pos, ctx: CircuitCtx, ev: GameEvent[]): BoardMark {
  const mine = nodesOf(s, u.id);
  for (let i = 0; i <= mine.length - maxNodes(u); i++) removeNode(s, u, mine[i]!, 'replace', ctx, ev);
  const m: BoardMark = { id: s.nextId++, kind: NODE, pos: { ...at }, team: u.team, turns: def.nodeTurns ?? CIRCUIT.nodeTurns, owner: u.id };
  (s.marks ??= []).push(m);
  ev.push({ t: 'markAdd', kind: NODE, at: { ...at }, node: m.id });
  return m;
}

/** Vincula la confirmación al turno y a la carga que se está usando. */
export function relocationStamp(s: CombatState, u: Unit): string {
  const uses = u.spells.find((slot) => slot.id === 'a2_recolocar')?.uses ?? 0;
  return [s.round, s.turn, uses].join(':');
}

/** Mueve la marca existente sin crearla ni destruirla. La llamada se valida en el motor. */
export function moveNodeTo(node: BoardMark, at: Pos, ev: GameEvent[]): void {
  ev.push({ t: 'markMove', kind: NODE, from: { ...node.pos }, to: { ...at }, node: node.id });
  node.pos = { ...at };
}

export function relocationPlan(s: CombatState, owner: Unit, from: Pos, to: Pos) {
  const node = ownNodeAt(s, owner, from);
  if (!node) return null;
  const before = nodesOf(s, owner.id);
  const after = before.map((n) => n.id === node.id ? { ...n, pos: to } : n);
  const oldLinks = linksFor(s, owner, before), newLinks = linksFor(s, owner, after);
  const signature = (link: CircuitLink, nodes: BoardMark[]) =>
    key(nodes.find((n) => n.id === link.a)!.pos) + '|' + key(nodes.find((n) => n.id === link.b)!.pos);
  const oldKeys = new Set(oldLinks.map((link) => signature(link, before)));
  const newKeys = new Set(newLinks.map((link) => signature(link, after)));
  const removed = oldLinks.filter((link) => !newKeys.has(signature(link, before)));
  const added = newLinks.filter((link) => !oldKeys.has(signature(link, after)));
  const cells = uniqueCells(added.flatMap((link) => link.cells));
  return { before, after, removed, added, cells };
}

// ---------------------------------------------------------------------------------------------------------
// Activaciones
// ---------------------------------------------------------------------------------------------------------

/** Lo que va a pasar (o ha pasado) en una activación. La previsualización y la ejecución usan este mismo cálculo. */
export interface CircuitPlan {
  mode: 'place' | 'network' | 'direct' | 'node';
  /** componente afectada (activaciones) o red resultante (colocar) */
  cells: Pos[];
  links: CircuitLink[];
  targets: Array<{ unit: number; amount: number; kind: 'dmg' | 'shield' | 'pull' | 'move' }>;
  /** se aplica la bonificación de Geometría Bélica */
  geo: boolean;
}

const netSpecials = new Set(['a2lance', 'a2bastion', 'a2overload', 'a2citadel', 'a2seal']);
/** ¿Es una activación de red? (una habilidad compatible sobre un nodo propio) */
export const isNetActivation = (def: SpellDef, s: CombatState, u: Unit, at: Pos): boolean => !!def.special && netSpecials.has(def.special) && !!ownNodeAt(s, u, at);

/** Daño previsto tras la armadura (el motor resta la armadura igual; sin críticos ni azar en la red). */
const afterArmor = (t: Unit, raw: number, armorIgnore = 0): number => Math.max(1, Math.round(raw) - Math.max(0, t.armor - armorIgnore - (t.statuses.exposed?.stacks ?? 0)));

/**
 * Plan de una habilidad de circuito sobre `at` (puro: no cambia el estado ni el azar; no gasta Geometría ni Fortaleza).
 * Devuelve null si la habilidad no es de circuito o no hay nada que previsualizar.
 */
export function circuitPlan(s: CombatState, u: Unit, def: SpellDef, at: Pos): CircuitPlan | null {
  const sp = def.special;
  if (!sp || !sp.startsWith('a2')) return null;
  const geo = geoBonusReady(s, u);
  if (sp === 'a2node') {
    let nodes = nodesOf(s, u.id).map((n) => ({ id: n.id, pos: n.pos, sub: n.sub }));
    nodes = nodes.slice(Math.max(0, nodes.length - maxNodes(u) + 1));
    nodes.push({ id: s.nextId, pos: { ...at }, sub: undefined });
    const links = linksFor(s, u, nodes);
    return { mode: 'place', cells: uniqueCells([...nodes.map((n) => n.pos), ...links.flatMap((l) => l.cells)]), links, targets: [], geo: false };
  }
  const node = ownNodeAt(s, u, at);
  if (!node) {
    if (sp === 'a2lance') { const t = s.units.find((x) => alive(x) && same(x.pos, at) && x.team !== u.team); return t ? { mode: 'direct', cells: [at], links: [], targets: [{ unit: t.id, amount: afterArmor(t, (def.dmg?.[0] ?? 0) + fortressBank(u), def.armorIgnore), kind: 'dmg' }], geo: false } : null; }
    if (sp === 'a2bastion') { const t = s.units.find((x) => alive(x) && same(x.pos, at) && x.team === u.team); return t ? { mode: 'direct', cells: [at], links: [], targets: [{ unit: t.id, amount: def.shield ?? 0, kind: 'shield' }], geo: false } : null; }
    return null;
  }
  const comp = componentOf(s, u, node)!;
  const bonus = netSpecials.has(sp) && geo ? CIRCUIT.geoBonus : 0;
  const base: CircuitPlan = { mode: netSpecials.has(sp) ? 'network' : 'node', cells: comp.cells, links: comp.links, targets: [], geo: bonus > 0 };
  if (sp === 'a2lance') {
    const raw = heroDmg(CIRCUIT.lanceNet + bonus) + fortressBank(u);
    base.targets = unitsOn(s, comp.cells, foesOf(u), def.netReach ?? 0).map((t) => ({ unit: t.id, amount: afterArmor(t, raw, def.armorIgnore), kind: 'dmg' }));
  } else if (sp === 'a2bastion') {
    base.targets = unitsOn(s, comp.cells, alliesOf(u)).map((t) => ({ unit: t.id, amount: CIRCUIT.bastionNet + bonus, kind: 'shield' }));
  } else if (sp === 'a2citadel') {
    base.targets = unitsOn(s, comp.cells, alliesOf(u)).map((t) => ({ unit: t.id, amount: CIRCUIT.citadelShield + bonus, kind: 'shield' }));
  } else if (sp === 'a2overload') {
    const hits = new Map<number, number>();
    for (const n of comp.nodes) for (const t of unitsOn(s, [n.pos], foesOf(u), CIRCUIT.overloadRadius)) if ((hits.get(t.id) ?? 0) < CIRCUIT.overloadMaxHits) hits.set(t.id, (hits.get(t.id) ?? 0) + 1);
    base.targets = [...hits].map(([id, n]) => { const t = s.units.find((x) => x.id === id)!; return { unit: id, amount: afterArmor(t, heroDmg(CIRCUIT.overloadDmg + bonus)) + (n - 1) * afterArmor(t, heroDmg(CIRCUIT.overloadDmg)), kind: 'dmg' as const }; });
  } else if (sp === 'a2seal') {
    base.targets = [];
  } else if (sp === 'a2pulse') {
    base.cells = [node.pos];
    base.targets = pulseTargets(s, u, node).map((t) => ({ unit: t.id, amount: 1, kind: 'pull' }));
  } else if (sp === 'a2swap') {
    base.cells = [node.pos];
    base.targets = [{ unit: u.id, amount: 0, kind: 'move' }];
  } else if (sp === 'a2prism') {
    const nodes = nodesOf(s, u.id).map((n) => ({ id: n.id, pos: n.pos, sub: n.id === node.id ? 'prism' : n.sub }));
    const links = linksFor(s, u, nodes);
    base.cells = uniqueCells([...nodes.map((n) => n.pos), ...links.flatMap((l) => l.cells)]);
    base.links = links;
  }
  return base;
}

function pulseTargets(s: CombatState, u: Unit, node: BoardMark): Unit[] {
  return s.units.filter((x) => alive(x) && foesOf(u)(x) && !same(x.pos, node.pos) && cheb(x.pos, node.pos) <= CIRCUIT.pulseRadius)
    .sort((a, b) => cheb(a.pos, node.pos) - cheb(b.pos, node.pos) || a.id - b.id);
}

export interface CircuitResult { handled: boolean; targets: Unit[]; killed: Unit[]; got: Map<number, number>; shieldBefore: Map<number, number> }

function copyLinks(nodes: BoardMark[], links: CircuitLink[]): RuneCastVisual['links'] {
  const positions = new Map(nodes.map((n) => [n.id, n.pos]));
  return links.map((l) => ({
    a: l.a, b: l.b, from: { ...positions.get(l.a)! }, to: { ...positions.get(l.b)! },
    cells: l.cells.map((p) => ({ ...p })),
  }));
}

/** Vincula la tanda de resultados que emitió una resolución, incluso sus daños redirigidos. */
export function captureRuneResults(visual: RuneCastVisual, ev: GameEvent[], index: number, at: Pos, s: CombatState, echo?: boolean): void {
  const from = visual.cells.reduce((best, p) => cheb(p, at) < cheb(best, at) ? p : best, visual.cells[0] ?? at);
  const contacts = new Map<number, Pos>();
  const owned = new Set<number>();
  for (let i = index; i < ev.length; i++) {
    const event = ev[i]!;
    if (event.t === 'runeContact' || event.t === 'snare') for (const result of event.results ?? []) owned.add(i + result.index);
  }
  for (let i = index; i < ev.length; i++) {
    const e = ev[i]!;
    if (e.t === 'damage' && e.at) contacts.set(e.unit, e.at);
  }
  for (let i = index; i < ev.length; i++) {
    const e = ev[i]!;
    if (owned.has(i) || !('unit' in e) || (e.t !== 'damage' && e.t !== 'death' && e.t !== 'shield' && e.t !== 'phase' && e.t !== 'heal' && e.t !== 'resist' && e.t !== 'status' && e.t !== 'drain')) continue;
    const pos = e.t === 'damage' ? e.at : contacts.get(e.unit) ?? s.units.find((u) => u.id === e.unit)?.pos;
    visual.results.push({ index: i, at: pos ? { ...pos } : at, from, echo });
  }
}

/**
 * Ejecuta una habilidad de circuito. `handled = false` deja seguir al motor (modalidad directa de Lanza y Bastión,
 * después de preparar lo que sus runas necesitan). Nunca se llama a sí misma ni reactiva la red.
 */
export function castCircuit(s: CombatState, u: Unit, def: SpellDef, at: Pos, ctx: CircuitCtx, ev: GameEvent[]): CircuitResult {
  const res: CircuitResult = { handled: true, targets: [], killed: [], got: new Map(), shieldBefore: new Map() };
  const sp = def.special;
  const launch = ev[0];
  const visual = launch?.t === 'cast' ? launch.runeVisual : undefined;
  const hit = (t: Unit, raw: number, opts: { armorFlat?: number } = {}, echo?: boolean, capture = true): void => {
    if (!alive(t) || s.over) return;
    res.shieldBefore.set(t.id, res.shieldBefore.get(t.id) ?? t.shield);
    const index = ev.length, at = visual && { ...t.pos };
    const got = ctx.hurt(s, t, raw, ev, def.id, {...opts,relicDirect:!echo});
    if (visual && at && capture) captureRuneResults(visual, ev, index, at, s, echo);
    res.got.set(t.id, (res.got.get(t.id) ?? 0) + got);
    if (!alive(t) && !res.killed.includes(t)) res.killed.push(t);
  };
  if (sp === 'a2node') {
    const index = ev.length;
    const m = placeNode(s, u, def, at, ctx, ev);
    if (visual) {
      visual.mode = 'place';
      visual.node = m.id;
      visual.links = copyLinks(nodesOf(s, u.id), circuitLinks(s, u).filter((l) => l.a === m.id || l.b === m.id));
      visual.cells = uniqueCells([m.pos, ...visual.links.flatMap((l) => [l.from, ...l.cells, l.to])]);
      let node = m.id, origin = m.pos;
      for (let i = index; i < ev.length; i++) {
        const e = ev[i]!;
        if (e.t !== 'markGone' && e.t !== 'markAdd') continue;
        if ((e.t === 'markGone' || e.t === 'markAdd') && e.node !== undefined) { node = e.node; origin = e.at; }
        const p = 'unit' in e ? s.units.find((x) => x.id === e.unit)?.pos : undefined;
        visual.results.push({ index: i, node, at: { ...(p ?? origin) }, from: { ...origin } });
      }
    }
    return res;
  }
  const node = ownNodeAt(s, u, at);
  if (!node) {
    // modalidad directa: la sigue el motor (daño o escudo normal)
    res.handled = false;
    if (sp === 'a2lance') { const f = takeFortress(u); if (visual) visual.empowered = f > 0; if (f) u.glyphBonus = (u.glyphBonus ?? 0) + f; }
    if (sp === 'a2bastion') {
      const t = s.units.find((x) => alive(x) && same(x.pos, at) && x.team === u.team);
      if (t) {
        const index = ev.length;
        if (def.cleanseOne) cleanseOne(t, ev);
        markBastionShield(def, u, t, def.shield ?? 0);
        if (visual && ev.length > index) captureRuneResults(visual, ev, index, at, s);
      }
    }
    return res;
  }
  const comp = componentOf(s, u, node)!;
  if (visual && sp && netSpecials.has(sp)) {
    visual.mode = 'network';
    visual.node = node.id;
    visual.cells = comp.cells;
    visual.links = copyLinks(comp.nodes, comp.links);
    visual.results.push({ index: ev.length, at: { ...node.pos }, node: node.id });
  }
  ev.push({ t: 'markAdd', kind: 'pulse', at: { ...node.pos }, node: node.id });
  if (sp === 'a2lance') {
    const bonus = takeGeoBonus(s, u), fort = takeFortress(u);
    if (visual) visual.empowered = bonus > 0 || fort > 0;
    res.targets = unitsOn(s, comp.cells, foesOf(u), def.netReach ?? 0);
    for (const t of res.targets) hit(t, heroDmg(CIRCUIT.lanceNet + bonus) + fort, { armorFlat: def.armorIgnore });
    // Doble pulso: repite el efecto ofensivo al 50% sobre los mismos objetivos (no es otra activación)
    if (def.netEcho) for (const t of res.targets) hit(t, heroDmg(CIRCUIT.lanceNet + bonus) * def.netEcho, { armorFlat: def.armorIgnore }, true);
  } else if (sp === 'a2bastion' || sp === 'a2citadel') {
    const bonus = takeGeoBonus(s, u);
    if (visual) visual.empowered = bonus > 0;
    res.targets = unitsOn(s, comp.cells, alliesOf(u));
    for (const t of res.targets) {
      if (sp === 'a2bastion') {
        const index = ev.length;
        if (def.cleanseOne) cleanseOne(t, ev);
        giveShield(t, relicSpellShield(u,t,CIRCUIT.bastionNet + bonus), ev);
        markBastionShield(def, u, t, CIRCUIT.bastionNet + bonus);
        if (visual) captureRuneResults(visual, ev, index, { ...t.pos }, s);
      }
      else {
        const index = ev.length;
        giveShield(t, relicSpellShield(u,t,CIRCUIT.citadelShield + bonus), ev);
        ctx.addStatus(t, 'brace', 2, CIRCUIT.citadelBrace, ev);
        if (visual) captureRuneResults(visual, ev, index, { ...t.pos }, s);
      }
    }
  } else if (sp === 'a2overload') {
    const bonus = takeGeoBonus(s, u), hits = new Map<number, number>();
    const done = new Set<number>();
    if (visual) visual.empowered = bonus > 0;
    for (const [order, n] of comp.nodes.entries()) {
      if (s.over) break;
      const index = ev.length;
      const contact = runeContact(ev, 'burst', n.pos, n.id);
      const first = visual?.results.length ?? 0;
      for (const t of unitsOn(s, [n.pos], foesOf(u), CIRCUIT.overloadRadius)) {
        const k = hits.get(t.id) ?? 0;
        if (k >= CIRCUIT.overloadMaxHits) continue;
        hits.set(t.id, k + 1);
        if (!res.targets.includes(t)) res.targets.push(t);
        hit(t, heroDmg(CIRCUIT.overloadDmg + (k === 0 ? bonus : 0)), {}, undefined, false);
      }
      removeNode(s, u, n, 'destroy', ctx, ev, done, true);
      if (visual) {
        visual.results.push({ index, at: contact.event.at, node: n.id, delay: Math.min(140, order * 35) });
        captureRuneResults(visual, ev, index + 1, contact.event.at, s);
        for (const result of visual.results.slice(first)) result.delay = Math.min(140, order * 35);
      } else finishContact(contact, ev, s);
    }
  } else if (sp === 'a2seal') {
    const bonus = takeGeoBonus(s, u);
    if (visual) visual.empowered = bonus > 0;
    (s.circuitSeals ??= []).push({ owner: u.id, team: u.team, cells: comp.cells.map(key), dmg: heroDmg(CIRCUIT.sealDmg + bonus), mp: CIRCUIT.sealMp, used: false });
    ev.push({ t: 'note', text: 'Sello de inercia sobre el circuito.' });
  } else if (sp === 'a2pulse') {
    for (const t of pulseTargets(s, u, node)) {
      // élites y jefes resisten los desplazamientos
      const index = ev.length, from = { ...t.pos };
      if (t.rank) {
        ev.push({ t: 'resist', unit: t.id, what: 'Resiste la atracción' });
        if (visual) visual.results.push({ index, at: from, delay: 200 });
        continue;
      }
      ctx.stepToward(s, t, node.pos, ev);
      if (visual) {
        const push = ev.findIndex((event, i) => i >= index && event.t === 'push' && event.unit === t.id);
        const displacement = ev[push];
        if (displacement?.t === 'push') {
          visual.results.push({ index: push, at: displacement.to, from, delay: 200 });
          const first = visual.results.length;
          captureRuneResults(visual, ev, push + 1, t.pos, s);
          for (const result of visual.results.slice(first)) result.delay = 340;
        }
      }
      res.targets.push(t);
    }
  } else if (sp === 'a2swap') {
    u.pos = { ...node.pos };
    if (visual) visual.results.push({ index: ev.length, at: { ...node.pos }, delay: 80 });
    ev.push({ t: 'blink', unit: u.id, to: { ...node.pos } });
  } else if (sp === 'a2prism') {
    const before = visual && circuitLinks(s, u);
    node.sub = 'prism';
    if (visual && before) {
      const added = circuitLinks(s, u).filter((l) => !before.some((old) => old.a === l.a && old.b === l.b));
      visual.links = copyLinks(nodesOf(s, u.id), added);
      visual.node = node.id;
      visual.results.push({ index: ev.length, at: { ...node.pos }, node: node.id });
    }
    ev.push({ t: 'markAdd', kind: NODE, at: { ...node.pos } });
  }
  return res;
}

// ---------------------------------------------------------------------------------------------------------
// Turno y movimiento
// ---------------------------------------------------------------------------------------------------------

/** Al empezar el turno del Arquitecto (ver el orden en la cabecera). */
export function circuitTurnStart(s: CombatState, u: Unit, ctx: CircuitCtx, ev: GameEvent[]): void {
  const done = new Set<number>();
  for (const m of nodesOf(s, u.id)) { if (!(s.marks ?? []).includes(m)) continue; if (--m.turns <= 0) removeNode(s, u, m, 'expire', ctx, ev, done); }
  if (s.circuitSeals?.length) {
    for (const seal of s.circuitSeals) if (seal.owner === u.id && !seal.used) for (const cell of seal.cells) {
      const [x, y] = cell.split(',').map(Number);
      runeContact(ev, 'fade', { x: x!, y: y! });
    }
    s.circuitSeals = s.circuitSeals.filter((x) => x.owner !== u.id);
  }
  if (!isCircuitUnit(u) || !alive(u)) return;
  const net = networkCells(s, u);
  if (net.some((c) => same(c, u.pos)) || nodesOf(s, u.id).some((n) => cheb(n.pos, u.pos) <= 1)) {
    const contact = runeContact(ev, 'geometry', u.pos);
    giveShield(u, CIRCUIT.geoShield, ev);
    ev.push({ t: 'resist', unit: u.id, what: 'Geometría Bélica' });
    finishContact(contact, ev, s);
  }
  if (hasEvo(u, EVO_VIVIENTE)) for (const a of unitsOn(s, net, (x) => alliesOf(u)(x) && (x.id !== u.id || isAlone(s, u)))) {
    const contact = runeContact(ev, 'living', a.pos);
    giveShield(a, CIRCUIT.livingShield, ev);
    finishContact(contact, ev, s);
  }
}

/**
 * Cada casilla que pisa una unidad al moverse: Sello de inercia (el primer enemigo que cruza la red sellada) y Protectora
 * (el primer aliado que cruza cada conductor en la ronda recibe escudo).
 */
export function circuitStep(s: CombatState, mover: Unit, p: Pos, ctx: CircuitCtx, ev: GameEvent[], index?: number): void {
  const k = key(p);
  for (const seal of s.circuitSeals ?? []) {
    if (seal.used || seal.team === mover.team || !seal.cells.includes(k)) continue;
    seal.used = true;
    const contact = runeContact(ev, 'seal', p);
    contact.event.step = { unit: mover.id, index };
    ev.push({ t: 'resist', unit: mover.id, what: 'Sello de inercia' });
    ctx.hurt(s, mover, seal.dmg, ev, 'sello_inercia', { pierce: true });
    if (alive(mover) && mover.mp > 0) { mover.mp = Math.max(0, mover.mp - seal.mp); ev.push({ t: 'drain', unit: mover.id, ap: 0, mp: -seal.mp }); }
    finishContact(contact, ev, s);
  }
  for (const a of s.units) {
    if (!alive(a) || a.team !== mover.team || (a.id === mover.id && !isAlone(s, a)) || !isCircuitUnit(a)) continue;
    const prot = ctx.defOf(a, 'a2_bastion')?.protector ?? 0;
    if (!prot) continue;
    for (const l of circuitLinks(s, a)) {
      if (!l.cells.some((c) => same(c, p))) continue;
      const use = `${a.id}:${l.a}-${l.b}`;
      if ((s.circuitUses ??= {})[use] === s.round) continue;
      s.circuitUses[use] = s.round;
      giveShield(mover, prot, ev);
      const shield = ev[ev.length - 1];
      if (shield?.t === 'shield') shield.step = { at: { ...p }, owner: a.id, link: [l.a, l.b], index };
    }
  }
}
