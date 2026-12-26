# RDA 1.0.02 · Estabilidad, guardados y red de pruebas

Diciembre de 2026 · rama `feature/rda-1-0-02-estabilidad-guardados-pruebas` · parte de `d224809`.

## 1. Resumen ejecutivo

Las ocho incidencias de la fase están resueltas, más una encontrada por el camino que también borraba partidas (RDA-SAVE-419).

- **Cuelgues:** los dos combates que se bloqueaban terminan bien. 794 combates aleatorios nuevos, sin excepciones.
- **Guardados:** la expedición en solitario ya no caduca, se avisa antes de sustituirla y una copia dañada se explica en vez de romper el menú.
- **Reloj:** en solitario se piensa sin límite. El cooperativo conserva sus 60 segundos.
- **Pruebas:** de 46 fallos a 0, sin borrar ni omitir ninguna. El despliegue no publica si falla una.
- **Criterios de la 1.0:** de 10 a 14 de 35 (**del 29 % al 40 %**).

No se han tocado Supabase, la autenticación, el equilibrio, el contenido ni el arte. Ningún almacenamiento real se ha modificado: todo se probó con perfiles de navegador nuevos y datos propios.

## 2. Estado inicial

| Medida | Antes | Después |
| --- | --- | --- |
| Pruebas totales | 1.107 | 1.415 |
| Correctas | 1.059 | 1.413 |
| Fallidas | 46 | 0 |
| Omitidas | 2 | 2 |
| Archivos que no se ejecutan | 1 (`iso.test.ts`) | 0 |
| Compilación | Correcta | Correcta |
| Pruebas en el despliegue | No | Obligatorias |

Entre las correctas hay 141 escritas con `it.fails`: describen defectos abiertos que corresponden a otras fases (140 de RDA-BUG-201 y 1 de RDA-TEC-516). Pasan **mientras el defecto existe** y avisan en cuanto se corrige; no significan que esas runas funcionen.

## 3. Causas raíz y soluciones

| Incidencia | Causa | Solución |
| --- | --- | --- |
| **RDA-BUG-100** | «Hora del ocaso» golpea y después quita la marca de Sentencia. Si el golpe acaba con el último enemigo, el fin del combate ya ha retirado todas las marcas, y leerlas daba una excepción. La victoria quedaba sin cobrar | La marca se retira solo si sigue ahí. El orden de los golpes y los efectos no cambia |
| **RDA-BUG-101** | Al dividirse una unidad, la copia era superficial: original y copias escribían sobre los mismos contadores. El núcleo de una Salamandra detonaba, se borraba y las demás seguían apuntando a él | Toda unidad que entra en un combate recibe su propio estado. Las copias heredan acumulaciones, pero no los anuncios ni el núcleo pendientes del original. Se aplica a escisiones, invocaciones, oleadas y al eco del Heraldo |
| **RDA-SAVE-402** | Una sola clave y un solo límite de 30 minutos para el solitario y la sala en línea | El solitario no caduca. La sala conserva sus 30 minutos en otra clave |
| **RDA-SAVE-419** (nueva) | Cerrar un duelo o el laboratorio borraba la única copia, y una sala en línea escribía encima | Cada modo toca solo la suya |
| **RDA-SAVE-416** | La carga comprobaba solo versión y clases, y empezar otra partida sustituía la anterior sin preguntar | Validación completa, campos ausentes rellenados, contenido retirado quitado y aviso previo |
| **RDA-UX-601** | El reloj se activaba para cualquier héroe humano, y la entrada en vídeo se lanzaba al salir de la sala de preparación, también al reanudar | Hay reloj solo si la expedición tiene héroes de dos o más personas. El vídeo sale solo al empezar |
| **RDA-TEC-505** | Cambios de reglas aprobados que no llegaron a las pruebas, y un despliegue que solo compilaba | Pruebas adaptadas y puerta de calidad en el despliegue |
| **RDA-TEC-213** | Las pruebas de runas usaban hechizos retirados | Matriz sobre las habilidades vigentes |
| **RDA-TEC-506** | El módulo de audio registraba oyentes del navegador al importarse | Se registran solo si hay navegador |

### Decisiones que conviene conocer

- **Solo o en grupo se decide por los héroes de la expedición**, no por quién está conectado. Un grupo con compañeros caídos sigue siendo un grupo y conserva su reloj.
- **La partida anterior no se toca hasta que la nueva existe.** Se puede confirmar el aviso, entrar en el Refugio, arrepentirse y volver: sigue ahí. Si la nueva no cabe en el almacenamiento, se avisa y la anterior se conserva.
- **Una copia dañada no se borra.** Se explica, se puede volver al menú y solo desaparece si el jugador la abandona o empieza otra tras confirmarlo.
- **Con una expedición y una sala a la vez**, el menú ofrece «Continuar» y «Volver a la sala».

