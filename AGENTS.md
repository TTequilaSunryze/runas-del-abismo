# AGENTS.md — Runas del Abismo

Guía para los agentes (y las personas) que trabajan en este repositorio: roguelike táctico por turnos en TypeScript, con
tablero en Canvas 2D, metaprogresión y partidas cooperativas con anfitrión que manda.

## Comandos

```bash
npm install
npm test        # suite completa: obligatoria antes de desplegar (el despliegue la exige)
npm run build   # tsc --noEmit + vite build: debe compilar limpio
npm run dev     # servidor local
```

Antes de dar por terminado cualquier cambio, ejecuta `npm run build`. Política de pruebas (desde RDA 1.0.02):

- **Durante el desarrollo**, valida con las pruebas focalizadas de lo que tocas (`npx vitest run tests/<archivo>`). No hace
  falta la suite completa en cada cambio ni añadir pruebas rutinarias; sí una prueba de regresión para cada error corregido.
- **Antes de publicar en `main`**, ejecuta la suite completa (`npm test`) y corrige lo que falle. El despliegue la repite y
  no publica nada si falla una prueba o la compilación.
- Conserva las pruebas existentes. Si una queda obsoleta por un cambio de reglas aprobado, adáptala manteniendo su
  intención; no la borres, no la omitas (`skip`) ni rebajes lo que comprueba sin justificarlo.
- Un defecto conocido y aplazado se deja escrito con `it.fails` y su incidencia: la prueba avisa cuando se corrige.
- La validación jugable habitual se hace manualmente.

## Flujo de git

1. `git pull` de la rama en la que trabajas.
2. Fusiona los cambios de `main` (`git fetch origin && git merge origin/main`) y resuelve los conflictos.
3. `npm test` y `npm run build`.
4. Commit con un mensaje descriptivo (qué cambia y por qué).
5. `git push` de la rama.
6. Integra la rama en `main` y publica `main` para activar el despliegue automático. Respeta las protecciones del repositorio y verifica el despliegue de Pages. Si una protección requiere PR, usa ese flujo y comunica cualquier bloqueo que impida completarlo.

Reglas:
- Cada fase va en su propia rama (`feature/…`) salvo que se indique lo contrario. Publica en `main` únicamente la integración de la rama validada. No hagas force push sin instrucción expresa.
- Un push a `main` lanza el despliegue (`.github/workflows/deploy.yml`): instala, pasa la suite completa, compila y solo
  entonces publica en Pages. `[skip ci]` en el mensaje lo evita: úsalo solo en cambios de documentación.
- Empieza la fase siguiente solo cuando se pida.

## Reglas permanentes

- **Código**: TypeScript estricto, limpio y documentado (los comentarios del proyecto están en español). Respeta los
  patrones existentes: sin arquitecturas paralelas ni catálogos o estados duplicados.
- **IDs estables**: enemigos, hechizos, runas, reliquias, nodos y evoluciones se referencian por id, nunca por su nombre.
- **Motor determinista**: el combate (`src/core/combat/engine.ts`, `rng.ts`) no tiene efectos secundarios imprevistos.
  Las previsualizaciones nunca cambian el estado ni avanzan el azar.
- **Metaprogresión intocable**: nunca borres, corrompas ni reinicies Meta ni el almacenamiento local o remoto (Ecos,
  mejoras, maestría, logros, colecciones, contratos).
- **Guardados**: cualquier cambio de esquema es retrocompatible, con migraciones limpias (`migrateRun`, `migrateRunes`).
  Los campos nuevos son opcionales y marcan la versión (`rhythm`, `noGear`, `runeSys`, `skillRunes`, `classV`…), así las
  partidas antiguas conservan sus reglas.
- **Idempotencia**: descubrimientos, contratos, misiones, colecciones y recompensas nunca se entregan dos veces por
  recargas, sincronizaciones o reintentos.
