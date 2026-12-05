# ART.REL.02.2 + ART.REL.03 — piloto de nueve reliquias

**Estado:** adaptación inicial y presentación funcional autorizadas por la dirección artística. Pendiente aprobación visual del piloto antes de adaptar las otras 103 piezas. No se declara terminada ART.REL.02.2 ni ART.REL.04.

## Auditoría

Se preservan byte a byte las 28 láminas JPEG de `Reliquias.zip` (1024×1024, retícula 2×2), sin borrar ni modificar el ZIP recibido. `inventario-originales.json` registra los nombres y SHA-256. Se inspeccionaron los 28 motivos agrupados en dos hojas de auditoría numeradas. `manifiesto.json` contiene 112 filas, todas con ID/nombre del catálogo, lámina lógica, archivo real, cuadrante (1=superior izquierda; 2=derecha; 3=inferior izquierda; 4=derecha), coordenadas 512×512, SHA-256 individual y estado. Hay 28 hashes de original distintos y 112 hashes de cuadrantes distintos. El orden de entradas del ZIP **no** coincide con el orden lógico; la correspondencia visual comprobada es:

| Familia | Índices de archivo en orden lógico |
| --- | --- |
| REL.C.01–12 | 04, 09, 05, 08, 10, 01, 07, 12, 11, 02, 06, 03 |
| REL.R.01–10 | 24, 19, 21, 25, 23, 28, 22, 27, 20, 26 |
| REL.L.01–05 | 18, 17, 16, 14, 15 |
| REL.M.01 | 13 (C49, C50, L21, L22) |

No se han creado ni regenerado ilustraciones. Los marcos común, raro y legendario de ART.UI.02.1 y los botones maestros ya aprobados son la referencia contextual; el PXO de carta legendaria de 33×33 tiene Material, Relieve y Detalle. Comparamos el recurso aprobado de tienda por lectura de materiales, escala y separación de rareza, sin copiar su motivo.

## Piloto

| ID | Nombre | Lámina / cuadrante | Máster / PNG |
| --- | --- | --- | --- |
| C01 | Colmillo de lobo | REL.C.01 / 1 | C01.pxo / C01.png |
| C20 | Anillo de protección | REL.C.05 / 4 | C20.pxo / C20.png |
| C35 | Reloj de arena | REL.C.09 / 3 | C35.pxo / C35.png |
| R01 | Máscara de furia | REL.R.01 / 1 | R01.pxo / R01.png |
| R02 | Sangre de dragón | REL.R.01 / 2 | R02.pxo / R02.png |
| R25 | Botas del espectro | REL.R.07 / 1 | R25.pxo / R25.png |
| L02 | Corona de la masacre | REL.L.01 / 2 | L02.pxo / L02.png |
| L04 | Espejo del caos | REL.L.01 / 4 | L04.pxo / L04.png |
| L22 | Piedra de la trascendencia | REL.M.01 / 4 | L22.pxo / L22.png |

Los recortes se procesaron por vecino más cercano, con proporción original, margen de al menos 4 px a lo largo del eje mayor y centrado en 64×64 RGBA. Se elimina el fondo conectado desde el exterior (no un borrado global de colores), con limpieza de píxeles aislados de máscara. El anillo y el reloj recibieron máscaras manuales específicas para conservar los huecos; las auras de botas y tres legendarias tienen alpha discreto sólo en la periferia, manteniendo el contorno central. En particular, una primera máscara elíptica del anillo perforaba su metal y se descartó en favor de coordenadas del hueco real. `piloto-comparativa.png` es la comparación no runtime de original → 32/64/128 → fondo claro a 128.

Los nueve OpenRaster de intercambio se abrieron gráficamente en **Pixelorama 1.2.4** con dos capas (Reliquia y Retoque) y se guardaron individualmente como PXO auténticos. Los nueve se reabrieron para exportación vía CLI; se comprobó la capa raster editable contra el candidato, RGBA exacta, alpha y píxeles opacos exactos. En las cuatro auras semitransparentes el compositor de Pixelorama produce una diferencia máxima de un nivel RGB por redondeo, registrada en `verificacion.json`; el PNG utilizado es el exportado por el editor, no el candidato. Los nueve tienen transparencia exterior y ningún marco ni texto incrustado. Los avisos de shaders/señales de Godot quedan registrados, con código 0 y archivos válidos. No se fabricó ningún PXO por script.

