# 08 · Arte, interfaz, experiencia y audio

RDA 1.0.01 · SHA auditado `03366be`. La parte visual se comprobó **en navegador** (Chromium) a 1280×720, 1366×768, 1920×1080 y 2560×1440. El audio solo se analizó por código y medición: **no se ha escuchado**.

**Conclusión.** Escenarios, mapas, ilustraciones, runas y reliquias están a nivel de publicación. Lo que delata que el juego no está terminado son tres cosas: los enemigos de las zonas 3 y 4 son siluetas, la mitad de las pantallas conserva la interfaz anterior y todos los efectos de sonido son tonos sintetizados.

| Área | Estado | Incidencias |
| --- | --- | --- |
| Escenarios, mapas, ilustraciones de héroe | 🟢 COMPLETO | — |
| Iconos de runas, reliquias, hechizos y evoluciones | 🟢 COMPLETO | RDA-ART-210 |
| Enemigos de las zonas 3 y 4 | 🟠 PROVISIONAL | RDA-ART-500, RDA-ART-501 |
| Sprites de terceros | 🟠 PROVISIONAL | RDA-ART-502 |
| Interfaz de combate, selección y recompensas | 🟢 COMPLETO | — |
| Asentamiento, descanso, forja, tienda, eventos y final | 🟡 PARCIAL | RDA-ART-602 |
| Escala a 2560×1440 | 🟡 PARCIAL | RDA-UX-600 |
| Experiencia del jugador nuevo | 🟡 PARCIAL | RDA-UX-601, 605, 607, 611 |
| Audio | 🟠 PROVISIONAL | RDA-AUD-503, 509, 510, 512 |

## Interfaz por pantalla

| Pantalla | Familia | Estado | Observación |
| --- | --- | --- | --- |
| Portada, Ajustes, Cuenta | Ornamental | 🟢 | Ajustes tiene muy pocas opciones (RDA-UX-608) |
| Selección de héroe | Ornamental | 🟡 | Excelente a 1080p; diminuta a 1440p (RDA-UX-600) |
| Asentamiento y paneles | Anterior | 🟡 | Ilustración muy buena; rótulos y paneles sin migrar |
| Vídeo de entrada | Fotorrealista | 🟠 | Rompe el estilo (RDA-ART-603) |
| Mapa de ruta | Ornamental | 🟢 | Se lee bien; los nodos lejanos salen cortados hasta desplazar el mapa, que es lo normal |
| Combate | Ornamental | 🟢 | Claro; hay textos de 8-9 px (RDA-UX-610) y los avisos tapan la intención enemiga (RDA-UX-606) |
| Recompensas de runa, reliquia y evolución | Ornamental | 🟢 | En las ofertas vistas, las tres tarjetas tienen la misma geometría; no se probaron textos extremos |
| Tienda | Anterior | 🟡 | Funciona; hay que desplazarse para ver todo |
| Descanso | Anterior | 🔴 | Texto sobre la ilustración y Continuar fuera de vista (RDA-UX-604) |
| Forja | Anterior | 🟠 | Anuncia acciones retiradas (RDA-BAL-308, RDA-UX-312) |
| Eventos de la Zona 1 | Mixta | 🟢 | Ilustración a pantalla completa; título con la tipografía antigua |
| Eventos de las zonas 2 a 4 | Anterior | 🟠 | Fondo genérico e icono ampliado (RDA-ART-513) |
| Victoria y derrota | Anterior | 🟡 | Avisos sobre el título (RDA-UX-606); no explican la derrota (RDA-UX-607) |

## La partida de un jugador nuevo

| Pregunta | Respuesta observada |
| --- | --- |
| ¿Sabe qué hacer? | Sí hasta el combate: el tutorial y la portada son claros. Antes de la primera partida se le enseñan sistemas que no necesita (RDA-UX-611) |
| ¿Entiende sus habilidades? | En general sí, con descripciones y previsión. Varias carecen de cifras (RDA-UX-208) |
| ¿Puede pensar con calma? | **No.** El turno se acaba a los 60 s también en solitario (RDA-UX-601) |
| ¿Entiende los eventos? | Sí, salvo las opciones apagadas sin motivo (RDA-UX-605) |
| ¿Sabe por qué pierde? | No (RDA-UX-607) |
| ¿Tiene ganas de repetir? | El ciclo funciona: derrota, Ecos y otra partida en dos pulsaciones. Lo frena la dificultad en solitario (RDA-BAL-103) |

