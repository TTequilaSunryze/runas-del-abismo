# ART.MAP.POC.04 — Integración definitiva de escenarios y del nuevo HUD

**Estado:** integrado en `main` y publicado. El hash del commit y el estado del despliegue están en
`INTEGRACION_MAIN.md`.

## 1. Resumen

- **Escenarios.** Los cinco escenarios ilustrados de la Zona 1 son el sistema oficial de combate: El Osario, Capilla
  Profanada, Cripta Inundada, Mazmorras del Olvido y Santuario Abisal. Están activos por defecto, sin `?escenarios`.
  Todos los combates de todos los modos y de las cuatro zonas se juegan en uno de ellos. Se conservan las
  ilustraciones, las calibraciones, las máscaras de oclusión, los obstáculos, la iluminación y la ambientación.
- **Tablero clásico.** Se ha eliminado: rutas, respaldos, ajustes (vista isométrica o plana, tecla I), cámara con zoom,
  generador de biomas y unas 570 líneas del renderizador. No queda ninguna ruta que lo muestre. La biblioteca artística
  (losetas, packs y proyectos de Pixelorama) se conserva. Ver `ELIMINACION_TABLERO_CLASICO.md`.
- **Asignación.** Es determinista y no gasta el azar de la expedición. En cooperativo sólo decide el anfitrión. El jefe
  de la Zona 1 va siempre al Santuario. Ver `ASIGNACION_ESCENARIOS.md`.
- **HUD.** El HUD ART.UI.09 (antes ART.UI.08.3, `1337ce5`) es el único. A 1600 × 900 y 1280 × 720, el recurso de clase
  se compacta junto al «Fin de turno». A 1920 × 1080 no hay cambios. El registro de combate empieza cerrado.
- **Superficie.** Osario 124, Capilla 90, Cripta 65, Mazmorras 111, Santuario 101: **5 casillas más** que la referencia.
  Ninguna casilla habilitada queda bajo la interfaz en las tres resoluciones.
- **Partidas guardadas.** Un combate guardado en el tablero clásico migra a un escenario al cargar, sin perder vida,
  estados, turno, ronda, oleadas ni marcas.
- **Validación.** Tres resoluciones; cinco salas; ocho héroes; grupos de 1 a 4; todos los modos; expedición completa de
  la Zona 1 hasta derrotar al jefe, en el navegador; guardado y carga; cooperativo local con reconexión; 58–58,6 FPS en
  combate. Ver `VALIDACION.md`.
- **Pruebas.** 0 regresiones. Hay 46 fallos preexistentes, ya presentes en `main`. Ver `VALIDACION.md` §9.

## 2. Cambios de código

| Archivo | Cambio |
| --- | --- |
| `src/game/stageAssign.ts` | Reglas por tipo de encuentro para todas las zonas y lista de relevo sin tablero generado (`stageCandidates`). Mezcla final del hash. Traslado de salas creadas (`stagedRoom`) y migración de combates guardados (`relocateCombat`). |
| `src/game/run.ts` | `buildFight` siempre en escenario; salas creadas, laboratorio y arena en escenario; `stageMigration` en `migrateRun`. Fuera la marca `stages` de `RunOpts`, `startCells` y el uso de `terrain.ts`. |
| `src/game/terrain.ts` | Eliminado. |
| `src/game/session.ts` | Fuera el parámetro `?escenarios`. |
| `src/game/stages.ts` | Casillas recuperadas: se excluyen sólo 2 de las 7 de ART.UI.09. |
| `src/render/board.ts` | Sólo la proyección del escenario (`setStageProjection`). Fuera el tablero generado, la vista plana y los biomas. Las vallas del Arquitecto se dibujan sobre el escenario. |
| `src/ui/roomPlan.ts` (nuevo), `src/ui/editor.ts` | Plano esquemático del editor de salas en lugar del tablero clásico. |
| `src/ui/combat.ts`, `app.ts`, `panels.ts`, `combatHud8.ts`, CSS | `stagemode` siempre. Fuera la cámara con zoom y los ajustes de vista. Recurso de clase compacto (`combatHud8.css`). |
| Pruebas | Actualizadas las obsoletas; nuevas `zona1_escenarios.test.ts` y `zona1Policy.ts`. |
| `tools/arte/validar-art-map-poc-04.cjs` | Validador de esta fase. |

