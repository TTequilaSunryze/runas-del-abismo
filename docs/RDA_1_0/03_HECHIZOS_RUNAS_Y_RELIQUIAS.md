# 03 · Hechizos, runas y reliquias

**Actualización [RDA 1.0.05](FASE_05_RUNAS_MEJORAS_RELIQUIAS.md) · `4abb59b`.** Resueltas las trece incidencias de runas, mejoras y reliquias. El resto del documento describe la versión auditada.

**Resumen.** Las 72 habilidades activas funcionan y tienen icono propio. De las 90 runas, 72 exclusivas actúan y 6 genéricas no se pueden conseguir. Otras 7 genéricas no hacen nada en entre tres y cinco héroes (RDA-BUG-201). **Quitar el límite de runas por hechizo no crea un problema estructural**: el exceso viene de una sola runa, Sacrificio (RDA-BAL-205).

| Apartado | Estado | Evidencia y método |
|---|---|---|
| Habilidades activas | 🟢 72 de 72 con efecto | Ejecución por script |
| Iconos de habilidad | 🟢 72 propios, sin repetir | Script sobre `public/icons` |
| Mejoras de hechizo | 🔴 Certero y elementales nulas en varios héroes | RDA-BUG-202 |
| Runas exclusivas (72) | 🟢 72 de 72 con efecto medible | Script con y sin la runa |
| Runas genéricas (18) | 🔴 7 con efecto parcial, 6 inalcanzables | RDA-BUG-201, RDA-CONT-204 |
| Engarce sin límite | 🟢 sin bucles ni PA infinitos en las pruebas | `abl.ts`, `bench.ts` |
| Persistencia y orden de resolución | 🟢 | `order.ts` |
| Pruebas automatizadas de runas | 🟡 usan hechizos retirados | RDA-TEC-213 |

## Inventario de habilidades activas

Daño en escala de héroe, sin armadura ni crítico. «—» indica que el daño, si existe, es de una regla especial y aparece en el texto. No se encontraron habilidades vigentes duplicadas ni inaccesibles. `k2_pacto` no se puede usar en solitario.

