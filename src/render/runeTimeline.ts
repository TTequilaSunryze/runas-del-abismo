import { key, type GameEvent, type MutationRegion, type Pos, type RuneCastVisual } from '../core/state';
import { drawFxAtlas, preloadFxAtlas, readyFxAtlas, pendingFxAtlas, fxAtlasDuration, type FxAtlas } from './fxAtlas';
import { DRUM_RECIPES, drawDrumShot, drumGesture, drumImpact, drumShots, drumTravel, preloadDrum, type Shot } from './drumFx';
import { paintPrisonFx, prisonAssets, prisonFxDuration, type PrisonCue } from './prisonFx';
import { barbarianContact, isBarbarianArea, MUTATION_ATLASES } from './barbarianFx';

import { drawFoxFx, foxArrival, foxContact, foxFx, type FoxFx } from './foxFx';
import { archeryFx, drawArcheryFx, type ArcheryFx } from './archeryFx';

type Launch = Extract<GameEvent, { t: 'cast' }>;
type Link = RuneCastVisual['links'][number];
interface Stroke { astral?: boolean; from: Pos; to: Pos; start: number; duration: number; lifted?: boolean; static?: boolean }
interface Cue { event: GameEvent; at: Pos; time: number; from?: Pos; compact?: boolean; travel?: 'charge' | 'leap'; hideContact?: boolean; atlas?: FxAtlas; brace?: boolean; color?: string }
interface Contact { at: Pos; from?: Pos; time: number; kind: 'shield' | 'hit' | 'node' | 'burst' | 'seal' | 'fade' | 'cleanse' | 'alchemy'; atlas?: FxAtlas; brace?: boolean; color?: string }
type Muzzle = (from: Pos, to: Pos) => Pos;
type Project = (p: Pos, lift: number, offset?: number) => Pos;
type ShadowJump = { from: Pos; to: Pos; cue: Cue };
type ShadowPose = { id: number; owner: number; from: Pos; to: Pos; col: number };
interface Action {
  launch: Launch;
  start: number;
  ready: number;
  release: number;
  end: number;
  started: boolean;
  released: boolean;
  strokes: Stroke[];
  shots: Shot[];
  archery?: ArcheryFx;
  fox?: FoxFx;
  assets: FxAtlas[];
  orbs: { id: number; path: Pos[]; lift: number }[];
  births: Map<number, Cue>;
  shadowJumps: ShadowJump[];
  nextShot: number;
  reduced: boolean;
  cues: Cue[];
}

function shift(action: Action, delta: number): void {
  action.start += delta;
  action.release += delta;
  action.end += delta;
  for (const stroke of action.strokes) stroke.start += delta;
  for (const cue of action.cues) cue.time += delta;
}

const RECIPES: Record<string, { signal: number; tail: number }> = {
  ...DRUM_RECIPES,
  z2_llama: { signal: 500, tail: 150 },
  z2_transmutacion: { signal: 375, tail: 150 },
  z2_paso: { signal: 375, tail: 150 },
  z2_nueve_caminos: { signal: 0, tail: 150 },
  z2_espejo: { signal: 500, tail: 150 },
  z2_maldicion: { signal: 375, tail: 150 },
  z2_fuego: { signal: 500, tail: 150 },
  z2_fractura: { signal: 500, tail: 150 },
  z2_danza: { signal: 375, tail: 150 },
  z2_eclipse: { signal: 375, tail: 150 },
  z_impulso: { signal: 375, tail: 150 },
  ...Object.fromEntries(['r2_perforante', 'r2_rebote', 'r2_ejecucion', 'r2_parabolica', 'r2_anclaje',
    'r2_bifurcada', 'r2_arrastre', 'r2_horizonte', 'r2_salto', 'flecha', 'certero', 'marca_caza', 'perforante',
    'rapido', 'andanada', 'flecha_hielo', 'salto_atras'].map((spell) => [spell, { signal: 0, tail: 150 }])),
  ...Object.fromEntries(['inicial', 'cadena', 'liberacion', 'siega', 'pacto', 'guadana', 'redencion', 'destino', 'prision', 'juicio']
    .map((spell) => ['k2_' + spell, { signal: 200, tail: 500 }])),
  ...Object.fromEntries(['desgarrar', 'embestida', 'sacrificio', 'mandibula', 'salto', 'espinas', 'rugido', 'hemorragia', 'catastrofe']
    .map((spell) => ['b2_' + spell, { signal: 200, tail: 720 }])),
  ...Object.fromEntries(['incision', 'presencia', 'ocaso', 'reflejo', 'paso', 'corte', 'lluvia', 'errante', 'sentencia']
    .map((spell) => ['s2_' + spell, { signal: 136, tail: 430 }])),
  s_cambio: { signal: 136, tail: 430 },
  ...Object.fromEntries(['pulso', 'impulso', 'colapso', 'rebote', 'singularidad', 'intercambio', 'fragmentacion', 'orbita', 'supernova']
    .map((spell) => ['o2_' + spell, { signal: 180, tail: 640 }])),
  a2_inscripcion: { signal: 340, tail: 400 },
  a2_lanza: { signal: 170, tail: 120 },
  a2_bastion: { signal: 170, tail: 240 },
  a2_pulso: { signal: 340, tail: 340 },
  a2_sobrecarga: { signal: 340, tail: 380 },
  a2_transposicion: { signal: 170, tail: 200 },
  a2_ciudadela: { signal: 340, tail: 240 },
  a2_sello: { signal: 340, tail: 220 },
  a2_prisma: { signal: 340, tail: 200 },
  a2_recolocar: { signal: 340, tail: 180 },
};

