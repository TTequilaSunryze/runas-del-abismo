# Auditoría de runas exclusivas

Este informe conserva la fotografía de la versión auditada. La [fase 11.1](FASE_11_1_RUNAS_ZORRO_ARQUITECTO.md) documenta los cambios posteriores en Hechicera y Arquitecto.

Base auditada: `c9a3525`, revisión con los ocho kits 2.0. El catálogo contiene 72 IDs exclusivos, nueve por clase y tres por cada una de sus 24 habilidades iniciales.

La conversación [Auditoría del juego](chatgpt-conversation://6b0c2e00-a198-83ed-8409-344daf450ade) conserva el diseño de las nueve runas de la Hechicera y la identidad de las ocho clases. La lectura completa devuelve cinco turnos y carece de páginas anteriores. Para las otras 63 runas, las tablas registran la implementación y los límites observados. Su conformidad con el diseño aprobado queda pendiente de los siete documentos originales. Las notas de las fases [7](FASE_7_ACECHADOR.md) y [8](FASE_8_BARBARO.md) respaldan detalles puntuales.

La oferta 2.0 filtra por clase, habilidad permanente compatible, visibilidad y runa instalada. La primera opción se reserva para una exclusiva si el grupo de candidatas que pasa los filtros de rareza contiene alguna. El peso 50/30/20 se usa al sortear categoría entre las candidatas. Las comunes ocupan una ranura de modificación y las raras y legendarias de cada habilidad compiten por una sola ranura de transformación. Las partidas con kit antiguo pueden carecer de las habilidades 2.0 requeridas por estas exclusivas.

Fuentes de implementación: [catálogo y resolución](../src/core/runes2.ts), [validación de ofertas](../src/game/runes2Loot.ts) y [motor de combate](../src/core/combat/engine.ts). Las cifras entre llaves en el catálogo se convierten a la escala de daño de héroes.

## Arquitecto Rúnico

[Implementación en el motor](../src/core/combat/circuits.ts).

| Habilidad | Runa y rareza | Efecto del catálogo | Parámetro o comportamiento en el motor |
| --- | --- | --- | --- |
| Inscripción rúnica | Persistencia · Común · `r2_a_persistencia` | Tus nodos duran 1 turno propio más. | `nodeTurns` = 1 (suma). |
| Inscripción rúnica | Volátil · Rara · `r2_a_volatil` | Cuando uno de tus nodos desaparece, hace {6} de daño a los enemigos pegados a él. | `nodeVolatile` = 6. |
| Inscripción rúnica | Espacial · Rara · `r2_a_espacial` | Acción auxiliar (1 PA, una vez por turno): recoloca tu nodo más cercano. | `a2_recolocar`. Es rara, por lo que Inscripción tiene dos transformaciones raras y ninguna legendaria. La operación concede la acción auxiliar Recolocar. |
| Lanza conductora | Penetración · Común · `r2_a_penetracion` | Lanza conductora ignora 2 de armadura (también en la red). | `armorIgnore` = 2. |
| Lanza conductora | Resonancia · Rara · `r2_a_resonancia` | La activación de red alcanza también a los enemigos pegados a los conductores y nodos. | `netReach` = 1. |
| Lanza conductora | Doble pulso · Legendaria · `r2_a_doblepulso` | La activación de red se repite al 50% sobre los mismos enemigos. | `netEcho` = 0.5. |
| Bastión rúnico | Refugio · Común · `r2_a_refugio` | Bastión también quita un estado negativo a cada protegido. | `cleanseOne` = 1. |
| Bastión rúnico | Protectora · Rara · `r2_a_protectora` | El primer aliado que cruza cada uno de tus conductores en la ronda recibe 4 de escudo. | `protector` = 4. Una activación por enlace y ronda. El propietario queda excluido como receptor. |
| Bastión rúnico | Fortaleza · Legendaria · `r2_a_fortaleza` | El 25% del daño que absorben tus escudos de Bastión potencia tu siguiente Lanza conductora (máx. +6). | `fortress` = 0.25. |

## Tejedora de Esferas

[Implementación en el motor](../src/core/combat/astral.ts).

| Habilidad | Runa y rareza | Efecto del catálogo | Parámetro o comportamiento en el motor |
| --- | --- | --- | --- |
| Pulso astral | Persistencia astral · Común · `r2_t_persistencia` | Las esferas de Pulso astral duran 1 turno propio más. | `orbTurns` = 1 (suma). |
| Pulso astral | Órbita · Rara · `r2_t_orbita` | La esfera aparece pegada a ti, del lado del objetivo, y te da 4 de escudo. | `orbNear` = 1. Otorga escudo únicamente si encuentra una casilla de aparición. |
| Pulso astral | Gemela · Legendaria · `r2_t_gemela` | Pulso astral genera dos esferas (en casillas distintas). | `orbTwin` = 1. Genera hasta dos. Al apuntar a una casilla libre, pulseCells devuelve una sola y Gemela solo crea una esfera. |
| Impulso cinético | Aceleración · Común · `r2_t_aceleracion` | Impulso cinético recorre 2 casillas más. | `orbTravel` = 2 (suma). |
| Impulso cinético | Rebote · Rara · `r2_t_rebote` | La esfera rebota hasta dos veces en paredes y obstáculos y recorre siempre toda su distancia. | `orbBounce` = 1. Usa el recorrido máximo con hasta dos rebotes, sujeto a colisiones y a la geometría del tablero. |
| Impulso cinético | Refracción · Legendaria · `r2_t_refraccion` | Al detenerse sin chocar, la esfera lanza dos rayos perpendiculares ({6} de daño al primer enemigo de cada lado, hasta 3 casillas). | `refract` = 1. |
| Colapso gravitatorio | Gravedad · Común · `r2_t_gravedad` | Colapso gravitatorio atrae desde 1 casilla más lejos. | `pullBonus` = 1 (suma). |
| Colapso gravitatorio | Singularidad · Rara · `r2_t_singularidad` | La esfera no se consume: atrae una casilla a tus otras esferas a 3 o menos (si chocan con ella, estallan). | `keepOrb` = 1. |
| Colapso gravitatorio | Supernova · Legendaria · `r2_t_supernova` | Tras el Colapso, tus esferas a 2 casillas o menos estallan ({12} de daño alrededor; máx. dos explosiones por enemigo). | `chainBlast` = 1. |

## Pistolero Arcano

[Implementación en el motor](../src/core/combat/drum.ts).

| Habilidad | Runa y rareza | Efecto del catálogo | Parámetro o comportamiento en el motor |
| --- | --- | --- | --- |
| Disparo arcano | Perforante · Común · `r2_p_perforante` | Disparo arcano ignora 2 de armadura más. | `armorIgnore` = 2. |
| Disparo arcano | Propulsora · Rara · `r2_p_propulsora` | Después de disparar, retrocedes una casilla si está libre. | `retreat` = 1. El motor intenta retroceder tras resolver el impacto principal. |
| Disparo arcano | Réplica · Legendaria · `r2_p_replica` | El primer disparo elemental de cada turno da un segundo impacto con el 50% del daño (sin otra bala ni otra Réplica). | `replica` = 1. Requiere daño positivo y que el objetivo sobreviva al impacto anterior. |
| Recarga alquímica | Reserva · Común · `r2_p_reserva` | El tambor tiene una ranura más. | `drumBonus` = 1 (suma). |
| Recarga alquímica | Recarga táctica · Rara · `r2_p_tactica` | Al recargar puedes sustituir una bala del tambor por la primera que elijas (también con el tambor lleno). | `tactical` = 1. |
| Recarga alquímica | Alquimia pura · Legendaria · `r2_p_pura` | La primera recarga de cada combate genera una bala más (sin pasar de la capacidad). | `pureAlchemy` = 1. |
| Fusión balística | Catalizador · Común · `r2_p_catalizador` | Las fusiones ignoran 2 de armadura. | `catalyst` = 2 (suma). |
| Fusión balística | Reacción residual · Rara · `r2_p_residual` | La fusión devuelve al tambor una de las balas consumidas (una vez por turno). | `residual` = 1. Tambor imposible tiene prioridad sobre la devolución de esta runa. |
| Fusión balística | Trifusión · Legendaria · `r2_p_trifusion` | Si las tres primeras balas son distintas, la fusión las consume y desata el Cataclismo elemental ({22} de daño en área, quema, -1 PM y propaga daño). | `trifusion` = 1. |

## Acechador de Sombras

[Implementación en el motor](../src/core/combat/shadowEchoes.ts).

| Habilidad | Runa y rareza | Efecto del catálogo | Parámetro o comportamiento en el motor |
| --- | --- | --- | --- |
| Incisión umbría | Filo oscuro · Común · `r2_s_filo` | Aumenta el alcance en una casilla. | `range` = 1. |
| Incisión umbría | Herida espectral · Rara · `r2_s_herida` | Aplica Sangrado durante dos turnos. | `echoBleed` = 2. El motor usa una carga de Sangrado de dos turnos, como recoge la nota de fase 7. |
| Incisión umbría | Doble incisión · Legendaria · `r2_s_doble` | Alcanza también la casilla detrás del objetivo. | `echoDouble` = 1. |
| Presencia ilusoria | Persistencia · Común · `r2_s_persistencia` | Las sombras duran un turno más. | `echoDuration` = 1. |
| Presencia ilusoria | Espejismo · Rara · `r2_s_espejismo` | La primera sombra del combate es un señuelo. | `echoDecoy` = 1. |
| Presencia ilusoria | Legión · Legendaria · `r2_s_legion` | Puedes mantener cuatro sombras. | `echoCapacity` = 1. |
| Hora del ocaso | Ocaso veloz · Común · `r2_s_veloz` | Ganas 1 PM si activas al menos dos sombras. | `echoSwift` = 1. |
| Hora del ocaso | Eco residual · Rara · `r2_s_residual` | Conserva vacía la primera sombra activada. | `echoResidual` = 1. |
| Hora del ocaso | Noche eterna · Legendaria · `r2_s_noche` | Conserva las sombras que no alcanzan enemigos. | `echoEternal` = 1. Conserva el ataque preparado cuando la activación no registra impactos. |

## Bárbaro Desatado

[Implementación en el motor](../src/core/combat/metamorphosis.ts).

| Habilidad | Runa y rareza | Efecto del catálogo | Parámetro o comportamiento en el motor |
| --- | --- | --- | --- |
| Desgarrar | Colmillo · Común · `r2_b_colmillo` | Ignora dos puntos adicionales de armadura. | `armorIgnore` = 2. |
| Desgarrar | Carnicería · Rara · `r2_b_carniceria` | Con Brazos, aplica Sangrado durante dos turnos. | `mutationBleed` = 2. |
| Desgarrar | Devoradora · Legendaria · `r2_b_devoradora` | El primer remate por turno genera un golpe secundario al 50%. | `mutationDevour` = 1. Necesita que quede un enemigo alineado en alcance y que el combate siga activo. |
| Embestida | Tendones reforzados · Común · `r2_b_tendones` | Aumenta el alcance en una casilla. | `range` = 1. |
| Embestida | Arrolladora · Rara · `r2_b_arrolladora` | Empuja a los enemigos alcanzados a una casilla lateral libre. | `mutationPush` = 1. |
| Embestida | Depredador · Legendaria · `r2_b_depredador` | Con Piernas, la primera Embestida que remata devuelve sus PA. | `mutationRefund` = 1. |
| Sacrificio | Sangre adaptativa · Común · `r2_b_adaptativa` | Reduce en dos PV el coste de Sacrificio. | `mutationDiscount` = 2. También reduce la mejora a nivel II de 8 a 6 PV, según la nota de fase 8. |
| Sacrificio | Regeneración corrupta · Rara · `r2_b_corrupta` | Recupera dos PV al inicio de los próximos dos turnos. | `mutationRegen` = 2. Sana al inicio de turno y renueva la duración al volver a activarse. |
| Sacrificio | Evolución aberrante · Legendaria · `r2_b_aberrante` | Permite un segundo nivel de mutación por región. | `mutationUpgrade` = 1. |

## Carcelero de Almas

[Implementación en el motor](../src/core/combat/prison.ts).

| Habilidad | Runa y rareza | Efecto del catálogo | Parámetro o comportamiento en el motor |
| --- | --- | --- | --- |
| Cadena del condenado | Cadena extendida · Común · `r2_k2_extendida` | +1 de alcance. | `range` = 1. |
| Cadena del condenado | Condena compartida · Rara · `r2_k2_compartida` | Marca también al enemigo elegible más cercano. | `tacticRare` = 1. |
| Cadena del condenado | Exorcismo · Legendaria · `r2_k2_exorcismo` | La primera Cadena permite extraer sin marca. | `tacticLegend` = 1. La extracción exige espacio y que el enemigo sea extraíble. Contra jefes se elige el tipo de alma. |
| Liberación espiritual | Esencia pura · Común · `r2_k2_pura` | +2 al efecto principal del alma. | `tacticMod` = 2. |
| Liberación espiritual | Transmutación · Rara · `r2_k2_transmutacion` | Convierte un alma en otro tipo una vez por turno. | `tacticRare` = 1. |
| Liberación espiritual | Alma gemela · Legendaria · `r2_k2_gemela` | Aplica la mitad del efecto a otro objetivo compatible. | `tacticLegend` = 1. |
| Siega espiritual | Guadaña extensa · Común · `r2_k2_extensa` | También alcanza las diagonales adyacentes. | `tacticMod` = 1. |
| Siega espiritual | Cosecha voraz · Rara · `r2_k2_voraz` | Golpea con más daño a los marcados. | `tacticRare` = 1. El extra contra un objetivo marcado equivale a heroDmg(4). |
| Siega espiritual | Procesión espectral · Legendaria · `r2_k2_procesion` | Al extraer, da 4 de escudo a aliados adyacentes. | `tacticLegend` = 1. |

## Arquero

[Implementación en el motor](../src/core/combat/ballistics.ts).

| Habilidad | Runa y rareza | Efecto del catálogo | Parámetro o comportamiento en el motor |
| --- | --- | --- | --- |
| Flecha perforante | Aerodinámica · Común · `r2_r2_aerodinamica` | +1 de alcance. | `range` = 1. |
| Flecha perforante | Inercia · Rara · `r2_r2_inercia` | Reduce la pérdida de daño entre impactos. | `tacticRare` = 1. Factores de daño del 100/85/70 % frente a 100/70/50 %. |
| Flecha perforante | Flecha infinita · Legendaria · `r2_r2_infinita` | Elimina el límite de objetivos de la trayectoria. | `tacticLegend` = 1. Tras el tercer objetivo mantiene el 35 % del daño base. La trayectoria aún termina ante un obstáculo. |
| Flecha de rebote | Rebote preciso · Común · `r2_r2_preciso` | +2 de distancia total. | `range` = 2. |
| Flecha de rebote | Doble rebote · Rara · `r2_r2_doble` | Permite chocar con una segunda superficie. | `tacticRare` = 1. |
| Flecha de rebote | Fragmentación balística · Legendaria · `r2_r2_fragmentacion` | Bifurca la flecha tras rebotar. Cada rama hace el 70%. | `tacticLegend` = 1. La bifurcación ocurre tras alcanzar el pivote. Si impacta antes, el disparo termina sin bifurcarse. |
| Línea de ejecución | Vigilancia · Común · `r2_r2_vigilancia` | +1 de longitud máxima. | `range` = 1. |
| Línea de ejecución | Cepo cinético · Rara · `r2_r2_cepo` | La interceptación reduce 2 PM. | `tacticRare` = 1. |
| Línea de ejecución | Zona prohibida · Legendaria · `r2_r2_prohibida` | La línea intercepta hasta tres enemigos diferentes. | `tacticLegend` = 1. Guarda objetivos ya interceptados y permite hasta tres distintos. |

## Hechicera Zorro

[Implementación en el motor](../src/core/combat/alchemy.ts).

| Habilidad | Aprobada | Catálogo y efecto implementado | Discrepancia |
| --- | --- | --- | --- |
| Llama espiritual | Brasa eterna, común. +1 turno de Quemadura. | Brasa eterna · Común · `r2_z2_brasa`. +1 turno de Quemadura. | Coincide. La Combustión calcula el daño pendiente a partir de turnos y cargas. |
| Llama espiritual | Fuego espectral, rara. Propagación al morir, sin recursión. | Fuego espectral · Rara · `r2_z2_espectral`. Al morir el objetivo quemado, la llama se propaga una vez. | Coincide en el efecto principal. Propaga a radio 1 por 1 turno, excluye blancos ya quemados y requiere que viva la autora. |
| Llama espiritual | Incendio espiritual, legendaria. La primera Quemadura aplicada por Llama en el turno se extiende. | Incendio espiritual · Legendaria · `r2_z2_incendio`. La primera Quemadura del turno alcanza también a enemigos adyacentes. | Coincidencia parcial. El motor gasta la activación aunque falle la Quemadura principal. El radio secundario está fijado a 1. |
| Transmutación espiritual | Esencia concentrada, común. +2 de daño al transmutar ofensivamente. | Foco alquímico · Común · `r2_z2_foco`. +1 de alcance. | Efecto distinto. El +2 existe en la ranura rara. |
| Transmutación espiritual | Dualidad espiritual, rara. Conserva una versión del estado original durante 1 turno. | Conversión amplificada · Rara · `r2_z2_amplificada`. Combustión y Ruptura causan 2 de daño adicional. | Efecto distinto. Da +2 a Combustión y Ruptura, como la común aprobada. El motor elimina el estado original. |
| Transmutación espiritual | Alquimia prohibida, legendaria. Hasta dos estados de un enemigo en el mismo lanzamiento de 2 PA. | Fragmento del eclipse · Legendaria · `r2_z2_fragmento`. Una transmutación exitosa te otorga 4 de escudo. | Efecto distinto. Transmuta un solo estado y da 4 de escudo. Falta la doble selección y su avance individual de Resonancia. |
| Paso kitsune | Velo ligero, común. +1 al alcance del teletransporte. | Paso ligero · Común · `r2_z2_ligero`. +1 de alcance. | Coincide el efecto y la rareza. Cambió el nombre. |
| Paso kitsune | Rastro ilusorio, rara. Ralentiza también a los adyacentes al origen. | Onda kitsune · Rara · `r2_z2_onda`. Aumenta a 2 el radio de la ralentización. | Efecto distinto. Amplía a 2 el radio alrededor del destino. |
| Paso kitsune | Nueve caminos, legendaria. Primer éxito al transmutar tras Paso permite mover 1 casilla gratis, una vez por turno. | Estela espiritual · Legendaria · `r2_z2_estela`. La ralentización dura dos turnos. | Efecto distinto. Alarga Ralentización a dos turnos. |
