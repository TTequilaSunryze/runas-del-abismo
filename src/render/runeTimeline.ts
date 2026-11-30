import { key, type GameEvent, type Pos, type RuneCastVisual } from '../core/state';
import { drawRuneAtlas, preloadRuneAtlas, readyRuneAtlas, runeAtlasDuration, type RuneAtlas } from './runeAtlas';

type Launch = Extract<GameEvent, { t: 'cast' }>;
type Link = RuneCastVisual['links'][number];
interface Stroke { from: Pos; to: Pos; start: number; duration: number; lifted?: boolean; static?: boolean }
interface Cue { event: GameEvent; at: Pos; time: number; compact?: boolean; atlas?: RuneAtlas }
interface Contact { at: Pos; time: number; kind: 'shield' | 'hit' | 'node'; atlas?: RuneAtlas }
type Project = (p: Pos, lift: number, offset?: number) => Pos;
interface Action {
  launch: Launch;
  start: number;
  ready: number;
  release: number;
  end: number;
  started: boolean;
  released: boolean;
  strokes: Stroke[];
  cues: Cue[];
}

const RECIPES: Record<string, { signal: number; tail: number }> = {
  a2_inscripcion: { signal: 340, tail: 400 },
  a2_lanza: { signal: 170, tail: 120 },
  a2_bastion: { signal: 170, tail: 240 },
};

