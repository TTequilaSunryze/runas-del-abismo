import { CONSUMABLES, MAX_CONSUMABLE } from '../content/boons';
import { catacombEvents } from '../content/zona1/redesignedEvents';
import { learnedOf, learnablePool, skillsFull } from '../core/classes/redesign';
import { placeProblem, RARITY2_CSS, RUNES2 } from '../core/runes2';
import { seedFrom, shuffle } from '../core/rng';
import { availableNodes, applyLearnedSpell, applySpellUpgrade, buildBossOffer, heroMaxHp, heroSpec, POTION_HEAL, POTION_PRICE, priceOf, RUNE_SHOP_PRICE, runeSkills, SHOP_RUNES, rewardUpgradeChoices, UPGRADE_SHOP_PRICE, type BossOption, type HeroSave, type NodeKind, type RunState } from './run';
import { makeOffer2, socketRune2 } from './runes2Loot';

export type MerchantProduct =
  | { kind: 'rune' | 'provision' | 'learn'; id: string }
  | { kind: 'upgrade'; option: Extract<BossOption, { kind: 'up' }> }
  | { kind: 'heal' | 'intel' };

export interface MerchantOffer {
  product: MerchantProduct;
  price: number;
  left: number;
}

export interface MerchantVisit {
  nonce: string;
  offers: Record<string, MerchantOffer[]>;
}

export type MerchantPurchase = {
  a: 'merchantbuy';
  nonce: string;
  index: number;
  left: number;
  target?: string;
  replace?: string;
};

export const usesMerchant = (run: RunState): boolean => run.merchantV === 1 && catacombEvents(run);
export const merchantNodeKey = (row: number, col: number): string => [row, col].join('.');
export const merchantFog = (run: RunState, h: HeroSave | undefined, row: number, col: number): boolean =>
  usesMerchant(run) && row > run.step && row < run.map.length - 1 && !h?.merchantIntel?.includes(merchantNodeKey(row, col));

/** Salas conectadas a la ruta del grupo hasta dos filas por delante. */
export function merchantIntel(run: RunState, h: HeroSave): Array<{ row: number; col: number; kind: NodeKind }> {
  let from = [run.at];
  const found: Array<{ row: number; col: number; kind: NodeKind }> = [];
  for (let row = run.step + 1; row <= run.step + 2 && row < run.map.length - 1; row++) {
    from = [...new Set(from.flatMap((at) => availableNodes({ ...run, at, step: row })))];
    for (const col of from) {
      const kind = run.map[row]?.[col];
      if (kind && kind !== 'event' && merchantFog(run, h, row, col)) found.push({ row, col, kind });
    }
  }
  return found;
}

export function openMerchant(run: RunState): MerchantVisit {
  const nonce = [run.eventV, run.zone, run.step, run.stamp].join('.');
  const offers = run.heroes.map((h, index) => {
    // Azar exclusivo del comercio. Al abrir la sala se guarda el catálogo completo.
    const rng = seedFrom([run.rng, run.step, run.stamp, index, 'mercader'].join(':'));
    const box = { rng };
    const list: MerchantOffer[] = [];
    const add = (product: MerchantProduct, base: number, left = 1): void => {
      list.push({ product, price: priceOf(run, base), left });
    };
    const runes = makeOffer2(box, h, runeSkills(h), 'shop', { zone: run.zone, size: SHOP_RUNES }).runes;
    for (const id of runes) add({ kind: 'rune', id }, RUNE_SHOP_PRICE[RARITY2_CSS[RUNES2[id]!.rarity]]!);
    if (run.pact !== 'ayuno') {
      for (const [id, stock] of [['c_vida', 2], ['c_fuego', 2], ['c_humo', 2], ['c_resu', 1]] as const) {
        add({ kind: 'provision', id }, CONSUMABLES[id]!.price, stock);
      }
    }
    add({ kind: 'heal' }, POTION_PRICE);
    const upgrade = buildBossOffer({ ...run, rng: box.rng }, h, { size: 1 }).find((o) => o.kind === 'up');
    if (upgrade) add({ kind: 'upgrade', option: upgrade }, UPGRADE_SHOP_PRICE(run.zone));
    const spell = shuffle(box, learnablePool(h))[0];
    if (spell) add({ kind: 'learn', id: spell }, 100);
    add({ kind: 'intel' }, 25);
    return [h.owner, list] as const;
  });
  return { nonce, offers: Object.fromEntries(offers) };
}

