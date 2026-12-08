# MNT.01 · 8. Auditoría y catálogo de enemigos para el remake

Fuentes: `src/content/zona{1..4}/enemies.ts` (datos), `src/content/zones.ts` (listas, élites, jefes),
`SHEETS` en `src/render/board.ts` (hojas) y `ENEMY_LOOK` en `src/render/sprites.ts` (dibujo por código).
Contacto visual de las hojas actuales: `docs/MNT_01/capturas/enemies.webp`.

**Leyenda de producción:** **C** conservar concepto y hoja (retoque menor) · **R** rediseñar con el estándar nuevo ·
**N** producir desde cero (hoy solo hay dibujo por código de 16 px) · **L** licencia sin confirmar, sustituir ·
⚠ dificultad de animación.

**Estándar recomendado para enemigos rehechos:** el mismo que los héroes (07-B): celdas de 192 px (256 px para
élites y jefes), dos direcciones ¾ pintadas + volteo, contorno de 1 px, ≤ 32 colores, mismas animaciones mínimas
(reposo, andar, ataque, lanzamiento si lanza, herido, muerte; jefes: + transformación de fase). El tamaño final lo
decide el rango (apartado 2), no la celda.

## Zona 1 — Las Catacumbas Olvidadas (arte completo; hojas de IA del director)

| ID | Nombre | Criatura | Rango | Rol táctico | Mecánicas | Animaciones actuales | Necesidad |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `limo` | Limo de osario | cieno | normal | cuerpo a cuerpo lento | charco que inmoviliza al morir | reposo 4, andar 7, ataque 7, herido 3, muerte 8 | C |
| `murcielago` | Murciélago de cripta | bestia voladora | normal | hostigador rápido (5 PM) | — | 4/8/8/4/5 | C |
| `esqueleto` | Esqueleto guardián | no muerto | normal | tanque ligero | escudo por turno | 5/9/5, lanzar 9, 6/9 | C |
| `acolito` | Acólito hereje | humano cultista | normal | distancia, apoyo | alza muertos | 6/7/10, lanzar 10, 4/7 | C |
| `arquero` | Arquero óseo | no muerto | normal | tirador del grupo | — | 6/10/8/5/6 | C |
| `necrofago` | Necrófago | no muerto | normal | cuerpo a cuerpo | devora cadáveres | 8/4/7, lanzar 9, 5/9 | C |
| `espectro` | Espectro | fantasma | normal | cazador | atraviesa obstáculos, persigue al frágil | 5/5/5/4/3/4 | C |
| `momia` | Momia del osario | no muerto | normal | tanque | regeneración | 4/9/8/3/5 | C |
| `calavera` | Calavera ígnea | no muerto ígneo | normal | kamikaze | explota al morir, cazador | 4/8/7/3/7 | C |
| `sepulturero` | Sepulturero | humano | normal | distancia, control | pone trampas | 4/7/6, lanzar 6, 3/6 | C |
| `gargola` | Gárgola | constructo | normal | tanque | espinas | 6/9/6, lanzar 6, 4/6 | C |
| `caballero` | Caballero sepulcral | no muerto | **élite** | duelista | — | 3/8/8/4/6 | C (reposo de 3 fotogramas: ampliar) |
| `abominacion` | Abominación de huesos | amalgama | **élite** | bruto | devora, se divide | 3/8/4, lanzar 4, 3/4 | R ⚠ (pocos fotogramas, se divide) |
| `prior` | El Prior Hueco → Coloso del Osario | cultista → coloso | **jefe** | maldición + barrido | 2 fases, pilares | 4/3/4/3/5 y fase 2 con transformación | C (andar de 3) |
| `planidera` | La Plañidera → Desatada | espectro | **jefe** | lamento en área | 2 fases | 5/5/5, lanzar 4, 2/4 + transformación | C |
| `pilar` | Pilar de huesos | objetivo | objetivo | cura al jefe | — | un dibujo por estado de vida | C |
| `sello` | Sello funerario | objetivo | objetivo | — | — | código | N (simple) |
| `eco_lamento` | Eco del lamento | objetivo | objetivo | — | — | código | N (simple) |

