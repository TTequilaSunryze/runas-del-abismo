---
name: rda-pixelorama-art
description: Reutilizar, adaptar, refinar, organizar y evaluar arte pixel art de Runas del Abismo con Pixelorama (PXO/PNG), a partir de recursos e imágenes originales aprobados por el director artístico, obteniendo su aprobación antes de integrar.
---

# Arte de Runas del Abismo en Pixelorama

Obligatoria para cualquier producción, adaptación o retoque en Pixelorama y para revisar sus resultados. Se descubre en `.agents/skills/` dentro del repositorio; también puede invocarse con `$rda-pixelorama-art`. No autoriza por sí sola iniciar fases, modificar el juego ni reemplazar recursos existentes.

## 1. Establecer el estándar antes de dibujar

Lee desde la raíz `AGENTS.md`, `docs/arte/DIRECTIVA_ARTISTICA.md` (ART.001) y [referencias visuales](references/referencias.md). Abre **visualmente** los PNG reales aprobados y las capturas pertinentes; inspecciona el PXO correspondiente, sus capas y dimensiones, no solo el nombre o manifiesto. Compara a tamaño nativo y ampliación entera sin suavizado. Selecciona referentes por motivo, material, profundidad, escala y contexto; documenta cuáles y por qué. La existencia de un archivo integrado no demuestra aprobación.

El estándar es el refinamiento de ART.UI.02.1 (lotes A/B/C y logotipo dorado), no el primer borrador ART.UI.02 ni los iconos de mapa ART.UI.06.1, rechazados por el director como ejemplo de calidad. Estos últimos se estudian únicamente para detectar defectos, nunca se usan como plantilla artística.

## 2. Producción basada en imágenes originales aprobadas

Directiva permanente para todas las fases de producción artística: Codex no es el responsable principal de crear ilustraciones de alta exigencia artística. Su función es adaptar, refinar, organizar e implementar mediante Pixelorama los recursos gráficos proporcionados y aprobados por el director artístico. Se aplica a iconos ilustrados, cartas, marcos ornamentados, personajes, enemigos y jefes, escenarios, objetos y consumibles, runas y hechizos, efectos visuales y recursos gráficos narrativos.

### Orden obligatorio de actuación

1. Busca en los manifiestos y bibliotecas existentes un motivo aprobado que resuelva la función. Reutiliza el PNG/PXO original si encaja; evita duplicar catálogos y fuentes.
2. Si no basta, comprueba si existe una imagen original o un máster aprobado que pueda adaptarse. Trabaja sobre una copia editable; conserva la escala, anclaje, silueta, lenguaje material y cortes cuando proceda. No alteres el original.
3. Si no existe un original adecuado, solicita directamente al director las imágenes necesarias conforme al apartado siguiente.
4. Espera a recibir y confirmar los originales aprobados antes de empezar a producir los recursos afectados. No interpretes su ausencia como autorización para dibujarlos o generarlos desde cero.
5. Adapta y refina los recursos mediante Pixelorama.
6. Presenta la adaptación y sus comparativas para aprobación explícita.
7. Integra únicamente los recursos y versiones aprobados, dentro de la fase autorizada.

### Solicitud obligatoria de recursos

Presenta al director una petición concreta por recurso o lote que incluya:

- Nombre e identificador estable de cada recurso, cantidad total y variantes o fotogramas necesarios.
- Resolución recomendada de cada imagen original y dimensiones finales usadas en el juego (verifica el destino real).
- Distribución de las láminas: filas, columnas, orden, tamaño de celda, márgenes y separación cuando corresponda; si son archivos independientes, indícalo.
- Perspectiva e iluminación acordes a las referencias aprobadas.
- Fondo y transparencia requeridos, así como referencias artísticas verificadas.
- Nombres de los archivos originales solicitados.
- Prompts completos en inglés para generar las imágenes: motivos, estilo pixel art gótico, composición, perspectiva, iluminación, paleta/materiales, distribución, formato y restricciones pertinentes. Deben corresponder a los recursos identificados, sin pedir al director que improvise la especificación.

