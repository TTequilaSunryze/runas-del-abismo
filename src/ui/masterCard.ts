/** Carta maestra ART.UI.08.1. Solo presentación: el consumidor aporta los datos y decide las acciones. */
import './masterCard.css';

export type CardVariant = 'spell' | 'rune-common' | 'rune-rare' | 'rune-legendary' | 'evolution' | 'relic' | 'consumable' | 'narrative';
export type CardState = 'normal' | 'selected' | 'locked' | 'acquired' | 'sold' | 'unavailable';
export interface CardMetric {
  key: 'pa' | 'damage' | 'heal' | 'shield' | 'range';
  label: string;
  value: string;
  icon?: string;
  /** Matices de la cifra que deben permanecer visibles. */
  detail?: string;
}
export interface MasterCardData {
  id: string;
  variant: CardVariant;
  name: string;
  category: string;
  art: string;
  artNative?: number;
  cost?: string;
  costIcon?: string;
  metrics?: readonly CardMetric[];
  stats?: ReadonlyArray<readonly [string, string]>;
  description: string;
  descriptionLabel?: string;
  conditions?: readonly string[];
  detail?: string;
  progress?: string;
  progressTrack?: { current: number; total: number };
  slots?: readonly { label: string; name?: string; art?: string }[];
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
  if (data.cost && !data.metrics?.length) {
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
  if (data.metrics?.length) {
    const metrics = element('div', 'mc-metrics');
    for (const metric of data.metrics) {
      const plate = element('div', 'mc-metric' + (metric.key === 'pa' ? ' mc-cost' : ''));
      plate.dataset.metric = metric.key; plate.dataset.value = metric.value;
      plate.append(element('strong', 'mc-metric-value', metric.value));
      const label = element('span', 'mc-metric-label');
      if (metric.icon) label.append(picture(metric.icon, 'mc-metric-icon'));
      label.append(element('span', '', metric.label)); plate.append(label); metrics.append(plate);
    }
    card.append(metrics);
    const qualifiers = data.metrics.filter(m => m.detail).map(m => `${m.label}: ${m.detail}`);
    if (qualifiers.length) card.append(element('p', 'mc-metric-qualifiers', qualifiers.join(' · ')));
  }
  const body = element('div', 'mc-body');
  if (data.stats?.length) {
    const list = element('dl', 'mc-stats');
    for (const [label, value] of data.stats) {
      const row = element('div', 'mc-stat');
      row.append(element('dt', '', label), element('dd', '', value)); list.append(row);
    }
    body.append(list);
  }
  const copy = element('div', 'mc-copy');
  if (data.density === 'compact') {
    copy.tabIndex = 0;
    copy.setAttribute('role', 'region');
    copy.setAttribute('aria-label', `Descripción y condiciones completas de ${data.name}; desplázate si es necesario`);
    copy.addEventListener('keydown', e => {
      if (copy.scrollHeight <= copy.clientHeight) return;
      const target = ({ Home: 0, End: copy.scrollHeight, PageUp: copy.scrollTop - copy.clientHeight,
        PageDown: copy.scrollTop + copy.clientHeight, ArrowUp: copy.scrollTop - 24, ArrowDown: copy.scrollTop + 24 } as Record<string, number>)[e.key];
      if (target === undefined) return;
      e.preventDefault(); e.stopPropagation(); copy.scrollTop = target;
    });
  }
  if (data.descriptionLabel) copy.append(element('p', 'mc-description-label', data.descriptionLabel));
  const description = element('p', 'mc-description', data.description);
  if (data.description.length <= 110) description.classList.add('mc-description-short');
  copy.append(description);
  if (data.conditions?.length) {
    const list = element('ul', 'mc-conditions');
    data.conditions.forEach(s => list.append(element('li', '', s))); copy.append(list);
  }
  if (data.detail) copy.append(element('p', 'mc-detail', data.detail));
  body.append(copy);
  const equipment = element('div', 'mc-equipment');
  if (data.progressTrack) {
    const { current, total } = data.progressTrack;
    const progress = element('div', 'mc-progress');
    progress.append(element('span', 'mc-progress-label', `Mejoras · ${current}/${total}`));
    const pips = element('span', 'mc-progress-pips');
    for (let i = 0; i < total; i++) pips.append(picture(asset(`ui/art-ui-02/casilla-${i < current ? 'on' : 'off'}.png`), 'mc-progress-pip'));
    progress.append(pips); equipment.append(progress);
  } else if (data.progress) equipment.append(element('p', 'mc-detail', data.progress));
  if (data.slots?.length) {
    const sockets = element('div', 'mc-sockets');
    for (const slot of data.slots) {
      const row = element('span', 'mc-socket');
      const icon = element('span', 'mc-socket-icon');
      if (slot.art) icon.append(picture(slot.art, ''));
      if (slot.art) row.dataset.filled = 'true';
      row.append(icon, element('span', 'mc-socket-label', slot.label));
      if (slot.name) row.append(element('span', 'mc-socket-name', slot.name));
      sockets.append(row);
    }
    equipment.append(sockets);
  }
  if (equipment.childElementCount) body.append(equipment);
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
    status.hidden = data.variant === 'spell' && next === 'normal' && buttons.length > 0;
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
