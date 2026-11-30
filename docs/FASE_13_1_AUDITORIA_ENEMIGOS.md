# Fase 13.1 · Auditoría de enemigos

El catálogo contiene **50 combatientes hostiles** (34 comunes, 8 élites y 8 jefes) y **12 estructuras u objetivos**. Los siete aliados usan el mismo registro y quedan fuera de estas cifras. El Abismo es una cuarta zona opcional, desbloqueada y activada por el anfitrión.

- **Estadísticas.** Las fichas dan vida, armadura, PA, PM e iniciativa de catálogo. La vida real parte de ×2,75, con ×1,10 para comunes y ×1,15 adicional desde el segundo combate de la zona fuera de jefes cuando aplica. La profundidad añade 20% de vida y 0,65 de poder por punto antes del redondeo. Los jefes, élites de catálogo y estructuras tienen escalado por tamaño de grupo. Formato, modificadores y ascensión pueden alterar esas cifras. Las resistencias elementales siguen desactivadas en el motor.
- **IA.** Cuerpo a cuerpo busca colocarse para atacar y distancia intenta conservar separación. Ambos resuelven antes sus rasgos de turno y sus hechizos de apoyo. Escudo y curación consumen 2 PA: al Chamán y al Druida les impiden lanzar Esporas ese turno con sus PA base. Los élites de catálogo usan IA común con más recursos y afijos, y un campeón del Salón puede sustituirlos desde el Bosque. Los jefes alternan ataques y mecánicas de encuentro; las estructuras actúan según su objetivo o la lógica de pilar. Los hechizos nominales de los pilares no funcionan como ataques normales.
- **Arte en juego.** Las hojas enumeran fotogramas por animación. Las de `tree`, `weaver`, `demon` y `centipede` tienen ocho direcciones; las otras fichadas tienen una dirección con volteo. Los sprites clásicos usan el dibujo del renderizador y animación genérica. La inspección de combate recorta el reposo de las hojas disponibles y el Atlas todavía usa el sprite clásico. No se localizaron ilustraciones independientes de enemigos en los archivos versionados. Una miniatura recortada de una hoja existente puede cubrir ese uso.
- **Aparición.** I, II y III indican las listas del primer combate, del segundo y tercero, y del cuarto en adelante, respectivamente. En grupos de al menos dos, desde el segundo combate se incluye el tirador de zona. Los kits de jefe determinan las escoltas y oleadas vigentes; el catálogo de zonas también conserva guardias, invocaciones y pilares genéricos. `salas.json` está vacío en este checkout.

## 1. Las Catacumbas Olvidadas

Prior: escolta de esqueleto, arquero y acólito, con necrófago adicional a cuatro héroes. Los sellos lo protegen y la segunda fase derriba cobertura y abre grietas. Plañidera: primera oleada de espectros, esqueleto y murciélago; refuerzos de limo, sepulturero y calaveras, luego acólito y momia con el Caballero del Lamento. Sus ecos amplifican el lamento y persiguen en la segunda fase.

**Decisión propuesta.** Conservar la identidad de los dos jefes y sus cuatro hojas. Separar primero al Caballero de la Abominación, que comparten Tajo sepulcral, aprovechando que ya tienen siluetas distintas. Dar al Sepulturero un papel de control más legible que el de un arquero con cepos. Reservar los primeros añadidos visuales para sellos y ecos si su lectura en tablero lo requiere.

**Cobertura.** 15/15 combatientes con hoja dedicada. Los dos jefes tienen transformación y hoja de segunda fase. Pilar de huesos tiene hoja de estados. Sellos y ecos usan sprite clásico.

