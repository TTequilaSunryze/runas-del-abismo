import { CONSUMABLES, MAX_CONSUMABLE } from '../content/boons';
import { learnedOf, skillsFull } from '../core/classes/redesign';
import { SPELLS } from '../core/classes/spells';
import { BOON_MODS } from '../core/boonmods';
import { RARITY2_NAME, RUNES2, SLOT_NAME2 } from '../core/runes2';
import { UPGRADES } from '../core/upgrades';
import { merchantIntel, merchantNodeKey, merchantProblem, merchantSockets, type MerchantOffer, type MerchantPurchase } from '../game/merchant';
import { heroMaxHp, NODE_NAME, POTION_HEAL, replaceRunes, type HeroSave, type RunState } from '../game/run';
import { esc, mine } from './ctx';
import { iconUrl } from './gameicons';
import { advanceBar } from './panels';
import { rune2Stone } from './runes2';

const TABS = { rune: 'Runas', provision: 'Provisiones', service: 'Servicios' } as const;
let tab: keyof typeof TABS = 'rune';
let visit = '';
let expanded = -1;

export function merchantTab(id: string): void {
  if (Object.hasOwn(TABS, id)) {
    tab = id as keyof typeof TABS;
    expanded = -1;
  }
}

export function merchantExpand(index: number): void {
  expanded = expanded === index ? -1 : index;
}

function purchaseButton(action: MerchantPurchase, label: string): string {
  return `<button class="pri" data-act="merchantbuy" data-id="${esc(JSON.stringify(action))}">${esc(label)}</button>`;
}

function card(run: RunState, h: HeroSave, offer: MerchantOffer, index: number): string {
  const product = offer.product;
  const action: MerchantPurchase = { a: 'merchantbuy', nonce: run.merchant!.nonce, index, left: offer.left };
  const problem = merchantProblem(run, h, offer);
  const icon = (id: string): string => `<img class="merchant-icon" src="${iconUrl(id)}" alt="">`;
  let title = '', body = '', art = '', choices = '';
  switch (product.kind) {
    case 'rune': {
      const r = RUNES2[product.id]!;
      title = r.name;
      art = rune2Stone(r.id, 'tabindex="-1"', true);
      body = `${RARITY2_NAME[r.rarity]} · ${SLOT_NAME2[r.slot]} — ${r.text}`;
      if (expanded === index && !problem) choices = merchantSockets(h, r.id).map(({ spell, replace }) =>
        purchaseButton({ ...action, target: spell, replace }, replace
          ? `${SPELLS[spell]!.name} · sustituir ${RUNES2[replace]?.name ?? replace}`
          : `Engarzar en ${SPELLS[spell]!.name}`)).join('');
      break;
    }
    case 'provision':
      title = CONSUMABLES[product.id]!.name;
      art = icon(product.id);
      body = `${SPELLS[product.id]!.text} Llevas ${h.bag2[product.id] ?? 0}/${MAX_CONSUMABLE}.`;
      break;
    case 'heal':
      title = 'Curación inmediata';
      art = icon('pocion');
      body = `Recuperas hasta el ${POTION_HEAL * 100} % de tu vida máxima. Vida actual ${h.hp}/${heroMaxHp(h)}.`;
      break;
    case 'upgrade': {
      const { spell, up } = product.option;
      title = 'Mejora de hechizo';
      art = icon('pergamino');
      const mod = BOON_MODS[up] ?? UPGRADES[up];
      body = `${SPELLS[spell]!.name} · ${mod?.name ?? up}${mod?.text ? ' — ' + mod.text : ''}`;
      break;
    }
    case 'learn':
      title = 'Aprendizaje de hechizo';
      art = icon('pergamino');
      body = `${SPELLS[product.id]!.name} — ${SPELLS[product.id]!.text}`;
      if (expanded === index && !problem && skillsFull(h)) choices = learnedOf(h).map((replace) => {
        const { lost } = replaceRunes(h, replace, product.id);
        const warning = lost.length ? ` · pierdes ${lost.map((id) => RUNES2[id]?.name ?? id).join(', ')}` : '';
        return purchaseButton({ ...action, replace }, `Sustituir ${SPELLS[replace]!.name}${warning}`);
      }).join('');
      break;
    case 'intel':
      title = 'Información de exploración';
      art = icon('mapa_rollo');
      body = 'Revela tipos de salas conectadas hasta dos filas por delante.';
      if (!offer.left) {
        const known = run.map.flatMap((row, i) => row.flatMap((kind, j) =>
          i > run.step && h.merchantIntel?.includes(merchantNodeKey(i, j))
            ? [`Sala ${i + 1}, ruta ${j + 1} · ${NODE_NAME[kind].replace(/^\S+\s/, '')}`] : []));
        if (known.length) body = known.join(' · ');
      } else {
        const count = merchantIntel(run, h).length;
        body += ` Salas nuevas ${count}.`;
      }
      break;
  }
  const pick = product.kind === 'rune' || product.kind === 'learn' && skillsFull(h);
  const control = problem ? `<button disabled>${esc(problem)}</button>`
    : pick ? `<button class="pri" data-act="merchantexpand" data-id="${index}" aria-expanded="${expanded === index}">${expanded === index ? 'Cancelar' : 'Elegir destino'}</button>`
      : purchaseButton(action, 'Comprar');
  return `<article class="wcard merchant-card">
    <div class="merchant-card-head">${art}<div><h3>${esc(title)}</h3><span class="sm">Existencias ${offer.left}</span></div></div>
    <p>${esc(body)}</p><div class="merchant-price">${icon('oro')}<b>${offer.price} oro</b>${control}</div>
    ${choices ? `<div class="merchant-choices">${choices}</div>` : ''}
  </article>`;
}

