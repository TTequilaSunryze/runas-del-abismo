# VS.MAP.02.04 · Acontecimientos encadenados

## Alcance

Implementada la infraestructura funcional y persistente para los cinco pares oficiales:

| Inicio | Continuación |
|---|---|
| EVC.018 · La promesa del difunto | EVC.018.B · El último descanso |
| EVC.028 · El último cartógrafo | EVC.028.B · La cámara inexistente |
| EVR.005 · El sepulcro de las dos coronas | EVR.005.B · El trono olvidado |
| EVR.010 · El funeral interminable | EVR.010.B · El último funeral |
| EVL.003 · El rey que nunca murió | EVL.003.B · La cámara de la inmortalidad |

El catálogo jugable `NARRATIVE_EVENTS` conserva únicamente EVC.001. El manifiesto gráfico contiene los diez IDs, pero no contiene decisiones, narraciones, costes, consecuencias o modalidades mecánicas completas para esos pares. La fase autoriza probar la infraestructura mediante escenarios controlados; **no se activa ninguna historia incompleta ni se incorporan los textos o premios de prueba a producción**.

## Flujo y persistencia

- `chainV:1` identifica expediciones procedurales nuevas. Los guardados anteriores sin marcador no se regeneran, ni se alteran sus decisiones, azar o reservas históricas.
- `narrativeChains.ts` registra los pares oficiales; comprueba que ambas definiciones jugables existen con zona, rareza, modalidad compatible y metadatos de inicio. Las continuaciones nunca entran en el sorteo normal.
- La reserva se busca recorriendo las aristas del grafo a partir de la sala actual. Se elige la última desconocida libre y alcanzable, con desempate estable por índice, dejando anteriores disponibles para otras historias. No se consume RNG, no se añade ninguna capa, sala, enlace, servicio ni evento de relleno.
- El anfitrión comprueba de nuevo la disponibilidad antes de resolver una decisión. Una aceptación crea una única reserva; otros aceptantes individuales de la misma escena incorporan sus recibos a esa reserva. Se excluyen salas ya resueltas, premiadas o reservadas, incluso si pertenecen a otra historia.
- Al entrar se abre la continuación por ID y se conserva la rareza de origen, antes de sortear el tipo de sala o aplicar el antiguo selector. El icono de interrogación no revela la reserva; el jugador conserva todos los caminos alternativos.
- El registro guarda identidad, título, instancia, origen y continuación, zona, rareza, nodo estable, modalidad, estado y aceptación individual (decisión, narración, pista/desenlace de pérdida y recibo real). Al completar, conserva los recibos de la continuación. El motor Event2 sigue aplicando los efectos una sola vez; reapertura de sala, envíos duplicados y recibos repetidos se rechazan.
- El cierre de zona, victoria final o derrota marca las pendientes perdidas, conserva el historial sin premios y deja inactivas las reservas. En el caso de un aceptante incapacitado que no participa en una continuación finalizada por otros, no se aplica premio ajeno ni se le atribuye el desenlace.
- Los snapshots y la reconexión usan la misma ruta de Session existente. La protección de la ubicación es de presentación: no se añade al mapa ni al registro visible; el protocolo autoritativo actual sigue sincronizando RunState y no pretende ocultar datos frente a inspección deliberada del snapshot.

## Modalidades y casos que permanecen bloqueados

- Individual: únicamente el propietario que aceptó y está vivo al entrar participa. EVC.018 exige esta modalidad.
- Grupal: sólo con definiciones explícitas de modalidad `group` en ambos extremos. Reutiliza el voto y el desempate ya existentes en Event2; el resultado se aplica una sola vez, registra los recibos y muestra Continuar sobre el mismo componente narrativo. No se introducen nuevos criterios de votación. Los participantes con recibos pendientes esperan su reconexión según el flujo narrativo de VS.MAP.02.03.
- Los pares con modalidades mixtas, de protagonista único, cambio de modalidad o requisitos/colectivos especiales no se activan sin una definición aprobada que permita concretar quién participa y qué consecuencia recibe. Si falta una definición tras restaurar o no queda ningún aceptante vivo, la sala reservada queda bloqueada con aviso neutro, sin volver a tirar ni entregar una recompensa. Una ruta alternativa sigue disponible si el grafo la ofrece; no se inventa una salida para una sala obligatoria.
- Para conectar una definición futura, marcar exclusivamente la opción aprobada mediante `startsChain: {hint, lostText}` y añadir las dos entradas reales a `NARRATIVE_EVENTS` con sus IDs gráficos. Las pistas y desenlaces no deben contener ubicaciones exactas, secretos, probabilidades o recompensas pendientes.

