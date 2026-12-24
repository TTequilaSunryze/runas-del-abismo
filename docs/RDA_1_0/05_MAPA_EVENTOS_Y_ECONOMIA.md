# 05 · Mapa, salas, eventos y economía

El mapa y los eventos resuelven sin bloqueos en solitario: no apareció ningún mapa inválido ni ningún evento que se quedara atascado. El problema principal es la economía, porque **el oro deja de importar desde la Zona 2**. El segundo es de acabado: solo la Zona 1 tiene los eventos nuevos.

| Apartado | Estado | Resultado | Incidencias |
|---|---|---|---|
| Generación del mapa | 🟢 COMPLETO | 40.000 mapas válidos, sin rutas cortadas | — |
| Interés de la ruta | 🟡 PARCIAL | Unos 7 de cada 10 pasos no dan elección | RDA-BAL-310 |
| Modificador «Sin descanso» | 🔴 ROTO | No cambia el mapa y paga Ecos | RDA-BUG-301 |
| Descanso, santuario y sala de bendición | 🟢 COMPLETO | Resuelven siempre en las simulaciones | RDA-UX-312 |
| Forja | 🟠 PROVISIONAL | Sin uso posible en 124 de 126 visitas del bot | RDA-BAL-308 |
| Eventos de la Zona 1 | 🟢 COMPLETO | 50 eventos y 5 cadenas, con ilustración | RDA-BAL-313 |
| Eventos de las zonas 2, 3 y 4 | 🟠 PROVISIONAL | Funcionan, con el formato antiguo | RDA-CONT-303, RDA-BUG-302, RDA-CONT-311 |
| Eventos en cooperativo con un ausente | 🔴 ROTO | El grupo se queda bloqueado | RDA-COOP-400 |
| Tienda | 🟡 PARCIAL | Funciona; no es la que describe la documentación | RDA-CONT-309 |
| Economía | 🟠 PROVISIONAL | Sobra oro desde la Zona 2 | RDA-BAL-300 |
| Equipo, cofres, jaula y Senda de sangre | ⚫ AUSENTE | Retirados de las expediciones nuevas | RDA-TEC-314, RDA-CONT-514 |

## Mapa

Se generaron 5.000 mapas por zona, con y sin «Sin descanso», usando el generador que emplea una expedición nueva. Un validador propio comprobó que cada sala se alcanza desde la entrada y llega al jefe. Hubo **0 errores**, y al menos 4.329 de cada 5.000 mapas eran distintos.

### Salas por mapa (media)

| Sala | Zona 1 | Zona 2 | Zona 3 | Zona 4 |
|---|---|---|---|---|
| Combate | 4,4 | 6,4 | 6,7 | 7,8 |
| Élite | 1 | 2 | 3 | 2 |
| Desconocida | 3,6 | 6,7 | 8,0 | 5,8 |
| Tienda | 1 | 1 | 2 | 1 |
| Forja | 1 | 1 | 2 | 1 |
| Santuario | 1 | 1 | 2 | 1 |
| Descanso antes del jefe | 1 | 1 | 1 | 1 |
| Jefe | 1 | 1 | 1 | 1 |

### Qué encuentra una ruta al azar

| Medida | Zona 1 | Zona 2 | Zona 3 | Zona 4 |
|---|---|---|---|---|
| Pasos sin elección | 70 % | 66 % | 67 % | 72 % |
| Pasa por una tienda | 31 % | 31 % | 46 % | 25 % |
| Pasa por una forja | 32 % | 30 % | 46 % | 24 % |
| Pasa por un santuario | 33 % | 31 % | 46 % | 27 % |
| Pasa por una élite | 33 % | 55 % | 60 % | 44 % |
| Descansa antes del jefe | 100 % | 100 % | 100 % | 100 % |

- **Servicios.** Solo el descanso previo al jefe está garantizado en la ruta. La tienda está en todos los mapas, pero hay que elegir el camino que lleva a ella.
- **Elecciones.** Cuando se puede elegir, las salas nunca son todas del mismo tipo.
- **Cruces.** Las líneas del mapa se cruzan entre 2 y 8 veces por mapa. No afecta a las reglas; su lectura en pantalla no se comprobó aquí.
- **Salas desconocidas.** Reparto actual: evento 68 %, combate 12 %, tienda 6 %, descanso 5 %, santuario 5 % y forja 4 %.

## Salas

