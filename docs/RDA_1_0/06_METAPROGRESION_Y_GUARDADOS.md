# 06 · Metaprogresión, Refugio y guardados

**Actualización [RDA 1.0.04](FASE_04_PROGRESO_SEGURO.md) · `8f2e72d`.** Resueltas RDA-SAVE-403, 411, 412 y 420. Las pruebas cubren cambios de cuenta, fusión en ambos sentidos, reintentos, copias de recuperación y dos pestañas reales de Chromium. Las respuestas de la nube se simularon. La retención del final cooperativo sustituido sigue abierta en RDA-SAVE-413.

## Diagnóstico original

RDA 1.0.01 · SHA auditado `03366be`. Métodos: **L** lectura de código, **S** script contra el código real, **T** prueba automatizada existente. No se ha probado en navegador ni contra Supabase.

## Cuadro resumen

| Sistema | Estado | Método | Conclusión | Incidencias |
| --- | --- | --- | --- | --- |
| Ecos y liquidación final | 🟢 | S | Cobra una vez por final; un final idéntico no se repite | RDA-SAVE-413 |
| Tienda: cosméticos | 🟢 | L | Compra idempotente, sin efecto en combate | — |
| Tienda: habilidades | 🔴 | S | 80 artículos y 12.000 Ecos sin ningún uso | RDA-BUG-404 |
| Mejoras permanentes | 🟢 retiradas | L | Lo gastado se devuelve una vez | — |
| Maestría | 🟡 | S | Sube bien; el Arquero no recibe oro | RDA-BAL-418 |
| Ascensión 0–10 | 🟡 | L | Se desbloquea ganando; efectos no probados aquí | — |
| Logros | 🟡 | S+L | Uno imposible | RDA-CONT-406 |
| Contratos | 🔴 | S | «Buscarreliquias» imposible; los eventos de zona 1 no cuentan | RDA-CONT-406, RDA-BUG-407 |
| Contratos especiales | 🟡 | S+L | Dos imposibles: todas las runas y Grimorio completo | RDA-CONT-406 |
| Bestiario | 🟢 | S | 62 de 62 alcanzables | — |
| Grimorio | 🔴 | S | 72 de 266 alcanzables | RDA-CONT-406 |
| Runas del Archivo | 🔴 | S | 0 de 56 alcanzables | RDA-CONT-406 |
| Atlas | 🟡 | S | Sin eventos narrativos y con 13 pactos retirados | RDA-BUG-407, RDA-CONT-406 |
| Crónicas | 🟡 | S+L | Historias y secretos alcanzables; 7 de 12 hitos, no | RDA-CONT-406 |
| Investigación de Romi | 🟡 | S+L | 23 de 34 expedientes imposibles | RDA-CONT-406 |
| Salón, duelos y Némesis | 🔴 | S | Funcionan, pero con héroes vacíos y kit retirado | RDA-BUG-405 |
| Reto diario | 🟠 | L | Accesible; clasificación falsificable | RDA-TEC-415 |
| Asentamiento | 🟡 | L | 10 de 12 lugares accesibles; 2 «Próximamente» | RDA-UX-417 |
| Guardado de la expedición | 🟢 | S | Ida y vuelta exacta y continuación determinista | — |
| Continuar en solitario | 🔴 | S | Caduca a los 30 minutos | RDA-SAVE-402 |
| Guardado en la nube (anfitrión) | ⚪ | L | Revisado en código, sin probar en real | RDA-SAVE-412, RDA-SAVE-413 |
| Cuenta y varios dispositivos | 🔴 | S | Pierde progreso | RDA-SAVE-403, RDA-SAVE-411 |

## Objetivos imposibles

Se simularon 120 expediciones completas en solitario con decisiones aleatorias y combates forzados a victoria, y se calculó el alcance teórico del repertorio actual.

| Objetivo | Por qué no se puede | Afectados |
| --- | --- | --- |
| Contrato «Buscarreliquias» (diario y semanal) | Cuenta runas v1, que ya no se entregan. Las reliquias actuales no cuentan | 129 de 365 días y 24 de 53 semanas de 2027 |
| Runas del Archivo | Catálogo v1 | 56 entradas, 4 hitos y el especial «Todas las runas» |
| Grimorio | Hechizos anteriores al rediseño (118) y bendiciones (76) | Hitos del 50, 75 y 100 %, y el especial «Grimorio completo» |
| Logro «Reliquia legendaria» | Exige equipo legendario; ya no hay equipo | 1 logro (40 Ecos) |
| Expedientes de Objetos | Reliquias antiguas y sus runas equivalentes | 22 expedientes |
| Expediente de la zona 1 | Pide 3 de 7 sucesos que ya no salen | 1 expediente |
| Pactos del Atlas | Sistema retirado | 13 entradas |

