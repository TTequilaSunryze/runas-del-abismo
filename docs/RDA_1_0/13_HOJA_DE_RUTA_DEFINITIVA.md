# 13 · Hoja de ruta definitiva hasta la 1.0

Trazada en RDA 1.0.01 (SHA auditado `03366be`) y actualizada en RDA 1.0.02 a 1.0.06. El director aprobó el **escenario B**. El contenido está congelado: ninguna fase añade héroes, zonas, enemigos, runas, reliquias ni eventos nuevos.

**Propuesta: 18 fases más, de RDA 1.0.02 a RDA 1.0.19, y 2 de reserva.** El orden responde a las dependencias: primero lo que rompe o pierde partidas, después los sistemas, luego el equilibrio, que solo se puede ajustar cuando las runas funcionan, y al final presentación y validación.

Una «fase» equivale a un encargo completo con su validación. Las de arte y equilibrio dependen de entregas y partidas del director, así que pueden dividirse.

## Tres escenarios

| Escenario | Fases tras esta | Incluye | Qué se acepta |
| --- | --- | --- | --- |
| **A. Cierre mínimo jugable** | 10 | 02, 03, 04, 05, 06, 07, 08, 11, 18 y 19 | Zonas 3 y 4 con siluetas, tonos sintetizados y dos estilos de interfaz. Se publicaría como acceso anticipado, no como 1.0 |
| **B. 1.0 recomendada** | 18, más 2 de reserva | Todas las de este documento | Siete héroes con una sola vista y láminas de evento por tema |
| **C. 1.0 con acabado artístico completo** | 24, más 2 de reserva | B y seis fases más: vistas y acciones completas de los héroes (2), una lámina por evento en las zonas 2 a 4 (2), ilustración propia de evoluciones y objetivos de jefe (1), ambientes y música por zona (1) | Más originales del director |

**Recomendación: B.** El escenario A no cumple los criterios obligatorios del documento 12. El C mejora el acabado sin resolver ningún problema de juego, y sus seis fases pueden hacerse después de la 1.0.

## Resumen

| Fase | Nombre | Incidencias | P0 / P1 | Complejidad | Necesita al director |
| --- | --- | --- | --- | --- | --- |
| RDA 1.0.01 ✅ | Auditoría integral | — | — | — | Hecho |
| RDA 1.0.02 ✅ | Cuelgues, guardado y red de pruebas | 8, más 1 encontrada | 3 / 2 | M | Hecho: pruebas obligatorias antes de publicar |
| RDA 1.0.03 | Cooperativo sin bloqueos | 6 | 1 / 1 | L | Cinco cierres. SAVE-413 sigue parcial por retención del final |
| RDA 1.0.04 | Progreso seguro entre dispositivos | 4 | 0 / 1 | M | Cuatro cierres con nube simulada y pruebas de navegador |
| RDA 1.0.05 | Runas, mejoras y reliquias que cumplen lo que dicen | 13 | 0 / 2 | L | Trece cierres. El director retiró cuatro reliquias de las ofertas nuevas |
| RDA 1.0.06 | Equilibrio I: solitario y curva de dificultad | 6 | 1 / 2 | L | Tres cierres técnicos. Pendientes ocho partidas humanas y confirmar la dificultad |
| RDA 1.0.07 | Economía, mapa y salas | 8 | 0 / 1 | M | Forja y Mercader Errante: arreglar o retirar |
| RDA 1.0.08 | Metaprogresión coherente | 7 | 0 / 1 | L | Devolución de los Ecos gastados y si los duelos entran en la 1.0 |
| RDA 1.0.09 | Arte de la Zona 3 | 1 | 0 / 1 | XL | Entregar y aprobar cada galería |
| RDA 1.0.10 | Arte del Abismo y desenlace | 4 | 0 / 1 | XL | Entregar y aprobar |
| RDA 1.0.11 | Héroes y sprites de terceros | 3 | 0 / 1 | L | Confirmar licencias o entregar sustitutos; decidir qué Varkhan es el bueno |
| RDA 1.0.12 | Eventos de las zonas 2, 3 y 4 | 2 | 0 / 0 | L | Decidir láminas por tema o una por evento |
| RDA 1.0.13 | Interfaz única | 5 | 0 / 0 | L | Aprobar la galería |
| RDA 1.0.14 | Experiencia del jugador | 7 | 0 / 0 | M | Nombres de los héroes y decisión sobre el vídeo |
| RDA 1.0.15 | Sonido | 6 | 0 / 2 | L | Aportar o aprobar sonidos y aclarar la licencia de la música |
| RDA 1.0.16 | Equilibrio II con datos humanos | 3 | 0 / 0 | M | **Reunir al menos 20 expediciones humanas** |
| RDA 1.0.17 | Rendimiento, limpieza y documentación | 13 | 0 / 0 | M | Probar en sus equipos y autorizar el borrado de ramas |
| RDA 1.0.18 | Cooperativo real y seguridad | 3 | 0 / 1 | M | Autorizar o descartar cambios en Supabase; reunir jugadores |
| RDA 1.0.19 | Candidata y lanzamiento | 0 | 0 / 0 | M | Aprobación final |