| Sala | ¿Aparece en una expedición nueva? | Estado | Observaciones |
|---|---|---|---|
| Descanso | Sí | 🟢 | Curar el 30 %, meditar o mejorar un hechizo. Meditar siempre rinde menos que mejorar |
| Forja | Sí | 🟠 | Solo queda templar un hechizo por 3 escofinas (RDA-BAL-308) |
| Santuario | Sí | 🟢 | Una mejora de hechizo por héroe |
| Bendición tras el jefe | Sí, al empezar las zonas 2, 3 y 4 | 🟢 | Evolución o habilidad |
| Tienda genérica | Sí, en las cuatro zonas | 🟢 | Tres runas, una mejora, cuatro consumibles y poción |
| Mercader Errante | No | ⚫ | Terminado, pero inalcanzable (RDA-CONT-309) |
| Pasaje sellado y Cámara Rúnica | Sí, en las zonas 2 a 4 | 🟡 | Hoy sale dentro de una sala desconocida; el texto habla de elegirlo en el mapa |
| Cofre o tesoro | No | ⚫ | Retirado por decisión del director (`docs/MAP_SIN_TESORO.md`) |
| Altar, jaula y Senda de sangre | No | ⚫ | Solo partidas antiguas (RDA-CONT-514) |
| Salas propias | No | ⚫ | `src/content/salas.json` está vacío |

**Dependencias de lo retirado.** La reliquia C45 paga por abrir cofres (RDA-CONT-304), varios textos siguen hablando de objetos (RDA-UX-312) y la Forja perdió dos de sus tres usos.

## Eventos

### Inventario vigente

| Zona | Catálogo | Contenido | Formato |
|---|---|---|---|
| 1 | Oficial de Catacumbas | 50 eventos de entrada (30 comunes, 15 raros, 5 legendarios) con 196 opciones, más 5 cadenas | Narrativo e ilustrado |
| 2 | Antiguo | 7 propios | Votación clásica o de decisiones, sin ilustración |
| 3 | Antiguo | 7 propios | Igual |
| 4 | Antiguo | 6 propios | Igual |
| 2 a 4 | Antiguo | 12 comunes y 10 especiales compartidos, más los ramificados | Igual |

En 60 expediciones simuladas en solitario, 87 eventos fueron del catálogo nuevo y 472 del antiguo. Por tanto, **el 84 % de los eventos de una expedición son del formato antiguo**.

### Ejecución de todas las opciones

Se ejecutaron 50.358 combinaciones. Los estados fueron pobre (sin oro, 1 de vida, sin runas ni reliquias), medio y rico, con 1 y 4 héroes y varias semillas.

| Comprobación | Resultado |
|---|---|
| Excepciones | 0 |
| Valores no numéricos o negativos | 0 |
| Eventos sin salida | 0 |
| Recompensa duplicada al reenviar la acción (Zona 1) | 0 |
| Opciones que nunca tienen efecto | «Reforjar la runa» (RDA-BUG-302) y «agua» de EVC.010, además de las de marcharse |
| Opciones que solo perjudican | Cinco en la Zona 1 (RDA-BAL-313) |
| Opciones que nunca se pueden iniciar | «Quitarle el mapa» y su continuación (RDA-CONT-311) |

- **Bloqueo por falta de oro.** Las opciones de pago de la Zona 1 se bloquean bien. En las zonas 2 a 4, varias se pueden votar sin oro y no hacen nada.
- **EVC.029 «admitir».** Solo aparece disponible con una maldición activa, como está previsto. Con ella, la elimina.
- **EVR.011 «pasadizo».** Estuvo disponible en 124 de 1.000 mapas de prueba, y en ellos cambió el mapa.
- **EVR.005.** Hierro y plata dan lo mismo al momento, pero llevan a continuaciones distintas. No es un error.
- **Cámara vacía.** El código permite una sala desconocida sin nada si se agota una rareza. No ocurrió en 240 expediciones simuladas.

### Cadenas de la Zona 1

Las cinco cadenas se probaron con todos sus inicios y finales, con 1 y 4 héroes y 25 semillas. En 24 de 25 semillas se cerraron con su efecto. En la restante, la ruta no llegó a la sala reservada y la cadena se perdió, tal como está diseñado.

### Cooperativo

Con la sesión real y un invitado desconectado se reprodujeron dos bloqueos:

1. **Evento de la Zona 1.** El grupo no puede salir hasta que el ausente vuelve y pulsa continuar. Ni cerrar la votación ni forzar el avance lo resuelven.
2. **Oferta de reliquia pendiente del ausente.** El mapa no avanza y no muestra ningún mensaje. Sin oferta pendiente, el mismo grupo avanza con normalidad.

Es la misma causa de RDA-COOP-400, que recoge el detalle y la gravedad.

## Economía

> **Datos de bot.** Son 60 expediciones de cuatro zonas por política. Los combates se ganan a la fuerza, con una pérdida de vida al azar. Miden lo que el sistema reparte y cobra, no lo que consigue una persona ni la dificultad. El oro que da cada combate sí es exacto, porque depende del número de combates ganados.

### Oro por zona, por héroe