export function runeEventIndices(events: GameEvent[]): Set<number> {
  const indices = new Set<number>();
  events.forEach((event, i) => {
    if (event.t === 'prisonFx') indices.add(i);
    if (event.t === 'shield' && event.step) indices.add(i);
    if ((event.t === 'heal' && event.mutationRegen) ||
      (event.t === 'damage' && event.source === 'represalia abisal' && event.at)) indices.add(i);
    if (event.t === 'runeContact' || (event.t === 'snare' && event.archerAt)) {
      indices.add(i);
      for (const result of event.results ?? []) indices.add(i + result.index);
    }
    if (event.t !== 'cast' || !event.runeVisual || !event.from || !RECIPES[event.spell]) return;
    indices.add(i);
    for (const cue of event.runeVisual.results) indices.add(i + cue.index);
  });
  return indices;
}

function network(links: Link[], root: number, at: Pos, release: number) {
  const distance = new Map([[root, 0]]);
  const arrivals = new Map([[key(at), release]]);
  const strokes: Stroke[] = [];
  let pending = links.slice();
  for (let depth = 0; pending.length; depth++) {
    const reachable = pending.filter((l) => distance.get(l.a) === depth || distance.get(l.b) === depth);
    if (!reachable.length) break;
    pending = pending.filter((l) => !reachable.includes(l));
    for (const link of reachable) {
      const forward = distance.get(link.a) === depth;
      const toId = forward ? link.b : link.a;
      if (!distance.has(toId)) distance.set(toId, depth + 1);
      const from = forward ? link.from : link.to, to = forward ? link.to : link.from;
      const cells = forward ? link.cells : link.cells.slice().reverse();
      const start = release + Math.min(140, depth * 70);
      strokes.push({ from, to, start, duration: 70 });
      [...cells, to].forEach((p, i) => {
        const time = start + 70 * (i + 1) / (cells.length + 1);
        const k = key(p);
        arrivals.set(k, Math.min(arrivals.get(k) ?? Infinity, time));
      });
    }
  }
  return { arrivals, strokes };
}

/** Cola de presentación por actor, con confirmaciones independientes de los adornos. */
export class RuneTimeline {
  private actors = new Map<number, Action[]>();
  private compacted: Cue[] = [];
  private steps: Cue[] = [];
  private contacts: Contact[] = [];
  private motions: Cue[] = [];
  private prisonFx: { event: PrisonCue; start: number }[] = [];

  /** Los pies siguen la misma confirmación que daño y sonido, incluso al compactar la cola. */
  motion(id: number, now: number): { at: Pos; alpha: number; lift?: number } | undefined {
    let cue: Cue | undefined;
    for (const c of this.motions) {
      if (!('unit' in c.event) || c.event.unit !== id || c.compact || now >= c.time + (c.event.t === 'push' ? 140 : 120)) continue;
      if (!cue || c.time <= now) cue = c;
    }
    if (!cue?.from) return;
    if (cue.travel) {
      // La resolución fija el destino. Solo el cuerpo recorre el tramo confirmado.
      const k = Math.max(0, Math.min(1, (now - cue.time + 120) / 120));
      return { at: { x: cue.from.x + (cue.at.x - cue.from.x) * k, y: cue.from.y + (cue.at.y - cue.from.y) * k },
        alpha: 1, lift: cue.travel === 'leap' ? Math.sin(Math.PI * k) * 35 : 0 };
    }
    if (cue.event.t === 'blink') {
      if (now < cue.time) return { at: cue.from, alpha: Math.min(1, (cue.time - now) / 80) };
      return { at: cue.at, alpha: Math.min(1, 0.25 + (now - cue.time) / 120) };
    }
    const k = Math.max(0, Math.min(1, (now - cue.time) / 140));
    return { at: { x: cue.from.x + (cue.at.x - cue.from.x) * k, y: cue.from.y + (cue.at.y - cue.from.y) * k }, alpha: 1 };
  }

  /** Conserva el anclaje previo hasta que se confirma el gesto de recolocación. */
  relocationOrigin(node: number, now: number): Pos | undefined {
    for (const queue of this.actors.values()) for (const action of queue) {
      if (action.launch.spell !== 'a2_recolocar' || now >= action.release) continue;
      const move = action.launch.runeVisual?.results[0];
      if (move?.node === node) return move?.from;
    }
  }

  get busy(): boolean { return this.actors.size > 0 || this.compacted.length > 0 || this.steps.length > 0 || this.contacts.length > 0 || this.prisonFx.length > 0; }

  clear(): void {
    this.actors.clear();
    this.compacted.length = 0;
    this.contacts.length = 0;
    this.steps.length = 0;
    this.motions.length = 0;
    this.prisonFx.length = 0;
  }

  orbPose(id: number, live: Pos, now: number, reduced: boolean): { at: Pos; summon?: number; hidden?: boolean } {
    for (const queue of this.actors.values()) for (const action of queue) {
      const travel = action.orbs.find((orb) => orb.id === id);
      if (travel && !reduced) {
        const elapsed = now - action.release;
        const step = Math.max(0, elapsed / 52), index = Math.floor(step);
        if (index < travel.path.length - 1) {
          const from = travel.path[index]!, to = travel.path[index + 1]!, k = step - index;
          return { at: { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k } };
        }
      }
    }
    return this.birthPose(id, live, now, reduced);
  }

  birthPose(id: number, live: Pos, now: number, reduced: boolean): { at: Pos; summon?: number; hidden?: boolean } {
    for (const queue of this.actors.values()) for (const action of queue) {
      const birth = action.births.get(id);
      if (birth) {
        const elapsed = now - birth.time;
        if (elapsed < 0 && !reduced) return { at: live, hidden: true };
        if (elapsed < 360) return { at: live, summon: reduced ? 240 : Math.max(0, elapsed) };
      }
    }
    return { at: live };
  }

  shadowMotion(id: number, live: Pos, now: number, reduced: boolean): { at: Pos; alpha?: number } {
    if (!reduced) for (const queue of this.actors.values()) for (const action of queue) for (const jump of action.shadowJumps) {
      if (jump.cue.event.t !== 'markMove' || jump.cue.event.node !== id) continue;
      const t = now - jump.cue.time;
      if (t < 0) return { at: jump.from, alpha: Math.min(1, -t / 80) };
      if (t < 120) return { at: jump.to, alpha: Math.min(1, 0.25 + t / 120) };
    }
    return { at: live };
  }