| Unidad e ID | Aparición | Vida / arm. / PA / PM / ini. | IA y rasgos | Habilidades | Sprite y animaciones | Rol propuesto |
| --- | --- | --- | --- | --- | --- | --- |
| Limo de osario `limo` | I, II | 20 / 0 / 3 / 2 / 4 | Cuerpo a cuerpo · `puddle` | Golpe [`e_golpe`], 3 PA, alc. 1, daño 5–7 | `limo` idle 4, walk 7, attack 7, hurt 3, death 8 | Conservar · introducción / charco |
| Murciélago de cripta `murcielago` | I, II, III | 13 / 0 / 3 / 5 / 16 | Cuerpo a cuerpo | Mordisco [`e_mordisco`], 3 PA, alc. 1, daño 3–5, roba 50% de vida | `bat` idle 4, walk 8, attack 8, hurt 4, death 5 | Conservar · hostigador veloz |
| Esqueleto guardián `esqueleto` | I, II, III | 24 / 1 / 3 / 3 / 9 | Cuerpo a cuerpo · `guard` | Golpe [`e_golpe`], 3 PA, alc. 1, daño 5–7 | `esqueleto` idle 5, walk 9, attack 5, cast 9, hurt 6, death 9 | Conservar · protector de primera línea |
| Acólito hereje `acolito` | III | 19 / 0 / 5 / 2 / 13 | Distancia · `raise` | Llama hereje [`e_llama`], 3 PA, alc. 2–5, visión, daño 4–6, quemadura 2 t | `acolito` idle 6, walk 7, attack 10, cast 10, hurt 4, death 7 | Conservar · invocador prioritario |
| Arquero óseo `arquero` | II, III · tirador | 17 / 0 / 3 / 2 / 12 | Distancia | Flecha de hueso [`e_flecha`], 3 PA, alc. 2–5, visión, daño 5–7 | `boneArcher` idle 6, walk 10, attack 8, hurt 5, death 6 | Conservar · tirador básico |
| Caballero sepulcral `caballero` | Élite | 70 / 2 / 6 / 3 / 11 | Cuerpo a cuerpo | Tajo sepulcral [`e_tajo`], 3 PA, alc. 1, daño 8–10 | `knight` idle 3, walk 8, attack 8, hurt 4, death 6 | Rediseñar · élite de duelo |
| El Prior Hueco `prior` | Jefe | 120 / 1 / 6 / 2 / 6 | Jefe | Maldición del Prior [`e_maldicion`], 3 PA, alc. 2–7, visión, daño 7–10, marca 2 t<br>Barrido del coloso [`e_barrido`], 3 PA, alc. 1, daño 11–14, área 1 | `prior` idle 4, walk 3, attack 4, hurt 3, death 5<br>`prior2` idle 4, walk 3, attack 4, transform 5, hurt 3, death 4 | Conservar · jefe de sellos |
| Necrófago `necrofago` | III | 30 / 1 / 3 / 3 / 7 | Cuerpo a cuerpo · `devour` | Zarpazo pútrido [`e_zarpazo`], 3 PA, alc. 1, daño 6–8, veneno 3 t ×1 | `necrofago` idle 8, walk 4, attack 7, cast 9, hurt 5, death 9 | Conservar · carroñero de primera línea |
| Espectro `espectro` | II, III | 22 / 0 / 3 / 4 / 15 | Cuerpo a cuerpo · `ghost`, `hunter` | Toque helado [`e_toque`], 3 PA, alc. 1, daño 7–9, marca 1 t | `espectro` idle 5, walk 5, attack 5, cast 4, hurt 3, death 4 | Conservar · asesino incorpóreo |
| Momia del osario `momia` | II, III | 36 / 1 / 3 / 2 / 6 | Cuerpo a cuerpo · `regen` | Vendas pútridas [`e_vendaje`], 3 PA, alc. 1, daño 6–8, ralentización 1 t ×1 | `mummy` idle 4, walk 9, attack 8, hurt 3, death 5 | Conservar · bloqueador de avance |
| Calavera ígnea `calavera` | I, III | 14 / 0 / 3 / 5 / 17 | Cuerpo a cuerpo · `bomb`, `hunter` | Golpe [`e_golpe`], 3 PA, alc. 1, daño 5–7 | `calavera` idle 4, walk 8, attack 7, hurt 3, death 7 | Conservar · amenaza explosiva móvil |
| Sepulturero `sepulturero` | III | 26 / 1 / 4 / 3 / 10 | Distancia · `trapper` | Palada [`e_pala`], 3 PA, alc. 2–5, visión, daño 5–7 | `sepulturero` idle 4, walk 7, attack 6, cast 6, hurt 3, death 6 | Rediseñar · trampero a distancia |
| Gárgola `gargola` | II, III | 34 / 3 / 3 / 3 / 8 | Cuerpo a cuerpo · `thorns` | Garra de piedra [`e_garra`], 3 PA, alc. 1, daño 7–9 | `gargola` idle 6, walk 9, attack 6, cast 6, hurt 4, death 6 | Conservar · defensor anticuerpo a cuerpo |
| Abominación de huesos `abominacion` | Élite | 80 / 1 / 6 / 3 / 9 | Cuerpo a cuerpo · `devour`, `split` | Tajo sepulcral [`e_tajo`], 3 PA, alc. 1, daño 8–10 | `abominacion` idle 3, walk 8, attack 4, cast 4, hurt 3, death 4 | Conservar · élite de cadáveres y división |
| La Plañidera `planidera` | Jefe | 115 / 0 / 6 / 3 / 12 | Jefe | Lamento [`e_lamento`], 3 PA, alc. 2–6, visión, daño 8–11, área 1, −1 PA<br>Toque helado [`e_toque`], 3 PA, alc. 1, daño 7–9, marca 1 t | `planidera` idle 5, walk 5, attack 5, cast 4, hurt 2, death 4<br>`planidera2` idle 5, walk 5, attack 5, cast 4, hurt 2, death 4, transform 5 | Conservar · jefa de desgaste y ecos |
| Pilar de huesos `pilar` | Pilar genérico | 32 / 2 / 0 / 0 / 1 | Pilar | Nominal: Golpe [`e_golpe`], 3 PA, alc. 1, daño 5–7 | `pilar` idle 3, hurt 2, death 2 | Conservar · estructura de fase |
| Sello funerario `sello` | Objetivo de jefe | 28 / 1 / 0 / 0 / 1 | Pilar | Nominal: Golpe [`e_golpe`], 3 PA, alc. 1, daño 5–7 | Clásico `pillar` | Conservar · protección del Prior |
| Eco del lamento `eco_lamento` | Objetivo de jefe | 10 / 0 / 0 / 0 / 13 | Pilar | Nominal: Toque helado [`e_toque`], 3 PA, alc. 1, daño 7–9, marca 1 t | Clásico `ghost` | Conservar · amplificador del lamento |

