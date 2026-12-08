# MNT.01 · 4. Ficha técnica y artística — Mapa de expedición de la Zona 3 (Las Ruinas de Ceniza)

Base técnica (capas, anclajes, formatos, qué se comparte): ver la sección A de `03_MAPA_ZONA_2.md`.

## Identidad

Un reino entero convertido en brasas, con algo que aún reina sobre él. Tras el bosque, el grupo sale a **cielo
abierto bajo un techo de humo**: la escala sube (ciudadelas, murallas, puentes caídos) y el peligro es activo, el
suelo arde. Es el mapa más largo (13 filas, ≈26 nodos), así que la panorámica debe sostener varios planos de ruina.

**Paleta** (`ZONES[2]`): suelos `#3a2622` / `#30201d`, roca `#6a5048` · `#8a6a5c` · `#473430`, luz ambiente
`rgb(255,110,50)`. Acentos: lava `#ff8a30`, oro ennegrecido `#c89a3a`, ceniza clara `#b8a89a`.

**Recursos propios ya existentes** (`public/iso/ash`, a partir de imágenes del director): `ground.png` (suelo
repetible 256 px), `crack0–2.png` (grietas de lava), `wall00–11.png` (ciudadelas en ruinas), `prop_anvil.png`. Son
aprovechables como referencia de estilo y como capa de decorado del fondo, no como dioramas.

## Recursos a producir

| # | Recurso | Formato | Notas |
| --- | --- | --- | --- |
| Z3-M01 | Fondo panorámico | PNG 1920×768 | capital en ruinas en varios planos, ríos de lava, columnas de humo, ceniza cayendo; la silueta de un palacio/crisol en el fondo |
| Z3-M02 | Plataforma neutra | PNG 400×~330 | losa de basalto agrietada con vetas incandescentes y restos de mosaico real |
| Z3-M03…M12 | 10 dioramas de nodo | PNG 400×420–520 | combate, élite, forja, santuario, tesoro, mercader, descanso, desconocido, acontecimiento, jefe |
| Z3-M13 | Diorama de salida | PNG 400×~520 | grieta que desciende hacia una luz violeta (anuncia el Abismo) |
| Z3-M14 | 4–6 bloques flotantes | PNG ~190×100 | sillares con brasas |
| Z3-M15 | Sello (opcional) | PNG 478×314 | runas al rojo |

**Objetos identificadores propuestos:** combate = estandarte quemado y espada en la ceniza; élite = estatua de verdugo
con hacha; forja = gran crisol activo (la Zona 3 es la «zona de la forja»: puede ser el diorama más rico); santuario =
fuente seca con brasa sagrada; tesoro = arcón real fundido a medias; mercader = tienda de lona chamuscada con faroles;
descanso = refugio bajo un arco con lluvia de ceniza que no llega; desconocido = humo espeso; acontecimiento = trono
vacío o crónica en piedra; jefe = trono del Rey Calcinado o crisol de la Fundidora (neutro: puerta de palacio ardiendo).

**Animación recomendada (CSS, sin nuevos recursos):** parpadeo de brasas en la capa de iluminación, ceniza cayendo en
`atmosphere-front`. Evitar partículas que tapen los nombres de las salas.

**Requisitos técnicos:** idénticos a Zona 2 (mismos anclajes, rombo superior, contorno, luz). La luz de la lava viene de
abajo: mantener la luz principal arriba-izquierda y añadir solo rebote cálido inferior para no romper la coherencia de
volumen entre zonas.

**Prompt de partida (inglés):**

> Isometric pixel art floating island diorama, dark fantasy, burned kingdom of ash. Cracked basalt platform with glowing
> lava veins and broken royal mosaic, embers and falling ash. On top: {OBJECT}. Same top diamond and camera as reference
> platform, 400 px wide, transparent background, 1 px dark outline, top-left key light with warm bounce from below,
> charcoal and rust palette with molten orange accents, no text.