  shadowPoses(now: number, reduced: boolean): ShadowPose[] {
    const poses: ShadowPose[] = [];
    for (const queue of this.actors.values()) for (const action of queue) {
      const { launch, start, release, end } = action, id = launch.runeVisual?.shadow?.id;
      if (id === undefined || !action.started || now < start || now >= (reduced ? release + 110 : end)) continue;
      const col = reduced ? 1 : now < release ? 0 : Math.min(3, 1 + Math.floor((now - release) / 42));
      poses.push({ id, owner: launch.unit, from: launch.from!, to: launch.at, col });
    }
    return poses;
  }

  prisonLinkPending(a: Pos, b: Pos): boolean {
    const connects = (event: GameEvent): boolean => event.t === 'prisonFx' && event.effect.kind === 'chain' &&
      !!event.from && ((key(event.at) === key(a) && key(event.from) === key(b)) ||
        (key(event.at) === key(b) && key(event.from) === key(a)));
    if (this.prisonFx.some((cue) => connects(cue.event))) return true;
    for (const queue of this.actors.values()) if (queue.some((action) => action.cues.some((cue) => connects(cue.event)))) return true;
    return false;
  }

  mutationPose(actor: number, now: number): { region: MutationRegion; atlas: FxAtlas; elapsed: number } | undefined {
    const queue = this.actors.get(actor);
    if (!queue) return;
    for (const action of queue) {
      const region = action.launch.runeVisual?.mutation?.region;
      if (!region || now < action.release) continue;
      const atlas = MUTATION_ATLASES[region], elapsed = now - action.release;
      if (elapsed < fxAtlasDuration(atlas)) return { region, atlas, elapsed };
    }
  }

  cursor(actor: number): number {
    let end = this.actors.get(actor)?.at(-1)?.end ?? 0;
    for (const cue of this.motions) if (!cue.compact && 'unit' in cue.event && cue.event.unit === actor) {
      end = Math.max(end, cue.time + (cue.event.t === 'push' ? 140 : 120));
    }
    return end;
  }