## Inventario de recursos artísticos

| Familia | Estado | Cobertura | Incidencias |
| --- | --- | --- | --- |
| Enemigos Zona 1 | 🟢 COMPLETO | 15 de 15 con hoja; faltan dos objetivos de jefe | RDA-ART-523 |
| Enemigos Zona 2 | 🟡 PARCIAL | 13 de 13 con hoja; ent y tejedora son ajenas | RDA-ART-502 |
| Enemigos Zona 3 | 🟠 PROVISIONAL | 0 de 12 | RDA-ART-500 |
| Enemigos Zona 4 | 🟠 PROVISIONAL | 2 de 10, ambas ajenas | RDA-ART-501, RDA-ART-502 |
| Héroes en el tablero | 🟡 PARCIAL | 8 de 8, en formatos distintos | RDA-ART-502, RDA-ART-504 |
| Ilustración y retrato de héroe | 🟢 COMPLETO | 8 de 8; la del Bárbaro no coincide con el tablero | RDA-ART-504 |
| Iconos de hechizo | 🟢 COMPLETO | 73 de 74 | — |
| Runas, reliquias y evoluciones | 🟢 COMPLETO | 90, 112 y 24, sin faltas | — |
| Efectos de combate | 🟢 COMPLETO | 64 láminas, sin faltas | — |
| Escenarios de combate | 🟢 COMPLETO | 20, cinco por zona | — |
| Mapas de ruta | 🟢 COMPLETO | Las cuatro zonas | — |
| Eventos de Catacumbas | 🟢 COMPLETO | 55 de 56 con escena | RDA-ART-513 |
| Eventos zonales 2 a 4, comunes, especiales y ramificados | 🟠 PROVISIONAL | Icono o figura de personaje | RDA-ART-513 |
| Personajes del Refugio y mercader | 🟢 COMPLETO | Custodio, Darel, Irena, Kael, Odran, Romi y mercader | — |

### Valoración visual

Se revisaron hojas de contacto de enemigos, héroes, hechizos, runas, reliquias e ilustraciones.

- **Coherente:** reliquias, runas e iconos de hechizo comparten lenguaje y se distinguen bien por clase y rareza. Los enemigos de las zonas 1 y 2 funcionan como conjunto.
- **Desentona:** el Arquero del tablero (magenta y turquesa, 64 px) no se parece a su ilustración de cazador encapuchado. El devorador es un demonio rojo saturado y la larva un ciempiés visto desde arriba. La tejedora y el ent también delatan su origen 3D.
- **Contradictorio:** Varkhan lleva hacha y brazo corrupto en el tablero; el retrato y la forma de Avatar muestran a otro bárbaro, con espadón.

### Enemigos sin arte propio

| Zona | Comunes | Élites | Jefes |
| --- | --- | --- | --- |
| 3 | sabueso, ceniciento, piromante, salamandra, forjador, tirador, escoria, ascua | verdugo, inquisidor | rey, fundidora |
| 4 | vacío, ojo, heraldo, guardián | centinela, mímico | devorarunas, eco |

Objetivos de combate dibujados por código: sello, eco del lamento, raíz madre, puesto de caza y los de las zonas 3 y 4.

### Originales necesarios del director

| Orden | Entrega | Cantidad | Incidencia |
| --- | --- | --- | --- |
| 1 | Jefes de las zonas 3 y 4 | 4 | RDA-ART-500, RDA-ART-501 |
| 2 | Arquero, coherente con su ilustración | 1 héroe | RDA-ART-502 |
| 3 | Élites de las zonas 3 y 4 | 4 | RDA-ART-500, RDA-ART-501 |
| 4 | Comunes de la Zona 3 | 8 | RDA-ART-500 |
| 5 | Comunes de la Zona 4, con devorador y larva | 6 | RDA-ART-501, RDA-ART-502 |
| 6 | Sustitutos de ent y tejedora | 2 | RDA-ART-502 |
| 7 | Varkhan: acciones, Avatar y retrato, según decisión | 1 héroe | RDA-ART-504 |
| 8 | Láminas de evento por tema | 10 a 12 (estimación) | RDA-ART-513 |

