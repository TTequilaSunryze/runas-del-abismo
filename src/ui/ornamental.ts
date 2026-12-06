/**
 * ART.GLOBAL.02 — componentes ornamentales compartidos de la interfaz.
 *
 * Una única biblioteca (public/ui/ornamental-global, originales B01–B10 del director) para la
 * banda superior, los medallones de acción, la barra de vida y escudo, el volumen, los paneles de
 * consulta y las cartelas de aviso. Sólo presentación: la semántica (data-act, aria-*, teclado)
 * la ponen los llamadores y las reglas siguen en el motor.
 */
import './ornamental.css';

/** Raíz de los recursos de ejecución de la biblioteca ornamental. */
export const ORNAMENTAL = `${import.meta.env.BASE_URL}ui/ornamental-global/`;

/** Iconos ornamentales de alta definición de la lámina B07. */
export type OrnamentalIcon = 'sonido' | 'silencio' | 'acercar' | 'alejar' | 'centrar' | 'recorrido' | 'ayuda' | 'runas';

export const ornamentalIconUrl = (name: OrnamentalIcon): string => `${ORNAMENTAL}icono-${name}.png`;

/** Icono B07 (alta definición, escalado suave) para un medallón. */
export const ornamentalIcon = (name: OrnamentalIcon): string =>
  `<img class="orn-icon" src="${ornamentalIconUrl(name)}" alt="" draggable="false">`;

/** Icono pixel art aprobado dentro de un medallón: se conserva a escala entera y nítida. */
export const pixelMedalIcon = (src: string): string =>
  `<img class="orn-icon pixel" src="${src}" alt="" draggable="false">`;

/**
 * Medallón de acción B02 (normal, hover/foco, seleccionado; pulsado y deshabilitado derivados).
 * `attrs` lleva la semántica completa del botón: data-act, data-id, aria-label, aria-pressed, tooltip.
 */
export function medal(attrs: string, icon: string, extraClass = ''): string {
  return `<button type="button" class="orn-medal${extraClass ? ` ${extraClass}` : ''}" ${attrs}>${icon}</button>`;
}

/** Versión DOM del medallón para componentes que construyen nodos (cámara del mapa). */
export function medalElement(label: string, icon: OrnamentalIcon, onClick: () => void): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'orn-medal';
  button.setAttribute('aria-label', label);
  button.dataset.tip = `<b>${label}</b>`;
  button.innerHTML = ornamentalIcon(icon);
  button.addEventListener('click', onClick);
  return button;
}

/** Separador vertical B10 entre grupos de la banda superior. */
export const ornamentalSeparator = '<i class="orn-sep" aria-hidden="true"></i>';

/** Avisa a los componentes que reservan espacio (cámara del mapa) de que el HUD superior cambió. */
export function announceHudLayout(): void {
  window.dispatchEvent(new Event('rda-hud-layout'));
}