## 2. El Bosque Corrompido

Madre: araña, chamán y ent, con tejedora adicional a cuatro héroes. Las raíces protegen y curan; en segunda fase brotan casillas venenosas. Cazador: lobo, pantera y tejedora, con otro lobo a cuatro héroes. Marca a los héroes aislados y usa los puestos para ocultarse, reaparecer y extender su territorio.

**Decisión propuesta.** Conservar la pareja lobo/alfa como progresión de manada y separar Tejedora (PM), Chamán (escudo) y Druida (curación). Revisar Araña/Reina: comparten Zarpazo y charco, y la Reina ya dispone de una hoja de lanzamiento que puede servir para señalar su control de espacio. Mantener el contraste entre la Madre territorial y el Cazador móvil.

**Cobertura.** 13/13 combatientes con hoja dedicada. Los dos jefes tienen transformación y hoja de segunda fase. La Reina carece de hoja de impacto. Raíz sanadora tiene hoja. Raíz principal y puesto de caza usan sprite clásico.

| Unidad e ID | Aparición | Vida / arm. / PA / PM / ini. | IA y rasgos | Habilidades | Sprite y animaciones | Rol propuesto |
| --- | --- | --- | --- | --- | --- | --- |
| Lobo corrupto `lobo` | I, II, III | 30 / 0 / 3 / 5 / 15 | Cuerpo a cuerpo · `pack` | Mordida [`e_mordida`], 3 PA, alc. 1, daño 7–9 | `lobo` idle 6, walk 6, attack 6, cast 4, hurt 2, death 6 | Conservar · perseguidor de manada |
| Araña de zarza `arana` | I, II, III | 26 / 0 / 3 / 4 / 13 | Cuerpo a cuerpo · `puddle` | Zarpazo pútrido [`e_zarpazo`], 3 PA, alc. 1, daño 6–8, veneno 3 t ×1 | `arana` idle 6, walk 6, attack 6, hurt 4, death 8 | Rediseñar · amenaza de suelo venenoso |
| Tejedora `tejedora` | I, II, III · tirador | 24 / 0 / 3 / 2 / 12 | Distancia | Telaraña [`e_telarana`], 3 PA, alc. 2–5, visión, daño 4–6, ralentización 2 t ×2 | `weaver` idle 12, walk 8, attack 10, hurt 8, death 12 | Conservar · control de movimiento |
| Chamán de esporas `chaman` | II, III | 27 / 0 / 3 / 2 / 11 | Distancia | Esporas [`e_espora`], 3 PA, alc. 2–5, visión, daño 3–5, veneno 3 t ×2<br>Corteza protectora [`e_escudo`], 2 PA, alc. 1–4, visión, escudo 10, recarga 2 | `chaman` idle 8, walk 8, attack 8, cast 8, hurt 5, death 8 | Conservar · apoyo con escudo |
| Ent podrido `ent` | III | 56 / 2 / 3 / 2 / 4 | Cuerpo a cuerpo · `guard` | Golpe de raíz [`e_raiz`], 3 PA, alc. 1, daño 10–13 | `tree` idle 9, walk 8, attack 9, hurt 6, death 9 | Conservar · protector lento |
| Lobo alfa `alfa` | Élite | 100 / 1 / 6 / 5 / 14 | Cuerpo a cuerpo · `pack`, `guard` | Mordida [`e_mordida`], 3 PA, alc. 1, daño 7–9 | `alfa` idle 6, walk 6, attack 6, cast 6, hurt 6, death 6 | Conservar · élite de manada |
| La Madre Raíz `madre` | Jefe | 180 / 1 / 6 / 2 / 6 | Jefe | Látigo de zarzas [`e_latigo`], 3 PA, alc. 2–6, visión, daño 9–12, ralentización 2 t ×1<br>Aplastar [`e_aplastar`], 3 PA, alc. 1, daño 12–15, área 1 | `madre` idle 4, walk 3, attack 4, cast 4, hurt 3, death 5<br>`madre2` idle 4, walk 4, attack 4, cast 4, hurt 3, transform 5, death 4 | Conservar · jefa de raíces |
| Hongo hinchado `hongo` | I, III | 34 / 0 / 3 / 2 / 6 | Cuerpo a cuerpo · `split` | Zarpazo pútrido [`e_zarpazo`], 3 PA, alc. 1, daño 6–8, veneno 3 t ×1 | `hongo` idle 5, walk 7, attack 7, hurt 4, death 8 | Conservar · divisor de espacio |
| Pantera sombría `pantera` | II, III | 30 / 0 / 3 / 4 / 18 | Cuerpo a cuerpo · `blink`, `hunter` | Zarpa sombría [`e_zarpa`], 3 PA, alc. 1, daño 9–11 | `pantera` idle 5, walk 6, attack 7, cast 7, hurt 4, death 6 | Conservar · asesino móvil |
| Zarzal andante `zarzal` | II, III | 44 / 2 / 3 / 2 / 5 | Cuerpo a cuerpo · `thorns` | Latigazo de espinas [`e_espinas`], 3 PA, alc. 1–2, visión, daño 7–9, veneno 2 t ×1 | `zarzal` idle 8, walk 8, attack 4, hurt 4, death 8 | Conservar · defensor de alcance corto |
| Druida corrupto `druida` | III | 28 / 0 / 4 / 2 / 11 | Distancia · `regen` | Esporas [`e_espora`], 3 PA, alc. 2–5, visión, daño 3–5, veneno 3 t ×2<br>Savia curativa [`e_savia`], 2 PA, alc. 1–4, visión, cura 14, recarga 2 | `druida` idle 6, walk 7, attack 9, cast 10, hurt 4, death 10 | Conservar · sanador prioritario |
| Reina de la zarza `reina` | Élite | 95 / 1 / 6 / 4 / 13 | Cuerpo a cuerpo · `puddle`, `trapper` | Zarpazo pútrido [`e_zarpazo`], 3 PA, alc. 1, daño 6–8, veneno 3 t ×1 | `reina` idle 10, walk 10, attack 10, cast 10, death 10 | Rediseñar · élite trampera |
| El Cazador Silvano `cazador` | Jefe | 170 / 1 / 6 / 4 / 15 | Jefe · `trapper` | Saeta del cazador [`e_saeta`], 3 PA, alc. 2–7, visión, daño 10–14, marca 1 t<br>Mordida [`e_mordida`], 3 PA, alc. 1, daño 7–9 | `cazador` idle 5, walk 6, attack 6, bite 6, cast 5, hurt 4, death 6<br>`cazador2` idle 5, walk 5, attack 5, bite 5, cast 4, hurt 4, transform 6, death 8 | Conservar · jefe de caza |
| Raíz sanadora `brote` | Pilar genérico | 44 / 2 / 0 / 0 / 1 | Pilar | Nominal: Golpe de raíz [`e_raiz`], 3 PA, alc. 1, daño 10–13 | `brote` idle 3, hurt 2, death 3 | Conservar · estructura sanadora |
| Raíz principal `raiz_madre` | Objetivo de jefe | 30 / 2 / 0 / 0 / 1 | Pilar | Nominal: Golpe de raíz [`e_raiz`], 3 PA, alc. 1, daño 10–13 | Clásico `pillar` | Conservar · protección y cura de la Madre |
| Puesto de caza `puesto_caza` | Objetivo de jefe | 24 / 1 / 0 / 0 / 1 | Pilar | Nominal: Golpe [`e_golpe`], 3 PA, alc. 1, daño 5–7 | Clásico `pillar` | Conservar · anclaje de emboscada |