**Variedad:** 11 comunes (4 en la primera lista, 7 y 10 después), 2 élites, 2 jefes, 3 objetivos. Es la zona más rica
y completa. Falta un segundo tirador (solo `arquero` óseo y el acólito).

## Zona 2 — El Bosque Corrompido (arte casi completo)

| ID | Nombre | Criatura | Rango | Rol táctico | Mecánicas | Animaciones actuales | Necesidad |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `lobo` | Lobo corrupto | bestia | normal | flanqueador (5 PM) | manada | 6/6/6, aullido 4, 2/6 | C |
| `arana` | Araña de zarza | araña | normal | cuerpo a cuerpo | charco | 6/6/6/4/8 | C |
| `tejedora` | Tejedora | araña | normal | tirador de la zona | telaraña | 12/8/10/8/12 | **L** R |
| `chaman` | Chamán de esporas | humanoide fúngico | normal | apoyo a distancia | escudo de corteza | 8/8/8, lanzar 8, 5/8 | C |
| `ent` | Ent podrido | árbol | normal | tanque | escudo | 9/8/9/6/9 | **L** R ⚠ (ramas) |
| `hongo` | Hongo hinchado | hongo | normal | cuerpo a cuerpo | se divide | 5/7/7/4/8 | C |
| `pantera` | Pantera sombría | bestia | normal | cazadora | parpadeo, cazador | 5/6/7, lanzar 7, 4/6 | C |
| `zarzal` | Zarzal andante | planta | normal | tanque | espinas | 8/8/4/4/8 | C |
| `druida` | Druida corrupto | humano | normal | sanador | regeneración, savia curativa | 6/7/9, lanzar 10, 4/10 | C |
| `alfa` | Lobo alfa | bestia | **élite** | líder de manada | manada, escudo | 6/6/6/6/6/6 | C |
| `reina` | Reina de la zarza | araña-planta | **élite** | control | charco, trampas | 10 por animación, **sin herido** | C (añadir herido) |
| `madre` | La Madre Raíz → Raíz Desatada | árbol-madre | **jefe** | área | 2 fases, brotes | 4/3/4/4/3/5 + transformación | C |
| `cazador` | El Cazador Silvano → Sin Rostro | cazador cérvido | **jefe** | tirador + mordida | trampas, 2 fases | 5/6/6, mordisco 6, 5/4/6 + transformación | C |
| `brote` | Raíz sanadora | objetivo | objetivo | cura al jefe | — | 3 estados | C |
| `raiz_madre`, `puesto_caza` | Raíz principal, Puesto de caza | objetivo | objetivo | — | — | código | N (simples) |

**Variedad:** 9 comunes, 2 élites, 2 jefes. Dos comunes dependen de modelos 3D sin licencia (Tejedora, Ent).

## Zona 3 — Las Ruinas de Ceniza (sin arte: todo por código)

| ID | Nombre | Criatura | Rango | Rol táctico | Mecánicas | Arte actual | Necesidad |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `sabueso` | Sabueso de ceniza | bestia ígnea | normal | flanqueador | manada | perro 16 px recoloreado | N |
| `ceniciento` | Ceniciento | no muerto calcinado | normal | cuerpo a cuerpo | devora | esqueleto recoloreado | N |
| `piromante` | Piromante | humano | normal | tirador de la zona | aviva brasas | cultista recoloreado | N |
| `escoria` | Gólem de escoria | constructo | normal | tanque | charco, escudo | gólem ×1,25 | N ⚠ (metal fundido) |
| `salamandra` | Salamandra | reptil ígneo | normal | kamikaze | explota | código | N |
| `forjador` | Forjador caído | humano | normal | bruto | enfurece, escudo | código | N |
| `tirador` | Tirador de ceniza | humano | normal | control a distancia | trampas | código | N |
| `ascua` | Ascua viva | elemental | normal | molesto | se divide, regenera | código | N ⚠ (fuego: mejor como FX animado) |
| `verdugo` | Verdugo de ceniza | humano | **élite** | duelista | escudo | esqueleto ×1,35 | N |
| `inquisidor` | Inquisidor de ceniza | humano | **élite** | tirador | enfurece, trampas | cultista ×1,35 | N |
| `rey` | El Rey Calcinado → Avatar de la Pira | rey no muerto | **jefe** | área | 2 fases, braseros | cultista ×1,7 | N ⚠ (fase 2 de fuego) |
| `fundidora` | La Fundidora → al Rojo | constructo/humana | **jefe** | área | enfurece, válvulas | gólem ×1,7 | N ⚠ |
| `brasero`, `brasero_pira`, `valvula` | objetivos | objetivo | objetivo | — | — | pilar recoloreado | N (simples) |