export function runeEventIndices(events: GameEvent[]): Set<number> {
  const indices = new Set<number>();
  events.forEach((event, i) => {
    if (event.t === 'shield' && event.step) indices.add(i);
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

  get busy(): boolean { return this.actors.size > 0 || this.compacted.length > 0 || this.steps.length > 0 || this.contacts.length > 0; }

  clear(): void {
    this.actors.clear();
    this.compacted.length = 0;
    this.contacts.length = 0;
    this.steps.length = 0;
  }

  cursor(actor: number): number { return this.actors.get(actor)?.at(-1)?.end ?? 0; }

  enqueue(launch: Launch, events: GameEvent[], index: number, now: number, ready: number, reduced: boolean): Cue[] {
    const visual = launch.runeVisual!, recipe = RECIPES[launch.spell]!;
    const queue = this.actors.get(launch.unit) ?? [];
    const previous = queue[queue.length - 1];
    const compact = queue.length >= 2 || (previous?.end ?? 0) > now + 900;
    if (compact) {
      const old = queue.shift()!;
      this.compacted.push(...old.cues);
      // Adelanta la confirmación en el siguiente cuadro y libera el gesto más antiguo.
      for (const cue of old.cues) { cue.time = now; cue.compact = true; }
      const next = queue[0];
      if (next && !next.started && next.start > now) {
        const advance = Math.max(0, next.start - Math.max(now, next.ready));
        next.start -= advance;
        next.release -= advance;
        next.end -= advance;
        for (const stroke of next.strokes) stroke.start -= advance;
        for (const cue of next.cues) cue.time -= advance;
      }
    }
    const start = Math.min(now + 900, Math.max(now, ready, queue[queue.length - 1]?.end ?? 0));
    const release = start + (reduced ? 0 : recipe.signal);
    const traversal = visual.mode === 'network' ? network(visual.links, visual.node!, launch.at, release) : undefined;
    const strokes = traversal?.strokes ?? [];
    const from = launch.from!;
    if (visual.mode === 'direct' && key(from) !== key(launch.at)) {
      strokes.push({ from, to: launch.at, start: release, duration: 120, lifted: true, static: launch.spell === 'a2_bastion' });
    } else if (visual.mode === 'place') {
      for (const link of visual.links) strokes.push({
        from: link.a === visual.node ? link.from : link.to,
        to: link.a === visual.node ? link.to : link.from,
        start: release + 180, duration: 220,
      });
    }
    const cues: Cue[] = [];
    for (const result of visual.results) {
      const event = events[index + result.index];
      if (!event) continue;
      const arrival = traversal?.arrivals.get(key(result.from ?? result.at));
      const directTravel = launch.spell === 'a2_lanza' && visual.mode === 'direct' ? 120 : 0;
      const time = reduced ? release : (arrival ?? release + directTravel) + (result.echo ? 100 : 0);
      const atlas = launch.spell === 'a2_lanza' && event.t === 'damage' ? 'impact'
        : launch.spell === 'a2_bastion' && event.t === 'shield' ? 'shield' : undefined;
      if (atlas && !reduced) preloadRuneAtlas(atlas);
      cues.push({ event, at: result.at, time, atlas: reduced ? undefined : atlas });
    }
    cues.sort((a, b) => a.time - b.time);
    // El siguiente gesto puede empezar al terminar el trazo o al confirmar el último receptor.
    const lastStroke = strokes.reduce((last, s) => Math.max(last, s.start + s.duration), release);
    if (reduced) for (const s of strokes) { s.start = release; s.duration = 150; }
    const end = reduced ? release : Math.max(release + (visual.mode === 'place' ? 180 : 120),
      cues[cues.length - 1]?.time ?? release, visual.mode === 'network' ? lastStroke : release);
    queue.push({ launch, start, ready, release, end, started: false, released: false, strokes, cues: cues.slice() });
    this.actors.set(launch.unit, queue);
    return cues;
  }

  step(event: GameEvent, at: Pos, time: number): Cue {
    const cue = { event, at, time };
    this.steps.push(cue);
    return cue;
  }

  update(now: number, pose: (launch: Launch, start: number, duration: number) => void,
    sound: (launch: Launch) => void, impact: (cue: Cue, now: number) => void): void {
    const due = this.compacted.splice(0);
    if (this.steps.length) {
      for (const cue of this.steps) if (cue.time <= now) due.push(cue);
      this.steps = this.steps.filter((cue) => cue.time > now);
    }
    for (const [id, queue] of this.actors) {
      for (const action of queue) {
        if (!action.started && now >= action.start) {
          action.started = true;
          if (now <= action.end) pose(action.launch, action.start, action.end - action.start);
        }
        if (!action.released && now >= action.release) {
          action.released = true;
          if (now - action.release < 180) sound(action.launch);
        }
        while (action.cues[0] && action.cues[0].time <= now) due.push(action.cues.shift()!);
      }
      const remaining = queue.filter((a) => now < Math.max(a.end, a.release + RECIPES[a.launch.spell]!.tail,
        ...a.strokes.map((s) => s.start + s.duration)) || a.cues.length);
      if (remaining.length) this.actors.set(id, remaining);
      else this.actors.delete(id);
    }
    due.sort((a, b) => a.time - b.time);
    for (const cue of due) {
      if (now - cue.time >= 240) continue;
      impact(cue, now);
      const kind = cue.event.t === 'damage' && (cue.event.amount > 0 || cue.event.absorbed > 0) ? 'hit'
        : cue.event.t === 'shield' && cue.event.amount > 0 ? 'shield' : undefined;
      if (kind) {
        // Se elige el recurso al confirmar. Una carga tardía no cambia un contacto ya visible.
        const atlas = !cue.compact && cue.atlas && readyRuneAtlas(cue.atlas) ? cue.atlas : undefined;
        this.contacts = this.contacts.filter((c) => c.kind !== kind || c.at.x !== cue.at.x || c.at.y !== cue.at.y);
        this.contacts.push({ at: cue.at, time: now, kind, atlas });
      }
      if (cue.compact && cue.event.t === 'markAdd' && cue.event.kind === 'node') this.contacts.push({ at: cue.at, time: now, kind: 'node' });
    }
    this.contacts = this.contacts.filter((c) => now - c.time < (c.atlas ? runeAtlasDuration(c.atlas) : c.kind === 'shield' ? 240 : 150));
    if (this.contacts.length > 12) this.contacts.splice(0, this.contacts.length - 12);
  }

  draw(g: CanvasRenderingContext2D, tile: number, now: number, reduced: boolean, layer: 'ground' | 'upright',
    project: Project, limit = 8): number {
    g.save();
    let visible = 0;
    for (const queue of this.actors.values()) for (const a of queue) {
      const trace = now - a.release;
      if (layer === 'ground' && a.launch.spell === 'a2_inscripcion' && trace >= 0 && trace < 180) {
        const x = (a.launch.at.x + 0.5) * tile, y = (a.launch.at.y + 0.5) * tile;
        g.strokeStyle = '#ffe2a0'; g.lineWidth = 2;
        g.beginPath(); g.arc(x, y, tile * 0.34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (reduced ? 1 : trace / 180)); g.stroke();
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
        g.strokeStyle = a.launch.spell === 'a2_bastion' ? '#a0e9ef' : '#ffe2a0';
        g.lineWidth = s.lifted ? 3 : 2;
        g.beginPath(); g.moveTo(from.x, from.y); g.lineTo(from.x + (to.x - from.x) * progress, from.y + (to.y - from.y) * progress); g.stroke();
      }
    }
    if (layer === 'ground') for (const c of this.contacts) {
      if (c.kind === 'node') {
        g.strokeStyle = '#ffe2a0'; g.lineWidth = 2;
        g.strokeRect((c.at.x + 0.18) * tile, (c.at.y + 0.18) * tile, tile * 0.64, tile * 0.64);
      }
    }
    g.restore();
    return visible;
  }

  standingContacts(depth: (p: Pos) => number): Contact[] {
    return this.contacts.filter((c) => c.kind !== 'node').sort((a, b) => depth(a.at) - depth(b.at));
  }

  drawContact(g: CanvasRenderingContext2D, c: Contact, now: number, reduced: boolean, project: Project, scale: number): void {
    g.save();
    const { x, y } = project(c.at, c.atlas === 'shield' && !reduced ? 4 : 26);
    if (c.atlas && !reduced) {
      drawRuneAtlas(g, c.atlas, now - c.time, x, y, scale);
    } else {
      const k = reduced ? 0 : (now - c.time) / (c.kind === 'shield' ? 240 : 150);
      g.strokeStyle = c.kind === 'shield' ? '#a0e9ef' : '#fff0bb'; g.globalAlpha = 1 - k * 0.65; g.lineWidth = 2.5;
      g.beginPath();
      if (c.kind === 'shield') {
        g.moveTo(x - 14, y - 12); g.lineTo(x + 14, y - 12); g.lineTo(x + 11, y + 8);
        g.lineTo(x, y + 17); g.lineTo(x - 11, y + 8); g.closePath();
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