## Detalle de cada fase

### RDA 1.0.02 — Cuelgues, guardado y red de pruebas

> ✅ **Completada.** Informe: [FASE_02](FASE_02_ESTABILIDAD_GUARDADOS_PRUEBAS.md). Se añadió RDA-SAVE-419, necesaria para no perder la expedición.

**Objetivo.** Que ningún combate se quede colgado, que una expedición en solitario no se pierda nunca y que las pruebas vuelvan a proteger el proyecto.

| Apartado | Contenido |
| --- | --- |
| Incidencias | RDA-BUG-100 (P0), RDA-BUG-101 (P0), RDA-SAVE-402 (P0), RDA-TEC-505 (P1), RDA-UX-601 (P1), RDA-SAVE-416 (P2), RDA-TEC-213 (P2), RDA-TEC-506 (P3) |
| Alcance exacto | Excepción de «Hora del ocaso»; copia profunda en escindidos e invocaciones; guardado en solitario sin caducidad y aviso antes de sustituir una partida; sin reloj en solitario; adaptación de las 46 pruebas obsoletas y ejecución de la suite antes de publicar. |
| Sistemas | Motor, sesión, guardado, pruebas, despliegue |
| Archivos | `shadowEchoes.ts`, `engine.ts`, `snapshot.ts`, `session.ts`, `screens.ts`, `tests/`, `deploy.yml` |
| Dependencias previas | Ninguna |
| Complejidad | M |
| Riesgos | Tocar el guardado: debe ser retrocompatible. Al adaptar pruebas no se puede relajar su intención. |
| Trabajo artístico | No |
| Intervención del director | Confirmar que las pruebas se exigen antes de publicar |
| Validaciones | Suite completa, regresión de cada cuelgue, reanudar a las 24 h en navegador |
| Criterios de aceptación | Suite verde y obligatoria; cero excepciones en el fuzzer; la partida se reanuda pasadas 24 h |
| Resultado esperado | Base estable sobre la que trabajar |

### RDA 1.0.03 — Cooperativo sin bloqueos

**[Ejecutada](FASE_03_COOPERATIVO_SIN_BLOQUEOS.md).** El criterio 27 se cumple. El ausente conserva sus recompensas y las ofertas válidas. Los clientes esperan al anfitrión original. Relevo posterior a 1.0. RDA-SAVE-413 queda abierta para la entrega de finales sustituidos, pendiente de una decisión de persistencia remota. RDA-COOP-410 y RDA-COOP-613 conservan sus fases.

Alcance original

**Objetivo.** Que un jugador ausente nunca detenga al grupo.

