/** Carta maestra ART.UI.08.1. Solo presentación: el consumidor aporta los datos y decide las acciones. */
import './masterCard.css';
import './cardStructure.css';
import { ornamentalRewardCard } from './ornamentalRewardCard';

/** Engarces que caben en una fila de la carta; a partir de ahí, el último hueco resume el resto («+N»). */
const SOCKETS_VISIBLE = 5;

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
  progressTrack?: { current: number; total: number; offered?: number };
  slots?: readonly { label: string; name?: string; art?: string }[];
  options?: readonly { label: string; hint: string }[];
  stateReason?: string;
  /** Adaptación de densidad a espacios de revisión, sin cambiar la anatomía. */
  density?: 'compact';
  actionLabel?: string;
  /** Perfil compartido de las recompensas ornamentales ART.REL.05. */
  presentation?: 'ornamental';
  rarity?: 'common' | 'rare' | 'legendary';
  /** Aviso opcional cuando el texto completo requiere desplazamiento local. */
  overflowHint?: string;
  /** Nombre de una mejora ofrecida y comparación efectiva calculada por el motor. */
  upgradeName?: string;
  abilityType?: string;
  comparison?: readonly {label:string; before:string; after:string}[];
  /** Información secundaria para consulta ampliada. */
  fullDetails?: readonly string[];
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
  if(data.presentation==='ornamental')return ornamentalRewardCard(data,initial,onSelect);
  const card = element('article', 'master-card');
  card.dataset.structure = 'fixed';
  card.dataset.variant = data.variant;
  if (data.density) card.dataset.density = data.density;
  card.dataset.cardId = data.id;
  const heading = element('header', 'mc-heading');
  heading.append(element('p', 'mc-category', data.category), element('h3', 'mc-name', data.name));
  const primary = element('section', 'mc-primary');
  if (data.cost && !data.metrics?.length) {
    const cost = element('span', 'mc-cost');
    if (data.costIcon) cost.append(picture(data.costIcon, 'mc-cost-icon'));
    cost.append(element('span', '', data.cost)); primary.append(cost);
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
    primary.append(metrics);
    const qualifiers = data.metrics.filter(m => m.detail).map(m => `${m.label}: ${m.detail}`);
    if (qualifiers.length) primary.append(element('p', 'mc-metric-qualifiers', qualifiers.join(' · ')));
  }
  const body = element('div', 'mc-body');
  if (data.stats?.length) {
    const list = element('dl', 'mc-stats');
    for (const [label, value] of data.stats) {
      const row = element('div', 'mc-stat');
      row.append(element('dt', '', label), element('dd', '', value)); list.append(row);
    }
    primary.append(list);
  }
  card.append(primary);
  const copy = element('div', 'mc-copy');
  {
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
  body.append(copy);
  const equipment = element('div', 'mc-equipment');
  if (data.detail) equipment.append(element('p', 'mc-detail', data.detail));
  if (data.progressTrack) {
    const { current, total } = data.progressTrack;
    const progress = element('div', 'mc-progress');
    progress.append(element('span', 'mc-progress-label', `Mejoras · ${current}/${total}`));
    const pips = element('span', 'mc-progress-pips');
    for (let i = 0; i < total; i++) pips.append(picture(asset(`ui/art-ui-02/casilla-${i < current ? 'on' : 'off'}.png`), 'mc-progress-pip'));
    progress.append(pips); equipment.append(progress);
  } else if (data.progress) equipment.append(element('p', 'mc-detail', data.progress));
  if (data.slots?.length) {
    // Cantidad variable de engarces sin cambiar la geometría de la carta (CARD.001): con más de dos, una sola fila de
    // iconos (tipo y nombre quedan en el título y para lectores de pantalla); con más de SOCKETS_VISIBLE, los últimos
    // se resumen en «+N». «Consultar» clona esta región y la hoja de detalle muestra la lista completa con sus nombres.
    const sockets = element('div', 'mc-sockets');
    const dense = data.slots.length > 2, overflow = data.slots.length > SOCKETS_VISIBLE;
    if (dense) sockets.dataset.dense = 'true';
    if (overflow) sockets.dataset.overflow = 'true';
    for (const slot of data.slots) {
      const row = element('span', 'mc-socket');
      const icon = element('span', 'mc-socket-icon');
      if (slot.art) icon.append(picture(slot.art, ''));
      if (slot.art) row.dataset.filled = 'true';
      if (dense) row.title = slot.name ? `${slot.name} · ${slot.label}` : slot.label;
      row.append(icon, element('span', 'mc-socket-label', slot.label));
      if (slot.name) row.append(element('span', 'mc-socket-name', slot.name));
      sockets.append(row);
    }
    if (overflow) {
      const hidden = data.slots.slice(SOCKETS_VISIBLE - 1);
      const more = element('span', 'mc-socket-more', `+${hidden.length}`);
      more.title = hidden.map(s => s.name ?? s.label).join(' · ');
      more.setAttribute('aria-hidden', 'true');
      sockets.append(more);
    }
    equipment.append(sockets);
  }
  body.append(equipment);
  card.append(body);
  const footer = element('footer', 'mc-footer');
  const statusArea = element('div','mc-status-area');
  const status = element('p', 'mc-state');
  statusArea.append(status);
  const reason = element('p', 'mc-state-reason');
  statusArea.append(reason);
  footer.append(statusArea);
  const actions = element('div', 'mc-actions');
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
    buttons.push(btn); actions.append(btn);
  }
  if (onSelect) {
    if (data.options?.length) data.options.forEach((o, i) => button(o.label, i, o.hint));
    else button(data.actionLabel ?? 'Seleccionar');
  }
  const inspect = element('button','mc-inspect','Consultar');
  inspect.type='button'; inspect.setAttribute('aria-label',`Consultar efecto completo: ${data.name}`);
  inspect.addEventListener('click', e => {
    e.stopPropagation();
    const dialog = element('dialog','mc-detail-dialog');
    const sheet = element('div','mc-detail-sheet');
    const title = element('h2','mc-detail-title',data.name); title.id='mc-detail-title';
    dialog.setAttribute('aria-labelledby',title.id);
    sheet.append(element('p','mc-detail-category',data.category),title);
    // Clonar al abrir permite incluir anotaciones reales añadidas por los adaptadores.
    for (const region of [primary, copy, equipment, statusArea]) {
      if (!region.textContent?.trim()) continue;
      const replica = region.cloneNode(true) as HTMLElement;
      replica.removeAttribute('tabindex');
      replica.removeAttribute('role');
      replica.removeAttribute('aria-label');
      sheet.append(replica);
    }
    if (data.options?.length) {
      const options = element('ul','mc-detail-options');
      data.options.forEach(o => options.append(element('li','',`${o.label}: ${o.hint}`)));
      sheet.append(options);
    }
    const close = element('button','mc-inspect','Cerrar consulta'); close.type='button';
    close.addEventListener('click',()=>dialog.close());
    dialog.append(sheet,close);
    dialog.addEventListener('keydown',ev=>{ if(ev.key==='Escape') ev.stopPropagation(); });
    dialog.addEventListener('close',()=>{ dialog.remove(); if(inspect.isConnected) inspect.focus(); },{once:true});
    document.body.append(dialog); dialog.showModal(); close.focus();
  });
  actions.append(inspect); footer.append(actions);
  card.append(footer);
  function setState(next: CardState, selectedOption?: number) {
    state = next; card.dataset.state = next;
    status.textContent = STATE_TEXT[next];
    // «Disponible» no aporta nada si la carta ya tiene su botón (hechizos y reliquias)
    status.hidden = (data.variant === 'spell' || data.variant === 'relic') && next === 'normal' && buttons.length > 0;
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
