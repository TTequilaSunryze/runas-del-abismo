# VS.03.9.1B — Retirada del Altar de los Pactos

Base de alcance: [auditoría VS.03.9.0](VS_03_9_0_AUDITORIA_PROGRESION_SALAS_EVENTOS.md), commit `5b24e30`.

## Expediciones y guardados

- Las expediciones nuevas empiezan en la primera bifurcación, también en cooperativo, clásico y diario. Se retiran la generación del altar, la tirada de ofertas, los botones y las acciones para votar o sellar. La marca opcional `pactless: 1` identifica el nuevo formato.
- Cada zona nueva aporta sus capas reales al contador: 9 en compacto y 15 en clásico, incluido el jefe. La primera elección se hace en el índice 0. Se conservan las fórmulas de oro, botín, Ecos, XP y puntuación diaria. Ecos y XP reciben el contador corregido, incluido el tamaño compacto de las zonas completadas. En un diario sin altar, la misma posición de la primera zona tiene un paso menos y, a igualdad de los demás factores, puntúa 120 puntos menos que un diario histórico. La fecha, semilla y modificadores del diario conservan su selección. El juego posterior puede tener otra secuencia de azar al desaparecer la tirada de ofertas del altar.
- En un guardado con altar pendiente se avanza a la primera bifurcación utilizando el grafo guardado. Se descartan las ofertas y votos pendientes sin consumir azar. El rastro y la numeración histórica se conservan. Un pacto ya sellado conserva su ID, los bonos materializados en `boon` y los efectos que el motor consulta durante esa expedición. Los guardados anteriores mantienen su contabilidad.
- La Sala de recompensas conserva la fase `blessing`: recompensa individual del jefe anterior y después la votación de la reliquia grupal, ambas fuera del contador del mapa. La sala usa la escena del santuario. La ilustración comprable del Archivo pasa a llamarse Cámara del Cristal, con el mismo ID, precio y arte. El Atlas identifica los pactos como históricos y conserva sus registros. Forja, cofres, descanso y sus reglas compartidas conservan sus rutas.

## Contratos

Los tres desafíos de jefe cuya condición era el pacto ahora piden derrotar a su jefe en **Ascensión 1 o superior**. Las pruebas de clase piden ganar la expedición con esa clase en la misma dificultad. Un pacto válido sellado en un guardado histórico sigue dando crédito. Los IDs de contrato y de cosmético, el progreso, el derecho a cobrar y el estado de cobro se conservan. La elección de Ascensión 1 usa un grado de dificultad existente y verificable por el anfitrión. La equivalencia de dificultad con cada pacto queda por validar jugando.

## Eventos para la revisión siguiente

Los cuatro eventos siguientes conservan sus IDs y efectos narrativos independientes. Ninguno asigna un Pacto Mayor. El Tributo del Osario conserva el intercambio de vitalidad por daño. Los demás ya tenían nombres propios y permanecen en sus respectivos catálogos.

| ID actual | Modalidad propuesta | Candidato a reemplazo |
| --- | --- | --- |
| `pacto` (El Tributo del Osario) | Grupal | Derrumbe del osario. Elegir un desvío de exploración o despejar la sala a cambio de una desventaja táctica temporal. |
| `sp_altar` | Individual | Alijo de curandero. Cada héroe decide entre auxilio inmediato y suministros para un combate posterior. Supervivencia. |
| `c_altar_familias` | Mixta | Taller abandonado. El grupo decide si abrirlo y cada héroe elige qué aprovechar. Una de las salidas puede ser rúnica. |
| `g4_heraldo` | Mixta | Informante del guardián. El grupo pacta un precio o investiga sus motivos. Cada héroe puede contribuir oro o suministros. Personajes, economía y consecuencias tácticas. |
| `c_ojos_gema` | Grupal | Galería de estatuas. Seguir pistas sobre su origen, revelar una ruta o arriesgar un encuentro por las gemas. Misterio y exploración. |
| `c_mercader_ciego` | Individual | Mercader desabastecido. Cada héroe compra suministros o vende excedentes. Economía. |

Candidatos para aprobación. La auditoría conserva el inventario completo de los 62 eventos.

## Validación

Build de producción y comprobaciones de estado con semilla fija: entrada y selección de la primera sala en compacto, clásico y diario con ambos perfiles; victoria de jefe simulada, elección individual y votación de reliquia; guardados JSON con voto pendiente o pacto sellado; cumplimiento en Ascensión 1 y cobro único del premio. La comprobación de la transición fuerza el resultado del combate. No se ejecutó la suite completa ni se probó la conexión de dos navegadores.
