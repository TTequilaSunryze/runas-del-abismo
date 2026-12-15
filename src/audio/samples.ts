// AUDIO.DEMO.01: muestras de efectos (public/sounds), por slot. Solo presentación: no lee ni cambia el estado del juego.
// Un slot sin archivos, o que aún no ha cargado, devuelve false y sfx.ts usa el efecto sintetizado de siempre.

/** Slots del primer lote (docs/audio/SONIDO_DEMO_01.md). Son IDs estables: el manifiesto los usa como clave. */
export const SAMPLE_SLOTS = [
  'ui_click', 'my_turn', 'move_step', 'cast_arcane', 'cast_rune', 'melee_hit', 'critical_hit', 'heal', 'shield',
  'death', 'explosion', 'teleport', 'trap', 'summon', 'boss_enter', 'boss_phase', 'victory', 'defeat',
] as const;
export type SampleSlot = (typeof SAMPLE_SLOTS)[number];

interface ManifestFile {
  /** nombre dentro de public/sounds */
  file: string;
  /** ms hasta el golpe principal: se empieza a leer ahí para que el impacto caiga en su momento */
  syncMs?: number;
}
interface ManifestSlot {
  /** ganancia del slot (0 a 1) */
  volume: number;
  /** variantes: se alternan sin repetir la misma seguida */
  files: ManifestFile[];
}
interface Manifest {
  version: 1;
  slots: Partial<Record<SampleSlot, ManifestSlot>>;
}
interface Clip { buffer: AudioBuffer; offset: number }
interface Bank { volume: number; clips: Clip[]; last: number; lastAt: number }

/** Separación mínima entre dos disparos del mismo slot: un golpe en área no apila diez copias. */
const MIN_GAP_S = 0.07;

const banks = new Map<SampleSlot, Bank>();
const active = new Set<AudioBufferSourceNode>();
let requested = false;

/** Carga las muestras una sola vez, tras la primera interacción. Un archivo que falle no afecta a los demás. */
export async function loadSamples(ctx: AudioContext): Promise<void> {
  if (requested) return;
  requested = true;
  const base = `${import.meta.env.BASE_URL}sounds/`;
  try {
    const res = await fetch(`${base}manifest.json`);
    if (!res.ok) return;
    const manifest = (await res.json()) as Manifest;
    if (manifest.version !== 1) return;
    await Promise.all(SAMPLE_SLOTS.map(async (slot) => {
      const def = manifest.slots[slot];
      if (!def?.files.length) return;
      const clips = (await Promise.all(def.files.map((f) => loadClip(ctx, base, f)))).filter((c): c is Clip => c !== null);
      if (clips.length) banks.set(slot, { volume: Math.max(0, Math.min(1, def.volume)), clips, last: -1, lastAt: -Infinity });
    }));
  } catch { /* sin manifiesto o sin red: sigue el sonido sintetizado */ }
}

async function loadClip(ctx: AudioContext, base: string, f: ManifestFile): Promise<Clip | null> {
  try {
    const res = await fetch(base + encodeURIComponent(f.file));
    if (!res.ok) return null;
    const buffer = await ctx.decodeAudioData(await res.arrayBuffer());
    const offset = Math.max(0, (f.syncMs ?? 0) / 1000);
    return { buffer, offset: offset < buffer.duration ? offset : 0 };
  } catch { return null; }
}

/**
 * Hace sonar una muestra del slot dentro de `delay` segundos.
 * @returns true si el slot tiene muestra (suene o se omita por ráfaga); false si hay que usar el efecto sintetizado.
 */
export function playSample(ctx: AudioContext, slot: SampleSlot, delay = 0): boolean {
  const bank = banks.get(slot);
  if (!bank) return false;
  const at = ctx.currentTime + delay;
  if (Math.abs(at - bank.lastAt) < MIN_GAP_S) return true;
  bank.lastAt = at;
  // Azar solo sonoro: nunca usa el generador con semilla del motor
  const n = bank.clips.length;
  const i = n === 1 ? 0 : bank.last < 0 ? Math.floor(Math.random() * n) : (bank.last + 1 + Math.floor(Math.random() * (n - 1))) % n;
  bank.last = i;
  const clip = bank.clips[i]!;
  const src = ctx.createBufferSource(), gain = ctx.createGain();
  src.buffer = clip.buffer;
  gain.gain.value = bank.volume;
  src.connect(gain).connect(ctx.destination);
  active.add(src);
  src.onended = () => { active.delete(src); gain.disconnect(); };
  src.start(at, clip.offset);
  return true;
}

/** Corta lo que esté sonando (al silenciar el juego). */
export function stopSamples(): void {
  for (const src of active) src.stop();
  active.clear();
}
