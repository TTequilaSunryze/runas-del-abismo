# ART.REL.02.3 + ART.REL.03 + ART.REL.04 — 112 reliquias definitivas

**Autorización artística:** 05/12/2026. Se conservan las nueve piezas piloto de ART.REL.02.2, sin reexportarlas ni modificar sus bytes. La aprobación autoriza completar y publicar los tres lotes sin pausas intermedias.

## Inventario y auditoría

| Lote | Nuevas | Piloto conservado | Total | Delta RGB máximo de exportación nueva |
| --- | ---: | ---: | ---: | ---: |
| A · Comunes | 47 | 3 | 50 | 0 |
| B · Raras | 37 | 3 | 40 | 1 |
| C · Legendarias | 19 | 3 | 22 | 1 |
| Total | 103 | 9 | 112 | 1 |

El [manifiesto de correspondencias](../ART.REL.02.2/manifiesto.json) contiene los 112 IDs, nombres, láminas, cuadrantes, límites, hashes de original y cuadrante, ruta definitiva de maestro/PNG y SHA-256 de ambos. Se conservan las 28 láminas JPG originales. Los 103 nuevos maestros están en `maestros/`; los nueve anteriores se mantienen en `../ART.REL.02.2/piloto/`. Los 112 PNG RGBA finales están en `public/relics/` y suman 681.977 bytes; los 103 nuevos PXO suman 1.652.938 bytes. Los 112 PNG tienen SHA-256 distintos, sin repetición incorrecta ni archivo ausente.

### Producción y revisión por lotes

1. Se cotejan todos los JPG y las regiones de recorte contra el manifiesto original. No se regeneran diseños, ni se incrustan textos o marcos.
2. Se elimina el fondo conectado desde el exterior, no un color global. La máscara se limpia localmente para distinguir compresión JPG de contorno. Los huecos en C06, C19, C29, C31, C33, C37, C41, C43 y C45 reciben semillas específicas. C42 necesita conservar el material oscuro mediante una región de inclusión. C49 y C50, en la lámina mixta, necesitan límites de objeto y retirada selectiva de restos cromáticos de sus auras; C50 además separa los huecos de la cuerda. Los ajustes reproducibles se enumeran en [mascaras.json](mascaras.json).
3. La proporción se mantiene; el eje mayor ocupa 56 píxeles de los 64, centrado con un margen mínimo de cuatro píxeles. La reducción usa únicamente vecino más cercano. Raras y legendarias mantienen el núcleo sólido y alpha discreto en la periferia de auras; no se borran sus brillos propios. Las raras sin aura principal conservan el material tal como aparece en el original.
4. Se revisan las hojas de cada lote a 32/64/128 y sobre fondo claro, prestando atención a anillos, cadenas, contornos oscuros y brillos. La lectura a 32 px pierde inevitablemente ciertos grabados del JPG; no se inventan detalles para compensarlo. En fondo claro las auras de origen oscuro resultan más visibles como halos, sin fondo rectangular opaco. La interfaz utiliza el fondo oscuro aprobado.
5. Se abren los ORA individuales de intercambio en la aplicación **Pixelorama v1.2.4-stable** y se guardan mediante el editor. Los 103 PXO son auténticos, cada uno tiene un fotograma y las capas editables `Reliquia` y `Retoque`. No se generan archivos PXO por código ni se cambia la extensión de otro formato. Un ensayo de opción de automatización no admitida por la aplicación se descartó; el guardado real se hizo por la interfaz nativa.
6. Se reabre y exporta cada PXO de forma independiente desde la CLI de Pixelorama. Se comprueba que la capa `Reliquia` contiene exactamente el RGBA candidato, `Retoque` es transparente y editable, los píxeles opacos y el alpha coinciden, el margen exterior es transparente y la exportación es 64×64. El delta RGB de un nivel en algunos bordes semitransparentes es redondeo del compositor; el archivo runtime procede de esa exportación genuina. Los 47 comunes se verifican antes de iniciar las raras, y las 37 raras antes de las legendarias.

Evidencia de verificación individual: [comunes](verificacion-C.json), [raras](verificacion-R.json), [legendarias](verificacion-L.json); [piloto](../ART.REL.02.2/verificacion.json).

### Hojas comparativas de las exportaciones definitivas

Cada celda presenta ID/nombre, cuadrante JPG original, tamaños exactos 32, 64 y 128 px, y 128 px sobre un fondo claro para inspección de la transparencia. Las hojas se construyen desde los PNG runtime, no candidatos.

