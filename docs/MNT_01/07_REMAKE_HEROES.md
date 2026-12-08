# MNT.01 · 7. Auditoría y fichas de producción del remake de los ocho héroes

Contacto visual de los sprites actuales: `docs/MNT_01/capturas/heroes_sprites.webp` (primer fotograma de reposo de
cada héroe). Ilustraciones de referencia: `public/heroes/<clase>.jpg` (1920×1080) y `<clase>_retrato.jpg` (368×491).

## A. Estado técnico actual

Conviven **tres formatos** distintos, y es la principal causa de que los héroes no encajen entre sí ni en los
escenarios ilustrados:

| Formato | Héroes | Lámina | Celda | Pie | Dibujo en pantalla | Direcciones |
| --- | --- | --- | --- | --- | --- | --- |
| Rejilla 4×4 (`GRID_RIGS`, `src/render/gridrig.ts`) | Bárbaro, Carcelero, Acechador, Tejedora de Esferas, Pistolero, Arquitecto | `iso/units/<clase>_grid.png` 1408×832 + `_walk.png` y `_death.png` 1408×208 (4 fotogramas) | 352×208 | (0,5 · 0,95) de la celda | `tilePx = 128 / 0,72` → se reduce ≈ 3–4 veces | una (perfil derecho) + volteo |
| Hoja por animación (`HERO_SHEETS`, `src/render/board.ts`) | Hechicera Zorro | `zorro_<anim>.png`, tira horizontal | 128×128 | (64, 124) | ×2 | una + volteo |
| Hoja por animación | Arquero | `archer_<anim>.png` (+ `archer_arrow.png`) | 64×64 | (32, 48) | ×3 | una + volteo |

Consecuencias observadas:

- **Densidad de píxel distinta**: las láminas de rejilla están pintadas a alta resolución y se reducen ~3,5×, así que
  el pixel art se emborrona; la Zorro (×2) y el Arquero (×3) se amplían y muestran píxeles gruesos. En el mismo
  tablero hay tres tamaños de píxel.
- **Perfil plano en un tablero isométrico**: todos miran de lado y se voltean; nunca se les ve de espaldas ni en ¾.
- **Ritmos distintos**: rejilla a 170 ms (reposo 300–420), tiras de andar a 95 ms, hojas con su propio ritmo.
- **Animaciones incompletas**: Carcelero sin fila de herido; Pistolero y Acechador reutilizan otros fotogramas para el
  golpe; Bárbaro necesita capas de mutación y un avatar aparte.
- El **Arquero** usa una hoja de terceros sin licencia confirmada y no se parece a su ilustración (ver 01).

## B. Estándar propuesto para el remake (todos los héroes)

| Parámetro | Valor |
| --- | --- |
| Celda | **192×192 px**, pie en (96, 184), figura de reposo ≈ 150–160 px de alto (cabeza incluida, sin arma alzada) |
| Densidad | se dibuja exactamente a ×0,5 en el tablero de referencia (pixel art pensado para reducirse por la mitad con vecino más próximo), igual para los ocho y para los enemigos rehechos |
| Direcciones | **dos pintadas**: ¾ frontal (SE) y ¾ dorsal (NE); el volteo da SO y NO. Opcional de una sola dirección para efectos |
| Lámina | un PNG por animación, filas = direcciones (fila 0 SE, fila 1 NE), columnas = fotogramas, fondo transparente, sin bordes entre celdas |
| Animaciones mínimas | reposo 6 · andar 8 · ataque principal 6–8 · lanzamiento 6 · herido 3 · muerte 8 · victoria 4 (opcional) + las propias de la clase (abajo) |
| Ritmo | 100 ms por fotograma de acción, 160 ms en reposo; fotograma de impacto marcado en la ficha (equivale a `hit` de `GridAnim`) |
| Contorno | 1 px oscuro (`#15101f`) como los enemigos de Zona 1; el contorno de jugador lo añade el motor (`rim`) |
| Paleta | ≤ 32 colores por héroe, rampas compartidas para piel, metal y cuero; un color de firma por clase |
| Integración | nuevo `HeroSheetV2` en `gridrig.ts` que generaliza `GridRig` (filas = direcciones); `rigSequence`, `hit`, `deathStrip` y la tabla de hechizos → animación se conservan |

Así la altura en pantalla coincide con la actual (héroe ≈ 0,55 del ancho de casilla, apartado 2 de MNT.01) sin
reescalar a valores no enteros.

## C. Fichas por héroe

