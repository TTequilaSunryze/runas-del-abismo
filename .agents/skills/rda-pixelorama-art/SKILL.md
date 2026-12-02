---
name: rda-pixelorama-art
description: Producir, adaptar, retocar y evaluar arte pixel art de Runas del Abismo con Pixelorama (PXO/PNG), especialmente iconografía, materiales y UI, siguiendo la biblioteca aprobada y obteniendo aprobación artística antes de integrar.
---

# Arte de Runas del Abismo en Pixelorama

Obligatoria para cualquier producción, adaptación o retoque en Pixelorama y para revisar sus resultados. Se descubre en `.agents/skills/` dentro del repositorio; también puede invocarse con `$rda-pixelorama-art`. No autoriza por sí sola iniciar fases, modificar el juego ni reemplazar recursos existentes.

## 1. Establecer el estándar antes de dibujar

Lee desde la raíz `AGENTS.md`, `docs/arte/DIRECTIVA_ARTISTICA.md` (ART.001) y [referencias visuales](references/referencias.md). Abre **visualmente** los PNG reales aprobados y las capturas pertinentes; inspecciona el PXO correspondiente, sus capas y dimensiones, no solo el nombre o manifiesto. Compara a tamaño nativo y ampliación entera sin suavizado. Selecciona referentes por motivo, material, profundidad, escala y contexto; documenta cuáles y por qué. La existencia de un archivo integrado no demuestra aprobación.

El estándar es el refinamiento de ART.UI.02.1 (lotes A/B/C y logotipo dorado), no el primer borrador ART.UI.02 ni los iconos de mapa ART.UI.06.1, rechazados por el director como ejemplo de calidad. Estos últimos se estudian únicamente para detectar defectos, nunca se usan como plantilla artística.

## 2. Reutilizar > adaptar > crear

1. Busca en los manifiestos y bibliotecas existentes un motivo aprobado que resuelva la función. Reutiliza el PNG/PXO original si encaja; evita duplicar catálogos y fuentes.
2. Si no basta, adapta una copia editable del máster aprobado; conserva la escala, anclaje, silueta, lenguaje material y cortes cuando proceda. No alteres el original.
3. Solo si no existe alternativa adecuada, crea una pieza. Define primero la silueta y espacio negativo; construye masas y planos de material, después relieve, luces y ornamento. Haz varias pasadas de refinamiento visual: compara, corrige clusters, reequilibra contraste y comprueba la lectura a 1×. No des por bueno el primer dibujo.

**Regla de acabado:** rectángulos, polígonos, elipses, líneas, símbolos geométricos o plantillas creadas con scripts no son acabado artístico final. Pueden servir como boceto o construcción de base; la pieza debe recibir refinamiento artístico real, con decisiones locales sobre píxeles, material, relieve y forma. Se permite automatización técnica (recortes, exportación, empaquetado PXO, paletas, comparativas, validación de píxeles, montaje). No presentar un script que genera formas planas como sustituto del trabajo de dibujo. Un PXO editable y una exportación exacta solo prueban validez técnica.

## 3. Dirección artística operativa

- Usa la paleta y escalas reales de las referencias (ver guía). Crea rampas discretas coherentes con cada material; las sombras tienden a violáceos oscuros, medios a hierro/bronce/piedra y luces cálidas al oro envejecido. Reserva crema brillante para reflejos puntuales, no rellenos. Colores funcionales (amatista, carmesí, verde) tienen sombras y luces propias; evita saturación uniforme.
- Dibuja clusters de píxeles conectados, escalones deliberados y superficies con planos distinguibles. No disperses ruido de un píxel por toda la pieza. En metal, biseles e incisiones; en cuero, pliegues y costuras; en piedra, facetas y fracturas; en cristal, caras y brillo localizado. La textura debe apoyar volumen, no ser decoración aleatoria.
- Establece dirección de luz consistente con el máster y la escena; construye luz, medio tono, sombra propia y oclusión. Rompe los contornos en las caras iluminadas con tonos del material; conserva sombra más profunda donde se solapan planos. No impongas un perfil negro uniforme a toda pieza ni ilumines todos sus bordes por igual.
- Primero reconocimiento por silueta sin texto ni color; luego contraste interno y un único foco. Revisa espacio negativo y evita que motivos distintos se conviertan en el mismo bloque. Ornamentación gótica mediante puntas, remates escalonados, engastes o grabado selectivo; no llenar el icono de filigrana ilegible. Ajusta densidad al tamaño nativo y a la importancia semántica.
- Respeta retícula, proporciones, recortes y escalas enteras, vecino más cercano. No AA, blur, gradientes suaves, emoji, iconos vectoriales genéricos, efectos web modernos ni interpolación. Conserva estados distinguibles también sin depender del color.