| Apartado | Contenido |
| --- | --- |
| Incidencias | RDA-COOP-400 (P0), RDA-COOP-401 (P1), RDA-COOP-408 (P2), RDA-COOP-409 (P2), RDA-SAVE-413 (P2), RDA-COOP-414 (P3) |
| Alcance exacto | Reglas de espera que ignoren a desconectados; límite de tiempo o «continuar sin él» para elecciones; expulsión por el anfitrión; reconexión del invitado; limpieza al terminar. |
| Sistemas | Sesión, eventos, recompensas |
| Archivos | `session.ts`, `events2.ts`, `run.ts`, `panels.ts` |
| Dependencias previas | 1.0.02 |
| Complejidad | L |
| Riesgos | Duplicar o perder la recompensa del ausente al volver. |
| Trabajo artístico | No |
| Intervención del director | Decidir qué recibe el ausente y si se quiere relevo de anfitrión en la 1.0 |
| Validaciones | Transporte en memoria con 2-4 jugadores y cada situación de la tabla del doc 07 |
| Criterios de aceptación | Ninguna situación de la tabla bloquea; el ausente recupera lo suyo una sola vez |
| Resultado esperado | Cooperativo que siempre avanza |

### RDA 1.0.04 — Progreso seguro entre dispositivos

**[Ejecutada](FASE_04_PROGRESO_SEGURO.md).** Criterio 25 cumplido con datos de prueba. La validación en dispositivos físicos con el servicio real queda pendiente.

Alcance original

**Objetivo.** Que la metaprogresión no se pierda al usar dos dispositivos o cuentas.

| Apartado | Contenido |
| --- | --- |
| Incidencias | RDA-SAVE-403 (P1), RDA-SAVE-411 (P2), RDA-SAVE-412 (P2), RDA-SAVE-420 (P3) |
| Alcance exacto | Fusión completa siempre, no solo la primera vez; separación por cuenta; aviso y copia cuando falle un guardado. |
| Sistemas | Metaprogresión, cuenta |
| Archivos | `account.ts`, `meta.ts`, `screens.ts` |
| Dependencias previas | 1.0.02 |
| Complejidad | M |
| Riesgos | Es la zona más delicada: una fusión mal hecha destruye progreso. Copia previa obligatoria. |
| Trabajo artístico | No |
| Intervención del director | Ninguna; no exige cambiar Supabase |
| Validaciones | Pruebas de fusión en ambos sentidos con datos de prueba |
| Criterios de aceptación | La unión de dos progresos conserva logros, maestría, ascensión y estadísticas |
| Resultado esperado | Progreso fiable |

### RDA 1.0.05 — Runas, mejoras y reliquias que cumplen lo que dicen

**[Ejecutada](FASE_05_RUNAS_MEJORAS_RELIQUIAS.md).** Trece cierres y criterio 14 cumplido. El informe recoge la decisión del director sobre las cuatro reliquias y los demás ajustes de la fase.

Alcance original

**Objetivo.** Que todo lo que se ofrece funcione.

| Apartado | Contenido |
| --- | --- |
| Incidencias | RDA-BUG-201 (P1), RDA-BUG-202 (P1), RDA-BAL-205 (P2), RDA-BAL-206 (P2), RDA-BUG-203 (P2), RDA-BUG-112 (P2), RDA-BUG-301 (P2), RDA-BUG-302 (P2), RDA-BUG-305 (P2), RDA-CONT-204 (P2), RDA-CONT-304 (P2), RDA-BUG-306 (P3), RDA-UX-208 (P3) |
| Alcance exacto | Efectos comunes en las cinco resoluciones propias de héroe; Sacrificio con coste y tope; compatibilidad de runas inalcanzables; reliquias sin uso; «Reforjar la runa»; «Sin descanso». |
| Sistemas | Motor, runas, reliquias, eventos |
| Archivos | `engine.ts`, `runefx.ts`, `runes2.ts`, `runes2Loot.ts`, `relicEffects.ts`, `run.ts` |
| Dependencias previas | 1.0.02 |
| Complejidad | L |
| Riesgos | Cambia el poder de cinco héroes: debe ir antes del equilibrio. |
| Trabajo artístico | No |
| Intervención del director | El director decidió retirarlas de las ofertas nuevas |
| Validaciones | Matriz runa por habilidad y mejora por habilidad |
| Criterios de aceptación | Toda pareja ofrecida produce una diferencia medible |
| Resultado esperado | Sistema de construcción de personaje completo |

### RDA 1.0.06 — Equilibrio I: solitario y curva de dificultad

**Objetivo.** Que la expedición se pueda ganar con los ocho héroes.