### 1. Bárbaro Desatado (`barbaro`)
- **Diseño actual:** guerrero nórdico corpulento, barba y melena castañas, torso desnudo con pinturas, capa de piel,
  brazaletes de cuero, falda de cuero y botas de piel. Espada colosal de una mano y media con runas grabadas cian
  (en la ilustración, rojas/fuego).
- **Silueta:** triángulo invertido, hombros muy anchos, espada que dobla su anchura en horizontal.
- **Paleta:** piel `#c98a62`, pieles `#8a7a68`, cuero `#6a4a30`, acero `#b8bcc8`, runa (unificar a rojo-fuego `#ff4a3a`).
- **Proporciones:** 5 cabezas, la más ancha del grupo.
- **Animaciones actuales:** reposo, furia, aura de furia (brillo aditivo), tajo/barrido, herido, andar (tira), muerte
  (tira), preparar mutación, golpe abisal; mutación por regiones (`barbaro_legs/heart/arms_l1_front_grid.png`) y avatar
  demoníaco completo (`barbaro_avatar_grid/walk/death.png`).
- **Conservar:** espada rúnica gigante, capa de piel, torso pintado, aspecto salvaje; la **cadena de mutación**
  (piernas, corazón, brazos, metamorfosis) es identidad de clase.
- **Propias de la clase:** furia (bucle), aura, salto, embestida, agarre; capas de mutación por región alineadas
  píxel a píxel con el cuerpo base; avatar completo con las mismas animaciones mínimas.

### 2. Carcelero de Almas (`carcelero`)
- **Diseño actual:** figura encapuchada sin rostro (ojos cian), armadura de placas oscura con cadenas, túnica hecha
  jirones, guadaña con hoja espectral cian y farol de almas al cinto.
- **Silueta:** vertical, capucha en punta y guadaña curva por encima de la cabeza.
- **Paleta:** acero ennegrecido `#2a3038`, tela `#1d2428`, alma `#5ef0d0`/`#9fe4bf`.
- **Animaciones actuales:** reposo, guadaña, cadena, magia de almas, golpes de Prisión; **sin herido**.
- **Conservar:** capucha sin rostro con ojos luminosos, guadaña espectral, cadenas, farol; el verde-cian espectral.
- **Propias de la clase:** lanzar y recoger la cadena, captura y liberación de almas (las almas orbitan con
  `prisonFx`), barrido de guadaña. Añadir **herido**.

### 3. Acechador de Sombras (`acechador`)
- **Diseño actual:** asesino con capucha baja y máscara, ropa ajustada negra con correas, dos dagas curvas.
- **Silueta:** agachada, compacta, piernas abiertas; la más baja del grupo.
- **Paleta:** negros `#1e1c24`–`#3a3640`, acero `#9aa0aa`; la ilustración añade violeta (`#8a5cff`) en ojos y sombra.
- **Animaciones actuales:** reposo, deshacerse en humo, dagas, voltereta (también al moverse), golpe espectral, eco;
  Sombra aparte (`acechador_shadow_idle/summon.png`).
- **Conservar:** dagas dobles, máscara, postura agazapada, la Sombra como doble.
- **Propias de la clase:** teletransporte (salida/llegada), invocar Sombra, ejecución; la Sombra con las mismas
  animaciones mínimas que el héroe en violeta translúcido.

### 4. Tejedora de Esferas (`esferas`)
- **Diseño actual:** hechicera de melena larga lavanda, túnica violeta oscura con bordados, mangas amplias, esfera
  arcana flotante en la mano.
- **Silueta:** vestido acampanado, mangas que caen; esferas en órbita.
- **Paleta:** violetas `#2c2048`–`#7a5cc0`, piel pálida, esfera `#c08aff` con núcleo blanco.
- **Animaciones actuales:** reposo, astral, conjurar, detonar, escudo de arcos, herido; andar y muerte con el nombre
  antiguo `tejedora_*`.
- **Conservar:** túnica violeta, melena, esferas orbitando; capucha de la ilustración como variante.
- **Propias de la clase:** canalizar, detonar, órbita (las esferas son efectos aparte: `tejedora_orb_*`).
- **Nota técnica:** renombrar las tiras `tejedora_walk/death` a `esferas_*` en el remake (hoy el nombre de archivo
  coincide con la enemiga Tejedora de la Zona 2).

### 5. Pistolero Arcano (`pistolero`)
- **Diseño actual:** sombrero de ala ancha, guardapolvo largo de cuero negro, chaleco con cinturones de cartuchos,
  revólver rúnico de cañón largo con brillo cian.
