import { REGIONS, mutationLevel } from '../core/combat/metamorphosis';
import { type GameEvent, type MutationRegion, type Unit } from '../core/state';
import { type FxAtlas, preloadFxAtlas } from './fxAtlas';

export const MUTATION_ATLASES: Readonly<Record<MutationRegion, FxAtlas>> = {
  brazos: 'mutationArms', piernas: 'mutationLegs', torso: 'mutationTorso', corazon: 'mutationHeart',
};

export function warmBarbarianFx(): void {
  for (const atlas of [...Object.values(MUTATION_ATLASES), 'abyssalImpact', 'mutatedClaw', 'shockwave',
    'metamorphosis', 'corruptedRegeneration', 'shield', 'heal'] as const) preloadFxAtlas(atlas);
}

type Launch = Extract<GameEvent, { t: 'cast' }>;
export const isBarbarianArea = (atlas?: FxAtlas): boolean =>
  atlas === 'shockwave' || atlas === 'metamorphosis' || atlas === 'corruptedRegeneration';

/** Solo se asigna una lámina a una consecuencia confirmada de la acción. */
export function barbarianContact(cast: Launch, event: GameEvent): FxAtlas | undefined {
  const visual = cast.runeVisual?.mutation;
  if (!visual) return;
  if (event.t === 'markAdd') {
    if (event.kind === 'mutation-wave') return 'shockwave';
    if (event.kind === 'mutation-avatar') return 'metamorphosis';
  }
  if (event.t === 'heal' && event.amount > 0) return event.mutationRegen ? 'corruptedRegeneration' : 'heal';
  if (event.t === 'shield' && (cast.spell === 'b2_espinas' || cast.spell === 'b2_rugido')) return 'shield';
  if (event.t !== 'damage' || event.amount + event.absorbed <= 0) return;
  if (event.source === 'represalia abisal' || event.source === 'hambre insaciable') return 'mutatedClaw';
  if (event.source === 'devoradora') return visual.claws ? 'mutatedClaw' : 'abyssalImpact';
  if (event.source !== cast.spell || cast.spell === 'b2_salto' || cast.spell === 'b2_catastrofe') return;
  return visual.claws && (cast.spell === 'b2_desgarrar' || cast.spell === 'b2_mandibula') ? 'mutatedClaw' : 'abyssalImpact';
}

const ANATOMY = {
  brazos: { x: 2, y: 82, scale: 1.05 },
  piernas: { x: 0, y: 15, scale: 1.03 },
  torso: { x: 0, y: 104, scale: 0.94 },
  corazon: { x: 10, y: 111, scale: 0.76 },
} satisfies Record<MutationRegion, { x: number; y: number; scale: number }>;

// Desfases del cuerpo medidos desde el pivote de la rejilla, en su orientación canónica.
const BODY_X = [[0, 1, 0, 0], [1, 5, 6, 2], [15, 13, 10, 4], [12, 8, 3, 0]];
const BODY_Y = [[0, 4, 0, 0], [0, 3, 2, 0], [0, 3, -6, -7], [-6, -2, -15, 0]];

export function mutationAnchor(region: MutationRegion, row: number, col: number) {
  const anchor = ANATOMY[region];
  return { ...anchor, x: anchor.x + (BODY_X[row]?.[col] ?? 0),
    y: anchor.y + (region === 'piernas' ? 0 : BODY_Y[row]?.[col] ?? 0) };
}

const BADGES = { brazos: 'B', piernas: 'P', torso: 'T', corazon: 'C' } as const;

export function drawMutationIndicators(g: CanvasRenderingContext2D, unit: Unit, x: number, y: number): void {
  const state = unit.metamorphosis;
  if (!state) return;
  const active = REGIONS.filter((region) => mutationLevel(unit, region) > 0);
  if (!active.length && !state.blood && !state.thorns) return;
  const labels = active.map((region) => ({
    text: BADGES[region] + (mutationLevel(unit, region) === 2 ? '²' : ''), color: '#ffc7a6',
  }));
  if (state.blood) labels.push({ text: '✦', color: '#f48da6' });
  if (state.thorns) labels.push({ text: '▲', color: '#e7cfb2' });
  g.font = 'bold 9px ui-monospace, monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const width = labels.length * 15 + 2;
  const origin = Math.round(x - width / 2), top = Math.round(y - 5);
  g.fillStyle = '#21141e';
  g.fillRect(origin, top, width, 11);
  g.strokeStyle = active.length === REGIONS.length ? '#f18a65' : '#86506b';
  g.lineWidth = 1;
  g.strokeRect(origin + 0.5, top + 0.5, width - 1, 10);
  labels.forEach(({ color, text }, i) => {
    g.fillStyle = color;
    g.fillText(text, origin + 9 + i * 15, top + 6);
  });
}