| ID | Nombre | Tipo | PA | Alcance | Objetivo | Efecto (texto del juego) | Límite | Daño directo | Estado |
|---|---|---|---|---|---|---|---|---|---|
| `z2_llama` | Llama espiritual | zorro · básica | 2 | 1–5 | enemigo | Aplica Quemadura durante dos turnos. | — | 16 | 🟡 lanza bien; ignora runas y mejoras genéricas (201/202) |
| `z2_transmutacion` | Transmutación espiritual | zorro · básica | 2 | 1–5 | enemigo | Consume un estado negativo y lo transforma. | 1/turno | — | 🟢 |
| `z2_paso` | Paso kitsune | zorro · básica | 2 | 1–3 | casilla libre | Salta a una casilla libre y ralentiza a los enemigos adyacentes. | 1/turno | — | 🟢 |
| `z2_espejo` | Espejo espiritual | zorro · aprendible | 2 | 0–5 | aliado | Purifica un estado compatible y otorga 6 de escudo. | — | — | 🟢 |
| `z2_maldicion` | Maldición errante | zorro · aprendible | 2 | 1–5 | enemigo | Traslada un estado negativo a otro enemigo conservando su duración. | — | — | 🟢 |
| `z2_fuego` | Fuego ilusorio | zorro · aprendible | 3 | 1–5 | casilla | Inflige daño y quema en radio uno. | — | 16 | 🟡 lanza bien; ignora runas y mejoras genéricas (201/202) |
| `z2_fractura` | Fractura espiritual | zorro · aprendible | 3 | 1–5 | enemigo | Aplica Vulnerabilidad durante un turno. | — | 20 | 🟡 lanza bien; ignora runas y mejoras genéricas (201/202) |
| `z2_danza` | Danza de los espíritus | zorro · aprendible | 2 | 1–3 | casilla libre | Salta y prolonga los estados compatibles de los enemigos adyacentes. | — | — | 🟢 |
| `z2_eclipse` | Eclipse espiritual | zorro · aprendible | 4 | 1–5 | casilla | Transmuta un estado en hasta tres enemigos dentro de radio dos. | — | — | 🟢 |
| `o2_pulso` | Pulso astral | esferas · básica | 2 | 1–5 | casilla | 16 de daño y una esfera libre junto al objetivo (o en la casilla, si está vacía). Máx. 3 esferas · 3 turnos. | — | 16 | 🟢 |
| `o2_impulso` | Impulso cinético | esferas · básica | 2 | 1–6 | casilla | Elige una casilla alineada con una esfera tuya: avanza hasta 4 casillas y atraviesa enemigos (12 a cada uno). Si choca con otra esfera tuya, estallan. | — | — | 🟢 |
| `o2_colapso` | Colapso gravitatorio | esferas · básica | 2 | 1–5 | casilla | Consume una esfera: atrae 1 casilla a los enemigos a 2 o menos y hace 16 de daño alrededor. | — | — | 🟢 |
| `o2_rebote` | Rebote astral | esferas · aprendible | 2 | 1–8 | casilla | Lanza una esfera en diagonal: 6 casillas, hasta 2 rebotes en paredes y obstáculos (12 a cada enemigo atravesado). | espera 1 | — | 🟢 |
| `o2_singularidad` | Singularidad | esferas · aprendible | 3 | 2–5 | casilla | Pozo gravitatorio: enemigos y esferas tuyas a 3 o menos se acercan 1 casilla (las esferas pueden chocar). 10 a los enemigos pegados al centro. | espera 2 | — | 🟢 |
| `o2_intercambio` | Intercambio dimensional | esferas · aprendible | 2 | 1–6 | casilla | Cambias tu posición con una de tus esferas. | espera 1 | — | 🟢 |
| `o2_fragmentacion` | Fragmentación | esferas · aprendible | 3 | 1–6 | casilla | Consume una esfera: 4 fragmentos en cruz golpean al primer enemigo de cada lado (14, hasta 4 casillas). | espera 1 | — | 🟢 |
| `o2_orbita` | Órbita letal | esferas · aprendible | 2 | 0 | uno mismo | Tu esfera más cercana (o una nueva) te orbita y te sigue. Al empezar tu turno: 12 a los enemigos pegados a ti. | 1/turno | — | 🟢 |
| `o2_supernova` | Supernova | esferas · aprendible | 4 | 0 | uno mismo | Estallan todas tus esferas: 24 en su casilla y alrededor. Máx. 2 explosiones por enemigo. | espera 2 | — | 🟢 |
| `s2_incision` | Incisión umbría | acechador · básica | 2 | 1–4 | enemigo | Ataca a un enemigo o programa el ataque en una sombra vacía. | — | 18 | 🟡 lanza bien; ignora runas y mejoras genéricas (201/202) |
| `s2_presencia` | Presencia ilusoria | acechador · básica | 1 | 1–4 | casilla | Crea una sombra vacía durante tres turnos propios. | 2/turno | — | 🟢 |
| `s2_ocaso` | Hora del ocaso | acechador · básica | 1 | 0 | uno mismo | Ejecuta y consume todas tus sombras preparadas. | 1/turno | — | 🟢 |
| `s2_reflejo` | Falso reflejo | acechador · aprendible | 2 | cualquiera | casilla | Convierte una sombra vacía en un señuelo hasta tu próximo turno. | — | — | 🟢 |
| `s2_paso` | Paso entre tinieblas | acechador · aprendible | 1 | cualquiera | casilla | Teletranspórtate a una sombra propia si su casilla está libre. | — | — | 🟢 |
| `s2_corte` | Corte del verdugo | acechador · aprendible | 3 | 1 | enemigo | Ataca cuerpo a cuerpo o programa el ataque en una sombra. | — | 28 | 🟡 lanza bien; ignora runas y mejoras genéricas (201/202) |
| `s2_lluvia` | Lluvia espectral | acechador · aprendible | 3 | 1–4 | casilla | Ataca en cruz o programa el ataque en una sombra. | — | 16 | 🟡 lanza bien; ignora runas y mejoras genéricas (201/202) |
| `s2_errante` | Sombra errante | acechador · aprendible | 1 | 1–3 | casilla | Mueve una sombra hasta tres casillas y desplaza su zona preparada. | — | — | 🟢 |
| `s2_sentencia` | Sentencia nocturna | acechador · aprendible | 3 | 1–4 | enemigo | Ataca y marca al enemigo. Tu siguiente ataque almacenado que lo alcance consume la marca: +12 de daño. | — | 20 | 🟡 lanza bien; ignora runas y mejoras genéricas (201/202) |
| `k2_cadena` | Cadena del condenado | carcelero · básica | 2 | 1–4 | enemigo | Marca al enemigo. Una segunda Cadena extrae el alma si hay espacio. | 2/turno | 16 | 🟡 lanza bien; ignora runas y mejoras genéricas (201/202) |
| `k2_liberacion` | Liberación espiritual | carcelero · básica | 2 | 0–5 | casilla | Consume el alma elegida para curar, dañar o proteger. | — | — | 🟢 |
| `k2_siega` | Siega espiritual | carcelero · básica | 3 | 1 | enemigo | Extrae el alma de un enemigo marcado. | 1/turno | 18 | 🟡 lanza bien; ignora runas y mejoras genéricas (201/202) |
| `k2_pacto` | Pacto del guardián | carcelero · aprendible | 2 | 1–5 | aliado | Consume un alma protectora y transfiere el 40% del daño del aliado durante una ronda. | — | — | 🟡 sin uso en solitario (RDA-BAL-206) |
| `k2_guadana` | Guadaña de los condenados | carcelero · aprendible | 3 | 1–2 | casilla | Consume un alma atormentada y golpea en un arco frontal. | — | 28 | 🟡 lanza bien; ignora runas y mejoras genéricas (201/202) |
| `k2_redencion` | Redención espiritual | carcelero · aprendible | 3 | 0–5 | casilla | Consume un alma vital, cura 8 PV y purifica un estado negativo en radio dos. | — | — | 🟢 |
| `k2_destino` | Cadenas del destino | carcelero · aprendible | 2 | 1–5 | enemigo | Vincula a dos enemigos durante una ronda para transmitir el 30% del daño directo. | — | — | 🟢 |
| `k2_prision` | Prisión eterna | carcelero · aprendible | 2 | 1–5 | enemigo | Consume un alma para quitar hasta 2 PM al próximo desplazamiento voluntario. | — | — | 🟢 |
| `k2_juicio` | Juicio del purgatorio | carcelero · aprendible | 4 | 0 | uno mismo | Consume todas las almas. Cura, daña y protege en radio dos según la composición. | — | — | 🟢 |
| `b2_desgarrar` | Desgarrar | barbaro · básica | 2 | 1 | enemigo | Ataque cuerpo a cuerpo. Las garras amplían el ataque. | — | 20 | 🟡 lanza bien; ignora runas y mejoras genéricas (201/202) |
| `b2_embestida` | Embestida | barbaro · básica | 2 | 1–3 | casilla | Avanza en línea recta e impacta al enemigo del destino. | 1/turno | 14 | 🟡 lanza bien; ignora runas y mejoras genéricas (201/202) |
| `b2_sacrificio` | Sacrificio | barbaro · básica | 1 | 0 | uno mismo | Sacrifica una parte del cuerpo (6 PV): su fractura dura todo el combate y no acaba el turno. Cada parte, una vez por combate. Las cuatro en un mismo turno devuelven 2 PA; con las cuatro despiertas Avatar del Abismo. | — | — | 🟢 |
| `b2_mandibula` | Mandíbula voraz | barbaro · aprendible | 3 | 1 | enemigo | Un impacto exitoso recupera 5 PV. | — | 24 | 🟡 lanza bien; ignora runas y mejoras genéricas (201/202) |
| `b2_salto` | Salto depredador | barbaro · aprendible | 2 | 1–3 | casilla libre | Salta a una casilla libre. Con Piernas, inflige 12 de daño al aterrizar. | — | — | 🟢 |
| `b2_espinas` | Espinas de sangre | barbaro · aprendible | 2 | 0 | uno mismo | Otorga 8 de escudo. Con Torso, el siguiente atacante sufre Sangrado. | — | — | 🟢 |
| `b2_rugido` | Rugido abisal | barbaro · aprendible | 2 | 0 | uno mismo | Provoca a enemigos cercanos. Con Torso, gana escudo por enemigo provocado. | — | — | 🟢 |
| `b2_hemorragia` | Hemorragia voluntaria | barbaro · aprendible | 1 | 0 | uno mismo | Sacrifica 5 PV. El siguiente ataque directo suma 12 de daño. | 1/turno | — | 🟢 |
| `b2_catastrofe` | Catástrofe corporal | barbaro · aprendible | 4 | 0 | uno mismo | Con dos mutaciones o más, inflige 24 de daño más 4 por región en radio 2. | — | 24 | 🟡 lanza bien; ignora runas y mejoras genéricas (201/202) |
| `a2_inscripcion` | Inscripción rúnica | arquitecto · básica | 2 | 1–4 | casilla | Coloca un nodo 3 turnos propios (máx. 4: el 5.º sustituye al más antiguo). Nodos alineados a 4 casillas o menos, sin obstáculos, se conectan. | — | — | 🟢 |
| `a2_lanza` | Lanza conductora | arquitecto · básica | 2 | 1–5 | enemigo | Sobre un enemigo: 18 de daño. Sobre un nodo tuyo: 12 a cada enemigo de su red. | — | 18 | 🟢 |
| `a2_bastion` | Bastión rúnico | arquitecto · básica | 2 | 0–4 | aliado | Sobre ti o un aliado: 8 de escudo. Sobre un nodo tuyo: 6 de escudo a cada aliado de su red. 1 por turno. | 1/turno | — | 🟢 |
| `a2_pulso` | Pulso gravitatorio | arquitecto · aprendible | 2 | 0–6 | casilla | Elige un nodo tuyo: los enemigos a 2 o menos se acercan 1 casilla (élites y jefes resisten). | espera 1 | — | 🟢 |
| `a2_sobrecarga` | Sobrecarga | arquitecto · aprendible | 3 | 0–6 | casilla | Destruye los nodos de la red elegida: cada uno estalla (24 a 1 casilla). Máx. 2 explosiones por enemigo. | espera 2 | — | 🟢 |
| `a2_transposicion` | Transposición rúnica | arquitecto · aprendible | 2 | 1–12 | casilla | Te teletransportas a un nodo propio que no tenga a nadie encima. | espera 1 | — | 🟢 |
| `a2_ciudadela` | Ciudadela | arquitecto · aprendible | 3 | 0–6 | casilla | Aliados sobre la red elegida: 10 de escudo y −2 al siguiente impacto que reciban. | espera 2 | — | 🟢 |
| `a2_sello` | Sello de inercia | arquitecto · aprendible | 2 | 0–6 | casilla | Durante una ronda, el primer enemigo que cruce la red elegida recibe 10 de daño y pierde 1 PM. | espera 1 | — | 🟢 |
| `a2_prisma` | Prisma rúnico | arquitecto · aprendible | 2 | 0–6 | casilla | Un nodo tuyo se vuelve prisma: también conecta en diagonal (misma distancia, respeta obstáculos). | 1/turno | — | 🟢 |
| `p2_disparo` | Disparo arcano | pistolero · básica | 2 | 1–6 | enemigo | Dispara la primera bala: 18 de daño y su efecto (Ígnea quema, Glacial ralentiza, Voltaica salta). Tambor vacío: disparo básico de 14. | — | 18 | 🟢 |
| `p2_recarga` | Recarga alquímica | pistolero · básica | 1 | 0 | uno mismo | Carga las dos balas que elijas al final del tambor (máximo 4) y ganas 1 PM. Una vez por turno. | 1/turno | — | 🟢 |
| `p2_fusion` | Fusión balística | pistolero · básica | 3 | 1–5 | enemigo | Consume las dos primeras balas y desata su reacción alquímica sobre el objetivo. Una vez por turno. | 1/turno | — | 🟢 |
| `p2_camara` | Cámara ardiente | pistolero · aprendible | 2 | 0 | uno mismo | Toda tu munición pasa a Ígnea. Tu siguiente fusión alcanza también a los enemigos pegados al objetivo. | espera 1 | — | 🟢 |
| `p2_giro` | Giro de tambor | pistolero · aprendible | 1 | 0 | uno mismo | La primera bala pasa al último lugar del tambor. | — | — | 🟢 |
| `p2_paso` | Paso de pólvora | pistolero · aprendible | 2 | 1–3 | casilla libre | Avanzas hasta 3 casillas en línea recta (el camino debe estar libre) y cargas una bala elegida. | espera 1 | — | 🟢 |
| `p2_ruptura` | Disparo de ruptura | pistolero · aprendible | 3 | 1–6 | enemigo | Rompe el escudo del objetivo, le hace 28 de daño y consume la primera bala (con su efecto). | espera 1 | 28 | 🟢 |
| `p2_reaccion` | Reacción alquímica | pistolero · aprendible | 2 | 1–6 | enemigo | Aplica el efecto de la primera bala al objetivo sin consumirla. | — | — | 🟢 |
| `p2_ultima` | Última palabra | pistolero · aprendible | 4 | 1–6 | enemigo | Vacía el tambor sobre el objetivo: 10 de daño por bala, cada una con su efecto. | espera 2 | — | 🟢 |
| `r2_perforante` | Flecha perforante | arquero · básica | 2 | 1–7 | casilla | Atraviesa hasta tres enemigos, con daño decreciente. | — | 20 | 🟡 lanza bien; ignora runas y mejoras genéricas (201/202) |
| `r2_rebote` | Flecha de rebote | arquero · básica | 2 | 1–8 | casilla | Selecciona una superficie y la dirección de salida. Distancia total máxima de ocho casillas. | — | 22 | 🟡 lanza bien; ignora runas y mejoras genéricas (201/202) |
| `r2_ejecucion` | Línea de ejecución | arquero · básica | 2 | 2–7 | casilla | Vigila una trayectoria e intercepta al primer enemigo que entre. | — | — | 🟡 el texto omite sus 20 de daño (RDA-UX-208) |
| `r2_parabolica` | Flecha parabólica | arquero · aprendible | 3 | 3–6 | enemigo | Alcanza al objetivo por encima de los obstáculos. | — | 24 | 🟡 lanza bien; ignora runas y mejoras genéricas (201/202) |
| `r2_anclaje` | Flecha de anclaje | arquero · aprendible | 2 | 1–6 | enemigo | Inmoviliza durante un turno si hay un obstáculo detrás del objetivo. | — | 16 | 🟡 lanza bien; ignora runas y mejoras genéricas (201/202) |
| `r2_salto` | Salto del cazador | arquero · aprendible | 2 | 1–3 | casilla libre | Salta a una casilla libre y aumenta en uno el alcance del siguiente disparo. | — | — | 🟢 |
| `r2_bifurcada` | Flecha bifurcada | arquero · aprendible | 3 | 1–6 | casilla | Elige dos direcciones. Cada enemigo solo puede recibir un disparo. | — | 16 | 🟡 lanza bien; ignora runas y mejoras genéricas (201/202) |
| `r2_arrastre` | Flecha de arrastre | arquero · aprendible | 2 | 1–6 | enemigo | Atrae al enemigo hasta dos casillas. | — | 12 | 🟡 lanza bien; ignora runas y mejoras genéricas (201/202) |
| `r2_horizonte` | Horizonte partido | arquero · aprendible | 4 | 1–10 | casilla | Atraviesa a todos los enemigos en la trayectoria hasta el primer obstáculo. | — | 28 | 🟡 lanza bien; ignora runas y mejoras genéricas (201/202) |

