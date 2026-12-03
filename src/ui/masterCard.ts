/** Carta maestra ART.UI.08.1. Solo presentación: el consumidor aporta los datos y decide las acciones. */
import './masterCard.css';

export type CardVariant = 'spell' | 'rune-common' | 'rune-rare' | 'rune-legendary' | 'evolution' | 'relic' | 'consumable' | 'narrative';
export type CardState = 'normal' | 'selected' | 'locked' | 'acquired' | 'sold' | 'unavailable';
export interface MasterCardData {
  id: string;
  variant: CardVariant;
  name: string;
  category: string;
  art: string;
  artNative?: number;
  cost?: string;
  costIcon?: string;
  stats?: ReadonlyArray<readonly [string, string]>;
  description: string;
  descriptionLabel?: string;
  conditions?: readonly string[];
  detail?: string;
  progress?: string;
  slots?: readonly { label: string; art?: string }[];
  options?: readonly { label: string; hint: string }[];
  stateReason?: string;
  /** Adaptación de densidad a espacios de revisión, sin cambiar la anatomía. */
  density?: 'compact';
  actionLabel?: string;
}
const STATE_TEXT: Record<CardState, string> = {
  normal: 'Disponible', selected: 'Seleccionada', locked: 'Bloqueada',
  acquired: 'Adquirida', sold: 'Vendido', unavailable: 'No disponible',
};
const asset = (path: string) => import.meta.env.BASE_URL + path;
function element<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  el.className = cls;
  if (text !== undefined) el.textContent = text;
  return el;
}
function picture(src: string, cls: string): HTMLImageElement {
  const img = element('img', cls); img.src = src; img.alt = ''; img.draggable = false; return img;
}

/** Un artículo legible incluso bloqueado. La acción es un botón nativo, no un div clicable. */
export function masterCard(data: MasterCardData, initial: CardState = 'normal', onSelect?: (id: string, option?: number) => void) {
  const card = element('article', 'master-card');
  card.dataset.variant = data.variant;
  if (data.density) card.dataset.density = data.density;
  card.dataset.cardId = data.id;
  const heading = element('header', 'mc-heading');
  heading.append(element('p', 'mc-category', data.category), element('h3', 'mc-name', data.name));
  if (data.cost) {
    const cost = element('span', 'mc-cost');
    if (data.costIcon) cost.append(picture(data.costIcon, 'mc-cost-icon'));
    cost.append(element('span', '', data.cost)); heading.append(cost);
  }
  card.append(heading);
  const art = element('div', 'mc-art');
  const img = picture(data.art, 'mc-illustration');
  if (data.artNative) img.style.setProperty('--art-size', `${data.artNative}px`);
  art.append(img);
  if (data.variant.startsWith('rune')) art.append(picture(asset('ui/art-ui-02-1/pedestal-runa.png'), 'mc-pedestal'));
  const mark = element('span', 'mc-mark');
  art.append(mark); card.append(art);
  const body = element('div', 'mc-body');
  if (data.stats?.length) {
    const list = element('dl', 'mc-stats');
    for (const [label, value] of data.stats) {
      const row = element('div', 'mc-stat');
      row.append(element('dt', '', label), element('dd', '', value)); list.append(row);
    }
    body.append(list);
  }
  if (data.descriptionLabel) body.append(element('p', 'mc-description-label', data.descriptionLabel));
  body.append(element('p', 'mc-description', data.description));
  if (data.conditions?.length) {
    const list = element('ul', 'mc-conditions');
    data.conditions.forEach(s => list.append(element('li', '', s))); body.append(list);
  }
  if (data.detail) body.append(element('p', 'mc-detail', data.detail));
  if (data.progress) body.append(element('p', 'mc-detail', data.progress));
  if (data.slots?.length) {
    const sockets = element('div', 'mc-sockets');
    for (const slot of data.slots) {
      const row = element('span', 'mc-socket');
      const icon = element('span', 'mc-socket-icon');
      if (slot.art) icon.append(picture(slot.art, ''));
      row.append(icon, element('span', '', slot.label)); sockets.append(row);
    }
    body.append(sockets);
  }
  card.append(body);
  const footer = element('footer', 'mc-footer');
  const status = element('p', 'mc-state');
  footer.append(status);
  const reason = element('p', 'mc-state-reason');
  footer.append(reason);
  const buttons: HTMLButtonElement[] = [];
  let state = initial;
  function button(label: string, option?: number, hint?: string) {
    const btn = element('button', 'mc-action', label);
    btn.type = 'button';
    btn.setAttribute('aria-label', `${label}: ${data.name}`);
    if (hint) btn.append(element('span', 'mc-hint', hint));
    btn.addEventListener('click', () => {
      if (state !== 'normal' && state !== 'selected') return;
      onSelect?.(data.id, option);
    });
    buttons.push(btn); footer.append(btn);
  }
  if (onSelect) {
    if (data.options?.length) data.options.forEach((o, i) => button(o.label, i, o.hint));
    else button(data.actionLabel ?? 'Seleccionar');
  }
  card.append(footer);
  function setState(next: CardState, selectedOption?: number) {
    state = next; card.dataset.state = next;
    status.textContent = STATE_TEXT[next];
    reason.textContent = next === 'locked' || next === 'unavailable' ? data.stateReason ?? '' : '';
    mark.replaceChildren();
    if (next === 'locked' || next === 'sold') mark.append(picture(asset(`ui/art-ui-02/sello-${next === 'locked' ? 'bloqueado' : 'vendido'}.png`), 'mc-seal'));
    for (const [index, btn] of buttons.entries()) {
      btn.setAttribute('aria-disabled', String(next !== 'normal' && next !== 'selected'));
      if (!data.options?.length) {
        btn.textContent = next === 'selected' ? 'Deseleccionar' : next === 'normal' ? data.actionLabel ?? 'Seleccionar' : STATE_TEXT[next];
        btn.setAttribute('aria-label', `${btn.textContent}: ${data.name}`);
        btn.setAttribute('aria-pressed', String(next === 'selected'));
      } else btn.setAttribute('aria-pressed', String(next === 'selected' && index === selectedOption));
    }
  }
  setState(initial);
  return { element: card, setState };
}
