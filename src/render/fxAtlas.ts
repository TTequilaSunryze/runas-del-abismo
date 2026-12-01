/** Registro compartido de láminas. Cada archivo se pide solo cuando aparece su primer uso. */
const strip = (file: string, size = 128, x = 64, y = 96, ms = 40, frames = 6, rows = 1, height = size) =>
  ({ file, size, x, y, ms, frames, rows, height });

const ATLAS = {
  foxFlame: strip('zorro_spirit_flame', 64, 32, 32),
  foxFire: strip('zorro_spectral_fire', 128, 64, 96, 50),
  foxSpirit: strip('zorro_spirit_fox', 96, 48, 48, 60, 8),
  foxTransmutation: strip('zorro_transmutation', 128, 64, 64, 60),
  foxDepart: strip('zorro_illusion_depart'),
  foxArrive: strip('zorro_illusion_arrive'),
  foxInferno: strip('zorro_spiritual_inferno', 192, 96, 144, 60, 8),
  foxPaths: strip('zorro_nine_paths', 192, 96, 144, 80, 8),
  archerArrow: strip('arquero_arrow_projectile', 64, 32, 32, 40, 4),
  archerPiercing: strip('arquero_piercing_arrow', 128, 64, 32, 40, 4, 1, 64),
  archerRicochet: strip('arquero_ricochet', 64, 32, 32, 30),
  archerFork: strip('arquero_fragmentation', 128, 64, 64),
  archerHit: strip('arquero_kinetic_impact', 128, 64, 64),
  archerTrap: strip('arquero_trap_idle', 96, 48, 80, 200, 4),
  archerTrapTrigger: strip('arquero_trap_trigger', 96, 48, 80, 50),
  archerRain: strip('arquero_arrow_rain', 192, 96, 144, 60, 8),
  prisonSouls: strip('carcelero_souls', 64, 32, 32, 200, 4, 3),
  soulCapture: strip('carcelero_soul_capture', 128, 64, 64, 60),
  soulRelease: strip('carcelero_soul_release', 128, 64, 64, 50),
  spectralChain: strip('carcelero_spectral_chain', 64, 32, 32, 68, 4),
  scytheSlash: strip('carcelero_scythe_slash', 128, 64, 64, 50),
  spiritualCondemnation: strip('carcelero_spiritual_condemnation', 128, 64, 96, 70),
  exorcism: strip('carcelero_exorcism', 192, 96, 144, 60, 8),
  spectralProcession: strip('carcelero_spectral_procession', 128, 64, 64, 34, 8),
  abyssalImpact: strip('barbaro_abyssal_impact', 128, 64, 96, 50),
  mutatedClaw: strip('barbaro_mutated_claw', 128, 64, 64),
  shockwave: strip('barbaro_shockwave', 192, 96, 96, 60),
  mutationArms: strip('barbaro_mutation_arms', 96, 48, 48, 70),
  mutationLegs: strip('barbaro_mutation_legs', 96, 48, 80, 70),
  mutationTorso: strip('barbaro_mutation_torso', 128, 64, 64, 70),
  mutationHeart: strip('barbaro_mutation_heart', 96, 48, 48, 80),
  metamorphosis: strip('barbaro_metamorphosis', 192, 96, 144, 80, 8),
  corruptedRegeneration: strip('barbaro_corrupted_regeneration', 128, 64, 96, 60),
  spectralSlash: strip('acechador_spectral_slash', 128, 64, 64, 30),
  doubleSlash: strip('acechador_double_slash', 128, 64, 64),
  shadowDepart: strip('acechador_teleport_depart'),
  shadowArrive: strip('acechador_teleport_arrive'),
  shadowBurst: strip('acechador_shadow_burst', 192, 96, 144, 50, 8),
  orbIdle: strip('tejedora_orb_idle', 96, 48, 48, 120),
  orbSummon: strip('tejedora_orb_summon', 96, 48, 48, 60),
  orbCollision: strip('tejedora_orb_collision', 128, 64, 64, 40),
  astralShot: strip('tejedora_astral_projectile', 64, 32, 32, 43, 4),
  singularity: strip('tejedora_singularity', 128, 64, 96, 60, 8),
  supernova: strip('tejedora_supernova', 192, 96, 144, 60, 8),
  astralAbsorb: strip('tejedora_astral_absorb', 96, 48, 48, 50),
  impact: strip('arquitecto_impact', 64, 32, 32, 40, 5),
  shield: strip('arquitecto_shield', 96, 48, 80, 60, 4),
  burst: strip('arquitecto_burst'),
  muzzle: strip('pistolero_muzzle', 64, 16, 32, 35),
  projectiles: strip('pistolero_projectiles', 64, 32, 32, 48, 4, 3),
  reload: strip('pistolero_reload', 96, 48, 48, 58),
  thermal: strip('pistolero_fusion_fire_ice'),
  firestorm: strip('pistolero_fusion_fire_lightning'),
  conductive: strip('pistolero_fusion_ice_lightning'),
  cataclysm: strip('pistolero_fusion_pure'),
  slash: strip('vfx_physical_slash'),
  heavy: strip('vfx_heavy_impact'),
  heal: strip('vfx_heal'),
  fire: strip('vfx_fire_burst'),
  ice: strip('vfx_ice_burst'),
  abyss: strip('vfx_abyssal_burst'),
  lightning: strip('vfx_lightning_hit'),
  poison: strip('vfx_poison_burst'),
  buff: strip('vfx_buff'),
} as const;