Hay además cinco acciones auxiliares, que no ocupan hueco: `k2_inicial`, `p2_inicial`, `p2_fantasma`, `z2_nueve_caminos` y `a2_recolocar`. Todas funcionaron al lanzarlas. Los hechizos de los kits 1.0 siguen en el código para partidas antiguas.

## Mejoras de hechizo

Cada hechizo admite hasta 3 mejoras. Potenciado, Eficiente, Presto, Lejano y Amplio funcionan donde se ofrecen; en algunos hechizos de alcance ilimitado, Lejano no aporta nada. Mejoras sin efecto entre las ofrecibles para las habilidades básicas:

| Héroe | Nulas | Cuáles |
|---|---|---|
| Varkhan | 10 de 13 | Certero y las 4 elementales, en 2 hechizos |
| Carcelero | 10 de 15 | Ídem |
| Arquero | 10 de 15 | Ídem |
| Zorro | 5 de 9 | Ídem, en 1 hechizo |
| Acechador | 4 de 8 | Las 4 elementales |
| Tejedora, Arquitecto, Pistolero | 0 | — |

## Sistema rúnico

| Aspecto | Comportamiento comprobado |
|---|---|
| Engarce | Sin límite por habilidad. Cada runa, una vez por habilidad. Dos runas que fijan el mismo campo chocan. El máximo real es 12 en una habilidad |
| Obtención | Élites, jefes, primer combate de zona, eventos, tesoros y tienda. Tres opciones, la primera siempre exclusiva si queda alguna |
| Rarezas | Común, rara y legendaria; las raras y legendarias suben con la zona |
| Desvincular | No se puede, salvo en eventos. Al sustituir una habilidad, las runas compatibles se trasladan y el resto se pierde |
| Persistencia | Se conservan tras serializar y migrar la partida |
| Orden | El orden de engarce no cambia el resultado: 1.440 combinaciones invertidas, 0 diferencias |

### Catálogo

