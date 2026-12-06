// Sistema Rúnico 2.0 en la expedición: ofertas de runas compatibles y su aplicación a una habilidad.
// Las ofertas usan el azar propio de las runas (runeBox): son reproducibles y no cambian mapas, botín ni combates.
// Todo se valida aquí (lo llama metaAction en el anfitrión): la interfaz solo propone.
import { pick, rand, type RngBox } from '../core/rng';
import type { SpellDef } from '../core/classes/spells';
import { RUNE2_LIST, RUNES2, placeProblem, skillRuneIds, type Rarity2, type Rune2Def, type RuneCategory, type SkillRunes } from '../core/runes2';
import type { RuneOffer, RuneSource } from './runeLoot';

/** Lo que necesita un héroe del 2.0 (subconjunto de HeroSave). */
export interface Rune2Holder { cls: string; skillRunes?: Record<string, SkillRunes>; runeOffers?: RuneOffer[]; gold: number }
/** Una habilidad permanente del héroe, con sus mejoras ya aplicadas (sobre la que se comprueba la compatibilidad). */
export interface SkillView { id: string; def: SpellDef }

const RARITIES: Rarity2[] = ['common', 'rare', 'legendary'];
/** Pesos de rareza (común, rara, legendaria) por fuente. */
export const RARITY2_WEIGHTS: Record<RuneSource, [number, number, number]> = {
  start: [1, 0, 0], combat: [50, 30, 20], chest: [55, 38, 7], event: [55, 38, 7], shop: [55, 40, 5], shrine: [30, 55, 15],
  elite: [15, 65, 20], boss: [0, 55, 45], final: [0, 20, 80],
};
/** Reparto objetivo por categoría; si una no tiene candidatas, su peso se reparte entre las demás. */
export const CATEGORY_WEIGHTS: Record<RuneCategory, number> = { exclusive: 50, specialized: 30, universal: 20 };
/** Opciones por oferta. */
export const OFFER2_SIZE = 3;
/** Oro por rechazar una recompensa de runa completa. */
export const rejectGold = (zone: number): number => 10 + 5 * zone;

/** ¿Se puede engarzar la runa ahora en alguna habilidad del héroe? (sin repetir id, sin choques ni runas anuladas) */
export function fitsSkills(h: Pick<Rune2Holder, 'cls' | 'skillRunes'>, skills: readonly SkillView[], r: Rune2Def): boolean {
  return skills.some((sk) => !placeProblem(r, sk.def, h.cls, h.skillRunes?.[sk.id]));
}
/** Habilidades del héroe en las que puede ir la runa (para el Grimorio y la elección de la recompensa). */
export function compatibleSkills(h: Pick<Rune2Holder, 'cls' | 'skillRunes'>, skills: readonly SkillView[], r: Rune2Def): SkillView[] {
  return skills.filter((sk) => !placeProblem(r, sk.def, h.cls, h.skillRunes?.[sk.id]));
}

function weighted<T extends string>(box: RngBox, entries: Array<[T, number]>): T | null {
  const total = entries.reduce((a, [, w]) => a + w, 0);
  if (total <= 0) return null;
  let x = rand(box) * total;
  for (const [k, w] of entries) { x -= w; if (x < 0) return k; }
  return entries.at(-1)![0];
}

/**
 * Oferta de hasta tres runas distintas y compatibles con las habilidades que el héroe tiene ahora. Categoría por pesos
 * (con al menos una exclusiva si hay alguna candidata) y rareza por la fuente; si falta una rareza, la más cercana.
 * Si no hay tres válidas, ofrece las que haya (nunca opciones incompatibles).
 */