Declara bloqueada únicamente la parte afectada por los originales que faltan y continúa las tareas independientes ya autorizadas. No generes por tu cuenta las imágenes solicitadas ni comiences a producirlas mientras esperas, salvo autorización expresa del director para esa creación concreta.

### Adaptación en Pixelorama

Una vez recibidas las imágenes aprobadas, conserva los originales intactos, registra su procedencia y trabaja sobre copias. Separa las piezas de las láminas respetando sus celdas, anclajes y fotogramas; elimina correctamente los fondos y verifica la transparencia y los bordes. Adapta resolución y cuadrícula de píxeles, corrige imperfecciones y refina clusters, relieve, luz y ornamento sin sacrificar la calidad, composición o silueta originales. Realiza varias pasadas de comparación y comprueba la lectura a 1×. Organiza las capas semánticas editables, genera PXO genuinos, exporta los PNG desde Pixelorama y comprueba su legibilidad al tamaño real de implementación. Si la reducción deteriora excesivamente la imagen o elimina rasgos esenciales, solicita una nueva versión con dimensiones adecuadas; nunca la sustituyas por un dibujo simplificado.

### Límites de la creación directa

Queda prohibido crear ilustraciones complejas desde cero sin autorización expresa, sustituir imágenes aprobadas por dibujos geométricos, usar scripts de dibujo como sustituto del trabajo artístico, reducir la calidad para acelerar la producción o integrar sin aprobación artística.

Se permite la creación directa de elementos técnicos simples (separadores, indicadores básicos o máscaras) cuando no haya alternativa reutilizable, dentro del alcance autorizado y cumpliendo ART.001 y los estándares de esta skill. Para esos elementos, o una creación artística excepcional expresamente autorizada, define primero silueta y espacio negativo; construye masas y planos de material, después relieve, luces y ornamento. Compara, corrige clusters, reequilibra contraste y comprueba la lectura a 1×. No des por bueno el primer dibujo. Una autorización para crear no equivale a aprobación para integrar.

**Regla de acabado:** rectángulos, polígonos, elipses, líneas, símbolos geométricos o plantillas creadas con scripts no son acabado artístico final. Pueden servir como boceto o construcción de base; la pieza debe recibir refinamiento artístico real, con decisiones locales sobre píxeles, material, relieve y forma. Se permite automatización técnica (recortes, exportación, empaquetado PXO, paletas, comparativas, validación de píxeles, montaje). No presentar un script que genera formas planas como sustituto del trabajo de dibujo. Un PXO editable y una exportación exacta solo prueban validez técnica.

## 3. Dirección artística operativa

- Usa la paleta y escalas reales de las referencias (ver guía). Crea rampas discretas coherentes con cada material; las sombras tienden a violáceos oscuros, medios a hierro/bronce/piedra y luces cálidas al oro envejecido. Reserva crema brillante para reflejos puntuales, no rellenos. Colores funcionales (amatista, carmesí, verde) tienen sombras y luces propias; evita saturación uniforme.
- Dibuja clusters de píxeles conectados, escalones deliberados y superficies con planos distinguibles. No disperses ruido de un píxel por toda la pieza. En metal, biseles e incisiones; en cuero, pliegues y costuras; en piedra, facetas y fracturas; en cristal, caras y brillo localizado. La textura debe apoyar volumen, no ser decoración aleatoria.
- Establece dirección de luz consistente con el máster y la escena; construye luz, medio tono, sombra propia y oclusión. Rompe los contornos en las caras iluminadas con tonos del material; conserva sombra más profunda donde se solapan planos. No impongas un perfil negro uniforme a toda pieza ni ilumines todos sus bordes por igual.
- Primero reconocimiento por silueta sin texto ni color; luego contraste interno y un único foco. Revisa espacio negativo y evita que motivos distintos se conviertan en el mismo bloque. Ornamentación gótica mediante puntas, remates escalonados, engastes o grabado selectivo; no llenar el icono de filigrana ilegible. Ajusta densidad al tamaño nativo y a la importancia semántica.
- Respeta retícula, proporciones, recortes y escalas enteras, vecino más cercano. No AA, blur, gradientes suaves, emoji, iconos vectoriales genéricos, efectos web modernos ni interpolación. Conserva estados distinguibles también sin depender del color.