  enqueue(launch: Launch, events: GameEvent[], index: number, now: number, ready: number, reduced: boolean, sheetPose?: number): Cue[] {
    const visual = launch.runeVisual!, recipe = RECIPES[launch.spell]!;
    const queue = this.actors.get(launch.unit) ?? [];
    const previous = queue[queue.length - 1];
    const compact = visual.shadow ? queue.length >= 6 : visual.drum || visual.ballistic || visual.fox ? queue.length >= 4 : queue.length >= 2 || (previous?.end ?? 0) > now + 900;
    if (compact) {
      const old = queue.shift()!;
      this.compacted.push(...old.cues);
      // Adelanta la confirmación en el siguiente cuadro y libera el gesto más antiguo.
      for (const cue of old.cues) { cue.time = now; cue.compact = true; }
      const next = queue[0];
      if (next && !next.started && next.start > now) {
        const advance = Math.max(0, next.start - Math.max(now, next.ready));
        shift(next, -advance);
      }
    }
    const queuedStart = Math.max(now, ready, queue[queue.length - 1]?.end ?? 0);
    const start = visual.drum || visual.shadow || visual.ballistic || visual.fox ? queuedStart : Math.min(now + 900, queuedStart);
    const release = start + (reduced ? 0 : launch.spell === 'r2_salto' ? 160 : visual.ballistic ? (sheetPose ?? 800) * 6 / 7 : visual.fox ? recipe.signal * (sheetPose ?? 750) / 750 : recipe.signal);
    const traversal = visual.mode === 'network' && launch.spell !== 'a2_sobrecarga' ? network(visual.links, visual.node!, launch.at, release) : undefined;
    const strokes = traversal?.strokes ?? [];
    const from = launch.from!;
    if (visual.mode === 'direct' && (launch.spell === 'a2_lanza' || launch.spell === 'a2_bastion') && key(from) !== key(launch.at)) {
      strokes.push({ from, to: launch.at, start: release, duration: 120, lifted: true, static: launch.spell === 'a2_bastion' });
    } else if (launch.spell === 'a2_prisma') {
      for (const link of visual.links) strokes.push({ from: link.from, to: link.to, start: release, duration: 200, static: true });
    } else if (visual.mode === 'place') {
      for (const link of visual.links) strokes.push({
        from: link.a === visual.node ? link.from : link.to,
        to: link.a === visual.node ? link.to : link.from,
        start: release + 180, duration: 220,
      });
    }
    const shots = visual.drum ? drumShots(launch, visual.drum) : [];
    const assets: FxAtlas[] = visual.drum ? preloadDrum(launch, shots) : [];
    const archery = visual.ballistic ? archeryFx(launch, reduced) : undefined;
    for (const asset of archery?.assets ?? []) {
      assets.push(asset);
      preloadFxAtlas(asset);
    }
    const landing = visual.fox ? visual.results.find((result) => events[index + result.index]?.t === 'blink')?.at : undefined;
    const fox = visual.fox ? foxFx(launch, landing, reduced) : undefined;
    for (const asset of fox?.assets ?? []) {
      assets.push(asset);
      preloadFxAtlas(asset);
    }
    const region = visual.mutation?.region;
    if (region) {
      const atlas = MUTATION_ATLASES[region];
      assets.push(atlas);
      preloadFxAtlas(atlas);
    }
    const orbs: Action['orbs'] = [];
    const births: Action['births'] = new Map();
    if (visual.astral) {
      assets.push('orbIdle', 'orbSummon', 'astralShot');
      if (launch.spell === 'o2_pulso') strokes.push({ astral: true, lifted: true, from, to: launch.at, start: release, duration: 170 });
      for (const asset of assets) preloadFxAtlas(asset);
    }
    const cues: Cue[] = [];
    const shadowJumps: ShadowJump[] = [];
    let doubleShown = false;
    const unitImpact = new Map<number, number>();
    for (const result of visual.results) {
      const event = events[index + result.index];
      if (!event) continue;
      const arrival = traversal?.arrivals.get(key(result.from ?? result.at));
      const directTravel = launch.spell === 'a2_lanza' && visual.mode === 'direct' ? 120 : 0;
      const alchemy = drumImpact(launch, event, result.at, shots, result.index);
      const previousHit = 'unit' in event && event.t !== 'damage' && event.t !== 'push' ? unitImpact.get(event.unit) : undefined;
      const arrowArrival = archery ? visual.ballistic?.rain ? 180 : ('unit' in event ? archery.arrivals.get(event.unit) : undefined)
        ?? archery.arrivals.get(key(result.at)) ?? archery.legs.at(-1)?.end ?? 0 : undefined;
      const time = reduced ? release : arrowArrival !== undefined ? release + arrowArrival + (result.delay ?? 0)
        : fox ? release + (result.delay ?? foxArrival(fox, launch, event, result.at))
        : alchemy ? previousHit ?? release + alchemy.delay : (result.delay === undefined ? arrival ?? release + directTravel : release + result.delay) + (result.echo ? 100 : 0);
      if (launch.spell === 'a2_lanza' && visual.mode === 'network' && event.t === 'damage' && result.from && key(result.from) !== key(result.at)) {
        strokes.push({ from: result.from, to: result.at, start: time, duration: 100, static: true });
      }
      if (alchemy && event.t === 'damage') unitImpact.set(event.unit, time);
      if (alchemy && event.t === 'damage' && (event.source === 'voltaica' || (visual.drum?.reaction === 'tormenta' && key(result.at) !== key(launch.at)))) {
        strokes.push({ from: launch.at, to: result.at, start: time, duration: 85, lifted: true, static: true });
      }
      const astral = visual.astral && event.t === 'explode' && event.astral ? (event.astral.kind === 'nova' ? 'supernova' : 'orbCollision')
        : visual.astral && event.t === 'damage' && (event.source === 'o2_pulso' || event.source === 'fragmentacion' || event.source === 'refraccion') ? 'impact' : undefined;
      if (visual.astral && event.t === 'markMove' && event.node !== undefined) {
        const path = [event.from, ...(event.path ?? [event.to])];
        orbs.push({ id: event.node, path, lift: 30 });
      }
      if (visual.astral && event.t === 'damage' && (event.source === 'fragmentacion' || event.source === 'refraccion') && result.from) {
        strokes.push({ astral: true, lifted: true, from: result.from, to: result.at, start: time - 170, duration: 170 });
      }
      let shadow: FxAtlas | undefined;
      if (visual.shadow && event.t === 'damage' && event.source === launch.spell && event.amount + event.absorbed > 0) {
        shadow = visual.shadow.double && !doubleShown ? 'doubleSlash' : visual.shadow.double ? undefined : 'spectralSlash';
        doubleShown = true;
      }
      if (visual.shadow && event.t === 'markAdd' && event.kind === 'echo-overlap') shadow = 'shadowBurst';
      if (event.t === 'prisonFx') for (const asset of prisonAssets(event)) {
        if (!assets.includes(asset)) assets.push(asset);
        preloadFxAtlas(asset);
      }
      const prison = visual.prison && event.t === 'damage' && event.source === launch.spell &&
        (launch.spell === 'k2_siega' || launch.spell === 'k2_guadana') && event.amount + event.absorbed > 0 ? 'scytheSlash'
        : visual.prison && event.t === 'shield' && event.amount > 0 ? 'shield'
        : visual.prison && event.t === 'heal' && event.amount > 0 ? 'heal' : undefined;
      const mutation = barbarianContact(launch, event);
      const kinetic = archery && !visual.ballistic?.rain && event.t === 'damage' &&
        (event.source === launch.spell || event.source === 'interceptación') ? 'archerHit' : undefined;
      const spirit = fox ? foxContact(fox, launch, event, result.at) : undefined;
      const atlas = spirit ?? kinetic ?? prison ?? mutation ?? shadow ?? astral ?? alchemy?.atlas ?? (launch.spell === 'a2_lanza' && event.t === 'damage' ? 'impact'
        : (launch.spell === 'a2_bastion' || launch.spell === 'a2_ciudadela') && event.t === 'shield' ? 'shield'
        : event.t === 'runeContact' && event.kind === 'burst' ? 'burst' : undefined);
      if (atlas && (!reduced || spirit || kinetic || visual.drum || visual.astral || visual.shadow || visual.mutation || visual.prison)) preloadFxAtlas(atlas);
      if (atlas && (spirit || kinetic || visual.drum || visual.astral || visual.shadow || visual.mutation || visual.prison) && !assets.includes(atlas)) assets.push(atlas);
      if (event.t === 'markAdd' && event.kind === 'pulse' && !['a2_lanza', 'a2_bastion'].includes(launch.spell)) continue;
      const cue: Cue = { event, at: result.at, time, from: event.t === 'blink' || shadow === 'spectralSlash' || shadow === 'doubleSlash' || mutation === 'mutatedClaw' || prison === 'scytheSlash' ? from : result.from,
        atlas: reduced && !spirit && !kinetic && !visual.drum && !visual.astral && !visual.shadow && !visual.mutation && !visual.prison ? undefined : atlas,
        travel: launch.spell === 'r2_salto' && event.t === 'blink' ? 'leap'
          : visual.mutation && event.t === 'blink' ? (launch.spell === 'b2_salto' ? 'leap' : 'charge') : undefined,
        hideContact: !!fox && event.t === 'damage' && fox.inferno.has(key(result.at))
          || !!archery && !kinetic && event.t === 'damage' && (visual.ballistic?.rain || event.source === 'geometría letal')
          || !!visual.mutation && event.t === 'damage' && (event.source === 'sacrificio voluntario' ||
          (event.source === launch.spell && (launch.spell === 'b2_salto' || launch.spell === 'b2_catastrofe'))),
        brace: launch.spell === 'a2_ciudadela', color: spirit ? '#dc9be7' : kinetic ? '#e5cc8d' : prison ? '#a4dcca' : visual.astral || shadow ? '#d9b8ff' : mutation === 'heal' ? '#9de6b0' : mutation ? '#f5adad' : alchemy?.color };
      cues.push(cue);
      if (visual.shadow && event.t === 'blink') shadowJumps.push({ from, to: event.to, cue });
      if (visual.shadow && event.t === 'markMove') shadowJumps.push({ from: event.from, to: event.to, cue });
      if (visual.shadow && event.t === 'markAdd' && event.kind === 'echo-shadow' && event.node !== undefined) births.set(event.node, cue);
      if (visual.astral && event.t === 'markAdd' && event.kind === 'orb' && event.node !== undefined) births.set(event.node, cue);
      if (!reduced && (event.t === 'push' || event.t === 'blink')) this.motions.push(cue);
    }
    if (visual.astral && (launch.spell === 'o2_colapso' || launch.spell === 'o2_singularidad' || launch.spell === 'o2_fragmentacion')) {
      const consumed = launch.spell !== 'o2_singularidad' && events.some((event) => event.t === 'markGone' && event.kind === 'orb' && key(event.at) === key(launch.at));
      for (const asset of ['singularity', ...(consumed ? ['astralAbsorb' as const] : [])] as const) {
        assets.push(asset); preloadFxAtlas(asset);
      }
    }
    if (shadowJumps.length) for (const asset of ['shadowDepart', 'shadowArrive'] as const) {
      assets.push(asset);
      preloadFxAtlas(asset);
    }
    cues.sort((a, b) => a.time - b.time);
    // El siguiente gesto puede empezar al terminar el trazo o al confirmar el último receptor.
    const lastStroke = strokes.reduce((last, s) => Math.max(last, s.start + s.duration), release);
    if (reduced) for (const s of strokes) { s.start = release; s.duration = 150; }
    const shotPose = shots.length ? release + 460 : visual.astral
      ? Math.max(lastStroke, release + 360, ...orbs.map((o) => release + (o.path.length - 1) * 52)) : release;
    const directShadowAttack = visual.shadow && visual.shadow.id === undefined && !visual.shadow.programmed &&
      cues.some((cue) => cue.event.t === 'damage' && cue.event.source === launch.spell);
    const mutationEnd = visual.mutation || visual.prison ? release + 200 : release;
    const end = reduced ? release : Math.max(shotPose, mutationEnd, directShadowAttack ? release + 300 : release, release + (visual.mode === 'place' ? 180 : launch.spell === 'a2_pulso' ? 340 : launch.spell === 'a2_transposicion' ? 200 : 120),
      cues[cues.length - 1]?.time ?? release, visual.mode === 'network' ? lastStroke : release);
    queue.push({ launch, start, ready, release, end, started: false, released: false, strokes, shots, archery, fox, assets, orbs, births, shadowJumps, nextShot: 0, reduced, cues: cues.slice() });
    this.actors.set(launch.unit, queue);
    return cues;
  }