export function merchantWindow(run: RunState): string {
  const inv = run.merchant!;
  const h = mine(run);
  if (visit !== inv.nonce) { visit = inv.nonce; tab = 'rune'; expanded = -1; }
  const base = import.meta.env.BASE_URL;
  const cards = h ? (inv.offers[h.owner] ?? []).map((offer, index) => {
    const kind = offer.product.kind;
    return (kind === 'rune' || kind === 'provision' ? kind : 'service') === tab ? card(run, h, offer, index) : '';
  }).join('') : '';
  const tabs = Object.entries(TABS).map(([id, label]) => `<button type="button" class="${id === tab ? 'on' : ''}" aria-pressed="${id === tab}" data-act="merchanttab" data-id="${id}">${label}</button>`).join('');
  return `<section class="merchant" aria-label="El Mercader Errante">
    <div class="merchant-scene" style="--merchant-room:url('${base}bg/mercader.jpg');--merchant-idle:url('${base}npc/mercader_idle.png')">
      <img class="merchant-static" src="${base}npc/mercader.png" alt="">
      <div class="merchant-idle" role="img" aria-label="El mercader junto a su puesto"></div>
      <header class="merchant-title">
        <img src="${base}npc/mercader_retrato.jpg" alt="">
        <div><h2>El Mercader Errante</h2><p>«Mirad despacio. El Abismo no devuelve el cambio.»</p></div>
      </header>
    </div>
    <div class="merchant-counter">
      <div class="merchant-toolbar"><nav aria-label="Categorías de la tienda">${tabs}</nav>
        ${h ? `<strong class="merchant-gold"><img src="${iconUrl('oro')}" alt="">${h.gold} oro</strong>` : ''}</div>
      <div class="merchant-cards">${cards || `<p>${h ? 'Sin ofertas en esta categoría.' : 'Estás observando la visita.'}</p>`}</div>
      <footer>${advanceBar(run, 'Salir de la tienda →')}</footer>
    </div>
  </section>`;
}