Autorrevisión: los nueve conservan silueta, material, luz, identidad y proporción; a 32 px se reconoce el motivo aunque se pierde microdetalle inevitable (particularmente el espejo/aura y el grabado del anillo). A 64/128 mantienen lectura y separación tonal. No se han simplificado diseños ni cuantizado las rampas del original; el JPG conserva su naturaleza comprimida. Las auras se sostienen sobre el fondo oscuro aprobado y son transparentes fuera de su motivo. La aprobación final de la adaptación sigue siendo del director, no de esta comprobación técnica.

## Presentación integrada

- Sólo las nueve rutas de arte del piloto se actualizan en `src/core/relicCatalog.ts`; los 103 IDs restantes conservan temporalmente sus recursos previos. Nombres, rarezas, descripciones, condiciones, efectos, adquisición, balance y guardados siguen intactos.
- `src/ui/relicView.ts`/`.css`: barra individual horizontal sin ranuras vacías y con iconos de 32 px, marcos de rareza existentes, rueda/controles de desplazamiento sólo con desbordamiento, preservación de posición en redibujados, foco y tooltip. En el HUD se reserva espacio dentro de la banda existente; en pantallas estrechas los textos de ubicación se pueden consultar completos por ayuda nativa y los avisos del combate se desplazan sin aumentar la altura de la banda. No cambia el rectángulo real del tablero. Los valores dinámicos se leen del estado del héroe/unidad; la interfaz no invoca funciones que inicialicen ni muten los contadores.
- `src/ui/panels.ts`, `inspect.ts`: inventario personal de 64 px, ficha de compañeros (estadísticas, grupo y ficha de combate) de sólo lectura. `app.ts` monta tras cada redibujado; `narrativeEvent.ts` lo mantiene también durante decisiones narrativas. `rewardChamber.ts` muestra ilustraciones de 128 px, texto/rareza y acción existentes; se preserva el marco/retícula y el flujo de elección.

## Validación

Evidencia real de Chromium, `docs/evidencia/ART.REL.02.2`, mediante `tools/arte/captura-art-rel-piloto.cjs` y una expedición local desechable. Se prueban las dos resoluciones, cámara de las tres rarezas (ofertas de demostración con IDs del catálogo), adquisición directa real, cero/una/nueve/112 reliquias, orden, scroll horizontal, ficha propia y de compañero, mapa, mercader, descanso, acontecimiento narrativo y combate. Se compara el rectángulo del tablero antes/después de quitar la barra en el mismo combate. Los 112 tooltips tienen nombre, rareza, efecto y condiciones reales; se verifican específicamente los contadores L02 y C20 con estados de prueba, y los PNG del piloto a 32, 64 y 128. No se presenta la fixture de 112 reliquias como partida jugada. Dos pestañas con BroadcastChannel real comprueban la adquisición individual, sincronización y recuperación de estado sin intercambio de propietarios. La prueba existente de runas/cooperativo cubre reanudación, reconexión y los contadores de L18.

Pruebas solicitadas: `npx vitest run tests/relics.test.ts tests/core.test.ts tests/g3_combate.test.ts tests/arquitecto2.test.ts tests/pistolero2.test.ts tests/tejedora2.test.ts tests/acechador2.test.ts tests/barbaro2.test.ts tests/carcelero.test.ts tests/tres-clases2.test.ts tests/zorro.test.ts tests/runas2.test.ts tests/run.test.ts`: **334 aprobadas de 335**, incluidas 137 de reliquias. El único fallo (`tests/run.test.ts:34`, flujo de evento histórico que espera `run.event.result`) se reproduce con el catálogo original sin cambio artístico; no se modifica por estar fuera de alcance. Ningún fallo nuevo identificado. Build TypeScript/Vite correcto.

Reproducción: `npm run dev -- --port 5194`; `node tools/arte/captura-art-rel-piloto.cjs` con Playwright disponible. La auditoría (`tools/arte/auditar-reliquias.py`) y la preparación (`preparar-reliquias-piloto.py`) son reproducibles; el segundo script sólo crea los 9 ORA candidatos. Guardarlos en Pixelorama antes de ejecutar `verificar-reliquias-piloto.py`, que reexporta y coteja. `RELIC_ZIP` y `PIXELORAMA_EXE` permiten usar instalaciones distintas.

El 5 de diciembre de 2026 la dirección artística aprobó explícitamente los nueve pilotos y autorizó los 103 restantes, su integración y publicación. El piloto queda preservado sin modificar sus nueve PXO ni PNG; la continuación se documenta en [ART.REL.02.3](../ART.REL.02.3/LEEME.md).
