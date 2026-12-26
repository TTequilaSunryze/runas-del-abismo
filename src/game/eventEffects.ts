/**
 * VS.MAP.02.05–08 · Mecánicas reutilizables de los acontecimientos de las Catacumbas.
 *
 * Todos los acontecimientos describen sus consecuencias con este vocabulario (`Fx`) en lugar de funciones propias:
 * daño y curación sobre la vida máxima, atributos de la expedición, oro, escofinas, consumibles, reliquias, runas,
 * hechizos (aprender, mejorar, sustituir), efectos temporales entre combates, disparadores de combate, marcas internas
 * (acciones altruistas o respetuosas), modificaciones del mapa y combates especiales.
 *
 * El azar sale siempre de los flujos persistentes de la expedición (`run`, `relicBox`, `runeBox`), así que recargar o
 * reconectar nunca repite una tirada. Los valores marcados como PROVISIONAL están pendientes de balance.
 */
import { CONSUMABLES, MAX_CONSUMABLE } from '../content/boons';
import { boon } from '../content/zona1/events';
import { SPELLS } from '../core/classes/spells';
import { learnablePool, learnedOf, skillsFull } from '../core/classes/redesign';
import { STAT_NAME, type StatKey } from '../core/items/items';
import { RELIC_CATALOG, RELIC_LIST, type RelicRarity } from '../core/relicCatalog';
import { pick, rand, shuffle } from '../core/rng';
import { RUNE2_LIST, RUNES2, placeProblem, removeRuneProblem, skillRuneIds, swapRuneProblem, type Rarity2, type RuneSlotKind } from '../core/runes2';
import { MAX_SPELL_UPS } from '../core/upgrades';
import { EVENT_COMBAT as C } from '../core/combat/eventMechanics';
import { expeditionNodeId, type EventRarity } from './expeditionMap';
import { grantRelic, idleRelics, relicBox, relicExtra } from './relicLoot';
import { queueOffer } from './runeLoot';
import { rejectGold } from './runes2Loot';
import {
  applySpellUpgrade, heroMaxHp, heroSpec, resolveNode, rewardUpgradeChoices, runeBox, runeSkills, upCount,
  type BossOption, type HeroSave, type NodeKind, type RunState,
} from './run';

export { EVENT_BALANCE } from './eventBalance';
import { EVENT_BALANCE } from './eventBalance';

export type TempStat = 'power' | 'armor' | 'shield' | 'ap1' | 'mp1' | 'goldPct' | 'goldHold';
export type TriggerId = 'thread' | 'pactProtect' | 'pactVengeance' | 'soloVengeance' | 'revive' | 'miracle';
export type MarkKey = 'altruista' | 'respeto';

/** Un efecto temporal entre combates: se aplica en los próximos `fights` combates tras esperar `after`. */
export interface TempFx { stat: TempStat; amount: number; fights: number; after?: number; src: string }

/** Selección pendiente que se resuelve con la cámara de recompensas existente (bossOffer). */
export type EventPick =
  | { kind: 'up'; count: number; more?: number | 'max'; exclude: string[]; random?: true; rune?: Rarity2 }
  | { kind: 'learn'; choices: number; lv?: number; random?: true }
  | { kind: 'swap'; choices: number; keep?: true };

/** Combate especial lanzado desde un acontecimiento (no añade salas al mapa). */
export interface FightSpec {
  kind: 'combat' | 'elite';
  /** enemigos adicionales sobre la composición normal */
  extra?: number;
  boss?: 'verdugo' | 'comandante' | 'monarca' | 'reflejos';
  /** −1 PA en el primer turno de todos los héroes */
  ap1?: number;
  /** recompensa personal por héroe al vencer */
  rewards: readonly Fx[];
  /** combate normal con sus recompensas habituales */
  normal?: true;
  /** oleadas encadenadas (EVR.013) */
  waves?: readonly { kind: 'combat' | 'elite'; extra?: number; boss?: FightSpec['boss']; rewards: readonly Fx[] }[];
}

