# MNT.01 — Mantenimiento, preparación de contenido y planificación de las próximas fases

**Fecha:** 8 de diciembre de 2026 · **Base:** `main` en `867389a` (ART.UI.09.1) · Trabajo directo sobre `main`.

## Implementado y publicado

| # | Apartado | Documento | Código |
| --- | --- | --- | --- |
| 1 | Eliminación de recursos gráficos externos y del mensaje de atribución | [01_RECURSOS_EXTERNOS.md](01_RECURSOS_EXTERNOS.md) | `src/main.ts`, `src/ui/frontArt.css`, `src/ui/style.css`; borrados `public/iso/{crypt,props,forest}`, `tools/arte/bosque` |
| 2 | Jerarquía visual normal 100 % · élite 130 % · jefe 170 % (con tope por proporción natural) | [02_JERARQUIA_VISUAL_ENEMIGOS.md](02_JERARQUIA_VISUAL_ENEMIGOS.md) | `src/render/board.ts`, `src/render/sprites.ts` |

## Especificaciones, auditorías y propuestas

| # | Apartado | Documento |
| --- | --- | --- |
| 3 | Mapa de expedición de Zona 2 (incluye el análisis técnico del mapa de Zona 1) | [03_MAPA_ZONA_2.md](03_MAPA_ZONA_2.md) |
| 4 | Mapa de expedición de Zona 3 | [04_MAPA_ZONA_3.md](04_MAPA_ZONA_3.md) |
| 5 | Mapa de expedición del Abismo | [05_MAPA_ABISMO.md](05_MAPA_ABISMO.md) |
| 6 | 15 escenarios de combate (5 por zona) | [06_ESCENARIOS_COMBATE.md](06_ESCENARIOS_COMBATE.md) |
| 7 | Remake de los ocho héroes | [07_REMAKE_HEROES.md](07_REMAKE_HEROES.md) |
| 8 | Catálogo de enemigos | [08_CATALOGO_ENEMIGOS.md](08_CATALOGO_ENEMIGOS.md) |
| 9 | Sistema de reliquias | [09_AUDITORIA_RELIQUIAS.md](09_AUDITORIA_RELIQUIAS.md) |
| 10 | Rejugabilidad | [10_AUDITORIA_REJUGABILIDAD.md](10_AUDITORIA_REJUGABILIDAD.md) |
| 11 | Preparación de la fase de balance | [11_PREPARACION_BALANCE.md](11_PREPARACION_BALANCE.md) |

Capturas y hojas de contacto en `capturas/`.

## Conclusiones principales

- **Recursos externos:** los tres packs del aviso solo se usaban como textura tenue del mapa de respaldo; se han
  sustituido por recursos propios y eliminado. Quedan cinco hojas de terceros sin licencia confirmada (Arquero héroe,
  Tejedora, Ent, Devorador, Larva), identificadas para sustituir.
- **Jerarquía:** élites ≈ 1,5 y jefes ≈ 1,95 veces la altura de un enemigo normal, sin desbordar los escenarios.
- **Arte pendiente más urgente:** escenarios propios para Zonas 2–4 (hoy todas juegan en las 5 salas de
  Catacumbas), Zona 3 y Abismo completos en enemigos, y el remake del Arquero.
- **Reliquias:** 4 / 7 / 12 por expedición en rutas prudente / media / codiciosa; el caso de 3 reliquias ante el jefe
  de Z2 es el comportamiento esperado. Propuesta: tesoro, acontecimientos de Z2–4 y elección en el jefe → 8–10 en
  ruta media.
- **Rejugabilidad:** clases, runas y cooperativo son la fortaleza; Zonas 2–4 (acontecimientos, escenarios,
  enemigos) y las sinergias de reliquias son la debilidad.

## Validación

- `npm run build`: compila limpio.
- Pruebas focalizadas de render (`tests/pistolero2.test.ts`): correctas. `tests/iso.test.ts` falla al cargar
  igual que antes del cambio (`addEventListener` no existe en el entorno de pruebas al importar `sfx.ts`): fallo
  previo, no introducido por MNT.01.
- Capturas de laboratorio a 1600×900 en Santuario y Capilla con jefe y élite.

## Publicación

Ver [PUBLICACION.md](PUBLICACION.md).