export function makeOffer2(box: RngBox, h: Pick<Rune2Holder, 'cls' | 'skillRunes'>, skills: readonly SkillView[], src: RuneSource, opts: { zone?: number; min?: Rarity2; size?: number; exclude?: string[] } = {}): RuneOffer {
  const size = opts.size ?? (src === 'shop' ? 1 : OFFER2_SIZE);
  let pool = RUNE2_LIST.filter((r) => !r.hidden && !(opts.exclude ?? []).includes(r.id) && fitsSkills(h, skills, r));
  if (src === 'start') pool = pool.filter((r) => r.rarity === 'common');
  else if (pool.some((r) => RARITY2_WEIGHTS[src][RARITIES.indexOf(r.rarity)]! > 0)) {
    pool = pool.filter((r) => RARITY2_WEIGHTS[src][RARITIES.indexOf(r.rarity)]! > 0);
  }
  const minIdx = opts.min ? RARITIES.indexOf(opts.min) : 0;
  if (pool.some((r) => RARITIES.indexOf(r.rarity) >= minIdx)) pool = pool.filter((r) => RARITIES.indexOf(r.rarity) >= minIdx);
  const out: string[] = [];
  const zone = opts.zone ?? 0;
  for (let i = 0; i < size && pool.length; i++) {
    const cats = (Object.keys(CATEGORY_WEIGHTS) as RuneCategory[]).filter((c) => pool.some((r) => r.category === c));
    const cat = i === 0 && cats.includes('exclusive') ? 'exclusive' : weighted(box, cats.map((c) => [c, CATEGORY_WEIGHTS[c]]))!;
    const inCat = pool.filter((r) => r.category === cat);
    const w = [...RARITY2_WEIGHTS[src]];
    if (src !== 'start' && src !== 'final') { w[1] = w[1]! * (1 + 0.2 * zone); w[2] = w[2]! * (1 + 0.35 * zone); }
    let rar = weighted(box, RARITIES.map((r, k) => [r, k < minIdx ? 0 : w[k]!])) ?? RARITIES[minIdx]!;
    // la rareza que haya más cerca si no queda de la elegida
    for (let d = 0; d < 3 && !inCat.some((r) => r.rarity === rar); d++) {
      const k = RARITIES.indexOf(rar), next = [k - d - 1, k + d + 1].map((x) => RARITIES[x]).find((x) => x && inCat.some((r) => r.rarity === x));
      if (next) rar = next;
    }
    const choice = inCat.filter((r) => r.rarity === rar);
    const r = pick(box, choice.length ? choice : inCat);
    out.push(r.id);
    pool = pool.filter((x) => x.id !== r.id);
  }
  return { src, runes: out, sys: 2, nonce: box.rng,...(opts.min==='rare'||opts.min==='legendary'?{min:opts.min}:{}) };
}

/**
 * Acciones de runas del 2.0. `replace` solo existe para reconocer y rechazar a un cliente anterior que pida sustituir:
 * las runas ya no se sustituyen.
 */
export type Rune2Action =
  | { op: 'apply'; idx: number; spell: string; replace?: boolean; offer?: string }
  | { op: 'skip'; offer?: string };

/** Motivo con el que el anfitrión rechaza las sustituciones de runas (clientes anteriores). */
export const NO_RUNE_REPLACE = 'Las runas ya no se sustituyen: elige un hechizo donde encaje';

/** Identifica la recompensa visible incluso si hay varias en cola. */
export const offerKey2 = (offer: RuneOffer, queued: number): string =>
  [offer.nonce ?? '', offer.src, offer.runes.join(','), queued].join(':');

/**
 * Aplica la primera oferta pendiente: la runa elegida se añade al final de las runas de la habilidad elegida. Si no
 * puede ir (repite id, no encaja, choca o anularía otra), se rechaza sin consumir la oferta ni tocar las runas.
 * Rechazar la oferta da un poco de oro. Cancelar una selección es cosa de la interfaz: no llega aquí y no consume nada.
 */
export function runeAction2(h: Rune2Holder, a: Rune2Action, skills: readonly SkillView[], zone: number): string | null {
  const offer = h.runeOffers?.[0];
  if (!offer) return 'No tienes runas que elegir';
  if (offer.sys !== 2 || (a.offer !== undefined && a.offer !== offerKey2(offer, h.runeOffers!.length))) return 'La recompensa ha cambiado';
  if (a.op === 'skip') {
    h.runeOffers!.shift();
    h.gold += rejectGold(zone);
    return null;
  }
  if (a.replace === true) return NO_RUNE_REPLACE;
  const id = Number.isSafeInteger(a.idx) ? offer.runes[a.idx] : undefined, r = id ? RUNES2[id] : undefined;
  const err = socketRune2(h, r, a.spell, skills);
  if (err) return err;
  h.runeOffers!.shift();
  return null;
}

/**
 * Valida y aplica el engarce sin crear ni consumir recompensas. Solo añade: nunca quita ni sustituye una runa.
 * Quien llama cobra o consume la oferta únicamente si devuelve null.
 */
export function socketRune2(h: Rune2Holder, r: Rune2Def | undefined, spell: string, skills: readonly SkillView[]): string | null {
  if (!r) return 'Opción no válida';
  const sk = skills.find((x) => x.id === spell);
  if (!sk) return 'No tienes esa habilidad';
  const err = placeProblem(r, sk.def, h.cls, h.skillRunes?.[sk.id]);
  if (err) return err;
  const sr = (h.skillRunes ??= {});
  sr[sk.id] = [...skillRuneIds(sr[sk.id]), r.id];
  return null;
}