  step(event: GameEvent, at: Pos, time: number, reduced: boolean, override?: FxAtlas): Cue {
    if (event.t === 'prisonFx') for (const asset of prisonAssets(event)) preloadFxAtlas(asset);
    const mutation = event.t === 'heal' && event.mutationRegen ? 'corruptedRegeneration'
      : event.t === 'damage' && event.source === 'represalia abisal' ? 'mutatedClaw' : undefined;
    const atlas = override ?? (event.t === 'snare' && event.archerAt ? 'archerTrapTrigger' : mutation ?? (reduced ? undefined : event.t === 'shield' ? 'shield'
      : event.t === 'runeContact' && event.kind === 'burst' ? 'burst'
      : event.t === 'runeContact' && (event.kind === 'seal' || event.kind === 'astralTouch') ? 'impact' : undefined));
    if (atlas) preloadFxAtlas(atlas);
    const cue: Cue = { event, at, time, atlas, color: override ? '#dc9be7' : atlas === 'archerTrapTrigger' ? '#e5cc8d' : mutation ? '#f5adad' : event.t === 'runeContact' && event.kind === 'astralTouch' ? '#d9b8ff' : undefined };
    this.steps.push(cue);
    return cue;
  }

  update(now: number, pose: (launch: Launch, start: number, duration: number) => void,
    sound: (launch: Launch) => void, impact: (cue: Cue, now: number) => void,
    pendingPose?: (launch: Launch, now: number) => boolean): void {
    this.motions = this.motions.filter((c) => !c.compact && now < c.time + (c.event.t === 'push' ? 140 : 120));
    const due = this.compacted.splice(0);
    if (this.steps.length) {
      for (const cue of this.steps) if (cue.time <= now) {
        const prisonLoading = cue.event.t === 'prisonFx' && prisonAssets(cue.event).some((asset) => pendingFxAtlas(asset, now));
        if (prisonLoading || ((cue.atlas === 'corruptedRegeneration' || cue.atlas === 'mutatedClaw') && pendingFxAtlas(cue.atlas, now))) {
          cue.time = now + 16;
        } else due.push(cue);
      }
      this.steps = this.steps.filter((cue) => cue.time > now);
    }
    for (const [id, queue] of this.actors) {
      for (const [i, action] of queue.entries()) {
        if (!action.started && now >= action.start && (action.assets.some((asset) => pendingFxAtlas(asset, now)) || pendingPose?.(action.launch, now))) {
          const delay = now + 16 - action.start;
          for (const waiting of queue.slice(i)) shift(waiting, delay);
          break;
        }
        if (!action.started && now >= action.start) {
          action.started = true;
          if (now <= action.end) pose(action.launch, action.start, action.end - action.start);
        }
        if (!action.released && now >= action.release) {
          action.released = true;
          if (!action.shots.length && now - action.release < 180) sound(action.launch);
        }
        while (action.shots[action.nextShot] && action.release + action.shots[action.nextShot]!.delay <= now) {
          const shot = action.shots[action.nextShot++]!;
          if (now - action.release - shot.delay < 180 && (!action.reduced || shot.delay === 0)) sound(action.launch);
        }
        while (action.cues[0] && action.cues[0].time <= now) due.push(action.cues.shift()!);
      }
      const remaining = queue.filter((a) => now < Math.max(a.end, a.release + RECIPES[a.launch.spell]!.tail,
        a.release + (a.archery?.end ?? 0), a.release + (a.fox?.end ?? 0), ...a.strokes.map((s) => s.start + s.duration)) || a.cues.length);
      if (remaining.length) this.actors.set(id, remaining);
      else this.actors.delete(id);
    }
    due.sort((a, b) => a.time - b.time);
    for (const cue of due) {
      if (now - cue.time >= 240) continue;
      impact(cue, now);
      if (cue.event.t === 'prisonFx') {
        if (!cue.compact) this.prisonFx.push({ event: cue.event, start: now });
        continue;
      }
      if (cue.hideContact) continue;
      const kind = cue.atlas === 'archerTrapTrigger' ? 'alchemy' : cue.event.t === 'damage' && (cue.event.amount > 0 || cue.event.absorbed > 0) ? 'hit'
        : cue.event.t === 'shield' && cue.event.amount > 0 ? 'shield'
        : cue.event.t === 'runeContact' && (cue.event.kind === 'burst' || cue.event.kind === 'seal' || cue.event.kind === 'fade') ? cue.event.kind
        : (cue.event.t === 'explode' && cue.event.astral) || (cue.event.t === 'runeContact' && cue.event.kind === 'astralTouch') ? 'alchemy'
        : cue.event.t === 'markAdd' && (cue.event.kind === 'echo-overlap' || cue.event.kind === 'mutation-wave' || cue.event.kind === 'mutation-avatar') ? 'alchemy'
        : cue.event.t === 'resist' && cue.event.what === 'Refugio' ? 'cleanse'
        : cue.color && (cue.event.t === 'status' || cue.event.t === 'heal') && cue.atlas ? 'alchemy' : undefined;
      if (kind) {
        // Se elige el recurso al confirmar. Una carga tardía no cambia un contacto ya visible.
        const atlas = !cue.compact && cue.atlas && readyFxAtlas(cue.atlas) ? cue.atlas : undefined;
        const separateArea = isBarbarianArea(atlas);
        const sameContact = (c: Contact): boolean => c.kind === kind && c.at.x === cue.at.x && c.at.y === cue.at.y &&
          (!(separateArea || isBarbarianArea(c.atlas)) || atlas === c.atlas);
        if (!atlas && this.contacts.some((c) => c.time === now && sameContact(c) &&
          (c.atlas === 'archerHit' || c.atlas === 'spectralSlash' || c.atlas === 'doubleSlash' || c.atlas === 'scytheSlash' || c.atlas === 'abyssalImpact' || c.atlas === 'mutatedClaw'))) continue;
        this.contacts = this.contacts.filter((c) => !sameContact(c));
        this.contacts.push({ at: cue.at, time: now, kind, atlas, brace: cue.brace, color: cue.color, from: cue.from });
      }
      if (cue.compact && cue.event.t === 'markAdd' && cue.event.kind === 'node') this.contacts.push({ at: cue.at, time: now, kind: 'node' });
    }
    this.contacts = this.contacts.filter((c) => now - c.time < (c.atlas ? fxAtlasDuration(c.atlas) : c.kind === 'shield' || c.kind === 'burst' ? 240 : 150));
    if (this.contacts.length > 12) this.contacts.splice(0, this.contacts.length - 12);
    if (this.prisonFx.length) this.prisonFx = this.prisonFx.filter((cue) => now - cue.start < prisonFxDuration(cue.event)).slice(-16);
  }

