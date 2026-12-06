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
  ornamentalBackground?: 'rune' | 'relic';
  instruction?: string;
}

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
  choices.append(...view.cards);
  const footer = node('footer', 'rs-footer');
  const status = node('p', 'rs-status', view.status); status.setAttribute('role', 'status');
  footer.append(status);
  if (view.action) footer.append(button(view.action.label, view.action.onPress, true));
  if (view.footerControls) footer.append(...view.footerControls);
  stage.append(header, choices, footer);
  return { element: stage, setStatus(text: string) { status.textContent = text; } };
}