## 4. Entrega previa: puerta de aprobación

Trabaja en una ubicación de propuesta separada de producción. No sustituyas PNG/PXO vigentes, no cambies catálogos ni integres la propuesta en las rutas que consume el juego antes de aprobación. Cada recurso nuevo debe tener PXO genuino, abierto/editable en Pixelorama (capas semánticas útiles, tamaño correcto), y PNG RGBA exportado desde él. Reabre y verifica dimensiones/capas; compara píxel a píxel el PNG exportado con el fotograma compuesto. Registra versión y método de comprobación. Sigue el esquema del manifiesto aprobado: id, rutas PXO y PNG, ancho/alto, escala, anclaje, cortes, estado, repetición, origen (reutilizado/adaptado/nuevo), máster y licencia/procedencia. No copiar arte de otros juegos.

Prepara una galería identificada por id con referencias aprobadas y propuestas lado a lado: **imagen original aprobada → adaptación en Pixelorama → resultado al tamaño real de implementación**, a 1× real, ampliación entera para inspección, fondo transparente y fondo real. Si es un elemento técnico de creación directa o una excepción autorizada sin original, decláralo y muestra la referencia aprobada correspondiente. Incluye todos los estados/tipos del lote y evidencia a 1280×720 y 1920×1080 a tamaño efectivo de juego; usa composición de evaluación o prueba local aislada, identificando explícitamente si es montaje o ejecución real. No confundir un montaje con captura runtime. Después de aprobación/integración autorizada, captura el runtime real en ambas resoluciones, conforme a ART.001. Si no puedes comprobar runtime antes de integrar, declara pendiente esa comprobación y solicita revisión de la propuesta sin fingirla.

Puntúa cada pieza con la rúbrica de la guía y presenta las diferencias, defectos pendientes, fuentes y galería al director. Espera **aprobación explícita** de ese lote y versión antes de integrar recursos nuevos. El silencio, un build correcto, una exportación válida ni la aprobación de otro lote equivalen a aprobación. Si rechaza, registra el motivo, itera sobre esa versión y vuelve a presentar comparativas; no publiques la pieza por defecto. Respeta las fases y alcance ya autorizados.

Si las herramientas disponibles solo permiten generar primitivas o exportar y no permiten refinamiento visual suficiente (o no puedes abrir/verificar PXO), declara el bloqueo con evidencia. Propón adaptar un máster aprobado, importar una imagen raster original aprobada y refinarla manualmente en Pixelorama, o pedir colaboración del director/artista. No afirmes que la calidad se ha alcanzado ni integres una solución provisional.

## 5. Checklist antes de solicitar aprobación

- [ ] ART.001 leído; referencias aprobadas reales inspeccionadas y nombradas; candidatos no aprobados etiquetados.
- [ ] Reutilización/adaptación justificada antes de crear; máster e imágenes originales intactos.
- [ ] Original aprobado recibido para cada recurso ilustrado; si falta, solicitud completa con prompts en inglés y parte afectada bloqueada. Creación directa limitada a elementos técnicos simples o excepción expresamente autorizada.
- [ ] Recortes de láminas, transparencia, tamaño y calidad de la adaptación verificados; si la reducción deteriora el original, solicitada una nueva versión.
- [ ] Refinamiento real: clusters, silueta, rampas, luz, material, contornos, contraste y detalle comprobados a 1×.
- [ ] PXO abierto y editable, PNG exportado y cotejado, retícula y transparencia correctas; manifiesto y licencia registrados.
- [ ] Comparativa original aprobado/adaptación/resultado en juego a 1× y ampliada; composición en ambos tamaños objetivo; ejecución real distinguida de montaje.
- [ ] Rúbrica por pieza superada; limitaciones declaradas; galería previa entregada.
- [ ] Aprobación explícita de la versión registrada antes de integración (si falta, quedarse en propuesta).
- [ ] Solo tras integración autorizada: capturas reales de ambos tamaños y build exigido por AGENTS.md; sin cambios ajenos.