| ID | Nombre | Rareza | Categoría | Clase · hechizo | Efecto | Estado (medido) |
|---|---|---|---|---|---|---|
| `r2_verdugo` | Verdugo | común | universal | 25 de 72 hechizos | Eliminar a un enemigo con esta habilidad recupera 1 PA (una vez por turno). | 🔴 solo actúa en esferas, arquitecto y pistolero |
| `r2_persecucion` | Persecución | común | universal | 25 de 72 hechizos | Eliminar a un enemigo con esta habilidad recupera 2 PM (una vez por turno). | 🔴 ídem |
| `r2_sacrificio` | Sacrificio | rara | universal | 25 de 72 hechizos | Cuesta 1 PA menos (mínimo 1) a cambio de 4 de vida. | 🔴 no cobra los 4 PV en 5 héroes (RDA-BUG-203) |
| `r2_ruptura` | Ruptura | rara | universal | 25 de 72 hechizos | Si rompe el escudo del objetivo, queda Vulnerable 1 turno. | 🔴 ídem |
| `r2_expansion` | Expansión | común | especializada | 1 de 72 hechizos | +1 de área. | 🟠 solo `b2_catastrofe` |
| `r2_persistencia` | Persistencia | común | especializada | 0 de 72 hechizos | Los estados que aplica duran 1 turno más. | 🟠 solo tras engarzar Brasa |
| `r2_repulsion` | Repulsión | común | especializada | 0 de 72 hechizos | Empuja 1 casilla más. | ⚫ ningún hechizo vigente la admite (RDA-CONT-204) |
| `r2_presteza` | Presteza | común | especializada | 56 de 72 hechizos | +1 de alcance máximo. | 🟢 (sin utilidad en alcances ilimitados: `s2_reflejo`, `s2_paso`) |
| `r2_penetracion` | Penetración | común | especializada | 25 de 72 hechizos | Ignora 3 de armadura. | 🔴 no actúa en zorro, carcelero ni arquero |
| `r2_balsamo` | Bálsamo | común | especializada | 0 de 72 hechizos | Cura un 35% más. | ⚫ ningún hechizo vigente la admite (RDA-CONT-204) |
| `r2_brasa` | Brasa | común | especializada | 25 de 72 hechizos | El daño pasa a ser de fuego y aplica Quemadura (2 turnos). | 🔴 ídem |
| `r2_fragmentacion` | Fragmentación | rara | especializada | 0 de 72 hechizos | El golpe salta a otro enemigo a 2 casillas al 50%. | ⚫ ningún hechizo vigente la admite (RDA-CONT-204) |
| `r2_perforacion` | Perforación | rara | especializada | 0 de 72 hechizos | El proyectil atraviesa al enemigo de detrás (70%) e ignora 2 de armadura. | ⚫ ningún hechizo vigente la admite (RDA-CONT-204) |
| `r2_reflejo` | Reflejo | rara | especializada | 1 de 72 hechizos | El escudo también da Baluarte prismático (2 turnos: devuelve parte del daño) y es un 20% mayor. | 🟠 solo `a2_bastion`; ahí funciona |
| `r2_contagio` | Contagio | rara | especializada | 25 de 72 hechizos | Al rematar, los estados negativos del objetivo saltan a los enemigos pegados. | 🔴 ídem |
| `r2_metralla` | Metralla | legendaria | especializada | 0 de 72 hechizos | El golpe rebota a 2 enemigos más (a 3 casillas) al 60%. | ⚫ ningún hechizo vigente la admite (RDA-CONT-204) |
| `r2_supernova` | Supernova | legendaria | especializada | 0 de 72 hechizos | El golpe a un objetivo estalla en un área cuadrada (radio 1) a daño completo. +1 PA. | ⚫ ningún hechizo vigente la admite (RDA-CONT-204) |
| `r2_a_persistencia` | Persistencia | común | exclusiva | arquitecto · `a2_inscripcion` | Tus nodos duran 1 turno propio más. | 🟢 |
| `r2_a_volatil` | Volátil | rara | exclusiva | arquitecto · `a2_inscripcion` | Cuando uno de tus nodos desaparece, hace 12 de daño a los enemigos pegados a él. | 🟢 |
| `r2_a_espacial` | Arquitectura viviente | legendaria | exclusiva | arquitecto · `a2_inscripcion` | Reposiciona gratuitamente hasta 2 nodos por turno. | 🟢 |
| `r2_a_penetracion` | Penetración | común | exclusiva | arquitecto · `a2_lanza` | Lanza conductora ignora 2 de armadura (también en la red). | 🟢 |
| `r2_a_resonancia` | Resonancia | rara | exclusiva | arquitecto · `a2_lanza` | La activación de red alcanza también a los enemigos pegados a los conductores y nodos. | 🟢 |
| `r2_a_doblepulso` | Doble pulso | legendaria | exclusiva | arquitecto · `a2_lanza` | La activación de red se repite al 50% sobre los mismos enemigos. | 🟢 |
| `r2_a_refugio` | Refugio | común | exclusiva | arquitecto · `a2_bastion` | Bastión también quita un estado negativo a cada protegido. | 🟢 |
| `r2_a_protectora` | Protectora | rara | exclusiva | arquitecto · `a2_bastion` | El primer aliado que cruza cada uno de tus conductores en la ronda recibe 4 de escudo. | 🟡 funciona, solo con otro aliado (RDA-BAL-206) |
| `r2_a_fortaleza` | Fortaleza | legendaria | exclusiva | arquitecto · `a2_bastion` | El 25% del daño que absorben tus escudos de Bastión potencia tu siguiente Lanza (máx. +6). | 🟢 |
| `r2_t_persistencia` | Persistencia astral | común | exclusiva | esferas · `o2_pulso` | Las esferas de Pulso astral duran 1 turno propio más. | 🟢 |
| `r2_t_orbita` | Órbita | rara | exclusiva | esferas · `o2_pulso` | La esfera aparece pegada a ti, del lado del objetivo, y te da 4 de escudo. | 🟢 |
| `r2_t_gemela` | Gemela | legendaria | exclusiva | esferas · `o2_pulso` | Pulso astral genera dos esferas (en casillas distintas). | 🟢 |
| `r2_t_aceleracion` | Aceleración | común | exclusiva | esferas · `o2_impulso` | Impulso cinético recorre 2 casillas más. | 🟢 |
| `r2_t_rebote` | Rebote | rara | exclusiva | esferas · `o2_impulso` | La esfera rebota hasta dos veces en paredes y obstáculos y recorre siempre toda su distancia. | 🟢 |
| `r2_t_refraccion` | Refracción | legendaria | exclusiva | esferas · `o2_impulso` | Si se detiene sin chocar, la esfera lanza 2 rayos perpendiculares (12 al primer enemigo de cada lado, hasta 3 casillas). | 🟢 |
| `r2_t_gravedad` | Gravedad | común | exclusiva | esferas · `o2_colapso` | Colapso gravitatorio atrae desde 1 casilla más lejos. | 🟢 |
| `r2_t_singularidad` | Singularidad | rara | exclusiva | esferas · `o2_colapso` | No consume la esfera: atrae 1 casilla a tus otras esferas a 3 o menos (si chocan con ella, estallan). | 🟢 |
| `r2_t_supernova` | Supernova | legendaria | exclusiva | esferas · `o2_colapso` | Tras el Colapso, tus esferas a 2 o menos estallan (24 alrededor · máx. 2 explosiones por enemigo). | 🟢 |
| `r2_s_filo` | Filo oscuro | común | exclusiva | acechador · `s2_incision` | Aumenta el alcance en una casilla. | 🟢 |
| `r2_s_herida` | Herida espectral | rara | exclusiva | acechador · `s2_incision` | Aplica Sangrado durante dos turnos. | 🟢 |
| `r2_s_doble` | Doble incisión | legendaria | exclusiva | acechador · `s2_incision` | Alcanza también la casilla detrás del objetivo. | 🟢 |
| `r2_s_persistencia` | Persistencia | común | exclusiva | acechador · `s2_presencia` | Las sombras duran un turno más. | 🟢 |
| `r2_s_espejismo` | Espejismo | rara | exclusiva | acechador · `s2_presencia` | La primera sombra del combate es un señuelo. | 🟢 |
| `r2_s_legion` | Legión | legendaria | exclusiva | acechador · `s2_presencia` | Puedes mantener cuatro sombras. | 🟢 |
| `r2_s_veloz` | Ocaso veloz | común | exclusiva | acechador · `s2_ocaso` | Ganas 1 PM si activas al menos dos sombras. | 🟢 |
| `r2_s_residual` | Eco residual | rara | exclusiva | acechador · `s2_ocaso` | Conserva vacía la primera sombra activada. | 🟢 |
| `r2_s_noche` | Noche eterna | legendaria | exclusiva | acechador · `s2_ocaso` | Conserva las sombras que no alcanzan enemigos. | 🟢 |
| `r2_b_colmillo` | Colmillo | común | exclusiva | barbaro · `b2_desgarrar` | Ignora dos puntos adicionales de armadura. | 🟢 |
| `r2_b_carniceria` | Carnicería | rara | exclusiva | barbaro · `b2_desgarrar` | Con Brazos, aplica Sangrado durante dos turnos. | 🟢 |
| `r2_b_devoradora` | Devoradora | legendaria | exclusiva | barbaro · `b2_desgarrar` | El primer remate por turno genera un golpe secundario al 50%. | 🟢 |
| `r2_b_tendones` | Tendones reforzados | común | exclusiva | barbaro · `b2_embestida` | Aumenta el alcance en una casilla. | 🟢 |
| `r2_b_arrolladora` | Arrolladora | rara | exclusiva | barbaro · `b2_embestida` | Empuja a los enemigos alcanzados a una casilla lateral libre. | 🟢 |
| `r2_b_depredador` | Depredador | legendaria | exclusiva | barbaro · `b2_embestida` | Con Piernas, la primera Embestida que remata devuelve sus PA. | 🟢 |
| `r2_b_adaptativa` | Sangre adaptativa | común | exclusiva | barbaro · `b2_sacrificio` | Reduce en dos PV el coste de Sacrificio. | 🟢 |
| `r2_b_corrupta` | Regeneración corrupta | rara | exclusiva | barbaro · `b2_sacrificio` | Recupera dos PV al inicio de los próximos dos turnos. | 🟢 |
| `r2_b_aberrante` | Evolución aberrante | legendaria | exclusiva | barbaro · `b2_sacrificio` | Permite un segundo nivel de mutación por región. | 🟢 |
| `r2_k2_extendida` | Cadena extendida | común | exclusiva | carcelero · `k2_cadena` | +1 de alcance. | 🟢 |
| `r2_k2_compartida` | Condena compartida | rara | exclusiva | carcelero · `k2_cadena` | Marca también al enemigo elegible más cercano. | 🟢 |
| `r2_k2_exorcismo` | Exorcismo | legendaria | exclusiva | carcelero · `k2_cadena` | La primera Cadena permite extraer sin marca. | 🟢 |
| `r2_k2_pura` | Esencia pura | común | exclusiva | carcelero · `k2_liberacion` | +2 al efecto principal del alma. | 🟢 |
| `r2_k2_transmutacion` | Transmutación | rara | exclusiva | carcelero · `k2_liberacion` | Convierte un alma en otro tipo una vez por turno. | 🟢 |
| `r2_k2_gemela` | Alma gemela | legendaria | exclusiva | carcelero · `k2_liberacion` | Aplica la mitad del efecto a otro objetivo compatible. | 🟢 |
| `r2_k2_extensa` | Guadaña extensa | común | exclusiva | carcelero · `k2_siega` | También alcanza las diagonales adyacentes. | 🟢 |
| `r2_k2_voraz` | Cosecha voraz | rara | exclusiva | carcelero · `k2_siega` | Golpea con más daño a los marcados. | 🟢 |
| `r2_k2_procesion` | Procesión espectral | legendaria | exclusiva | carcelero · `k2_siega` | Al extraer, da 4 de escudo a aliados adyacentes. | 🟡 funciona, solo con otro aliado (RDA-BAL-206) |
| `r2_r2_aerodinamica` | Aerodinámica | común | exclusiva | arquero · `r2_perforante` | +1 de alcance. | 🟢 |
| `r2_r2_inercia` | Inercia | rara | exclusiva | arquero · `r2_perforante` | Reduce la pérdida de daño entre impactos. | 🟢 |
| `r2_r2_infinita` | Flecha infinita | legendaria | exclusiva | arquero · `r2_perforante` | Elimina el límite de objetivos de la trayectoria. | 🟢 |
| `r2_r2_preciso` | Rebote preciso | común | exclusiva | arquero · `r2_rebote` | +2 de distancia total. | 🟢 |
| `r2_r2_doble` | Doble rebote | rara | exclusiva | arquero · `r2_rebote` | Permite chocar con una segunda superficie. | 🟢 |
| `r2_r2_fragmentacion` | Fragmentación balística | legendaria | exclusiva | arquero · `r2_rebote` | Bifurca la flecha tras rebotar. Cada rama hace el 70%. | 🟢 |
| `r2_r2_vigilancia` | Vigilancia | común | exclusiva | arquero · `r2_ejecucion` | +1 de longitud máxima. | 🟢 |
| `r2_r2_cepo` | Cepo cinético | rara | exclusiva | arquero · `r2_ejecucion` | La interceptación reduce 2 PM. | 🟢 |
| `r2_r2_prohibida` | Zona prohibida | legendaria | exclusiva | arquero · `r2_ejecucion` | La línea intercepta hasta tres enemigos diferentes. | 🟢 |
| `r2_z2_brasa` | Brasa eterna | común | exclusiva | zorro · `z2_llama` | +1 turno de Quemadura. | 🟢 |
| `r2_z2_espectral` | Fuego espectral | rara | exclusiva | zorro · `z2_llama` | Al morir el objetivo quemado, la llama se propaga una vez. | 🟢 |
| `r2_z2_incendio` | Incendio espiritual | legendaria | exclusiva | zorro · `z2_llama` | La primera Quemadura del turno alcanza también a enemigos adyacentes. | 🟢 |
| `r2_z2_foco` | Esencia concentrada | común | exclusiva | zorro · `z2_transmutacion` | Combustión y Ruptura infligen 2 de daño adicional. | 🟢 |
| `r2_z2_amplificada` | Dualidad espiritual | rara | exclusiva | zorro · `z2_transmutacion` | Conserva una versión del estado original por 1 turno. No puede volver a transmutarse. | 🟢 |
| `r2_z2_fragmento` | Alquimia prohibida | legendaria | exclusiva | zorro · `z2_transmutacion` | Permite transmutar hasta dos estados distintos del mismo enemigo en un lanzamiento. | 🟢 |
| `r2_z2_ligero` | Velo ligero | común | exclusiva | zorro · `z2_paso` | +1 de alcance. | 🟢 |
| `r2_z2_onda` | Rastro ilusorio | rara | exclusiva | zorro · `z2_paso` | Ralentiza también a los enemigos adyacentes a la casilla de origen. | 🟢 |
| `r2_z2_estela` | Nueve caminos | legendaria | exclusiva | zorro · `z2_paso` | La primera transmutación exitosa tras Paso kitsune da un paso gratis de 1 casilla este turno. | 🟢 |
| `r2_p_perforante` | Perforante | común | exclusiva | pistolero · `p2_disparo` | Disparo arcano ignora 2 de armadura más. | 🟢 |
| `r2_p_propulsora` | Propulsora | rara | exclusiva | pistolero · `p2_disparo` | Después de disparar, retrocedes una casilla si está libre. | 🟢 |
| `r2_p_replica` | Réplica | legendaria | exclusiva | pistolero · `p2_disparo` | Primer disparo elemental del turno: segundo impacto al 50% (sin gastar bala ni repetir Réplica). | 🟢 |
| `r2_p_reserva` | Reserva | común | exclusiva | pistolero · `p2_recarga` | El tambor tiene una ranura más. | 🟢 |
| `r2_p_tactica` | Recarga táctica | rara | exclusiva | pistolero · `p2_recarga` | Al recargar puedes sustituir una bala por la primera que elijas (también con el tambor lleno). | 🟢 |
| `r2_p_pura` | Alquimia pura | legendaria | exclusiva | pistolero · `p2_recarga` | La primera recarga de cada combate genera una bala más (sin pasar de la capacidad). | 🟢 |
| `r2_p_catalizador` | Catalizador | común | exclusiva | pistolero · `p2_fusion` | Las fusiones ignoran 2 de armadura. | 🟢 |
| `r2_p_residual` | Reacción residual | rara | exclusiva | pistolero · `p2_fusion` | La fusión devuelve al tambor una de las balas consumidas (una vez por turno). | 🟢 |
| `r2_p_trifusion` | Trifusión | legendaria | exclusiva | pistolero · `p2_fusion` | Si las 3 primeras balas son distintas, las fusiona en Cataclismo elemental: 44 en área, quema, −1 PM y propaga daño. | 🟢 |
| `r2_eco` | Eco | legendaria | especializada | 25 de 72 hechizos | Al empezar tu siguiente turno, la habilidad vuelve a golpear la misma casilla y su área al 50%. | 🔴 ídem |