| Apartado | Contenido |
| --- | --- |
| Incidencias | RDA-BAL-103 (P0), RDA-BAL-102 (P1), RDA-BAL-105 (P1), RDA-BAL-106 (P2), RDA-BAL-207 (P2), RDA-TEC-516 (P3) |
| Alcance exacto | Vida de enemigos y jefes por zona y número de jugadores; oleadas de La Plañidera; tope de Explosivo; ritmo de Piromante, Tirador y Forjador; banda entre héroes. |
| Sistemas | Escalado, jefes, afijos, héroes |
| Archivos | `tuning.ts`, `bosskits.ts`, `engine.ts`, `ai.ts`, `redesign.ts` |
| Dependencias previas | 1.0.05 |
| Complejidad | L |
| Riesgos | Ajustar solo con bots. Hace falta juego humano. |
| Trabajo artístico | No |
| Intervención del director | **Jugar al menos 8 expediciones, una por héroe**, y fijar la dificultad deseada |
| Validaciones | Mismas semillas y bots de esta auditoría, antes y después |
| Criterios de aceptación | Los de RDA-BAL-103 |
| Resultado esperado | Juego superable de principio a fin |

### RDA 1.0.07 — Economía, mapa y salas

**Objetivo.** Que el oro y la ruta planteen decisiones en las cuatro zonas.

| Apartado | Contenido |
| --- | --- |
| Incidencias | RDA-BAL-300 (P1), RDA-BAL-308 (P2), RDA-BAL-310 (P2), RDA-CONT-309 (P2), RDA-CONT-514 (P2), RDA-BAL-307 (P3), RDA-BAL-313 (P3), RDA-CONT-311 (P3) |
| Alcance exacto | Precios y oro por zona; función de la Forja; tienda única; ruta con elección; opciones de evento sin sentido; salas inalcanzables. |
| Sistemas | Economía, mapa, tienda, eventos |
| Archivos | `pace.ts`, `merchant.ts`, `run.ts`, `expeditionMap.ts`, `events2.ts` |
| Dependencias previas | 1.0.06 |
| Complejidad | M |
| Riesgos | Interacciona con el equilibrio. |
| Trabajo artístico | No |
| Intervención del director | Forja y Mercader Errante: arreglar o retirar |
| Validaciones | Simulador de economía y partidas humanas |
| Criterios de aceptación | Entre el 40 y el 70 % del catálogo pagable al entrar en tienda en cada zona; menos de la mitad de pasos sin elección |
| Resultado esperado | Economía con sentido |

### RDA 1.0.08 — Metaprogresión coherente

**Objetivo.** Que todo objetivo sea alcanzable y todo lo que se vende sirva.

| Apartado | Contenido |
| --- | --- |
| Incidencias | RDA-BUG-404 (P1), RDA-BUG-405 (P2), RDA-BUG-407 (P2), RDA-CONT-406 (P2), RDA-BAL-418 (P3), RDA-UX-312 (P3), RDA-UX-417 (P3) |
| Alcance exacto | Tienda de habilidades y devolución de Ecos; Grimorio, Runas y Atlas sobre el catálogo vigente; contratos y logros; Salón y duelos; textos obsoletos. |
| Sistemas | Refugio, Archivo, contratos, tienda, Salón |
| Archivos | `shop.ts`, `archive*.ts`, `atlas.ts`, `contracts.ts`, `meta.ts`, `run.ts` |
| Dependencias previas | 1.0.04, 1.0.05 |
| Complejidad | L |
| Riesgos | No borrar entradas ya descubiertas ni Ecos: solo añadir y devolver. |
| Trabajo artístico | No |
| Intervención del director | Devolución de los Ecos gastados y si los duelos entran en la 1.0 |
| Validaciones | Barrido de alcance de cada objetivo |
| Criterios de aceptación | Cero objetivos imposibles y cero artículos sin uso |
| Resultado esperado | Refugio fiable |

### RDA 1.0.09 — Arte de la Zona 3

**Objetivo.** Sustituir las siluetas de Ruinas de Ceniza.