## 4. Entrega previa: puerta de aprobación

Trabaja en una ubicación de propuesta separada de producción. No sustituyas PNG/PXO vigentes, no cambies catálogos ni integres la propuesta en las rutas que consume el juego antes de aprobación. Cada recurso nuevo debe tener PXO genuino, abierto/editable en Pixelorama (capas semánticas útiles, tamaño correcto), y PNG RGBA exportado desde él. Reabre y verifica dimensiones/capas; compara píxel a píxel el PNG exportado con el fotograma compuesto. Registra versión y método de comprobación. Sigue el esquema del manifiesto aprobado: id, rutas PXO y PNG, ancho/alto, escala, anclaje, cortes, estado, repetición, origen (reutilizado/adaptado/nuevo), máster y licencia/procedencia. No copiar arte de otros juegos.

Prepara una galería identificada por id con referencias aprobadas y propuestas lado a lado: 1× real, ampliación entera para inspección, fondo transparente y fondo real. Incluye todos los estados/tipos del lote y evidencia a 1280×720 y 1920×1080 a tamaño efectivo de juego; usa composición de evaluación o prueba local aislada, identificando explícitamente si es montaje o ejecución real. No confundir un montaje con captura runtime. Después de aprobación/integración autorizada, captura el runtime real en ambas resoluciones, conforme a ART.001. Si no puedes comprobar runtime antes de integrar, declara pendiente esa comprobación y solicita revisión de la propuesta sin fingirla.

Puntúa cada pieza con la rúbrica de la guía y presenta las diferencias, defectos pendientes, fuentes y galería al director. Espera **aprobación explícita** de ese lote y versión antes de integrar recursos nuevos. El silencio, un build correcto, una exportación válida ni la aprobación de otro lote equivalen a aprobación. Si rechaza, registra el motivo, itera sobre esa versión y vuelve a presentar comparativas; no publiques la pieza por defecto. Respeta las fases y alcance ya autorizados.

Si las herramientas disponibles solo permiten generar primitivas o exportar y no permiten refinamiento visual suficiente (o no puedes abrir/verificar PXO), declara el bloqueo con evidencia. Propón adaptar un máster aprobado, importar un boceto raster basado en una referencia artística aprobada y refinarlo manualmente en Pixelorama, o pedir colaboración del director/artista. No afirmes que la calidad se ha alcanzado ni integres una solución provisional.

## 5. Checklist antes de solicitar aprobación

- [ ] ART.001 leído; referencias aprobadas reales inspeccionadas y nombradas; candidatos no aprobados etiquetados.
- [ ] Reutilización/adaptación justificada antes de crear; máster original intacto.
- [ ] Refinamiento real: clusters, silueta, rampas, luz, material, contornos, contraste y detalle comprobados a 1×.
- [ ] PXO abierto y editable, PNG exportado y cotejado, retícula y transparencia correctas; manifiesto y licencia registrados.
- [ ] Comparativa 1× y ampliada; composición en ambos tamaños objetivo; ejecución real distinguida de montaje.
- [ ] Rúbrica por pieza superada; limitaciones declaradas; galería previa entregada.
- [ ] Aprobación explícita de la versión registrada antes de integración (si falta, quedarse en propuesta).
- [ ] Solo tras integración autorizada: capturas reales de ambos tamaños y build exigido por AGENTS.md; sin cambios ajenos.
