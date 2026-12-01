# VS.03.9.2 — Arquitectura de Eventos 2.0

## Auditoría y alcance

La base de esta fase es `d275382`, que integra la rama de mutaciones visuales del Bárbaro (`e7d9993`). El historial contiene la retirada del Altar de los Pactos (`88a64be`, integrada en `eea9516`). El altar histórico conserva su migración de salida.

El inventario de [VS.03.9.0](VS_03_9_0_AUDITORIA_PROGRESION_SALAS_EVENTOS.md) cuenta 62 eventos canónicos. `chooseNode` prioriza continuaciones G4, conserva el sorteo zonal, común y especial y puede abrir un combate de sala creada. `rooms.ts` gestiona salas con acciones propias como descanso y forja. El evento clásico usa índices de opción y resolución colectiva, incluidas las reliquias de transición y la Cámara Rúnica. Los cinco pilotos conservan sus IDs y definiciones clásicas. El resto del catálogo sigue usando el protocolo clásico, que conserva incluso los costes colectivos de sus efectos históricos.

| ID | Modalidad | Contrato del piloto |
| --- | --- | --- |
| `ofrendas` | Individual | Cada héroe puede pagar el 25% de su vida actual por su propia armadura y crítico, o pasar. |
| `juicio` | Protagonista | El elegido puede pagar el 40% de su vida actual por iniciativa. El Clérigo tiene una plegaria gratuita que cura. También se puede abandonar el juicio. |
| `cripta` | Grupal | El voto fija la emboscada existente, incluida su clasificación de botín en encuentros ordinarios. Los jefes y las salas creadas conservan sus reglas de encuentro. |
| `g4_cartografo` | Mixto y encadenado | Se vota escoltar, copiar o seguir. Escoltar cuesta el 15% de vida a cada voluntario y deja la marca de amistad. Copiar cuesta 35 de oro por voluntario. Un aporte basta para abrir el pasaje por la vía G4. La antigua opción de robo permanece disponible en el Cartógrafo clásico. |
| `g4_carto_refugio` | Grupal y encadenado | Tras la escolta, la marca habilita la continuación en zona posterior. El grupo vota descanso o mapa. La opción de presentar al prisionero requiere su liberación previa. Resolver una opción consume la marca de amistad. |

## Protocolo y persistencia

- El catálogo tipado asocia modo y opciones con IDs estables, costes, elegibilidad y efectos personales o comunes. Los efectos comunes solo pueden abrir el pasaje G4, gestionar marcas, activar una emboscada o distribuir recompensas. La selección de rutas, las prioridades G4 y el consumo de la llave pasan por los mecanismos del mapa existentes.
- El anfitrión toma el actor del remitente de `Transport`. Valida fase, instancia, pertenencia, disponibilidad, opción, clase y saldo o vida antes de cambiar el estado. Los costes de vida redondean hacia arriba y exigen conservar al menos 1 de vida. Cada héroe emite un solo voto o elección por etapa. Un mensaje repetido o de otra sala se rechaza sin efecto.
- La prioridad del protagonista usa vida actual al entrar, descendente, y el ID del dueño, ascendente, para empates. Si se ausenta, pasa al siguiente presente según esa prioridad y el primer héroe no lo recupera automáticamente al volver. El cierre manual puede finalizar una etapa con respuestas pendientes. Si el protagonista se ausentó y hay sustituto, el primer cierre le cede la elección.
- La mayoría cuenta votos confirmados aunque su dueño se ausente después. En empate gana el voto del anfitrión si está empatado. Si falta ese voto, gana la primera opción empatada en el orden de la definición. Con cero votos se cierra sin efecto. La fase de aportes empieza después de fijar la opción ganadora y requiere consentimiento explícito de cada persona. Si se cierra sin aportes, el trato queda sin efecto.
- Solo se espera a participantes presentes. La reanudación del anfitrión deja un margen de 8 segundos para recuperar la presencia. El invitado recibe el `RunState` completo con su revisión, incluido el protagonista, los votos, los aportes y el resultado. La reconexión usa la misma identidad de navegador que la sesión anterior.
- `RunState.version` sigue en 9. `eventV` se asigna a nuevas expediciones y aporta un identificador ajeno al RNG de juego. Cada instancia deriva de esa identidad, zona, paso, posición e ID del evento. `event.v2` es opcional, de modo que tanto los guardados activos clásicos como las expediciones anteriores conservan sus reglas. Los snapshots 2.0 preservan los recibos y el estado de cada etapa. El host escribe la copia local en cada cambio de evento 2.0 y serializa las copias remotas usando el RPC vigente.
- Quedan los límites del transporte actual. El protocolo confía en la identidad que entrega `Transport`; el canal existente usa un identificador declarado y no lo autentica por acción. La sesión requiere al anfitrión original. Si se pierde su copia local antes de que llegue la copia remota, la reanudación puede retroceder al último snapshot recibido por el servidor.

## Validación

- `npm test -- tests/events2.test.ts` pasó 7 pruebas. Cobertura de los cinco pilotos, 1–4 héroes, mayoría y desempates, clase, actor, vida y oro, ausencia y reconexión, duplicados, persistencia local, compatibilidad clásica, emboscada y resolución de la ruta G4.
- Navegador local a 1280 × 720 con un snapshot de prueba del Cartógrafo. «Comprarle una copia» abrió la etapa de aportes. «Aportar oro» registró «Iria · Aportó (−35 de oro)», mostró el desenlace del pasaje y dejó el saldo en 25 desde 60. Al recargar y pulsar «Continuar», reaparecieron el mismo recibo y saldo. Captura visual en el registro de la validación. El cooperativo se verificó con transporte en memoria. El canal remoto de Supabase y la publicación de snapshots remotos quedan fuera de esa evidencia.
- `npm run build` compila. Vite mantiene su aviso de tamaño de bundle.
