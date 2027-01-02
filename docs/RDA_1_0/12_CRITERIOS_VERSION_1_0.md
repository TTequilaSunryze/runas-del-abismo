# 12 · Criterios de la versión 1.0

Fijados en RDA 1.0.01 (SHA auditado `03366be`) y recalculados en RDA 1.0.02 a 1.0.06. «Runas del Abismo 1.0» es la versión que cumple los **35 criterios obligatorios** de esta tabla, sin incidencias P0 ni P1 abiertas.

## Porcentaje verificable

| Resultado | RDA 1.0.01 | RDA 1.0.02 | RDA 1.0.03 | RDA 1.0.04 | RDA 1.0.05 | RDA 1.0.06 | Porcentaje actual |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Cumple | 10 | 14 | 15 | 16 | 17 | 17 | **49 %** |
| Parcial | 6 | 6 | 6 | 6 | 6 | 9 | 26 % |
| No cumple | 16 | 12 | 11 | 10 | 9 | 7 | 20 % |
| No verificado | 3 | 3 | 3 | 3 | 3 | 2 | 6 % |

La fase 02 cerró los criterios 3, 7, 23 y 24. La [fase 03](FASE_03_COOPERATIVO_SIN_BLOQUEOS.md) añade el 27, antes bloqueado por las esperas permanentes. La [fase 04](FASE_04_PROGRESO_SEGURO.md) añade el 25 mediante dos perfiles aislados y una nube simulada. El 28 necesita redes distintas. La [fase 05](FASE_05_RUNAS_MEJORAS_RELIQUIAS.md) añade el 14. El 15 sigue parcial porque el criterio original exige 112 reliquias y el director retiró cuatro de las ofertas nuevas.

La [fase 06](FASE_06_EQUILIBRIO.md) deja los criterios 10, 11 y 12 parciales. Hay victorias reproducibles en el motor y falta la validación humana.

**Método.** Porcentaje = criterios que cumplen ÷ 35. Todos pesan lo mismo; los parciales y los no verificados **no** cuentan como cumplidos. Mide preparación para publicar, **no cantidad de contenido hecho**: el contenido está casi completo, pero un criterio falla aunque solo falle una de sus partes.

## Criterios obligatorios

