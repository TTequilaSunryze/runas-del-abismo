# ART.UI.08.5 — Integración de la Cámara de recompensas

**Aprobación:** 3 de diciembre de 2026, dirección artística: «si apruebo», tras revisar el contenedor 08.5.C. En el curso de la integración se incorporó `143f083`, que registra la aprobación independiente de las evoluciones 08.4. No se reemplaza su adaptador ni se suprime su animación de adquisición confirmada por el anfitrión.

## Alcance y cambios

- `rewardStage.ts` y `rewardStage.css`: contenedor maestro, retícula aprobada, controles delegados y consultas sin efectos.
- `rewardChamber.ts`: adaptador de `RunState`, prioriza las elecciones reales, conserva el resumen de combate en consulta y centra las cartas sin alterar sus dimensiones. En una victoria sin elecciones se muestra sólo el resumen y Continuar. No se altera `finishFight` ni se concede nada desde el render.
- `panels.ts` y `screens.ts`: se retiran los duplicados de recompensas actuales; se conservan las rutas históricas de runas globales, bendiciones, equipo, alijo y sus acciones. El Santuario y la Sala de recompensas reutilizan el maestro si tienen ofertas del sistema actual.
- `app.ts`: mantiene las acciones originales y las validaciones del anfitrión, evita el informe previo y la confirmación redundante de aprendizaje/mejora. Se conserva la confirmación de sustitución, el rechazo permitido de runas, el voto y el avance cooperativo. El panel de fondo no es interactivo mientras la Cámara está abierta.
- ART.UI.08.4 conserva su adaptador `mountEvolutionRewards`, `requestEvolution` y `reconcileEvolution`, así como los recursos y animaciones aprobados. ART.UI.08.3.1 conserva las claves de oferta, destino y pérdida de runa.

No se han modificado reglas de combate, catálogos, economía, esquema, persistencia, metaprogresión, autenticación ni Supabase. Los archivos PNG/PXO aprobados permanecen intactos. Las reliquias de grupo reutilizan los pictogramas de estadísticas aprobados; no constituyen una ilustración propia nueva. El hallazgo de la auditoría sobre la oferta rúnica del jefe final en fase terminal requiere una corrección de flujo de juego independiente: no se modifica aquí.

## Evidencia del juego y verificación

Capturas de ejecución real con `Session` local desechable y ofertas de motor (informes de combate de prueba), no montajes. Ambas resoluciones verifican geometría idéntica por familia, cartas dentro de la zona y acciones. Comprueban además que renderizar no muta `RunState`; las acciones de aprendizaje, sustitución, evolución, votación y engarce sólo consumen la oferta al aplicarse.

| Escenario | 1280×720 | 1920×1080 |
|---|---|---|
| Hechizos | [PNG](../evidencia/ART.UI.08.5.INTEGRACION/hechizos-1280.png) | [PNG](../evidencia/ART.UI.08.5.INTEGRACION/hechizos-1920.png) |
| Runa inicial | [PNG](../evidencia/ART.UI.08.5.INTEGRACION/runa-inicial-1280.png) | [PNG](../evidencia/ART.UI.08.5.INTEGRACION/runa-inicial-1920.png) |
| Runa de élite | [PNG](../evidencia/ART.UI.08.5.INTEGRACION/runa-elite-1280.png) | [PNG](../evidencia/ART.UI.08.5.INTEGRACION/runa-elite-1920.png) |
| Sustituir hechizo | [PNG](../evidencia/ART.UI.08.5.INTEGRACION/sustituir-hechizo-1280.png) | [PNG](../evidencia/ART.UI.08.5.INTEGRACION/sustituir-hechizo-1920.png) |
| Evoluciones 08.4 | [PNG](../evidencia/ART.UI.08.5.INTEGRACION/evoluciones-1280.png) | [PNG](../evidencia/ART.UI.08.5.INTEGRACION/evoluciones-1920.png) |
| Reliquias colectivas | [PNG](../evidencia/ART.UI.08.5.INTEGRACION/reliquias-1280.png) | [PNG](../evidencia/ART.UI.08.5.INTEGRACION/reliquias-1920.png) |
| Botín automático | [PNG](../evidencia/ART.UI.08.5.INTEGRACION/botin-1280.png) | [PNG](../evidencia/ART.UI.08.5.INTEGRACION/botin-1920.png) |
| Resumen | [PNG](../evidencia/ART.UI.08.5.INTEGRACION/resumen-1280.png) | [PNG](../evidencia/ART.UI.08.5.INTEGRACION/resumen-1920.png) |
| Espera/continuación | [PNG](../evidencia/ART.UI.08.5.INTEGRACION/espera-1280.png) | [PNG](../evidencia/ART.UI.08.5.INTEGRACION/espera-1920.png) |

Regresiones focalizadas: `captura-art-ui-08-5-juego.cjs`, `captura-art-ui-08-3-1.cjs` y `captura-art-ui-08-4.cjs`, sin suite masiva; las dos últimas usan dos pestañas y transporte local real, validan invitado/anfitrión, reintento obsoleto y rechazo de duplicados. Se conservan las evidencias históricas. Las nuevas capturas de regresión están en `runas-regresion` y `evoluciones-regresion` dentro de ART.UI.08.5.INTEGRACION. Se puede reproducir con servidor local Vite en 5185. Build limpio.
