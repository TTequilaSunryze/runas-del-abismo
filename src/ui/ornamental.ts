/**
 * ART.GLOBAL.02 — componentes ornamentales compartidos de la interfaz.
 *
 * Una única biblioteca (public/ui/ornamental-global, originales B01–B10 del director) para la
 * banda superior, los medallones de acción, la barra de vida y escudo, el volumen, los paneles de
 * consulta y las cartelas de aviso. Sólo presentación: la semántica (data-act, aria-*, teclado)
 * la ponen los llamadores y las reglas siguen en el motor.
 */
import './ornamental.css';
import './ornamentalComponents.css';
import './ornamentalScreens.css';

/** Raíz de los recursos de ejecución de la biblioteca ornamental. */
export const ORNAMENTAL = `${import.meta.env.BASE_URL}ui/ornamental-global/`;

/** Iconos ornamentales de alta definición: lámina B07 (navegación y cámara) y lámina B11 (ART.GLOBAL.02.3:
 *  mapa, ficha del héroe, abandonar expedición, grimorio, grupo y mochila). */
export type OrnamentalIcon = 'sonido' | 'silencio' | 'acercar' | 'alejar' | 'centrar' | 'recorrido' | 'ayuda' | 'runas'
  | 'mapa' | 'ficha' | 'abandonar' | 'grimorio' | 'grupo' | 'mochila';

export const ornamentalIconUrl = (name: OrnamentalIcon): string => `${ORNAMENTAL}icono-${name}.png`;

/** Icono ornamental B07/B11 (alta definición, escalado suave) para un medallón. */
export const ornamentalIcon = (name: OrnamentalIcon): string =>
  `<img class="orn-icon" data-orn-icon="${name}" src="${ornamentalIconUrl(name)}" alt="" draggable="false">`;

/** Icono ornamental en línea con el texto (pestañas de la ficha). */
export const ornamentalInlineIcon = (name: OrnamentalIcon): string =>
  `<img class="gi orn-gi" src="${ornamentalIconUrl(name)}" alt="" draggable="false">`;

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

/* ---------------------------------------------------------------------------------------------------------
 * ART.GLOBAL.03 — componentes ornamentales C01–C07 (botones, pestañas, marco maestro, filas y desplazamiento).
 * Las reglas visuales viven en ornamentalComponents.css; aquí sólo hay marcado común y la precarga de estados.
 * --------------------------------------------------------------------------------------------------------- */

/** Jerarquía de acción: C01 principal, C02 secundaria (por defecto) y C03 destructiva. */
export type OrnButtonVariant = 'pri' | 'sec' | 'danger';

/** Clases del botón ornamental: el llamador conserva sus clases funcionales (mini, pri, danger…). */
export const ornButtonClass = (variant: OrnButtonVariant = 'sec', size: '' | 'sm' | 'lg' = ''): string =>
  `orn-btn${variant === 'sec' ? '' : ` ${variant}`}${size ? ` orn-${size}` : ''}`;

/** Botón ornamental con la semántica que pase el llamador (data-act, data-id, aria-*, disabled, tooltip). */
export function ornButton(label: string, attrs: string, variant: OrnButtonVariant = 'sec', size: '' | 'sm' | 'lg' = '', extraClass = ''): string {
  return `<button type="button" class="${ornButtonClass(variant, size)}${extraClass ? ` ${extraClass}` : ''}" ${attrs}>${label}</button>`;
}

const C = `${ORNAMENTAL}c/`;
/** Estados que sólo aparecen al interactuar: se precargan para que el primer hover no parpadee. */
const PRELOAD = [
  ...['principal', 'secundario', 'peligro'].flatMap((v) => ['hover', 'pulsado', 'deshabilitado'].flatMap((s) => [`boton-${v}-${s}`, `boton-${v}-${s}-centro`])),
  ...['hover', 'seleccionado', 'deshabilitado'].flatMap((s) => [`pestana-${s}`, `pestana-${s}-cresta`]),
  'fila-hover', 'fila-seleccionado', 'fila-deshabilitado',
  ...['hover', 'pulsado'].flatMap((s) => ['arriba', 'abajo', 'centro', 'rombo'].map((p) => `desplazamiento-tirador-${s}-${p}`)),
];
let preloaded = false;
/** Precarga única de los estados de interacción de C01–C07 (sin efecto en entornos sin DOM). */
export function preloadOrnamentalComponents(): void {
  if (preloaded || typeof Image === 'undefined') return;
  preloaded = true;
  for (const name of PRELOAD) new Image().src = `${C}${name}.webp`;
}
if (typeof window !== 'undefined') window.setTimeout(preloadOrnamentalComponents, 0);
