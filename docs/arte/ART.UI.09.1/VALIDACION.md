# ART.UI.09.1 · Validación

Navegador Chrome sin interfaz (Playwright) contra el servidor local de Vite. Partidas locales o de laboratorio: nada se
envía a Supabase. Scripts: `tools/arte/validar-art-map-poc-04.cjs` (superficie, héroes, modos, guardado, combate,
expedición, coop), `tools/arte/pantallas-art-global-03.cjs` (submenús de la expedición),
`tools/arte/capturas-art-ui-09-1.cjs` (ventanas del combate, reliquias, victoria) y
`tools/arte/capturas-art-ui-09-1-ruta.cjs` (referencia y comparativa del HUD; `PORT=5174` para la versión anterior).

## Visual

| Comprobación | 1920 × 1080 | 1600 × 900 | 1280 × 720 |
| --- | --- | --- | --- |
| Pantalla de ruta (referencia) antes/después | ✔ | ✔ | ✔ |
| HUD antes/después (Cripta, 4 héroes) | ✔ | ✔ | ✔ |
| 5 escenarios con personajes al 50 % | ✔ | ✔ | ✔ |
| 8 héroes con su recurso de clase (sin recorte) | ✔ | ✔ | ✔ |
| Submenús del combate (grupo, ajustes, ayuda, registro, ficha de enemigo, tooltip de hechizo, abandonar) | ✔ | ✔ | ✔ |
| Expedición real: 14 reliquias, tooltip, ficha, mapa del acto, abandono, victoria y recompensa | ✔ | ✔ | ✔ |
| Jefe con 4 héroes y varios enemigos | ✔ | ✔ | ✔ |
| Submenús de la expedición (75 capturas): sin texto cortado, controles fuera de pantalla ni solapamientos | ✔ | — | ✔ |

## Superficie táctica

Centro de cada casilla pisable con `elementFromPoint` (el HUD no debe taparla) y correspondencia ratón ↔ casilla:

| Sala | Casillas | 1920 | 1600 | 1280 |
| --- | --- | --- | --- | --- |
| Osario | 124 | 124/124 | 124/124 | 124/124 |
| Capilla | 90 | 90/90 | 90/90 | 90/90 |
| Cripta | 65 | 65/65 | 65/65 | 65/65 |
| Mazmorras | 111 | 111/111 | 111/111 | 111/111 |
| Santuario | 101 | 101/101 | 101/101 | 101/101 |

Ninguna casilla tapada por el HUD; ninguna exclusión añadida en `stages.ts`. Cambio de resolución en caliente
(1920 → 1600 → 1280) dentro de un combate: 0 casillas tapadas en las cinco salas. Durante la validación apareció una casilla
del Santuario (10,6) tapada a 1280 por el recurso de clase del Arquero y del Bárbaro: se corrigió compactando el panel a
esa resolución (330 px de ancho, ayudas a 13 px, fichas con el icono a la izquierda) para que no supere el marco de
hechizos.

## Técnica

| Área | Resultado |
| --- | --- |
| Combate completo con clics reales en las 5 salas | victoria a 1920 en las 5; derrota a 1280 en las 5; «Repetir» reinicia en la misma sala |
| Movimiento | llega a la casilla pedida y gasta los PM correctos |
| Hechizos, runas, reliquias | lanzados en los combates y en la expedición; reliquias y runas recogidas y equipadas |
| Recursos de clase (8) | paneles completos en las 3 resoluciones, sin recorte |
| Progresión | expedición de la Zona 1 jugada por la interfaz hasta el jefe (6 combates, eventos, runas, reliquias) |
| Guardar y cargar | partida guardada a mitad de combate se recupera igual; combate antiguo migra a escenario y se juega |
| Coop (2 pestañas) | misma sala, acciones del invitado aplicadas por el anfitrión, posiciones y ronda sincronizadas, reconexión |
| Modos | normal, élite y jefe con 1–4 jugadores, salas creadas, laboratorio, arena, reto diario, emboscada y acontecimiento |
| Rendimiento | 56,7–57,9 FPS durante el combate y 59,8–60 FPS en reposo (1920 × 1080, Chrome sin GPU) |
| Cambio de resolución | sin errores; superficie correcta tras cada cambio |
| Errores de página | ninguno |

## Pruebas automáticas

- `npm run build` (tsc + vite): limpio.
- Pruebas focalizadas (`arquitecto2`, `escenarios`, `g3_combate`, `salas_creadas`, `zona1_escenarios`): 72 de 73;
  el fallo (`salas_creadas` · salas de evento) ya existía en `main`. `iso.test.ts` no carga en Node porque
  `src/audio/sfx.ts` usa `addEventListener` al importarse; también fallaba igual en `main` sin estos cambios.
- Suite completa: 1053 superadas, 46 fallidas, 2 omitidas. Las 46 fallidas son exactamente las mismas que la línea base
  de ART.MAP.POC.04 (`resultados/pruebas-fallidas.txt` frente a
  `docs/arte/ART.MAP.POC.04/resultados/pruebas-fallidas-despues.txt`): ninguna regresión nueva.
