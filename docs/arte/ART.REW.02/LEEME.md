# Directiva maestra · ART.RUN.02 + ART.SPELL.01–02 + ART.REW.01–02

## Biblioteca y dirección artística

Se conservan A01–A13, las 90 runas, las 112 reliquias y los iconos existentes de hechizos. No se genera ni sustituye ninguna ilustración. A14–A16 provienen de los tres originales aprobados facilitados por dirección (JPEG, aunque la especificación nombra sus destinos PNG). Los originales se preservan byte a byte; los PXO son proyectos nativos de Pixelorama 1.2.4, guardados con dos capas, `Original adaptado` y `Retoque`; reabiertos y reexportados por Pixelorama, no simulados.

| ID | Máster | Runtime | Verificación |
|---|---|---|---|
| A14 Biblioteca del Abismo | 1376 × 768 RGBA | WebP 142 416 bytes | Δ RGBA 0 |
| A15 Medallón | 1024 × 1024 RGBA | PNG 987 186 bytes | Δ RGBA ≤ 1 |
| A16 Medallón iluminado | 1024 × 1024 RGBA | PNG 1 186 994 bytes | Δ RGBA ≤ 1 |

Los medallones comparten centro y escala; se ha eliminado el fondo JPEG exterior e interior preservando metal, sombras y partículas con transparencia parcial. A16 es el marco completo iluminado: el selector cambia una única imagen de fondo, nunca superpone dos metales. [Manifiesto y hashes](../ART.REL.05.3/manifiesto.json), [comparativa documental de originales/exportaciones](../../evidencia/ART.REW.02/comparativa-recursos.jpg). Referencia directa: marco A01, iluminación A04, textura A05, separador A09 y encabezado A10, cámara A13. Se conserva Lora en los perfiles cinematográficos autorizados; los iconos siguen con nearest neighbor.

## Decisiones de implementación

- **ART.RUN.02:** `runeAltar.ts/css` sustituye los grandes botones rectangulares sólo en la recompensa personal, no en la tienda. Medallón, icono, nombre, estado textual, tooltip y todos los engarces reales. La incompatibilidad (incluido ID repetido) viene de `runeRewardChoice`/`placeProblem`; no se añaden límites ni ranuras vacías. La lista se adapta con filas y, si un caso extremo supera la altura, desplazamiento de la lista de destinos, no de la carta. Volver cancela y Engarzar confirma mediante la autoridad existente.
- **ART.SPELL.01:** `spellRewardData.ts` adapta las ofertas del motor al mismo `masterCard` y `ornamentalRewardCard`, metal neutro sin rareza ficticia. Estadísticas destacadas (PA, daño, curación, escudo, alcance cuando existen), nombre, tipo, texto funcional y condiciones. La carta completa elige; consulta secundaria con clic derecho o I, y llamada visible si hay texto excepcional que no cabe. Mantiene sustitución de habilidad cuando corresponde. Personaje, resumen y relato se consultan sin consumir la oferta.
- **ART.SPELL.02:** `upgradePreview` toma una copia aislada de `HeroSave`, aplica `applySpellUpgrade` y resuelve `heroSpec` + `spellOf` exactamente como el juego. La comparación usa valores efectivos antes/después, incluyendo runas, mejoras previas y evoluciones. Presenta beneficios numéricos, efectos añadidos/retirados, y los cambios múltiples; no calcula cifras de combate condicionadas por estados todavía inexistentes. Para opciones de acontecimiento que además sortean mejoras, se explica la parte aleatoria sin avanzar RNG ni presentar valores ficticios. El progreso (máx. 3 mejoras) queda separado del engarce ilimitado. Ofertas mixtas conservan los perfiles semánticos individuales en una misma retícula.
- **ART.REW.01:** causa original: tarjetas con ancho fijo, fila flex y scroll horizontal a partir de cuatro. Ahora `rewardStage` define una retícula compartida: 1–3 conservan la composición anterior, cuatro completas con perfil compacto (302 px a 1280 y 430 px a 1920), cinco o más se dividen en páginas de hasta tres, con contador de rango/total y botones anterior/siguiente. La página se mantiene por identidad de oferta al volver del altar o al redibujar en cooperativo. No se cambian los índices que recibe el anfitrión ni se reordenan o regeneran premios. Los textos largos no crean barras de desplazamiento dentro de ninguna carta: consulta íntegra accesible en diálogo separado, con retorno de foco.
- **ART.REW.02:** recompensas de combate, santuario, tesoro, sala de bendiciones y acontecimientos comparten la cámara. Las ofertas pendientes de acontecimientos narrativos aparecen tras leer y continuar el recibo, y la escena subyacente no se pierde ni recibe acciones mientras la cámara está abierta. La variante histórica de runas del sistema anterior y las bendiciones/evoluciones no incluidas en la directiva conservan sus rutas; no se cambia la lógica de progresión. La adquisición/mejora por servicios del mercader no se rediseña.

## Evidencia runtime

Chromium real, 1280 × 720 y 1920 × 1080; partidas locales desechables creadas por el motor. Para pruebas de extremos y cantidades mayores de las disponibles naturalmente se cargaron ofertas controladas con IDs y textos reales sin alterar el catálogo. Las comparativas JPG reúnen dos capturas reales: antes, versión publicada previa (`5cd0653`, base textual `ce21a8a`); después, cámara actual con los mismos ejemplos. Los PNG independientes son la evidencia runtime.

