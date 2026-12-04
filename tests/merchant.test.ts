import { describe, expect, it } from 'vitest';
import { PLAYABLE } from '../src/core/classes/classes';
import { MAX_CONSUMABLE } from '../src/content/boons';
import { RUNES2 } from '../src/core/runes2';
import { merchantSockets, type MerchantPurchase, type MerchantProduct } from '../src/game/merchant';
import { chooseNode, heroMaxHp, leaveNode, metaAction, migrateRun, newRun, type HeroSave, type RunState } from '../src/game/run';

function fixture(classes: HeroSave['cls'][] = ['arquero', 'zorro']) {
  const run = newRun('SHOP', 2026, classes.map((cls, index) => ({ cls, owner: 'p' + index, name: cls, routes: ['base'] })), { legacyMap: true });
  run.map = [['combat'], ['shop'], ['combat', 'treasure'], ['elite', 'rest'], ['boss']];
  run.links = [[[0]], [[0, 1]], [[0], [1]], [[0], [0]]];
  run.at = 0;
  run.step = 1;
  for (const h of run.heroes) { h.gold = 1000; h.relicOffers=[]; h.runeOffers=[]; } // se simulan las recompensas iniciales históricas ya resueltas
  chooseNode(run, 0);
  return run;
}

function purchase(run: RunState, h: HeroSave, kind: MerchantProduct['kind'], id?: string): MerchantPurchase {
  const visit = run.merchant!;
  const offers = visit.offers[h.owner]!;
  const index = offers.findIndex(({ product }) => product.kind === kind && (id === undefined || 'id' in product && product.id === id));
  return { a: 'merchantbuy', nonce: visit.nonce, index, left: offers[index]!.left };
}