| Apartado | Contenido |
| --- | --- |
| Incidencias | RDA-ART-500 (P1) |
| Alcance exacto | 8 comunes, 2 élites y 2 jefes con dos fases. |
| Sistemas | Render, catálogo de láminas |
| Archivos | `src/render/`, `public/iso/` |
| Dependencias previas | Originales del director |
| Complejidad | XL |
| Riesgos | Depende por completo de la entrega de originales. |
| Trabajo artístico | **Sí: 12 originales** |
| Intervención del director | Entregar y aprobar cada galería |
| Validaciones | Galería previa y capturas en cuatro resoluciones |
| Criterios de aceptación | Doce enemigos con hoja aprobada en el tablero |
| Resultado esperado | Zona 3 terminada |

### RDA 1.0.10 — Arte del Abismo y desenlace

**Objetivo.** Que el final sea el clímax del juego.

| Apartado | Contenido |
| --- | --- |
| Incidencias | RDA-ART-501 (P1), RDA-CONT-104 (P2), RDA-ART-523 (P3), RDA-CONT-110 (P3) |
| Alcance exacto | 4 comunes, 2 élites y 2 jefes; sustitución de devorador y larva; objetivos de jefe; texto y pantalla de desenlace propios de cada jefe final. |
| Sistemas | Render, pantalla final |
| Archivos | `src/render/`, `public/iso/`, `screens.ts`, `zones.ts` |
| Dependencias previas | Originales del director |
| Complejidad | XL |
| Riesgos | Igual que la anterior. |
| Trabajo artístico | **Sí: 10 originales** y, si se quiere, una ilustración de cierre |
| Intervención del director | Entregar y aprobar |
| Validaciones | Capturas del jefe final y del desenlace |
| Criterios de aceptación | Diez enemigos con hoja aprobada y desenlace según el jefe vencido |
| Resultado esperado | Final a la altura |

### RDA 1.0.11 — Héroes y sprites de terceros

**Objetivo.** Eliminar recursos sin licencia y unificar a los héroes.

| Apartado | Contenido |
| --- | --- |
| Incidencias | RDA-ART-502 (P1), RDA-ART-504 (P2), RDA-ART-210 (P3) |
| Alcance exacto | Arquero, ent y tejedora propios; Varkhan con acciones, Avatar y retrato coincidentes; escala común. |
| Sistemas | Render, héroes |
| Archivos | `src/render/`, `public/heroes/` |
| Dependencias previas | Originales del director |
| Complejidad | L |
| Riesgos | Riesgo legal mientras sigan publicados. |
| Trabajo artístico | **Sí: 4 originales** |
| Intervención del director | Confirmar licencias o entregar sustitutos; decidir qué Varkhan es el bueno |
| Validaciones | Galería previa y prueba en tablero |
| Criterios de aceptación | Ningún recurso sin licencia documentada |
| Resultado esperado | Ocho héroes coherentes |

### RDA 1.0.12 — Eventos de las zonas 2, 3 y 4

**Objetivo.** Llevar los eventos al formato de la Zona 1.

| Apartado | Contenido |
| --- | --- |
| Incidencias | RDA-ART-513 (P2), RDA-CONT-303 (P2) |
| Alcance exacto | Conversión de los eventos zonales y comunes vigentes al formato narrativo. **Sin eventos nuevos.** |
| Sistemas | Eventos |
| Archivos | `narrativeEvents/`, `zones.ts`, `commonEvents.ts`, `events2.ts` |
| Dependencias previas | 1.0.03, 1.0.05 |
| Complejidad | L |
| Riesgos | Volumen de contenido; mantener efectos idénticos. |
| Trabajo artístico | **Sí: 10-12 láminas por tema** |
| Intervención del director | Decidir láminas por tema o una por evento |
| Validaciones | Barrido de opciones con 1 y 4 héroes |
| Criterios de aceptación | Mismo formato y sin iconos ampliados en las cuatro zonas |
| Resultado esperado | Eventos homogéneos |

### RDA 1.0.13 — Interfaz única

**Objetivo.** Un solo lenguaje visual en todo el recorrido.