## 4. Archivos modificados

| Archivo | Cambio |
| --- | --- |
| `src/core/combat/shadowEchoes.ts` | Lectura segura de la marca |
| `src/core/combat/engine.ts`, `abyss.ts` | Estado propio por unidad |
| `src/game/snapshot.ts` | Claves separadas, sin caducidad en solitario, aviso de fallo |
| `src/game/run.ts` | Validación, campos ausentes y detección de partida individual |
| `src/game/session.ts` | Reloj, guardado inmediato al empezar y borrado selectivo |
| `src/ui/app.ts`, `screens.ts`, `ctx.ts` | Avisos, menú y entrada en vídeo. Con los marcos y botones ornamentales existentes |
| `src/audio/sfx.ts` | Oyentes solo en navegador |
| `.github/workflows/deploy.yml` | Suite completa antes de compilar |
| `AGENTS.md` | Política de pruebas (`CLAUDE.md` lo incluye) |

## 5. Pruebas añadidas

| Archivo | Pruebas | Qué protege |
| --- | --- | --- |
| `tests/rda102Motor.test.ts` | 12 | Los dos cuelgues: último enemigo, varios vivos, varias sombras, sin Sentencia, sesión real, cooperativo, recompensa única, estado independiente y determinismo. Nueve fallan con el código anterior |
| `tests/rda102Guardados.test.ts` | 29 | Reanudar desde el momento hasta 30 días, versiones antiguas, sustitución, almacenamiento lleno, copias dañadas y reloj |
| `tests/runasHabilidades.test.ts` | 262 | 258 parejas de runa genérica y habilidad vigente en los ocho héroes: 118 con efecto y 140 sin él (RDA-BUG-201) |

## 6. Pruebas actualizadas

Clasificación: **A** cambio de reglas · **B** cambio de catálogo · **C** datos incompatibles · **D** infraestructura · **E** regresión real · **F** herramienta interna · **G** otro.

| Archivo | Fallos | Clase | Motivo y adaptación |
| --- | --- | --- | --- |
| `abyss_archive_phase_b`, `archivo` | 18 | A | Preparaban la partida con el flujo anterior. Usan las reglas clásicas que comprueban o resuelven la reliquia inicial |
| `contracts`, `specials`, `mods` | 6 | A | Igual. En `mods` se excluye el identificador aleatorio de cada expedición |
| `v4`, `v5` | 4 | A | Reliquia inicial, descanso obligatorio y Abismo como última zona. `v4` comprueba ahora la secuencia clásica y la vigente |
| `fullrun`, `run`, `sim` | 4 | F | El jugador automático no sabía resolver las elecciones nuevas |
| `events2` | 1 | A | Reliquia inicial antes de la primera sala |
| `rooms` | 3 | A | La Forja se prueba con reglas clásicas y se añade una prueba del mapa vigente |
| `g4_rutas`, `salas_creadas`, `specialEvents` | 5 | B | La Zona 1 tiene catálogo propio: se comprueba desde la Zona 2. La Senda solo existe en mapas antiguos (RDA-CONT-514) |
| `v9` | 1 | B | Se fija el número real de bendiciones por clase |
| `deploy` | 1 | A | Las casillas de inicio las fija el escenario ilustrado; se comprueba que sean distintas, pisables y libres (RDA-BAL-515) |
| `reglas_zona` | 1 | A | Cada regla se compara con su probabilidad, con cuatro desviaciones de margen y 2.000 semillas |
| `ritmo` | 1 | C | La huella incluía el azar restante. Se compara el mapa completo, que es más estricto |
| `telemetry` | 1 | E | Defecto real ya registrado (RDA-TEC-516, fase 1.0.06). Se prueba en la Zona 2 y el defecto queda con `it.fails` |
| **Total** | **46** | | |

`iso.test.ts` no contaba entre los 46: no llegaba a ejecutarse (**D**, RDA-TEC-506).

**Las dos omitidas** son simulaciones largas de equilibrio en `sim.test.ts` que solo se ejecutan al pedirlas con `SIMN` o `SIMEXP`. Imprimen tablas de resultados para analizarlas; la única comprobación es que el escalado oficial queda restaurado. Ya se omitían antes de esta fase.

## 7. Comparativa y simulación

| Comprobación | Antes | Después |
| --- | --- | --- |
| «Hora del ocaso» sobre el último marcado, con sesión real | Excepción; el combate no avanza | Victoria y vuelta al mapa |
| Combates con Salamandra | 8 excepciones en 97 (se detuvo ahí) | 0 en 529, 98 con dos o más |
| Expedición de cuatro jugadores, semilla 4006 | Excepción en la Zona 3 | Termina, con 5 combates asistidos por el simulador |