export type Fx =
  | { kind: 'heal'; fraction: number }
  | { kind: 'gold'; amount: number }
  | { kind: 'escofinas'; amount: number }
  | { kind: 'boon'; stat: StatKey; amount: number }
  | { kind: 'hurt'; fraction: number }
  | { kind: 'healFull' }
  | { kind: 'goldHalf' }
  | { kind: 'consumable'; id?: string }
  | { kind: 'useHealItem' }
  | { kind: 'relic'; rarity: RelicRarity }
  | { kind: 'rune'; rarity: Rarity2; choices?: number }
  | { kind: 'temp'; stat: TempStat; amount: number; fights: number; after?: number }
  | { kind: 'trigger'; id: TriggerId }
  | { kind: 'mark'; key: MarkKey }
  | { kind: 'cleanse' }
  | { kind: 'learn'; choices: number; lv?: number; orUpgrade?: true }
  | { kind: 'upgrade'; random?: true; count?: number; levels?: number | 'max'; rune?: Rarity2 }
  | { kind: 'swap'; choices: number; keep?: true }
  | { kind: 'runesUp'; max: number }
  /** Runa para el mismo hechizo de la runa entregada en el selector (sin repetir la original). */
  | { kind: 'runeLike'; rarity: Rarity2; choices: number }
  | { kind: 'reveal'; n: number }
  | { kind: 'mapLink' } | { kind: 'mapTreasure' };

/** Lo que el jugador debe seleccionar dentro del acontecimiento, tras el clic inicial. */
export interface PickSpec { from: 'relic' | 'rune' | 'spell'; rarity?: RelicRarity | Rarity2; count: number }

export interface FxCtx { notes: string[]; picked?: string[]; removed?: { spell: string; id: string }[]; src: string }

const pct = (n: number) => `${Math.round(n * 100)}%`;
const maxHp = (h: HeroSave) => heroMaxHp(h);

// ---------------------------------------------------------------------------------------------------------------
// Consultas de estado del héroe
// ---------------------------------------------------------------------------------------------------------------
const HEAL_ITEMS = ['c_vida', 'c_resu'] as const;
export const healItemOf = (h: HeroSave) => HEAL_ITEMS.find((id) => (h.bag2[id] ?? 0) > 0);
export const hasMark = (h: HeroSave, key: MarkKey) => !!h.eventMarks?.includes(key);
export const groupHasMark = (run: RunState, key: MarkKey) => run.heroes.some((h) => hasMark(h, key));
/** Efectos temporales perjudiciales: las «maldiciones temporales» que puede retirar el tribunal (EVC.029). */
export const isCurse = (t: TempFx) => (t.stat === 'goldHold' ? t.amount > 0 : t.amount < 0);
export const curseOf = (h: HeroSave) => h.eventFx?.find(isCurse);

/** Hechizos del héroe que aún admiten mejora (en la versión vigente de la clase). */
export function upgradable(h: HeroSave, exclude: readonly string[] = []): string[] {
  return heroSpec(h).spells.filter((s) => s.charges === undefined && !exclude.includes(s.id) && rewardUpgradeChoices(h, s.id).length).map((s) => s.id);
}

/**
 * Runas engarzadas del héroe (2.0): clave «hechizo:id de runa» (el id no se repite en un mismo hechizo), con su tipo.
 * En orden de habilidad y, dentro de cada una, de engarce.
 */
export function ownedRunes(h: HeroSave, rarity?: Rarity2): { key: string; spell: string; slot: RuneSlotKind; id: string }[] {
  const out: { key: string; spell: string; slot: RuneSlotKind; id: string }[] = [];
  for (const [spell, sr] of Object.entries(h.skillRunes ?? {})) for (const id of skillRuneIds(sr)) {
    const r = RUNES2[id];
    if (r && (!rarity || r.rarity === rarity)) out.push({ key: `${spell}:${id}`, spell, slot: r.slot, id });
  }
  return out;
}

/**
 * Lee la clave de un selector de runas. Acepta también la de antes («hechizo:mod» / «hechizo:tf»), por si una decisión
 * quedó pendiente al actualizar: apunta a la primera runa de ese tipo del hechizo.
 */
function runeKey(h: HeroSave, key: string): { spell: string; id: string } | null {
  const cut = key.indexOf(':');
  if (cut < 0) return null;
  const spell = key.slice(0, cut), ref = key.slice(cut + 1), ids = skillRuneIds(h.skillRunes?.[spell]);
  const id = ref === 'mod' || ref === 'tf' ? ids.find((x) => RUNES2[x]?.slot === ref) : ids.includes(ref) ? ref : undefined;
  return id ? { spell, id } : null;
}

