# MNT.01 · 3. Ficha técnica y artística — Mapa de expedición de la Zona 2 (El Bosque Corrompido)

Este documento incluye el **análisis del mapa de Zona 1**, que sirve de base técnica para las fichas de Zona 3
(`04_MAPA_ZONA_3.md`) y del Abismo (`05_MAPA_ABISMO.md`).

## A. Cómo está construido el mapa de Zona 1 (referencia técnica)

**Código:** `src/ui/mapEnvironment.ts` (montaje y capas), `mapComposition.ts` (posición estable por semilla, sin
cruces), `mapNavigation.ts` (sello rúnico y estados), `mapCamera.ts` (arrastre y zoom), `mapAssetLayout.json`
(tamaños y anclajes), `mapEnvironment.css`. El grafo lógico sale de `src/game/expeditionMap.ts`; la capa ilustrada
**solo representa** el DOM semántico de `panels.ts` (no decide disponibilidad, votos ni revelación).

**Limitación actual:** `mountMapEnvironment` sale si `run.zone !== 0`. Las Zonas 2, 3 y Abismo usan el mapa de
respaldo (líneas SVG sobre una textura tenue). Integrar una zona nueva supone: (1) parametrizar el fondo y el
directorio de dioramas por zona, (2) añadir sus entradas a `mapAssetLayout.json`, (3) quitar la condición de zona.

### Capas (de atrás adelante)

| Capa | Contenido | Recurso Zona 1 |
| --- | --- | --- |
| `background` | paisaje a pantalla completa, `object-fit: cover`, pixelado | `map/backgrounds/catacombs.png` 1376×768 |
| `atmosphere-back` | degradado CSS de niebla (sin imagen) | — |
| `shadows` | sombra de cada diorama (la misma imagen desplazada +12/+18 px, oscurecida) | — |
| `locations` | dioramas (botones) + sello rúnico intercalado por profundidad | `map/dioramas/*.png` |
| `lighting` | halos, pulsos y partículas de la navegación (CSS) | — |
| `atmosphere-front` | viñeta radial CSS | — |

### Dioramas (nodos)

Cada nodo es una **plataforma flotante isométrica** de piedra con un objeto que identifica la sala, pintada sobre
transparente, ~400 px de ancho, con cuatro anclajes medidos: `west`, `east` (borde de la superficie), `surface_center`
(donde se apoya el sello) y `front`.

| Tipo de nodo | Archivo | Tamaño | Elemento identificador |
| --- | --- | --- | --- |
| Plataforma neutra | `platform_master` | 398×332 | superficie vacía (base de todas) |
| Combate | `combat` | 399×479 | espadas cruzadas, arcos rotos |
| Élite | `elite` | 399×479 | caballero de piedra con espada |
| Forja | `forge` | 401×506 | yunque y fragua |
| Santuario | `sanctuary` | 398×505 | altar luminoso |
| Tesoro | `treasure` | 398×487 | cofre |
| Mercader | `merchant` | 399×508 | puesto con lona |
| Descanso | `rest` | 398×422 | hoguera |
| Desconocido | `unknown` | 398×505 | símbolo velado |
| Acontecimiento revelado | `event` | 410×484 | atril con libro, velas |
| Jefe | `boss` | 400×513 | portal-calavera con ojos rojos (se dibuja ×1,18) |

En pantalla todas se normalizan para que el borde `west–east` mida `PLATFORM_SPAN = 384` px.

### Efectos y piezas compartidas

- `effects/runic_seal.png` 478×314: sello que marca las salas accesibles; se parte en mitad posterior/frontal
  para intercalarse con el diorama. Sus estados (disponible, activo, completado) son filtros CSS.
- `effects/runic_lighting.png` 384×57 y `effects/selection_ring.png` 384×227: preparados, no usados ahora.
- `bridges/stones/floating_stone_01…06(_light).png` (~150–200×90–116): **sin uso** desde que se retiraron los puentes
  (`mapConnections.ts` ya no se importa). Reutilizables como decorado flotante.
- `ui/context_panel.png` 556×350 y `ui/ornamental_divider.png` 710×54: sin uso en el mapa actual.

### Tamaño del grafo por zona (`EXPEDITION_PROFILES`)

| Zona | Filas | Combates por ruta | Desconocidas | Élites por ruta | Servicios (tienda/tesoro/santuario/forja) | Nodos medios |
| --- | --- | --- | --- | --- | --- | --- |
| 1 Catacumbas | 9 | 3–4 | 2–4 | 0–1 | 1/1/1/1 | ≈14,5 |
| 2 Bosque | 11 | 3–5 | 3–5 | 0–2 | 1/2/1/1 | ≈20 |
| 3 Ceniza | 13 | 4–6 | 4–6 | 0–3 | 2/2/2/2 | ≈26 |
| Abismo | 11 | 4–6 | 3–5 | 0–2 | 1/1/1/1 | ≈19 |

Más filas = un mundo más ancho: el fondo debe aguantar paneo lateral. Recomendación para Zonas 2–4: fondo de
**1920×768** (o dos paneles de 1376×768 que empalmen) para que la cámara no repita bordes.

### Qué se comparte y qué es propio de cada zona