describe('VS.03.9.4A · Mercader Errante', () => {
  it('ofrece tres runas distintas y engarzables por clase sin tocar el azar de combate', () => {
    for (const cls of PLAYABLE) {
      const run = fixture([cls]), h = run.heroes[0]!;
      const runes = run.merchant!.offers[h.owner]!.flatMap(({ product, price }) => {
        if (product.kind !== 'rune') return [];
        expect(merchantSockets(h, product.id).length).toBeGreaterThan(0);
        expect(price).toBe({ common: 60, rare: 140, legendary: 280 }[RUNES2[product.id]!.rarity]);
        return [product.id];
      });
      expect(new Set(runes).size).toBe(3);
      const rng = run.rng;
      const a = purchase(run, h, 'rune');
      expect(metaAction(run, h.owner, { ...a, target: 'inexistente' })).toMatch(/engarce/);
      expect(h.gold).toBe(1000);
      expect(run.rng).toBe(rng);
    }
  });

  it('cobra el engarce atómico y conserva existencias y recibo al reanudar', () => {
    const run = fixture(), h = run.heroes[0]!;
    const a = purchase(run, h, 'rune');
    const offer = run.merchant!.offers[h.owner]![a.index]!;
    const product = offer.product;
    if (product.kind !== 'rune') throw Error('Se esperaba una runa');
    const { spell, replace } = merchantSockets(h, product.id)[0]!;
    const action = { ...a, target: spell, replace };
    const pending = JSON.stringify(h.runeOffers);
    expect(metaAction(run, h.owner, action)).toBeNull();
    expect(h.gold).toBe(1000 - offer.price);
    expect(h.skillRunes?.[spell]?.[RUNES2[product.id]!.slot]).toBe(product.id);
    expect(JSON.stringify(h.runeOffers)).toBe(pending);
    const copy: RunState = JSON.parse(JSON.stringify(run));
    migrateRun(copy);
    expect(copy.merchant).toEqual(run.merchant);
    expect(metaAction(copy, h.owner, action)).toMatch(/oferta/);
    leaveNode(copy);
    expect(copy.phase).toBe('map');
    expect(metaAction(copy, h.owner, action)).toMatch(/visita/);
  });

  it('valida actor, saldo, tope, modificadores y existencias independientes', () => {
    const run = fixture(), [host, guest] = run.heroes as [HeroSave, HeroSave];
    const a = purchase(run, host, 'provision', 'c_fuego');
    const b = purchase(run, guest, 'provision', 'c_fuego');
    expect(metaAction(run, 'espectador', a)).toMatch(/formas parte/);
    host.gold = 39;
    expect(metaAction(run, host.owner, a)).toMatch(/Oro/);
    host.gold = 1000;
    guest.bag2.c_fuego = MAX_CONSUMABLE;
    expect(metaAction(run, guest.owner, b)).toMatch(/máximo/);
    guest.bag2.c_fuego = 0;
    expect(metaAction(run, guest.owner, b)).toBeNull();
    expect(metaAction(run, host.owner, a)).toBeNull();
    expect(metaAction(run, host.owner, a)).toMatch(/oferta/);
    expect(metaAction(run, host.owner, { ...a, left: 1 })).toBeNull();
    expect(metaAction(run, host.owner, { ...a, left: 0 })).toMatch(/Agotado/);
    expect([host.gold, guest.gold]).toEqual([920, 960]);
    run.mods.push('codicia');
    run.asc = 4;
    leaveNode(run);
    run.step = 1;
    run.at = 0;
    chooseNode(run, 0);
    const next = purchase(run, host, 'provision', 'c_fuego');
    expect(next.nonce).not.toBe(a.nonce);
    expect(metaAction(run, host.owner, next)).toBeNull();
    expect(host.gold).toBe(820);
  });

  it('aplica servicios reales y rechaza el cobro de información de visitas antiguas', () => {
    const run = fixture(), h = run.heroes[0]!;
    const heal = purchase(run, h, 'heal');
    expect(metaAction(run, h.owner, heal)).toMatch(/Vida/);
    h.hp = 1;
    expect(metaAction(run, h.owner, heal)).toBeNull();
    expect(h.hp).toBe(1 + Math.ceil(heroMaxHp(h) * 0.3));
    const offers = run.merchant!.offers[h.owner]!;
    expect(offers.some(({ product }) => product.kind === 'intel')).toBe(false);
    offers.push({ product: { kind: 'intel' }, price: 25, left: 1 });
    const copy: RunState = JSON.parse(JSON.stringify(run));
    migrateRun(copy);
    const intel = purchase(copy, h, 'intel');
    expect(metaAction(copy, h.owner, intel)).toMatch(/mapa/);
    expect(copy.heroes[0]!.gold).toBe(975);
    expect(copy.merchant!.offers[h.owner]![intel.index]!.left).toBe(1);
    const ups = JSON.stringify([h.boons, h.ups]);
    expect(metaAction(run, h.owner, purchase(run, h, 'upgrade'))).toBeNull();
    expect(JSON.stringify([h.boons, h.ups])).not.toBe(ups);
    const learned = [...h.boons];
    expect(metaAction(run, h.owner, purchase(run, h, 'learn'))).toBeNull();
    expect(h.boons.length).toBe(learned.length + 1);
    expect(h.gold).toBe(805);
  });

  it('mantiene el catálogo legado para diarios, guardados anteriores y otras zonas', () => {
    const run = fixture();
    leaveNode(run);
    delete run.merchantV;
    migrateRun(run);
    run.step = 1;
    run.at = 0;
    chooseNode(run, 0);
    expect(run.shop?.length).toBeGreaterThan(0);
    expect(run.merchant).toBeUndefined();
    leaveNode(run);
    run.merchantV = 1;
    run.zone = 1;
    run.step = 1;
    run.at = 0;
    chooseNode(run, 0);
    expect(run.shop?.length).toBeGreaterThan(0);
    expect(run.merchant).toBeUndefined();
    const daily = newRun('TEST', 1, [{ cls: 'arquero', owner: 'h', name: 'H', routes: ['base'] }], { daily: '2026-12-02' });
    expect(daily.merchantV).toBeUndefined();
  });
});