/** Runas alternativas válidas del mismo tipo para ocupar el lugar de `exclude` en ese hechizo (excluye las ocultas). */
function runeAlternatives(h: HeroSave, spell: string, slot: RuneSlotKind, rarity: Rarity2, exclude: string): string[] {
  const def = runeSkills(h).find((s) => s.id === spell)?.def;
  if (!def) return [];
  const cur = h.skillRunes?.[spell];
  return RUNE2_LIST.filter((r) => !r.hidden && r.rarity === rarity && r.slot === slot && r.id !== exclude && !swapRuneProblem(r, def, h.cls, cur, exclude)).map((r) => r.id);
}

/**
 * Candidatos de un selector integrado. Al entregar runas (sin transformarlas) se omiten las que otra runa del mismo
 * hechizo necesita (p. ej., Supernova si Expansión amplía su área): el sacrificio nunca deja una runa sin efecto.
 */
export function pickCandidates(h: HeroSave, spec: PickSpec & { transform?: Rarity2 }): { id: string; label: string }[] {
  if (spec.from === 'relic') return h.relics.filter((id) => RELIC_CATALOG[id]?.rarity === spec.rarity).map((id) => ({ id, label: RELIC_CATALOG[id]!.name }));
  if (spec.from === 'spell') return learnedOf(h).map((id) => ({ id, label: SPELLS[id]?.name ?? id }));
  const skills = spec.transform ? [] : runeSkills(h);
  return ownedRunes(h, spec.rarity as Rarity2)
    .filter((r) => spec.transform || !removeRuneProblem(skills.find((s) => s.id === r.spell)?.def, h.cls, h.skillRunes?.[r.spell], r.id))
    .map((r) => ({ id: r.key, label: `${RUNES2[r.id]!.name} · ${SPELLS[r.spell]?.name ?? r.spell}` }));
}

// ---------------------------------------------------------------------------------------------------------------
// Disponibilidad: el motor deshabilita las decisiones imposibles sin explicar el motivo
// ---------------------------------------------------------------------------------------------------------------
export function fxProblem(run: RunState, h: HeroSave, list: readonly Fx[]): string | undefined {
  let gold = 0, esc = 0;
  for (const fx of list) {
    switch (fx.kind) {
      case 'gold': if (fx.amount < 0) gold -= fx.amount; break;
      case 'escofinas': if (fx.amount < 0) esc -= fx.amount; break;
      case 'goldHalf': if (h.gold < EVENT_BALANCE.wellMinGold) return 'oro'; break;
      case 'useHealItem': if (!healItemOf(h)) return 'consumible'; break;
      case 'learn': if (!learnablePool(h).length && !(fx.orUpgrade && upgradable(h).length)) return 'hechizos'; break;
      case 'swap': if (!learnedOf(h).length || !learnablePool(h).length) return 'hechizos'; break;
      case 'upgrade': if (upgradable(h).length < Math.max(1, fx.count ?? 1)) return 'mejoras'; break;
      case 'cleanse': if (!curseOf(h)) return 'maldición'; break;
      case 'runesUp': if (!ownedRunes(h, 'common').some((r) => runeAlternatives(h, r.spell, r.slot, 'rare', r.id).length)) return 'runas'; break;
      case 'reveal': if (!revealable(run).length) return 'mapa'; break;
      case 'mapLink': if (!linkCandidates(run).length) return 'mapa'; break;
      case 'mapTreasure': if (!treasureCandidates(run).length) return 'mapa'; break;
      case 'boon': {
        const spec = heroSpec(h), min = EVENT_BALANCE.min;
        if (fx.amount >= 0) break;
        if (fx.stat === 'hp' && spec.maxHp + fx.amount < min.hp) return 'vida';
        if (fx.stat === 'ap' && spec.maxAp + fx.amount < min.ap) return 'PA';
        if (fx.stat === 'mp' && spec.maxMp + fx.amount < min.mp) return 'PM';
        if (fx.stat === 'armor' && spec.armor + fx.amount < min.armor) return 'armadura';
        break;
      }
      default: break;
    }
  }
  if (gold && h.gold < gold) return 'oro';
  if (esc && (h.escofinas ?? 0) < esc) return 'escofinas';
}

/** Selector con candidatos suficientes y, si se transforma una runa, con alguna alternativa válida. */
export function pickProblem(h: HeroSave, spec: PickSpec, transform?: Rarity2): string | undefined {
  const list = pickCandidates(h, { ...spec, ...(transform ? { transform } : {}) });
  if (list.length < spec.count) return 'selección';
  if (transform && !ownedRunes(h, spec.rarity as Rarity2).some((r) => runeAlternatives(h, r.spell, r.slot, transform, r.id).length)) return 'runas';
}