export type FxAtlas = keyof typeof ATLAS;
const images = new Map<string, { img: HTMLImageElement; deadline: number }>();

/** Una respuesta lenta deja esperar a la presentación. Una descarga fallida o caducada permite el respaldo. */
export function pendingFxAtlas(kind: FxAtlas, now: number): boolean {
  const request = images.get(ATLAS[kind].file);
  return !!request && !request.img.complete && now < request.deadline;
}

export function preloadFxAtlas(kind: FxAtlas): void {
  const { file } = ATLAS[kind];
  if (images.has(file) || typeof Image === 'undefined') return;
  const img = new Image();
  images.set(file, { img, deadline: performance.now() + 3000 });
  img.src = `${import.meta.env.BASE_URL}iso/fx/${file}.png`;
}

export function readyFxAtlas(kind: FxAtlas): boolean {
  const { file, size, height, frames, rows } = ATLAS[kind], img = images.get(file)?.img;
  return !!img?.complete && img.naturalWidth === size * frames && img.naturalHeight === height * rows;
}

export function fxAtlasDuration(kind: FxAtlas): number {
  return ATLAS[kind].frames * ATLAS[kind].ms;
}

/** Dibuja el fotograma sobre su pivote, conservando el píxel y la orientación en pantalla. */
export function drawFxAtlas(g: CanvasRenderingContext2D, kind: FxAtlas, elapsed: number,
  cx: number, cy: number, scale: number, angle = 0, row = 0, flip = false): boolean {
  const { file, size, height, frames, x, y, ms } = ATLAS[kind];
  const img = images.get(file)?.img;
  if (!img || !readyFxAtlas(kind) || elapsed < 0) return false;
  const frame = Math.floor(elapsed / ms);
  if (frame >= frames && kind !== 'projectiles' && kind !== 'orbIdle' && kind !== 'astralShot' &&
    kind !== 'prisonSouls' && kind !== 'spectralChain' && kind !== 'spectralProcession' &&
    kind !== 'archerArrow' && kind !== 'archerPiercing' && kind !== 'archerTrap' &&
    kind !== 'foxFlame' && kind !== 'foxSpirit') return false;
  const side = Math.max(1, Math.round(size * scale));
  g.save();
  g.imageSmoothingEnabled = false;
  g.translate(Math.round(cx), Math.round(cy));
  if (angle) g.rotate(angle);
  if (flip) g.scale(-1, 1);
  g.drawImage(img, (frame % frames) * size, row * height, size, height,
    Math.round(-x * side / size), Math.round(-y * side / size), side, Math.max(1, Math.round(height * side / size)));
  g.restore();
  return true;
}
