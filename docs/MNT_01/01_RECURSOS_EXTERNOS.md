# MNT.01 · 1. Eliminación de recursos gráficos externos

**Fecha:** 8 de diciembre de 2026 · **Base:** `main` en `867389a` (ART.UI.09.1) · **Estado:** implementado y publicado.

## 1. Mensaje de atribución retirado

El pie de la portada (`#build`, solo visible en la pantalla de inicio) mostraba:

> versión … · escenario: «Stone Crypt» de dotplays, «Pixel Worlds» de SdavGha y «Forest» de Rafael Sewa (CC BY-NC-SA 4.0)

Ahora muestra solo la versión (`src/main.ts`). El comentario del pie en `src/ui/style.css` se ha actualizado.

## 2. Recursos de terceros localizados y su uso real

| Pack | Autor y licencia | Carpeta | Uso antes de MNT.01 |
| --- | --- | --- | --- |
| Stone Crypt FREE | dotplays · crédito agradecido, sin redistribución suelta | `public/iso/crypt` (56 PNG + `CREDITOS.txt`) | Solo `floor_flag.png`, `bone_pile.png` y `rubble.png` como textura tenue (24–32 %) del **mapa de respaldo** (`src/ui/frontArt.css`). El tablero clásico que lo usaba se retiró en ART.MAP.POC.04. |
| Pixel Worlds – 202 Dungeon, Castle & Mine Props | SdavGha · sin atribución obligatoria, sin redistribución suelta ni entrenamiento de IA | `public/iso/props` (25 PNG + `CREDITOS.txt`) | Ninguno desde ART.MAP.POC.04. |
| Forest – An Isometric asset pack | Rafael Sewa · **CC BY-NC-SA 4.0** | `public/iso/forest` (43 PNG + `index.json` + `CREDITOS.txt`) | `ground.png`, `o_tree35.png` y `o_tree51.png` en el mapa de respaldo de la Zona 2. |

El mapa ambiental ilustrado (ART.UI.08.7) solo cubre la Zona 1; las demás zonas usan el mapa de respaldo
(`.expedition-map.zone-N`), que es donde seguían cargándose esas texturas.

## 3. Cambios aplicados

- **Sustitución por recursos propios** en `src/ui/frontArt.css`:
  - Zona 1 y respaldo general: losa propia `public/tiles/z1_floor.png` (de la fase de arte de Zona 1) e iconos
    propios `icons/saco_huesos.png` y `icons/calavera.png`.
  - Zona 2: la misma losa con tinte verde, e iconos propios `icons/st_raices.png` y `icons/veneno.png`.
  - Zona 3 (`iso/ash`, generada desde imágenes del director) y Abismo (`obsidiana`, `obelisco`, `vacio`) ya eran propios.
  - Es una solución puente: el arte definitivo de cada mapa está especificado en las fichas 03–05.
- **Eliminados del repositorio**: `public/iso/crypt/`, `public/iso/props/`, `public/iso/forest/` (con sus
  `CREDITOS.txt`) y el conversor `tools/arte/bosque/convertir.py`, que solo servía para el pack «Forest».
- **Documentación**: `tools/arte/LEEME.md` sustituye las secciones de los packs por una nota de retirada; los informes
  históricos que los citan (`docs/VS_01_AUDITORIA_ZONA_1.md`, `docs/arte/ART_UI_01_INVENTARIO.md`,
  `docs/arte/ART.MAP.POC.04/ELIMINACION_TABLERO_CLASICO.md`) llevan una nota de cabecera en vez de reescribirse.
  `tools/arte/ceniza/convertir.py` ya no menciona «Pixel Worlds».
- **Compilación**: `dist/iso` solo contiene `ash`, `fx` y `units`. No había importaciones TypeScript de estos packs
  (el tablero que los importaba se retiró en POC.04), así que no quedaban imports obsoletos.

**Carpeta local del videojuego:** este trabajo se ha hecho en el repositorio. Las copias que existan en la carpeta
local del director desaparecen al sincronizar `main` (`git pull`); las copias sueltas fuera del repositorio (descargas
de los packs, ZIP originales) hay que borrarlas a mano, porque desde esta sesión no hay acceso a esa carpeta.

## 4. Recursos externos que siguen en uso (a sustituir por arte propio)

| Recurso | Dónde | Origen | Acción propuesta |
| --- | --- | --- | --- |
| Hoja del **Arquero** (héroe) `iso/units/archer_*.png` | `HERO_SHEETS.arquero` en `src/render/board.ts` | «Arcane archer», autor y licencia **sin confirmar** | Prioridad alta: es además el héroe con más diferencia entre ilustración y sprite. Ver ficha 07. |
| **Devorador** (Abismo) `demon_*.png` | `SHEETS.devorador` | modelo 3D sin licencia en el ZIP | Rediseño propio (ficha 08). |
| **Larva abisal** (Abismo) `centipede_*.png` | `SHEETS.larva` | modelo 3D sin licencia | Rediseño propio (ficha 08). |
| **Ent podrido** (Zona 2) `tree_*.png` | `SHEETS.ent` | modelo 3D sin licencia | Rediseño propio (ficha 08). |
| **Tejedora** (enemiga, Zona 2) `weaver_*.png` | `SHEETS.tejedora` | araña 3D, licencia sin confirmar | Rediseño propio (ficha 08). |

Mientras se usen, no se ha añadido ningún aviso porque ninguno de ellos tiene una licencia conocida que lo exija. Si
se confirma alguna que obligue a atribuir, se añadirá en un apartado de créditos, no en el pie de portada.

## 5. Atribuciones y licencias que se conservan (obligatorias)

| Elemento | Licencia | Ubicación |
| --- | --- | --- |
| Tipografía Lora | SIL OFL 1.1 | `public/ui/fonts/Lora-OFL.txt` |
| Tipografías de ART.UI.02.1 | SIL OFL 1.1 | `public/ui/art-ui-02-1/fonts/OFL.txt` |
| Skills de Three.js (`.claude/skills/threejs-*`) | MIT | `.claude/skills/THREEJS_SKILLS_LICENSE` (herramienta de desarrollo; no se publica en el juego) |
| Dependencias npm (`@supabase/supabase-js`, Vite, Vitest, TypeScript) | MIT / Apache-2.0 | sus licencias viajan en `node_modules`; Supabase se empaqueta en el juego |
