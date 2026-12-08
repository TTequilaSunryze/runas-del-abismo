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

Se completa en el commit de documentación posterior a la publicación. Ver §5.

## 5. Commit final y despliegue

(pendiente: se rellena tras publicar)