**Combates aleatorios, todos con 0 excepciones y sin diferencias de determinismo ni al guardar y cargar:**

| Semillas | Combates |
| --- | --- |
| 1 a 193, impares | 147 |
| 2 a 320, pares | 243 |
| 10001 a 10217, impares | 166 |
| 10002 a 10312, pares | 238 |
| **Total** | **794** |

El barrido aún señala dos cosas que no son de esta fase: caminos previstos que no cuentan con cepos ocultos, algo intencionado, o charcos (RDA-UX-108); y unidades superpuestas por «Intercambio dimensional» (RDA-BUG-112, nueva).

## 8. Evidencias de navegador

Chromium, perfil vacío y peticiones a Supabase bloqueadas. Sin errores en consola.

| Comprobación | Resultado | Tiempo |
| --- | --- | --- |
| Aviso de sustitución a 1280×720 y 1920×1080 | Completo, sin cortes, con foco en «Volver» | — |
| Volver o Escape | Copia idéntica | — |
| Confirmar, entrar en el Refugio y recargar | Copia anterior intacta | — |
| Empezar la nueva | Sustituida al comenzar | — |
| Copias de 31 min, 25 h, 7 y 30 días | Reanudadas idénticas | Simulado |
| La misma copia de 25 h con el código anterior | No ofrece «Continuar» | Simulado |
| Copia truncada, sin héroes o con clase retirada | Explicación; copia y Meta sin cambios | — |
| Turno en solitario | 206 s sin cambios, 75 s de ellos en otra pestaña | Real |
| HUD sin reloj | Sin hueco ni contador a cero | — |
| Recargar en combate | Sin vídeo; mismo combate exacto | Real |
| Terminar el turno a mano y acabar el combate | Correcto; guardado en la sala siguiente | Real |
| Reloj cooperativo, dos pestañas | Cuenta atrás igual en ambas y paso de turno al vencer | Real |
| Compañero que cierra la pestaña | El reloj sigue | Real |

Al comenzar una expedición la Meta cambia solo en el Archivo y los contratos, como siempre.

## 9. Compilación y despliegue

- `npm test`: 1.413 correctas, 0 fallidas, 2 omitidas.
- `npm run build`: correcto. Persiste el aviso conocido de archivos grandes.
- `deploy.yml`: descarga, instalación, suite completa, compilación y publicación. Cada paso detiene los siguientes si falla. Permisos, entorno y `[skip ci]` no cambian.
- **Publicado:** `main` en `d697601`, [ejecución 51961979078](https://github.com/TTequilaSunryze/runas-del-abismo/actions/runs/51961979078) correcta (suite, compilación y Pages).
- **Web publicada abierta en Chromium** con perfil vacío y Supabase bloqueado: muestra la versión `d697601`, guarda al empezar, ofrece «Continuar» con una copia de 25 h, avisa antes de sustituirla y la reanuda sin vídeo.

## 10. Sin verificar

- Cooperativo entre equipos y redes distintas (RDA-COOP-613).
- Copia real de un jugador de una versión publicada antigua: se probaron copias preparadas.
- Paso real de 24 horas: se simuló cambiando la fecha de la copia.
- Reanudar una sala desde la nube: Supabase estaba bloqueado.

## 11. Riesgos residuales

| Riesgo | Alcance |
| --- | --- |
| Dos pestañas en solitario comparten copia | Raro; RDA-SAVE-420, fase 1.0.04 |
| La copia vive en un navegador | Borrar sus datos la elimina. La sincronización es de la fase 1.0.04 |
| El despliegue tarda algo más y depende de la suite | Es el objetivo: una prueba roja detiene la publicación |
| Las copias escindidas ya no comparten contadores | Corrige el defecto. Puede variar ligeramente algún combate con escindidos; no se ha ajustado el equilibrio |

## 12. Incidencias

- **Nuevas:** RDA-BUG-112 (P2, fase 1.0.05), RDA-SAVE-419 (P2, resuelta aquí) y RDA-SAVE-420 (P3, fase 1.0.04).
- **Precisadas:** RDA-CONT-204 (son siete runas inalcanzables, no seis) y RDA-BUG-201 (se añade Ruptura en «Disparo de ruptura»).
- **Abiertas:** 91. P0: 2 · P1: 14 · P2: 43 · P3: 28 · P4: 4.
- **P0 abiertas:** RDA-COOP-400 (fase 1.0.03) y RDA-BAL-103 (fase 1.0.06).

La siguiente fase es **RDA 1.0.03 — Cooperativo sin bloqueos**. No empieza hasta que el director la pida.

Evidencias: [`docs/evidencia/RDA_1_0_02/`](../evidencia/RDA_1_0_02/README.md).
