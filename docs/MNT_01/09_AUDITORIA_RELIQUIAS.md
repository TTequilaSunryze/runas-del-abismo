# MNT.01 · 9. Auditoría del sistema de obtención de reliquias

**Caso que la motiva:** dirección artística llegó al jefe de la Zona 2 con **tres reliquias**. La auditoría confirma que
es el resultado esperado del sistema actual en una ruta sin élites opcionales, no un fallo.

## 1. Cómo funciona hoy

Código: `src/game/relicLoot.ts` (ofertas, pesos, azar propio `relicRng`), `src/game/run.ts` (entrega tras combate y
al crear la expedición), `src/game/eventEffects.ts` (efectos `relic` de los acontecimientos), catálogo
`src/core/relicCatalog.ts`: **112 reliquias** (50 comunes `C`, 40 raras `R`, 22 legendarias `L`). Las reliquias son
**personales** (cada héroe tiene su oferta y su colección, también en cooperativo).

| Fuente | ¿Da reliquias? | Cómo | Rareza (común/rara/legendaria) |
| --- | --- | --- | --- |
| Inicio de la expedición | ✔ | elegir 1 de 3 | 67 / 30 / 3 % |
| Combate normal | ✘ | — | — |
| Combate de élite (mapa o acontecimiento) | ✔ | elegir 1 de 3 | 35 / 60 / 5 % |
| Jefe de zona | ✔ | **1 legendaria al azar, sin elección** | 0 / 0 / 100 % |
| Acontecimientos de Catacumbas (Zona 1, versión rediseñada) | a veces | 35 efectos `relic(…)` repartidos en 49 acontecimientos, casi siempre tras una opción con coste o una variante con probabilidad (20–70 %); algunos son combates | según el efecto |
| Acontecimientos de Zonas 2, 3 y Abismo | ✘ | sus recompensas son runas, oro y curación | — |
| Cofres / Tesoro | ✘ | objeto, oro o maldición; `RelicSource` ya reserva `'chest'` y `queueExplicitRelicOffer` existe sin usarse | — |
| Mercader | ✘ | «Las reliquias ya no se venden» | — |
| Santuario, forja, descanso | ✘ | — | — |

**Diferencias entre modos:**
- Expediciones nuevas (`relicV: 1`): lo anterior.
- Partidas clásicas/antiguas sin `relicV`: sistema anterior (acontecimiento de reliquia tras el jefe, `RELIC_EVENTS`).
- Duelo/arena: sin reliquias (`relics: false`).
- Cooperativo: idéntico por héroe (cada jugador recibe sus ofertas); no hay reparto.
- Abismo: igual que las demás zonas (élite y jefe).

**Diferencias entre zonas** (perfiles `EXPEDITION_PROFILES`, medido sobre 500 mapas por zona):

| Zona | Élites en el mapa | Élites por ruta (mín–máx) | Rutas con 0 / 1 / 2 / 3 élites | Fuentes extra |
| --- | --- | --- | --- | --- |
| 1 Catacumbas | 1 | 0–1 | 70 / 30 / — / — % | acontecimientos |
| 2 Bosque | 2 | 0–2 | 50 / 42 / 8 / — % | — |
| 3 Ceniza | 3 | 0–3 | 42 / 42 / 14 / 2 % | — |
| Abismo | 2 | 0–2 | 56 / 37 / 6 / — % | — |

(Porcentajes sobre todas las rutas posibles; el jugador elige, así que son una referencia de disponibilidad.)

## 2. Cuántas reliquias consigue un jugador hoy

Reliquias **en el momento de enfrentarse a cada jefe** (las que afectan al combate) y total al terminar 3 zonas.

| Ruta | Supuestos | Jefe Z1 | Jefe Z2 | Jefe Z3 | Total (3 zonas) | Con Abismo |
| --- | --- | --- | --- | --- | --- | --- |
| Pocas oportunidades | sin élites ni acontecimientos con reliquia | 1 | 2 | 3 | 4 | 5 |
| Media | élite en Z2 y Z3, 1 reliquia de acontecimiento en Z1 | 2 | 4 | 6 | 7 | 9 |
| Muchas | todas las élites posibles y 2 reliquias de acontecimiento | 4 | 7 | 11 | 12 | 15 |

