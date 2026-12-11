# ART.MAP.07 · Publicación

- Rama: `main` (trabajo directo sobre `main` por instrucción expresa, sin ramas adicionales ni force push).
  `main` estaba al día con `origin/main` (`5fb2dba`) antes de publicar.
- Commits de la fase, publicados con un único push:

| Commit | Mensaje |
| --- | --- |
| `9844637` | ART.MAP.07.1: prepara los recursos aprobados de las Zonas 2, 3 y 4 |
| `55773eb` | ART.MAP.07.3-5: veinte escenarios de combate, cinco por zona |
| `812d488` | ART.MAP.07.2: mapas de ruta propios en las cuatro zonas |
| `83a5bce` | ART.MAP.07: validación integral e informe |

- Despliegue: GitHub Actions «Compilación y despliegue a GitHub Pages», ejecución
  [48780190718](https://github.com/TTequilaSunryze/runas-del-abismo/actions/runs/48780190718) sobre `83a5bce`:
  `build` correcto (12:12:37–12:14:08 UTC) y `deploy` correcto (12:14:13–12:14:27 UTC).
- Verificación del sitio publicado (https://ttequilasunryze.github.io/runas-del-abismo/), abierto en el navegador del
  escritorio porque el entorno de trabajo no tiene acceso a ese dominio:
  - la portada muestra la compilación `83a5bce · 2026-12-11 12:13 UTC`;
  - responden 200 los recursos nuevos comprobados (`stages/bosque_claro`, `stages/ceniza_trono`,
    `stages/abismo_corazon`, `map/zones/bosque/background.jpg`, `map/zones/ceniza/boss.png`,
    `map/zones/abismo/unknown.png`);
  - el código publicado contiene el arte de mapas por zona y los ids de los escenarios nuevos.
  No se ha jugado una partida en el sitio publicado (la validación jugable se hizo en local, ver `INFORME.md`).
- Este documento se añade en un commit posterior con `[skip ci]` para no relanzar el despliegue.