### Decisiones del director

1. ¿Los otros siete héroes se publican con una sola vista en 1.0?
2. ¿Varkhan se completa, o se vuelve al Bárbaro anterior?
3. ¿Los eventos de las zonas 2 a 4 se resuelven con láminas por tema?
4. ¿Hay licencia para alguna de las cinco hojas ajenas?

### Cobertura y límites

La existencia de recursos se comprobó con un script para los catálogos indicados y por nombre para los personajes. La valoración visual es sobre láminas, no sobre el juego en movimiento. El aspecto en pantalla corresponde a la revisión en navegador. La aprobación artística es del director.

## Audio

| Apartado | Estado | Resumen | Incidencias |
| --- | --- | --- | --- |
| Música: reproducción, fundido y nivel | 🟢 COMPLETO | 11 pistas, fundido de 1,2 s, sonoridad homogénea | RDA-AUD-525 |
| Música: reparto por situación | 🟡 PARCIAL | Jefes, zonas y finales comparten listas | RDA-AUD-512 |
| Música: procedencia | ⚪ NO VERIFICADO | Sin autor ni licencia en el repositorio | RDA-AUD-503 |
| Efectos de combate | 🟠 PROVISIONAL | Todos sintetizados, sin muestras | RDA-AUD-509 |
| Cobertura de efectos | 🟡 PARCIAL | Recompensas y muchos estados sin señal | RDA-AUD-510 |
| Ambientes | ⚫ AUSENTE | No hay | RDA-AUD-512 |
| Controles | 🟡 PARCIAL | El volumen solo afecta a la música | RDA-UX-511 |

### Música

Duración de 187 s (menú) a 359 s. Sonoridad de −16,8 a −18,4 LUFS y picos por debajo de −1,7 dBTP: niveles coherentes y sin saturación.

| Situación | Pistas | Observación |
| --- | --- | --- |
| Mapa, zonas 1 y 2 | Ruta nocturna, bosque nocturno | Misma pareja |
| Mapa, zonas 3 y 4 | Isla volcánica, bosque ácido | Misma pareja |
| Combate, todas las zonas | Combate, isla volcánica, bosque ácido | No distingue zona |
| Jefe, los ocho | Jefe, combate | Si ya suena «combate», continúa |
| Victoria y derrota | Final, descanso | No distingue resultado |

### Efectos

| Grupo | Situación |
| --- | --- |
| Lanzar hechizos | Un tono común; excepciones: Tambor del Pistolero y mutaciones del Bárbaro |
| Daño, crítico, cura, escudo, muerte | Tono propio |
| Movimiento, invocación, fase, entrada de jefe, explosión, trampa, teletransporte | Tono propio |
| Almas, detonación, empuje, estados, resurrección, división, furia, resistencias | Sin sonido |
| Reliquia, runa, hechizo, evolución, nivel, descanso, forja, santuario | Clic genérico o nada |
| Mercader | Clic; la tienda antigua suena a moneda aunque la compra falle |

### Controles

El silencio, el volumen y sus preferencias se guardan, y el control está disponible también en combate. Ajustes lo rotula «Música y efectos», pero no cambia los efectos. El desbloqueo de audio con la primera pulsación está implementado.

### Trabajo ya empezado

La rama `feature/audio-demo-01` contiene la capa de muestras, un manifiesto con los huecos vacíos y un importador. No incluye sonidos. Es la base razonable para cerrar RDA-AUD-509 sin abrir otro sistema.

### Cobertura y límites

Análisis del código, metadatos y medición de sonoridad. **No se ha escuchado ningún sonido**: calidad, bucles, mezcla y desbloqueo real en navegador quedan ⚪ NO VERIFICADO.

## Evidencias

En `docs/evidencia/RDA_1_0_01/capturas/`: `zonas_z1_z3.jpg`, `zona4_y_final.jpg`, `selector_2560_vs_1366.jpg`, `mapa_y_combate_resoluciones.jpg`, `descanso_derrota_forja_evento.jpg` y `cooperativo_pestanas.jpg`. Son capturas del juego actual, no propuestas de arte.