**Sin cambios:** reglas de combate, estadísticas, balance, hechizos, runas, reliquias, IA, enemigos, héroes,
recompensas, economía, progresión, mercaderes, santuarios, forjas, eventos, objetivos y oleadas del jefe, Meta y
Supabase.

## 3. Documentación

- **ART.UI.08.3 → ART.UI.09.** El remake del HUD se renombra en la documentación. Pasa a `docs/arte/ART.UI.09/`, con
  sus informes, capturas, comparativas y vídeo, y con una nota de trazabilidad.
- El validador se renombra a `tools/arte/validar-art-ui-09.cjs` y los comentarios del código del HUD dicen ART.UI.09.
- No se ha tocado nada de las cartas de runas: `ART_UI_08_3_CARTAS_RUNAS.md`, `docs/evidencia/ART.UI.08.3/` y sus
  archivos de código.

## 4. Entregables de esta carpeta

| Entregable | Archivo |
| --- | --- |
| Informe | `INFORME.md` (este) |
| Integración en `main`, hash y despliegue | `INTEGRACION_MAIN.md` |
| Retirada del tablero clásico | `ELIMINACION_TABLERO_CLASICO.md` |
| Validación | `VALIDACION.md` |
| Asignación de escenarios | `ASIGNACION_ESCENARIOS.md` |
| Rendimiento | `RENDIMIENTO.json` |
| Capturas de las cinco salas (tres resoluciones) | `capturas/escenarios/` |
| Capturas del HUD (ocho héroes, tres resoluciones) | `capturas/hud/` |
| Modos, combate, guardado, cooperativo, expedición | `capturas/modos/`, `combate/`, `guardado/`, `coop/`, `expedicion-zona1/` |
| Resultados de pruebas y del navegador | `resultados/` |
| Incidencias pendientes | §5 |

## 5. Incidencias pendientes

1. **Cooperativo online.** No se ha probado desde este entorno (Supabase no es alcanzable) y **no se declara
   validado**. Sí se validó el cooperativo local con dos pestañas, incluida la reconexión.
2. **Web publicada.** El proxy de este entorno no deja abrir el sitio publicado. El despliegue se confirma por la
   ejecución de GitHub Actions (`INTEGRACION_MAIN.md`).
3. **Salas creadas (decisión de dirección).** Se juegan sobre la forma de un escenario. Se pierden sus muros, calderos y
   abismos pintados; se conservan enemigos, oleadas, objetivo, historia y recompensa. ¿Cada sala creada debe poder elegir
   su escenario en el editor?
4. **Arena.** Ya no tiene obstáculos en espejo. La ilustración no es simétrica, así que un bando puede tener algo de
   ventaja de terreno.
5. **Zonas 2 a 4.** Juegan en las salas de la Zona 1 hasta que haya escenarios propios. Su terreno generado (bosque,
   ceniza, abismos) ya no aparece. Las mecánicas que crean terreno durante el combate sí funcionan.
6. **Recurso de clase compacto.** A 1600 × 900 y 1280 × 720, el Zorro, el Carcelero, el Bárbaro y el Arquero muestran la
   primera parte y se despliegan al pasar el ratón. Si dirección prefiere otra solución (otro orden del contenido o una
   pieza gráfica propia), es un ajuste de CSS.
7. **Recursos gráficos provisionales del HUD** (de ART.UI.09): engranaje de Ajustes, iconos HD de PA y PM, insignia de
   escudo, marco de la iniciativa, cartela, marcas de reliquia lista o usada y corona del jefe. Se mantienen hasta que
   dirección entregue los definitivos. En esta fase no se ha creado ninguno.
8. **Pruebas preexistentes.** Quedan 46 fallos de lógica de expedición y mapa. Son anteriores a esta fase y ajenos a
   ella; están clasificados en `VALIDACION.md` §9.
9. **Planos de prueba.** `?escenario=<sala>` sigue disponible para probar una sala concreta en el laboratorio.