## 3. Las Ruinas de Ceniza

Rey: abre con sabuesos, ceniciento y salamandra. Llegan piromante, tirador, escoria y salamandra, luego piromante y forjador con el Verdugo de la Pira. Los braseros avivan el fuego. Fundidora: forjador, tirador y piromante, con escoria adicional a cuatro héroes. Las válvulas ventilan el crisol e interrumpen la colada.

**Decisión propuesta.** Priorizar el contraste entre los dos encuentros: Rey como desgaste y propagación de fuego, Fundidora como presión interrumpible. Dar al Inquisidor un patrón propio frente al Piromante y distinguir el Ceniciento de los otros combatientes de primera línea. Para el futuro pase visual, priorizar las válvulas, los braseros de la Pira y las siluetas de los jefes. Los sprites clásicos ya cubren el resto del elenco.

**Cobertura.** 0/12 combatientes con hoja dedicada. Todo el elenco usa sprites clásicos. El arte de `iso/ash` corresponde al escenario.

| Unidad e ID | Aparición | Vida / arm. / PA / PM / ini. | IA y rasgos | Habilidades | Sprite y animaciones | Rol propuesto |
| --- | --- | --- | --- | --- | --- | --- |
| Sabueso de ceniza `sabueso` | I, II, III | 34 / 0 / 3 / 5 / 16 | Cuerpo a cuerpo · `pack` | Dentellada ardiente [`e_dentellada`], 3 PA, alc. 1, daño 8–10, quemadura 2 t | Clásico `hound` | Conservar · perseguidor de manada |
| Ceniciento `ceniciento` | I, II, III | 46 / 2 / 3 / 3 / 9 | Cuerpo a cuerpo · `devour` | Espadazo [`e_espadazo`], 3 PA, alc. 1, daño 11–14 | Clásico `skel` | Rediseñar · carroñero de primera línea |
| Piromante `piromante` | I, II, III · tirador | 30 / 0 / 3 / 2 / 12 | Distancia | Bola de ceniza [`e_bola`], 3 PA, alc. 2–6, visión, daño 8–10, área 1, quemadura 2 t<br>Avivar las brasas [`e_avivar`], 2 PA, alc. 1–4, visión, +2 PA, recarga 2 | Clásico `cult` | Conservar · artillería en área |
| Gólem de escoria `escoria` | III | 72 / 3 / 3 / 2 / 3 | Cuerpo a cuerpo · `puddle`, `guard` | Puño de escoria [`e_escoria`], 3 PA, alc. 1, daño 13–16 | Clásico `golem` | Conservar · protector lento |
| Verdugo de ceniza `verdugo` | Élite | 130 / 3 / 6 / 3 / 10 | Cuerpo a cuerpo · `guard` | Espadazo [`e_espadazo`], 3 PA, alc. 1, daño 11–14 | Clásico `skel` | Conservar · élite de primera línea |
| El Rey Calcinado `rey` | Jefe | 240 / 2 / 6 / 2 / 7 | Jefe | Pira real [`e_pira`], 3 PA, alc. 2–7, visión, daño 11–14, quemadura 3 t<br>Cataclismo [`e_cataclismo`], 3 PA, alc. 1, daño 17–21, área 1 | Clásico `cult` | Conservar · jefe de desgaste e incendio |
| Salamandra `salamandra` | I, III | 26 / 0 / 3 / 4 / 14 | Cuerpo a cuerpo · `bomb` | Dentellada ardiente [`e_dentellada`], 3 PA, alc. 1, daño 8–10, quemadura 2 t | Clásico `worm` | Conservar · amenaza explosiva |
| Forjador caído `forjador` | II, III | 52 / 2 / 3 / 3 / 8 | Cuerpo a cuerpo · `enrage`, `guard` | Martillo de forja [`e_martillo`], 3 PA, alc. 1, daño 10–13 | Clásico `golem` | Conservar · bruto de furia |
| Tirador de ceniza `tirador` | II, III | 30 / 0 / 4 / 3 / 13 | Distancia · `trapper` | Escupir ascuas [`e_ascua`], 3 PA, alc. 2–5, visión, daño 6–8, quemadura 2 t | Clásico `skel` | Conservar · trampero a distancia |
| Ascua viva `ascua` | III | 40 / 0 / 3 / 3 / 11 | Cuerpo a cuerpo · `split`, `regen` | Dentellada ardiente [`e_dentellada`], 3 PA, alc. 1, daño 8–10, quemadura 2 t | Clásico `slime` | Conservar · divisor de espacio |
| Inquisidor de ceniza `inquisidor` | Élite | 115 / 2 / 6 / 3 / 12 | Distancia · `enrage`, `trapper` | Bola de ceniza [`e_bola`], 3 PA, alc. 2–6, visión, daño 8–10, área 1, quemadura 2 t<br>Avivar las brasas [`e_avivar`], 2 PA, alc. 1–4, visión, +2 PA, recarga 2 | Clásico `cult` | Rediseñar · élite de artillería |
| La Fundidora `fundidora` | Jefe | 230 / 3 / 6 / 2 / 8 | Jefe · `enrage` | Escupir ascuas [`e_ascua`], 3 PA, alc. 2–5, visión, daño 6–8, quemadura 2 t<br>Colada de metal [`e_fundir`], 3 PA, alc. 1, daño 15–18, área 1, quemadura 2 t | Clásico `golem` | Conservar · jefa de presión y válvulas |
| Brasero eterno `brasero` | Pilar genérico | 56 / 3 / 0 / 0 / 1 | Pilar | Nominal: Puño de escoria [`e_escoria`], 3 PA, alc. 1, daño 13–16 | Clásico `pillar` | Conservar · estructura de fase |
| Brasero de la Pira `brasero_pira` | Objetivo de jefe | 26 / 2 / 0 / 0 / 1 | Pilar | Nominal: Puño de escoria [`e_escoria`], 3 PA, alc. 1, daño 13–16 | Clásico `pillar` | Conservar · control de la pira |
| Válvula del crisol `valvula` | Objetivo de jefe | 22 / 2 / 0 / 0 / 1 | Pilar | Nominal: Puño de escoria [`e_escoria`], 3 PA, alc. 1, daño 13–16 | Clásico `pillar` | Conservar · interruptor de la colada |