  draw(g: CanvasRenderingContext2D, tile: number, now: number, reduced: boolean, layer: 'ground' | 'upright',
    project: Project, limit = 8, muzzle?: Muzzle, scale = 1, liveOrbs?: ReadonlySet<number>): number {
    g.save();
    let visible = 0;
    for (const queue of this.actors.values()) for (const a of queue) {
      const trace = now - a.release;
      if (layer === 'ground' && a.launch.spell === 'a2_inscripcion' && trace >= 0 && trace < 180) {
        const x = (a.launch.at.x + 0.5) * tile, y = (a.launch.at.y + 0.5) * tile;
        g.strokeStyle = '#ffe2a0'; g.lineWidth = 2;
        g.beginPath(); g.arc(x, y, tile * 0.34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (reduced ? 1 : trace / 180)); g.stroke();
      }
      if (layer === 'ground' && trace >= 0) {
        const { spell, at, from, runeVisual } = a.launch;
        if (spell === 'a2_sobrecarga' && !reduced) for (const cue of a.cues) {
          if (cue.event.t === 'runeContact' && cue.event.kind === 'burst' && now < cue.time) {
            drawRuneDiamond(g, cue.at, tile, tile * 0.28, '#ffe2a0', 0.65);
          }
        }
        if (spell === 'a2_pulso' && trace < 200) {
          const r = tile * (reduced ? 0.7 : 2.3 - 2 * trace / 200);
          drawRuneDiamond(g, at, tile, r, '#b9f5ed');
        }
        if (spell === 'a2_transposicion' && trace < 200) {
          const arrival = reduced || trace >= 80;
          const k = reduced ? 0.5 : arrival ? (trace - 80) / 120 : trace / 80;
          drawRuneDiamond(g, arrival ? at : from!, tile, tile * (arrival ? 0.14 + k * 0.48 : 0.62 - k * 0.48), '#ffe2a0', 1 - k * 0.7);
        }
        if (spell === 'a2_recolocar' && trace < 180) {
          const origin = a.launch.runeVisual?.results[0]?.from;
          const k = reduced ? 0.5 : trace / 180;
          if (origin) drawRuneDiamond(g, origin, tile, tile * (0.35 - k * 0.2), '#ffe2a0', 1 - k);
          drawRuneDiamond(g, at, tile, tile * (0.15 + k * 0.2), '#ffe2a0');
        }
        if ((spell === 'a2_prisma' || runeVisual?.empowered) && trace < 200) {
          drawRuneDiamond(g, at, tile, tile * 0.48, '#e7ffff', reduced ? 0.7 : 1 - trace / 200);
        }
      }
      if (layer === 'upright' && a.shadowJumps.length && trace >= 0 && visible < limit) {
        const painted = new Set<string>();
        for (const jump of a.shadowJumps) {
          const phases = reduced
            ? [{ atlas: 'shadowArrive' as const, at: jump.to, elapsed: now - jump.cue.time }]
            : [{ atlas: 'shadowDepart' as const, at: jump.from, elapsed: trace },
              { atlas: 'shadowArrive' as const, at: jump.to, elapsed: now - jump.cue.time }];
          for (const { atlas, at, elapsed } of phases) {
            const id = atlas + key(at);
            if (painted.has(id) || elapsed < 0 || elapsed >= fxAtlasDuration(atlas) || visible >= limit) continue;
            const p = project(at, 4);
            drawFxAtlas(g, atlas, reduced ? 120 : elapsed, p.x, p.y, scale);
            painted.add(id);
            visible++;
          }
        }
      }
      if (layer === 'upright' && a.fox && trace >= 0 && visible < limit) {
        visible += drawFoxFx(g, a.fox, trace, reduced, project, scale, limit - visible);
      }
      if (layer === 'upright' && a.archery && trace >= 0 && visible < limit) {
        visible += drawArcheryFx(g, a.archery, trace, reduced, project, scale, limit - visible);
      }
      if (layer === 'upright' && a.launch.runeVisual?.drum) {
        const { from, at } = a.launch;
        const returning = a.launch.runeVisual.drum.returned;
        const gesture = returning ? { atlas: 'reload' as const, color: '#f5cb6b' } : drumGesture(a.launch);
        const gestureTime = returning && !reduced ? trace - drumTravel(from!, at) - 65 : trace;
        if (gesture && gestureTime >= 0 && gestureTime < fxAtlasDuration(gesture.atlas) && visible < limit) {
          visible++;
          const p = project(from!, gesture.atlas === 'reload' ? 45 : 8);
          if (!drawFxAtlas(g, gesture.atlas, reduced ? fxAtlasDuration(gesture.atlas) / 3 : gestureTime, p.x, p.y, scale * 0.96)) {
            g.strokeStyle = gesture.color; g.lineWidth = 2;
            g.beginPath(); g.arc(p.x, p.y, 13, 0, Math.PI * 2); g.stroke();
          }
        }
        if (!reduced && a.shots.length && visible < limit) {
          const flight = drumTravel(from!, at);
          const origin = muzzle ? muzzle(from!, at) : project(from!, 45), target = project(at, 43);
          for (const shot of a.shots) {
            const elapsed = trace - shot.delay;
            if (elapsed < 0 || elapsed >= Math.max(fxAtlasDuration('muzzle'), flight) || visible >= limit) continue;
            visible++;
            drawDrumShot(g, shot, elapsed, flight, origin, target, scale, !!a.launch.runeVisual.penetration);
          }
        }
        const powder = a.launch.runeVisual.drum.powder;
        if (powder && !reduced && trace >= 0 && visible < limit) {
          const elapsed = trace - drumTravel(from!, at) - 90;
          if (elapsed >= 0 && elapsed < 240) for (const position of powder) {
            if (visible >= limit) break;
            visible++;
            const p = project(position, 4);
            if (!drawFxAtlas(g, 'heavy', elapsed, p.x, p.y, scale * 0.8)) {
              g.strokeStyle = '#f4be86'; g.lineWidth = 2;
              g.beginPath(); g.arc(p.x, p.y, 6 + elapsed * 0.08, 0, Math.PI * 2); g.stroke();
            }
          }
        }
      }
      if (layer === 'upright' && a.launch.runeVisual?.astral && trace >= 0 && visible < limit) {
        if (a.assets.includes('singularity') && a.launch.spell !== 'o2_fragmentacion' && trace < 480) {
          const p = project(a.launch.at, 6);
          drawFxAtlas(g, 'singularity', reduced ? 240 : trace, p.x, p.y, scale);
          visible++;
        }
        if (a.assets.includes('astralAbsorb') && trace >= 100 && trace < 400 && visible < limit) {
          const p = project(a.launch.at, 32);
          drawFxAtlas(g, 'astralAbsorb', reduced ? 150 : trace - 100, p.x, p.y, scale * 0.9);
          visible++;
        }
        if (!reduced) for (const orb of a.orbs) {
          if (liveOrbs?.has(orb.id) || visible >= limit) continue;
          const i = Math.floor(trace / 52), from = orb.path[i], to = orb.path[i + 1];
          if (!from || !to) continue;
          const k = trace / 52 - i;
          const p = project({ x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }, orb.lift);
          drawFxAtlas(g, 'orbIdle', trace, p.x, p.y, scale * 0.72);
          visible++;
        }
      }
      for (const s of a.strokes) {
        if ((layer === 'upright') !== !!s.lifted) continue;
        const elapsed = now - s.start;
        if (elapsed < 0 || elapsed >= s.duration || visible >= limit) continue;
        visible++;
        const progress = reduced || s.static || a.launch.runeVisual?.mode === 'place' ? 1 : Math.min(1, (elapsed + 16) / s.duration);
        const ground = (p: Pos): Pos => ({ x: (p.x + 0.5) * tile, y: (p.y + 0.5) * tile });
        const from = s.lifted ? project(s.from, 29, Math.sign(s.to.x - s.from.x - s.to.y + s.from.y) * 9) : ground(s.from);
        const to = s.lifted ? project(s.to, 26) : ground(s.to);
        if (s.astral) {
          if (reduced) continue;
          const k = elapsed / s.duration;
          const dx = to.x - from.x, dy = to.y - from.y;
          if (drawFxAtlas(g, 'astralShot', elapsed, from.x + dx * k, from.y + dy * k, scale, Math.atan2(dy, dx))) continue;
        }
        g.strokeStyle = a.launch.runeVisual?.drum ? '#fff1a8' : a.launch.spell === 'a2_bastion' || a.launch.spell === 'a2_ciudadela' ? '#a0e9ef' : '#ffe2a0';
        g.lineWidth = (s.lifted ? 3 : 2) + Number(!!a.launch.runeVisual?.penetration);
        if (a.launch.runeVisual?.penetration) g.setLineDash([7, 2]);
        g.beginPath(); g.moveTo(from.x, from.y); g.lineTo(from.x + (to.x - from.x) * progress, from.y + (to.y - from.y) * progress); g.stroke();
        g.setLineDash([]);
      }
    }
    if (layer === 'ground') for (const c of this.contacts) {
      if (c.kind === 'fade') drawSealCell(g, c.at, tile, reduced ? 0.45 : Math.max(0, 1 - (now - c.time) / 150));
      if (c.kind === 'burst' || c.kind === 'seal') drawRuneDiamond(g, c.at, tile, tile * 0.46, '#ffe2a0', reduced ? 0.7 : Math.max(0, 1 - (now - c.time) / 240));
      if (c.kind === 'node') {
        g.strokeStyle = '#ffe2a0'; g.lineWidth = 2;
        g.strokeRect((c.at.x + 0.18) * tile, (c.at.y + 0.18) * tile, tile * 0.64, tile * 0.64);
      }
    }
    if (layer === 'upright') for (const { event, start } of this.prisonFx) {
      if (visible >= limit) break;
      if (paintPrisonFx(g, event, now - start, reduced, project, scale)) visible++;
    }
    g.restore();
    return visible;
  }

