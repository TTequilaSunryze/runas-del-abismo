# 11 · Registro maestro de incidencias

Creado en RDA 1.0.01 (SHA auditado `03366be`, 97 incidencias). Actualizado en RDA 1.0.02: **100 incidencias, 9 resueltas y 91 abiertas**. Es la tabla de seguimiento de las fases siguientes: al cerrar una incidencia, actualiza aquí su estado y el SHA que la resuelve.

**RDA 1.0.03 · 100 incidencias, 14 resueltas y 86 abiertas.** Cinco cierres y un avance parcial en RDA-SAVE-413. Los textos de diagnóstico de las fichas describen la versión auditada. [Pruebas y límites de la fase](FASE_03_COOPERATIVO_SIN_BLOQUEOS.md).

**RDA 1.0.04 · 100 incidencias, 18 resueltas y 82 abiertas.** La fase cierra cuatro incidencias de guardado. [Pruebas y límites](FASE_04_PROGRESO_SEGURO.md).

**RDA 1.0.05 · 100 incidencias, 31 resueltas y 69 abiertas.** La fase cierra trece incidencias de runas, mejoras y reliquias. [Decisiones, pruebas y límites](FASE_05_RUNAS_MEJORAS_RELIQUIAS.md).

**RDA 1.0.06 · 100 incidencias, 34 resueltas y 66 abiertas.** Tres cierres técnicos. El equilibrio queda en revisión hasta tener partidas humanas. [Comparación y registro de partidas](FASE_06_EQUILIBRIO.md).

## Recuento

| Prioridad | Significado | Total | Resueltas | Abiertas |
| --- | --- | --- | --- | --- |
| P0 | Bloqueante: cuelgue, pérdida de la expedición o meta inalcanzable | 5 | 4 | 1 |
| P1 | Imprescindible para la 1.0 | 16 | 7 | 9 |
| P2 | Importante | 46 | 17 | 29 |
| P3 | Menor | 29 | 6 | 23 |
| P4 | Futuro | 4 | 0 | 4 |

| Tipo | Total |
| --- | --- |
| Error confirmado | 45 |
| Riesgo técnico | 16 |
| Carencia artística | 12 |
| Problema de diseño | 11 |
| Problema de equilibrio | 8 |
| Comprobación pendiente | 5 |
| Mejora opcional | 3 |

**Fusionadas por tener la misma causa:** RDA-ART-209 en RDA-ART-504, RDA-CONT-211 en RDA-CONT-406 y RDA-AUD-315 en RDA-TEC-505.

**Rutas citadas en la evidencia.** Los scripts de la auditoría se ejecutaron fuera del repositorio. Los necesarios para repetir las mediciones principales están en `docs/evidencia/RDA_1_0_01/scripts/`; los demás solo se describen.

## Tabla de seguimiento

