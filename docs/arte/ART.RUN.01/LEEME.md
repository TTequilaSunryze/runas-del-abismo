# ART.RUN.01 — Santuario Arcano

> Histórico de la fase aprobada. ART.RUN.02 y ART.REW.01–02 sustituyen el selector rectangular de destinos, la tira horizontal de ofertas y el desplazamiento interior de la carta. Para las pruebas y evidencias actuales véase [la directiva maestra](../ART.REW.02/LEEME.md); las capturas y mediciones de este documento se conservan como referencia histórica.

## Arte y recursos

- Fondo A13 recibido del director: JPEG original de 1376 × 768 conservado byte a byte; sin reinterpretación, recorte del maestro ni generación. Máster PNG RGBA y proyecto editable auténtico Pixelorama 1.2.4 de dos capas (`Original adaptado`, `Retoque`); exportación nativa reabierta y verificada con diferencia RGBA cero. WebP runtime (179 390 bytes) con encuadre centrado abajo, círculo ritual visible. [Manifiesto y hashes](../ART.REL.05.3/manifiesto.json).
- Las cartas reutilizan el componente de ART.REL.05, incluidos marcos, medallones, ornamentación, separador, iluminación, tipografía y estados. Las 90 ilustraciones originales de runas permanecen intactas. Ninguna pieza A01–A12 cambia de contenido.
- Tamaños de carta compartidos con reliquias: 388 × 534 a 1280 × 720 y 502 × 690 a 1920 × 1080; iconos mostrados a 192 y 256 px desde 128 px nativos, con nearest neighbor. Todas las regiones reservadas mantienen posición y tamaño. Las tiras de cuatro/cinco opciones tienen desplazamiento horizontal propio; el texto excepcionalmente largo ofrece aviso «Desplaza ↓», foco y consulta íntegra por desplazamiento interno.

## Integración con Sistema Rúnico 2.0 sin límite

Base actualizada: `0f2ed1a82a6f09011d1bdb3ba49117bfe315cb02` (incluye VS.HERO.01). No se recupera el esquema anterior `{mod,tf}`; se mantiene la colección de IDs ordenada por hechizo, sin límite numérico fijo. Modificación y transformación son tipos, no ranuras físicas. La compatibilidad, duplicados, choques, transformaciones y motivos de bloqueo se deciden exclusivamente con `placeProblem` y el anfitrión. No se altera el núcleo, los catálogos, recompensas, progreso ni migraciones.

La primera selección muestra todos los hechizos disponibles y bloqueados (con motivo), permite elegir destino y exige confirmación explícita «Engarzar», incluso si hay un único destino preseleccionado. Se muestran las runas ya engarzadas. Volver cancela sin consumir nada. Se verifica la adición de una cuarta runa preservando las tres anteriores. Rechazo, C47/R38 (opciones extra), C49 (renovación), teclado, movimiento reducido, doble pulsación y sincronización local siguen operativos. Grimorio, tienda y combate conservan su implementación de la actualización de `main`.

## Evidencias runtime

Capturas de Chromium real en una partida desechable local; no son mockups. Los montajes JPG son exclusivamente comparaciones de dos PNG reales.

| Caso | 1280 × 720 | 1920 × 1080 |
|---|---|---|
| Cámara, tres rarezas | [PNG](../../evidencia/ART.RUN.01/mixtas-1280.png) | [PNG](../../evidencia/ART.RUN.01/mixtas-1920.png) |
| Antes/después, mismos IDs y engarce previo | [JPG](../../evidencia/ART.RUN.01/comparativa-antes-despues-1280.jpg) | [JPG](../../evidencia/ART.RUN.01/comparativa-antes-despues-1920.jpg) |
| Reliquias frente a runas | [JPG](../../evidencia/ART.RUN.01/comparativa-reliquias-runas-1280.jpg) | [JPG](../../evidencia/ART.RUN.01/comparativa-reliquias-runas-1920.jpg) |
| Destinos y engarce acumulado | [PNG](../../evidencia/ART.RUN.01/engarce-acumulado-1280.png) | [PNG](../../evidencia/ART.RUN.01/engarce-acumulado-1920.png) |
| Textos extremos | [PNG](../../evidencia/ART.RUN.01/extremos-1280.png) | [PNG](../../evidencia/ART.RUN.01/extremos-1920.png) |
| Cinco opciones | [PNG](../../evidencia/ART.RUN.01/cinco-final-1280.png) | [PNG](../../evidencia/ART.RUN.01/cinco-final-1920.png) |

[Mediciones por carta y resolución](../../evidencia/ART.RUN.01/mediciones.json). Comprobadas las 90 runas, descripciones exactas del catálogo, imágenes cargadas, geometría idéntica por oferta y consulta íntegra, sin desbordamientos de título ni estado. Las capturas de reliquias equivalentes a ART.REL.05 presentan cero píxeles diferentes (delta máximo 0) en ambas resoluciones. [Cooperativo reanudado](../../evidencia/ART.RUN.01/cooperativo-reanudado-1280.png). La prueba cooperativa usa transporte local, persistencia y reconexión de sesión, sin tocar datos remotos de jugadores.

## Verificación técnica

- `npm run build`: correcto; aviso histórico de tamaño de chunks.
- `tests/runas2SinLimite.test.ts`, `tests/runas2.test.ts`, `tests/merchant.test.ts`: 41/41 pasan.
- Suite general sobre la base inmediata `0f2ed1a` y esta integración: 1087 pruebas, 1038 pasan, 47 fallan, 2 omitidas; mismas 47 pruebas por nombre exacto y el mismo fallo de carga de `iso.test.ts`. Cero diferencias. No se corrigen fallos históricos de acontecimientos ni de otras fases. [Comparación](pruebas-comparadas.json).
- Herramientas: `preparar-fondo-runas.py` (preparación ORA y verificación del PXO guardado en Pixelorama), `captura-art-run-01.cjs` (runtime local), `comparar-runas-ornamentales.py` (montajes documentales).
- Publicación: commit de implementación `5cd0653`, [GitHub Actions #233](https://github.com/TTequilaSunryze/runas-del-abismo/actions/runs/47647449060) finalizado con éxito. Los 13 recursos publicados coinciden con sus SHA-256. Se reanudó una expedición desechable del motor mediante su instantánea local desde la [versión pública](https://ttequilasunryze.github.io/runas-del-abismo/), se abrió el Santuario, se eligió destino y se confirmó el engarce sin errores. [Captura runtime de producción](../../evidencia/ART.RUN.01/publicado-1280.png).

Pendiente exclusivamente de valoración artística de la nueva cámara. No se inicia otra fase.