- **Supabase**: no toques tablas, RPC, políticas RLS, `SECURITY DEFINER` ni autenticación sin autorización explícita.
- **Cooperativo**: el anfitrión valida y aplica todas las acciones (`Session.apply` → motor → reenvío del `RunState`
  completo). Los clientes solo envían acciones. Cuidado con la pérdida o duplicidad de datos.
- **Balance**: no añadas poder permanente unilateralmente. Respeta casillas y placaje, la gestión de recursos y la
  asimetría de clases.
- **Render**: Canvas con escalado nítido (`image-rendering: pixelated`), *slicing* exacto de las láminas y orden de capas
  correcto (las unidades pasan por detrás de columnas, braseros y obstáculos).
- **Interfaz**: DOM modular de fantasía oscura (hierro forjado, pergaminos, tooltips, tarjetas). La interfaz lee los datos
  del motor y no repite sus reglas.

## Directiva artística obligatoria ART.001

Lee y aplica la [directiva ART.001](docs/arte/DIRECTIVA_ARTISTICA.md) antes de diseñar, implementar o revisar
cualquier cambio visible en el juego. Rige en todo el repositorio. Desde ART.GLOBAL.02 establece dos familias
complementarias de fantasía oscura: **interfaz ornamental de alta definición** (marcos, botones, paneles,
medallones, barras, cartelas, tooltips; bibliotecas A01–A16 y B01–B11, tipografía Lora) y **pixel art** (personajes,
enemigos, escenarios, iconos de hechizos, runas, reliquias y objetos). Las instrucciones anidadas pueden
concretar su aplicación, pero deben respetar su alcance y sus criterios de validación.

**Componentes ornamentales C01–C07 (ART.GLOBAL.03):** botones, pestañas, marcos, filas y barras de desplazamiento de
la interfaz ornamental se construyen sólo con las clases globales de `src/ui/ornamentalComponents.css`:
`.orn-btn` (C02; `.pri` → C01 acción principal; `.danger` → C03 destructiva; tamaños `.orn-sm`/`.orn-lg`),
`.orn-tab` (C04), `.orn-frame` (C05, con el contenido desplazable en `.orn-frame-body`), `.orn-row` (C06) y
`.orn-scroll` (C07). Usa `ornButton`/`ornButtonClass` de `src/ui/ornamental.ts`. No crees pieles de botón o marco
por pantalla ni vuelvas a los botones pixel o con degradados web en las superficies migradas; la composición por
pantalla va en `src/ui/ornamentalScreens.css`. Normas completas en ART.001 («Componentes ornamentales C01–C07»).