| N.º | Bloque | Criterio | Hoy | Base | Incidencias |
| --- | --- | --- | --- | --- | --- |
| 1 | Arranque y técnica | La portada responde en menos de 3 s con 20 Mbps | 🟢 Cumple | 1,0 s sobre la compilación de producción (red simulada) | — |
| 2 | Arranque y técnica | `npm run build` limpio | 🟢 Cumple | Compilación sin errores | — |
| 3 | Arranque y técnica | Suite de pruebas en verde y obligatoria antes de publicar | 🟢 Cumple (1.0.02) | 0 fallos y puerta obligatoria en `deploy.yml` | RDA-TEC-505 |
| 4 | Arranque y técnica | Despliegue automático correcto | 🟢 Cumple | Último despliegue de `main` correcto en Actions. No se abrió la web publicada | — |
| 5 | Arranque y técnica | 60 fps de media en un equipo modesto | ⚪ No verificado | El contenedor no tiene GPU | RDA-PERF-612 |
| 6 | Partida completa | Cuatro zonas recorribles sin salas ni eventos que se atasquen en solitario | 🟢 Cumple | 160 expediciones con combates forzados, 0 atascos | — |
| 7 | Partida completa | Ningún cuelgue de combate conocido | 🟢 Cumple (1.0.02) | Los dos conocidos, corregidos; 794 combates aleatorios sin excepciones | RDA-BUG-100, RDA-BUG-101 |
| 8 | Partida completa | El final se alcanza y tiene desenlace propio | 🟡 Parcial | Se alcanza en navegador; la frase es genérica | RDA-CONT-104 |
| 9 | Partida completa | Perder y empezar otra partida | 🟢 Cumple | Probado en navegador | — |
| 10 | Dificultad | Expedición superable en solitario con los ocho héroes | 🟡 Parcial | Victorias con los ocho entre dos bots. Falta confirmar por clase con personas y una misma política | RDA-BAL-103 |
| 11 | Dificultad | Expedición superable en grupo | 🟡 Parcial | Victorias en dúo en el motor. Falta comprobar con grupos humanos | RDA-BAL-103 |
| 12 | Dificultad | Dificultad progresiva, sin muertes imprevisibles | 🟡 Parcial | Explosivo limitado y curva revisada. Falta comparar los dos jefes con personas | RDA-BAL-102, RDA-BAL-105 |
| 13 | Héroes y sistemas | Ocho héroes con habilidades y evoluciones que funcionan | 🟢 Cumple | 72 habilidades y 24 evoluciones con efecto | — |
| 14 | Héroes y sistemas | Toda runa y mejora ofrecida tiene efecto | 🟢 Cumple (1.0.05) | Matrices automáticas de runa y mejora por habilidad, sin excepciones | RDA-BUG-201, RDA-BUG-202 |
| 15 | Héroes y sistemas | 112 reliquias implementadas y con uso posible | 🟡 Parcial | 108 disponibles en ofertas nuevas. C38, C41, R33 y C45 se conservan para partidas anteriores | RDA-CONT-304 |
| 16 | Héroes y sistemas | Todos los enemigos, élites y jefes aparecen y actúan | 🟢 Cumple | Ninguno inaccesible | — |
| 17 | Héroes y sistemas | Todas las opciones de evento se resuelven | 🟢 Cumple | 50.358 combinaciones sin error | — |
| 18 | Economía y meta | El oro plantea decisiones en las cuatro zonas | 🔴 No cumple | Desde la Zona 2 sobra | RDA-BAL-300 |
| 19 | Economía y meta | Todo objetivo permanente es alcanzable | 🔴 No cumple | Grimorio, Runas y contratos imposibles | RDA-CONT-406 |
| 20 | Economía y meta | Nada de lo que se vende es inútil | 🔴 No cumple | 80 habilidades sin uso | RDA-BUG-404 |
| 21 | Economía y meta | Las recompensas se cobran una sola vez | 🟡 Parcial | Correcto, salvo un caso en línea deducido por partes | RDA-SAVE-413 |
| 22 | Guardados | Guardar y cargar conserva el estado exacto | 🟢 Cumple | 1.625 estados sin diferencias | — |
| 23 | Guardados | Reanudar una expedición al día siguiente | 🟢 Cumple (1.0.02) | Copia de 25 h y de 30 días reanudada en navegador (tiempo simulado) | RDA-SAVE-402 |
| 24 | Guardados | Una partida nueva no borra otra sin avisar | 🟢 Cumple (1.0.02) | Aviso con Volver, Continuar y Comenzar nueva expedición | RDA-SAVE-416 |
| 25 | Guardados | Dos dispositivos no pierden progreso | 🟢 Cumple (1.0.04) | Unión en ambos sentidos, reintento tras conflicto y dos perfiles de Chromium con servicio simulado | RDA-SAVE-403 |
| 26 | Cooperativo | Sincronía de 1 a 4 jugadores | 🟢 Cumple | En memoria y entre pestañas | — |
| 27 | Cooperativo | Un jugador ausente no detiene al grupo | 🟢 Cumple (1.0.03) | 90 escenarios en memoria y control del anfitrión en Chromium | RDA-COOP-400, RDA-COOP-401 |
| 28 | Cooperativo | Sesiones reales de 2, 3 y 4 jugadores en redes distintas | ⚪ No verificado | No era posible en este entorno | RDA-COOP-613 |
| 29 | Presentación | Interfaz sin cortes y legible de 1280×720 a 2560×1440 | 🔴 No cumple | Descanso cortado y textos diminutos a 1440p | RDA-UX-600, RDA-UX-604 |
| 30 | Presentación | Un solo lenguaje de interfaz | 🟡 Parcial | Combate y recompensas sí; el resto no | RDA-ART-602 |
| 31 | Presentación | Todo enemigo y héroe con arte aprobado | 🔴 No cumple | 20 enemigos con silueta por código | RDA-ART-500, RDA-ART-501 |
| 32 | Presentación | Licencia documentada de cada recurso | 🔴 No cumple | Cinco sprites, once pistas y un vídeo | RDA-ART-502, RDA-AUD-503 |
| 33 | Presentación | Efectos de sonido definitivos y volumen propio | 🔴 No cumple | Tonos sintetizados | RDA-AUD-509, RDA-UX-511 |
| 34 | Presentación | Música adecuada y reproducida sin fallos | 🟡 Parcial | Funciona; jefes, zonas y finales comparten pista | RDA-AUD-512 |
| 35 | Presentación | Un jugador nuevo entiende qué hace y por qué pierde | 🟡 Parcial | Buen tutorial y sin reloj en solitario (1.0.02); falta la causa de la derrota | RDA-UX-601, RDA-UX-607 |

Además, de forma general: **cero incidencias P0 y P1 abiertas** en el documento 11.

## Cómo se comprueba cada bloque

| Bloque | Prueba de cierre |
| --- | --- |
| Arranque y técnica | Suite y compilación en el flujo de publicación; medición en tres equipos |
| Partida completa | Una expedición ganada por una persona con cada héroe, sin errores en consola |
| Dificultad | Al menos 20 expediciones humanas y los tres bots de esta auditoría con las mismas semillas |
| Héroes y sistemas | Matriz automática de runa y mejora por habilidad; barrido de eventos |
| Economía y meta | Simulador de economía y barrido de objetivos alcanzables |
| Guardados | Reanudar a las 24 h; dos dispositivos con datos de prueba |
| Cooperativo | Guion con 2, 3 y 4 personas y una desconexión provocada en cada sesión |
| Presentación | Capturas de todas las pantallas en cuatro resoluciones; escucha con el director |

## Se deja para después de la 1.0

- Héroes, zonas, enemigos, runas, reliquias y eventos nuevos.
- Relevo automático del anfitrión, si el director lo confirma (RDA-COOP-409).
- Varias vistas por héroe y una lámina por cada evento de las zonas 2 a 4 (escenario C del documento 13).
- Clasificación diaria a prueba de trampas, si exige cambiar Supabase (RDA-TEC-415). Hasta entonces conviene mostrarla como no oficial.
- Duelos 3 contra 3, si el director prefiere ocultarlos a repararlos (RDA-BUG-405).
- Controles táctiles y versión móvil, que no se han auditado.
- Traducciones.