### ¿Es un problema haber quitado el límite?

**No, según los datos.** Una expedición completa deja de media entre 7,4 y 9,2 runas por héroe, y la pila mayor en un hechizo fue de 5 (37 expediciones simuladas con asistencia, solo para contar botín). El bot no concentra runas a propósito. El barrido de economía del documento 05, que gana todos los combates y compra más, llega a 12-22 runas por héroe: esa acumulación no se ha medido en daño y habrá que comprobarla en RDA 1.0.05.

Un turno de 6 PA repitiendo el mismo hechizo contra un objetivo con 2 de armadura:

| Hechizo | Sin runas | Solo Sacrificio | Todas menos Sacrificio | Todas las compatibles | Sacrificio + Eficiente + Potenciado |
|---|---|---|---|---|---|
| `z2_llama` | 42 | 84 (×2,0) | 42 (×1,0) | 84 (×2,0) | 102 (×2,4) |
| `s2_corte` | 52 | 78 (×1,5) | 56 (×1,1) | 84 (×1,6) | 174 (×3,4) |
| `b2_desgarrar` | 66 | 132 (×2,0) | 72 (×1,1) | 144 (×2,2) | 150 (×2,3) |
| `a2_lanza` | 48 | 96 (×2,0) | 54 (×1,1) | 108 (×2,3) | 114 (×2,4) |
| `p2_disparo` | 48 | 88 (×1,8) | 63 (×1,3) | 109 (×2,3) | 100 (×2,1) |
| `r2_parabolica` | 44 | 66 (×1,5) | 44 (×1,0) | 66 (×1,5) | 150 (×3,4) |

