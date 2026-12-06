# ART.GLOBAL.01 — Auditoría y consolidación de la biblioteca gráfica global

**Estado:** fase de auditoría completada sobre `main` (`fdc3002`, ART.SPELL.01). Sólo documentación. No se ha modificado código, recurso, mecánica, balance, estadística, generación de mapa, progresión ni cámara aprobada. No se ha eliminado ni generado ningún recurso. **No autoriza ART.GLOBAL.02.** Las decisiones artísticas corresponden a Rodrigo.

Continuidad técnica: primera fase ejecutada con Claude tras el trabajo previo con Codex. Se han leído y aplicado `AGENTS.md`, [ART.001](../DIRECTIVA_ARTISTICA.md), [ART.UI.CARD.001](../ART_UI_CARD_001.md), la skill [`rda-pixelorama-art`](../../../.agents/skills/rda-pixelorama-art/SKILL.md) y sus referencias, y las memorias de ART.UI.02–02.1, 06.2, 07.1, 08.7.1–08.7.5, ART.REL.02.2–05.5, ART.RUN.01–02 y ART.REW.02. Pixelorama sigue siendo la herramienta de adaptación y conservación de maestros PXO.

## Entregables

| Entregable | Documento |
| --- | --- |
| Inventario gráfico completo y clasificación R/A/C/O | [INVENTARIO.md](INVENTARIO.md) · [inventario.csv](inventario.csv) · [inventario.json](inventario.json) |
| Manifiesto de recursos (interfaz: PNG ↔ PXO/máster, estado, consumo) | [manifiesto.json](manifiesto.json) |
| Galería visual de recursos reutilizables | [GALERIA.md](GALERIA.md) · [galeria/](galeria/) |
| Normativa artística global | [NORMATIVA_ARTISTICA_GLOBAL.md](NORMATIVA_ARTISTICA_GLOBAL.md) |
| Auditoría técnica de la interfaz del mapa | [AUDITORIA_MAPA.md](AUDITORIA_MAPA.md) · [capturas/](capturas/) |
| Listado de recursos faltantes (con prompts en inglés) | [RECURSOS_FALTANTES.md](RECURSOS_FALTANTES.md) |
| Plan técnico para ART.GLOBAL.02 | [PLAN_ART_GLOBAL_02.md](PLAN_ART_GLOBAL_02.md) |

## Resumen

- **1.501 entradas:** 1.226 recursos publicados (72,3 MiB) y 275 maestros PXO v8, todos legibles. Clasificación de los publicados: **1.110 R, 65 A, 51 O**. Las funciones sin recurso (clase C) son barra de vida y escudo, control de volumen, tooltip, notificaciones, botón y medallón ornamental pequeños, banda superior, separador vertical y ocho iconos de navegación.
- **Referencia de la nueva dirección:** biblioteca ornamental A01–A16, toda R.
- **Pixel art aprobado:** sprites, reliquias, runas, hechizos, `mapa_*` v2 y escenarios en R, sin cambios.
- **ART.UI.02.1:** en A. Vigente en pantallas pixel; necesita equivalente para interfaces ornamentales.
- **Mapa:** las salas son ya de la nueva dirección. La interfaz que las rodea (barra superior, carril lateral, controles, avisos) sigue siendo de lenguaje web o pixel. Se registran el nombre de zona triplicado, el icono de Ecos usado para Hechizos, el glifo `✧` de Runas, un solapamiento en cooperativo a 1280 y dos presentaciones del grafo.
- **Pedido a Rodrigo:** 10 originales (B01–B10) con especificación y prompt. Cada uno se pidió sólo después de agotar la reutilización.

## Incidencias, bloqueos y decisiones técnicas

| # | Tipo | Descripción |
| --- | --- | --- |
| 1 | Decisión | **Publicación directa en `main` sin rama**, por instrucción expresa del director, que prevalece sobre la regla general de ramas `feature/…` de `AGENTS.md`. El commit incluye sólo `docs/arte/ART.GLOBAL.01/`. |
| 2 | Decisión | La normativa global se entrega como **propuesta**: hoy entra en conflicto con ART.001 (pixel art total y excepciones por perfil) y con ART.001.T1 (Inter/Pixelify). No se modifica la directiva; las decisiones D1–D5 quedan para Rodrigo. |
| 3 | Incidencia | La referencia de la skill (`references/referencias.md`) presenta `mapa_*` como contraejemplo de ART.UI.06.1. Los PNG vigentes son la revisión v2 aprobada (ART.UI.06.2). No se corrige aquí (fuera de alcance). |
| 4 | Incidencia | `hud_art_*` (ART.UI.07.1) no tienen aprobación artística registrada y se construyeron por script: clasificados A. |
| 5 | Incidencia | Recursos de mapa e iconos de atlas sin PXO. Hay máster PNG para el mapa en ART.UI.08.7.1; los iconos son recortes de atlas. |
| 6 | Incidencia | Pixelify Sans e Inter se cargan desde Google Fonts (`index.html:12`) además de las copias locales y de los alias `Pixelify Portada` y `MapLora`. La barra superior cambia de familia entre zona 1 y zonas 2–4. |
| 7 | Limitación | En el entorno de auditoría Google Fonts no es accesible. Las capturas muestran Inter y Pixelify Sans de la barra superior con fuentes de sustitución. Lora y Pixelify Portada son las reales. |
| 8 | Limitación | La detección de consumo es análisis estático (rutas, ids y plantillas). 41 archivos R aparecen sin consumidor y se conservan. Cualquier retirada futura exige comprobación en ejecución. |
| 9 | Limitación | Pixelorama no está disponible en el entorno de auditoría. Los PXO se verificaron como contenedores (versión, tamaño, capas), no reabriéndolos en Pixelorama, porque no hubo producción ni reexportación. |
| 10 | Bloqueo | La parte gráfica de ART.GLOBAL.02 depende de los originales B01–B10. Las correcciones estructurales 02.A no dependen de ellos. |
| 11 | Verificación | `npm run build` correcto antes y después (aviso histórico de chunks mayores de 500 kB). No se ejecutó la suite completa: no hay cambios de código (`AGENTS.md`). |

## Reproducción

Desde la raíz del repositorio, con Python 3 y Pillow:

```bash
python3 -I docs/arte/ART.GLOBAL.01/inventariar.py   # inventario.json/.csv y manifiesto.json
python3 -I docs/arte/ART.GLOBAL.01/galeria.py       # galeria/*.png
```

Ambos scripts sólo leen los recursos. Las capturas se obtuvieron con Chromium y Playwright contra `npm run dev`, con partidas locales desechables creadas por el motor (`newRun`, semilla 22) y el mismo método de `tools/arte/captura_mapa_0875.cjs`. No se intervinieron datos de usuarios ni Supabase.
