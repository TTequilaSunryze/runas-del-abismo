# VS.03.9.3 — Eventos y progresión de las Catacumbas

## Progresión

Las expediciones nuevas compatibles marcan la versión de eventos en el guardado. La runa de apertura es una oferta individual de tres runas comunes compatibles. Cada héroe debe engarzar una antes de que el anfitrión abra el mapa. Las expediciones anteriores conservan sus reglas.

Las Catacumbas tienen ocho salas y un jefe. Las primeras dos filas son combates normales obligatorios para garantizar que se pueda practicar la runa inicial y recibir la progresión temprana antes de explorar. La primera victoria ofrece una runa y la segunda permite aprender o mejorar una habilidad según el héroe. El resto del tramo ramifica y combina encuentros, élite, comercio, tesoro y combate. La primera sala desconocida abre uno de los doce eventos de zona. Élites y jefe usan sus recompensas existentes. Tras vencer al jefe se resuelve su oferta rúnica y el descenso abre la sala de recompensa de clase y después la reliquia de grupo.

Las continuaciones pendientes se presentan en orden de llegada al seleccionar la fila de la hoguera. Cada interludio se guarda como un evento ordinario, conserva el índice y permite volver a elegir el nodo. En cuanto se vacía la cola se entra en el descanso por el flujo habitual. Si un modificador sustituye el descanso, los interludios siguen ligados a esa fila.

## Opciones

Los porcentajes de coste de vida se calculan sobre la vida actual y requieren sobrevivir. La curación se calcula sobre la vida máxima. Las recompensas de grupo expresadas por héroe se aplican a los vivos. En eventos mixtos primero se vota y después se confirma el pago voluntario. Solo paga una persona.

| Evento | Modalidad | Opciones |
| --- | --- | --- |
| El Guardián del Osario | Grupo | Escuchar al guardián da información del jefe. Ayudar a ordenar los nichos abre su regreso. Saquear el osario da 30 de oro por héroe y tiene un 50 % de emboscada. |
| La Puerta de las Ofrendas | Individual | Ofrecer sangre cuesta 20 % de vida y da 12 de escudo inicial. Comprar una bomba de humo cuesta 25 de oro. Pasar de largo conserva los recursos. |
| La Cripta Sellada | Grupo | Romper el sello garantiza una emboscada. Descifrar el sello revela el Pasadizo Funerario. Reconstruir el sello requiere un Arquitecto vivo y da 8 de escudo inicial al grupo. Apaciguar a los centinelas requiere un Carcelero vivo y da 25 de oro por héroe. Dejarla sellada conserva los recursos. |
| El Juicio de los Muertos | Protagonista | Someterse a la prueba cuesta 25 % de vida y da 5 de iniciativa. Defenderse con una plegaria requiere Clérigo y cura 15 %. Abandonar el tribunal conserva los recursos. |
| El Prestamista de Huesos | Individual | Pedir un préstamo da 50 de oro y registra una deuda de 65 al vencer al jefe. Si falta oro, cobra el saldo disponible y hasta el 20 % de la vida actual respetando el mínimo de 1. Cambiar una poción por una bomba de fuego consume una poción. Rechazar el trato conserva los recursos. |
| La Promesa al Fantasma | Grupo | Buscar los restos de su hermana abre La Tumba sin Nombre. Consolar al fantasma cura al grupo 15 %. Continuar conserva los recursos. |
| El Osario Viviente | Mixto | Reparar su armadura cuesta 35 de oro a un voluntario y recluta al Caballero de hueso. Pedir información explica el jefe. Dejarlo descansar conserva los recursos. |
| El Sepulturero Ciego | Protagonista | Ayudar a localizar la tumba revela el Pasadizo Funerario. Preguntar por las próximas salas identifica las salidas directas. Despedirse conserva los recursos. |
| El Corredor Derrumbado | Mixto | Rescatar al superviviente cuesta 15 % de vida a un voluntario y da 25 de oro por héroe. Tomar el rodeo seguro identifica las salidas directas. |
| La Criatura Encadenada | Grupo | Liberarla abre su regreso. Interrogarla revela el Pasadizo Funerario. Ejecutarla y registrar el nicho da 15 de oro por héroe y resta 2 de iniciativa. |
| El Espejo de los Difuntos | Individual | Mirar tu reflejo tiene un 75 % de dar 1 PM inicial y máximo y un 25 % de restar 3 de iniciativa. Apartar la mirada conserva los recursos. |
| El Mercenario Moribundo | Mixto | Donar una poción consume una poción de un voluntario y abre su regreso. Contratar al mercenario cuesta 40 de oro a un voluntario y lo recluta. Abandonarlo a su suerte conserva los recursos. |

Escudo, iniciativa, PM y aliados temporales duran un combate. Las dos opciones de emboscada exigen que todas las rutas normales restantes ofrezcan un combate antes del jefe. Una emboscada añade dos enemigos y usa el botín de élite. El pasadizo admite un único descubrimiento. El reclutamiento comprueba que haya hueco para el aliado.

| Continuación de grupo | Decisión |
| --- | --- |
| La Tumba sin Nombre | Recuperar y devolver los restos cura al grupo 25 %. Dejar la tumba intacta cierra el encuentro. |
| El Regreso del Guardián | Aceptar su protección da 12 de escudo inicial contra el jefe. Despedirse cierra el encuentro. |
| El Regreso de la Criatura | Recoger la bolsa da 25 de oro por héroe. Dejar la bolsa cierra el encuentro. |
| El Regreso del Mercenario | Aceptar la paga da 20 de oro por héroe. Dejarle la paga cierra el encuentro. |
| El Pasadizo Funerario | Explorar el pasadizo da 20 de oro por héroe. Dejar el depósito sellado cierra el encuentro. |

## Validación

- Chromium ejecutó el motor y los componentes reales mediante Vite. Comprobó 200 semillas, 33 opciones habilitadas para el Arquero distribuidas en los 12 eventos, siete accesos a continuaciones tras serializar el estado, el acceso posterior a la hoguera y el rechazo de aportes repetidos. Las opciones exclusivas de otras clases quedaron fuera de ese recorrido.
- La validación del cierre de combate marcó victorias para aislar las recompensas. Verificó la runa del primer combate, el aprendizaje o mejora del segundo y el descenso del jefe a la sala de recompensas. En Chromium se cargaron las tres ilustraciones del Arquero de UI.02 y se comprobó su distribución en tres columnas a 1280 px y una a 390 px.
- Vitest focalizado en Eventos 2.0, mapa, ritmo y runas obtuvo 55 de 56. La prueba histórica de huella clásica arroja igualmente 470f1889 en un árbol limpio de e621c58, frente al 66dfc137 que espera. La prueba se conserva. El cooperativo en memoria cubre decisiones del cliente, publicación del estado, reanudación y reintentos.
- Supabase Realtime aceptó la suscripción desde Chromium. Queda pendiente una partida online completa y la verificación de su persistencia remota. El recorrido automatizado no jugó los combates turno a turno.