| Apartado | Contenido |
| --- | --- |
| Incidencias | RDA-ART-602 (P2), RDA-UX-600 (P2), RDA-UX-604 (P2), RDA-UX-606 (P2), RDA-UX-610 (P3) |
| Alcance exacto | Migrar asentamiento, descanso, forja, tienda, eventos, victoria y derrota a C01-C07; escala a 1440p; avisos fuera de los títulos; tamaño mínimo de texto. |
| Sistemas | Interfaz |
| Archivos | `screens.ts`, `settlement.ts`, `ornamental*.css`, `style.css` |
| Dependencias previas | 1.0.07, 1.0.08 |
| Complejidad | L |
| Riesgos | Regresiones visuales; aplicar CARD.001. |
| Trabajo artístico | Solo recursos ya aprobados |
| Intervención del director | Aprobar la galería |
| Validaciones | Capturas de cada pantalla en las cuatro resoluciones |
| Criterios de aceptación | Ninguna pantalla con la familia antigua; nada cortado; mínimo 12 px |
| Resultado esperado | Juego visualmente unido |

### RDA 1.0.14 — Experiencia del jugador

**Objetivo.** Que alguien nuevo entienda qué hace, por qué pierde y qué puede ajustar.

| Apartado | Contenido |
| --- | --- |
| Incidencias | RDA-ART-603 (P2), RDA-UX-605 (P2), RDA-UX-607 (P2), RDA-UX-608 (P2), RDA-UX-108 (P3), RDA-UX-609 (P3), RDA-UX-611 (P3) |
| Alcance exacto | Causa de la derrota; requisitos de opciones; Ajustes; apertura progresiva; previsiones; nombres; vídeo de introducción. |
| Sistemas | Interfaz, tutorial |
| Archivos | `screens.ts`, `settlement.ts`, `combat.ts` |
| Dependencias previas | 1.0.13 |
| Complejidad | M |
| Riesgos | Alcance fácil de inflar. |
| Trabajo artístico | Vídeo o ilustración de entrada |
| Intervención del director | Nombres de los héroes y decisión sobre el vídeo |
| Validaciones | Prueba con dos personas que no conozcan el juego |
| Criterios de aceptación | Las dos completan la Zona 1 o explican por qué perdieron, sin ayuda |
| Resultado esperado | Juego comprensible |

### RDA 1.0.15 — Sonido

**Objetivo.** Sustituir los tonos provisionales.

| Apartado | Contenido |
| --- | --- |
| Incidencias | RDA-AUD-503 (P1), RDA-AUD-509 (P1), RDA-AUD-510 (P2), RDA-AUD-512 (P2), RDA-UX-511 (P2), RDA-AUD-525 (P4) |
| Alcance exacto | Capa de muestras de `feature/audio-demo-01`; efectos por familia; volumen separado; música por zona, jefe y final; procedencia documentada. |
| Sistemas | Audio |
| Archivos | `sfx.ts`, `music.ts`, `public/music/` |
| Dependencias previas | 1.0.02 |
| Complejidad | L |
| Riesgos | Licencias. |
| Trabajo artístico | Muestras de sonido |
| Intervención del director | Aportar o aprobar sonidos y aclarar la licencia de la música |
| Validaciones | Escucha real con el director |
| Criterios de aceptación | Sin tonos sintetizados en el combate y licencia de cada archivo escrita |
| Resultado esperado | Juego que suena terminado |

### RDA 1.0.16 — Equilibrio II con datos humanos

**Objetivo.** Ajuste fino con el juego ya completo.

| Apartado | Contenido |
| --- | --- |
| Incidencias | RDA-CONT-107 (P2), RDA-BAL-111 (P3), RDA-BAL-515 (P3) |
| Alcance exacto | Héroes, élites, jefes y economía de 1 a 4 jugadores; reglas de zona en jefes; combates de evento; ascensiones. |
| Sistemas | Escalado |
| Archivos | `tuning.ts`, `bosskits.ts`, `pace.ts` |
| Dependencias previas | 1.0.06, 1.0.07, 1.0.12 |
| Complejidad | M |
| Riesgos | Pocas partidas de muestra. |
| Trabajo artístico | No |
| Intervención del director | **Reunir al menos 20 expediciones humanas** |
| Validaciones | Telemetría local y simulador |
| Criterios de aceptación | Banda de victorias acordada, por héroe y número de jugadores |
| Resultado esperado | Dificultad definitiva |

