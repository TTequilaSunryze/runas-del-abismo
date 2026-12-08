import { CONSUMABLES, MAX_CONSUMABLE } from '../content/boons';
import { learnedOf, skillsFull } from '../core/classes/redesign';
import { SPELLS } from '../core/classes/spells';
import { BOON_MODS } from '../core/boonmods';
import { RARITY2_CSS, RARITY2_NAME, RUNES2, SLOT_NAME2 } from '../core/runes2';
import { UPGRADES } from '../core/upgrades';
import { merchantProblem, merchantSockets, type MerchantOffer, type MerchantPurchase } from '../game/merchant';
import { heroMaxHp, POTION_HEAL, replaceRunes, runeSkills, type HeroSave, type RunState } from '../game/run';
import { runeTargetList } from './runes2';
import { esc, mine } from './ctx';
import { iconUrl } from './gameicons';
import { advanceBar } from './panels';

const TABS = { rune: 'Runas', provision: 'Provisiones', service: 'Servicios' } as const;
let tab: keyof typeof TABS = 'rune';
let visit = '';
let expanded = -1;
/** Hechizo elegido como destino de la runa desplegada (solo interfaz: el anfitrión valida al comprar). */
let target = '';
let stock: number[] = [];

export function merchantTab(id: string): void {
  if (Object.hasOwn(TABS, id)) {
    tab = id as keyof typeof TABS;
    expanded = -1;
    target = '';
  }
}

export function merchantExpand(index: number): void {
  expanded = expanded === index ? -1 : index;
  target = '';
}

/** Selecciona (o deselecciona) el hechizo de destino de la runa desplegada. */
export function merchantTarget(spell: string): void {
  target = target === spell ? '' : spell;
}

function purchaseButton(action: MerchantPurchase, label: string): string {
  return `<button class="orn-btn pri" data-act="merchantbuy" data-id="${esc(JSON.stringify(action))}">${esc(label)}</button>`;
}