| Política | | Zona 1 | Zona 2 | Zona 3 | Zona 4 |
|---|---|---|---|---|---|
| Al azar, 1 jugador | Ganado | 544 | 1.101 | 2.061 | 2.754 |
| | Gastado | 117 | 362 | 426 | 213 |
| | Saldo al salir | 427 | 1.167 | 2.802 | 5.344 |
| Busca tiendas, 1 jugador | Ganado | 509 | 932 | 1.707 | 2.253 |
| | Gastado | 210 | 534 | 877 | 461 |
| | Saldo al salir | 299 | 699 | 1.529 | 3.321 |
| Busca élites, 1 jugador | Ganado | 637 | 1.535 | 3.372 | 3.987 |
| | Gastado | 45 | 106 | 88 | 80 |
| | Saldo al salir | 592 | 2.021 | 5.305 | 9.211 |
| Al azar, 4 jugadores | Ganado | 577 | 1.263 | 2.092 | 2.765 |
| | Gastado | 95 | 124 | 220 | 127 |
| | Saldo al salir | 483 | 1.622 | 3.494 | 6.134 |

Los saldos pueden diferir en una moneda por el redondeo.

### Precios frente a oro disponible

| Artículo | Precio | ¿Sube por zona? |
|---|---|---|
| Runas, según rareza | 60, 90, 140, 200 o 280 | No |
| Consumibles | 30, 40, 35 o 90 | No |
| Poción (cura el 30 %) | 25 | No |
| Mejora de habilidad | 70 en la Zona 1 | Sí, +20 por zona |

| Al entrar en una tienda (al azar, 1 jugador) | Zona 1 | Zona 2 | Zona 3 | Zona 4 |
|---|---|---|---|---|
| Oro medio | 206 | 719 | 1.762 | 3.791 |
| Parte del catálogo que se puede pagar | 38 % | 79 % | 99 % | 100 % |

La Zona 1 plantea una decisión real. Después, los ingresos crecen con cada combate y los precios no los siguen (RDA-BAL-300).

### Progresión al terminar, por héroe

| Concepto (media) | Al azar | Busca tiendas | Busca élites | Grupo de 4 |
|---|---|---|---|---|
| Runas engarzadas | 16,0 | 22,0 | 17,4 | 12,1 |
| Reliquias | 7,1 | 6,4 | 13,2 | 7,5 |
| Reliquias legendarias | 4,3 | 4,2 | 5,2 | 4,4 |
| Mejoras de hechizo | 4,4 | 5,0 | 3,2 | 4,5 |
| Habilidades aprendidas | 2,6 | 2,8 | 2,2 | 2,5 |
| Evoluciones | 2,0 | 2,0 | 2,0 | 2,0 |
| Consumibles guardados | 9,9 | 10,2 | 10,7 | 10,2 |
| Combates ganados | 23,4 | 21,3 | 27,7 | 23,8 |

- **Élites.** Buscar élites da casi el doble de reliquias y más oro que cualquier otra ruta. Puede ser la ruta dominante si el jugador las supera; falta medirlo con combates reales.
- **Tiendas en grupo.** Cada héroe del grupo de cuatro compra menos runas porque comparten las mismas tres por visita.
- **Consumibles.** El bot no los usa en combate, así que la cifra solo indica que el suministro llena la mochila.
- **Escofinas.** El saldo medio al salir de cada zona fue de 0,6 o menos, frente a las 3 que pide la Forja.
- **Equipo.** Retirado en las expediciones nuevas: no se obtiene, no se vende y no se usa.

## Cobertura y límites

| Comprobación | Método |
|---|---|
| 40.000 mapas y sus rutas | Script `maps.ts` |
| Opciones de evento | Scripts `events.ts` y `chains.ts` |
| Reliquias, runas y cierre de los combates de evento | Script `misc.ts` |
| Economía | Script `econ.ts`, 240 expediciones, 0 estados atascados |
| Desconexión en cooperativo | Scripts `coop_absent.ts` y `coop_control.ts`, con la sesión real en memoria |
| Pruebas del repositorio (7 archivos del área) | 210 correctas y 1 fallida por reglas antiguas (RDA-TEC-505) |

Los scripts están en `scratchpad/scripts/C/`, fuera del repositorio.

**⚪ NO VERIFICADO:**

- Economía con combates jugados de verdad, y si la dificultad compensa el oro sobrante.
- Aspecto y legibilidad del mapa, los eventos y la tienda en el navegador.
- «Ofrecerle la sed de la fuente» en la Cámara Rúnica: los estados de prueba no incluían la marca que exige.
- Expediciones guardadas con reglas antiguas y salas retiradas dentro de ellas.
- Efecto de la ascensión y del resto de modificadores sobre el oro y los precios.