- **Apilar no dispara el daño directo.** Todas las runas compatibles menos Sacrificio suman entre ×1,0 y ×1,5. Contra grupos sí pesan más las que añaden objetivos, como Doble incisión (×4,5 con todas y tres enemigos).
- **Combinando habilidades,** 8 runas multiplican el daño a un objetivo entre ×1,0 y ×2,8 según el héroe (tabla del documento 02).
- **No hay jefe en un turno.** El mejor pico con 8 runas fue 124 de daño. Los jefes tienen de base entre 115 y 120 PV (Zona 1) y 290-320 (Zona 4), más el refuerzo de la partida. El primer jefe queda cerca, pero en esa zona solo se tienen 2 o 3 runas.
- **No aparecieron PA infinitos ni relanzamientos sin fin.** El máximo observado fue de 7 lanzamientos por turno.
- **El riesgo es Sacrificio.** Dobla los lanzamientos por sí sola y en cinco héroes no cobra la vida (RDA-BUG-203).

Se recomienda mantener el engarce sin límite. Conviene corregir primero RDA-BUG-203 y ajustar después solo esa runa: mínimo de 2 PA, coste de vida mayor o un uso por turno. Al corregir RDA-BUG-201 empezarán a actuar siete runas en cinco héroes, y habrá que repetir esta medición.

## Reliquias

El catálogo vigente tiene **112 reliquias**: 50 comunes, 40 raras y 22 legendarias. Todas están implementadas y todas tienen icono propio en `public/relics/`. Cuatro no sirven en una expedición nueva y once dejan de funcionar en parte de los eventos.

| Apartado | Estado | Evidencia |
|---|---|---|
| Catálogo e iconos | 🟢 | 112 identificadores únicos y 112 archivos PNG distintos |
| Efectos de combate | 🟢 | 96 cambian el resultado al repetir la misma semilla con y sin la reliquia |
| Efectos de expedición | 🟡 | 16 comprobadas en las pruebas del repositorio (todas pasan); fallan en los eventos (RDA-BUG-305 y RDA-BUG-306) |
| Utilidad real | 🟠 | 4 sin uso posible o casi (RDA-CONT-304) y 7 dominadas por otra de su rareza (RDA-BAL-307) |
| Obtención | 🟢 | Una a elegir de tres al empezar, una de tres por élite y una legendaria fija por jefe |

**Obtención medida.** Con caminos al azar y todos los combates ganados a la fuerza, un héroe termina con 7,1 reliquias (4,3 legendarias). Si busca élites, con 13,2 (5,2 legendarias). Es dato de bot: mide lo que reparte el sistema, no lo que consigue una persona.

**Reglas comunes.** No se repiten en un mismo héroe. Son personales y dos compañeros pueden llevar la misma. Las invocaciones no las heredan. Los límites por turno y por combate se guardan con la partida.

### Hallazgos

- **Cuatro reliquias sin uso (RDA-CONT-304).** C45 paga al abrir un cofre y ya no hay cofres. C38, R33 y C41 piden veneno, y ninguna de las ocho clases ni ninguna runa vigente envenena. La única fuente propia es R11, que además exige un crítico. En 5.000 inicios, el 13 % de las ofertas incluía al menos una de las cuatro.
- **Combates lanzados por eventos (RDA-BUG-305).** L02, C11, C22, R23, C43, R37 y L21 no hacen nada al terminar uno. L02 promete durar toda la expedición y pierde las bajas de ese combate.
- **Ofertas de runas y hechizos de evento (RDA-BUG-306).** Con R38 o C47, la runa que da «El sepulturero ciego» sigue mostrando una sola opción. En una oferta de élite sí muestran cuatro.
- **Reliquias dominadas (RDA-BAL-307).** C01 da +1 de daño siempre; C02, C03, C08, C41 y C42 dan ese mismo +1 solo con una condición, siendo igual de raras. L22 sola ya incluye el +1 PA de L14 y añade PM, vida y daño. L19 da +6 con los 60 de vida iniciales, frente al +4 de L01.
- **Reliquias que dependen de la clase.** Quemadura, ralentización, escudo o cura de hechizo no existen en todas las clases y las ofertas no lo tienen en cuenta. Afecta a C39, C40, C42, R17 y R22, aunque algunas runas y otras reliquias pueden aportar esos efectos.
- **Posibles excesos, sin medir (⚪).** L20 ahorra el coste completo de un hechizo cada turno, L18 regala un turno de cada cinco y L16 devuelve 2 PA por baja. Falta comprobar con partidas reales si desequilibran.

### Comunes

| ID | Nombre | Efecto | Condición o límite | Archivo | Verificada | Se obtiene en | Icono | Cooperativo | Veredicto |
|---|---|---|---|---|---|---|---|---|---|
| C01 | Colmillo de lobo | +1 de daño directo. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C02 | Garra de hierro | +1 de daño directo a enemigos adyacentes. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 Dominada por C01 (307) |
| C03 | Ojo del vigía | +1 de daño directo a enemigos a 4+ casillas. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 Dominada por C01 (307) |
| C04 | Daga mellada | +3 de daño en tu primer ataque. | Cada combate | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C05 | Piedra del verdugo | +2 de daño directo a enemigos bajo el 25% de vida. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C06 | Cuerno de guerra | +2 de daño en el siguiente ataque tras eliminar a un enemigo. | Eliminación propia | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C07 | Fragmento de obsidiana | +2 de daño en tu primer ataque del tercer turno. | Cada combate | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C08 | Espina del gigante | +1 de daño directo a élites y jefes. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 Dominada por C01 (307) |
| C09 | Trébol marchito | +5% de probabilidad crítica. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C10 | Colmillo afilado | +2 de daño en los críticos. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C11 | Moneda de la fortuna | +3 de oro por crítico. | Máx. 9 de oro por combate | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟡 No paga en combates de evento (305) |
| C12 | Instinto depredador | +15% de crítico en el siguiente ataque tras eliminar a un enemigo. | Eliminación propia | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C13 | Fragmento carmesí | Recuperas 2 de vida con tu primer crítico. | 1 vez por turno | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C14 | Pluma del cazador | +1 PM con tu primer crítico. | 1 vez por turno | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C15 | Corazón de piedra | +8 de vida máxima. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C16 | Caparazón antiguo | +1 de armadura. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C17 | Escama de dragón | 6 de escudo al empezar el combate. | Cada combate | relicEffects.ts, engine.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C18 | Amuleto del guardián | 3 de escudo si acabas el turno sin hacer daño. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C19 | Broche de hierro | −2 al primer daño que recibes. | Cada combate | relicEffects.ts, engine.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C20 | Anillo de protección | 6 de escudo al bajar del 30% de vida. | 1 vez por combate | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C21 | Escudo agrietado | 2 de escudo cada vez que muere un enemigo. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal; salta con cualquier muerte enemiga | 🟢 |
| C22 | Raíz medicinal | Recuperas 3 de vida al acabar el combate. | Sin límite | run.ts (finishFight) | Sí, expedición (prueba del repo) | Inicio, élite y evento | Sí | Personal | 🟡 No cura en combates de evento (305) |
| C23 | Diente vampírico | Recuperas 2 de vida al eliminar a un enemigo. | Eliminación propia | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C24 | Cáliz de madera | +1 a cada curación que recibes. | Sin límite | relicEffects.ts, engine.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C25 | Semilla de savia | Recuperas 4 de vida al entrar en una sala de descanso. | Sin límite | run.ts (chooseNode) | Sí, expedición (prueba del repo) | Inicio, élite y evento | Sí | Personal | 🟢 |
| C26 | Corazón marchito | Recuperas 5 de vida si empiezas el combate bajo el 30% de vida. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C27 | Vendas encantadas | +3 de curación de los consumibles curativos. | Sin límite | relicEffects.ts, engine.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C28 | Botas del peregrino | +1 PM en el primer turno. | Cada combate | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C29 | Sandalias del errante | +1 PM en el tercer turno. | Cada combate | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C30 | Botas de obsidiana | 3 de escudo al acabar el turno si recorriste 3+ casillas. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C31 | Instinto del superviviente | +1 PM la primera vez que bajas del 50% de vida. | 1 vez por combate | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C32 | Piedra del caminante | +1 PM con tu primera eliminación del turno. | Eliminación propia · 1 vez por turno | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C33 | Ancla de hierro | 2 de escudo si acabas el turno sin moverte. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C34 | Fragmento del tiempo | +1 PA en el primer turno. | Cada combate | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C35 | Reloj de arena | +1 PA en el tercer turno. | Cada combate | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C36 | Cristal de reserva | +1 PA el siguiente turno si acabas con 2+ PA sin gastar. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C37 | Medallón del esfuerzo | 2 de escudo si acabas el turno con todos tus PA gastados. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| C38 | Glándula de víbora | +1 acumulación en tu primer veneno del turno. | 1 vez por turno | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🔴 Sin fuente de veneno (304) |
| C39 | Ascua latente | +1 de daño inmediato en tu primera quemadura del turno. | 1 vez por turno | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 Depende de tener quemadura |
| C40 | Cristal de escarcha | +2 de daño directo a enemigos ralentizados. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 Depende de tener ralentización |
| C41 | Aguja contaminada | +1 de daño directo a enemigos envenenados. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🔴 Sin fuente de veneno (304) |
| C42 | Carbón maldito | +1 de daño directo a enemigos quemados. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 Dominada por C01; depende de la clase (307) |
| C43 | Bolsa remendada | +5 de oro al acabar cada combate. | Sin límite | run.ts (finishFight) | Sí, expedición (prueba del repo) | Inicio, élite y evento | Sí | Personal | 🟡 No paga en combates de evento (305) |
| C44 | Moneda del mercader | 10% de descuento en las compras. | Sin límite | relicLoot.ts (relicPrice) | Sí, expedición (prueba del repo) | Inicio, élite y evento | Sí | Personal | 🟢 Poco valor: sobra oro (300) |
| C45 | Llave oxidada | +10 de oro al abrir un cofre. | Sin límite | rooms.ts (openChest) | Sí, sala fabricada (prueba del repo) | Inicio, élite y evento | Sí | Personal | 🔴 Inútil: no hay cofres (304) |
| C46 | Diario del explorador | +3 de oro al entrar en una sala desconocida. | Sin límite | run.ts (chooseNode) | Sí, expedición (prueba del repo) | Inicio, élite y evento | Sí | Personal | 🟢 |
| C47 | Lupa del aprendiz | +1 opción en la primera oferta de runas. | 1 vez por zona | relicLoot.ts (relicExtra) | Sí, expedición (prueba del repo) | Inicio, élite y evento | Sí | Personal | 🟡 Las runas de evento la ignoran (306) |
| C48 | Página olvidada | +1 opción en la primera oferta de hechizos. | 1 vez por zona | relicLoot.ts (relicExtra) | Sí, expedición (prueba del repo) | Inicio, élite y evento | Sí | Personal | 🟡 Los hechizos de evento la ignoran, por lectura (306) |
| C49 | Dado desgastado | Puedes renovar una oferta de runas. | 1 vez por zona | run.ts (rune-reroll) | Sí, expedición (prueba del repo) | Inicio, élite y evento | Sí | Personal | 🟢 |
| C50 | Talismán del viajero | Recuperas 2 de vida al entrar en una sala desconocida. | Sin límite | run.ts (chooseNode) | Sí, expedición (prueba del repo) | Inicio, élite y evento | Sí | Personal | 🟢 |