| Caso | 1280 × 720 | 1920 × 1080 |
|---|---|---|
| Altar: normal, seleccionado e incompatible | [PNG](../../evidencia/ART.REW.02/altar-seleccionado-1280.png) | [PNG](../../evidencia/ART.REW.02/altar-seleccionado-1920.png) |
| Adquisición | [PNG](../../evidencia/ART.REW.02/spell-3-1280.png) | [PNG](../../evidencia/ART.REW.02/spell-3-1920.png) |
| Mejora numérica y especial | [PNG](../../evidencia/ART.REW.02/up-3-1280.png) | [PNG](../../evidencia/ART.REW.02/up-3-1920.png) |
| Mejora múltiples propiedades | [PNG](../../evidencia/ART.REW.02/mejora-multiple-1280.png) | [PNG](../../evidencia/ART.REW.02/mejora-multiple-1920.png) |
| Cuatro runas | [PNG](../../evidencia/ART.REW.02/rune-4-1280.png) | [PNG](../../evidencia/ART.REW.02/rune-4-1920.png) |
| Cuatro hechizos | [PNG](../../evidencia/ART.REW.02/spell-4-1280.png) | [PNG](../../evidencia/ART.REW.02/spell-4-1920.png) |
| Cinco ofertas | [PNG](../../evidencia/ART.REW.02/spell-5-1280.png) | [PNG](../../evidencia/ART.REW.02/spell-5-1920.png) |
| Seis ofertas, segunda página | [PNG](../../evidencia/ART.REW.02/rune-6-pagina2-1280.png) | [PNG](../../evidencia/ART.REW.02/rune-6-pagina2-1920.png) |
| Extremas de catálogo | [PNG](../../evidencia/ART.REW.02/hechizos-extremos-1280.png) | [PNG](../../evidencia/ART.REW.02/hechizos-extremos-1920.png) |
| Acontecimiento EVR.006, recompensa real | [PNG](../../evidencia/ART.REW.02/acontecimiento-hechizos-1280.png) | [PNG](../../evidencia/ART.REW.02/acontecimiento-hechizos-1920.png) |
| Cooperativo | [PNG](../../evidencia/ART.REW.02/coop-hechizos-1280.png) | [PNG](../../evidencia/ART.REW.02/coop-hechizos-1920.png) |
| Altar antes/después | [JPG](../../evidencia/ART.REW.02/comparativa-altar-1280.jpg) | [JPG](../../evidencia/ART.REW.02/comparativa-altar-1920.jpg) |
| Adquisición antes/después | [JPG](../../evidencia/ART.REW.02/comparativa-spell-1280.jpg) | [JPG](../../evidencia/ART.REW.02/comparativa-spell-1920.jpg) |
| Mejora antes/después | [JPG](../../evidencia/ART.REW.02/comparativa-up-1280.jpg) | [JPG](../../evidencia/ART.REW.02/comparativa-up-1920.jpg) |

## Pruebas y auditoría

- Pruebas runtime `captura-art-rew-02.cjs`: 1, 2, 3, 4, 5, 6 y 8 ofertas en cada una de las cuatro familias, consulta completa, selección normal/incompatible, cancelación, engarce y elección de hechizo/mejora. [Mediciones](../../evidencia/ART.REW.02/mediciones.json).
- `auditar-cartas-ornamentales.cjs`: recorrido completo de 112 reliquias y 90 runas en ambas resoluciones, verificando geometría, paginación y consulta accesible. [Resultados](../../evidencia/ART.REW.02/catalogos.json). `captura-art-rew-rutas.cjs`: los 48 hechizos avanzados de ocho clases, nombres y textos extremos, mejoras de varios parámetros, resumen, ficha de personaje, relato de santuario, renovación C49 y rechazo. En el acontecimiento narrativo EVR.006 se abre la recompensa al pulsar Continuar y puede aprenderse el hechizo.
- `captura-art-rew-coop.cjs`: anfitrión e invitado independientes, ofertas reales de cinco mediante C47/R38 y C48/R40, selección en segunda página, sincronización, instantánea local y reconexión en ambas resoluciones. Sin intervenir datos remotos de jugadores.
- `tests/artRewardPreview.test.ts`: tres pruebas agregadas, comparación exacta con el motor, conservación del estado, efectos individuales/acumulados de las cuatro reliquias de ampliación (incluida la caducidad de la primera oferta adicional por zona) y fracción de daño fuera del centro del área (75% real frente al 50% genérico heredado). En el perfil ornamental se explican también las pasadas repetidas al 50% sin modificar el motor.
- Suite completa original: 1087 pruebas, 1038 pasan, 47 fallan, 2 omitidas. Suite final: 1090 pruebas, 1041 pasan, 47 fallan, 2 omitidas. Mismos nombres de los 47 fallos y mismo fallo de carga de `iso.test.ts`. [Comparación exacta](pruebas-comparadas.json); no se intervienen los fallos históricos. `npm run build` correcto, conserva aviso de chunks grandes.
- Las pruebas y la modificación son de presentación; `src/core`, `src/game`, catálogos, probabilidades, progreso, guardados y originales existentes permanecen intactos. No se inicia balance.

## Archivos

`src/ui/rewardStage.ts/css`, `rewardChamber.ts`, `ornamentalRewardCard.ts/css`, `masterCard.ts`, `runeAltar.ts/css`, `runes2.ts`, `spellRewardData.ts`, `panels.ts`, `app.ts`. Biblioteca y directiva, herramientas de preparación y capturas `tools/arte/`, y evidencias en `docs/evidencia/ART.REW.02`.

La aprobación artística definitiva corresponde al director después de revisar las capturas del runtime.
