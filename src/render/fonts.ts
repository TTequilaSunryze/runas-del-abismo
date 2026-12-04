/**
 * Roles tipográficos del texto dibujado en canvas (tablero y efectos). Replican los de la interfaz DOM
 * («Roles tipográficos» en `src/ui/style.css`, excepción tipográfica de ART.001):
 * - Inter 600 para cifras chicas, contadores, nombres sobre el tablero y avisos funcionales.
 * - Inter 400 para el texto de lectura del tooltip del tablero.
 * - Pixelify Sans 700 para los números grandes de impacto (daño y curación flotantes, previsiones grandes).
 * Los glifos sueltos (▼, !, ✋…) no son texto de lectura y conservan su fuente propia.
 */
const READ = "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif";
const TITLE = "'Pixelify Sans', 'Pixelify Portada', monospace";

/** Etiqueta o cifra chica (Inter 600). */
export const labelFont = (px: number): string => `600 ${px}px ${READ}`;
/** Texto de lectura (Inter 400). */
export const readFont = (px: number): string => `400 ${px}px ${READ}`;
/** Número grande de impacto (Pixelify Sans 700). */
export const impactFont = (px: number): string => `700 ${px}px ${TITLE}`;