  standingContacts(depth: (p: Pos) => number): Contact[] {
    return this.contacts.filter((c) => c.kind !== 'node' && c.kind !== 'fade').sort((a, b) => depth(a.at) - depth(b.at));
  }

  drawContact(g: CanvasRenderingContext2D, c: Contact, now: number, reduced: boolean, project: Project, scale: number): void {
    g.save();
    const grounded = c.atlas === 'foxFire' || c.atlas === 'archerTrapTrigger' || c.atlas === 'abyssalImpact' || isBarbarianArea(c.atlas);
    const trap = c.atlas === 'archerTrapTrigger';
    const lift = trap ? 7.2 : grounded || c.atlas === 'shadowBurst' || c.kind === 'burst' || c.atlas === 'supernova'
      || (c.atlas === 'shield' && !reduced) ? 4 : c.color && c.atlas ? 20 : 26;
    const { x, y } = project(c.at, lift);
    const slash = c.atlas === 'spectralSlash' || c.atlas === 'doubleSlash' || c.atlas === 'mutatedClaw' || c.atlas === 'scytheSlash';
    const origin = slash && c.from ? project(c.from, 20) : undefined;
    const angle = origin ? Math.atan2(y - origin.y, x - origin.x) : 0;
    const painted = !!c.atlas && (!reduced || !!c.color) &&
      drawFxAtlas(g, c.atlas, reduced ? fxAtlasDuration(c.atlas) / 3 : now - c.time, x, y, scale * (trap ? 0.64 : c.atlas === 'foxFire' ? 0.73 : grounded ? 1 : c.color ? 1.16 : 1), angle);
    if (!painted || c.brace) {
      const k = reduced ? 0 : (now - c.time) / (c.kind === 'shield' ? 240 : 150);
      g.strokeStyle = c.color ?? (c.kind === 'shield' ? '#a0e9ef' : '#fff0bb'); g.globalAlpha = 1 - k * 0.65; g.lineWidth = 2.5;
      g.beginPath();
      if (c.kind === 'shield') {
        const top = c.brace && c.atlas ? y - 35 : y - 12;
        g.moveTo(x - 14, top);
        if (c.brace) {
          for (const dx of [-14, -3, 8]) { g.lineTo(x + dx, top - 5); g.lineTo(x + dx + 6, top - 5); g.lineTo(x + dx + 6, top); }
        }
        g.lineTo(x + 14, top); g.lineTo(x + 11, y + 8);
        g.lineTo(x, y + 17); g.lineTo(x - 11, y + 8); g.closePath();
      } else if (c.kind === 'cleanse') {
        g.moveTo(x - 10, y); g.lineTo(x - 3, y + 7); g.lineTo(x + 10, y - 8);
      } else {
        const r = 7 + k * 12;
        g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r);
        g.moveTo(x - r * 0.65, y - r * 0.65); g.lineTo(x + r * 0.65, y + r * 0.65);
      }
      g.stroke();
    }
    g.restore();
  }
}

function drawRuneDiamond(g: CanvasRenderingContext2D, at: Pos, tile: number, r: number, color: string, alpha = 1): void {
  const x = (at.x + 0.5) * tile, y = (at.y + 0.5) * tile;
  g.save();
  g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = 2;
  g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.stroke();
  g.restore();
}

/** Trama de suelo compartida por el sello del snapshot y su apagado. */
export function drawSealCell(g: CanvasRenderingContext2D, at: Pos, tile: number, alpha = 1): void {
  const x = at.x * tile, y = at.y * tile;
  g.save();
  g.globalAlpha = alpha;
  g.fillStyle = 'rgba(133,218,222,.16)'; g.fillRect(x + 4, y + 4, tile - 8, tile - 8);
  g.strokeStyle = '#a5dcdd'; g.lineWidth = 1.5; g.setLineDash([5, 4]);
  g.strokeRect(x + 4, y + 4, tile - 8, tile - 8);
  g.beginPath(); g.moveTo(x + 9, y + tile - 9); g.lineTo(x + tile - 9, y + 9); g.stroke();
  g.restore();
}