- Comunes: [1](comparativa-C-1.png), [2](comparativa-C-2.png), [3](comparativa-C-3.png), [4](comparativa-C-4.png).
- Raras: [1](comparativa-R-1.png), [2](comparativa-R-2.png), [3](comparativa-R-3.png).
- Legendarias: [1](comparativa-L-1.png), [2](comparativa-L-2.png).

## Integración

La única modificación del código productivo es `src/core/relicCatalog.ts`: cada ID estable resuelve `relics/${id}.png`; se retiran las tres referencias de icono prestado, el fallback genérico y la marca provisional sin consumidores. No se eliminan recursos compartidos. Se preserva todo el catálogo funcional, rarezas, efectos, probabilidades, balance, mecánicas, almacenamiento, progresión, clases, hechizos, runas, mapas y acontecimientos.

La interfaz existente consume esa misma ruta desde `relicView.ts` y `rewardChamber.ts`. No se rediseñan las tarjetas, los marcos ni sus acciones: barra 32 px, tooltip/inventario/fichas 64 px, recompensa 128 px con `image-rendering: pixelated`. El sistema antiguo de reliquias compartidas de reglas clásicas no pertenece al conjunto de 112 IDs personales; se conserva sin alterar ni borrar sus iconos.

## Validación reproducible

Capturas reales de Chromium en `docs/evidencia/ART.REL.02.3/` (1280×720 y 1920×1080), con partidas locales de demostración desechables. No son montajes de interfaz. Las ofertas se preparan con IDs reales; las elecciones pasan por la acción del juego. En ambas resoluciones se comprueban 112 rutas únicas y decodificadas, 112 tooltips abiertos mediante foco de sus controles reales, efecto y nombre de catálogo, tamaños 32/64/128, scroll de la barra, inventario completo, dueño individual, compañero, cámara de las tres rarezas, mercader, descanso, acontecimiento y combate. Se comprueban contadores L02 y C20, y que la barra no altera el rectángulo de tablero. El inventario de 112 es una fixture, no una partida obtenida de forma natural. El cooperativo local con dos pestañas verifica elecciones de recursos definitivos no piloto, sincronización entre propietarios y recuperación del estado mediante petición de sincronización. Se anuncia la presencia real de ambos participantes y se recarga la pestaña anfitriona desde su copia local tras la ventana de guardado diferido (un segundo); se conservan C02 y R08 con sus propietarios originales y reaparecen los iconos en las barras. No se realizan pruebas sobre datos ni partidas de usuarios ni sobre Supabase remoto.

Prueba real: `ART_REL_FINAL=1 node tools/arte/captura-art-rel-piloto.cjs` con el servidor Vite en 127.0.0.1:5194 y Playwright disponible (en PowerShell: `$env:ART_REL_FINAL='1'`). Se conserva el modo de reproducción histórico del piloto.

Pruebas automatizadas focalizadas (las mismas 13 suites de ART.REL.02.2): **334/335 correctas**, incluidas **137/137 de reliquias**, pruebas de combate, clases, runas/cooperativo y reanudación. Único fallo histórico: `tests/run.test.ts:34`, espera `run.event!.result` en una partida clásica con acontecimientos; recibe `undefined`. Ya estaba reproducido antes del cambio artístico y se documenta sin modificarlo. No se ha detectado ningún fallo nuevo. `npm run build`: correcto (aviso preexistente de tamaño de chunks).

Incidencia de la prueba de persistencia: al recargar inmediatamente después de una adquisición en una fixture de dos pestañas se observó una copia local anterior. El guardado del motor tiene una ventana de escritura diferida de un segundo; la prueba final espera esa ventana y confirma el estado completo antes y después de recargar. No se altera el mecanismo de persistencia en esta fase exclusivamente artística; no se ha verificado el cierre abrupto dentro de ese intervalo en una sesión remota.

### Reproducción del flujo de recursos

- `preparar-reliquias-masivo.py C|R|L`: produce PNG candidato, ORA y hojas previas, etapa temporal ignorada por Git. No escribe PXO.
- Importar los ORA en Pixelorama y guardar cada uno como PXO auténtico en el directorio de intercambio de su lote.
- `verificar-reliquias-masivo.py C|R|L`: reabre, exporta y valida cada maestro; utiliza `PIXELORAMA_EXE` si la ubicación instalada difiere.
- `consolidar-reliquias.py`: reúne sólo los tres lotes ya verificados y los nueve pilotos, actualiza el manifiesto y crea las hojas definitivas. Necesita Pillow y NumPy para las fases de comprobación; los proyectos auténticos no requieren esos scripts para ser abiertos.