function card(run: RunState, h: HeroSave, offer: MerchantOffer & { product: Exclude<MerchantOffer['product'], { kind: 'intel' }> }, index: number): { card: string; choices: string } {
  const product = offer.product;
  const action: MerchantPurchase = { a: 'merchantbuy', nonce: run.merchant!.nonce, index, left: offer.left };
  const problem = merchantProblem(run, h, offer);
  const icon = (id: string): string => `<img class="merchant-icon" src="${iconUrl(id)}" alt="">`;
  let title = '', body = '', art = '', choices = '', rarity = 0;
  let type: string = product.kind === 'provision' ? 'Consumible' : 'Servicio';
  switch (product.kind) {
    case 'rune': {
      const r = RUNES2[product.id]!;
      title = r.name;
      art = `<img class="merchant-rune" src="${import.meta.env.BASE_URL}icons/runes2/${r.id}.png" alt="">`;
      rarity = RARITY2_CSS[r.rarity];
      type = `${RARITY2_NAME[r.rarity]} · ${SLOT_NAME2[r.slot]}`;
      body = r.text;
      if (expanded === index && !problem) {
        // Todos los hechizos que admiten runas; los que no pueden recibirla, deshabilitados con su motivo.
        const sockets = merchantSockets(h, r.id);
        const skills = runeSkills(h);
        const targets = sockets.flatMap(({ spell, problem: reason }) => {
          const def = skills.find((s) => s.id === spell)?.def;
          return def ? [{ id: spell, def, cls: h.cls, slots: h.skillRunes?.[spell], problem: reason, available: !reason }] : [];
        });
        if (!targets.some((t) => t.id === target && t.available)) target = targets.filter((t) => t.available).length === 1 ? targets.find((t) => t.available)!.id : '';
        const confirm = target
          ? purchaseButton({ ...action, target }, 'Comprar y engarzar')
          : `<button class="orn-btn pri" disabled>Comprar y engarzar</button>`;
        choices = `${runeTargetList(targets, target, 'merchanttarget', String(index))}<div class="merchant-confirm">${confirm}</div>`;
      }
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
  }
  const pick = product.kind === 'rune' || product.kind === 'learn' && skillsFull(h);
  const selected = !!choices;
  const sold = !offer.left && product.kind === 'rune';
  const control = sold ? '<span class="merchant-sold">Vendido</span>'
    : problem ? `<button disabled>${esc(problem)}</button>`
    : pick ? `<button class="orn-btn pri" data-act="merchantexpand" data-id="${index}" aria-expanded="${expanded === index}">${expanded === index ? 'Cancelar' : 'Elegir destino'}</button>`
      : purchaseButton(action, 'Comprar');
  return {
    card: `<article class="merchant-card${selected ? ' selected' : ''}" data-rarity="${rarity}">
      <div class="merchant-art">${art}</div>
      <div class="merchant-card-head"><h3>${esc(title)}</h3><span>${esc(type)}</span></div>
      <p>${esc(body)}</p>
      <div class="merchant-price">${icon('oro')}<b>${offer.price} oro</b>${product.kind === 'provision' ? `<small>Existencias ${offer.left}</small>` : ''}</div>
      ${control}
    </article>`,
    choices: choices ? `<section class="merchant-choices" aria-label="Destino de ${esc(title)}"><strong>${esc(title)}</strong>${choices}</section>` : '',
  };
}

export function merchantWindow(run: RunState): string {
  const inv = run.merchant!;
  const h = mine(run);
  const key = JSON.stringify([run.code, inv.nonce, h?.owner]);
  if (visit !== key) { visit = key; tab = 'rune'; expanded = -1; target = ''; stock = []; }
  const base = import.meta.env.BASE_URL;
  const offers = h ? inv.offers[h.owner] ?? [] : [];
  // El stock confirmado por el anfitrión activa el gesto visual de compra.
  const purchase = offers.findIndex((offer, index) => stock[index] > offer.left);
  stock = offers.map((offer) => offer.left);
  if (purchase === expanded && purchase !== -1) { expanded = -1; target = ''; }
  const cards = h ? offers.flatMap((offer, index) => {
    const product = offer.product;
    if (product.kind === 'intel') return [];
    const kind = product.kind;
    return (kind === 'rune' || kind === 'provision' ? kind : 'service') === tab ? [card(run, h, { ...offer, product }, index)] : [];
  }) : [];
  const tabs = Object.entries(TABS).map(([id, label]) => `<button type="button" class="${id === tab ? 'on' : ''}" aria-pressed="${id === tab}" data-act="merchanttab" data-id="${id}">${label}</button>`).join('');
  return `<section class="merchant" aria-label="El Mercader Errante">
    <div class="merchant-scene" style="--merchant-idle:url('${base}npc/mercader_idle.png')">
      <img class="merchant-static" src="${base}npc/mercader.png" alt="El mercader junto a su puesto">
      <div class="merchant-idle" role="img" aria-label="El mercader junto a su puesto"></div>
      <header class="merchant-title">
        <h2>Mercader Errante</h2>
        <p>${purchase >= 0 ? '«Que te sirva ahí abajo.»' : '«Mirad despacio. El Abismo no devuelve el cambio.»'}</p>
      </header>
    </div>
    <div class="merchant-counter">
      <div class="merchant-toolbar"><nav aria-label="Categorías de la tienda">${tabs}</nav>
        ${h ? `<strong class="merchant-gold${purchase >= 0 ? ' paid' : ''}"><img src="${iconUrl('oro')}" alt="">${h.gold} oro</strong>` : ''}</div>
      <div class="merchant-cards" style="--merchant-columns:${tab === 'rune' ? 3 : 4}">${cards.map((entry) => entry.card).join('') || `<p>${h ? 'Sin ofertas en esta categoría.' : 'Estás observando la visita.'}</p>`}</div>
      ${cards.find((entry) => entry.choices)?.choices ?? ''}
      <footer>${advanceBar(run, 'Salir de la tienda')}</footer>
    </div>
  </section>`;
}