// ---------------------------------------------------------------------------------------------------------------
// Aplicación
// ---------------------------------------------------------------------------------------------------------------
/** Ajusta la vida actual cuando cambia la máxima (no concede curación adicional). */
function keepHp(h: HeroSave, before: number): void {
  const now = maxHp(h);
  h.hp = Math.max(1, Math.min(now, h.hp + Math.min(0, now - before)));
}

/** Cola de selecciones de hechizos: se presenta con la cámara de recompensas cuando el héroe queda libre. */
export function nextEventPick(run: RunState, h: HeroSave): void {
  while (!h.bossOffer && h.eventPicks?.length) {
    const p = h.eventPicks.shift()!;
    const offer = pickOffer(run, h, p);
    if (offer?.length) h.bossOffer = offer;
  }
  if (h.eventPicks && !h.eventPicks.length) delete h.eventPicks;
}

function pickOffer(run: RunState, h: HeroSave, p: EventPick): BossOption[] | null {
  if (p.kind === 'up') {
    const spells = shuffle(run, upgradable(h, p.exclude)).slice(0, EVENT_BALANCE.upgradeChoices);
    return spells.map((spell) => ({ kind: 'up', spell, up: pick(run, rewardUpgradeChoices(h, spell)), ...(p.more ? { more: p.more } : {}),
      ...(p.count > 1 ? { chain: { count: p.count - 1, exclude: [...p.exclude, spell] } } : {}), ...(p.rune ? { rune: p.rune } : {}) }));
  }
  const pool = shuffle(run, learnablePool(h)).slice(0, p.choices);
  return pool.map((id) => ({ kind: 'spell', id, ...(p.kind === 'learn' && p.lv ? { lv: p.lv } : {}), ...(p.kind === 'swap' ? { swap: true as const } : {}),
    ...(p.kind === 'swap' && p.keep ? { keepLv: true as const } : {}) }));
}

/** Tras resolver una opción de la cámara: niveles adicionales, cadenas de mejoras y runas asociadas. */
export function afterBossPick(run: RunState, h: HeroSave, o: BossOption, replaced?: { id: string; ups: number }): void {
  if (o.kind === 'up') {
    const target = o.more === 'max' ? MAX_SPELL_UPS : (o.more ?? 0);
    for (let i = 0; (o.more === 'max' ? upCount(h, o.spell) < target : i < target); i++) {
      const choices = rewardUpgradeChoices(h, o.spell);
      if (!choices.length) break;
      applySpellUpgrade(h, o.spell, pick(run, choices));
    }
    if (o.rune) queueRune(run, h, o.rune, 3, o.spell);
    if (o.chain) (h.eventPicks ??= []).unshift({ kind: 'up', count: o.chain.count, exclude: o.chain.exclude });
  } else if (o.kind === 'spell') {
    const levels = (o.lv ?? 0) + (o.keepLv && replaced ? replaced.ups : 0);
    for (let i = 0; i < levels; i++) {
      const choices = rewardUpgradeChoices(h, o.id);
      if (!choices.length) break;
      applySpellUpgrade(h, o.id, pick(run, choices));
    }
  }
  nextEventPick(run, h);
}

/** Oferta de runa de rareza exacta (y, si se indica, compatible con un hechizo concreto). Sin candidatas, oro. */
function queueRune(run: RunState, h: HeroSave, rarity: Rarity2, size: number, spell?: string, exclude?: string): string {
  const skills = runeSkills(h).filter((s) => !spell || s.id === spell);
  const pool = RUNE2_LIST.filter((r) => !r.hidden && r.id !== exclude && r.rarity === rarity && skills.some((sk) => !placeProblem(r, sk.def, h.cls, h.skillRunes?.[sk.id])));
  const box = runeBox(run);
  // Lupas del aprendiz y del tasador (C47, R38): también en las runas de los acontecimientos
  if (pool.length > size && h.relicV === 1) size += relicExtra(h, run.zone, 'rune');
  const ids = shuffle(box, pool).slice(0, size).map((r) => r.id);
  if (!ids.length) { const g = rejectGold(run.zone); h.gold += g; return `+${g} oro (sin runas compatibles)`; }
  queueOffer(h, { src: 'event', runes: ids, sys: 2, nonce: box.rng });
  return ids.length > 1 ? `Elige una runa ${RARITY_LABEL[rarity]}` : `Runa ${RARITY_LABEL[rarity]}: ${RUNES2[ids[0]!]!.name}`;
}
const RARITY_LABEL: Record<Rarity2, string> = { common: 'común', rare: 'rara', legendary: 'legendaria' };
const RELIC_LABEL: Record<RelicRarity, string> = { common: 'común', rare: 'rara', legendary: 'legendaria' };

