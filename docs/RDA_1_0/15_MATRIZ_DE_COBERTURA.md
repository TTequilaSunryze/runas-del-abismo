# 15 · Matriz de cobertura

RDA 1.0.01 · SHA auditado `03366be`. Aquí se dice qué se comprobó, cómo y qué quedó fuera. Los estados se refieren a **la cobertura de la auditoría**, no a la calidad del área: 🟢 cubierta, 🟡 parcial, 🟠 insuficiente, ⚪ sin verificar.

| Apartado del encargo | Método | Cobertura | Qué falta | Informe |
| --- | --- | --- | --- | --- |
| 6 · Flujo completo | Navegador, motor | 🟡 | Sin victoria natural. Tramo 3 → 4 no visto en navegador | 01, 10 |
| 7 · Motor de combate | Lectura, 2.600 combates aleatorios, sesión real | 🟢 | Combates de evento y duelo fuera del barrido | 02 |
| 8 · Héroes | Lectura, scripts, simulación, 7 de 8 vistos en navegador (falta la Tejedora) | 🟡 | Animaciones en movimiento; rendimiento en cooperativo por héroe | 02 |
| 9 · Habilidades activas | 72 de 72 lanzadas por script | 🟢 | Efectos visuales uno a uno | 03 |
| 10 · Runas | Matriz de runa por habilidad | 🟢 | Combinaciones de más de 8 runas en partida real | 03 |
| 11 · Reliquias | 112 de 112: 96 por comparación, 16 por pruebas | 🟢 | Si L16, L18 y L20 desequilibran | 03 |
| 12 · Enemigos e IA | Lectura, scripts, daño por turno | 🟡 | 11 de 13 afijos y las Némesis | 04 |
| 13 · Zonas | Script y navegador | 🟢 | — | 04 |
| 14 · Jefes y final | Lectura, simulación; 4 de 8 vistos en navegador (Plañidera, Madre Raíz, Rey Calcinado y Eco) | 🟡 | Fases y anuncios con una persona | 04 |
| 15 · Mapa, salas y eventos | 40.000 mapas y 50.358 opciones | 🟢 | Aspecto de cada evento | 05 |
| 16 · Economía | 240 expediciones forzadas | 🟡 | Con combates jugados | 05 |
| 17 · Metaprogresión | Scripts y lectura; paneles abiertos en navegador | 🟢 | Contratos en días reales | 06 |
| 18 · Cooperativo | En memoria y 2-4 pestañas | 🟠 | **Dispositivos, redes y Supabase real** | 07 |
| 19 · Guardados | 1.625 estados; navegador | 🟡 | Nube y cuenta reales | 06 |
| 20 · Arte | Hojas de contacto y navegador | 🟡 | Cada animación en movimiento | 08, 14 |
| 21 · Experiencia | Navegador en cuatro resoluciones | 🟡 | Personas que no conozcan el juego | 08 |
| 22 · Audio | Código y medición de sonoridad | ⚪ | **Escucha** | 08 |
| 23 · Técnica y rendimiento | Compilación, suite, dependencias, carga | 🟡 | Fluidez, memoria larga, Firefox, Safari y móvil | 09 |
| 24 · Simulaciones | 1.211 expediciones, tres bots | 🟡 | Zona 4 sin ayuda; ascensiones | 10 |

## Nivel de confianza

| Conclusión | Confianza | Motivo |
| --- | --- | --- |
| Cuelgues, runas nulas, caducidad del guardado, bloqueo cooperativo | Alta | Reproducidos; los cuelgues y las runas, por dos vías |
| Objetivos y artículos inútiles, economía | Alta | Cálculo sobre el catálogo completo |
| Pérdida entre dispositivos | Media-alta | Funciones reales, sin la nube real |
| Dificultad excesiva en solitario | Media | Tres bots coinciden, pero ninguno es una persona |
| Diferencias entre héroes | Media-baja | El bot no usa igual de bien a todas las clases |
| Cooperativo en redes reales, fluidez y sonido | Ninguna | No verificado |

## Sin verificar

1. Cooperativo con dos o más dispositivos y redes distintas.
2. Supabase real: guardado en la nube, cuentas, clasificación diaria y si las migraciones coinciden con lo desplegado.
3. La web publicada: se comprobó que el despliegue terminó bien, no se abrió.
4. Fluidez y consumo de memoria en equipos reales y en sesiones largas.
5. Firefox, Safari, móviles y pantallas táctiles.
6. Escucha del audio.
7. Dificultad con personas y comprensión de un jugador nuevo.
8. Ascensiones 1 a 10 y modificadores, salvo «Sin descanso».
9. Combates especiales de evento, Némesis y 11 afijos.
10. Partidas guardadas antiguas reales; solo se probaron copias artificiales.

## Integridad

- Datos de prueba propios y perfiles de navegador nuevos; las peticiones a Supabase se bloquearon.
- Sin cambios en `src/`, `tests/`, `public/`, `supabase/` ni dependencias.
- Herramientas temporales fuera del repositorio.