/** Destinos reales del engarce, incluidas las sustituciones válidas. */
export function merchantSockets(h: HeroSave, id: string) {
  const rune = RUNES2[id];
  if (!rune) return [];
  return runeSkills(h).flatMap(({ id: spell, def }) => {
    const current = h.skillRunes?.[spell];
    const replace = current?.[rune.slot];
    return replace === id || placeProblem(rune, def, h.cls, current, true) ? [] : [{ spell, replace }];
  });
}

export function merchantProblem(run: RunState, h: HeroSave, offer: MerchantOffer): string | null {
  if (h.hp <= 0) return 'El héroe está caído';
  if (!offer.left) return 'Agotado';
  if (h.gold < offer.price) return 'Oro insuficiente';
  const p = offer.product;
  switch (p.kind) {
    case 'rune': return merchantSockets(h, p.id).length ? null : 'Sin engarces compatibles';
    case 'provision':
      if (run.pact === 'ayuno') return 'Pacto de ayuno';
      return (h.bag2[p.id] ?? 0) >= MAX_CONSUMABLE ? 'Mochila al máximo' : null;
    case 'heal':
      if (run.pact === 'desatada') return 'Pacto de la Magia Desatada';
      return h.hp >= heroMaxHp(h) ? 'Vida al máximo' : null;
    case 'upgrade': {
      const { spell, up } = p.option;
      return heroSpec(h).spells.some((s) => s.id === spell && s.charges === undefined)
        && rewardUpgradeChoices(h, spell).includes(up) ? null : 'Mejora no disponible';
    }
    case 'learn': return learnablePool(h).includes(p.id) ? null : 'Habilidad no disponible';
    case 'intel': return merchantIntel(run, h).length ? null : 'Sin salas nuevas';
  }
}

export function buyMerchant(run: RunState, h: HeroSave, a: MerchantPurchase): string | null {
  const visit = run.merchant;
  if (run.phase !== 'shop' || !usesMerchant(run) || !visit || a.nonce !== visit.nonce) return 'La visita ha cambiado';
  const offer = Number.isSafeInteger(a.index) && visit.offers[h.owner]?.[a.index];
  // El stock esperado es el nonce de la unidad. Un reenvío jamás compra la siguiente unidad.
  if (!offer || a.left !== offer.left) return 'La oferta ha cambiado';
  const reason = merchantProblem(run, h, offer);
  if (reason) return reason;
  const p = offer.product;
  switch (p.kind) {
    case 'rune': {
      const socket = merchantSockets(h, p.id).find(({ spell }) => spell === a.target);
      if (!socket || socket.replace !== a.replace) return 'El engarce ha cambiado';
      const err = socketRune2(h, RUNES2[p.id], socket.spell, runeSkills(h), socket.replace !== undefined);
      if (err) return err;
      break;
    }
    case 'provision': h.bag2[p.id] = (h.bag2[p.id] ?? 0) + 1; break;
    case 'heal': h.hp = Math.min(heroMaxHp(h), h.hp + Math.ceil(heroMaxHp(h) * POTION_HEAL)); break;
    case 'upgrade': {
      const { spell, up } = p.option;
      applySpellUpgrade(h, spell, up);
      break;
    }
    case 'learn': {
      if (skillsFull(h) && !learnedOf(h).includes(a.replace ?? '')) return 'Elige una habilidad aprendida para sustituir';
      applyLearnedSpell(h, p.id, a.replace);
      break;
    }
    case 'intel': (h.merchantIntel ??= []).push(...merchantIntel(run, h).map(({ row, col }) => merchantNodeKey(row, col))); break;
  }
  h.gold -= offer.price;
  offer.left--;
  return null;
}