### Raras

| ID | Nombre | Efecto | Condición o límite | Archivo | Verificada | Se obtiene en | Icono | Cooperativo | Veredicto |
|---|---|---|---|---|---|---|---|---|---|
| R01 | Máscara de furia | +3 de daño directo mientras estés bajo el 50% de vida. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R02 | Sangre de dragón | +2 de daño directo y +6 de vida máxima. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R03 | Marca del verdugo | +4 de daño directo a enemigos bajo el 25% de vida. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R04 | Pacto de sangre | +4 de daño en tu primer hechizo de daño del turno. | 1 vez por turno · No cuesta vida | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R05 | Eco arcano | +5 de daño al objetivo principal cada 3.er hechizo de daño directo. | En el texto | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R06 | Emblema de la conquista | +1 de daño directo por cada enemigo que elimines. | Hasta el fin del combate · Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R07 | Ojo del tuerto | +15% de probabilidad crítica y −5 de vida máxima. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R08 | Pulso de la fortuna | +5% de crítico acumulable por cada ataque directo no crítico. | Se reinicia al hacer un crítico | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R09 | Corazón carmesí | Recuperas 4 de vida con tu primer crítico. | 1 vez por turno | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R10 | Reloj fracturado | +1 PA con tu primer crítico. | 1 vez por turno | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R11 | Herida profunda | Tu primer crítico aplica 2 de veneno. | 1 vez por turno | relicEffects.ts, engine.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R12 | Espejo del verdugo | Cada 3.er ataque directo es crítico seguro. | En el texto | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R13 | Piedra de muralla | 4 de escudo al empezar cada turno. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R14 | Coraza del coloso | +2 de armadura. | Sin penalizaciones | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R15 | Piel de erizo | Devuelve 3 de daño al enemigo adyacente que te golpea. | Máx. 3 por turno enemigo | relicEffects.ts, engine.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R16 | Último bastión | 15 de escudo la primera vez que bajas del 25% de vida. | 1 vez por combate | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R17 | Cáliz de luz | +3 de escudo por objetivo en tus escudos de hechizo. | Sin límite | relicEffects.ts, engine.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 Depende de tener escudos de hechizo |
| R18 | Corazón del guardián | 5 de escudo cada vez que muere un enemigo. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal; salta con cualquier muerte enemiga | 🟢 |
| R19 | Raíz viva | Recuperas 3 de vida al empezar cada turno. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R20 | Cáliz de médula | +18 de vida máxima. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R21 | Alma devoradora | Recuperas 4 de vida cada vez que muere un enemigo. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal; salta con cualquier muerte enemiga | 🟢 |
| R22 | Sangre regenerativa | +3 a la curación que recibes de hechizos. | Sin límite | relicEffects.ts, engine.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 Depende de tener curas de hechizo |
| R23 | Pacto del superviviente | Recuperas 10 de vida si acabas el combate bajo el 40% de vida. | Sin límite | run.ts (finishFight) | Sí, expedición (prueba del repo) | Inicio, élite y evento | Sí | Personal | 🟡 No cura en combates de evento (305) |
| R24 | Pluma de grifo | +1 PM máximo. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R25 | Botas del espectro | +3 de daño en el siguiente ataque si recorres 3+ casillas. | 1 vez por turno | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R26 | Ancla del coloso | 6 de escudo si acabas el turno sin moverte. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R27 | Brújula del vacío | +2 PM al eliminar a un enemigo. | Eliminación propia · 1 vez por turno | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R28 | Reloj del amanecer | +2 PA en el primer turno. | Cada combate | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R29 | Cristal de concentración | +1 PA cada 3 hechizos lanzados. | Máx. 1 vez por turno | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R30 | Semilla del tiempo | +1 PA en los turnos pares. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R31 | Corazón del esfuerzo | Recuperas 3 de vida si acabas el turno con todos tus PA gastados. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R32 | Cristal de estasis | +1 turno de duración en tu primer estado negativo del turno. | 1 vez por turno | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R33 | Colmillo de la peste | +2 acumulaciones en tu primer veneno del turno. | 1 vez por turno | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🔴 Sin fuente de veneno (304) |
| R34 | Brasa eterna | Tu primer ataque directo del turno quema 2 turnos. | 1 vez por turno | relicEffects.ts, engine.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R35 | Fragmento del invierno | Tu primer ataque directo del turno ralentiza 1 turno. | 1 vez por turno | relicEffects.ts, engine.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R36 | Marca de la corrupción | +2 de daño directo a enemigos con cualquier estado negativo. | Sin límite | relicEffects.ts | Sí, diferencial | Inicio, élite y evento | Sí | Personal | 🟢 |
| R37 | Bolsa sin fondo | +15 de oro al acabar cada combate. | Sin límite | run.ts (finishFight) | Sí, expedición (prueba del repo) | Inicio, élite y evento | Sí | Personal | 🟡 No paga en combates de evento (305) |
| R38 | Lupa del tasador | +1 opción en todas las ofertas de runas. | Sin límite | relicLoot.ts (relicExtra) | Sí, expedición (prueba del repo) | Inicio, élite y evento | Sí | Personal | 🟡 Las runas de evento la ignoran (306) |
| R39 | Dado trucado | Puedes renovar una oferta de reliquias. | 1 vez por zona | relicLoot.ts (relicAction) | Sí, expedición (prueba del repo) | Inicio, élite y evento | Sí | Personal | 🟢 |
| R40 | Páginas del sabio | +1 opción en todas las ofertas de hechizos. | Sin límite | relicLoot.ts (relicExtra) | Sí, expedición (prueba del repo) | Inicio, élite y evento | Sí | Personal | 🟡 Los hechizos de evento la ignoran, por lectura (306) |