/** Reliquia personal aleatoria sin duplicados; con el catálogo agotado no se sustituye (pendiente de diseño). */
export function grantRandomRelic(run: RunState, h: HeroSave, rarity: RelicRarity, exclude: readonly string[] = []): string {
  const idle = idleRelics(run, h);
  const pool = RELIC_LIST.filter((r) => r.rarity === rarity && !h.relics.includes(r.id) && !exclude.includes(r.id) && !idle.includes(r.id));
  if (!pool.length || h.relicV !== 1) return `Sin reliquias ${RELIC_LABEL[rarity]}s disponibles`;
  const r = pick(relicBox(run), pool), before = maxHp(h);
  grantRelic(h, r.id);
  h.hp = Math.min(maxHp(h), h.hp + Math.max(0, maxHp(h) - before));
  return `Reliquia ${RELIC_LABEL[rarity]}: ${r.name}`;
}

export function applyFx(run: RunState, h: HeroSave, fx: Fx, ctx: FxCtx): void {
  const note = (t: string) => ctx.notes.push(t);
  switch (fx.kind) {
    case 'heal': h.hp = Math.min(maxHp(h), h.hp + Math.ceil(maxHp(h) * fx.fraction)); break;
    case 'healFull': h.hp = maxHp(h); break;
    case 'hurt': h.hp = Math.max(1, h.hp - Math.ceil(maxHp(h) * fx.fraction)); break;
    case 'gold': h.gold = Math.max(0, h.gold + fx.amount); break;
    case 'goldHalf': h.gold -= Math.floor(h.gold / 2); break;
    case 'escofinas': h.escofinas = Math.max(0, (h.escofinas ?? 0) + fx.amount); break;
    case 'boon': { const before = maxHp(h); boon(h, fx.stat, fx.amount); keepHp(h, before); break; }
    case 'consumable': {
      const id = fx.id ?? pick(run, ['c_vida', 'c_fuego', 'c_humo', 'c_resu']);
      if ((h.bag2[id] ?? 0) < MAX_CONSUMABLE) h.bag2[id] = (h.bag2[id] ?? 0) + 1;
      else note(`${CONSUMABLES[id]!.name}: sin espacio`);
      break;
    }
    case 'useHealItem': { const id = healItemOf(h); if (id) h.bag2[id] = (h.bag2[id] ?? 0) - 1; break; }
    case 'relic': note(grantRandomRelic(run, h, fx.rarity, ctx.picked?.filter((id) => RELIC_CATALOG[id]) ?? [])); break;
    case 'rune': note(queueRune(run, h, fx.rarity, fx.choices ?? 1)); break;
    case 'temp': {
      (h.eventFx ??= []).push({ stat: fx.stat, amount: fx.amount, fights: fx.fights, ...(fx.after ? { after: fx.after } : {}), src: ctx.src });
      note(tempText(fx));
      break;
    }
    case 'trigger': if (!h.eventTriggers?.includes(fx.id)) (h.eventTriggers ??= []).push(fx.id); note(TRIGGER_TEXT[fx.id]); break;
    case 'mark': if (!h.eventMarks?.includes(fx.key)) (h.eventMarks ??= []).push(fx.key); break;
    case 'cleanse': {
      const curse = curseOf(h);
      if (curse) { h.eventFx = h.eventFx!.filter((t) => t !== curse); note(`Retirado: ${tempText(curse)}`); }
      break;
    }
    case 'learn': {
      const pool = learnablePool(h);
      if (!pool.length && fx.orUpgrade) { applyFx(run, h, { kind: 'upgrade' }, ctx); break; }
      if (!pool.length) break;
      // Página olvidada y Páginas del sabio (C48, R40): también en los hechizos de los acontecimientos
      const choices = Math.max(1, fx.choices) + (h.relicV === 1 && pool.length > Math.max(1, fx.choices) ? relicExtra(h, run.zone, 'spell') : 0);
      if (choices <= 1 && !skillsFull(h)) {
        const id = pick(run, pool);
        h.boons.push(id);
        for (let i = 0; i < (fx.lv ?? 0); i++) { const c = rewardUpgradeChoices(h, id); if (c.length) applySpellUpgrade(h, id, pick(run, c)); }
        note(`Hechizo nuevo: ${SPELLS[id]?.name ?? id}`);
      } else {
        (h.eventPicks ??= []).push({ kind: 'learn', choices, ...(fx.lv ? { lv: fx.lv } : {}) });
        note(choices <= 1 ? 'Hechizo nuevo: elige cuál sustituir' : `Elige un hechizo nuevo entre ${choices}`);
      }
      break;
    }
    case 'upgrade': {
      const count = fx.count ?? 1, more = fx.levels === 'max' ? 'max' : Math.max(0, (fx.levels ?? 1) - 1);
      if (fx.random) {
        const done: string[] = [];
        for (let i = 0; i < count; i++) {
          const spells = upgradable(h, done);
          if (!spells.length) break;
          const spell = pick(run, spells);
          applySpellUpgrade(h, spell, pick(run, rewardUpgradeChoices(h, spell)));
          afterBossPick(run, h, { kind: 'up', spell, up: '', ...(more ? { more } : {}) });
          done.push(spell);
          note(`Mejora: ${SPELLS[spell]?.name ?? spell}`);
        }
      } else {
        (h.eventPicks ??= []).push({ kind: 'up', count, exclude: [], ...(more ? { more } : {}), ...(fx.rune ? { rune: fx.rune } : {}) });
        note(count > 1 ? `Elige ${count} hechizos diferentes para mejorar` : 'Elige un hechizo para mejorar');
      }
      break;
    }
    case 'swap': (h.eventPicks ??= []).push({ kind: 'swap', choices: fx.choices, ...(fx.keep ? { keep: true } : {}) }); note('Elige el hechizo nuevo y el que sustituye'); break;
    case 'runesUp': {
      let n = 0;
      for (const r of shuffle(runeBox(run), ownedRunes(h, 'common'))) {
        if (n >= fx.max) break;
        const alt = runeAlternatives(h, r.spell, r.slot, 'rare', r.id);
        if (!alt.length) continue;
        const id = pick(runeBox(run), alt);
        // la nueva ocupa el lugar de la antigua en el orden de engarce
        h.skillRunes![r.spell] = skillRuneIds(h.skillRunes![r.spell]).map((x) => (x === r.id ? id : x));
        n++;
        note(`${RUNES2[r.id]!.name} → ${RUNES2[id]!.name}`);
      }
      break;
    }
    case 'runeLike': {
      const removed = ctx.removed?.[0];
      if (!removed) break;
      note(queueRune(run, h, fx.rarity, fx.choices, removed.spell, removed.id));
      break;
    }
    case 'reveal': note(`${reveal(run, fx.n)} salas reveladas`); break;
    case 'mapLink': note(addLink(run) ? 'Nuevo pasadizo abierto' : 'Sin cambios en el mapa'); break;
    case 'mapTreasure': note(makeTreasure(run) ? `Un combate posterior se convierte en ${run.noTreasure === 1 ? 'una sala desconocida' : 'tesoro'}` : 'Sin cambios en el mapa'); break;
  }
  nextEventPick(run, h);
}

