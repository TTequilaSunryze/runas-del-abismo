/**
 * ART.HERO.01.2.B · Resolución interna del tablero.
 *
 * Todo el tablero se dibuja en coordenadas de la imagen del escenario (`isoSize()`), pero el lienzo ya no tiene esa
 * resolución: tiene la de la pantalla (su tamaño CSS × devicePixelRatio, acotado). `K` es la relación entre ambas y
 * entra en cada transformación base, así el navegador no vuelve a estirar ni encoger el lienzo (antes lo hacía por CSS
 * con vecino más próximo: ×1,15 a 1920 y ×0,77 a 1280, perdiendo o duplicando columnas de píxeles) y los personajes
 * se pueden componer a la resolución real de la pantalla.
 *
 * Los escenarios siguen dibujándose sin suavizado: con K igual al escalado CSS anterior se ven exactamente igual.
 */
let K = 1;

/** Píxeles del lienzo por píxel de la imagen del escenario. */
export const canvasK = (): number => K;
export function setCanvasK(k: number): void { K = k > 0 && Number.isFinite(k) ? k : 1; }

/** Transformación base (antes `setTransform(1, 0, 0, 1, x, y)`): coordenadas del escenario → píxeles del lienzo. */
export function baseTransform(g: CanvasRenderingContext2D, x = 0, y = 0): void {
  g.setTransform(K, 0, 0, K, x * K, y * K);
}

/** Una transformación afín expresada en coordenadas del escenario, llevada a píxeles del lienzo. */
export function stageTransform(g: CanvasRenderingContext2D, a: number, b: number, c: number, d: number, e: number, f: number): void {
  g.setTransform(a * K, b * K, c * K, d * K, e * K, f * K);
}

/**
 * Tope de la resolución interna: devicePixelRatio hasta 2 y como mucho 2560 × 1440 píxeles de lienzo. Con pantallas de
 * mayor densidad el lienzo se queda en ese tamaño y el navegador lo amplía (con suavizado mínimo): 3840 × 2160 costaba
 * más del doble por fotograma sin una ganancia visible a la escala de las figuras (ver ART.HERO.01.2.B/INFORME.md).
 */
export const MAX_DPR = 2;
export const MAX_CANVAS_PIXELS = 2560 * 1440;