- **Silueta:** vertical con el faldón del abrigo abierto; el brazo extendido con el arma.
- **Paleta:** cueros `#2a2228`–`#4a3a38`, metal `#7a8aa0`, runa cian `#7cc0ff`; bufanda roja en la ilustración.
- **Animaciones actuales:** reposo, disparo (fogonazo), apuntar/cargar runas, rodar; recarga, preparar, apuntar y
  recuperar se componen reutilizando fotogramas.
- **Conservar:** sombrero, abrigo largo, revólver rúnico; **añadir la bufanda roja** de la ilustración como acento.
- **Propias de la clase:** recargar (con animación propia), fusión de balas (tres variantes de color en el fogonazo,
  ya existen como FX), voltereta lateral.

### 6. Arquitecto Rúnico (`arquitecto`)
- **Diseño actual:** anciano de barba larga blanca, túnica gris azulada con motivos rúnicos, bastón coronado por un
  cubo luminoso cian, mano libre con energía.
- **Silueta:** recta y alargada, bastón más alto que él.
- **Paleta:** túnica `#4a5868`–`#8a98a8`, barba `#d8d8d0`, runa `#6fe8ff`.
- **Animaciones actuales:** reposo, grabar glifo (de rodillas), golpe de bastón, gestos, herido.
- **Conservar:** barba, bastón con cubo, túnica rúnica; las gafas de la ilustración.
- **Propias de la clase:** inscribir (de rodillas), levantar muro, recolocar (gesto a dos manos), pulso.

### 7. Hechicera Zorro (`zorro`)
- **Diseño actual:** kitsune de pelo naranja con orejas de zorro, kimono rojo y dorado, **nueve colas** anaranjadas,
  llama azul en la mano.
- **Silueta:** las colas en abanico triplican su anchura; es el héroe más reconocible por silueta.
- **Paleta:** pelo/colas `#f0a040`–`#ffd8a0`, kimono `#a02828`/oro `#e0b050`, fuego zorro `#58c8ff`.
- **Formato actual:** hoja propia 128×128 a ×2, 12 animaciones (reposo, andar, ataque, encanto, salto, fuego zorro,
  ilusión, vórtice, colas, esencia, herido, muerte); el dibujo es mucho más pequeño que el resto del grupo.
- **Conservar:** las nueve colas, kimono rojo, llamas azules; el abanico de colas en las acciones.
- **Propias de la clase:** las 8 familias de hechizo actuales (`spellAnim`) pasan a ser filas del estándar.

### 8. Arquero (`arquero`)
- **Diseño de la ilustración:** cazador con capucha verde oscura, capa y peto de cuero, carcaj a la espalda, arco
  largo de madera; sobrio y realista.
- **Sprite actual:** hoja de terceros («Arcane archer») de 64 px con arco y capa **magenta**, de silueta y color sin
  relación con la ilustración; ×3.
- **Paleta objetivo:** verdes `#2a3a28`–`#5a6a48`, cueros `#5a4030`, madera `#8a6a40`, plumas blancas.
- **Animaciones actuales:** reposo 4, andar 8, disparo 7 (suelta en el 7.º), lanzamiento 4, herido 2, muerte 8; flecha
  propia `archer_arrow.png`.
- **Conservar de la mecánica:** el fotograma de suelta (`release`) y el proyectil propio; de la ilustración, la capucha,
  el carcaj y el arco largo.
- **Propias de la clase:** tensar/soltar, lluvia de flechas (disparo al cielo), trampa, flecha perforante.
- **Prioridad:** **la más alta** del remake (licencia sin confirmar y mayor distancia con su ilustración).

## D. Orden de producción recomendado

1. Arquero (licencia y coherencia). 2. Hechicera Zorro (escala). 3. Bárbaro (más dependencias: capas y avatar). 4–8.
Resto por popularidad en la telemetría. Cada héroe se aprueba con galería previa y comparativa en un escenario de
Zona 1 a 1280×720 y 1920×1080, conforme a ART.001 y la skill `rda-pixelorama-art`.

**Prompt de partida para los originales (inglés):**

> Pixel art character sprite sheet, dark fantasy tactical RPG, {HERO DESCRIPTION}. Two isometric 3/4 views: front-right
> and back-right. 192×192 cells, feet at the bottom centre, character about 155 px tall, 1 px dark outline, top-left
> light, max 32 colours, transparent background, no text. Animations as rows: {ANIMS}.