/** Selecciones integradas: sacrificar o transformar el elemento elegido antes de aplicar los efectos. */
export function applyPick(run: RunState, h: HeroSave, spec: PickSpec, ids: readonly string[], ctx: FxCtx, transform?: Rarity2): void {
  for (const id of ids) {
    if (spec.from === 'relic') { const before = maxHp(h); h.relics = h.relics.filter((r) => r !== id); keepHp(h, before); ctx.notes.push(`Entregada: ${RELIC_CATALOG[id]?.name ?? id}`); }
    else if (spec.from === 'spell') {
      // Los hechizos iniciales están protegidos: el selector sólo ofrece los aprendidos.
      if (!learnedOf(h).includes(id)) continue;
      h.boons = h.boons.filter((b) => b !== id);
      delete h.ups[id];
      if (h.skillRunes) delete h.skillRunes[id];
      ctx.notes.push(`Olvidado: ${SPELLS[id]?.name ?? id}`);
    } else {
      const ref = runeKey(h, id);
      if (!ref || !RUNES2[ref.id]) continue;
      const { spell, id: old } = ref, ids = skillRuneIds(h.skillRunes![spell]);
      if (transform) {
        const alt = runeAlternatives(h, spell, RUNES2[old]!.slot, transform, old);
        if (!alt.length) continue;
        const nu = pick(runeBox(run), alt);
        h.skillRunes![spell] = ids.map((x) => (x === old ? nu : x));
        ctx.notes.push(`${RUNES2[old]!.name} → ${RUNES2[nu]!.name}`);
      } else {
        (ctx.removed ??= []).push({ spell, id: old });
        const rest = ids.filter((x) => x !== old);
        if (rest.length) h.skillRunes![spell] = rest; else delete h.skillRunes![spell];
        ctx.notes.push(`Runa entregada: ${RUNES2[old]!.name}`);
      }
    }
  }
}