## 4. El Abismo

Devorador de Runas: guardián, heraldo y ojo, con devorador adicional a cuatro héroes. Consume fragmentos y abre grietas que quitan PA. Eco: abre con errantes, larva y ojo, luego errantes, ojo y heraldo, y por último heraldo y devorador con el Centinela del Coro. Las almas protegen, curan y potencian al jefe; en segunda fase repiten golpes de los héroes.

**Decisión propuesta.** Conservar las hojas `demon` y `centipede` junto a las identidades del Devorador y la Larva. Diferenciar al Mímico del Errante y la Pantera, que también usan salto y Zarpa sombría. Mantener la marca del Ojo y el apoyo del Heraldo. En el pase visual, distinguir primero los fragmentos y las almas, que cambian las decisiones del encuentro.

**Cobertura.** 2/10 combatientes con hoja dedicada. Solo Devorador y Larva tienen hoja. Los jefes y los tres objetivos o estructuras usan sprites clásicos.

| Unidad e ID | Aparición | Vida / arm. / PA / PM / ini. | IA y rasgos | Habilidades | Sprite y animaciones | Rol propuesto |
| --- | --- | --- | --- | --- | --- | --- |
| Errante del vacío `vacio` | I, II, III | 38 / 0 / 3 / 4 / 18 | Cuerpo a cuerpo · `blink`, `ghost`, `hunter` | Zarpa sombría [`e_zarpa`], 3 PA, alc. 1, daño 9–11 | Clásico `ghost` | Conservar · asesino incorpóreo |
| Ojo del abismo `ojo` | I, II, III · tirador | 34 / 0 / 3 / 2 / 14 | Distancia | Mirada abisal [`e_mirada`], 3 PA, alc. 2–7, visión, daño 7–9, marca 2 t | Clásico `eye` | Conservar · marcador a distancia |
| Devorador `devorador` | II, III | 62 / 2 / 3 / 3 / 9 | Cuerpo a cuerpo · `devour`, `enrage` | Mordaza del abismo [`e_mordaza`], 3 PA, alc. 1, daño 12–15, roba 40% de vida | `demon` idle 8, walk 10, attack 10, hurt 4, death 12 | Conservar · bruto de desgaste |
| Heraldo del vacío `heraldo` | II, III | 40 / 1 / 4 / 2 / 12 | Distancia | Rayo del vacío [`e_vacio`], 3 PA, alc. 2–6, visión, daño 10–13, ralentización 1 t ×1<br>Avivar las brasas [`e_avivar`], 2 PA, alc. 1–4, visión, +2 PA, recarga 2<br>Corteza protectora [`e_escudo`], 2 PA, alc. 1–4, visión, escudo 10, recarga 2 | Clásico `cult` | Conservar · apoyo de PA y escudo |
| Larva abisal `larva` | I, II, III | 30 / 0 / 3 / 4 / 15 | Cuerpo a cuerpo · `split`, `bomb` | Mordisco [`e_mordisco`], 3 PA, alc. 1, daño 3–5, roba 50% de vida | `centipede` idle 8, walk 6, attack 6, hurt 5, death 8 | Conservar · enjambre explosivo |
| Guardián rúnico `guardian` | III | 70 / 4 / 3 / 2 / 5 | Cuerpo a cuerpo · `thorns`, `guard` | Aplastar [`e_aplastar`], 3 PA, alc. 1, daño 12–15, área 1 | Clásico `golem` | Conservar · protector anticuerpo a cuerpo |
| Centinela del Vacío `centinela` | Élite | 150 / 3 / 6 / 3 / 13 | Cuerpo a cuerpo · `guard`, `regen` | Mordaza del abismo [`e_mordaza`], 3 PA, alc. 1, daño 12–15, roba 40% de vida | Clásico `golem` | Conservar · élite de resistencia |
| Mímico de runas `mimico` | Élite | 120 / 2 / 6 / 4 / 16 | Cuerpo a cuerpo · `blink`, `thorns` | Zarpa sombría [`e_zarpa`], 3 PA, alc. 1, daño 9–11 | Clásico `hound` | Rediseñar · élite de emboscada |
| El Devorador de Runas `devorarunas` | Jefe | 320 / 3 / 6 / 2 / 10 | Jefe | Rayo del vacío [`e_vacio`], 3 PA, alc. 2–6, visión, daño 10–13, ralentización 1 t ×1<br>Devorar runas [`e_devorar`], 3 PA, alc. 1, daño 19–24, área 1, −1 PA | Clásico `worm` | Conservar · jefe de fragmentos |
| El Eco de los Caídos `eco` | Jefe | 290 / 2 / 6 / 3 / 14 | Jefe · `regen` | Eco de los caídos [`e_eco`], 3 PA, alc. 2–7, visión, daño 12–16, área 1, marca 1 t<br>Mordaza del abismo [`e_mordaza`], 3 PA, alc. 1, daño 12–15, roba 40% de vida | Clásico `ghost` | Conservar · jefe de desgaste y almas |
| Obelisco hambriento `obelisco` | Pilar genérico | 70 / 4 / 0 / 0 / 1 | Pilar | Nominal: Golpe [`e_golpe`], 3 PA, alc. 1, daño 5–7 | Clásico `pillar` | Conservar · estructura de fase |
| Fragmento rúnico `fragmento` | Objetivo de jefe | 22 / 1 / 0 / 0 / 1 | Pilar | Nominal: Golpe [`e_golpe`], 3 PA, alc. 1, daño 5–7 | Clásico `pillar` | Conservar · recurso disputado |
| Alma caída `alma_caida` | Objetivo de jefe | 26 / 0 / 0 / 0 / 12 | Pilar | Nominal: Golpe [`e_golpe`], 3 PA, alc. 1, daño 5–7 | Clásico `ghost` | Conservar · protección y contraataque |

## Fuentes del repositorio

- Aparición y escalado en [zonas](../src/content/zones.ts), [expedición](../src/game/run.ts), [ritmo](../src/game/pace.ts), [registro](../src/content/enemies.ts) y [ajustes](../src/core/tuning.ts).
- Combate en [hechizos](../src/core/classes/spells.ts), [IA](../src/core/combat/ai.ts), [kits de jefes](../src/core/combat/bosskits.ts) y [encuentros](../src/core/combat/encounter.ts).
- Arte en [registro de hojas](../src/render/board.ts), [sprites clásicos](../src/render/sprites.ts) y [PNGs de unidades](../public/iso/units).
