# ART.UI.CARD.001 — Estabilidad estructural de las cartas

Directiva permanente emitida por el director artístico. Es requisito de aprobación en todas las pantallas que presentan cartas de hechizos, runas, evoluciones, reliquias, consumibles, recompensas, tienda, forja y grimorio.

## Requisitos

- Todas las cartas de una misma familia visual y pantalla tienen exactamente las mismas dimensiones y posiciones relativas de las áreas de categoría, título, ilustración, estadísticas, descripción, información adicional y acciones. Las rarezas de una familia comparten retícula.
- La categoría, el título (hasta varias líneas), el arte y sus dimensiones, los indicadores, los bloques de texto y los botones tienen espacios reservados por diseño, independientes del contenido.
- El texto puede ajustarse moderadamente dentro de su región, nunca hasta perder legibilidad. Las descripciones y requisitos íntegros están disponibles antes de decidir mediante consulta ampliada accesible con ratón y teclado. No sustituir información necesaria por elipsis sin alternativa.
- Hover, foco, selección, bloqueo, adquisición, cambios de estado y animaciones no modifican tamaños, posiciones o márgenes estructurales. Las animaciones decorativas nunca actúan sobre la caja de la carta.
- Las cartas no provocan desplazamiento global innecesario; las galerías exhaustivas pueden desplazarse para recorrer el catálogo, pero no para acomodar una única carta expandida. En una oferta los botones y las imágenes deben permanecer visibles y alineados.
- Validar a 1280×720 y 1920×1080 con contenidos reales extremos de cada familia pertinente (cortos, largos, títulos multilínea, estados y animaciones). Medir dimensiones y posiciones relativas antes y después; no basta con una captura visual.

## Aplicación al componente maestro

El componente maestro usa una cuadrícula estructural de tamaño explícito por familia y densidad, con regiones fijas y consulta completa. Los perfiles pueden cambiar por viewport o contexto de pantalla, nunca por largo del título, texto, número de cifras o estado individual. La consulta no elige ni modifica recompensas. Las pantallas anteriores que aún no consumen el maestro deberán migrar al mismo contrato durante sus fases autorizadas; no se consideran validadas por el solo hecho de existir esta directiva.