export function applyAll(run: RunState, h: HeroSave, list: readonly Fx[] | undefined, ctx: FxCtx): void {
  for (const fx of list ?? []) applyFx(run, h, fx, ctx);
}

// ---------------------------------------------------------------------------------------------------------------
// Textos de los recibos
// ---------------------------------------------------------------------------------------------------------------
const TEMP_NAME: Record<TempStat, string> = { power: 'de daño', armor: 'de armadura', shield: 'de escudo inicial', ap1: 'PA en el primer turno', mp1: 'PM en el primer turno', goldPct: '% de oro', goldHold: '% de oro retenido' };
export function tempText(fx: Pick<TempFx, 'stat' | 'amount' | 'fights' | 'after'>): string {
  const amount = fx.stat === 'goldPct' || fx.stat === 'goldHold' ? Math.round(fx.amount * 100) : fx.amount;
  const when = `${fx.after ? `tras ${fx.after} combates, ` : ''}${fx.fights === 1 ? 'el próximo combate' : `${fx.fights} combates`}`;
  return `${amount > 0 && fx.stat !== 'goldHold' ? '+' : ''}${amount} ${TEMP_NAME[fx.stat]} (${when})`;
}
const TRIGGER_TEXT: Record<TriggerId, string> = {
  thread: `Hilo rojo: recuperarás el ${pct(C.threadHeal)} de vida al caer por debajo del ${pct(C.threadThreshold)}`,
  pactProtect: `Pacto de protección: ${C.pactShield} de escudo bajo el ${pct(C.pactThreshold)} de vida`,
  pactVengeance: `Pacto de venganza: +${C.vengeance} de daño si cae un aliado`,
  soloVengeance: `Pacto de venganza: +${C.vengeance} de daño bajo el ${pct(C.pactThreshold)} de vida`,
  revive: `Segunda oportunidad: resucitarás una vez con el ${pct(C.reviveHeal)} de vida`,
  miracle: `Milagro: recuperarás el ${pct(EVENT_BALANCE.miracleHeal)} de vida tras cada victoria`,
};
export const statLabel = (stat: string) => (stat === 'hp' ? 'vida máxima' : stat === 'power' ? 'daño' : STAT_NAME[stat as StatKey]?.toLowerCase() ?? stat);

// ---------------------------------------------------------------------------------------------------------------
// Combate: efectos temporales, disparadores y recompensas
// ---------------------------------------------------------------------------------------------------------------
type HeroUnit = { power: number; armor: number; shield: number; apMod: number; mpMod: number; traits?: string[]; evUsed?: string[] };

/** Efectos del próximo combate sobre la unidad del héroe (los consume `settleEventFx`). */
export function applyEventCombatFx(h: HeroSave, u: HeroUnit, extraAp1 = 0): void {
  for (const t of h.eventFx ?? []) {
    if (t.after) continue;
    if (t.stat === 'power') u.power += t.amount;
    else if (t.stat === 'armor') u.armor = Math.max(0, u.armor + t.amount);
    else if (t.stat === 'shield') u.shield += t.amount;
    else if (t.stat === 'ap1') u.apMod += t.amount;
    else if (t.stat === 'mp1') u.mpMod += t.amount;
  }
  u.apMod += extraAp1;
  const traits = (h.eventTriggers ?? []).map((t) => `ev_${t}`);
  if (traits.length) u.traits = [...(u.traits ?? []), ...traits.filter((t) => !(u.traits ?? []).includes(t))];
}