## Presentación

El registro «Ecos de las Catacumbas» aparece cuando el dueño cuenta con una aceptación, encima del mapa. Es plegable y muestra solamente título, estado y pista/desenlace propio. Al abrirlo se superpone discretamente con el marco existente, sin desplazar el grafo. No se han creado ilustraciones, efectos ni PXO.

La continuación comparte el componente maestro, Canvas con la escena registrada, Lora, título Pixelify, opciones directas y resultado/Continuar. Los ejemplos visuales fueron inyectados sólo en Chromium de desarrollo para recorrer realmente el flujo de Event2 y Session.

| Estado | 1280 × 720 | 1920 × 1080 |
|---|---|---|
| Inicio | [Captura](evidencia/VS_MAP_02_04/origen-1280.png) | [Captura](evidencia/VS_MAP_02_04/origen-1920.png) |
| Eco descubierto | [Captura](evidencia/VS_MAP_02_04/ecos-1280.png) | [Captura](evidencia/VS_MAP_02_04/ecos-1920.png) |
| Continuación | [Captura](evidencia/VS_MAP_02_04/continuacion-1280.png) | [Captura](evidencia/VS_MAP_02_04/continuacion-1920.png) |
| Desenlace | [Captura](evidencia/VS_MAP_02_04/desenlace-1280.png) | [Captura](evidencia/VS_MAP_02_04/desenlace-1920.png) |
| Eco completado | [Captura](evidencia/VS_MAP_02_04/ecos-completado-1280.png) | [Captura](evidencia/VS_MAP_02_04/ecos-completado-1920.png) |

El verificador reproducible requiere Vite local y Chromium: `tools/arte/captura-vs-map-02-04.mjs`. Los textos explícitamente de prueba no son parte del catálogo de juego.

## Resultados

- 14/14 pruebas nuevas superadas, incluido el recorrido de los cinco pares oficiales, aceptación por uno o varios propietarios, no elegibles, dos reservas diferentes simultáneas, rutas alternativas y pérdida al salir de zona, grupo, restauración, reconexión host/cliente con transporte en memoria, idempotencia, ausencia de destinos disponibles, bloqueo seguro y compatibilidad histórica.
- Batería focalizada de nueve archivos: 83/85 superadas. Las dos discrepancias ya estaban registradas en [VS.MAP.02.02](VS_MAP_02_02.md) y [ART.EVT.02.02](arte/ART.EVT.02.02/LEEME.md): `events2.test.ts` (cartógrafo histórico `g4_carto_refugio`) y `specialEvents.test.ts` (frecuencia de especiales históricos). No se cambian sus aserciones.
- 4.000 mapas y 431.856 recorridos validados, mismos resultados del generador. 20.000 resoluciones de desconocidas: 11.992 eventos, 2.353 combates, 1.624 tesoros, 1.157 mercaderes, 1.048 descansos, 1.037 santuarios y 789 forjas. 10.000 tiradas de rareza: 6.421 comunes, 3.065 raras, 514 legendarias. No cambia ninguna distribución.
- Build de TypeScript/Vite correcto (advertencia de tamaño de paquete preexistente). Navegador real a ambas resoluciones: pantalla narrativa nativa de 640×360 sin desplazamiento, elección directa, registro visible sin coordenadas y nodo futuro visualmente desconocido.

## Archivos propios de la fase

`src/game/narrativeChains.ts`, `src/game/run.ts`, `src/game/events2.ts`, `src/content/eventPilots.ts`, `src/ui/narrativeEvent.ts`, `src/ui/screens.ts`, `src/ui/style.css`, `tests/narrativeChains.test.ts`, herramienta de captura y evidencias. No hay cambios en el generador, probabilidades, héroes, hechizos, runas, reliquias, economía, servicios, HUD de combate ni catálogo histórico jugable.

No se comienza VS.MAP.02.05.
