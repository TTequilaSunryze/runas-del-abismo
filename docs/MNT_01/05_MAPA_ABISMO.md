# MNT.01 · 5. Ficha técnica y artística — Mapa de expedición del Abismo

Base técnica: sección A de `03_MAPA_ZONA_2.md`.

## Identidad

La lluvia no llega aquí. Bajo las ruinas se abre el lugar de donde salieron las runas y lo que se alimenta de ellas.
El Abismo es la **región más profunda y la que menos se parece a un lugar**: no hay suelo continuo, ni techo, ni
horizonte. Lo único sólido son fragmentos de las tres zonas anteriores arrastrados hacia abajo (piedra de catacumba,
raíces, sillares quemados) y la arquitectura rúnica que los mantiene suspendidos.

Es una zona opcional (se juega si el anfitrión la tiene desbloqueada): debe sentirse como un premio y como un final.

**Paleta** (`ZONES[3]`): suelos `#16121f` / `#120e1a`, roca `#3a2f57` · `#5a4a8a` · `#241c38`, luz `rgb(170,90,255)`.
Acentos: cian rúnico `#52d9d0` (el mismo de las invocaciones abisales), oro viejo `#c6a46b` (mímicos), rojo-magenta
`#ff4080` (devoradores). Mucho negro: el fondo debe ser la zona más oscura del juego.

## Recursos a producir

| # | Recurso | Formato | Notas |
| --- | --- | --- | --- |
| AB-M01 | Fondo | PNG 1920×768 | vacío violeta con remolino central, runas gigantes a la deriva, restos de las tres zonas cayendo, ninguna línea de horizonte |
| AB-M02 | Plataforma neutra | PNG 400×~330 | obsidiana tallada con anillo rúnico cian en el borde; la base se deshace en fragmentos que flotan |
| AB-M03…M12 | 10 dioramas de nodo | PNG 400×420–520 | mismo listado de tipos |
| AB-M13 | Diorama final (tras el jefe) | PNG 400×~540 | runa original sellada / grieta cerrándose: cierre de la expedición |
| AB-M14 | 6 fragmentos flotantes | PNG ~190×100 | uno por zona anterior + tres rúnicos |
| AB-M15 | Sello del Abismo | PNG 478×314 | mismo trazado, runas invertidas o incompletas (el sello «se alimenta») |

**Objetos identificadores propuestos:** combate = garras/zarpas emergiendo de una grieta; élite = mímico (cofre con
ojos) o centinela de obsidiana; forja = yunque que levita sobre un pozo de luz; santuario = cristal rúnico intacto;
tesoro = runas sueltas orbitando un cofre abierto; mercader = el mercader de siempre, pero translúcido (ha llegado
antes); descanso = la última hoguera, fría y azul; desconocido = ojo que se abre en la niebla; acontecimiento =
eco de un héroe caído (silueta de rodillas); jefe = boca/espiral (Devorador de Runas) o coro de siluetas (Eco).

**Animación recomendada (CSS):** deriva lenta vertical (2–4 px) de los fragmentos flotantes y de los propios
dioramas desfasada por nodo; sin bloquear la interacción y desactivada con `prefers-reduced-motion`.

**Requisitos técnicos:** idénticos al resto, pero con un cuidado adicional en el contraste: dioramas y fondo comparten
tonos oscuros. Reservar un **halo de recorte** (borde 1 px más claro que el fondo en la base de cada plataforma) y
comprobar la legibilidad de los nombres a 1280×720.

**Prompt de partida (inglés):**

> Isometric pixel art floating island diorama, dark fantasy, the Abyss beneath the world. Carved obsidian platform with
> a cyan runic ring on its rim, its underside crumbling into floating shards. On top: {OBJECT}. Same top diamond and
> camera as reference platform, 400 px wide, transparent background, 1 px dark outline, top-left light, near-black
> violet palette with cyan runic and magenta accents, no text.