**Variedad:** 8 comunes, pero tres comparten silueta de esqueleto/cultista y se distinguen solo por color: **es la
zona más débil visualmente**. Propuesta: priorizar 4 siluetas claramente distintas (sabueso, gólem de escoria,
piromante, salamandra) y los dos jefes.

## Abismo (sin arte salvo dos modelos 3D sin licencia)

| ID | Nombre | Criatura | Rango | Rol táctico | Mecánicas | Arte actual | Necesidad |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `vacio` | Errante del vacío | entidad | normal | cazador | parpadeo, atraviesa, cazador | código | N |
| `ojo` | Ojo del abismo | aberración | normal | tirador de la zona | mirada | código | N |
| `devorador` | Devorador | demonio | normal | bruto | devora, enfurece | modelo 3D, 8/10/10/4/12 | **L** R |
| `heraldo` | Heraldo del vacío | humano corrupto | normal | apoyo a distancia | rayo, aviva, escudo | código | N |
| `larva` | Larva abisal | ciempiés | normal | kamikaze | se divide, explota | modelo 3D, 8/6/6/5/8 | **L** R ⚠ (segmentos) |
| `guardian` | Guardián rúnico | constructo | normal | tanque | espinas, escudo | gólem ×1,2 | N |
| `centinela` | Centinela del Vacío | constructo | **élite** | muro | escudo, regenera | gólem ×1,45 | N |
| `mimico` | Mímico de runas | cofre vivo | **élite** | sorpresa | parpadeo, espinas | perro ×1,3 (!) | N |
| `devorarunas` | El Devorador de Runas → Hambre Sin Fondo | gusano | **jefe** | área | 2 fases, obeliscos | gusano ×1,9 | N ⚠ |
| `eco` | El Eco de los Caídos → Coro | coro espectral | **jefe** | área | regenera, 2 fases | fantasma ×1,8 | N ⚠ (varias figuras) |
| `obelisco`, `fragmento`, `alma_caida` | objetivos | objetivo | objetivo | — | — | código | N (simples) |

**Variedad:** 6 comunes (3 en la primera lista). Es la zona con **menos variedad** pese a ser la última; el mímico
reutiliza la silueta de un perro y contradice su nombre.

## Resumen para dirección artística

| Zona | Comunes | Élites | Jefes (con fase 2) | Objetivos | Con hoja propia | A producir (N) | A sustituir (L) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 11 | 2 | 2 | 3 | 16 | 2 objetivos | 0 |
| 2 | 9 | 2 | 2 | 3 | 14 (2 sin licencia) | 2 objetivos | 2 |
| 3 | 8 | 2 | 2 | 3 | 0 | 15 | 0 |
| Abismo | 6 | 2 | 2 | 3 | 2 | 11 | 2 |

**Prioridades propuestas:**
1. Sustituir los cuatro modelos sin licencia (Tejedora, Ent, Devorador, Larva).
2. Zona 3 completa: los dos jefes y cuatro siluetas comunes distintas.
3. Abismo: jefes, mímico y ampliar la variedad (proponer 2 comunes nuevos: un tirador que no sea un ojo y un
   invocador), porque es la zona final y la que menos enemigos tiene.
4. Zona 1: retoques (reposo del caballero, andar del Prior, abominación) y un segundo tirador.
5. Zona 2: herido de la Reina.

**Concepto que no conviene mantener:** la «Abominación» que se divide (animarla limpiamente en dos copias es caro;
proponer una división en «enjambre de huesos» como efecto) y los objetivos estructurales dibujados como pilar
genérico en todas las zonas (deberían reflejar a su jefe: brote, brasero, obelisco).