### Legendarias

| ID | Nombre | Efecto | Condición o límite | Archivo | Verificada | Se obtiene en | Icono | Cooperativo | Veredicto |
|---|---|---|---|---|---|---|---|---|---|
| L01 | Colmillo del Abismo | +4 de daño directo. | Sin límite | relicEffects.ts | Sí, diferencial | Jefe, élite, inicio y evento | Sí | Personal | 🟢 Dominada por L19 desde 40 de vida (307) |
| L02 | Corona de la masacre | +2 de daño directo por cada enemigo que elimines. | Toda la expedición · Sin límite | relicEffects.ts | Sí, diferencial | Jefe, élite, inicio y evento | Sí | Personal | 🟡 Pierde bajas en combates de evento (305) |
| L03 | Veredicto final | +8 de daño directo a enemigos bajo el 25% de vida. | Sin límite | relicEffects.ts | Sí, diferencial | Jefe, élite, inicio y evento | Sí | Personal | 🟢 |
| L04 | Espejo del caos | Tu primer hechizo de daño directo repite gratis su daño al objetivo principal. | 1 vez por turno · Sin efectos secundarios ni nuevas repeticiones | relicEffects.ts, engine.ts | Sí, diferencial | Jefe, élite, inicio y evento | Sí | Personal | 🟢 |
| L05 | Filo del verdugo | Los críticos hacen el doble de daño. | Sin límite | relicEffects.ts | Sí, diferencial | Jefe, élite, inicio y evento | Sí | Personal | 🟢 |
| L06 | Corona del azar | Tu primer ataque directo del turno es crítico seguro. | 1 vez por turno | relicEffects.ts | Sí, diferencial | Jefe, élite, inicio y evento | Sí | Personal | 🟢 |
| L07 | Alma del depredador | Tu primer crítico da +1 PA, +1 PM y 3 de vida. | 1 vez por turno | relicEffects.ts | Sí, diferencial | Jefe, élite, inicio y evento | Sí | Personal | 🟢 |
| L08 | Corazón de adamantita | +4 de armadura. | Sin límite | relicEffects.ts | Sí, diferencial | Jefe, élite, inicio y evento | Sí | Personal | 🟢 |
| L09 | Fortaleza eterna | 8 de escudo al empezar cada turno. | Sin límite | relicEffects.ts | Sí, diferencial | Jefe, élite, inicio y evento | Sí | Personal | 🟢 |
| L10 | Espejo de espinas | Devuelve 4 de daño al enemigo que te hace daño directo. | El reflejo no se refleja | relicEffects.ts, engine.ts | Sí, diferencial | Jefe, élite, inicio y evento | Sí | Personal | 🟢 |
| L11 | Corazón del Abismo | Sobrevives al primer golpe letal con 1 de vida y 10 de escudo. | 1 vez por combate | relicEffects.ts, engine.ts | Sí, diferencial | Jefe, élite, inicio y evento | Sí | Personal | 🟢 |
| L12 | Corona de la inmortalidad | +30 de vida máxima. | Sin límite | relicEffects.ts | Sí, diferencial | Jefe, élite, inicio y evento | Sí | Personal | 🟢 |
| L13 | Alma insaciable | Recuperas 8 de vida cada vez que muere un enemigo. | Sin límite | relicEffects.ts | Sí, diferencial | Jefe, élite, inicio y evento | Sí | Personal; salta con cualquier muerte enemiga | 🟢 |
| L14 | Reloj sin agujas | +1 PA máximo. | Sin límite | relicEffects.ts | Sí, diferencial | Jefe, élite, inicio y evento | Sí | Personal | 🟢 Dominada por L22 (307) |
| L15 | Alas del vacío | +2 PM máximos. | Sin límite | relicEffects.ts | Sí, diferencial | Jefe, élite, inicio y evento | Sí | Personal | 🟢 |
| L16 | Cristal infinito | +2 PA al eliminar a un enemigo. | Eliminación propia · 1 vez por turno | relicEffects.ts | Sí, diferencial | Jefe, élite, inicio y evento | Sí | Personal | 🟢 |
| L17 | Fragmento de eternidad | +3 PA y +2 PM en el primer turno. | Cada combate | relicEffects.ts | Sí, diferencial | Jefe, élite, inicio y evento | Sí | Personal | 🟢 |
| L18 | Pacto de la eternidad | Un turno extra completo (PA y PM restaurados) cada 5 turnos propios. | El turno extra no cuenta para el siguiente | relicEffects.ts | Sí, diferencial | Jefe, élite, inicio y evento | Sí | Personal | 🟢 |
| L19 | Corazón del titán | +1 de daño directo por cada 10 de vida máxima. | Sin límite | relicEffects.ts | Sí, diferencial | Jefe, élite, inicio y evento | Sí | Personal | 🟢 |
| L20 | Grilletes del tiempo | Tu primer hechizo del turno cuesta 0 PA. | Mantiene requisitos, otros costes y recarga | relicEffects.ts, engine.ts | Sí, diferencial | Jefe, élite, inicio y evento | Sí | Personal | 🟢 |
| L21 | Mano de Midas | Duplica el oro al acabar cada combate. | Sin límite | run.ts (finishFight) | Sí, expedición (prueba del repo) | Jefe, élite, inicio y evento | Sí | Personal | 🟡 No duplica en combates de evento (305) |
| L22 | Piedra de la trascendencia | Por cada reliquia legendaria tuya (esta incluida): +1 PA, +1 PM, +10 de vida máxima y +2 de daño directo. | Sin límite | relicEffects.ts | Sí, diferencial | Jefe, élite, inicio y evento | Sí | Personal | 🟢 |

### Cobertura y límites

- **Diferencial:** se repitieron 27 situaciones de combate con el motor real, siempre con la misma semilla, con y sin cada reliquia. Demuestra que el efecto actúa. La cantidad exacta la comprueban las pruebas del repositorio (`tests/relics.test.ts`), que pasan.
- **Clases:** el daño añadido (L01), el crítico seguro (L06) y la repetición (L04) funcionaron en los 21 hechizos de daño de las ocho clases que se pudieron lanzar en un tablero sencillo. Los que exigen nodos, esferas, almas, sombras o balas no se probaron con reliquias.
- **Sin comprobar:** combinaciones de muchas reliquias a la vez, efectos visuales y lectura de las cartas en el navegador.
- Las reliquias de grupo antiguas (`src/content/relics.ts`) solo afectan a partidas guardadas antes de este catálogo.
- Script: `scratchpad/scripts/C/relics_diff.ts`.

## Cobertura y límites

- **Hechizos:** lanzados en tablero sintético con enemigos pasivos y sin crítico. Se contrastaron los textos con cifras; las diferencias están en RDA-UX-208.
- **Runas:** se comparó cada una con y sin engarzar. Las genéricas se probaron en todas las habilidades compatibles, en tres escenarios. Un «sin efecto» de una habilidad que no llegó a lanzarse no se contó como fallo.
- **Efectos visuales:** existen módulos por clase; no se comprobó en navegador que cada habilidad se vea bien (⚪).
- **Potencia:** cotas inferiores obtenidas por búsqueda aleatoria; un jugador experto puede superarlas.
- **Fuera de esta parte:** partidas en cooperativo con varias pilas de runas y kits 1.0 de partidas antiguas.
