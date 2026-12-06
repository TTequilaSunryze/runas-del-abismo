/** Cámara de recompensas ART.UI.08.5.C: composición sin reglas ni acceso a la sesión. */
import './rewardStage.css';

export interface RewardStageView {
  title: string;
  subtitle: string;
  summary: readonly { label: string; value: string; icon: string }[];
  cards: readonly HTMLElement[];
  status: string;
  action?: { label: string; onPress: () => void };
  /** Controles ya validados por el consumidor (voto, espera, cancelar, etc.). */
  footerControls?: readonly HTMLElement[];
  inspect?: () => void;
  inspectLabel?: string;
  /** Perfil cinematográfico, compartido por futuras recompensas compatibles. */
  presentation?: 'ornamental';
  /** La misma cámara utiliza el panorama aprobado de su familia. */
  ornamentalBackground?: 'rune' | 'relic' | 'spell';
  instruction?: string;
  /** Identidad estable de la oferta, también al recibir un redibujado cooperativo. */
  offerIdentity?: string;
}

const pages = new Map<string, number>();

function node<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, value?: string): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag); el.className = cls;
  if (value !== undefined) el.textContent = value;
  return el;
}

function button(label: string, onPress: () => void, primary = false) {
  const el = node('button', primary ? 'rs-button rs-primary' : 'rs-button', label);
  el.type = 'button'; el.addEventListener('click', onPress); return el;
}

/** Las cartas y acciones proceden del consumidor. No se conceden ni consumen premios aquí. */
export function rewardStage(view: RewardStageView) {
  const stage = node('section', `reward-chamber${view.presentation==='ornamental'?' ornamental-stage':''}`);
  if(view.ornamentalBackground)stage.dataset.rewardKind=view.ornamentalBackground;
  stage.setAttribute('aria-label', view.title);
  const header = node('header', 'rs-header');
  const heading = node('div', 'rs-heading');
  heading.append(node('h1', 'rs-title', view.title), node('p', 'rs-subtitle', view.subtitle));
  if(view.instruction)heading.append(node('p','orc-instruction',view.instruction));
  const summary = node('div', 'rs-summary');
  for (const entry of view.summary) {
    const item = node('span', 'rs-received');
    const img = node('img', 'rs-icon'); img.src = entry.icon; img.alt = '';
    item.append(img, node('span', '', `${entry.label} ${entry.value}`)); summary.append(item);
  }
  if (view.inspect) summary.append(button(view.inspectLabel??'Ver resumen', view.inspect));
  header.append(heading, summary);
  const choices = node('div', 'rs-choices');
  choices.setAttribute('aria-label', 'Opciones de recompensa');
  const footer = node('footer', 'rs-footer');
  const status = node('p', 'rs-status', view.status); status.setAttribute('role', 'status');
  footer.append(status);
  if (view.action) footer.append(button(view.action.label, view.action.onPress, true));
  if (view.footerControls) footer.append(...view.footerControls);
  if (view.presentation === 'ornamental' && view.cards.length >= 5) {
    const key = view.offerIdentity ?? view.title;
    const total = Math.ceil(view.cards.length / 3);
    let current = Math.min(pages.get(key) ?? 0, total - 1);
    const groups: HTMLElement[] = [];
    for (let i = 0; i < total; i++) {
      const group = node('div', 'rs-page');
      group.append(...view.cards.slice(i * 3, i * 3 + 3)); groups.push(group); choices.append(group);
    }
    const nav = node('nav', 'rs-pagination'); nav.setAttribute('aria-label', 'Páginas de recompensas');
    const label = node('span', 'rs-page-count'); label.setAttribute('aria-live', 'polite');
    const previous = button('←', () => update(current - 1)); previous.setAttribute('aria-label','Ofertas anteriores');
    const next = button('→', () => update(current + 1)); next.setAttribute('aria-label','Ofertas siguientes');
    function update(page: number) {
      current = Math.max(0, Math.min(total - 1, page)); pages.set(key, current);
      if (pages.size > 64) pages.delete(pages.keys().next().value!);
      groups.forEach((g, i) => {g.hidden = i !== current; g.inert = i !== current;});
      label.textContent = `${current * 3 + 1}–${Math.min(view.cards.length, (current + 1) * 3)} de ${view.cards.length}`;
      previous.disabled = current === 0; next.disabled = current === total - 1;
    }
    nav.append(previous, label, next); footer.prepend(nav); update(current);
  } else {
    choices.append(...view.cards);
    if (view.presentation === 'ornamental' && view.cards.length === 4) stage.dataset.density = 'four';
  }
  stage.append(header, choices, footer);
  return { element: stage, setStatus(text: string) { status.textContent = text; } };
}