**Comprobado y descartado como fallo**

- El Bestiario se completa: Pilar de huesos, Raíz sanadora, Brasero eterno, Obelisco hambriento y Eco del lamento aparecen durante combates de jefe.
- Los logros de clases ocultas no se muestran.
- «Cerrar el Abismo» es alcanzable, porque la zona 4 forma parte de toda expedición nueva. «Cara a cara» también: Némesis aparece en la simulación.
- «Eco perdido» y los tres secretos tienen contenido activo.

Los eventos narrativos son un caso distinto: se juegan, pero no se registran. En 15 expediciones se resolvieron 29 en la zona 1 y el contrato de eventos quedó en 0 (RDA-BUG-407).

## Guardado de la expedición

| Pregunta | Respuesta | Método |
| --- | --- | --- |
| ¿Cuándo guarda? | En cada cambio, como mucho una vez por segundo; al instante en el Mercader Errante, las salas «?» y los eventos | L |
| ¿Qué se pierde al cerrar? | Como máximo, alrededor de un segundo de acciones. Combate, evento y recompensa se guardan completos | L |
| ¿Es fiel la copia? | 1.625 estados en 9 situaciones: 0 diferencias tras guardar, cargar y migrar | S |
| ¿Continúa igual? | 1.320 continuaciones comparadas: 0 divergencias | S |
| ¿Carga partidas antiguas? | Una partida sin los campos de versión carga con sus reglas y la migración es idempotente | S |
| ¿Y un texto truncado? | Se descarta sin error | S |
| ¿Y un guardado incompleto? | Excepción si faltan `heroes`, `map`, `trail`, o `routes` y `equip` de un héroe (RDA-SAVE-416) | S |
| ¿Y sin espacio? | No falla, pero tampoco avisa (RDA-SAVE-412) | S |
| ¿Cuánto ocupa? | Hasta 21 KB con 1–2 jugadores y 30 KB con 4; el límite del servidor es 300 KB | S |

El problema principal no es la fidelidad, sino la **caducidad**: en solitario la única copia deja de ofrecerse a los 30 minutos, aunque los datos sigan en el navegador.

## Cuenta y varios dispositivos

Ejemplo ejecutado con las funciones reales de fusión y una réplica de `attach()`:

| Dato | Dispositivo A | Dispositivo B (nube, más reciente) | Resultado en A |
| --- | --- | --- | --- |
| Ecos | 300 | 250 | 300 (lo ganado en B no se suma) |
| Logros | victoria | rico | solo rico |
| Maestría | Zorro 300 | Arquero 120 | solo Arquero 120 |
| Ascensión | 1 | 0 | 0 |
| Partidas | 5 | 3 | 3 |

Si el dispositivo local es el más reciente, ocurre lo contrario: la nube pierde lo de B. Archivo, contratos y cosméticos sí se fusionan cuando gana la nube. `mergeMeta` ya resuelve el caso completo, pero solo se usa en la primera entrada.

## Revisión del SQL (solo texto)

| Punto | Valoración |
| --- | --- |
| Perfiles | 🟢 Cada usuario solo lee y cambia su fila |
| Sobrescribir una partida ajena | 🟢 Exige el secreto del anfitrión |
| Leer una partida ajena | 🟠 Posible con el código de 4 letras |
| Puntuación diaria | 🟠 Acepta cualquier valor y permite cambiar nombres de filas existentes |
| Limpieza de `runs` y `daily_scores` | ⚫ No existe en las migraciones |

## Pruebas automatizadas de esta área

Se ejecutaron 8 archivos (`meta`, `contracts`, `specials`, `shop`, `events2`, `runas2`, `archivo` y `fullrun`): **92 pasan y 16 fallan**, en 5 archivos. Los fallos esperan un combate donde ahora hay evento o mapa, y afectan sobre todo a Archivo y contratos. No se ha determinado si cada uno es una prueba desfasada o una regresión; mientras fallen, no protegen estos sistemas.

## Cobertura y límites

- Revisado por lectura: progreso, Archivo, Atlas, contratos, especiales, investigación, tienda, Salón, guardado, cuenta y las cuatro migraciones.
- Las 120 expediciones fuerzan la victoria: miden alcance, no dificultad ni ritmo de Ecos.
- ⚪ Sin verificar: Supabase real (guardado, cuenta, invitaciones y clasificación), si las migraciones coinciden con lo desplegado, el recorrido visual de las pantallas, el adelanto de la marca de tiempo al arrancar y las dos pestañas simultáneas (estas dos últimas, solo por lectura).
- Los scripts de comprobación son temporales y no forman parte del repositorio.