**Producción basada en imágenes originales aprobadas:** en todas las fases artísticas, aplica la
[directiva permanente de producción](.agents/skills/rda-pixelorama-art/SKILL.md#2-producción-basada-en-imágenes-originales-aprobadas).
Reutiliza primero los recursos aprobados y adapta los originales proporcionados por el director con Pixelorama.
Si faltan originales para una ilustración compleja, solicítalos con especificaciones y prompts en inglés y espera su entrega;
no los crees desde cero sin autorización expresa. Solo se permiten elementos técnicos simples de creación directa bajo ART.001.
Presenta comparativas y obtén aprobación explícita del director antes de integrar.

**ART.UI.CARD.001 — estabilidad estructural:** toda carta de una misma familia y pantalla comparte dimensiones y
áreas reservadas para categoría, título, ilustración, estadísticas, descripción, información adicional y acciones.
Los contenidos y estados no pueden cambiar su geometría ni desplazar el arte o botones. Las descripciones
excepcionalmente largas deben ofrecer consulta completa y accesible antes de elegir, sin reducir la fuente por debajo
de la legibilidad. Aplica la [directiva CARD.001](docs/arte/ART_UI_CARD_001.md) y verifica extremos reales a
1280×720 y 1920×1080; la estabilidad es un requisito de aprobación, no una optimización opcional.

## Mapa del código

| Ruta | Contenido |
| --- | --- |
| `src/core/combat/engine.ts` | motor de combate: turnos, movimiento, lanzamientos, daño (`hurt`), especiales |
| `src/core/combat/circuits.ts` | Arquitecto Rúnico 2.0: nodos, conexiones, activaciones, `circuitPlan` (motor, interfaz e IA) |
| `src/core/combat/ai.ts` | IA de enemigos, jefes y campeones |
| `src/core/combat/marks.ts` | marcas del tablero (glifos, nodos, sombras…) |
| `src/core/combat/runefx.ts` | efectos de combate de las runas, con sus límites de activación |
| `src/core/classes/` | clases, hechizos (`spells.ts`), fábrica de héroes y rediseños (`redesign.ts`) |
| `src/core/runes2.ts` | Sistema Rúnico 2.0: catálogo, compatibilidad (`runeProblem`) y resolución de habilidades |
| `src/core/evolutions.ts` | evoluciones mayores de personaje |
| `src/game/run.ts` | expedición: mapa, recompensas, tienda, `heroSpec`, `metaAction`, migraciones |
| `src/game/pace.ts` | ritmo de la expedición (mapa compacto, tempo, economía) |
| `src/game/session.ts` | sesión cooperativa (anfitrión y clientes) |
| `src/game/snapshot.ts` | copias locales: expedición en solitario (sin caducidad) y sala en línea (30 minutos), en claves separadas |
| `src/game/stages.ts` | escenarios ilustrados de combate: calibración, suelo, obstáculos, oclusión, luces (único tablero desde ART.MAP.POC.04); salas de la Zona 1 y catálogo `STAGES` |
| `src/game/stageZones.ts` | ART.MAP.07: los quince escenarios de las Zonas 2–4 (generado por `tools/arte/calibrar-escenarios-art-map-07.py`; no se edita a mano) |
| `src/game/stageKit.ts` | tipos y utilidades comunes de los escenarios (`StageDef`, `figFor`, corte del HUD) |
| `src/game/stageAssign.ts` | asignación determinista de escenario a cada combate por zona y tipo (`ZONE_STAGE_ROLES`), salas creadas y migración de combates guardados |
| `src/ui/mapZones.ts` | ART.MAP.07: fondo y dioramas del mapa de ruta de cada zona y correspondencia tipo de sala → diorama |
| `src/render/board.ts` | tablero en Canvas (proyección del escenario ilustrado) |
| `src/ui/` | pantallas, paneles y HUD |
| `tests/` | pruebas (`helpers.ts`: `autoplay`, `newRunClassic` para las reglas clásicas) |
| `FASE_*.md`, `docs/` | especificaciones e informes de cada fase |

## Skills del proyecto

- [`rda-pixelorama-art`](.agents/skills/rda-pixelorama-art/SKILL.md): skill de Codex de uso obligatorio antes de producir,
  adaptar, retocar o revisar arte en Pixelorama (PNG/PXO). Invocación explícita: `$rda-pixelorama-art`. Exige referencias
  visuales aprobadas, refinamiento y galería previa con aprobación del director antes de integrar recursos nuevos.
  Complementa ART.001; no sustituye sus requisitos ni autoriza iniciar una fase visual.

`.claude/skills/threejs-*`: skills de Three.js de [cloudai-x/threejs-skills](https://github.com/cloudai-x/threejs-skills)
(MIT, licencia en `.claude/skills/THREEJS_SKILLS_LICENSE`; copiadas del commit `0e18186`). Úsalas siempre que el trabajo
toque WebGL/Three.js: escenas, modelos glTF, shaders, posprocesado, rendimiento de GPU o fondos 3D. El tablero actual es
Canvas 2D y no depende de Three.js: no lo introduzcas sin que se pida.

## Pruebas

- Los tests que dependen de las reglas clásicas usan `newRunClassic` (sin el ritmo nuevo, el equipamiento ni las runas
  por habilidad).
- Para el cooperativo se usa un transporte en memoria y `vi.useFakeTimers()` (ver `tests/runas2.test.ts`).
- Al validar una mecánica, comprueba determinismo, idempotencia, migración y sincronización cuando corresponda.