/** Al ganar un combate: oro (bonificación o retención), milagro, disparadores consumidos y duración de los efectos. */
export function settleEventFx(run: RunState, h: HeroSave, used: readonly string[], goldBase: number): string[] {
  const notes: string[] = [];
  if (h.eventFxFight === run.fight) return notes;
  h.eventFxFight = run.fight;
  let gold = 0;
  for (const t of h.eventFx ?? []) {
    if (t.after) continue;
    if (t.stat === 'goldPct') gold += Math.round(goldBase * t.amount);
    if (t.stat === 'goldHold') gold -= Math.round(goldBase * t.amount);
  }
  if (gold) { h.gold = Math.max(0, h.gold + gold); notes.push(`${gold > 0 ? '+' : ''}${gold} de oro por efectos de acontecimientos`); }
  if (h.eventTriggers?.includes('miracle')) { h.hp = Math.min(maxHp(h), h.hp + Math.ceil(maxHp(h) * EVENT_BALANCE.miracleHeal)); }
  for (const id of ['thread', 'revive'] as const) if (used.includes(`ev_${id}`)) h.eventTriggers = h.eventTriggers?.filter((t) => t !== id);
  h.eventFx = (h.eventFx ?? []).map((t) => (t.after ? { ...t, after: t.after - 1 } : { ...t, fights: t.fights - 1 })).filter((t) => t.fights > 0);
  if (!h.eventFx.length) delete h.eventFx;
  return notes;
}

// ---------------------------------------------------------------------------------------------------------------
// Mapa: revelación y modificaciones controladas
// ---------------------------------------------------------------------------------------------------------------
function reachableNodes(run: RunState): { depth: number; index: number }[] {
  const out: { depth: number; index: number }[] = [];
  let frontier = [run.at];
  for (let d = run.step + 1; d < run.map.length; d++) {
    frontier = [...new Set(frontier.flatMap((i) => run.links[d - 1]?.[i] ?? []))].sort((a, b) => a - b);
    for (const i of frontier) out.push({ depth: d, index: i });
  }
  return out;
}
const reservedIds = (run: RunState) => new Set((run.narrativeChains ?? []).filter((c) => c.status === 'active').map((c) => c.reserved.id));

/** Salas desconocidas posteriores y alcanzables que se pueden revelar (nunca las reservadas por una historia). */
export function revealable(run: RunState): { depth: number; index: number; id: string }[] {
  const reserved = reservedIds(run);
  return reachableNodes(run).filter((n) => run.map[n.depth]?.[n.index] === 'event').map((n) => ({ ...n, id: expeditionNodeId(run.zone, n.depth, n.index) }))
    .filter((n) => !reserved.has(n.id) && !run.mapResolved?.[n.id] && !run.mapRevealed?.[n.id]);
}
/** Resuelve de antemano hasta `n` salas con la misma tirada del generador (no cambia las probabilidades). */
export function reveal(run: RunState, n: number): number {
  const list = revealable(run).slice(0, n);
  for (const x of list) {
    const kind: NodeKind = resolveNode(run, 'event');
    (run.mapResolved ??= {})[x.id] = kind;
    (run.mapRevealed ??= {})[x.id] = true;
  }
  return list.length;
}
/** Conexiones nuevas posibles desde la sala actual hacia otra sala existente de la profundidad siguiente. */
export function linkCandidates(run: RunState): number[] {
  const d = run.step + 1, next = run.map[d];
  if (!next || run.map[d]?.some((k) => k === 'boss')) return [];
  const have = run.links[run.step]?.[run.at] ?? [];
  return next.map((k, i) => ({ k, i })).filter((x) => !have.includes(x.i) && x.k !== 'boss').map((x) => x.i);
}
export function addLink(run: RunState): boolean {
  const list = linkCandidates(run);
  if (!list.length) return false;
  const target = pick(run, list);
  const row = (run.links[run.step] ??= []), cur = (row[run.at] ??= []);
  cur.push(target);
  cur.sort((a, b) => a - b);
  return true;
}
/** Combates normales posteriores y alcanzables que pueden convertirse en tesoro (o en desconocida, sin tesoros). */
export function treasureCandidates(run: RunState): { depth: number; index: number }[] {
  return reachableNodes(run).filter((n) => run.map[n.depth]?.[n.index] === 'combat' && !run.mapResolved?.[expeditionNodeId(run.zone, n.depth, n.index)]);
}
export function makeTreasure(run: RunState): boolean {
  const list = treasureCandidates(run);
  if (!list.length) return false;
  const n = pick(run, list);
  // MAP.SIN_TESORO: en las expediciones sin salas del tesoro, la cámara reconstruida es una sala desconocida.
  run.map[n.depth]![n.index] = run.noTreasure === 1 ? 'event' : 'treasure';
  return true;
}

/** Tirada única ponderada sobre el RNG persistente de la expedición. */
export function rollWeighted<T extends { weight: number }>(run: RunState, list: readonly T[]): T {
  if (list.length === 1) return list[0]!;
  let r = rand(run) * list.reduce((s, o) => s + o.weight, 0);
  return list.find((o) => (r -= o.weight) < 0) ?? list.at(-1)!;
}

export type { EventRarity };