### RDA 1.0.17 — Rendimiento, limpieza y documentación

**Objetivo.** Carga rápida, repositorio sano y documentos veraces.

| Apartado | Contenido |
| --- | --- |
| Incidencias | RDA-PERF-507 (P2), RDA-PERF-612 (P2), RDA-PERF-508 (P3), RDA-TEC-109 (P3), RDA-TEC-314 (P3), RDA-TEC-517 (P3), RDA-TEC-518 (P3), RDA-TEC-519 (P3), RDA-TEC-520 (P3), RDA-TEC-522 (P3), RDA-ART-524 (P4), RDA-TEC-212 (P4), RDA-TEC-521 (P4) |
| Alcance exacto | Carga por zona; división del paquete; retirar páginas de prueba; medir en equipos reales; ciclos y código sin uso demostrado; README, GDD y AGENTS. |
| Sistemas | Técnica |
| Archivos | `board.ts`, `vite.config.ts`, `index.html`, `docs/` |
| Dependencias previas | 1.0.13 |
| Complejidad | M |
| Riesgos | Borrar código que aún usan partidas antiguas. |
| Trabajo artístico | No |
| Intervención del director | Probar en sus equipos y autorizar el borrado de ramas |
| Validaciones | Medición de carga y fluidez |
| Criterios de aceptación | Menos de 6 MB antes de la primera partida; 60 fps de media en un equipo modesto |
| Resultado esperado | Versión ligera |

### RDA 1.0.18 — Cooperativo real y seguridad

**Objetivo.** Validar el modo con personas y redes distintas.

| Apartado | Contenido |
| --- | --- |
| Incidencias | RDA-COOP-613 (P1), RDA-COOP-410 (P2), RDA-TEC-415 (P2) |
| Alcance exacto | Sesiones de 2, 3 y 4 jugadores; identidad en el canal; clasificación diaria. |
| Sistemas | Red, Supabase |
| Archivos | `transport.ts`, `session.ts`, `supabase/` |
| Dependencias previas | 1.0.03, 1.0.16 |
| Complejidad | M |
| Riesgos | **Tocar Supabase exige autorización expresa.** |
| Trabajo artístico | No |
| Intervención del director | Autorizar o descartar cambios en Supabase; reunir jugadores |
| Validaciones | Guion de sesión con desconexiones provocadas |
| Criterios de aceptación | Los de RDA-COOP-613 |
| Resultado esperado | Cooperativo validado |

### RDA 1.0.19 — Candidata y lanzamiento

**Objetivo.** Comprobar los criterios del doc 12 y publicar.

| Apartado | Contenido |
| --- | --- |
| Incidencias | Todas las pendientes |
| Alcance exacto | Auditoría de regresión, corrección de lo que aparezca, notas de versión y publicación. Sin funciones nuevas. |
| Sistemas | Todo |
| Archivos | — |
| Dependencias previas | Todas |
| Complejidad | M |
| Riesgos | Hallazgos tardíos. |
| Trabajo artístico | No |
| Intervención del director | Aprobación final |
| Validaciones | Todos los criterios del doc 12 |
| Criterios de aceptación | Todos los obligatorios cumplidos |
| Resultado esperado | Runas del Abismo 1.0 |

## Fases en paralelo

- **Puede avanzar ya, sin esperar al código:** los originales de las fases 09, 10, 11 y 12 y los sonidos de la 15. El detalle está en el documento 14. Es lo que más acorta el calendario.
- **No conviene solapar:** 05 y 06, porque la primera cambia el poder de cinco héroes; 07 y 16, porque comparten economía.
- **Independientes entre sí:** 03, 04 y 15, una vez cerrada la 02.

## Reserva

Las dos fases de reserva cubren lo que esta auditoría no pudo comprobar: cooperativo en redes reales, fluidez en equipos modestos y dificultad con personas. Si nada aparece, no se usan.

## Fase en curso

**[RDA 1.0.06 · Equilibrio I](FASE_06_EQUILIBRIO.md)**. Se puede probar la nueva curva en expediciones nuevas. Faltan al menos ocho partidas humanas, una por héroe, para decidir los ajustes siguientes. La 1.0.07 sigue pendiente.
