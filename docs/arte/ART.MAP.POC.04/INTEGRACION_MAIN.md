# ART.MAP.POC.04 — Integración en `main`

## 1. Estado del repositorio antes de integrar

- Se actualizaron las referencias remotas con `git fetch origin`.
- `main` (`5d0164f`) ya contenía ART.MAP.POC.01 (`c4416b7`) y POC.02 (`79bee9e`), mediante la PR #30 que el director
  fusionó el 07/12/2026.
- Faltaban en `main` ART.MAP.POC.03 (`e378c98`) y ART.UI.08.3 → ART.UI.09 (`1337ce5`).
- **Commits incorporados a `main` durante el desarrollo de los escenarios y el HUD:** sólo el merge de la PR #30
  (`5d0164f`). No hubo trabajo ajeno nuevo en `main` desde la base común `79bee9e`.
- `main` se fusionó primero en la rama (`4114b03`), sin conflictos. Nada de `main` se sobrescribe ni se elimina.
- Protecciones de `main`: ninguna (ni protección de rama ni reglas). Por eso no hace falta una PR y la integración se
  hace con un merge sin avance rápido, sin force push y sin reescribir el historial.
- No se han creado ramas adicionales. Para comparar, se usaron worktrees temporales de solo lectura, ya eliminados.

## 2. Diferencias auditadas entre `main` y la rama

- POC.03: las cuatro salas nuevas y su asignación.
- ART.UI.09: HUD por componentes.
- POC.04 (esta fase): asignación en todos los modos, retirada del tablero clásico, migración, recurso de clase
  compacto, plano del editor y renombrado ART.UI.09.

Ningún archivo de `main` posterior a la base común entra en conflicto.

## 3. Compilación y pruebas antes de publicar

- `npm run build`: limpia.
- Suite completa: 0 regresiones; 46 fallos preexistentes, que ya fallaban en `main` (`VALIDACION.md` §9).

## 4. Publicación

1. Commit de la fase en la rama: `d346928`, enviado a `origin/feature/art-map-poc-01`.
2. Merge sin avance rápido en `main`. Después, `npm run build` limpio.
3. `git push origin main` (`5d0164f..ad2d279`), sin force push.

## 5. Commit final y despliegue

- **Commit publicado en `main`: `ad2d279`** («Integra ART.MAP.POC.04 en main: escenarios ilustrados y HUD ART.UI.09»).
- **Despliegue de GitHub Pages:** ejecución `47976010479` del flujo «Compilación y despliegue a GitHub Pages». *Build* y
  *deploy* correctos (`success`).
- **Comprobación de la web publicada: no realizada.** El proxy de este entorno no deja acceder a
  `https://ttequilasunryze.github.io/runas-del-abismo/` (respuesta 403 del túnel). El despliegue se confirma por el
  resultado de la ejecución, no por una visita a la web. Conviene abrirla y jugar un combate para confirmarlo.
- Este documento se añadió después, en un commit con `[skip ci]`, que no vuelve a desplegar.