| ID | Título | Prioridad | Estado | Tipo | Complejidad | Fase | Resuelta en |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [RDA-BUG-100](#rda-bug-100) | «Hora del ocaso» cuelga el combate si mata al último enemigo marcado por Sentencia | P0 | 🟢 RESUELTO | Error confirmado | XS | RDA 1.0.02 | RDA 1.0.02 |
| [RDA-BUG-101](#rda-bug-101) | Los enemigos «Escindidos» comparten estado interno y la Salamandra puede colgar el combate | P0 | 🟢 RESUELTO | Error confirmado | XS | RDA 1.0.02 | RDA 1.0.02 |
| [RDA-SAVE-402](#rda-save-402) | La expedición en solitario deja de poder continuarse 30 minutos después de cerrarla | P0 | 🟢 RESUELTO | Error confirmado | S | RDA 1.0.02 | RDA 1.0.02 |
| [RDA-COOP-400](#rda-coop-400) | Un jugador que se va bloquea para siempre la expedición del grupo | P0 | 🟢 RESUELTO | Error confirmado | M | RDA 1.0.03 | RDA 1.0.03 · `fb26dff` |
| [RDA-BAL-103](#rda-bal-103) | En solitario ninguna simulación completa la expedición: la vida de enemigos y jefes crece mucho más que el héroe | P0 | 🟡 PARCIAL | Problema de equilibrio | M | RDA 1.0.06 | — |
| [RDA-TEC-505](#rda-tec-505) | 46 pruebas rojas permanentes y publicación sin ejecutar pruebas | P1 | 🟢 RESUELTO | Error confirmado | M | RDA 1.0.02 | RDA 1.0.02 |
| [RDA-UX-601](#rda-ux-601) | El reloj de 60 s corre también en solitario y no hay pausa | P1 | 🟢 RESUELTO | Error confirmado | S | RDA 1.0.02 | RDA 1.0.02 |
| [RDA-COOP-401](#rda-coop-401) | Un jugador conectado pero ausente bloquea al grupo sin que el anfitrión pueda saltarlo ni expulsarlo | P1 | 🟢 RESUELTO | Error confirmado | M | RDA 1.0.03 | RDA 1.0.03 · `fb26dff` |
| [RDA-SAVE-403](#rda-save-403) | Jugar en dos dispositivos con la misma cuenta borra logros, maestría, ascensión y estadísticas | P1 | 🟢 RESUELTO | Error confirmado | M | RDA 1.0.04 | RDA 1.0.04 · `8f2e72d` |
| [RDA-BUG-201](#rda-bug-201) | Siete runas genéricas no hacen nada en cinco de los ocho héroes | P1 | 🟢 RESUELTO | Error confirmado | M | RDA 1.0.05 | RDA 1.0.05 · `4abb59b` |
| [RDA-BUG-202](#rda-bug-202) | Las mejoras Certero y elementales no hacen nada en cinco héroes | P1 | 🟢 RESUELTO | Error confirmado | M | RDA 1.0.05 | RDA 1.0.05 · `4abb59b` |
| [RDA-BAL-102](#rda-bal-102) | El afijo Explosivo mata de un golpe a quien remata cuerpo a cuerpo desde la Zona 2 | P1 | 🟢 RESUELTO | Problema de equilibrio | S | RDA 1.0.06 | RDA 1.0.06 · `4881806` |
| [RDA-BAL-105](#rda-bal-105) | Los dos jefes de la Zona 1 tienen dificultades muy distintas | P1 | 🟡 PARCIAL | Problema de equilibrio | S | RDA 1.0.06 | — |
| [RDA-BAL-300](#rda-bal-300) | El oro deja de tener valor desde la Zona 2 | P1 | 🟠 PROVISIONAL | Problema de equilibrio | M | RDA 1.0.07 | — |
| [RDA-BUG-404](#rda-bug-404) | La tienda vende 80 habilidades (12.000 Ecos) que ninguna clase puede usar | P1 | 🔴 ROTO | Error confirmado | S | RDA 1.0.08 | — |
| [RDA-ART-500](#rda-art-500) | La Zona 3 (Ruinas de Ceniza) no tiene ningún enemigo con arte propio | P1 | 🟠 PROVISIONAL | Carencia artística | XL | RDA 1.0.09 | — |
| [RDA-ART-501](#rda-art-501) | En el Abismo, 8 de 10 enemigos (incluidos los dos jefes finales) son siluetas por código | P1 | 🟠 PROVISIONAL | Carencia artística | XL | RDA 1.0.10 | — |
| [RDA-ART-502](#rda-art-502) | Cinco juegos de sprites de terceros sin licencia confirmada se publican en el juego | P1 | 🟠 PROVISIONAL | Riesgo técnico | L | RDA 1.0.11 | — |
| [RDA-AUD-503](#rda-aud-503) | Procedencia y licencia de las 11 pistas de música y del vídeo de introducción sin documentar | P1 | ⚪ NO VERIFICADO | Comprobación pendiente | XS | RDA 1.0.15 | — |
| [RDA-AUD-509](#rda-aud-509) | Todos los efectos de sonido son tonos sintetizados provisionales | P1 | 🟠 PROVISIONAL | Carencia artística | L | RDA 1.0.15 | — |
| [RDA-COOP-613](#rda-coop-613) | El cooperativo no se ha probado con dispositivos ni redes reales | P1 | ⚪ NO VERIFICADO | Comprobación pendiente | M | RDA 1.0.18 | — |
| [RDA-SAVE-416](#rda-save-416) | La carga no resiste guardados incompletos y una partida nueva pisa la anterior sin avisar | P2 | 🟢 RESUELTO | Error confirmado | S | RDA 1.0.02 | RDA 1.0.02 |
| [RDA-TEC-213](#rda-tec-213) | Las pruebas de runas genéricas usan hechizos retirados | P2 | 🟢 RESUELTO | Riesgo técnico | S | RDA 1.0.02 | RDA 1.0.02 |
| [RDA-COOP-408](#rda-coop-408) | El invitado que recarga no puede volver con «Continuar» | P2 | 🟢 RESUELTO | Error confirmado | S | RDA 1.0.03 | RDA 1.0.03 · `fb26dff` |
| [RDA-COOP-409](#rda-coop-409) | Sin relevo cuando el anfitrión desaparece | P2 | 🟢 RESUELTO | Problema de diseño | L | RDA 1.0.03 | RDA 1.0.03 · `fb26dff` |
| [RDA-SAVE-413](#rda-save-413) | Una partida en línea terminada sigue ofreciendo «Continuar» y puede volver a cobrarse | P2 | 🟡 PARCIAL | Riesgo técnico | S | RDA 1.0.03 | — |
| [RDA-SAVE-411](#rda-save-411) | Entrar con otra cuenta en el mismo navegador hereda el progreso de la anterior | P2 | 🟢 RESUELTO | Error confirmado | S | RDA 1.0.04 | RDA 1.0.04 · `8f2e72d` |
| [RDA-SAVE-412](#rda-save-412) | Los fallos de guardado son silenciosos y un progreso corrupto se reemplaza sin copia | P2 | 🟢 RESUELTO | Error confirmado | M | RDA 1.0.04 | RDA 1.0.04 · `8f2e72d` |
| [RDA-BAL-205](#rda-bal-205) | Sacrificio duplica el daño por sí sola y, con Eficiente, lo multiplica por 3,4-3,6 | P2 | 🟢 RESUELTO | Problema de equilibrio | S | RDA 1.0.05 | RDA 1.0.05 · `4abb59b` |
| [RDA-BAL-206](#rda-bal-206) | Evoluciones, runas y un hechizo que no sirven en solitario | P2 | 🟢 RESUELTO | Problema de diseño | S | RDA 1.0.05 | RDA 1.0.05 · `4abb59b` |
| [RDA-BUG-203](#rda-bug-203) | La runa Sacrificio es gratis en cinco héroes | P2 | 🟢 RESUELTO | Error confirmado | S | RDA 1.0.05 | RDA 1.0.05 · `4abb59b` |
| [RDA-BUG-301](#rda-bug-301) | El modificador «Sin descanso» no cambia nada y paga Ecos | P2 | 🟢 RESUELTO | Error confirmado | S | RDA 1.0.05 | RDA 1.0.05 · `4abb59b` |
| [RDA-BUG-302](#rda-bug-302) | «Reforjar la runa» no hace nada | P2 | 🟢 RESUELTO | Error confirmado | S | RDA 1.0.05 | RDA 1.0.05 · `4abb59b` |
| [RDA-BUG-305](#rda-bug-305) | Siete reliquias no cuentan los combates lanzados por eventos | P2 | 🟢 RESUELTO | Error confirmado | S | RDA 1.0.05 | RDA 1.0.05 · `4abb59b` |
| [RDA-CONT-204](#rda-cont-204) | Seis runas del catálogo no se pueden conseguir con ningún héroe | P2 | 🟢 RESUELTO | Error confirmado | S | RDA 1.0.05 | RDA 1.0.05 · `4abb59b` |
| [RDA-CONT-304](#rda-cont-304) | Cuatro reliquias no sirven en una expedición nueva | P2 | 🟢 RESUELTO | Error confirmado | S | RDA 1.0.05 | RDA 1.0.05 · `4abb59b` |
| [RDA-BAL-106](#rda-bal-106) | Piromante, Tirador y Forjador hacen poco daño para su zona | P2 | 🟢 RESUELTO | Problema de equilibrio | S | RDA 1.0.06 | RDA 1.0.06 · `4881806` |
| [RDA-BAL-207](#rda-bal-207) | Varkhan rinde muy por encima de los demás héroes en solitario | P2 | 🟡 PARCIAL | Problema de equilibrio | M | RDA 1.0.06 | — |
| [RDA-BAL-308](#rda-bal-308) | La Forja casi nunca se puede usar | P2 | 🟠 PROVISIONAL | Problema de diseño | S | RDA 1.0.07 | — |
| [RDA-BAL-310](#rda-bal-310) | El mapa da pocas decisiones y puede no pasar por servicios | P2 | 🟡 PARCIAL | Problema de diseño | M | RDA 1.0.07 | — |
| [RDA-CONT-309](#rda-cont-309) | El Mercader Errante no aparece en expediciones nuevas | P2 | ⚫ AUSENTE | Error confirmado | S | RDA 1.0.07 | — |
| [RDA-CONT-514](#rda-cont-514) | La Jaula y la Senda de sangre son inalcanzables; las rutas ramificadas solo existen desde la Zona 2 | P2 | ⚫ AUSENTE | Error confirmado | S | RDA 1.0.07 | — |
| [RDA-BUG-405](#rda-bug-405) | El Salón guarda héroes sin runas, reliquias, habilidades ni evoluciones y con el kit retirado | P2 | 🔴 ROTO | Error confirmado | M | RDA 1.0.08 | — |
| [RDA-BUG-407](#rda-bug-407) | Los eventos narrativos no cuentan para el Atlas ni para los contratos de eventos | P2 | 🔴 ROTO | Error confirmado | S | RDA 1.0.08 | — |
| [RDA-CONT-406](#rda-cont-406) | Objetivos, colecciones y expedientes imposibles por depender de sistemas retirados | P2 | 🔴 ROTO | Error confirmado | M | RDA 1.0.08 | — |
| [RDA-CONT-104](#rda-cont-104) | La victoria final no tiene desenlace propio | P2 | 🟡 PARCIAL | Problema de diseño | S | RDA 1.0.10 | — |
| [RDA-ART-504](#rda-art-504) | Héroes con formatos incompatibles; el Bárbaro muestra dos personajes distintos | P2 | 🟡 PARCIAL | Carencia artística | XL | RDA 1.0.11 | — |
| [RDA-ART-513](#rda-art-513) | Los eventos de las zonas 2, 3 y 4 no tienen ilustración | P2 | 🟠 PROVISIONAL | Carencia artística | L | RDA 1.0.12 | — |
| [RDA-CONT-303](#rda-cont-303) | Las zonas 2, 3 y 4 siguen con los eventos antiguos | P2 | 🟠 PROVISIONAL | Carencia artística | L | RDA 1.0.12 | — |
| [RDA-ART-602](#rda-art-602) | Dos lenguajes de interfaz conviven en el mismo recorrido | P2 | 🟡 PARCIAL | Carencia artística | L | RDA 1.0.13 | — |
| [RDA-UX-600](#rda-ux-600) | A 2560×1440 la interfaz no crece y los textos quedan diminutos | P2 | 🟡 PARCIAL | Error confirmado | M | RDA 1.0.13 | — |
| [RDA-UX-604](#rda-ux-604) | La sala de descanso se corta a 1280×720 y su texto se lee mal | P2 | 🔴 ROTO | Error confirmado | S | RDA 1.0.13 | — |
| [RDA-UX-606](#rda-ux-606) | Los avisos del Archivo tapan títulos y cabeceras | P2 | 🔴 ROTO | Error confirmado | S | RDA 1.0.13 | — |
| [RDA-ART-603](#rda-art-603) | El vídeo de introducción es fotorrealista | P2 | 🟠 PROVISIONAL | Carencia artística | S | RDA 1.0.14 | — |
| [RDA-UX-605](#rda-ux-605) | Opciones de evento desactivadas sin explicar el motivo | P2 | 🟡 PARCIAL | Error confirmado | S | RDA 1.0.14 | — |
| [RDA-UX-607](#rda-ux-607) | La derrota no explica por qué se ha perdido | P2 | 🟡 PARCIAL | Problema de diseño | S | RDA 1.0.14 | — |
| [RDA-UX-608](#rda-ux-608) | Ajustes solo ofrece sonido y tutorial | P2 | 🟡 PARCIAL | Problema de diseño | M | RDA 1.0.14 | — |
| [RDA-AUD-510](#rda-aud-510) | Acciones importantes sin sonido o con el clic genérico | P2 | 🟡 PARCIAL | Carencia artística | M | RDA 1.0.15 | — |
| [RDA-AUD-512](#rda-aud-512) | La música no distingue zonas en combate, jefes, ni victoria de derrota | P2 | 🟡 PARCIAL | Carencia artística | XS | RDA 1.0.15 | — |
| [RDA-UX-511](#rda-ux-511) | El control de volumen no afecta a los efectos aunque Ajustes diga «Música y efectos» | P2 | 🟡 PARCIAL | Error confirmado | S | RDA 1.0.15 | — |
| [RDA-CONT-107](#rda-cont-107) | Los enemigos pierden sus habilidades de zona en los combates de jefe | P2 | 🟡 PARCIAL | Problema de diseño | M | RDA 1.0.16 | — |
| [RDA-PERF-507](#rda-perf-507) | Al arrancar se piden 249 imágenes (unos 15 MB) de todas las unidades y zonas | P2 | 🟡 PARCIAL | Riesgo técnico | M | RDA 1.0.17 | — |
| [RDA-PERF-612](#rda-perf-612) | Fluidez, memoria y arranque sin medir en equipos reales | P2 | ⚪ NO VERIFICADO | Comprobación pendiente | S | RDA 1.0.17 | — |
| [RDA-COOP-410](#rda-coop-410) | Cualquiera con el código puede suplantar a un jugador o falsear el estado | P2 | 🟠 PROVISIONAL | Riesgo técnico | L | RDA 1.0.18 | — |
| [RDA-TEC-415](#rda-tec-415) | Reto diario falsificable y partidas legibles por código en Supabase | P2 | 🟠 PROVISIONAL | Riesgo técnico | M | RDA 1.0.18 | — |
| [RDA-BUG-112](#rda-bug-112) | «Intercambio dimensional» puede dejar dos unidades en la misma casilla | P2 | 🟢 RESUELTO | Error confirmado | XS | RDA 1.0.05 | RDA 1.0.05 · `4abb59b` |
| [RDA-SAVE-419](#rda-save-419) | Terminar un duelo o el laboratorio borraba la expedición, y jugar en línea la sustituía | P2 | 🟢 RESUELTO | Error confirmado | XS | RDA 1.0.02 | RDA 1.0.02 |
| [RDA-TEC-506](#rda-tec-506) | Las pruebas de proyección no se ejecutan porque el módulo de audio toca el navegador al importarse | P3 | 🟢 RESUELTO | Error confirmado | XS | RDA 1.0.02 | RDA 1.0.02 |
| [RDA-COOP-414](#rda-coop-414) | Detalles de sala: código repetido, «Listo» reversible y quinto jugador | P3 | 🟢 RESUELTO | Error confirmado | S | RDA 1.0.03 | RDA 1.0.03 · `fb26dff` |
| [RDA-BUG-306](#rda-bug-306) | Las reliquias de más opciones no afectan a las ofertas de eventos | P3 | 🟢 RESUELTO | Error confirmado | S | RDA 1.0.05 | RDA 1.0.05 · `4abb59b` |
| [RDA-UX-208](#rda-ux-208) | Textos de habilidades y runas sin cifras o con la cifra equivocada | P3 | 🟢 RESUELTO | Error confirmado | S | RDA 1.0.05 | RDA 1.0.05 · `4abb59b` |
| [RDA-TEC-516](#rda-tec-516) | El experimento de vida de telemetría no afecta a los comunes de la Zona 1 | P3 | 🟢 RESUELTO | Error confirmado | XS | RDA 1.0.06 | RDA 1.0.06 · `4881806` |
| [RDA-BAL-307](#rda-bal-307) | Reliquias dominadas por otra de su misma rareza | P3 | 🟡 PARCIAL | Problema de equilibrio | S | RDA 1.0.07 | — |
| [RDA-BAL-313](#rda-bal-313) | Opciones de evento sin ningún motivo para elegirlas | P3 | 🟡 PARCIAL | Problema de diseño | S | RDA 1.0.07 | — |
| [RDA-CONT-311](#rda-cont-311) | La persecución del Cartógrafo no se puede iniciar | P3 | 🔴 ROTO | Error confirmado | XS | RDA 1.0.07 | — |
| [RDA-BAL-418](#rda-bal-418) | La maestría da oro inicial a siete clases y nada al Arquero | P3 | 🟡 PARCIAL | Error confirmado | XS | RDA 1.0.08 | — |
| [RDA-UX-312](#rda-ux-312) | Textos de salas y modificadores que describen otra cosa | P3 | 🟡 PARCIAL | Error confirmado | S | RDA 1.0.08 | — |
| [RDA-UX-417](#rda-ux-417) | Textos de meta y Refugio que describen sistemas retirados o futuros | P3 | 🟡 PARCIAL | Error confirmado | S | RDA 1.0.08 | — |
| [RDA-ART-523](#rda-art-523) | Flecos de arte: objetivos de jefe, estados de herido y símbolos del sistema | P3 | 🟡 PARCIAL | Carencia artística | M | RDA 1.0.10 | — |
| [RDA-CONT-110](#rda-cont-110) | El Abismo tiene menos variedad que las demás zonas | P3 | 🟡 PARCIAL | Problema de diseño | S | RDA 1.0.10 | — |
| [RDA-ART-210](#rda-art-210) | Resolución desigual entre héroes y evoluciones sin ilustración propia | P3 | 🟠 PROVISIONAL | Carencia artística | XL | RDA 1.0.11 | — |
| [RDA-UX-610](#rda-ux-610) | Textos de 9 y 10 px en el asentamiento y los modificadores | P3 | 🟡 PARCIAL | Error confirmado | S | RDA 1.0.13 | — |
| [RDA-UX-108](#rda-ux-108) | Previsiones con lagunas: charcos ignorados, cifras dispares y críticos revelados | P3 | 🟡 PARCIAL | Error confirmado | S | RDA 1.0.14 | — |
| [RDA-UX-609](#rda-ux-609) | En solitario el héroe siempre se llama «Héroe» | P3 | 🟡 PARCIAL | Mejora opcional | XS | RDA 1.0.14 | — |
| [RDA-UX-611](#rda-ux-611) | El primer contacto expone sistemas para veteranos | P3 | 🟡 PARCIAL | Problema de diseño | S | RDA 1.0.14 | — |
| [RDA-BAL-111](#rda-bal-111) | Los combates especiales de evento tienen cifras marcadas como provisionales | P3 | 🟠 PROVISIONAL | Comprobación pendiente | S | RDA 1.0.16 | — |
| [RDA-BAL-515](#rda-bal-515) | Los héroes empiezan el combate en casillas contiguas | P3 | 🟡 PARCIAL | Comprobación pendiente | XS | RDA 1.0.16 | — |
| [RDA-PERF-508](#rda-perf-508) | JavaScript inicial de 1,87 MB (613 kB comprimido) sin división útil | P3 | 🟡 PARCIAL | Mejora opcional | M | RDA 1.0.17 | — |
| [RDA-TEC-109](#rda-tec-109) | Restos de reglas retiradas en datos y guías de combate | P3 | 🟡 PARCIAL | Riesgo técnico | S | RDA 1.0.17 | — |
| [RDA-TEC-314](#rda-tec-314) | Salas retiradas que siguen en el código | P3 | 🟡 PARCIAL | Riesgo técnico | M | RDA 1.0.17 | — |
| [RDA-TEC-517](#rda-tec-517) | Herramientas y datos internos accesibles en la versión publicada | P3 | 🟡 PARCIAL | Riesgo técnico | S | RDA 1.0.17 | — |
| [RDA-TEC-518](#rda-tec-518) | README, GDD y backlog describen un juego anterior | P3 | 🟠 PROVISIONAL | Error confirmado | S | RDA 1.0.17 | — |
| [RDA-TEC-519](#rda-tec-519) | Peso del repositorio y ramas sin limpiar | P3 | 🟡 PARCIAL | Riesgo técnico | M | RDA 1.0.17 | — |
| [RDA-TEC-520](#rda-tec-520) | Deuda estructural: dependencias circulares, archivos muy grandes y código sin uso | P3 | 🟡 PARCIAL | Riesgo técnico | S | RDA 1.0.17 | — |
| [RDA-TEC-522](#rda-tec-522) | La portada depende de Google Fonts | P3 | 🟡 PARCIAL | Riesgo técnico | XS | RDA 1.0.17 | — |
| [RDA-SAVE-420](#rda-save-420) | Dos pestañas en solitario se pisan la partida guardada | P3 | 🟢 RESUELTO | Riesgo técnico | S | RDA 1.0.04 | RDA 1.0.04 · `8f2e72d` |
| [RDA-AUD-525](#rda-aud-525) | La música sigue sonando con la pestaña oculta y el volumen anula la atenuación del vídeo | P4 | 🟡 PARCIAL | Riesgo técnico | XS | RDA 1.0.15 | — |
| [RDA-ART-524](#rda-art-524) | Recursos publicados sin referencias (alrededor de 1,1 MB) | P4 | 🟡 PARCIAL | Mejora opcional | S | RDA 1.0.17 | — |
| [RDA-TEC-212](#rda-tec-212) | Contenido 1.0 inaccesible dentro del código activo | P4 | 🔵 POSTERIOR A 1.0 | Riesgo técnico | L | RDA 1.0.17 | — |
| [RDA-TEC-521](#rda-tec-521) | Seis avisos de seguridad en dependencias de desarrollo | P4 | 🟡 PARCIAL | Riesgo técnico | S | RDA 1.0.17 | — |

## Fichas

### RDA-BUG-100

**«Hora del ocaso» cuelga el combate si mata al último enemigo marcado por Sentencia** · P0 · 🟢 RESUELTO · Error confirmado · categoría BUG · sistema: Motor de combate · Acechador

- **Descripción:** Al morir el último enemigo, checkOver llama a clearEchoes, que borra shadowMarkedBy; strike() lee después ese campo y lanza una excepción. El estado queda con over=win, pero la sesión no llega a programar el final del combate.
- **Impacto:** La victoria no se cobra y el combate no avanza. En cooperativo afecta a todos, porque la excepción ocurre en el anfitrión. Se recupera recargando (la copia es anterior al lanzamiento), pero repetir la misma jugada vuelve a colgarlo.
- **Evidencia:** Script scripts/A/ocaso.ts con la Session real: excepción «Cannot read properties of undefined (reading 'filter')», over=win y fase «combat» 6 s después. Control con otro enemigo vivo: sin fallo. El fuzzer también lo encontró por azar (semilla 1030). Repetido por el coordinador con el mismo resultado.
- **Archivos:** `src/core/combat/shadowEchoes.ts:88`, `src/core/combat/shadowEchoes.ts:197`, `src/core/combat/engine.ts:294`
- **Pasos:** 1) Acechador con Sentencia aprendida. 2) Crear una sombra junto al último enemigo y programar Incisión. 3) Marcarlo con Sentencia. 4) Lanzar Hora del ocaso de forma que lo mate.
- **Resultado actual:** Excepción; el combate se queda en victoria sin recompensas.
- **Resultado esperado:** El combate termina y aparecen las recompensas.
- **Causa probable:** Uso de t.shadowMarkedBy! tras un golpe que puede terminar el combate y borrar el campo.
- **Recomendación:** Quitar la marca antes de golpear o usar acceso opcional después.
- **Dependencias:** Ninguna
- **Complejidad y fase:** XS · RDA 1.0.02
- **Criterio de aceptación:** Prueba con Session: matar al último enemigo marcado con Ocaso lleva a recompensas.
- **Resolución (RDA 1.0.02, antes 🔴 ROTO):** La lectura de la marca tras el golpe admite que el combate haya terminado (`shadowEchoes.ts`). El resto de sombras y marcas se resuelve igual que antes.
- **Evidencia del cierre:** `tests/rda102Motor.test.ts`; `datos/ocaso_antes.txt` y `ocaso_despues.txt`: la misma jugada pasa de excepción a victoria y mapa.

### RDA-BUG-101

**Los enemigos «Escindidos» comparten estado interno y la Salamandra puede colgar el combate** · P0 · 🟢 RESUELTO · Error confirmado · categoría BUG · sistema: Motor de combate · Afijos

- **Descripción:** splitUnit y summon copian la unidad en superficie: las dos copias y el original comparten el mismo objeto ash, forest o catacomb. En la Salamandra, al detonar un núcleo se borra el de todas y ashRound lanza una excepción durante el turno de la IA.
- **Impacto:** Salamandra Escindida: el turno queda detenido hasta recargar. Resto de escindidos: la partida evoluciona distinto si se recarga, porque el JSON separa los objetos.
- **Evidencia:** scripts/A/sal2.ts: 8 excepciones en 97 combates con Salamandra jugados por bots. scripts/A/ses.ts con la Session real: sin avance 5 s después; tras recargar la copia continúa sin errores. Aparece en 20 de 2000 combates normales generados de la Zona 3 (1 %). El fuzzer halló 5 divergencias tras serializar en 313 combates (Caballero, Espectro y Tejedora escindidos). **Apareció sola** en las simulaciones del coordinador: expedición de cuatro jugadores (Tejedora, Acechador, Arquitecto y Arquero, semilla 4006), Zona 3, excepción en ashRound.
- **Archivos:** `src/core/combat/engine.ts:721`, `src/core/combat/engine.ts:2120`, `src/core/combat/ash.ts:132`
- **Pasos:** 1) Combate de Zona 3 con «Salamandra · Escindido». 2) Matarla. 3) Dejar vivas las copias hasta la ronda siguiente.
- **Resultado actual:** Excepción en ashRound y turno detenido.
- **Resultado esperado:** Cada copia tiene su propio estado y el combate sigue.
- **Causa probable:** Copia superficial de los subobjetos por zona. createCombat sí los clona; summon no.
- **Recomendación:** Clonar ash, forest, catacomb y abisal en summon, igual que en createCombat.
- **Dependencias:** Ninguna
- **Complejidad y fase:** XS · RDA 1.0.02
- **Criterio de aceptación:** Fuzzer sin divergencias al serializar en cada turno y sin excepciones con Salamandra Escindida.
- **Resolución (RDA 1.0.02, antes 🔴 ROTO):** Cada unidad creada por escisión, invocación, oleada o eco recibe su propia copia del estado (`ownState`, `splitState` en `engine.ts`; eco del Heraldo en `abyss.ts`).
- **Evidencia del cierre:** `tests/rda102Motor.test.ts`; Salamandra: de 8 excepciones en 97 combates a 0 en 529; 794 combates aleatorios sin excepciones; la expedición de semilla 4006 supera el punto del cuelgue.

### RDA-SAVE-402

**La expedición en solitario deja de poder continuarse 30 minutos después de cerrarla** · P0 · 🟢 RESUELTO · Error confirmado · categoría SAVE · sistema: Guardado · solitario

- **Descripción:** La única copia de una partida en solitario es rda_snap, con caducidad de 30 minutos. En solitario no se guarda copia en la nube ni rda_host.
- **Impacto:** Se pierde la expedición en curso con solo cerrar el juego y volver más tarde: incumple «guardar y reanudar», criterio obligatorio de la 1.0.
- **Evidencia:** merge.ts con reloj simulado: a los 29 min se lee; a los 31 min readSnapshot devuelve null aunque los datos siguen en localStorage. Confirmado en navegador: pasados 30 min el botón Continuar desaparece; antes de ese plazo la recarga restaura el combate exacto.
- **Archivos:** `src/game/snapshot.ts:6`, `src/ui/screens.ts:366`, `src/game/session.ts:516`
- **Pasos:** 1) Empezar una expedición. 2) Cerrar la pestaña. 3) Volver pasados 31 min.
- **Resultado actual:** No aparece «Continuar».
- **Resultado esperado:** La partida guardada se puede continuar sin límite corto.
- **Causa probable:** SNAPSHOT_TTL se pensó para reconexiones y se aplica también al guardado en solitario.
- **Recomendación:** No aplicar la caducidad a las copias locales en solitario (o ampliarla mucho) y conservarla solo para reconectar a salas.
- **Dependencias:** Ninguna
- **Complejidad y fase:** S · RDA 1.0.02
- **Criterio de aceptación:** Una copia en solitario de hace 7 días se continúa; las de sala conservan su límite.
- **Resolución (RDA 1.0.02, antes 🔴 ROTO):** La expedición en solitario no caduca. La sala en línea conserva sus 30 minutos y se guarda en otra clave (`rda_room`).
- **Evidencia del cierre:** `tests/rda102Guardados.test.ts` y navegador: copias de 31 min, 25 h, 7 y 30 días reanudadas idénticas. Con el código anterior, la de 25 h no ofrecía «Continuar».

### RDA-COOP-400

**RDA 1.0.03 · `fb26dff`** El motor y la sesión aplican la misma presencia. Se preservan las ofertas y se permite cerrar sin el recibo del ausente.

Diagnóstico original

**Un jugador que se va bloquea para siempre la expedición del grupo** · P0 · 🔴 ROTO · Error confirmado · categoría COOP · sistema: Cooperativo · eventos y elecciones

- **Descripción:** Varias condiciones de avance cuentan a todos los héroes sin mirar quién está conectado: eventos narrativos individuales, de grupo y mixtos (exigen el recibo «continuado» de todos), reliquias y runas iniciales, cualquier reliquia pendiente al elegir sala y la recompensa pendiente en la sala 2 de la zona 1. Si quien falta no vuelve, nada avanza.
- **Impacto:** El grupo pierde la expedición si un jugador abandona en una sala «?» narrativa o con una reliquia pendiente. El anfitrión no tiene ninguna acción de salida y reanudar conserva el bloqueo.
- **Evidencia:** coop2.ts y coop3.ts (transporte en memoria): EVC.001 individual, EVC.020 grupo y EVC.030 mixto con 3 jugadores y uno desconectado siguen en «event» tras resolve, leaveNode, forceReady y 10 min simulados. Con reliquia inicial o recompensa pendiente del ausente, goNow no mueve al grupo. Al reconectar el mismo jugador, sí avanza.
- **Archivos:** `src/game/events2.ts:285`, `src/game/events2.ts:290`, `src/game/run.ts:1762`, `src/game/run.ts:1544`, `src/game/session.ts:348`, `src/game/session.ts:403`
- **Pasos:** 1) Sala de 3. 2) Entrar en una sala «?» con evento narrativo. 3) Un jugador cierra la pestaña antes de «Continuar». 4) Los otros dos deciden y continúan.
- **Resultado actual:** Fase «event» permanente; el anfitrión no recibe mensaje de error en la mitad de los casos.
- **Resultado esperado:** El evento se cierra con los presentes o el anfitrión puede cerrarlo; el ausente recibe una resolución segura.
- **Causa probable:** settleEvent2, leaveNode, chooseNode, initialRelicPending e initialRunePending ignoran la presencia y el parámetro force.
- **Recomendación:** Aplicar presencia y cierre forzado del anfitrión en esas guardas, con una resolución por defecto determinista e idempotente para el ausente.
- **Dependencias:** Ninguna
- **Complejidad y fase:** M · RDA 1.0.03
- **Criterio de aceptación:** Pruebas en memoria: con 1 de 3 ausente, cada uno de los puntos enumerados avanza y el ausente se reincorpora sin duplicar recompensas.

### RDA-BAL-103

**En solitario ninguna simulación completa la expedición: la vida de enemigos y jefes crece mucho más que el héroe** · P0 · 🟡 PARCIAL · Problema de equilibrio · categoría BAL · sistema: Escalado de dificultad

**RDA 1.0.06 · `4881806`** Las dos políticas ya completan expediciones. Hay victorias con los ocho héroes al combinar ambas muestras. Sigue abierto el mínimo por clase con el mismo bot y la validación humana.

- **Descripción:** En solitario el jefe pasa de 159-166 PV (Z1) a 530-561, 1081-1128 y 2170-2394 (Z4). Los comunes, en solitario, pasan de 14-66 a 174-1028. Las reducciones por jugar solo no compensan la suma de profundidad, zona y multiplicador plano. El héroe empieza con 60 PV y acaba cerca de 60-96, mientras la vida del jefe se multiplica por unas 14.
- **Impacto:** Si se confirma con personas, quien juega en solitario no llega al final del juego, y ganar la expedición es un criterio obligatorio de la 1.0. Los bots no equivalen a un jugador experto: la gravedad es una estimación prudente.
- **Evidencia:** PV leídos de buildFight. Bot voraz con equipo simulado, 1 o 2 combates por celda: jefes ganados Z1 3 de 12, Z2 2 de 12, Z3 0 de 12 y Z4 0 de 11. En solitario pierde también los normales avanzados (combate 5) de Z2, Z3 y Z4. Muestra pequeña, equipo aproximado y un bot que no juega los objetivos: indica tendencia, no una tasa real. Coordinador: 1211 expediciones con tres bots y ninguna completa. Superan la Zona 1 en solitario: bot voraz 44 de 240, IA de campeón 22 de 800, bot fuerte 33 de 50. En grupo (voraz): 2 jugadores 38 de 60, 3 19 de 36, 4 15 de 20. En navegador, un Pistolero curado al bajar del 50 % cayó ante el jefe de la Zona 3.
- **Archivos:** `src/core/tuning.ts:24`, `src/content/enemies.ts:96`, `src/game/run.ts:1385`
- **Pasos:** Generar jefes por zona con 1 a 4 jugadores y compararlos.
- **Resultado actual:** Vida del jefe en solitario multiplicada por 14 entre Z1 y Z4.
- **Resultado esperado:** Curva acorde con el daño real del héroe en cada zona.
- **Causa probable:** Multiplicadores de profundidad, zona y vida plana que se componen.
- **Recomendación:** Calibrar con partidas humanas completas en solitario y en grupo; después ajustar los multiplicadores.
- **Dependencias:** RDA-BUG-100, RDA-BUG-101
- **Complejidad y fase:** M · RDA 1.0.06
- **Criterio de aceptación:** Con personas que conocen el juego: 15-30 % de expediciones ganadas en Ascensión 0 en solitario y al menos el 60 % superan la Zona 1. Con el bot de referencia, los ocho héroes ganan al menos una de cada diez.

### RDA-TEC-505

**46 pruebas rojas permanentes y publicación sin ejecutar pruebas** · P1 · 🟢 RESUELTO · Error confirmado · categoría TEC · sistema: Pruebas / CI

- **Descripción:** La suite da 46 fallos fijos en 21 archivos. El triaje individual no encuentra ningún fallo real del juego: son expectativas de reglas sustituidas. El despliegue y la validación de PR solo compilan.
- **Impacto:** Una regresión nueva se confunde con los fallos conocidos y puede publicarse sin aviso; no hay criterio automático para cerrar 1.0.
- **Evidencia:** Suite completa: 46 fallos, 1059 correctas, 2 omitidas. Los mismos 46 en dos repeticiones y ya presentes en el commit 5a6eeaa. En una copia, adaptar la preparación hace pasar la mayoría. Detalle en el doc 10. Incluye RDA-TEC-315, fusionada por tener la misma causa.
- **Archivos:** `tests/`, `.github/workflows/deploy.yml:27`
- **Pasos:** npx vitest run
- **Resultado actual:** 46 fallos y publicación igualmente.
- **Resultado esperado:** Suite verde y obligatoria antes de publicar.
- **Causa probable:** Las reglas cambiaron (mapV, reliquia inicial, catálogo de Zona 1) sin actualizar pruebas; el flujo no las ejecuta.
- **Recomendación:** Actualizar o retirar las 46 según el triaje; añadir la suite al flujo de despliegue cuando esté verde.
- **Dependencias:** Autorización del director (AGENTS.md limita la ejecución habitual)
- **Complejidad y fase:** M · RDA 1.0.02
- **Criterio de aceptación:** 0 fallos y el despliegue se detiene si aparece uno.
- **Resolución (RDA 1.0.02, antes 🔴 ROTO):** Las 46 pruebas obsoletas se adaptaron sin borrar ni omitir ninguna, y `deploy.yml` ejecuta la suite completa antes de compilar y publicar.
- **Evidencia del cierre:** `datos/suite_antes.txt` y `suite_despues.txt`: de 46 fallos a 0.

### RDA-UX-601

**El reloj de 60 s corre también en solitario y no hay pausa** · P1 · 🟢 RESUELTO · Error confirmado · categoría UX · sistema: Sesión

- **Descripción:** El turno se termina solo a los 60 s jugando en solitario, sin forma de pausar. Al recargar en pleno combate vuelve a salir el vídeo de la zona sobre la partida mientras el reloj sigue bajando.
- **Impacto:** El jugador que lee sus habilidades o se levanta pierde turnos, y en los jefes un turno perdido cuesta la expedición.
- **Evidencia:** Navegador (timer.cjs): sin tocar nada, el turno pasa al enemigo a los 60 s. Recarga: vídeo encima con el reloj en marcha.
- **Archivos:** `src/game/session.ts:57`, `src/game/session.ts:629`
- **Pasos:** 1) Expedición en solitario. 2) Entrar en combate. 3) Esperar 60 s.
- **Resultado actual:** El turno acaba solo.
- **Resultado esperado:** Sin límite en solitario, o pausa real.
- **Causa probable:** El reloj se activa para todo héroe humano, sin distinguir el transporte local.
- **Recomendación:** No activar el reloj con transporte local; en cooperativo, mantenerlo. Mostrar el vídeo solo al entrar en la zona.
- **Dependencias:** —
- **Complejidad y fase:** S · RDA 1.0.02
- **Criterio de aceptación:** En solitario un turno puede durar 10 minutos sin perderse y el vídeo no reaparece al recargar.
- **Resolución (RDA 1.0.02, antes 🔴 ROTO):** Sin límite de turno cuando la expedición es de una sola persona, decidido por los héroes de la partida y no por quién está conectado. El vídeo de entrada solo sale al comenzar.
- **Evidencia del cierre:** Navegador: 206 s reales sin cambios, 75 de ellos en otra pestaña; recarga sin vídeo. En cooperativo el turno sigue venciendo a los 60 s.

### RDA-COOP-401

**RDA 1.0.03 · `fb26dff`** El anfitrión puede aplazar una decisión tras 60 segundos o expulsar con confirmación. Se rechazan acciones tardías.

Diagnóstico original

**Un jugador conectado pero ausente bloquea al grupo sin que el anfitrión pueda saltarlo ni expulsarlo** · P1 · 🔴 ROTO · Error confirmado · categoría COOP · sistema: Cooperativo · jugador inactivo

- **Descripción:** En combate hay límite de turno (60 s) y de despliegue, pero las elecciones fuera de combate no tienen límite. «Seguir sin esperar» e «Ir ya» se niegan si a alguien le queda algo por elegir, y no existe expulsión.
- **Impacto:** Un jugador que deja la pestaña abierta detiene la partida de todos indefinidamente.
- **Evidencia:** coop2.ts: con recompensa pendiente del invitado, 30 intentos de goNow y forceReady dejan «Alguien aún tiene botín o una elección pendiente»; en eventos narrativos, «Esperando a: c2».
- **Archivos:** `src/game/session.ts:348`, `src/game/session.ts:403`, `src/ui/panels.ts:439`, `src/game/run.ts:783`
- **Pasos:** 1) Terminar un combate con 2 jugadores. 2) El invitado no elige su recompensa. 3) El anfitrión elige y fuerza el avance.
- **Resultado actual:** No avanza nunca mientras el invitado siga conectado.
- **Resultado esperado:** El anfitrión puede continuar tras un plazo y el inactivo conserva o resuelve su elección.
- **Causa probable:** pendingOf bloquea tryMove, blocked y forceReady sin plazo ni excepción.
- **Recomendación:** Añadir una salida del anfitrión (saltar o expulsar) tras un plazo, reutilizando la resolución por defecto de RDA-COOP-400.
- **Dependencias:** RDA-COOP-400
- **Complejidad y fase:** M · RDA 1.0.03
- **Criterio de aceptación:** Prueba en memoria: el anfitrión avanza con un inactivo conectado y no se pierde ni duplica nada.

### RDA-SAVE-403

**RDA 1.0.04 · `8f2e72d`** Se fusionan las dos copias al entrar y antes de cada envío. Los finales nuevos aportan Ecos, experiencia y estadísticas una sola vez. Un conflicto de versión obliga a releer.

Diagnóstico original

**Jugar en dos dispositivos con la misma cuenta borra logros, maestría, ascensión y estadísticas** · P1 · 🔴 ROTO · Error confirmado · categoría SAVE · sistema: Metaprogresión · fusión con la nube

- **Descripción:** attach() solo une ambos progresos la primera vez. Después gana la marca de tiempo más reciente: si la nube es más nueva sustituye logros, maestría, estadísticas, ascensión y Salón locales; si lo es el local, no lee nada de la nube y la pisa. push() escribe sin comprobar versión e ignora errores. Además boot() puede renovar los contratos del día y marcar como reciente un progreso local antiguo antes de comparar. Dos pestañas se pisan igual (cachés separadas, sin listener storage).
- **Impacto:** Pérdida permanente de progreso, contraria a la regla «Metaprogresión intocable». Los Ecos ganados en paralelo tampoco se suman: queda el mayor.
- **Evidencia:** merge.ts con réplica de attach() y las funciones reales de fusión. Dispositivo A (victoria, maestría 300, ascensión 1) y B (rico): al entrar A con nube más nueva pierde logro, maestría, ascensión y partidas; en el caso inverso la nube pierde el logro de B. No se probó contra Supabase real. El adelanto de la marca en boot() y las dos pestañas son lectura de código.
- **Archivos:** `src/net/account.ts:53`, `src/net/account.ts:31`, `src/ui/screens.ts:59`
- **Pasos:** 1) Entrar con la misma cuenta en A y B. 2) Jugar en A sin conexión. 3) Jugar en B y sincronizar. 4) Abrir A con conexión.
- **Resultado actual:** Se conserva un solo lado, salvo Ecos, Archivo, contratos y cosméticos.
- **Resultado esperado:** La unión de ambos progresos.
- **Causa probable:** Resolución por «último que escribe» en lugar de mergeMeta, que ya existe y conserva todo.
- **Recomendación:** Usar mergeMeta siempre al entrar y antes de subir, y comprobar la versión de la fila al escribir. No exige cambiar tablas para la primera parte.
- **Dependencias:** La escritura condicionada puede requerir autorización sobre Supabase
- **Complejidad y fase:** M · RDA 1.0.04
- **Criterio de aceptación:** Pruebas de fusión en ambos sentidos y con dos pestañas sin pérdida de ningún campo.

### RDA-BUG-201

**Siete runas genéricas no hacen nada en cinco de los ocho héroes** · P1 · 🟢 RESUELTO · Error confirmado · categoría BUG · sistema: Sistema Rúnico 2.0

**RDA 1.0.05 · `4abb59b`** Los golpes propios de Zorro, Acechador, Carcelero, Bárbaro y Arquero pasan por un mecanismo común del motor. Ninguna de las 140 parejas sin efecto queda en `it.fails`. Ruptura deja de ofrecerse donde la habilidad ya aplica Vulnerable.

- **Descripción:** Verdugo, Persecución, Ruptura, Brasa, Contagio y Eco no producen ningún efecto en las habilidades 2.0 de zorro, acechador, carcelero, bárbaro y arquero. Penetración tampoco actúa en zorro, carcelero ni arquero. El juego las ofrece y permite engarzarlas ahí.
- **Impacto:** En esos héroes, el 24-27 % de las runas ofrecidas no funciona en ninguna habilidad del héroe y el 61-66 % de las ofertas de tres contiene al menos una. El jugador pierde recompensas de élite y jefe, además de oro en la tienda.
- **Evidencia:** Ejecución por script (scratchpad/scripts/B/matrix.ts, reb.ts, offers.ts): cada pareja runa-habilidad se lanzó con y sin la runa en tres escenarios (vivo, remate, escudo) y el estado final fue idéntico. 146 rebotes que impactan: 0 diferencias. Ofertas: 14.400 runas generadas por héroe. En esferas, arquitecto y pistolero sí actúan. Verificado de forma independiente por el coordinador (v201.ts): Brasa quema con el Pistolero y no con el Acechador, Varkhan, Carcelero ni Arquero.
- **Archivos:** `src/core/combat/engine.ts:1508`, `src/core/combat/engine.ts:1516`, `src/core/combat/engine.ts:1537`, `src/core/runes2.ts:135`, `src/game/runes2Loot.ts:49`
- **Pasos:** Zorro con r2_verdugo en z2_llama; matar a un enemigo de 5 PV con Llama espiritual.
- **Resultado actual:** No se recupera PA. El resultado es idéntico al de la habilidad sin runa.
- **Resultado esperado:** Recuperar 1 PA, como dice la runa (y lo equivalente en las otras seis).
- **Causa probable:** castInner sale antes de llegar a onRuneHit/afterRuneCast y a los estados de la habilidad para z2_/k2_/r2_, b2* y s2*; el contexto de golpe de z2/k2/r2 tampoco pasa la penetración de armadura.
- **Recomendación:** Aplicar los efectos de runa y los estados en las cinco resoluciones propias. Como alternativa mínima, que la compatibilidad no ofrezca lo que no actúa.
- **Dependencias:** —
- **Complejidad y fase:** M · RDA 1.0.05
- **Criterio de aceptación:** Prueba parametrizada: toda pareja que placeProblem acepta cambia el resultado en al menos un escenario.
- **Nota de RDA 1.0.02:** sigue abierta. `tests/runasHabilidades.test.ts` enumera las 140 parejas de runa y habilidad sin efecto con `it.fails`: la prueba avisará cuando cada una se corrija. Se añade una que no constaba: Ruptura en «Disparo de ruptura», porque el disparo rompe el escudo antes del golpe y la runa ya no encuentra ninguno.

### RDA-BUG-202

**Las mejoras Certero y elementales no hacen nada en cinco héroes** · P1 · 🟢 RESUELTO · Error confirmado · categoría BUG · sistema: Mejoras de hechizo

**RDA 1.0.05 · `4abb59b`** Certero, Ígneo, Gélido, Tóxico y Umbrío actúan en los cinco héroes con el mismo mecanismo. Hay una matriz automática de mejora por habilidad.

- **Descripción:** Ígneo, Gélido, Tóxico y Umbrío no tienen efecto en las habilidades de zorro, acechador, carcelero, bárbaro y arquero. Certero (+15 % de crítico) tampoco, salvo en el acechador.
- **Impacto:** Mejoras nulas entre las que se pueden ofrecer para las habilidades básicas: bárbaro 10 de 13, carcelero 10 de 15, arquero 10 de 15, zorro 5 de 9, acechador 4 de 8. Salen en recompensas y la tienda las cobra.
- **Evidencia:** Ejecución por script (matrix.ts ups, offers.ts): lanzamiento con y sin la mejora en tres escenarios; Certero con 25 semillas. Resultado idéntico.
- **Archivos:** `src/core/upgrades.ts:38`, `src/core/combat/engine.ts:1508`, `src/core/combat/engine.ts:1516`, `src/core/combat/engine.ts:1537`, `src/game/run.ts:727`
- **Pasos:** Bárbaro con la mejora el_fuego en b2_desgarrar; golpear a un enemigo.
- **Resultado actual:** Ni daño de fuego ni Quemadura.
- **Resultado esperado:** Daño de fuego y Quemadura 2 turnos.
- **Causa probable:** La misma salida temprana que RDA-BUG-201: esas resoluciones no leen def.status, def.element ni def.crit.
- **Recomendación:** Resolver junto con RDA-BUG-201; si algún efecto no procede, retirarlo de rewardUpgradeChoices para esa habilidad.
- **Dependencias:** RDA-BUG-201
- **Complejidad y fase:** M · RDA 1.0.05
- **Criterio de aceptación:** Toda mejora ofrecida cambia algo medible.

### RDA-BAL-102

**El afijo Explosivo mata de un golpe a quien remata cuerpo a cuerpo desde la Zona 2** · P1 · 🟢 RESUELTO · Problema de equilibrio · categoría BAL · sistema: Afijos de enemigos

**RDA 1.0.06 · `4881806`** Explosivo tiene un tope de 20 y muestra el daño en la ficha y en el orden de turnos. Una explosión de 2.782 PV deja vivos a los ocho héroes.

- **Descripción:** La explosión hace 8 + 15 % de la vida máxima del enemigo e ignora armadura. La vida de los enemigos crece mucho más que la de los héroes y no hay tope. El texto no da la cifra.
- **Impacto:** Con Varkhan a vida completa y adyacente, morir al rematar: élites Explosivos de Z2 11 de 44, Z3 34 de 60, Z4 52 de 69; normales Explosivos de Z4 53 de 105. Castiga a las clases cuerpo a cuerpo y al grupo reunido.
- **Evidencia:** scripts/A/explo.ts (4000 combates generados por buildFight). Máximo: Centinela del Vacío Explosivo de 2782 PV hace 423 de daño a un héroe de 90 PV.
- **Archivos:** `src/core/combat/engine.ts:111`, `src/core/combat/engine.ts:636`, `src/content/enemies.ts:66`
- **Pasos:** Rematar en contacto a un élite Explosivo de la Zona 3 o 4.
- **Resultado actual:** Muerte instantánea desde vida completa.
- **Resultado esperado:** Daño alto pero acotado, y cifra visible.
- **Causa probable:** Porcentaje sobre una vida máxima ya escalada, sin límite.
- **Recomendación:** Poner un tope a la explosión y mostrar la cifra en el texto.
- **Dependencias:** RDA-BAL-103
- **Complejidad y fase:** S · RDA 1.0.06
- **Criterio de aceptación:** Ningún Explosivo mata desde vida completa a un héroe sin mejoras; el texto indica el daño.

### RDA-BAL-105

**Los dos jefes de la Zona 1 tienen dificultades muy distintas** · P1 · 🟡 PARCIAL · Problema de equilibrio · categoría BAL · sistema: Jefes

**RDA 1.0.06 · `4881806`** La Plañidera conserva sus tres oleadas. Cambian la composición en solitario y el desgaste en grupos pequeños. Los bots discrepan sobre cuál de los dos jefes es más difícil.

- **Descripción:** El Prior llega con 3 o 4 escoltas. La Plañidera exige superar 8 enemigos y después aparece con un élite y dos más.
- **Impacto:** El primer jefe, asignado por azar, decide buena parte de la partida.
- **Evidencia:** Bot voraz: Prior 3 victorias de 6 y Plañidera 0 de 6. Muestra pequeña y bot sin táctica de objetivos. Coordinador, en solitario: bot voraz, Prior 44 de 151 y Plañidera 0 de 82; bot fuerte, Prior 28 de 33 y Plañidera 5 de 17. Las dos partidas naturales en navegador cayeron ante La Plañidera.
- **Archivos:** `src/core/combat/bosskits.ts:141`, `src/core/combat/bosskits.ts:155`
- **Pasos:** Comparar ambos jefes con el mismo grupo.
- **Resultado actual:** Diferencia clara a favor del Prior.
- **Resultado esperado:** Dificultad comparable.
- **Causa probable:** Formato de desgaste con teniente élite en la primera zona.
- **Recomendación:** Confirmar con partidas humanas y ajustar las oleadas.
- **Dependencias:** RDA-BAL-103
- **Complejidad y fase:** S · RDA 1.0.06
- **Criterio de aceptación:** Tasas de victoria comparables en pruebas humanas.

### RDA-BAL-300

**El oro deja de tener valor desde la Zona 2** · P1 · 🟠 PROVISIONAL · Problema de equilibrio · categoría BAL · sistema: Economía

- **Descripción:** Los precios de la tienda casi no suben, pero el oro de cada combate crece con el número de combates ganados en toda la expedición. Desde la segunda zona se puede comprar casi todo y al final sobran miles de monedas sin destino.
- **Impacto:** Comprar deja de ser una decisión: la tienda, los eventos que pagan oro y los costes de 10 a 100 de oro pierden sentido durante más de media expedición.
- **Evidencia:** Script econ.ts, 60 expediciones por política (dato de bot, combates ganados a la fuerza). Oro final por héroe: 5.344 al azar, 3.321 buscando tiendas y comprando todo lo posible, 9.211 buscando élites, 6.134 en grupo de cuatro. Artículos pagables al entrar en tienda al azar: 38 % en Z1, 79 % en Z2, 99 % en Z3 y 100 % en Z4.
- **Archivos:** `src/game/run.ts:1936`, `src/game/run.ts:2212`, `src/game/run.ts:814`
- **Pasos:** Jugar o simular una expedición de cuatro zonas y anotar el oro al entrar en cada tienda.
- **Resultado actual:** Oro por combate: (25 + 8 × combates ganados) × 1,2 y más. Runas a 60-280 en todas las zonas.
- **Resultado esperado:** Que en cada zona haya que elegir qué comprar.
- **Causa probable:** Los ingresos crecen con run.fight, que no se reinicia; los precios de runas y consumibles son fijos.
- **Recomendación:** Ajustar la curva de oro o los precios por zona con partidas reales. Sin añadir sistemas nuevos.
- **Dependencias:** Decisión del director sobre la curva objetivo.
- **Complejidad y fase:** M · RDA 1.0.07
- **Criterio de aceptación:** En partidas reales, el catálogo pagable al entrar en tienda se queda en el margen que fije el director en cada zona y no se acaba con miles de monedas sin usar.

### RDA-BUG-404

**La tienda vende 80 habilidades (12.000 Ecos) que ninguna clase puede usar** · P1 · 🔴 ROTO · Error confirmado · categoría BUG · sistema: Tienda de Ecos · habilidades

- **Descripción:** Las 8 clases jugables están rediseñadas: heroSpec sustituye el kit por sus habilidades fijas y el selector oculta «Cambiar habilidades». La tienda sigue vendiendo las 80 alternativas del catálogo anterior a 150 Ecos cada una.
- **Impacto:** El jugador gasta la moneda permanente en algo sin ningún efecto. Los Ecos ya gastados no vuelven solos.
- **Evidencia:** meta1.ts: 80 de 80 artículos disponibles y fuera del repertorio de su clase, 12.000 Ecos. Zorro con cuatro alternativas compradas empieza con z2_llama, z2_transmutacion y z2_paso.
- **Archivos:** `src/game/shop.ts:85`, `src/ui/screens.ts:124`, `src/ui/screens.ts:558`, `src/game/run.ts:830`
- **Pasos:** 1) Asentamiento > Mercader de ecos > Habilidades. 2) Comprar una. 3) Preparar expedición.
- **Resultado actual:** La compra se cobra y no aparece en ningún sitio.
- **Resultado esperado:** No se venden artículos sin uso.
- **Causa probable:** El catálogo H1–H3 no se retiró al integrar los rediseños de la Fase 4.0.
- **Recomendación:** Ocultar la categoría y devolver lo gastado de forma idempotente, como refundPerks. Requiere decisión del director.
- **Dependencias:** Decisión del director
- **Complejidad y fase:** S · RDA 1.0.08
- **Criterio de aceptación:** Ningún artículo a la venta carece de efecto y las compras previas se devuelven una sola vez.

### RDA-ART-500

**La Zona 3 (Ruinas de Ceniza) no tiene ningún enemigo con arte propio** · P1 · 🟠 PROVISIONAL · Carencia artística · categoría ART · sistema: Arte de enemigos

- **Descripción:** Los 8 comunes, 2 élites y 2 jefes de la zona (sabueso, ceniciento, piromante, salamandra, forjador, tirador, escoria, ascua, verdugo, inquisidor, rey, fundidora) se dibujan con siluetas genéricas de 16 px recoloreadas por código.
- **Impacto:** Una de las cuatro zonas obligatorias, jefes incluidos, rompe la dirección artística frente a escenarios y mapa ya ilustrados.
- **Evidencia:** Script activos.ts: `sheetPreview` no devuelve hoja para ninguno de los 12 ids de `ZONES[2]`. Coincide con docs/MNT_01/08_CATALOGO_ENEMIGOS.md. Visto en navegador: zonas_z1_z3.jpg y zona4_y_final.jpg.
- **Archivos:** `src/render/sprites.ts:70`, `src/render/board.ts:160`, `src/content/zones.ts`
- **Pasos:** Entrar en cualquier combate de la Zona 3 (completa.ts confirma que toda expedición pasa por ella).
- **Resultado actual:** Siluetas de 16 px compartidas entre enemigos distintos.
- **Resultado esperado:** Hoja pixel art propia con reposo, movimiento, ataque, herido y muerte.
- **Causa probable:** Producción artística no iniciada.
- **Recomendación:** Pedir originales al director (12 fichas) e integrarlos con el patrón SHEETS existente; priorizar los 2 jefes y las 2 élites.
- **Dependencias:** Originales y aprobación del director (ART.001)
- **Complejidad y fase:** XL · RDA 1.0.09
- **Criterio de aceptación:** `sheetPreview` devuelve hoja para los 12 ids y el director aprueba la galería.

### RDA-ART-501

**En el Abismo, 8 de 10 enemigos (incluidos los dos jefes finales) son siluetas por código** · P1 · 🟠 PROVISIONAL · Carencia artística · categoría ART · sistema: Arte de enemigos

- **Descripción:** Solo devorador y larva tienen hoja, y ambas son modelos ajenos sin licencia (ver RDA-ART-502). Vacío, ojo, heraldo, guardián, centinela, mímico, devorarunas y eco se dibujan por código; el mímico usa la silueta de perro.
- **Impacto:** El clímax de la expedición, con sus jefes finales, es la parte menos acabada visualmente.
- **Evidencia:** Script activos.ts sobre `ZONES[3]`; `ENEMY_LOOK` (mimico → sprite 'hound'). Visto en navegador: zonas_z1_z3.jpg y zona4_y_final.jpg.
- **Archivos:** `src/render/sprites.ts:116`, `src/render/sprites.ts:123`, `src/render/board.ts:160`
- **Pasos:** Llegar a la Zona 4 (obligatoria en expediciones nuevas).
- **Resultado actual:** Siluetas de 16 px ampliadas.
- **Resultado esperado:** Hoja propia por enemigo.
- **Causa probable:** Producción artística no iniciada.
- **Recomendación:** Diez fichas de original al director (8 ausentes + sustituir 2 ajenas); jefes primero.
- **Dependencias:** Originales del director; RDA-ART-502
- **Complejidad y fase:** XL · RDA 1.0.10
- **Criterio de aceptación:** Los 10 ids tienen hoja propia aprobada.

### RDA-ART-502

**Cinco juegos de sprites de terceros sin licencia confirmada se publican en el juego** · P1 · 🟠 PROVISIONAL · Riesgo técnico · categoría ART · sistema: Arte / legal

- **Descripción:** Arquero (héroe jugable, archer_*), devorador (demon_*), larva (centipede_*), ent (tree_*) y tejedora enemiga (weaver_*) proceden de modelos ajenos sin licencia conocida. Además desentonan: el Arquero del tablero es una figura magenta y turquesa de 64 px que no se parece a su ilustración.
- **Impacto:** Impedimento legal para un lanzamiento 1.0 y ruptura visual en un héroe jugable.
- **Evidencia:** docs/MNT_01/01_RECURSOS_EXTERNOS.md §4 lo declara; las hojas siguen en public/iso/units y se cargan al arrancar. Comparación visual de hojas e ilustraciones.
- **Archivos:** `src/render/board.ts:160`, `docs/MNT_01/01_RECURSOS_EXTERNOS.md:49`
- **Pasos:** Elegir Arquero y entrar en combate; inspeccionar public/iso/units.
- **Resultado actual:** Recursos ajenos publicados.
- **Resultado esperado:** Todo recurso publicado es propio o tiene licencia compatible documentada.
- **Causa probable:** Marcadores de una fase temprana no sustituidos.
- **Recomendación:** Confirmar licencia o sustituir por arte propio; Arquero primero.
- **Dependencias:** Decisión y originales del director
- **Complejidad y fase:** L · RDA 1.0.11
- **Criterio de aceptación:** Ningún recurso publicado sin licencia; registro de procedencia completo.

### RDA-AUD-503

**Procedencia y licencia de las 11 pistas de música y del vídeo de introducción sin documentar** · P1 · ⚪ NO VERIFICADO · Comprobación pendiente · categoría AUD · sistema: Audio / legal

- **Descripción:** Ni los metadatos de los MP3 ni la documentación indican autor, herramienta o licencia. Tampoco para el vídeo de introducción.
- **Impacto:** Sin aclararlo no puede publicarse una 1.0 con garantías.
- **Evidencia:** ffprobe: solo la etiqueta del codificador. Búsqueda de licencia, autor y origen en docs/ y FASE_*.md sin resultados sobre música.
- **Archivos:** `src/audio/sfx.ts:84`, `public/music`
- **Pasos:** Revisar metadatos y documentación.
- **Resultado actual:** Origen desconocido en el repositorio.
- **Resultado esperado:** Registro de origen y licencia por pista.
- **Causa probable:** No se registró al incorporarlas.
- **Recomendación:** El director aporta el origen; se anota en un registro y, si procede, en créditos.
- **Dependencias:** Información del director
- **Complejidad y fase:** XS · RDA 1.0.15
- **Criterio de aceptación:** Tabla de procedencia completa para 11 pistas y vídeo.

### RDA-AUD-509

**Todos los efectos de sonido son tonos sintetizados provisionales** · P1 · 🟠 PROVISIONAL · Carencia artística · categoría AUD · sistema: Audio

- **Descripción:** El combate y la interfaz usan osciladores sin una sola muestra. Casi todos los hechizos comparten el mismo tono al lanzarse; solo el Tambor del Pistolero y las mutaciones del Bárbaro se distinguen.
- **Impacto:** El combate carece de peso e identidad sonora y no alcanza el nivel del resto de la presentación.
- **Evidencia:** Lectura completa de sfx.ts y recuento de tipos de evento. No se ha escuchado.
- **Archivos:** `src/audio/sfx.ts:18`, `src/audio/sfx.ts:41`
- **Pasos:** Lanzar hechizos de clases distintas con sonido.
- **Resultado actual:** Un tono común.
- **Resultado esperado:** Muestras por familia de acción.
- **Causa probable:** Implementación inicial nunca sustituida.
- **Recomendación:** Completar la capa ya empezada en feature/audio-demo-01 con el inventario prioritario aprobado; no hacen falta sonidos únicos por hechizo.
- **Dependencias:** Selección y aprobación del director; licencias
- **Complejidad y fase:** L · RDA 1.0.15
- **Criterio de aceptación:** Las familias del inventario prioritario suenan con muestras licenciadas y aprobadas.

### RDA-COOP-613

**El cooperativo no se ha probado con dispositivos ni redes reales** · P1 · ⚪ NO VERIFICADO · Comprobación pendiente · categoría COOP · sistema: Cooperativo

- **Descripción:** Se ha probado en memoria y entre 2 y 4 pestañas del mismo navegador. Nunca con dos equipos, dos redes ni Supabase Realtime.
- **Impacto:** El cooperativo es uno de los pilares de la 1.0 y su comportamiento en condiciones reales es desconocido.
- **Evidencia:** Pestañas: 15 comparaciones de estado, todas iguales (coop.cjs).
- **Archivos:** `src/net/transport.ts`, `src/game/session.ts`
- **Pasos:** Sesión de 2, 3 y 4 personas desde redes distintas.
- **Resultado actual:** Sin datos.
- **Resultado esperado:** Expedición completa sin desincronización.
- **Causa probable:** Límite del entorno; no se podía usar la base real.
- **Recomendación:** Sesión dirigida con guion tras corregir RDA-COOP-400 y 401.
- **Dependencias:** RDA-COOP-400, RDA-COOP-401
- **Complejidad y fase:** M · RDA 1.0.18
- **Criterio de aceptación:** Tres sesiones reales (2, 3 y 4 jugadores) de al menos dos zonas con una desconexión provocada en cada una.

### RDA-SAVE-416

**La carga no resiste guardados incompletos y una partida nueva pisa la anterior sin avisar** · P2 · 🟢 RESUELTO · Error confirmado · categoría SAVE · sistema: Guardado · robustez

- **Descripción:** loadable lanza excepción si faltan heroes, map o trail, o routes y equip de un héroe. rda_host se interpreta sin captura en el menú. «Jugar» reemplaza la única copia sin confirmación.
- **Impacto:** Caso raro, pero puede dejar la pantalla en «Conectando» o impedir el menú.
- **Evidencia:** save1.ts: excepciones reproducidas quitando cada campo. rda_host y el reemplazo son lectura de código. Confirmado en navegador (pisa.cjs): empezar otra partida con una guardada la sustituye sin ningún aviso.
- **Archivos:** `src/game/run.ts:1854`, `src/ui/app.ts:120`, `src/ui/app.ts:454`, `src/ui/screens.ts:369`, `src/ui/screens.ts:404`
- **Pasos:** Editar rda_snap quitando heroes y pulsar Continuar.
- **Resultado actual:** Excepción.
- **Resultado esperado:** Rechazo limpio con mensaje.
- **Causa probable:** Validación parcial.
- **Recomendación:** Validar la forma mínima dentro de una captura y confirmar el reemplazo.
- **Dependencias:** Ninguna
- **Complejidad y fase:** S · RDA 1.0.02
- **Criterio de aceptación:** Todos los casos incompletos devuelven false sin excepción.
- **Resolución (RDA 1.0.02, antes 🟡 PARCIAL):** Validación completa de la copia sin excepciones, explicación cuando no se puede abrir y aviso antes de sustituir. La copia anterior sigue guardada hasta que la nueva expedición existe.
- **Evidencia del cierre:** `tests/rda102Guardados.test.ts` y navegador a 1280×720 y 1920×1080 (`capturas/modal_*.jpg`).

### RDA-TEC-213

**Las pruebas de runas genéricas usan hechizos retirados** · P2 · 🟢 RESUELTO · Riesgo técnico · categoría TEC · sistema: Pruebas

- **Descripción:** Los casos de Verdugo, Eco y del engarce sin límite se ejecutan sobre «flecha» y «tiro_rasante» (kit 1.0). Ninguna prueba comprueba que una runa genérica actúe en una habilidad 2.0.
- **Impacto:** La suite pasa mientras siete runas no funcionan en cinco héroes.
- **Evidencia:** Lectura de tests/runas2.test.ts y tests/runas2SinLimite.test.ts.
- **Archivos:** `tests/runas2.test.ts:171`, `tests/runas2SinLimite.test.ts:102`
- **Pasos:** —
- **Resultado actual:** Cobertura solo del kit 1.0.
- **Resultado esperado:** Cobertura de las 72 habilidades vigentes.
- **Causa probable:** Las pruebas no se migraron.
- **Recomendación:** Una prueba parametrizada runa × habilidad.
- **Dependencias:** RDA-BUG-201
- **Complejidad y fase:** S · RDA 1.0.02
- **Criterio de aceptación:** La prueba falla hoy y pasa tras corregir RDA-BUG-201.
- **Resolución (RDA 1.0.02, antes 🟡 PARCIAL):** Matriz de cada runa genérica sobre las habilidades vigentes de los ocho héroes. Las parejas sin efecto quedan escritas como defecto abierto con `it.fails`.
- **Evidencia del cierre:** `tests/runasHabilidades.test.ts`: 262 pruebas.

### RDA-COOP-408

**RDA 1.0.03 · `fb26dff`** Continuar usa el ID de expedición y el héroe original. Verificado en perfiles separados.

Diagnóstico original

**El invitado que recarga no puede volver con «Continuar»** · P2 · 🟡 PARCIAL · Error confirmado · categoría COOP · sistema: Cooperativo · reincorporación

- **Descripción:** El guardado del invitado está en afterChange, que en un cliente no se ejecuta: el estado le llega por «sync». Nunca se escribe su rda_snap.
- **Impacto:** Debe recordar y teclear el código. Si no vuelve antes de que el anfitrión cierre la pantalla final, tampoco cobra sus Ecos (lectura de código).
- **Evidencia:** coop3.ts: 78 escrituras de rda_snap del anfitrión y 0 del invitado. Si entra de nuevo con el mismo id y código, recupera su héroe y el estado. La reconexión entre pestañas del mismo navegador sí funciona, pero no sirve como prueba: comparten almacenamiento y usan la copia del anfitrión.
- **Archivos:** `src/game/session.ts:517`, `src/ui/screens.ts:366`, `src/ui/app.ts:448`
- **Pasos:** 1) Unirse a una sala y jugar. 2) Recargar.
- **Resultado actual:** El menú no ofrece volver.
- **Resultado esperado:** «Continuar» lleva a la sala.
- **Causa probable:** Rama inalcanzable para clientes.
- **Recomendación:** Guardar código y rol del invitado al recibir el estado.
- **Dependencias:** Ninguna
- **Complejidad y fase:** S · RDA 1.0.03
- **Criterio de aceptación:** Tras recargar, el invitado vuelve a su héroe con un clic.

### RDA-COOP-409

**RDA 1.0.03 · `fb26dff`** Cerrado para el alcance aprobado de 1.0. Pausa explícita y recuperación por el anfitrión original. Relevo posterior a 1.0.

Diagnóstico original

**Sin relevo cuando el anfitrión desaparece** · P2 · ⚫ AUSENTE · Problema de diseño · categoría COOP · sistema: Cooperativo · anfitrión

- **Descripción:** Si el anfitrión se va, la partida queda en pausa hasta que vuelva desde el mismo navegador. Nadie más puede continuarla.
- **Impacto:** El grupo pierde la expedición si el anfitrión no regresa.
- **Evidencia:** coop3.ts: anfitrión ausente 20 s, los clientes lo detectan y no pueden actuar; al volver y reanudar, se sincronizan correctamente.
- **Archivos:** `src/game/session.ts:248`, `src/ui/combatHud8.ts:87`
- **Pasos:** 1) Partida de 3. 2) El anfitrión cierra el navegador.
- **Resultado actual:** Aviso «Anfitrión desconectado: partida en pausa».
- **Resultado esperado:** Límite explicado al crear la sala, o relevo.
- **Causa probable:** Arquitectura con anfitrión único.
- **Recomendación:** Para 1.0: avisar del límite con claridad. El relevo automático puede ser posterior.
- **Dependencias:** Decisión del director
- **Complejidad y fase:** L · RDA 1.0.03
- **Criterio de aceptación:** El director decide y el texto de la sala lo explica.

### RDA-SAVE-413

**RDA 1.0.03 · `fb26dff`** Parcial. Hay cierre serializado y cobro único. Sigue abierta la entrega posterior a un ausente si se sustituye el único final accesible por código.

Diagnóstico original

**Una partida en línea terminada sigue ofreciendo «Continuar» y puede volver a cobrarse** · P2 · 🟡 PARCIAL · Riesgo técnico · categoría SAVE · sistema: Guardado en la nube · final

- **Descripción:** Al terminar no se borra rda_host ni se actualiza la copia de la nube, que conserva el último combate. Al repetirlo con distinto daño, la clave de cobro cambia.
- **Impacto:** Botón engañoso y posible recompensa repetida.
- **Evidencia:** fin.ts: tras ganar, la copia capturada sigue en «combat» y es reanudable. merge.ts: dos finales de la misma partida con distinto daño cobran 219 Ecos cada uno; uno idéntico no se repite. No se probó el recorrido completo con la nube real.
- **Archivos:** `src/game/session.ts:516`, `src/ui/screens.ts:366`, `src/game/meta.ts:376`
- **Pasos:** 1) Ganar como anfitrión en línea. 2) Volver al inicio. 3) Continuar.
- **Resultado actual:** Se ofrece reanudar.
- **Resultado esperado:** La partida cerrada no se reanuda ni se cobra otra vez.
- **Causa probable:** persistCloud excluye los estados finales y la clave de cobro depende del daño.
- **Recomendación:** Borrar rda_host al terminar, guardar el estado final y usar un identificador estable de expedición como clave.
- **Dependencias:** Ninguna
- **Complejidad y fase:** S · RDA 1.0.03
- **Criterio de aceptación:** Una expedición se cobra una sola vez aunque se repita su final.

### RDA-SAVE-411

**RDA 1.0.04 · `8f2e72d`** El navegador reserva la copia de cada cuenta y separa sus partidas. El invitado puede aportar progreso al entrar. Una pestaña con otra identidad no puede sustituir la cuenta activa.

Diagnóstico original

**Entrar con otra cuenta en el mismo navegador hereda el progreso de la anterior** · P2 · 🔴 ROTO · Error confirmado · categoría SAVE · sistema: Cuenta · cierre de sesión

- **Descripción:** Cerrar sesión no separa el progreso local; la cuenta siguiente lo fusiona como si fuera progreso de invitado.
- **Impacto:** En un equipo compartido se regalan Ecos, logros y maestría, y se mezclan datos entre personas de forma permanente.
- **Evidencia:** merge.ts: cuenta nueva con 10 Ecos pasa a 300 Ecos, logro, maestría y ascensión de la anterior.
- **Archivos:** `src/net/account.ts:53`, `src/net/account.ts:94`
- **Pasos:** 1) Jugar con la cuenta A. 2) Cerrar sesión. 3) Entrar con B.
- **Resultado actual:** B hereda A.
- **Resultado esperado:** Solo se fusiona progreso de invitado.
- **Causa probable:** attach no distingue acct nulo de acct de otra cuenta.
- **Recomendación:** Fusionar solo si acct es nulo; si pertenece a otra cuenta, cargar la nube y conservar aparte el local.
- **Dependencias:** Ninguna
- **Complejidad y fase:** S · RDA 1.0.04
- **Criterio de aceptación:** B conserva su progreso y A no pierde el suyo.

### RDA-SAVE-412

**RDA 1.0.04 · `8f2e72d`** Los fallos de cuota, red y guardado de sala se muestran en pantalla. El texto ilegible se respalda antes de escribir. Si no cabe la copia, se conserva el original.

Diagnóstico original

**Los fallos de guardado son silenciosos y un progreso corrupto se reemplaza sin copia** · P2 · 🟡 PARCIAL · Error confirmado · categoría SAVE · sistema: Guardado · errores

- **Descripción:** Cuota llena, error de red o RPC con resultado false no avisan. Si rda_meta no se puede leer, se crea un progreso vacío que se escribe encima en el siguiente guardado.
- **Impacto:** El jugador cree que se guarda y descubre la pérdida al volver.
- **Evidencia:** save1.ts: con setItem fallando no hay excepción ni aviso. El resto es lectura de código.
- **Archivos:** `src/game/meta.ts:150`, `src/game/snapshot.ts:32`, `src/game/session.ts:553`, `src/net/account.ts:31`, `supabase/migrations/0001_runs_save_load.sql:14`
- **Pasos:** 1) Llenar localStorage. 2) Jugar. 3) Recargar.
- **Resultado actual:** Ningún aviso.
- **Resultado esperado:** Aviso visible y copia del progreso ilegible.
- **Causa probable:** Capturas vacías y resultados ignorados.
- **Recomendación:** Aviso único y discreto; guardar el texto ilegible en una clave de respaldo antes de empezar de cero.
- **Dependencias:** Ninguna
- **Complejidad y fase:** M · RDA 1.0.04
- **Criterio de aceptación:** Cada fallo simulado produce un aviso y no destruye los datos originales.
- **Nota de RDA 1.0.02:** los fallos al guardar la **expedición** ya se avisan. Siguen pendientes los de la metaprogresión.

### RDA-BAL-205

**Sacrificio duplica el daño por sí sola y, con Eficiente, lo multiplica por 3,4-3,6** · P2 · 🟢 RESUELTO · Problema de equilibrio · categoría BAL · sistema: Equilibrio de runas

**RDA 1.0.05 · `4abb59b`** El primer uso de cada turno cuesta 1 PA menos (nunca menos de 1) y 4 de vida. Los siguientes no cambian. El daño sostenido no pasa de 1,5 veces en ningún héroe, tampoco con Eficiente.

- **Descripción:** El coste baja a un mínimo de 1 PA sin tope por turno. En habilidades de 2 PA pasa de 3 a 6 lanzamientos (×2,0); en las de 3 PA, con Eficiente y Potenciado, de 2 a 6 (×3,4-3,6).
- **Impacto:** Una sola runa rara pesa más que todas las demás juntas: apilar todas las compatibles menos Sacrificio da ×1,0-1,5 en daño directo sobre un objetivo. Se convierte en elección obligatoria.
- **Evidencia:** Ejecución por script (abl.ts): un turno de 6 PA contra un objetivo con 2 de armadura. s2_corte 52→174, z2_fuego 28→102, r2_parabolica 44→150.
- **Archivos:** `src/core/runes2.ts:135`, `src/core/upgrades.ts:34`, `src/core/combat/engine.ts:1289`
- **Pasos:** Zorro: r2_sacrificio más efi y pot en z2_fuego; gastar 6 PA.
- **Resultado actual:** 6 lanzamientos por turno.
- **Resultado esperado:** Contrapartida apreciable o un tope por turno.
- **Causa probable:** Descuento plano acumulable sobre un recurso de solo 6 PA.
- **Recomendación:** Mantener el engarce sin límite. Ajustar solo Sacrificio: coste de vida real, mínimo 2 PA o una vez por turno.
- **Dependencias:** RDA-BUG-203
- **Complejidad y fase:** S · RDA 1.0.05
- **Criterio de aceptación:** Ninguna runa aislada supera ×1,5 de daño sostenido.

### RDA-BAL-206

**Evoluciones, runas y un hechizo que no sirven en solitario** · P2 · 🟢 RESUELTO · Problema de diseño · categoría BAL · sistema: Evoluciones

**RDA 1.0.05 · `4abb59b`** En solitario, el propio héroe recibe el efecto de Fortaleza viviente, Segunda vida, Guardián de las puertas, Protectora, Procesión espectral y Pacto del guardián. En grupo no cambia nada.

- **Descripción:** En solitario no actúan Fortaleza viviente (excluye al propio Arquitecto), Pacto de segunda vida ni Guardián de las puertas, y la habilidad Pacto del guardián no se puede lanzar. Tampoco actúan las runas Protectora y Procesión espectral. Segunda vida exige además haber aprendido Pacto.
- **Impacto:** Hay dos evoluciones por expedición y tres por clase: el Carcelero en solitario acaba con al menos una inútil. Nada lo advierte.
- **Evidencia:** Ejecución por script (evo2.ts): con a2_viviente, el Arquitecto queda en 4 de escudo (el de su pasiva) y el aliado recibe 4. Lectura del código para las del Carcelero; con aliado, las tres funcionan.
- **Archivos:** `src/core/combat/circuits.ts:585`, `src/core/combat/prison.ts:62`, `src/core/combat/prison.ts:216`, `src/core/combat/prison.ts:232`, `src/game/run.ts:690`
- **Pasos:** Arquitecto en solitario con a2_viviente; empezar el turno sobre su red.
- **Resultado actual:** Sin escudo adicional.
- **Resultado esperado:** Efecto útil en solitario, o que no se ofrezca.
- **Causa probable:** offerEvolution y makeOffer2 no miran el número de héroes.
- **Recomendación:** Incluir al propio héroe como receptor cuando juega solo, o filtrar la oferta.
- **Dependencias:** —
- **Complejidad y fase:** S · RDA 1.0.05
- **Criterio de aceptación:** En solitario, toda evolución ofrecida tiene efecto.

### RDA-BUG-203

**La runa Sacrificio es gratis en cinco héroes** · P2 · 🟢 RESUELTO · Error confirmado · categoría BUG · sistema: Sistema Rúnico 2.0

**RDA 1.0.05 · `4abb59b`** La vida se cobra al pagar los PA, en los ocho héroes. Si no puede pagarse, no hay descuento.

- **Descripción:** Sacrificio rebaja 1 PA «a cambio de 4 de vida», pero los 4 PV no se cobran en zorro, acechador, carcelero, bárbaro y arquero.
- **Impacto:** La runa más fuerte del juego (RDA-BAL-205) pierde su contrapartida en cinco clases y crea una asimetría no buscada.
- **Evidencia:** Ejecución por script (abl.ts, alc.ts): 6 lanzamientos por turno con 0 PV perdidos en esas clases y 24 PV perdidos en esferas, arquitecto y pistolero.
- **Archivos:** `src/core/runes2.ts:135`, `src/core/combat/engine.ts:1508`, `src/core/combat/engine.ts:1516`, `src/core/combat/engine.ts:1537`
- **Pasos:** Zorro con r2_sacrificio en z2_llama; lanzar.
- **Resultado actual:** Cuesta 1 PA y la vida no cambia.
- **Resultado esperado:** Cuesta 1 PA y 4 PV.
- **Causa probable:** selfDmg se aplica después de la salida temprana de castInner.
- **Recomendación:** Cobrar el coste de vida antes de derivar a la resolución de clase.
- **Dependencias:** RDA-BUG-201
- **Complejidad y fase:** S · RDA 1.0.05
- **Criterio de aceptación:** Los ocho héroes pierden 4 PV por lanzamiento.

### RDA-BUG-301

**El modificador «Sin descanso» no cambia nada y paga Ecos** · P2 · 🟢 RESUELTO · Error confirmado · categoría BUG · sistema: Mapa y modificadores

**RDA 1.0.05 · `4abb59b`** Cada zona exige un combate más por ruta a cambio de una sala desconocida. Las expediciones ya empezadas conservan el mapa de la zona en curso.

- **Descripción:** El texto promete que las hogueras se convierten en combates, pero el mapa es el mismo con y sin el modificador. Solo cambia una sala desconocida de cada veinte.
- **Impacto:** Da más Ecos permanentes sin dificultad añadida.
- **Evidencia:** Script misc.ts: 200 de 200 mapas de la Zona 1 idénticos con y sin el modificador. Script maps.ts: mismos totales por tipo en 5.000 mapas de cada zona.
- **Archivos:** `src/content/modes.ts:41`, `src/game/expeditionMap.ts:102`, `src/game/run.ts:1516`
- **Pasos:** Generar la misma semilla con mods [] y [sin_descanso] y comparar el mapa.
- **Resultado actual:** Mapa idéntico y bonificación de Ecos.
- **Resultado esperado:** Menos descansos, como dice el texto, o ninguna bonificación.
- **Causa probable:** El descanso opcional solo se añade a filas con una sola sala, y esas filas ya no se generan.
- **Recomendación:** Darle un efecto real en el mapa actual o retirarlo de la lista.
- **Dependencias:** Decisión del director: arreglar o retirar.
- **Complejidad y fase:** S · RDA 1.0.05
- **Criterio de aceptación:** Con la misma semilla, el modificador cambia las salas o ya no se ofrece ni paga.

### RDA-BUG-302

**«Reforjar la runa» no hace nada** · P2 · 🟢 RESUELTO · Error confirmado · categoría BUG · sistema: Eventos de las zonas 2 a 4

**RDA 1.0.05 · `4abb59b`** Reforjar cambia siempre la primera runa engarzada por otra que encaja y no es de menor rareza. Sin runas, Reforjar y Fundir aparecen bloqueadas con su motivo.

- **Descripción:** La opción del evento La Forja de Runas Rotas busca runas del sistema antiguo. Las expediciones nuevas guardan las runas en otro sitio, así que nunca encuentra ninguna.
- **Impacto:** El jugador gasta el evento a cambio de nada.
- **Evidencia:** Script events.ts: sin efecto en todos los estados de Z2, Z3 y Z4. Script misc.ts: transformRune devuelve null con una runa engarzada.
- **Archivos:** `src/content/commonEvents.ts:101`, `src/game/run.ts:578`
- **Pasos:** Entrar en c_forja_runas con runas engarzadas y votar «Reforjar la runa».
- **Resultado actual:** Ninguna runa cambia.
- **Resultado esperado:** Una runa se transforma o la opción no aparece.
- **Causa probable:** transformRune lee h.runes (sistema 1); el sistema 2 usa h.skillRunes.
- **Recomendación:** Adaptarla a las runas por habilidad o quitar la opción.
- **Dependencias:** RDA-CONT-303
- **Complejidad y fase:** S · RDA 1.0.05
- **Criterio de aceptación:** Con una runa engarzada, la opción la cambia siempre; sin runas, aparece bloqueada con su motivo.

### RDA-BUG-305

**Siete reliquias no cuentan los combates lanzados por eventos** · P2 · 🟢 RESUELTO · Error confirmado · categoría BUG · sistema: Reliquias y eventos

**RDA 1.0.05 · `4abb59b`** El combate normal y el de acontecimiento usan el mismo cierre de reliquias (L02, C11, C22, C43, R23, R37 y L21).

- **Descripción:** Al ganar un combate que empieza dentro de un evento no actúan C11, C22, R23, C43, R37 ni L21, y L02 pierde las bajas de ese combate aunque diga «Toda la expedición».
- **Impacto:** El efecto escrito en la carta no se cumple y el jugador no recibe explicación.
- **Evidencia:** Script misc.ts con EVC.008 «descender»: mismo oro y vida con y sin cada reliquia, y L02 pasa de 0 a 0 bajas tras cuatro eliminaciones. En un combate normal L02 guarda las cuatro.
- **Archivos:** `src/game/run.ts:1791`, `src/game/run.ts:1933`
- **Pasos:** Llevar C22 con poca vida, entrar en EVC.008, elegir «descender» y ganar.
- **Resultado actual:** No recupera vida ni oro.
- **Resultado esperado:** El mismo efecto que en cualquier combate, o un texto que lo excluya.
- **Causa probable:** finishEventFight es un cierre aparte y no llama a las reliquias de fin de combate.
- **Recomendación:** Compartir el cierre de reliquias entre los dos finales de combate.
- **Dependencias:** Ninguna
- **Complejidad y fase:** S · RDA 1.0.05
- **Criterio de aceptación:** Las siete reliquias dan el mismo resultado en un combate normal y en uno de evento.

### RDA-CONT-204

**Seis runas del catálogo no se pueden conseguir con ningún héroe** · P2 · 🟢 RESUELTO · Error confirmado · categoría CONT · sistema: Sistema Rúnico 2.0

**RDA 1.0.05 · `4abb59b`** Cinco de las seis runas ya encajan en alguna habilidad. Repulsión se retira de las ofertas porque ninguna habilidad vigente empuja. Su id se conserva.

- **Descripción:** Fragmentación, Perforación, Metralla, Supernova, Bálsamo y Repulsión no son compatibles con ninguna de las 72 habilidades vigentes. Persistencia solo encaja después de Brasa; Expansión solo en Catástrofe corporal y Reflejo solo en Bastión rúnico.
- **Impacto:** El catálogo real es de 84 runas, no de 90. Dos de las cuatro legendarias genéricas no existen en la práctica.
- **Evidencia:** Ejecución por script: placeProblem sobre 90 runas × 72 habilidades (matrix.ts).
- **Archivos:** `src/core/runes2.ts:135`
- **Pasos:** Recorrer RUNE2_LIST con placeProblem para las 72 habilidades.
- **Resultado actual:** 0 habilidades compatibles.
- **Resultado esperado:** Al menos una habilidad compatible, o la runa retirada del catálogo.
- **Causa probable:** spellTags excluye de projectile y singleTarget toda habilidad con special, y todas las 2.0 lo tienen; ninguna declara heal ni push.
- **Recomendación:** Decidir: ampliar las etiquetas de las habilidades existentes o marcar esas runas como hidden.
- **Dependencias:** RDA-BUG-201
- **Complejidad y fase:** S · RDA 1.0.05
- **Criterio de aceptación:** Toda runa no oculta tiene al menos una habilidad compatible y efectiva.
- **Nota de RDA 1.0.02:** son siete, no seis. Persistencia tampoco encaja después de Brasa: `placeProblem` la rechaza en las 72 habilidades, con o sin Brasa.

### RDA-CONT-304

**Cuatro reliquias no sirven en una expedición nueva** · P2 · 🟢 RESUELTO · Error confirmado · categoría CONT · sistema: Reliquias

**RDA 1.0.05 · `4abb59b`** Corrección posterior a `2c13348` aprobada por el director. C38, R33, C41 y C45 se retiran de todas las ofertas nuevas. Se conservan las reliquias ya adquiridas y las ofertas guardadas.

- **Descripción:** Llave oxidada (C45) paga al abrir cofres y ya no hay cofres. Glándula de víbora (C38), Colmillo de la peste (R33) y Aguja contaminada (C41) necesitan veneno, y ninguna clase ni runa vigente lo aplica. Solo R11 permite usar C41, y nada activa C38 ni R33.
- **Impacto:** Se ofrecen igual que las demás: elegirlas es perder una recompensa.
- **Evidencia:** Scripts statusources.ts y maps.ts: ningún hechizo moderno envenena; ningún tesoro en 20.000 mapas. Script dead.ts: el 13 % de 5.000 ofertas iniciales incluía al menos una de las cuatro.
- **Archivos:** `src/core/relicCatalog.ts:53`, `src/core/relicCatalog.ts:56`, `src/core/relicCatalog.ts:60`, `src/core/relicCatalog.ts:98`, `src/game/relicLoot.ts:19`
- **Pasos:** Llevar C38 o R33 con cualquiera de las ocho clases, o C45 en una expedición nueva.
- **Resultado actual:** La reliquia nunca se activa.
- **Resultado esperado:** Toda reliquia ofrecida puede activarse.
- **Causa probable:** Se retiraron los cofres y los hechizos de veneno sin revisar el catálogo de reliquias.
- **Recomendación:** Sacarlas de las ofertas o darles una condición que exista. La transmutación de veneno del Zorro tiene el mismo problema.
- **Dependencias:** Decisión del director. No borrar los IDs: hay partidas guardadas.
- **Complejidad y fase:** S · RDA 1.0.05
- **Criterio de aceptación:** Ninguna oferta de una expedición nueva incluye una reliquia imposible de activar por esa clase.

### RDA-BAL-106

**Piromante, Tirador y Forjador hacen poco daño para su zona** · P2 · 🟢 RESUELTO · Problema de equilibrio · categoría BAL · sistema: IA de enemigos

**RDA 1.0.06 · `4881806`** En un ensayo con 600 turnos por enemigo, Piromante, Tirador y Forjador infligen 8,10, 7,20 y 9,60 por turno frente a 6,30 del Arquero óseo.

- **Descripción:** Alternan un turno de anuncio y otro de resolución, sin ataque alternativo, y el anuncio se esquiva saliendo de la casilla.
- **Impacto:** La Zona 3 depende de la vida de sus enemigos más que de su amenaza: combates largos con poco peligro.
- **Evidencia:** scripts/A/ia.ts, fuera de jefes: Piromante 2,3 de daño por turno y 85 % de turnos sin daño; Forjador 4,5 y 72 %; Tirador 6,5 y 58 %. El Arquero óseo de la Zona 1 hace 4,0.
- **Archivos:** `src/core/combat/ash.ts:252`, `src/core/combat/ash.ts:265`
- **Pasos:** Combates de Zona 3 moviéndose tras cada anuncio.
- **Resultado actual:** Muchos turnos sin efecto sobre los héroes.
- **Resultado esperado:** Presión acorde con la zona.
- **Causa probable:** Sin acción alternativa cuando el anuncio falla.
- **Recomendación:** Ajustar cifras o dar un ataque básico cuando no haya objetivo en la zona anunciada.
- **Dependencias:** RDA-BAL-103
- **Complejidad y fase:** S · RDA 1.0.06
- **Criterio de aceptación:** Daño por turno superior al de los tiradores de la Zona 1.

### RDA-BAL-207

**Varkhan rinde muy por encima de los demás héroes en solitario** · P2 · 🟡 PARCIAL · Problema de equilibrio · categoría BAL · sistema: Equilibrio de héroes

**RDA 1.0.06 · `4881806`** La diferencia depende de la política de juego. Se mantiene la curación de Varkhan hasta medir los ocho héroes con personas y acordar una banda.

- **Descripción:** En la simulación en solitario, el bárbaro supera al jefe de la Zona 1 en 17 de 30 expediciones; el Arquero, en 11, y los otros seis, entre 0 y 6. Con el kit básico hace 190 de daño por turno a tres objetivos; el resto, entre 43 y 90. A un solo objetivo no destaca (52).
- **Impacto:** La dificultad depende más del héroe elegido que del juego. Carcelero (1 de 30) y Pistolero (0 de 30) quedan en el extremo contrario.
- **Evidencia:** Simulador del coordinador (scratchpad/sim, política greedy) y banco propio (bench2.ts, cota inferior). El bot no explota igual a cada clase: con Pistolero, Carcelero o Tejedora la cifra puede reflejar al bot.
- **Archivos:** `src/core/classes/redesign.ts:66`, `src/core/combat/metamorphosis.ts:322`
- **Pasos:** Ejecutar sim.ts en modo greedy con 30 semillas por héroe.
- **Resultado actual:** 17/30 frente a 0-11/30.
- **Resultado esperado:** Diferencias entre héroes acotadas.
- **Causa probable:** Hipótesis: cura 4 PV por cada enemigo golpeado desde el inicio, más golpe en área y +4 de daño con Brazos.
- **Recomendación:** Validar con partidas humanas antes de tocar nada; después, ajustar la curación por golpe.
- **Dependencias:** RDA-BUG-201, RDA-BUG-202
- **Complejidad y fase:** M · RDA 1.0.06
- **Criterio de aceptación:** Todos los héroes dentro de una banda acordada con el mismo bot y las mismas semillas.

### RDA-BAL-308

**La Forja casi nunca se puede usar** · P2 · 🟠 PROVISIONAL · Problema de diseño · categoría BAL · sistema: Salas

- **Descripción:** Sin equipamiento, la Forja solo sirve para gastar tres Escofinas de Eco en una mejora. Las escofinas salen de Meditar, que da dos y obliga a renunciar a una mejora gratis en la misma hoguera, y de unos pocos eventos.
- **Impacto:** En cada zona, entre el 24 % y el 46 % de las rutas al azar pasan por una sala que no aporta nada. Meditar es siempre peor que mejorar.
- **Evidencia:** Script econ.ts, 60 expediciones al azar en solitario: 124 de 126 visitas a la Forja sin las tres escofinas. El bot nunca medita; meditando una vez tampoco se llega a tres.
- **Archivos:** `src/game/rooms.ts:62`, `src/game/rooms.ts:95`, `src/game/rooms.ts:137`, `src/content/pacts.ts:79`, `src/ui/screens.ts:898`
- **Pasos:** Entrar en la Forja de la Zona 1 en una expedición nueva.
- **Resultado actual:** La única herramienta aparece desactivada.
- **Resultado esperado:** Una sala útil al visitarla.
- **Causa probable:** Se retiró el equipo, que daba uso y escofinas, y se añadió la mejora directa al descanso.
- **Recomendación:** Ajustar el coste o lo que da Meditar, o retirar la Forja del mapa.
- **Dependencias:** Decisión del director.
- **Complejidad y fase:** S · RDA 1.0.07
- **Criterio de aceptación:** En rutas normales, la mayoría de las visitas permite al menos una acción útil.

### RDA-BAL-310

**El mapa da pocas decisiones y puede no pasar por servicios** · P2 · 🟡 PARCIAL · Problema de diseño · categoría BAL · sistema: Mapa

- **Descripción:** En unos siete de cada diez pasos solo hay una sala posible. Cada mapa contiene tienda, forja y santuario, pero la mayoría de las rutas no pasa por ellos.
- **Impacto:** Elegir camino pesa poco en un juego cuya expedición se basa en la ruta.
- **Evidencia:** Script maps.ts, 5.000 mapas por zona: pasos sin elección 70, 66, 67 y 72 %. Rutas al azar con tienda: 31, 31, 46 y 25 %. Ninguna elección ofrece solo salas del mismo tipo.
- **Archivos:** `src/game/expeditionMap.ts`
- **Pasos:** Recorrer un mapa y contar los pasos con más de una sala disponible.
- **Resultado actual:** Alrededor del 30 % de los pasos permite elegir.
- **Resultado esperado:** La proporción que el director considere suficiente.
- **Causa probable:** Las filas se conectan sobre todo con un único enlace.
- **Recomendación:** Valorar más enlaces. Los mapas son válidos: no es un error.
- **Dependencias:** Decisión del director.
- **Complejidad y fase:** M · RDA 1.0.07
- **Criterio de aceptación:** Medición repetida dentro del objetivo acordado.

### RDA-CONT-309

**El Mercader Errante no aparece en expediciones nuevas** · P2 · ⚫ AUSENTE · Error confirmado · categoría CONT · sistema: Tienda

- **Descripción:** La documentación dice que el Mercader Errante abre en las Catacumbas. Las expediciones nuevas no activan la versión de eventos que lo exige y muestran siempre la tienda genérica.
- **Impacto:** Pantalla, reglas y arte terminados que nadie ve, y documentación que da por hecho lo contrario.
- **Evidencia:** Script misc.ts: usesMerchant devuelve false en una expedición nueva.
- **Archivos:** `src/game/merchant.ts:40`, `src/game/run.ts:1684`, `docs/VS_03_9_4A_TIENDA_CATACUMBAS.md`
- **Pasos:** Empezar una expedición y entrar en la tienda de la Zona 1.
- **Resultado actual:** Se abre El Mercader del Abismo.
- **Resultado esperado:** La tienda que el director decida, con documentación acorde.
- **Causa probable:** usesMerchant depende de catacombEventV, que newRun ya no marca desde el catálogo oficial.
- **Recomendación:** Reactivarlo o declararlo retirado.
- **Dependencias:** Decisión del director.
- **Complejidad y fase:** S · RDA 1.0.07
- **Criterio de aceptación:** La tienda de la Zona 1 y su documentación coinciden.

### RDA-CONT-514

**La Jaula y la Senda de sangre son inalcanzables; las rutas ramificadas solo existen desde la Zona 2** · P2 · ⚫ AUSENTE · Error confirmado · categoría CONT · sistema: Expedición

- **Descripción:** En 1500 tiradas por zona ninguna sala desconocida resuelve en Jaula o Senda de sangre. En la Zona 1 oficial tampoco salen especiales, ramificados, Cámara ni salas de evento creadas; esto último es deliberado.
- **Impacto:** Contenido implementado que ningún jugador ve, y pruebas que lo exigen.
- **Evidencia:** Script desconocidas.ts y expediciones completas simuladas.
- **Archivos:** `src/game/run.ts`, `src/game/pace.ts`, `src/content/branching.ts`
- **Pasos:** Simular la resolución de «?» en expediciones nuevas.
- **Resultado actual:** 0 apariciones.
- **Resultado esperado:** Reintegrar o retirar formalmente.
- **Causa probable:** El catálogo oficial de mapa cambió las tablas.
- **Recomendación:** Decisión del director; por defecto, retirar de textos y objetivos y conservar solo para guardados antiguos.
- **Dependencias:** Coordinar con objetivos imposibles del Archivo (RDA-CONT-406)
- **Complejidad y fase:** S · RDA 1.0.07
- **Criterio de aceptación:** Todo contenido anunciado es alcanzable.

### RDA-BUG-405

**El Salón guarda héroes sin runas, reliquias, habilidades ni evoluciones y con el kit retirado** · P2 · 🔴 ROTO · Error confirmado · categoría BUG · sistema: Salón de héroes, duelos y Némesis

- **Descripción:** championOf conserva clase, kit, nivel, equipo y mejoras antiguas, pero no classV, skillRunes, boons, relics ni evolutions. Al reconstruirlo, la clase vuelve a sus hechizos anteriores al rediseño.
- **Impacto:** Duelos 3 contra 3 y Némesis usan una versión básica y retirada de la clase; la pantalla promete guardar al héroe «tal como está».
- **Evidencia:** last.ts: Zorro real con 6 habilidades y 90 de vida; su campeón tiene z_orbe, z_encanto, z_impulso y 60 de vida. misc.ts: duelo en vivo con 4 unidades y 0 ranuras de runas. El duelo sí termina y se sincroniza.
- **Archivos:** `src/game/run.ts:932`, `src/game/run.ts:938`, `src/game/run.ts:896`, `src/ui/screens.ts:315`
- **Pasos:** 1) Terminar una expedición. 2) Guardar en el Salón. 3) Entrenar.
- **Resultado actual:** Héroe con tres hechizos antiguos.
- **Resultado esperado:** El héroe guardado refleja la construcción final.
- **Causa probable:** Champion no se amplió con el Sistema Rúnico 2.0, las reliquias ni las clases rediseñadas.
- **Recomendación:** Guardar y validar los campos actuales como opcionales, o retirar los duelos de la 1.0. Decisión del director.
- **Dependencias:** Decisión del director
- **Complejidad y fase:** M · RDA 1.0.08
- **Criterio de aceptación:** El campeón tiene las mismas habilidades, runas, reliquias y vida que el héroe guardado; los antiguos siguen cargando.

### RDA-BUG-407

**Los eventos narrativos no cuentan para el Atlas ni para los contratos de eventos** · P2 · 🔴 ROTO · Error confirmado · categoría BUG · sistema: Archivo · eventos

- **Descripción:** Los encuentros narrativos no figuran en el Atlas. Además, al continuar, la sesión aplica el resultado y sale del nodo en la misma acción, de modo que recordArchive nunca ve el evento resuelto.
- **Impacto:** La zona 1, primera impresión del juego, no registra ningún suceso ni avanza «Resuelve 1 evento».
- **Evidencia:** chk.ts: 29 eventos jugados en la zona 1 en 15 expediciones, progreso 0. meta2.ts: 0 de 20 narrativos en el Atlas; en las zonas 2–4 los clásicos sí se registran.
- **Archivos:** `src/game/archive.ts:182`, `src/game/session.ts:468`, `src/game/atlas.ts:20`
- **Pasos:** 1) Tener el contrato de eventos. 2) Resolver una sala «?» de la zona 1.
- **Resultado actual:** Progreso 0.
- **Resultado esperado:** Cuenta una vez.
- **Causa probable:** Catálogo sin EVC, EVR y EVL y cierre atómico del nodo.
- **Recomendación:** Registrar el evento narrativo a partir de su recibo e incluirlo en el Atlas.
- **Dependencias:** Ninguna
- **Complejidad y fase:** S · RDA 1.0.08
- **Criterio de aceptación:** Un evento narrativo resuelto suma exactamente 1 aunque se recargue.

### RDA-CONT-406

**Objetivos, colecciones y expedientes imposibles por depender de sistemas retirados** · P2 · 🔴 ROTO · Error confirmado · categoría CONT · sistema: Contratos, Archivo, logros e investigación

- **Descripción:** Sin contenido alcanzable: contrato «Buscarreliquias» diario y semanal (cuenta runas v1); 56 runas del Archivo y sus 4 hitos; especial «Todas las runas»; 194 de 266 entradas del Grimorio (118 hechizos y 76 bendiciones), sus hitos del 50, 75 y 100 % y el especial «Grimorio completo»; logro «Reliquia legendaria» (sin equipo); 22 expedientes de Objetos; expediente de la zona 1 (pide sucesos que ya no salen); 13 pactos del Atlas.
- **Impacto:** Contratos que caducan sin poder cumplirse y porcentajes que nunca llegan al 100 %.
- **Evidencia:** reach.ts: 120 expediciones, 0 runas v1 y 0 bendiciones. meta2.ts: alcance del Grimorio 72/266; en 2027, 129 de 365 días y 24 de 53 semanas incluyen el contrato imposible. Descartado: el Bestiario sí se completa (62/62, incluidos pilares y Eco del lamento, según pil.ts y meta2.ts). Incluye RDA-CONT-211, fusionada por tener la misma causa.
- **Archivos:** `src/game/contracts.ts:43`, `src/game/archive.ts:162`, `src/game/specials.ts:49`, `src/game/meta.ts:325`, `src/game/research.ts:85`, `src/game/research.ts:132`
- **Pasos:** 1) Abrir contratos un día con «Buscarreliquias». 2) Conseguir reliquias y runas en una expedición.
- **Resultado actual:** El progreso sigue en 0.
- **Resultado esperado:** Todo objetivo mostrado se puede cumplir.
- **Causa probable:** Los catálogos del Archivo siguen apuntando a runas v1, equipo, bendiciones y pactos.
- **Recomendación:** Retirar u ocultar lo inalcanzable y contar reliquias y runas actuales en los contratos, conservando lo ya obtenido.
- **Dependencias:** Decisión del director sobre qué se retira
- **Complejidad y fase:** M · RDA 1.0.08
- **Criterio de aceptación:** Una comprobación automática confirma que cada objetivo visible tiene contenido alcanzable.

### RDA-CONT-104

**La victoria final no tiene desenlace propio** · P2 · 🟡 PARCIAL · Problema de diseño · categoría CONT · sistema: Desenlace

- **Descripción:** La pantalla final muestra siempre la misma frase (ENDING_WON). El texto de victoria propio del Devorador o del Eco se guarda en run.note, pero la pantalla de expedición no lo muestra.
- **Impacto:** El clímax acaba en una tabla de resultados y el texto escrito para cada jefe final se pierde.
- **Evidencia:** Revisión estática de endScreen y zones.ts. No visto en navegador. Confirmado en navegador: con el jefe final vencido sale la frase genérica.
- **Archivos:** `src/ui/screens.ts:814`, `src/content/story.ts:22`, `src/content/zones.ts:78`
- **Pasos:** Vencer a cualquiera de los dos jefes finales.
- **Resultado actual:** Misma frase genérica.
- **Resultado esperado:** Al menos el texto del jefe vencido.
- **Causa probable:** endScreen solo usa run.note en duelos.
- **Recomendación:** Mostrar run.note en la victoria. Un cierre ilustrado es decisión del director.
- **Dependencias:** Ninguna
- **Complejidad y fase:** S · RDA 1.0.10
- **Criterio de aceptación:** Cada jefe final muestra su texto.

### RDA-ART-504

**Héroes con formatos incompatibles; el Bárbaro muestra dos personajes distintos** · P2 · 🟡 PARCIAL · Carencia artística · categoría ART · sistema: Arte de héroes

- **Descripción:** Solo Varkhan (Bárbaro) tiene cuatro vistas, y sin dibujos de ataque: actúa con la vista en reposo; tres de sus vistas son estáticas. Al transformarse en Avatar se vuelve a la lámina antigua, otro personaje con espadón en vez de hacha, que es también el de la ilustración y el retrato de selección. Otros seis tienen una vista de perfil volteada; Zorro y Arquero usan formatos propios. El Carcelero no tiene dibujo de herido.
- **Impacto:** Incoherencia visible en el elemento que más se mira; el Bárbaro cambia de identidad entre selección, tablero y Avatar.
- **Evidencia:** Lectura de `drawViewUnit` y `viewsOf` (excluye al Avatar) y revisión visual de láminas e ilustraciones. Incluye RDA-ART-209, fusionada por tener la misma causa.
- **Archivos:** `src/render/board.ts:397`, `src/render/board.ts:817`, `src/render/gridrig.ts:204`
- **Pasos:** Elegir Bárbaro, atacar y activar el Avatar.
- **Resultado actual:** Atacar no cambia el dibujo; el Avatar es otra figura.
- **Resultado esperado:** Un personaje único y acciones dibujadas.
- **Causa probable:** Rediseño ART.HERO.01 a medias; hay una prueba 3D pendiente en feature/art-hero-3d-01.
- **Recomendación:** Decidir el estándar de héroe para 1.0: cerrar Varkhan completo (acciones, Avatar, retrato) y dejar los demás con una vista, o volver a la lámina anterior.
- **Dependencias:** Decisión del director; originales
- **Complejidad y fase:** XL · RDA 1.0.11
- **Criterio de aceptación:** Cada héroe es el mismo personaje en selección, tablero y transformaciones, con ataque y herido visibles.

### RDA-ART-513

**Los eventos de las zonas 2, 3 y 4 no tienen ilustración** · P2 · 🟠 PROVISIONAL · Carencia artística · categoría ART · sistema: Eventos / arte

- **Descripción:** 55 de los 56 eventos narrativos de Catacumbas tienen escena propia. Los 20 eventos zonales, y los comunes, especiales y ramificados, usan un icono ampliado elegido por palabras clave o la figura de un personaje.
- **Impacto:** El salto de calidad entre la Zona 1 y el resto es evidente en las salas más frecuentes.
- **Evidencia:** `eventArt` en screens.ts; script eventosart.ts. EVR.013.W no figura en el catálogo de escenas.
- **Archivos:** `src/ui/screens.ts:711`, `src/ui/screens.ts:785`, `src/render/eventScenes.ts:22`
- **Pasos:** Entrar en un «?» de la Zona 2.
- **Resultado actual:** Icono sobre un halo.
- **Resultado esperado:** Ilustración o tratamiento común aprobado.
- **Causa probable:** La renovación narrativa solo cubrió Catacumbas.
- **Recomendación:** Decidir alcance: ilustración por tema (unas 10-12 láminas reutilizables) en lugar de una por evento.
- **Dependencias:** Decisión y originales del director
- **Complejidad y fase:** L · RDA 1.0.12
- **Criterio de aceptación:** Ningún evento alcanzable usa solo un icono.

### RDA-CONT-303

**Las zonas 2, 3 y 4 siguen con los eventos antiguos** · P2 · 🟠 PROVISIONAL · Carencia artística · categoría CONT · sistema: Eventos

- **Descripción:** Solo la Zona 1 usa el catálogo nuevo, ilustrado y con cadenas. Las otras tres usan los eventos de grupo antiguos, sin ilustración, con votación clásica y sin que cuente la rareza que sortea la sala.
- **Impacto:** El juego pierde calidad y coherencia justo después de la primera zona. En las simulaciones, el 84 % de los eventos de una expedición son del formato antiguo.
- **Evidencia:** Script econ.ts, 60 expediciones al azar: 87 eventos nuevos en Z1 y 472 antiguos en Z2-Z4 (84 % del total). Lectura de eventScreen: la tarjeta antigua muestra un símbolo en vez de ilustración.
- **Archivos:** `src/content/zona2/content.ts`, `src/content/zona3/content.ts`, `src/content/zona4/content.ts`, `src/content/commonEvents.ts`, `src/content/specialEvents.ts`, `src/ui/screens.ts:770`
- **Pasos:** Entrar en una sala desconocida con acontecimiento en la Zona 1 y en la Zona 2.
- **Resultado actual:** Dos formatos distintos de evento.
- **Resultado esperado:** Un único formato y nivel de acabado.
- **Causa probable:** La renovación del catálogo se detuvo en la Zona 1.
- **Recomendación:** Llevar los eventos existentes al formato narrativo, sin ampliar su número, o aceptar expresamente la diferencia para 1.0.
- **Dependencias:** RDA-ART-513 (ilustraciones); decisión del director.
- **Complejidad y fase:** L · RDA 1.0.12
- **Criterio de aceptación:** Los eventos de las cuatro zonas usan el mismo formato y muestran su ilustración, o consta la decisión de no hacerlo.

### RDA-ART-602

**Dos lenguajes de interfaz conviven en el mismo recorrido** · P2 · 🟡 PARCIAL · Carencia artística · categoría ART · sistema: Interfaz

- **Descripción:** Portada, selección, combate y recompensas usan la familia ornamental. Asentamiento y sus paneles, descanso, forja, tienda, eventos de las zonas 2 a 4, victoria y derrota siguen con la familia anterior (Pixelify e Inter, marcos morados).
- **Impacto:** El juego parece dos productos distintos dentro de una misma expedición; incumple ART.001.
- **Evidencia:** Capturas de navegador: zonas_z1_z3.jpg y zona4_y_final.jpg.
- **Archivos:** `src/ui/screens.ts:803`, `src/ui/settlement.ts`, `src/ui/style.css`
- **Pasos:** Recorrer una expedición completa.
- **Resultado actual:** Marcos, tipografía y botones cambian de una sala a otra.
- **Resultado esperado:** Todas las superficies con C01-C07 y Lora.
- **Causa probable:** Migración ornamental incompleta.
- **Recomendación:** Migrar las superficies que faltan con los componentes existentes; no requiere arte nuevo.
- **Dependencias:** —
- **Complejidad y fase:** L · RDA 1.0.13
- **Criterio de aceptación:** Ninguna pantalla del recorrido usa la familia antigua.

### RDA-UX-600

**A 2560×1440 la interfaz no crece y los textos quedan diminutos** · P2 · 🟡 PARCIAL · Error confirmado · categoría UX · sistema: Interfaz

- **Descripción:** En la selección de héroe, el asentamiento y otros paneles la interfaz conserva el tamaño de píxel mientras el fondo sí llena la pantalla.
- **Impacto:** En monitores 1440p los textos secundarios son casi ilegibles.
- **Evidencia:** Chromium a 2560×1440: captura selector_2560_vs_1366.jpg.
- **Archivos:** `src/ui/frontArt.css:84`, `src/ui/ornamental.css:21`, `src/ui/ornamentalComponents.css:33`
- **Pasos:** Abrir el juego a 2560×1440 y elegir Jugar.
- **Resultado actual:** Ficha de héroe y botones ocupan una cuarta parte del ancho; texto secundario de unos 10-11 px.
- **Resultado esperado:** Tamaño proporcional o escala de interfaz ajustable.
- **Causa probable:** Los puntos de corte llegan hasta 1.600-1.700 px y no hay escala por encima.
- **Recomendación:** Escala global de interfaz por altura de ventana, con opción en Ajustes.
- **Dependencias:** —
- **Complejidad y fase:** M · RDA 1.0.13
- **Criterio de aceptación:** Ningún texto por debajo de 14 px efectivos a 2560×1440 en las pantallas del recorrido.

### RDA-UX-604

**La sala de descanso se corta a 1280×720 y su texto se lee mal** · P2 · 🔴 ROTO · Error confirmado · categoría UX · sistema: Interfaz

- **Descripción:** El texto va directamente sobre la ilustración y el final del contenido, incluido Continuar, queda fuera de la vista inicial.
- **Impacto:** Primera sala de recuperación de toda expedición, siempre antes del jefe.
- **Evidencia:** Navegador a 1280×720, recorridos natural1 y natural2.
- **Archivos:** `src/ui/screens.ts`, `src/ui/style.css`
- **Pasos:** Llegar a la sala de descanso a 1280×720.
- **Resultado actual:** Hay que desplazarse para encontrar Continuar.
- **Resultado esperado:** Todo visible, con panel de contraste.
- **Causa probable:** Pantalla no migrada a la estructura ornamental.
- **Recomendación:** Resolver con RDA-ART-602.
- **Dependencias:** RDA-ART-602
- **Complejidad y fase:** S · RDA 1.0.13
- **Criterio de aceptación:** Opciones y Continuar visibles sin desplazar a 1280×720.

### RDA-UX-606

**Los avisos del Archivo tapan títulos y cabeceras** · P2 · 🔴 ROTO · Error confirmado · categoría UX · sistema: Interfaz

- **Descripción:** Los avisos de Bestiario, Crónicas, Secretos y logros se apilan sobre la cabecera de recompensas y sobre el título «¡VICTORIA!».
- **Impacto:** El momento culminante de la partida queda tapado; en combate cubren el panel de intención enemiga.
- **Evidencia:** Navegador: zona4_y_final.jpg.
- **Archivos:** `src/ui/combatHud8.ts`, `src/ui/screens.ts:813`
- **Pasos:** Ganar la expedición por primera vez.
- **Resultado actual:** El título queda oculto por cuatro avisos.
- **Resultado esperado:** Avisos en una zona reservada o agrupados al terminar.
- **Causa probable:** Capa fija sin zona reservada fuera del combate.
- **Recomendación:** Agrupar los avisos y desplazarlos fuera de títulos y paneles.
- **Dependencias:** —
- **Complejidad y fase:** S · RDA 1.0.13
- **Criterio de aceptación:** Ningún aviso cubre texto o controles en combate, recompensas o final.

### RDA-ART-603

**El vídeo de introducción es fotorrealista** · P2 · 🟠 PROVISIONAL · Carencia artística · categoría ART · sistema: Presentación

- **Descripción:** La puerta, el fuego y el humo del vídeo son de aspecto realista, sin relación con el pixel art ni con la interfaz ornamental.
- **Impacto:** Rompe la identidad visual en el primer minuto de juego.
- **Evidencia:** Captura de navegador: zonas_z1_z3.jpg.
- **Archivos:** `src/ui/settlement.ts:301`
- **Pasos:** Empezar una expedición.
- **Resultado actual:** Vídeo realista al descender.
- **Resultado esperado:** Pieza coherente con ART.001 o transición sin vídeo.
- **Causa probable:** Pieza provisional.
- **Recomendación:** Decisión del director: sustituirlo por una ilustración aprobada con transición, o entregar otro original.
- **Dependencias:** RDA-AUD-503
- **Complejidad y fase:** S · RDA 1.0.14
- **Criterio de aceptación:** La entrada a la expedición respeta ART.001.

### RDA-UX-605

**Opciones de evento desactivadas sin explicar el motivo** · P2 · 🟡 PARCIAL · Error confirmado · categoría UX · sistema: Eventos

- **Descripción:** Algunos eventos muestran opciones apagadas sin indicar qué falta. En «El arquitecto de las tumbas» llegan a estarlo 4 de 5.
- **Impacto:** El jugador no entiende si es un fallo o un requisito.
- **Evidencia:** Navegador, recorrido natural.
- **Archivos:** `src/game/events2.ts`, `src/ui/screens.ts`
- **Pasos:** Entrar en el evento sin oro ni reliquias.
- **Resultado actual:** Opciones apagadas sin motivo visible.
- **Resultado esperado:** Requisito visible junto a cada opción.
- **Causa probable:** El motivo existe en eventControls, pero no se muestra siempre.
- **Recomendación:** Mostrar el campo reason bajo la opción.
- **Dependencias:** —
- **Complejidad y fase:** S · RDA 1.0.14
- **Criterio de aceptación:** Toda opción desactivada enseña su requisito.

### RDA-UX-607

**La derrota no explica por qué se ha perdido** · P2 · 🟡 PARCIAL · Problema de diseño · categoría UX · sistema: Interfaz

- **Descripción:** La pantalla da zona, sala, daño y Ecos, pero no qué mató al héroe ni con qué ataque.
- **Impacto:** En un roguelike se aprende de la derrota; sin causa parece injusta, sobre todo con Explosivo.
- **Evidencia:** Navegador, dos derrotas naturales; lectura de la pantalla final.
- **Archivos:** `src/ui/screens.ts:813`
- **Pasos:** Perder una expedición.
- **Resultado actual:** Frase genérica y daño infligido.
- **Resultado esperado:** Último golpe recibido, enemigo y consejo breve.
- **Causa probable:** No se registra el golpe final.
- **Recomendación:** Guardar el último golpe en el estado del combate como campo opcional y mostrarlo.
- **Dependencias:** —
- **Complejidad y fase:** S · RDA 1.0.14
- **Criterio de aceptación:** La derrota indica enemigo, ataque y daño final.

### RDA-UX-608

**Ajustes solo ofrece sonido y tutorial** · P2 · 🟡 PARCIAL · Problema de diseño · categoría UX · sistema: Ajustes

- **Descripción:** No hay pantalla completa, velocidad de animación, tamaño de texto, reducción de movimiento, volumen de efectos ni lista de teclas.
- **Impacto:** Afecta a comodidad y accesibilidad en sesiones largas.
- **Evidencia:** Navegador, pantalla de Ajustes.
- **Archivos:** `src/ui/screens.ts`
- **Pasos:** Abrir Ajustes.
- **Resultado actual:** Sonido, volumen y tutorial.
- **Resultado esperado:** Opciones mínimas de un juego de escritorio.
- **Causa probable:** Sin desarrollar.
- **Recomendación:** Añadir pantalla completa, volumen separado, escala de interfaz y velocidad de combate.
- **Dependencias:** RDA-UX-511, RDA-UX-600
- **Complejidad y fase:** M · RDA 1.0.14
- **Criterio de aceptación:** Las cuatro opciones existen, se guardan y se aplican al momento.

### RDA-AUD-510

**Acciones importantes sin sonido o con el clic genérico** · P2 · 🟡 PARCIAL · Carencia artística · categoría AUD · sistema: Audio

- **Descripción:** No suenan estados, resurrección, empuje, almas, detonaciones, división, furia ni resistencias. Elegir runa, reliquia o hechizo, engarzar, evolucionar, subir de nivel, descansar, forjar, el santuario y comprar al mercader solo hacen clic.
- **Impacto:** Los momentos de recompensa y los efectos tácticos pierden lectura.
- **Evidencia:** Comparación de los tipos de `GameEvent` con las ramas de `playEvents` y las llamadas a `sfx`.
- **Archivos:** `src/audio/sfx.ts:41`, `src/ui/app.ts`
- **Pasos:** Resucitar a un aliado o elegir una reliquia.
- **Resultado actual:** Silencio o clic.
- **Resultado esperado:** Señal propia por familia.
- **Causa probable:** Cobertura incompleta.
- **Recomendación:** Asignar familias al completar RDA-AUD-509.
- **Dependencias:** RDA-AUD-509
- **Complejidad y fase:** M · RDA 1.0.15
- **Criterio de aceptación:** Tabla evento → sonido sin huecos en las familias prioritarias.

### RDA-AUD-512

**La música no distingue zonas en combate, jefes, ni victoria de derrota** · P2 · 🟡 PARCIAL · Carencia artística · categoría AUD · sistema: Audio

- **Descripción:** Todas las zonas comparten la lista de combate, que además reutiliza dos pistas del mapa de Zonas 3 y 4; los ocho jefes comparten la suya, que incluye la de combate común; victoria y derrota comparten lista. No hay ambientes.
- **Impacto:** Los jefes pueden empezar con música de combate normal y el final no se siente distinto.
- **Evidencia:** Lectura de POOLS.
- **Archivos:** `src/audio/sfx.ts:84`
- **Pasos:** Entrar en un combate de jefe varias veces.
- **Resultado actual:** A veces suena «combate».
- **Resultado esperado:** El jefe siempre con su pista y finales diferenciados.
- **Causa probable:** Reparto con solo 11 pistas.
- **Recomendación:** Reordenar listas con lo existente (jefe solo con «jefe»; separar finales). Pistas nuevas solo si el director las aporta.
- **Dependencias:** Ninguna
- **Complejidad y fase:** XS · RDA 1.0.15
- **Criterio de aceptación:** Jefe nunca usa la pista común; victoria y derrota no comparten lista.

### RDA-UX-511

**El control de volumen no afecta a los efectos aunque Ajustes diga «Música y efectos»** · P2 · 🟡 PARCIAL · Error confirmado · categoría UX · sistema: Audio / ajustes

- **Descripción:** El deslizador solo cambia la música; los efectos tienen ganancia fija y únicamente se pueden silenciar junto con ella.
- **Impacto:** No se puede equilibrar música y efectos, y el texto es falso.
- **Evidencia:** `setMusicVolume` solo toca `VOL` y el reproductor; `tone` no lo consulta. Texto en screens.ts:435.
- **Archivos:** `src/audio/sfx.ts:18`, `src/audio/sfx.ts:103`, `src/ui/screens.ts:435`
- **Pasos:** Bajar el volumen a 0 sin silenciar y pulsar un botón.
- **Resultado actual:** El clic se sigue generando igual.
- **Resultado esperado:** Dos controles o uno que afecte a ambos.
- **Causa probable:** Los efectos se añadieron sin canal propio.
- **Recomendación:** Añadir ganancia maestra de efectos con preferencia propia.
- **Dependencias:** Conviene junto a RDA-AUD-509
- **Complejidad y fase:** S · RDA 1.0.15
- **Criterio de aceptación:** Cada canal responde a su control y se conserva al recargar.

### RDA-CONT-107

**Los enemigos pierden sus habilidades de zona en los combates de jefe** · P2 · 🟡 PARCIAL · Problema de diseño · categoría CONT · sistema: Enemigos · Jefes

- **Descripción:** Escoltas y oleadas de jefe usan las reglas antiguas. Un mismo enemigo, con igual nombre y aspecto, se comporta de otro modo; incluye a los tenientes élite.
- **Impacto:** Lo aprendido durante la zona no sirve en su examen final.
- **Evidencia:** Revisión estática de enemyOpts: los cuatro indicadores de zona se apagan con kind=boss. Está documentado como intencional en FASE_13_5_ABISMO.md y FASE_13_2_CATACUMBAS.md.
- **Archivos:** `src/game/run.ts:1397`, `src/game/run.ts:1414`
- **Pasos:** Comparar una Larva en combate normal y en el del Devorador.
- **Resultado actual:** Reglas distintas.
- **Resultado esperado:** Decisión explícita del director.
- **Causa probable:** Alcance limitado de la fase 13.
- **Recomendación:** Decidir entre unificar las reglas o señalar la diferencia en la ficha.
- **Dependencias:** RDA-BAL-103
- **Complejidad y fase:** M · RDA 1.0.16
- **Criterio de aceptación:** Decisión registrada y aplicada.

### RDA-PERF-507

**Al arrancar se piden 249 imágenes (unos 15 MB) de todas las unidades y zonas** · P2 · 🟡 PARCIAL · Riesgo técnico · categoría PERF · sistema: Carga

- **Descripción:** El tablero crea al importarse todas las hojas de héroes y enemigos de las cuatro zonas, incluso en el menú.
- **Impacto:** Primera carga lenta en conexiones modestas y memoria ocupada por láminas que quizá no se usen.
- **Evidencia:** Script activos.ts con `Image` simulada: 249 rutas y 14 939 KB al importar board.ts, todas existentes.
- **Archivos:** `src/render/board.ts:129`, `src/render/board.ts:160`, `src/render/board.ts:237`
- **Pasos:** Abrir la portada con la caché vacía y mirar la red.
- **Resultado actual:** Descarga total por adelantado.
- **Resultado esperado:** Carga por zona y clases del grupo, como ya hacen los escenarios.
- **Causa probable:** Creación de imágenes a nivel de módulo.
- **Recomendación:** Diferir por zona con el patrón de `preloadStages`; conservar el respaldo mientras cargan.
- **Dependencias:** Medición real en navegador
- **Complejidad y fase:** M · RDA 1.0.17
- **Criterio de aceptación:** La portada no pide hojas de unidades; el primer combate no muestra respaldos.

### RDA-PERF-612

**Fluidez, memoria y arranque sin medir en equipos reales** · P2 · ⚪ NO VERIFICADO · Comprobación pendiente · categoría PERF · sistema: Rendimiento

- **Descripción:** El contenedor dibuja por software, sin GPU. Solo se midió el arranque: interfaz lista en 0,6 s en local y 1,0 s con 20 Mbps simulados; la red queda en calma a los 8,2 s tras 314 peticiones y 16,7 MB.
- **Impacto:** No se puede asegurar que el combate vaya fluido en equipos modestos.
- **Evidencia:** Navegador sobre la compilación de producción (prod.cjs).
- **Archivos:** `src/render/board.ts`
- **Pasos:** Abrir la versión publicada en equipos reales con ?fps.
- **Resultado actual:** Sin datos.
- **Resultado esperado:** Medición en al menos tres equipos.
- **Causa probable:** Límite del entorno.
- **Recomendación:** Sesión de medición con el director.
- **Dependencias:** —
- **Complejidad y fase:** S · RDA 1.0.17
- **Criterio de aceptación:** 60 fps de media y sin caídas por debajo de 30 en un jefe con 10 unidades, en un portátil sin gráfica dedicada.

### RDA-COOP-410

**Cualquiera con el código puede suplantar a un jugador o falsear el estado** · P2 · 🟠 PROVISIONAL · Riesgo técnico · categoría COOP · sistema: Cooperativo · seguridad del canal

- **Descripción:** La identidad es un campo que declara el propio emisor en un canal público. Los clientes aceptan «sync» y «reset» de cualquiera. Un estado falso con revisión muy alta anula los legítimos.
- **Impacto:** Sabotaje posible de una sala conocida. Las acciones normales sí están protegidas: un cliente no puede actuar en turno ajeno.
- **Evidencia:** coop2.ts en memoria: emisor con el id del anfitrión pasa su turno; un tercero envía «sync» y el cliente muestra 99.999 de oro también 10 s después. No se probó en Supabase.
- **Archivos:** `src/net/transport.ts:91`, `src/game/session.ts:123`, `src/game/session.ts:149`, `src/game/session.ts:163`, `src/net/social.ts:31`
- **Pasos:** Enviar al canal de la sala un mensaje con identificador ajeno.
- **Resultado actual:** Se acepta.
- **Resultado esperado:** Solo se acepta al anfitrión reconocido.
- **Causa probable:** Sin autenticación de mensajes.
- **Recomendación:** Mínimo para 1.0: aceptar «sync» y «reset» solo del anfitrión fijado al entrar. La autenticación completa exige autorización sobre Supabase.
- **Dependencias:** Autorización del director para tocar Supabase
- **Complejidad y fase:** L · RDA 1.0.18
- **Criterio de aceptación:** Un tercero con otro identificador no altera a los clientes.

### RDA-TEC-415

**Reto diario falsificable y partidas legibles por código en Supabase** · P2 · 🟠 PROVISIONAL · Riesgo técnico · categoría TEC · sistema: Supabase · RPC (revisión de texto)

- **Descripción:** submit_daily acepta a anónimos cualquier puntuación hasta 100.000 y permite cambiar el nombre de una fila ajena. load_run devuelve cualquier partida a quien sepa el código. runs no tiene purga.
- **Impacto:** Clasificación sin valor competitivo. Lo positivo: no se puede sobrescribir una partida ajena sin su secreto y cada perfil solo es accesible por su dueño.
- **Evidencia:** Lectura de las cuatro migraciones. No se ejecutó nada ni se comprobó que coincidan con lo desplegado.
- **Archivos:** `supabase/migrations/0002_daily_scores.sql:17`, `supabase/migrations/0001_runs_save_load.sql:23`, `src/net/transport.ts:270`
- **Pasos:** Llamar a submit_daily con una puntuación inventada.
- **Resultado actual:** El SQL la acepta.
- **Resultado esperado:** Validación mínima o clasificación presentada como informal.
- **Causa probable:** La función confía en el cliente.
- **Recomendación:** Decidir si el reto es informal en 1.0; si no, limitar y exigir cuenta. Requiere autorización expresa.
- **Dependencias:** Autorización del director
- **Complejidad y fase:** M · RDA 1.0.18
- **Criterio de aceptación:** Decisión registrada y, si procede, puntuaciones imposibles rechazadas.

### RDA-TEC-506

**Las pruebas de proyección no se ejecutan porque el módulo de audio toca el navegador al importarse** · P3 · 🟢 RESUELTO · Error confirmado · categoría TEC · sistema: Pruebas / audio

- **Descripción:** tests/iso.test.ts importa el tablero, que importa sfx.ts, que llama a `addEventListener` al cargarse; en Node el archivo falla antes de ejecutar sus pruebas.
- **Impacto:** La conversión casilla ↔ pantalla queda sin cobertura automática.
- **Evidencia:** Definiendo `addEventListener` antes de importar, en una copia, pasan 3 de 3: la proyección es correcta.
- **Archivos:** `src/audio/sfx.ts`, `tests/iso.test.ts`
- **Pasos:** npx vitest run tests/iso.test.ts
- **Resultado actual:** 0 pruebas ejecutadas.
- **Resultado esperado:** 3 pruebas correctas.
- **Causa probable:** Efecto secundario a nivel de módulo.
- **Recomendación:** Registrar el desbloqueo de audio desde el arranque o protegerlo si no hay ventana.
- **Dependencias:** Ninguna
- **Complejidad y fase:** XS · RDA 1.0.02
- **Criterio de aceptación:** iso.test.ts pasa sin parches.
- **Resolución (RDA 1.0.02, antes 🔴 ROTO):** Los oyentes de audio solo se registran si hay navegador; el sonido no cambia.
- **Evidencia del cierre:** `tests/iso.test.ts` vuelve a ejecutarse: 3 de 3.

### RDA-COOP-414

**RDA 1.0.03 · `fb26dff`** Listo explícito, control de plazas y detección de colisiones. No hay reserva atómica del código.

Diagnóstico original

**Detalles de sala: código repetido, «Listo» reversible y quinto jugador** · P3 · 🟡 PARCIAL · Error confirmado · categoría COOP · sistema: Cooperativo · sala

- **Descripción:** a) Dos anfitriones con el mismo código de 4 letras mezclan salas (24^4 = 331.776 códigos, sin comprobación). b) «ready» alterna, así que un mensaje duplicado lo deshace. c) El quinto jugador queda de espectador sin aviso. d) El anfitrión puede empezar sin que todos estén listos.
- **Impacto:** Confusión ocasional; el caso a) puede sustituir la partida vista por los clientes.
- **Evidencia:** coop3.ts: con un segundo anfitrión el cliente pasa a ver la partida ajena; sala de 5, cuatro héroes. coop4.ts: con todas las acciones duplicadas, «Listo» nunca queda activado.
- **Archivos:** `src/game/session.ts:271`, `src/game/run.ts:2469`, `src/ui/app.ts:418`
- **Pasos:** Ver evidencia.
- **Resultado actual:** Ver descripción.
- **Resultado esperado:** Sala única, acción idempotente y aviso de sala llena.
- **Causa probable:** Códigos sin reserva y acción de alternancia.
- **Recomendación:** Comprobar anfitrión presente al crear, enviar el valor deseado de «listo» y avisar de sala llena.
- **Dependencias:** Ninguna
- **Complejidad y fase:** S · RDA 1.0.03
- **Criterio de aceptación:** Repetir «listo» no cambia el resultado y la quinta persona recibe un aviso.

### RDA-BUG-306

**Las reliquias de más opciones no afectan a las ofertas de eventos** · P3 · 🟢 RESUELTO · Error confirmado · categoría BUG · sistema: Reliquias y eventos

**RDA 1.0.05 · `4abb59b`** C47, R38, C48 y R40 añaden su opción también en las runas y hechizos de los acontecimientos.

- **Descripción:** R38 dice «todas las ofertas de runas», pero la runa de un evento sigue con una sola opción; C47 tampoco actúa. R40 y C48 tienen el mismo problema con los hechizos, por lectura del código.
- **Impacto:** La promesa de la carta no se cumple en los eventos.
- **Evidencia:** Script misc.ts con EVC.011 «oro»: una opción sin reliquia, con R38 y con C47. En una oferta de élite: tres sin ellas y cuatro con ellas.
- **Archivos:** `src/core/relicCatalog.ts:103`, `src/core/relicCatalog.ts:105`, `src/game/relicLoot.ts:51`, `src/game/eventEffects.ts`
- **Pasos:** Llevar R38 y elegir «oro» en EVC.011.
- **Resultado actual:** Una opción.
- **Resultado esperado:** Dos opciones o un texto que excluya los eventos.
- **Causa probable:** Los efectos de evento crean la oferta sin consultar relicExtra.
- **Recomendación:** Aplicar relicExtra o precisar el texto.
- **Dependencias:** Ninguna
- **Complejidad y fase:** S · RDA 1.0.05
- **Criterio de aceptación:** El número de opciones coincide con lo que dice la carta.

### RDA-UX-208

**Textos de habilidades y runas sin cifras o con la cifra equivocada** · P3 · 🟢 RESUELTO · Error confirmado · categoría UX · sistema: Textos

**RDA 1.0.05 · `4abb59b`** Los textos llevan la cifra que aplica el motor. Se corrigen además Transmutación, Línea perforante, la pasiva del Arquero y la del Zorro, entre otros.

- **Descripción:** La pasiva del Arquitecto y Esencia pura dicen «+2» y suman 4 al daño (en escudo sí es 2). Línea de ejecución no indica sus 20 de daño. Liberación espiritual (10 de curación, 24 de daño, 12 de escudo), Inercia y Cosecha voraz no dan números.
- **Impacto:** El jugador no puede comparar opciones ni calcular remates.
- **Evidencia:** Ejecución por script (spells.ts, excl.ts v): Lanza en red 12→16, Sobrecarga 24→28, Liberación 24→28.
- **Archivos:** `src/core/classes/redesign.ts:35`, `src/core/runes2.ts:247`, `src/core/classes/spells.ts:420`, `src/core/classes/spells.ts:431`, `src/core/combat/ballistics.ts:158`
- **Pasos:** Comparar el texto con el daño aplicado.
- **Resultado actual:** Texto y efecto no coinciden, o falta la cifra.
- **Resultado esperado:** La cifra exacta en escala de héroe.
- **Causa probable:** Cifras sin llaves, que heroText no convierte.
- **Recomendación:** Revisión de textos.
- **Dependencias:** —
- **Complejidad y fase:** S · RDA 1.0.05
- **Criterio de aceptación:** Cada texto con daño, curación o escudo muestra la cifra real.

### RDA-TEC-516

**El experimento de vida de telemetría no afecta a los comunes de la Zona 1** · P3 · 🟢 RESUELTO · Error confirmado · categoría TEC · sistema: Herramientas internas

**RDA 1.0.06 · `4881806`** La escala experimental B y C también se aplica a los comunes de Catacumbas. La prueba pasa sin invertir su resultado.

- **Descripción:** Los comunes de Catacumbas usan una escala fija (`catacombCommonFlatHp`) que ignora el multiplicador del experimento.
- **Impacto:** Las mediciones internas de equilibrio de la Zona 1 salen iguales en las variantes; no afecta a jugadores.
- **Evidencia:** Vida [21,25] idéntica con y sin experimento (telemetry.test.ts).
- **Archivos:** `src/content/enemies.ts:95`, `src/ui/telemetry.ts`
- **Pasos:** npx vitest run tests/telemetry.test.ts
- **Resultado actual:** Sin efecto en comunes de Zona 1.
- **Resultado esperado:** El experimento escala a todos o lo advierte.
- **Causa probable:** Escala añadida después.
- **Recomendación:** Aplicar el multiplicador tras la escala fija o avisar.
- **Dependencias:** Ninguna
- **Complejidad y fase:** XS · RDA 1.0.06
- **Criterio de aceptación:** La prueba distingue y pasa.
- **Nota de RDA 1.0.02:** la prueba que lo describe queda en `tests/telemetry.test.ts` con `it.fails` hasta su fase.

### RDA-BAL-307

**Reliquias dominadas por otra de su misma rareza** · P3 · 🟡 PARCIAL · Problema de equilibrio · categoría BAL · sistema: Reliquias

- **Descripción:** C01 da +1 de daño siempre y C02, C03, C08, C41 y C42 dan ese +1 solo a ciertos enemigos. L22 sola incluye el +1 PA de L14 y añade PM, vida y daño. L19 da +6 con 60 de vida, frente al +4 de L01.
- **Impacto:** Varias elecciones tienen una respuesta única.
- **Evidencia:** Comparación de los textos y del efecto medido en relics_diff.ts. Los ocho héroes empiezan con 60 de vida (dead.ts).
- **Archivos:** `src/core/relicCatalog.ts:16`, `src/core/relicCatalog.ts:106`, `src/core/relicCatalog.ts:119`
- **Pasos:** Comparar C01 con C02 o L14 con L22 en una misma oferta.
- **Resultado actual:** Una opción es siempre igual o mejor.
- **Resultado esperado:** Cada opción gana en algún caso.
- **Causa probable:** Las reliquias condicionales no compensan su condición.
- **Recomendación:** Subir ligeramente las condicionales.
- **Dependencias:** Decisión de equilibrio del director.
- **Complejidad y fase:** S · RDA 1.0.07
- **Criterio de aceptación:** Ninguna reliquia es igual o peor que otra de su rareza en todos los casos, salvo decisión escrita.

### RDA-BAL-313

**Opciones de evento sin ningún motivo para elegirlas** · P3 · 🟡 PARCIAL · Problema de diseño · categoría BAL · sistema: Eventos de la Zona 1

- **Descripción:** Cinco opciones solo quitan vida: atravesar los hongos (EVC.010), destruir el ídolo (EVC.006), registrar la tumba (EVC.011), la espada (EVC.026) y rodear la escalera (EVC.008). El agua de EVC.010 equivale a irse. En EVL.005, el conocimiento se bloquea para todo el grupo si un héroe no tiene nada que mejorar.
- **Impacto:** Parecen decisiones y son trampas o relleno.
- **Evidencia:** Script events.ts: 16.950 ejecuciones de la Zona 1 con distintos estados, tamaños de grupo y semillas; ninguna de las cinco dio beneficio.
- **Archivos:** `src/content/catacombs/common.ts:47`, `src/content/catacombs/common.ts:77`, `src/content/catacombs/common.ts:227`
- **Pasos:** Elegir «atravesar» en EVC.010.
- **Resultado actual:** Se pierde vida sin nada a cambio.
- **Resultado esperado:** Cada opción tiene algún motivo.
- **Causa probable:** Opciones narrativas sin contrapartida.
- **Recomendación:** Dar una compensación pequeña o confirmar que son castigos intencionados.
- **Dependencias:** Decisión del director.
- **Complejidad y fase:** S · RDA 1.0.07
- **Criterio de aceptación:** Ninguna opción es peor que irse en todos los casos, salvo decisión escrita.

### RDA-CONT-311

**La persecución del Cartógrafo no se puede iniciar** · P3 · 🔴 ROTO · Error confirmado · categoría CONT · sistema: Eventos de las zonas 2 a 4

- **Descripción:** La versión actual de El Cartógrafo Perdido no incluye «Quitarle el mapa», la única opción que pone en marcha a los cazarrecompensas.
- **Impacto:** El evento de los cazarrecompensas y su aviso «Perseguidos» quedan inalcanzables.
- **Evidencia:** Lectura: la marca g4_carto_robado solo la pone esa opción, que no está en la ficha vigente. En events.ts no apareció nunca.
- **Archivos:** `src/content/branching.ts:56`, `src/content/branching.ts:74`, `src/content/eventPilots.ts:90`
- **Pasos:** Abrir g4_cartografo en una expedición nueva y revisar las opciones.
- **Resultado actual:** Falta la opción.
- **Resultado esperado:** La cadena se puede iniciar o se retira entera.
- **Causa probable:** La opción se perdió al pasar el evento al formato nuevo.
- **Recomendación:** Recuperarla o retirar la continuación.
- **Dependencias:** Ninguna
- **Complejidad y fase:** XS · RDA 1.0.07
- **Criterio de aceptación:** No queda ningún evento que exija una marca imposible.

### RDA-BAL-418

**La maestría da oro inicial a siete clases y nada al Arquero** · P3 · 🟡 PARCIAL · Error confirmado · categoría BAL · sistema: Maestría de clase

- **Descripción:** Cada nivel del 1 al 4 da +25 de oro si la clase no tiene ruta para ese nivel. El Arquero conserva cinco rutas antiguas: recibe habilidades de tienda que ya no sirven y ningún oro.
- **Impacto:** Hasta 100 de oro inicial de diferencia; premio inútil para el Arquero.
- **Evidencia:** meta1.ts: Zorro empieza con 0, 25, 100 y 100 de oro en maestría 0, 1, 4 y 5; masteryText del Arquero promete habilidades de cuatro kits. arq.ts: con maestría 4, Arquero 0 y Zorro 100.
- **Archivos:** `src/game/meta.ts:244`, `src/game/run.ts:516`
- **Pasos:** Comparar el oro inicial con maestría 4.
- **Resultado actual:** 100 frente a 0.
- **Resultado esperado:** Mismo criterio para las 8 clases.
- **Causa probable:** Rutas antiguas del Arquero sin retirar.
- **Recomendación:** Unificar la recompensa.
- **Dependencias:** RDA-BUG-404
- **Complejidad y fase:** XS · RDA 1.0.08
- **Criterio de aceptación:** Las 8 clases reciben lo mismo por nivel.

### RDA-UX-312

**Textos de salas y modificadores que describen otra cosa** · P3 · 🟡 PARCIAL · Error confirmado · categoría UX · sistema: Textos

- **Descripción:** Textos anteriores a los cambios de sistemas: el mapa promete objetos en combates, élites, tienda y jefe, afijos y desguace en la Forja, y Senda de sangre o jaula en los eventos. El descanso no menciona mejorar hechizos. «Maldición persistente» ofrece «una reliquia» y da una runa. «Santuario agrietado» habla de bendiciones y el santuario da mejoras. Algunos eventos prometen una bendición de clase y dan una evolución o una mejora.
- **Impacto:** El jugador decide con información falsa.
- **Evidencia:** Lectura de los textos y script misc.ts: con «maldicion» la oferta añadida es una runa.
- **Archivos:** `src/game/run.ts:199`, `src/content/modes.ts:47`, `src/content/modes.ts:50`, `src/content/zona3/content.ts:69`, `src/content/branching.ts:135`
- **Pasos:** Pasar el ratón por las salas del mapa y leer los modificadores.
- **Resultado actual:** Texto y efecto no coinciden.
- **Resultado esperado:** Texto y efecto coinciden.
- **Causa probable:** Los textos no se revisaron al retirar equipo, cofres y bendiciones.
- **Recomendación:** Revisar los textos con el efecto real delante.
- **Dependencias:** Ninguna
- **Complejidad y fase:** S · RDA 1.0.08
- **Criterio de aceptación:** Cada texto de sala, modificador y evento describe lo que ocurre en una expedición nueva.

### RDA-UX-417

**Textos de meta y Refugio que describen sistemas retirados o futuros** · P3 · 🟡 PARCIAL · Error confirmado · categoría UX · sistema: Refugio y tienda · textos

- **Descripción:** «Configurador, próximamente» en habilidades; el Salón y los duelos hablan de equipo; la cuenta habla de mejoras; «Maldición persistente» promete una reliquia y da una runa; «Santuario agrietado» habla de bendiciones; Campo de las espadas y Puesto de guardia figuran como «Próximamente».
- **Impacto:** Sensación de producto sin terminar.
- **Evidencia:** Lectura de código; chk.ts confirma que Maldición añade una oferta de runa y ninguna reliquia.
- **Archivos:** `src/ui/screens.ts:144`, `src/ui/screens.ts:315`, `src/ui/screens.ts:347`, `src/content/modes.ts:50`, `src/ui/settlement.ts:31`, `src/ui/settlement.ts:39`
- **Pasos:** Recorrer el Asentamiento y la tienda.
- **Resultado actual:** Textos desfasados.
- **Resultado esperado:** Textos fieles a la 1.0.
- **Causa probable:** Retiradas de sistemas sin repaso de textos.
- **Recomendación:** Corregir textos y ocultar los dos edificios bloqueados o presentarlos como decorado.
- **Dependencias:** Ninguna
- **Complejidad y fase:** S · RDA 1.0.08
- **Criterio de aceptación:** Ningún texto visible cita sistemas inexistentes ni «Próximamente».

### RDA-ART-523

**Flecos de arte: objetivos de jefe, estados de herido y símbolos del sistema** · P3 · 🟡 PARCIAL · Carencia artística · categoría ART · sistema: Arte

- **Descripción:** Dibujados por código: sello, eco del lamento, raíz madre, puesto de caza y los objetivos de zonas 3 y 4. La Reina no tiene dibujo de herida. Quedan 97 símbolos emoji distintos sin equivalente en `EMOJI_ICON`, parte en herramientas internas y sistemas antiguos.
- **Impacto:** Detalles inconsistentes con la directiva artística.
- **Evidencia:** ENEMY_LOOK, SHEETS y emoji.py (230 apariciones en src, sin filtrar pantallas inalcanzables).
- **Archivos:** `src/render/sprites.ts:127`, `src/ui/gameicons.ts:13`
- **Pasos:** Combatir contra el Prior o abrir paneles con símbolos.
- **Resultado actual:** Marcadores por código y emojis.
- **Resultado esperado:** Arte del proyecto.
- **Causa probable:** Cobertura incompleta.
- **Recomendación:** Resolver junto a RDA-ART-500 y RDA-ART-501; revisar emojis solo en pantallas alcanzables.
- **Dependencias:** RDA-ART-500, RDA-ART-501
- **Complejidad y fase:** M · RDA 1.0.10
- **Criterio de aceptación:** Sin emojis del sistema en pantallas de producción.

### RDA-CONT-110

**El Abismo tiene menos variedad que las demás zonas** · P3 · 🟡 PARCIAL · Problema de diseño · categoría CONT · sistema: Zonas

- **Descripción:** Seis enemigos comunes frente a 11, 9 y 8 en las zonas anteriores, con igual o mayor número de combates por ruta.
- **Impacto:** Encuentros repetidos en el tramo final.
- **Evidencia:** Catálogo y 60 combates generados por casilla: Ojo en 296 y Larva en 253 de 360.
- **Archivos:** `src/content/zona4/enemies.ts:1`
- **Pasos:** Generar combates de Z4.
- **Resultado actual:** Repetición alta.
- **Resultado esperado:** Aceptable si el director lo asume.
- **Causa probable:** Catálogo menor.
- **Recomendación:** No ampliar antes de 1.0; variar combinaciones y tamaños con lo existente.
- **Dependencias:** Ninguna
- **Complejidad y fase:** S · RDA 1.0.10
- **Criterio de aceptación:** Decisión registrada.

### RDA-ART-210

**Resolución desigual entre héroes y evoluciones sin ilustración propia** · P3 · 🟠 PROVISIONAL · Carencia artística · categoría ART · sistema: Arte de héroes

- **Descripción:** Zorro (celdas de 128 px) y Arquero (64 px) usan hojas de otra escala que los seis héroes de rejilla (352×208). De 24 evoluciones, 21 reutilizan el icono de una habilidad; solo las tres del Arquero tienen ilustración.
- **Impacto:** Falta de unidad visual entre los ocho héroes y en el momento más importante de la progresión.
- **Evidencia:** Revisión estática de los PNG y de EVOLUTION_ART. Los 72 iconos de habilidad y los 90 de runa existen y son únicos.
- **Archivos:** `src/render/board.ts:211`, `src/render/board.ts:216`, `src/ui/evolutionMasterCard.ts:9`
- **Pasos:** Comparar los recursos.
- **Resultado actual:** Tres escalas distintas.
- **Resultado esperado:** Una escala común.
- **Causa probable:** Recursos de épocas distintas.
- **Recomendación:** Priorizar Arquero y Zorro; después, las evoluciones.
- **Dependencias:** Originales del director
- **Complejidad y fase:** XL · RDA 1.0.11
- **Criterio de aceptación:** Ocho héroes a la misma escala; 24 ilustraciones.

### RDA-UX-610

**Textos de 9 y 10 px en el asentamiento y los modificadores** · P3 · 🟡 PARCIAL · Error confirmado · categoría UX · sistema: Interfaz

- **Descripción:** El subtítulo del asentamiento, la barra de maestría y los puntos de riesgo usan 9-10 px, y en combate hay textos de 8-9 px. Hay 53 reglas CSS con 9 o 10 px.
- **Impacto:** Legibilidad.
- **Evidencia:** Medición en navegador a las cuatro resoluciones (tour.cjs y res.cjs).
- **Archivos:** `src/ui/style.css`
- **Pasos:** Medir el tamaño de fuente calculado.
- **Resultado actual:** 8-10 px.
- **Resultado esperado:** 12 px como mínimo.
- **Causa probable:** Estilos anteriores.
- **Recomendación:** Subir el mínimo al migrar cada pantalla.
- **Dependencias:** RDA-ART-602
- **Complejidad y fase:** S · RDA 1.0.13
- **Criterio de aceptación:** Ningún texto visible por debajo de 12 px.

### RDA-UX-108

**Previsiones con lagunas: charcos ignorados, cifras dispares y críticos revelados** · P3 · 🟡 PARCIAL · Error confirmado · categoría UX · sistema: Previsualización

- **Descripción:** 1) El camino previsto no corta en los charcos visibles que detienen al héroe. 2) El número sobre el tablero no cuenta críticos ni reliquias, mientras que el globo sí. 3) El globo simula con el azar real, así que revela si el golpe será crítico.
- **Impacto:** Movimientos perdidos en charcos y posibilidad de elegir el orden de acciones según el crítico.
- **Evidencia:** Fuzzer: 5 desajustes por charco en unos 31.000 movimientos. Los 192 por cepo son intencionales (el cepo rival está oculto). Sin reliquias, Lanza y Fusión coinciden con el daño real (±1) en el 95 % y 98 % de los casos. El punto 3 es revisión estática.
- **Archivos:** `src/core/combat/engine.ts:1028`, `src/render/board.ts:1191`, `src/core/combat/drum.ts:386`
- **Pasos:** Trazar un camino que cruce un charco.
- **Resultado actual:** El camino se dibuja completo.
- **Resultado esperado:** Se corta en el charco.
- **Causa probable:** movePreview no consulta puddles; forecast clona también el azar.
- **Recomendación:** Cortar en charcos y simular con un azar neutro.
- **Dependencias:** Ninguna
- **Complejidad y fase:** S · RDA 1.0.14
- **Criterio de aceptación:** Fuzzer sin desajustes salvo cepos ocultos.

### RDA-UX-609

**En solitario el héroe siempre se llama «Héroe»** · P3 · 🟡 PARCIAL · Mejora opcional · categoría UX · sistema: Interfaz

- **Descripción:** El nombre solo se puede cambiar en Multijugador. De los ocho héroes solo Varkhan tiene nombre propio; el resto se llama como su clase.
- **Impacto:** Resta identidad al personaje.
- **Evidencia:** Navegador.
- **Archivos:** `src/ui/screens.ts`
- **Pasos:** Jugar en solitario.
- **Resultado actual:** «Héroe» sobre el personaje.
- **Resultado esperado:** Nombre del perfil o del personaje.
- **Causa probable:** Campo solo presente en la sala.
- **Recomendación:** Usar el nombre del héroe o del perfil. Los nombres propios los decide el director.
- **Dependencias:** —
- **Complejidad y fase:** XS · RDA 1.0.14
- **Criterio de aceptación:** El combate muestra un nombre con sentido.

### RDA-UX-611

**El primer contacto expone sistemas para veteranos** · P3 · 🟡 PARCIAL · Problema de diseño · categoría UX · sistema: Experiencia inicial

- **Descripción:** A un perfil nuevo se le ofrece el reto diario en Ascensión 3, doce lugares del asentamiento y una pantalla de modificadores antes de la primera partida.
- **Impacto:** Aumenta la confusión inicial.
- **Evidencia:** Navegador con perfil vacío.
- **Archivos:** `src/ui/settlement.ts`, `src/ui/screens.ts`
- **Pasos:** Abrir el juego por primera vez.
- **Resultado actual:** Todo disponible desde el inicio.
- **Resultado esperado:** Apertura progresiva.
- **Causa probable:** Sin orden de aparición.
- **Recomendación:** Ocultar reto diario y modificadores hasta la primera derrota o victoria.
- **Dependencias:** —
- **Complejidad y fase:** S · RDA 1.0.14
- **Criterio de aceptación:** Un perfil nuevo llega al primer combate sin pantallas que no necesita.

### RDA-BAL-111

**Los combates especiales de evento tienen cifras marcadas como provisionales** · P3 · 🟠 PROVISIONAL · Comprobación pendiente · categoría BAL · sistema: Eventos de combate

- **Descripción:** Verdugo arrepentido, Comandante, Monarca y Reflejos reutilizan enemigos con cifras que el propio código declara pendientes de equilibrio.
- **Impacto:** Dificultad desconocida.
- **Evidencia:** Comentario PROVISIONAL en eventFightUnits. No se han medido.
- **Archivos:** `src/game/run.ts:1147`
- **Pasos:** No aplica
- **Resultado actual:** Sin calibrar.
- **Resultado esperado:** Cifras validadas.
- **Causa probable:** Equilibrio aplazado.
- **Recomendación:** Incluirlos en la calibración general.
- **Dependencias:** RDA-BAL-103
- **Complejidad y fase:** S · RDA 1.0.16
- **Criterio de aceptación:** Medidos y sin la marca.

### RDA-BAL-515

**Los héroes empiezan el combate en casillas contiguas** · P3 · 🟡 PARCIAL · Comprobación pendiente · categoría BAL · sistema: Combate

- **Descripción:** La regla antigua separaba al menos 2 las casillas de inicio. Los escenarios fijan casillas contiguas en las zonas 2-4 siempre, y en 15 de 60 muestras de la Zona 1.
- **Impacto:** Puede exponer al grupo a áreas en el primer turno; no se ha medido.
- **Evidencia:** Script deploy.ts (60 muestras por zona) y prueba deploy.test.ts.
- **Archivos:** `src/game/stages.ts:306`, `tests/deploy.test.ts`
- **Pasos:** Iniciar combate con 4 jugadores en Zona 2.
- **Resultado actual:** Separación 1.
- **Resultado esperado:** Decisión explícita.
- **Causa probable:** Las casillas del escenario sustituyeron la regla.
- **Recomendación:** Confirmar intención y actualizar la prueba.
- **Dependencias:** Ninguna
- **Complejidad y fase:** XS · RDA 1.0.16
- **Criterio de aceptación:** Regla documentada y prueba acorde.

### RDA-PERF-508

**JavaScript inicial de 1,87 MB (613 kB comprimido) sin división útil** · P3 · 🟡 PARCIAL · Mejora opcional · categoría PERF · sistema: Carga

- **Descripción:** El paquete principal pesa 1 075 kB y los textos de eventos 791 kB, que index.html precarga aunque no se juegue.
- **Impacto:** Retrasa el arranque en equipos modestos.
- **Evidencia:** Salida de npm run build y `modulepreload` en dist/index.html.
- **Archivos:** `vite.config.ts`
- **Pasos:** npm run build
- **Resultado actual:** Aviso de más de 500 kB.
- **Resultado esperado:** Eventos cargados bajo demanda.
- **Causa probable:** Importación estática del catálogo.
- **Recomendación:** Cargar los eventos narrativos al crear la expedición.
- **Dependencias:** Ninguna
- **Complejidad y fase:** M · RDA 1.0.17
- **Criterio de aceptación:** La portada no descarga el catálogo narrativo.

### RDA-TEC-109

**Restos de reglas retiradas en datos y guías de combate** · P3 · 🟡 PARCIAL · Riesgo técnico · categoría TEC · sistema: Datos de combate

- **Descripción:** Las resistencias elementales están apagadas pero siguen en el catálogo; el placaje ya no existe en el motor y AGENTS.md aún pide respetarlo; salas.json está vacío.
- **Impacto:** Riesgo de diseñar o equilibrar con reglas que no se aplican.
- **Evidencia:** Revisión estática y FEATURES.resistances=false.
- **Archivos:** `src/core/tuning.ts:9`, `AGENTS.md:48`, `src/render/board.ts:434`
- **Pasos:** No aplica
- **Resultado actual:** Datos y texto sin efecto.
- **Resultado esperado:** Datos y guías acordes con el motor.
- **Causa probable:** Retirada parcial de sistemas.
- **Recomendación:** Limpiar datos y corregir la guía.
- **Dependencias:** RDA-TEC-518
- **Complejidad y fase:** S · RDA 1.0.17
- **Criterio de aceptación:** Sin referencias a reglas inactivas.

### RDA-TEC-314

**Salas retiradas que siguen en el código** · P3 · 🟡 PARCIAL · Riesgo técnico · categoría TEC · sistema: Mapa y salas

- **Descripción:** Tesoro, cofre, altar, jaula, Senda de sangre, forja de equipo, salas propias (archivo vacío) y los eventos RELIC_EVENTS, ZONA1_EVENTS y CATACOMB_EVENTS no aparecen en expediciones nuevas, pero conviven con el código activo.
- **Impacto:** Dificulta los cambios y confunde al auditar. No afecta al jugador.
- **Evidencia:** Ningún nodo de esos tipos en 20.000 mapas; lectura de sus condiciones de entrada.
- **Archivos:** `src/game/run.ts`, `src/game/rooms.ts`, `src/content/salas.json`
- **Pasos:** Generar mapas nuevos y buscar esos tipos.
- **Resultado actual:** Código sin uso en partidas nuevas.
- **Resultado esperado:** Solo queda lo que necesitan las partidas guardadas.
- **Causa probable:** Se conserva por compatibilidad con partidas antiguas.
- **Recomendación:** Decidir hasta cuándo se admiten esas partidas y retirar después.
- **Dependencias:** RDA-CONT-514; política de guardados antiguos.
- **Complejidad y fase:** M · RDA 1.0.17
- **Criterio de aceptación:** Cada sala retirada tiene escrito si se conserva o se elimina.

### RDA-TEC-517

**Herramientas y datos internos accesibles en la versión publicada** · P3 · 🟡 PARCIAL · Riesgo técnico · categoría TEC · sistema: Publicación

- **Descripción:** Se publican tres páginas de galería o prueba y varios parámetros de URL (escenario, diagnóstico, fps, local, p). El correo del creador va en claro en el paquete y el acceso a sus herramientas se decide en el cliente.
- **Impacto:** Exposición de un dato personal y de contenido futuro; el parámetro de identidad se trata en RDA-COOP-410.
- **Evidencia:** vite.config.ts, app.ts, ctx.ts y meta.ts.
- **Archivos:** `vite.config.ts`, `src/ui/app.ts:910`, `src/ui/ctx.ts:21`, `src/game/meta.ts:76`
- **Pasos:** Abrir eventos-prueba.html en la web publicada.
- **Resultado actual:** Accesibles.
- **Resultado esperado:** Solo en desarrollo.
- **Causa probable:** Comodidad de revisión.
- **Recomendación:** Excluir las páginas del build de producción, condicionar los parámetros y no incluir el correo en claro.
- **Dependencias:** Ninguna
- **Complejidad y fase:** S · RDA 1.0.17
- **Criterio de aceptación:** dist solo contiene index.html y sin correos.

### RDA-TEC-518

**README, GDD y backlog describen un juego anterior** · P3 · 🟠 PROVISIONAL · Error confirmado · categoría TEC · sistema: Documentación

- **Descripción:** README presenta Guerrero, Mago, Clérigo y Pícaro, tres zonas, equipo y pruebas antes de publicar; el GDD habla de 3 zonas × 7 salas; el backlog da las runas por eliminadas.
- **Impacto:** Quien se incorpore trabajará con premisas falsas.
- **Evidencia:** Contraste con las 8 clases jugables, 4 zonas y runas 2.0 del código.
- **Archivos:** `README.md:32`, `docs/GDD.md`, `docs/BACKLOG.md`
- **Pasos:** Leer README.
- **Resultado actual:** Desactualizado.
- **Resultado esperado:** Documentación vigente o marcada como histórica.
- **Causa probable:** No se mantuvo al sustituir sistemas.
- **Recomendación:** Reescribir README y un GDD 1.0 breve; marcar lo demás como histórico.
- **Dependencias:** Cierre de alcance
- **Complejidad y fase:** S · RDA 1.0.17
- **Criterio de aceptación:** Ninguna afirmación contradice al código.

### RDA-TEC-519

**Peso del repositorio y ramas sin limpiar** · P3 · 🟡 PARCIAL · Riesgo técnico · categoría TEC · sistema: Repositorio

- **Descripción:** El clon superficial ocupa 1,8 GB, casi todo evidencias y originales en docs/ (1,8 GB). Hay unas 88 ramas remotas, la mayoría ya integradas.
- **Impacto:** Cada compilación automática descarga todo; clonar es lento.
- **Evidencia:** git count-objects, du y git branch -r.
- **Archivos:** `docs/evidencia`, `docs/arte`
- **Pasos:** Clonar el repositorio.
- **Resultado actual:** 1,8 GB.
- **Resultado esperado:** Código y recursos de juego separados de evidencias.
- **Causa probable:** Evidencias confirmadas junto al código.
- **Recomendación:** Checkout parcial en CI, mover evidencias nuevas fuera y borrar ramas integradas con permiso.
- **Dependencias:** Autorización del director
- **Complejidad y fase:** M · RDA 1.0.17
- **Criterio de aceptación:** CI no descarga docs/arte ni docs/evidencia.

### RDA-TEC-520

**Deuda estructural: dependencias circulares, archivos muy grandes y código sin uso** · P3 · 🟡 PARCIAL · Riesgo técnico · categoría TEC · sistema: Código

- **Descripción:** 51 ciclos de importación (núcleo en run.ts), cuatro archivos de más de 2700 líneas, dos módulos sin uso (mapConnections, mapConnectionLOD) y 254 exportaciones sin uso externo. Bendiciones y modificadores antiguos solo sirven a guardados previos.
- **Impacto:** Encarece los cambios; no causa fallos observados.
- **Evidencia:** madge y knip; build y tipos limpios.
- **Archivos:** `src/game/run.ts`, `src/core/combat/engine.ts`, `src/ui/mapConnections.ts`, `src/ui/mapConnectionLOD.ts`
- **Pasos:** Ejecutar madge y knip.
- **Resultado actual:** 51 ciclos.
- **Resultado esperado:** Sin módulos muertos.
- **Causa probable:** Crecimiento por fases.
- **Recomendación:** Para 1.0, borrar solo los dos módulos muertos; no reestructurar.
- **Dependencias:** Ninguna
- **Complejidad y fase:** S · RDA 1.0.17
- **Criterio de aceptación:** knip sin archivos sin uso.

### RDA-TEC-522

**La portada depende de Google Fonts** · P3 · 🟡 PARCIAL · Riesgo técnico · categoría TEC · sistema: Interfaz

- **Descripción:** index.html pide Pixelify Sans e Inter a un servidor externo; Lora ya está alojada en el proyecto.
- **Impacto:** Aspecto distinto sin conexión a ese servidor y envío de la IP del jugador a un tercero.
- **Evidencia:** index.html.
- **Archivos:** `index.html`
- **Pasos:** Bloquear fonts.googleapis.com y abrir el juego.
- **Resultado actual:** Tipografía de respaldo (no comprobado visualmente).
- **Resultado esperado:** Fuentes locales.
- **Causa probable:** Herencia de la primera versión.
- **Recomendación:** Alojar las que sigan en uso o retirarlas.
- **Dependencias:** Ninguna
- **Complejidad y fase:** XS · RDA 1.0.17
- **Criterio de aceptación:** Sin peticiones a dominios de fuentes.

### RDA-AUD-525

**La música sigue sonando con la pestaña oculta y el volumen anula la atenuación del vídeo** · P4 · 🟡 PARCIAL · Riesgo técnico · categoría AUD · sistema: Audio

- **Descripción:** No hay gestión de visibilidad en el audio. Mover el volumen durante la introducción restablece la música atenuada.
- **Impacto:** Molestia menor.
- **Evidencia:** Lectura de sfx.ts: sin `visibilitychange`; `setMusicVolume` no consulta `ducked`.
- **Archivos:** `src/audio/sfx.ts:103`, `src/audio/sfx.ts:174`
- **Pasos:** Cambiar de pestaña con música.
- **Resultado actual:** Sigue sonando.
- **Resultado esperado:** Pausa opcional y atenuación respetada.
- **Causa probable:** Casos no contemplados.
- **Recomendación:** Respetar `ducked` y pausar al ocultar (salvo decisión contraria en cooperativo).
- **Dependencias:** Ninguna
- **Complejidad y fase:** XS · RDA 1.0.15
- **Criterio de aceptación:** Ambos casos corregidos.

### RDA-ART-524

**Recursos publicados sin referencias (alrededor de 1,1 MB)** · P4 · 🟡 PARCIAL · Mejora opcional · categoría ART · sistema: Recursos

- **Descripción:** Quedan candidatos sin uso en iso/ash, map/bridges/stones, icons, ui/art-ui-02 y otros.
- **Impacto:** Peso menor.
- **Evidencia:** activos.py busca por nombre; puede haber usos dinámicos no detectados.
- **Archivos:** `public/iso/ash`, `public/map/bridges/stones`, `public/icons`
- **Pasos:** Ejecutar el rastreador.
- **Resultado actual:** Candidatos sin uso.
- **Resultado esperado:** Solo recursos en uso.
- **Causa probable:** Restos de fases anteriores.
- **Recomendación:** Revisar uno a uno y borrar.
- **Dependencias:** Ninguna
- **Complejidad y fase:** S · RDA 1.0.17
- **Criterio de aceptación:** Lista revisada.

### RDA-TEC-212

**Contenido 1.0 inaccesible dentro del código activo** · P4 · 🔵 POSTERIOR A 1.0 · Riesgo técnico · categoría TEC · sistema: Deuda técnica

- **Descripción:** Bendiciones de clase, BOON_MODS, catálogo de 14 habilidades por clase, runas 1.0 y cuatro clases ocultas solo sirven a partidas antiguas. Hay comentarios obsoletos («27 runas», «sin evoluciones definitivas») y el elemento sombra declarado en las s2 se sobrescribe a undefined.
- **Impacto:** Dificulta saber qué está vigente; ya ha causado RDA-CONT-211.
- **Evidencia:** Revisión estática y script de etiquetas.
- **Archivos:** `src/core/boonmods.ts:1`, `src/content/spellCatalog.ts:1`, `src/core/classes/classes.ts:41`, `src/core/runes2.ts:1`
- **Pasos:** —
- **Resultado actual:** —
- **Resultado esperado:** Separar lo heredado de lo vigente.
- **Causa probable:** Migraciones retrocompatibles.
- **Recomendación:** Aislarlo después de 1.0, sin romper guardados.
- **Dependencias:** —
- **Complejidad y fase:** L · RDA 1.0.17
- **Criterio de aceptación:** Los catálogos vigentes no importan contenido 1.0.

### RDA-TEC-521

**Seis avisos de seguridad en dependencias de desarrollo** · P4 · 🟡 PARCIAL · Riesgo técnico · categoría TEC · sistema: Dependencias

- **Descripción:** npm audit: 0 en producción; 3 críticos y 3 moderados en la cadena de Vitest y Vite.
- **Impacto:** No llegan al jugador; afectan al equipo de desarrollo.
- **Evidencia:** npm audit y npm audit --omit=dev.
- **Archivos:** `package.json`
- **Pasos:** npm audit
- **Resultado actual:** 6 avisos.
- **Resultado esperado:** 0 o aceptados.
- **Causa probable:** Vitest 2.
- **Recomendación:** Actualizar Vitest de versión mayor tras dejar la suite verde.
- **Dependencias:** RDA-TEC-505
- **Complejidad y fase:** S · RDA 1.0.17
- **Criterio de aceptación:** npm audit sin críticos.

### RDA-BUG-112

**«Intercambio dimensional» puede dejar dos unidades en la misma casilla** · P2 · 🟢 RESUELTO · Error confirmado · categoría BUG · sistema: Habilidades · Tejedora de Esferas

**RDA 1.0.05 · `4abb59b`** Se rechaza el intercambio con una esfera pisada por otra unidad. Semillas 75, 10019 y 10075 sin casillas compartidas.

- **Descripción:** Las esferas pueden compartir casilla con una unidad. Al intercambiarse con una de ellas, la Tejedora ocupa esa casilla sin comprobar si está libre.
- **Impacto:** Dos unidades superpuestas: los golpes a esa casilla y el dibujo se vuelven ambiguos hasta que una se mueve. No bloquea el combate.
- **Evidencia:** Fuzzer con semillas 75, 10019 y 10075: en las tres, la primera superposición aparece justo después de `o2_intercambio`. El código anterior a esta fase también lo hace (semilla 75).
- **Archivos:** `src/core/combat/astral.ts:286`, `src/core/combat/astral.ts:332`
- **Pasos:** 1) Colocar una esfera en una casilla. 2) Que otra unidad entre en ella. 3) Lanzar Intercambio dimensional sobre esa esfera.
- **Resultado actual:** Las dos unidades quedan en la misma casilla.
- **Resultado esperado:** El lanzamiento se rechaza con un motivo, o la unidad cambia también de sitio.
- **Causa probable:** La validación solo comprueba que haya una esfera propia.
- **Recomendación:** Rechazar el lanzamiento si la casilla está ocupada.
- **Dependencias:** Ninguna
- **Complejidad y fase:** XS · RDA 1.0.05
- **Criterio de aceptación:** Fuzzer sin unidades superpuestas.

### RDA-SAVE-419

**Terminar un duelo o el laboratorio borraba la expedición, y jugar en línea la sustituía** · P2 · 🟢 RESUELTO · Error confirmado · categoría SAVE · sistema: Guardado

- **Descripción:** Al terminar un duelo o salir del laboratorio se borraba la única copia local, aunque fuese de otra partida. Una sala en línea escribía sobre esa misma copia.
- **Impacto:** Pérdida de la expedición en solitario sin aviso. Se incluyó en la fase porque quitar la caducidad no servía de nada mientras otro modo pudiera borrar la partida.
- **Evidencia:** Lectura de `Session.backToLobby` y de `snapshot.ts`; pruebas nuevas en `tests/rda102Guardados.test.ts`.
- **Archivos:** `src/game/session.ts`, `src/game/snapshot.ts`
- **Pasos:** 1) Dejar una expedición a medias. 2) Abrir y cerrar el laboratorio, o crear una sala en línea.
- **Resultado actual:** La expedición desaparecía.
- **Resultado esperado:** La expedición sigue ahí.
- **Causa probable:** Una sola clave para todos los modos y borrado sin comprobar cuál terminaba.
- **Recomendación:** Claves separadas y borrado solo de la que corresponde.
- **Dependencias:** RDA-SAVE-402
- **Complejidad y fase:** XS · RDA 1.0.02
- **Criterio de aceptación:** Ningún otro modo toca la expedición guardada.

### RDA-SAVE-420

**RDA 1.0.04 · `8f2e72d`** El acceso al guardado individual se reserva antes de comenzar, continuar, sustituir o abandonar. La segunda pestaña muestra un aviso y no escribe.

Diagnóstico original

**Dos pestañas en solitario se pisan la partida guardada** · P3 · 🟡 PARCIAL · Riesgo técnico · categoría SAVE · sistema: Guardado

- **Descripción:** La copia en solitario es una por navegador. Si se juega en dos pestañas a la vez, queda la última que escribe.
- **Impacto:** Caso raro. La segunda pestaña avisa antes de empezar otra expedición, pero «Continuar» en las dos abre la misma partida por duplicado.
- **Evidencia:** Lectura de código; ya ocurría antes.
- **Archivos:** `src/game/snapshot.ts`
- **Pasos:** Pulsar Continuar en dos pestañas y avanzar en ambas.
- **Resultado actual:** Gana la última que guarda.
- **Resultado esperado:** Aviso de que la partida está abierta en otra pestaña.
- **Causa probable:** Sin marca de propiedad de la copia.
- **Recomendación:** Marca de pestaña activa al reanudar.
- **Dependencias:** Ninguna
- **Complejidad y fase:** S · RDA 1.0.04
- **Criterio de aceptación:** La segunda pestaña avisa y no escribe.