El caso del director (3 reliquias ante el jefe de Z2) corresponde a la ruta media-baja: inicio + jefe Z1 + una élite o
un acontecimiento. Además, **la reliquia del jefe de la Zona 3 llega cuando la expedición ya ha terminado** (si no se
juega el Abismo): en la práctica, el máximo útil es un tercio menor que el total.

### Problemas detectados

1. **Frecuencia baja en Zonas 2 y 3:** sus acontecimientos no dan reliquias y las élites son opcionales; una ruta
   prudente solo suma una reliquia (la del jefe) por zona.
2. **Poca decisión:** la reliquia del jefe se asigna al azar y las comunes casi no aparecen después del inicio
   (las élites dan 60 % de raras).
3. **Fuentes declaradas sin usar:** cofre (`'chest'`) y `queueExplicitRelicOffer`.
4. **Sinergias difíciles:** con 3–6 reliquias de 112 rara vez coinciden dos piezas que se potencien.

## 3. Propuesta (para validar en la fase de balance; no implementada)

Objetivo: **8–10 reliquias en una ruta media** al llegar al jefe de Z3, 5–6 en una ruta prudente y 14–16 en una
codiciosa, con más elecciones que reliquias regaladas.

| Fuente | Cambio propuesto | Justificación |
| --- | --- | --- |
| Inicio | sin cambios (1 de 3) | ya funciona |
| Élite | sin cambios (1 de 3); pesos 45/50/5 | más comunes para construir |
| Jefe | **elegir 1 de 2 legendarias** | decisión en lugar de azar |
| **Tesoro** | **nueva**: elegir 1 de 2 (60/38/2) en vez del objeto de equipo; la maldición se mantiene | usa la fuente `chest` ya prevista; 1–2 tesoros por zona |
| **Acontecimientos Z2, Z3 y Abismo** | ~25 % de los acontecimientos con una opción de reliquia con coste (vida, oro, maldición), como en Catacumbas | iguala las zonas y crea decisiones de riesgo |
| Mercader | **1 hueco** de reliquia común o rara a precio alto (≈ 90 / 150 de oro), renovable con R39 | da uso al oro sobrante sin sustituir a las élites |
| Santuario | opcional: elegir entre la mejora de hechizo o 1 reliquia común | solo si la telemetría muestra que faltan reliquias tras el cambio |
| Combate normal | sin reliquias | mantiene el valor de las élites |

### Distribución esperada por zona y fuente (ruta media)

| Fuente | Z1 | Z2 | Z3 | Abismo |
| --- | --- | --- | --- | --- |
| Inicio | 1 | — | — | — |
| Élite | 0–1 | 1 | 1 | 1 |
| Tesoro | 1 | 1 | 1 | 1 |
| Acontecimientos | 0–1 | 0–1 | 1 | 0–1 |
| Mercader (si compra) | 0–1 | 0–1 | 0–1 | 0–1 |
| Jefe | 1 | 1 | 1 | 1 |
| **Acumulado ante el jefe** | **3** | **6** | **9** | **12** |

### Requisitos de implementación (cuando se apruebe)

- **Versión de reglas:** marcar las expediciones nuevas con `relicV: 2` (campo opcional); las de `relicV: 1` conservan
  sus reglas al cargarse. Migración en `migrateRun` sin tocar las colecciones ni la metaprogresión.
- **Azar:** todo sale de `relicRng` (azar propio), para no alterar mapas, botín ni combates.
- **Idempotencia:** cada oferta queda en `relicOffers` con su `nonce`; recargar o resincronizar no genera otra
  (mismo patrón que la oferta de élite). El contrato «Buscarreliquias» y el Archivo cuentan una vez por id.
- **Cooperativo:** el anfitrión crea las ofertas por héroe y reenvía el `RunState`; los clientes solo envían
  `{a:'relic', op:'take'}`.
- **Catálogo:** con más reliquias por partida, revisar que las legendarias (22) no se agoten en Abismo + élites.