## Cobertura añadida en RDA 1.0.02

Lo anterior describe la auditoría y no se ha modificado. Esta fase añade:

| Área | Método | Cobertura | Qué falta |
| --- | --- | --- | --- |
| Motor de combate | Regresiones con sesión real y 794 combates aleatorios nuevos | 🟢 | Combates de evento y duelo fuera del barrido |
| Runas | Matriz automática permanente: 258 parejas de runa genérica y habilidad vigente | 🟢 | Las runas exclusivas siguen con sus propias pruebas |
| Guardados en solitario | 29 pruebas y navegador, con antigüedad simulada hasta 30 días | 🟢 | Una copia real de una versión publicada antigua |
| Reloj de turno | Navegador en tiempo real: 206 s en solitario, 65 s en cooperativo entre pestañas | 🟢 | Cooperativo con equipos distintos (RDA-COOP-613) |
| Suite de pruebas | Completa y obligatoria antes de publicar | 🟢 | Dos simulaciones largas de equilibrio, bajo petición |

## Cobertura añadida en RDA 1.0.03

| Entorno | Cobertura y evidencia | Límite |
| --- | --- | --- |
| Sesiones en memoria | [112 pruebas nuevas](../../tests/rda103.test.ts), incluidas 90 combinaciones, semilla 496, temporizadores controlados, entregas tardías, duplicación, pérdidas y recarga | Combates preparados y cierres inducidos |
| Chromium local | [Capturas y guion](../evidencia/RDA_1_0_03/) con almacenamiento independiente, 1280 × 720 y 1920 × 1080 | Transporte sustituido en el servidor efímero |
| Persistencia | Rechazo, reintento, orden de escrituras, dos beneficiarios y reutilización del código | Simulación de las respuestas de la nube. El final sustituido queda abierto en SAVE-413 |
| Redes y dispositivos | Sin verificar | Criterio 28 y RDA-COOP-613 |

[Informe completo de cooperativo](FASE_03_COOPERATIVO_SIN_BLOQUEOS.md).

## RDA 1.0.04 · Guardados

| Entorno | Cobertura y evidencia | Límite |
| --- | --- | --- |
| [26 pruebas de regresión](../../tests/rda104.test.ts) | Progreso antiguo, dos dispositivos, colisiones de escritura, reintentos, perfiles, finales y cuota | Datos sintéticos y transporte simulado |
| [Chromium local](../evidencia/RDA_1_0_04/) | Pestañas con almacenamiento compartido y perfiles aislados, sin red externa, 1280 × 720 y 1920 × 1080 | Mismo equipo y motor de navegador |
| Servicio desplegado | Sin escrituras de prueba sobre cuentas reales | Falta comprobar la nube real en redes y equipos distintos |

[Informe de progreso seguro](FASE_04_PROGRESO_SEGURO.md).

## RDA 1.0.05 · Runas, mejoras y reliquias

| Entorno | Cobertura y evidencia | Límite |
| --- | --- | --- |
| [Matrices automáticas](../../tests/runasHabilidades.test.ts) | 558 pruebas: toda pareja de runa genérica o mejora y habilidad que el juego ofrece cambia el resultado | Combates preparados. Las runas exclusivas tienen sus propias pruebas |
| [36 regresiones](../../tests/rda105.test.ts) | Una o más por incidencia, con 1.000 mapas del modificador y todas las runas por Reforjar | Datos sintéticos |
| Combates aleatorios | 368 combates y 19.249 acciones, sin excepciones ni casillas compartidas | Jugador al azar |
| [Chromium local](../evidencia/RDA_1_0_05/) | Reforjar bloqueada y disponible, Sacrificio y Pacto en solitario a 1280 × 720 | Escenas preparadas en una partida real. Otras resoluciones, sin verificar |
| Equilibrio | Sin medir: corresponde a RDA 1.0.06 | Cinco héroes son ahora más fuertes |

[Informe de la fase](FASE_05_RUNAS_MEJORAS_RELIQUIAS.md).

## RDA 1.0.06 · Equilibrio I

| Prueba | Cobertura | Límite |
| --- | --- | --- |
| [Expediciones](../evidencia/RDA_1_0_06/resultados.csv) | Ocho héroes con las mismas semillas antes y después, más grupos en el motor | Las decisiones de cada bot favorecen clases distintas. Faltan partidas humanas |
| Vida y daño | Dos jefes por zona con uno a cuatro jugadores. 600 turnos por enemigo en la comparación de daño | Blanco inmóvil, sin armadura |
| Explosivo | Ocho héroes en el motor. Ayuda y ficha en Chromium en un combate preparado a 1280 × 720 y 1920 × 1080 | Una explosión aislada |
| Regresiones | Eco del Pistolero, curva de guardados anteriores y escala experimental A/B/C | [Informe de la fase](FASE_06_EQUILIBRIO.md) |