| Elemento | Compartido | Propio de zona |
| --- | --- | --- |
| Geometría y anclajes de la plataforma (400 px, mismo rombo superior) | ✔ obligatorio | |
| Sello rúnico, halos, pulsos y partículas | ✔ (el color se ajusta por CSS) | variante opcional de color |
| Lógica de cámara, composición y navegación | ✔ | |
| Fondo panorámico | | ✔ |
| Base rocosa de las plataformas (material, raíces, goteo) | | ✔ |
| Objeto identificador de cada tipo de nodo | concepto común (espadas = combate, cofre = tesoro…) | ✔ redibujado en el material de la zona |
| Niebla/atmósfera (degradados CSS) | ✔ | valores de color por zona |
| Decorado flotante (piedras, restos) | ✔ las piedras actuales | variantes por zona |

**Transición entre zonas:** hoy, al vencer al jefe, se pasa al mapa siguiente con fundido. Se propone un
**diorama de salida** (la escalera de raíces que describe el texto de victoria de Zona 1) como décimo segundo
diorama de cada zona, colocado tras el jefe y visible al completarlo, y un **fondo de entrada** con el paisaje de la
zona siguiente al fondo, para que el descenso se lea en el propio mapa.

### Progresión ambiental de la expedición

| | Catacumbas | Bosque | Ceniza | Abismo |
| --- | --- | --- | --- | --- |
| Luz dominante | antorchas cálidas en violeta frío | verde enfermo, bioluminiscencia | brasas y lava | violeta/cian rúnico sin fuente |
| Profundidad percibida | bóveda subterránea | superficie, pero sin cielo (copas cerradas) | reino en ruinas a cielo abierto bajo humo | vacío sin suelo ni techo |
| Peligro | ruina y abandono | naturaleza hostil que observa | destrucción activa | disolución de la realidad |
| Saturación | baja | media | alta (naranjas) | baja con acentos intensos |

## B. Ficha de la Zona 2 — El Bosque Corrompido

**Identidad:** un bosque enfermo de savia negra donde los árboles observan. Tras salir de las catacumbas, la
expedición no encuentra alivio: la superficie está igual de muerta, pero viva de otra forma. Debe sentirse **más
abierto y más amenazante** que la Zona 1.

**Paleta:** suelos `#22321f` / `#1c2a1b`, roca `#4a5a3a` · `#66784e` · `#313f28`, luz ambiente `rgb(120,220,120)`
(de `ZONES[1]`). Acentos: verde ácido de la savia (`#9be05a`), magenta de las flores parásitas (`#c24a8a`),
negro-violeta de la savia (`#1a0f1f`).

### Recursos a producir

| # | Recurso | Formato | Notas |
| --- | --- | --- | --- |
| Z2-M01 | Fondo panorámico | PNG 1920×768 (mín. 1376×768), sin transparencia | bosque de troncos colosales sin cielo, niebla verde, ojos/brillos entre ramas, claros a diferentes alturas |
| Z2-M02 | Plataforma neutra | PNG transparente 400×~330 | mismo rombo superior que `platform_master`; base de tierra con raíces colgantes y musgo |
| Z2-M03…M12 | 10 dioramas de nodo | PNG transparente 400×420–520 | combate, élite, forja, santuario, tesoro, mercader, descanso, desconocido, acontecimiento, jefe |
| Z2-M13 | Diorama de salida | PNG transparente 400×~520 | sendero que se abre a un horizonte rojizo (anuncia Ceniza) |
| Z2-M14 | 4–6 piedras flotantes | PNG transparente ~190×100 | terrones con raíces, setas luminosas |
| Z2-M15 | Variante del sello (opcional) | PNG 478×314 | mismo trazado, runas con zarcillos |

**Objetos identificadores propuestos:** combate = cráneo de lobo clavado en estaca; élite = lobo alfa de piedra o
trono de zarzas; forja = yunque atrapado por raíces; santuario = árbol sagrado aún sano; tesoro = cofre medio
engullido por un tronco; mercader = carro cubierto de musgo con farol; descanso = hoguera bajo un tocón hueco;
desconocido = niebla verde con silueta indistinta; acontecimiento = piedra rúnica con ofrendas; jefe = árbol-madre con
corazón luminoso (Madre Raíz) o pabellón de caza con cornamentas (Cazador). Al haber dos jefes posibles, el diorama de
jefe debe ser neutro (un claro con un gran árbol hendido) o producir dos variantes.

**Requisitos técnicos:** misma proyección y rombo superior que Zona 1 (medir `west`, `east`, `surface_center` y
`front` en cada pieza y añadirlos a `mapAssetLayout.json`); contorno oscuro de 1 px; luz principal desde arriba a la
izquierda; nada importante fuera del rombo superior por encima de 520 px; sin texto.

**Reutilizable de Zona 1:** composición, cámara, sello, efectos, sombras, piedras flotantes (con tinte) y la
gramática de iconos de cada nodo.

**Prompt de partida para los originales (inglés):**

> Isometric pixel art floating island diorama, dark fantasy, corrupted forest. Circular earth platform with hanging
> roots and moss, black sap dripping, sickly green bioluminescent fungi. On top: {OBJECT}. Same top diamond and camera
> as reference platform, 400 px wide, transparent background, 1 px dark outline, top-left light, muted greens with
> acid-green and magenta accents, no text.
