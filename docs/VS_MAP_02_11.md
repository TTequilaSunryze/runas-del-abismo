# VS.MAP.02.11 · Retirada de acontecimientos antiguos

Base: `828a7b0`. La revisión no modifica el catálogo narrativo, sus definiciones, efectos, ilustraciones ni el laboratorio.

## Catálogo activo

Las nuevas expediciones procedurales guardan `catacombCatalogV:1`. En Zona 1 exclusivamente, las desconocidas que se resuelven como acontecimiento usan el catálogo `NARRATIVE_EVENTS`: EVC.001–030, EVR.001–015, EVL.001–005. Las cinco continuaciones .B sólo se abren mediante su reserva y la decisión interna EVR.013.W sigue perteneciendo a su combate de oleadas, sin entrar en el sorteo.

Se han retirado del flujo activo de la Zona 1:

- Catálogo zonal original: `pacto`, `ofrendas`, `cripta`, `juicio`, `prestamista`, `promesa`, `osario`.
- Rediseño histórico de esos siete y de `cat_sepulturero`, `cat_corredor`, `cat_encadenada`, `cat_espejo`, `cat_moribundo`; sus cinco interludios `cat_restos`, `cat_guardian`, `cat_criatura`, `cat_mercenario`, `cat_cache`.
- Selección común global (`c_*`), especiales (`sp_*`), iniciadores/continuaciones G4 (`g4_*`) y acceso histórico a `g4_camara`.
- Fallback a salas de acontecimiento creadas con historia y a la selección aleatoria histórica. Las salas normales de combate y los servicios generados siguen intactos.

Los guardados anteriores sin marcador conservan su perfil, incluidos los encuentros activos, claves, deudas, aliados, interludios y continuaciones pendientes. No se eliminan definiciones ni recursos históricos del disco porque permanecen necesarios para esos guardados, otras zonas o componentes compartidos. Las zonas 2, 3 y 4 mantienen exactamente sus vías de selección. No se modifican las 55 ilustraciones, la animación de EVC.001 ni las 55 entradas del laboratorio.

## Rareza sin candidato

Se conserva la tirada persistida de tipo de sala y rareza. Si no queda ninguna entrada oficial válida (por requisitos, reserva inalcanzable o entradas ya vistas), la sala se completa como **cámara vacía**, con aviso neutral en el mapa y sin recompensa adicional. No se vuelve a tirar, no se cambia a otra rareza ni se introduce un evento/combatiente alternativo. Los efectos de reliquias que ya se aplicaban a entrar en una desconocida se mantienen. El nodo queda en el recorrido, registra `empty:true` y se marca completado para evitar repeticiones. No se toca el grafo ni los servicios garantizados.

## Validación mínima

`npm test -- tests/catacombCatalogRetirement.test.ts`: 5/5. Comprueba los 50 IDs/rarezas y cinco continuaciones con 55 escenas, exclusión de catálogo histórico incluso con sus claves o interludios presentes, rareza agotada o sin requisito satisfecho, persistencia de cámara vacía, reserva y resolución real de EVC.018.B, carga y finalización de evento antiguo y su interludio, y selección vigente en zonas 2–4.

`npm run build`: correcto. No se realizan simulaciones masivas, auditorías visuales ni pruebas exhaustivas por solicitud del director.

Archivos: `src/game/run.ts`, comentario del contrato de selección en `src/game/events2.ts`, pruebas focalizadas e informe. No se inicia otra fase.
