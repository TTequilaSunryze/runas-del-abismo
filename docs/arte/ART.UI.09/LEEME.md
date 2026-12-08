# ART.UI.09 — Remake integral del HUD de combate

> **Renombrado (ART.MAP.POC.04).** Este trabajo se entregó como «ART.UI.08.3» (commit `1337ce5`, 08/12/2026), pero ese
> identificador ya era el de las cartas de runas (`docs/arte/ART_UI_08_3_CARTAS_RUNAS.md`, `docs/evidencia/ART.UI.08.3/`,
> que no se tocan). Por decisión de dirección artística pasa a llamarse **ART.UI.09**. Los informes, capturas y vídeo de
> esta carpeta son los originales; los nombres antiguos que aparecen dentro de ellos (por ejemplo, `validar-art-ui-08-3`
> en `validacion.json`) se refieren a este mismo trabajo. El validador se renombró a `tools/arte/validar-art-ui-09.cjs`.

**Estado:** aprobado por dirección artística e integrado en `main` con ART.MAP.POC.04 (ver
`docs/arte/ART.MAP.POC.04/`). Desde esa fase, el recurso de clase se compacta a 1600 × 900 y 1280 × 720.

## 1. Qué cambia

Los grandes paneles del HUD anterior desaparecen: barra superior, columna de iniciativa, panel de intención y franja
inferior enmarcada. En su lugar hay componentes independientes sobre el escenario.

- El contenedor (`#h8`) no recibe el ratón: sólo cada componente.
- Los huecos entre componentes dejan seleccionar casillas.
- Todo se mide con `--u`: 1 px a 1920 × 1080 y 0,667 px a 1280 × 720. La composición es la misma en cualquier
  pantalla 16:9.

| Zona | Componente | Recursos reutilizados |
| --- | --- | --- |
| Arriba izquierda | Cartela con el nombre de la sala, la ronda y el tipo (Jefe, Élite, Laboratorio, Duelo); la zona y la sala, en el tooltip. Unos 300 × 85 px a 1080p, un 30 % menor que la referencia | Marco C05 (`marco-inventario`), Lora |
| Arriba izquierda | **Reliquias siempre visibles:** un marco por reliquia según su rareza, en tantas filas como haga falta. Contador leído del motor (eliminaciones, oro x/9, crítico…). Halo si está lista y rombo apagado si ya se usó este turno o combate. Descripción completa al pasar el ratón | Marcos de reliquia por rareza e iconos pixel originales |
| Arriba izquierda | Botón del laboratorio (sólo en entrenamiento), que despliega el panel de herramientas | C02 pequeño, marco C05 |
| Arriba centro | Iniciativa horizontal: retratos originales, marco destacado y más grande para quien juega. Banda azul para aliados y roja para enemigos, vida en su color, estados, «TÚ» y corona del jefe. Clic: ficha. Al pasar el ratón: resalta en el tablero (como antes). Se desplaza si no cabe | Marcos `retrato-normal` y `retrato-seleccionado` |
| Arriba centro | Avisos contextuales: turno, reloj, colocación, objetivos y refuerzos, fin de regeneración, muerte súbita, ataque anunciado, presagio, modificadores y bendiciones, conexión, «Empezar ya», «Pasar su turno» | Fichas con el filo de bronce |
| Arriba derecha | Medallones: ajustes, volumen (con su deslizador), registro, compañeros (sólo en grupo), mapa, ficha, ayuda y abandonar | B02 con iconos B07 y B11 |
| Arriba derecha (emergente) | **Ajustes:** barras de vida, vista isométrica (tablero clásico) y fin de turno automático. **Ayuda:** atajos y tutorial. **Compañeros:** retrato, vida con escudo (barra B04), PA, PM, estados y reliquias de cada héroe. Esc cierra | Marco C05, filas C06 |
| Arriba derecha (contextual) | Intención enemiga: sólo aparece cuando hay un ataque anunciado o la ficha de ese enemigo está abierta | Marco C05 |
| Abajo izquierda | Retrato circular ornamental, nombre, clase, **barra de vida existente sin cambios** con su valor, escudo con número, estados activos, oro y escofinas. Clic en el retrato: ficha | Anillo `medallon-hechizo`, `.hud-health` original |
| Abajo centro | Barra de hechizos: un marco por hechizo con su icono original y la tecla. Cada ranura muestra: <ul><li>coste de PA;</li><li>runas engarzadas;</li><li>usos por turno;</li><li>enfriamiento con su número;</li><li>estado seleccionado (halo), bloqueado (desaturado) o disponible.</li></ul>Hay hasta 6 ranuras vacías si faltan hechizos y la barra crece con todos los que haya. Al apuntar sale una línea con el nombre, el coste y el alcance, y «Cancelar». A la derecha, PA y PM | Marco C05, ranuras `cuadrado-*`, iconos originales |
| Abajo derecha | Recurso de cada clase (tambor, metamorfosis, ecos, prisión, balística, alquimia, esferas o nodos, glifos), sin cambiar su contenido, encima del botón | Paneles de clase existentes en marco C05 |
| Abajo derecha | «Fin de turno» o «¡Listo!» en la colocación, con estados disponible, desactivado y esperando. Unos 300 × 76 px a 1080p, un 25 % menor que la referencia | Botón principal C01 |
| Abajo derecha | Consumibles (con su lista completa), reloj y «Señalar» | Ranuras `cuadrado-*` |

Además, de forma flotante:

- el registro de combate se abre con el medallón del grimorio, está cerrado por defecto y aparece a la derecha;
- la ficha de unidad;
- el cartel del hechizo lanzado;
- el panel final del laboratorio;
- los tooltips de siempre.

**Mapa de funciones anteriores.** No se ha quitado ninguna. Sólo han cambiado de sitio:

| Función | Dónde estaba | Dónde está ahora |
| --- | --- | --- |
| Barras de vida y vista isométrica | Botones sueltos | Ajustes |
| Fin de turno automático | Botón suelto | Ajustes |
| Bendiciones y fichas de la expedición | Barra superior | Avisos |
| Oro y escofinas | — | Bajo los estados del héroe |
| Información de compañeros | Tooltips de la iniciativa y pestaña «Grupo» del registro | Siguen ahí, más la nueva ventana «Compañeros» |
| Zoom del tablero clásico | — | Bajo la cartela (en los escenarios no hay zoom) |

## 2. Escenarios: casillas recuperadas

La franja inferior pasa del 22 % al 16 % de la pantalla. Las esquinas superiores ya no tapan el suelo. En las salas,
los centros de casilla llegan ahora hasta el 83,8 % de la altura (`maxCenterY`).

Las casillas que quedan bajo algún componente se quitaron una a una con `exclude`. Para encontrarlas se midió el peor
caso de las ocho clases, a 1920, 1600 y 1280, con un hechizo apuntado, la intención enemiga visible y hasta tres filas
de reliquias. La Cripta, además, recupera pavimento delantero.

| Sala | Pisables en POC.03 | Pisables ahora | Excluidas por el HUD |
| --- | --- | --- | --- |
| Osario | 104 | 123 | 1 (bajo el recurso de clase) |
| Capilla Profanada | 80 | 90 | 0 |
| Cripta Inundada | 49 | 64 | 1 |
| Mazmorras del Olvido | 97 | 110 | 2 |
| Santuario Abisal | 66 | 99 | 3 |

`uiSafe` refleja la nueva franja (arriba 60, abajo 175). El modo de diagnóstico (F3) dibuja las cajas reales de los
componentes nuevos.

## 3. Validación (`validacion.json`)

Se usó `tools/arte/validar-art-ui-09.cjs` (entonces `validar-art-ui-08-3.cjs`) en cada sala, a 1920 × 1080 y 1280 × 720, con clics reales. El centro de
cada casilla pisable debe quedar libre de componentes (comprobado con `elementFromPoint`).

| Sala (héroes) | Casillas libres y bien señaladas | Movimiento | Fin de turno (clic) | Área | Final | Repetir | Cambio de resolución |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Santuario (4: bárbaro, arquero, acechador, pistolero) | 99/99 · 99/99 | ✔ | pasa al siguiente héroe; el HUD lo sigue | ✔ | victoria en la ronda 4 (jefe) / derrota | ✔ | 33/33 en tres tamaños |
| Osario (2) | 123/123 · 123/123 | ✔ | ✔ | ✔ | victoria / derrota | ✔ | 41/41 |
| Capilla (zorro, carcelero) | 90/90 · 90/90 | ✔ | ✔ | — ¹ | victoria / derrota | ✔ | 30/30 |
| Cripta (4) | 64/64 · 64/64 | ✔ | ✔ | ✔ | victoria / derrota | ✔ | 22/22 |
| Mazmorras (arquitecto, esferas) | 110/110 · 110/110 | ✔ | ✔ | ✔ | victoria / derrota | ✔ | 37/37 |

Ninguna casilla queda tapada por el HUD y no hay errores de consola. El tablero clásico funciona con el HUD nuevo y
conserva su sombra.

¹ Ni el zorro ni el carcelero tenían, en su primer turno, una habilidad con área que se pudiera lanzar.

**Otras comprobaciones** (en `estados/`):

| Caso | Qué se ve |
| --- | --- |
| Los ocho héroes (`heroes/`) | Cada clase con su recurso: tambor, metamorfosis, ecos, prisión, balística, alquimia del zorro, esferas y nodos. De 9 a 11 hechizos |
| Los cinco escenarios (`escenarios/`) | Grupo de 4 |
| Expedición real con `?escenarios` | Jefe en el Santuario en colocación («¡Listo!») y después en combate, con 14 reliquias en tres filas y sus contadores, y runas engarzadas en dos hechizos |
| Estados alterados | Quemadura, veneno ×2 y ralentización, escudo 14, vida al 55 %, un hechizo en enfriamiento, 2 PA y otro hechizo apuntado («Fuera de alcance») |
| Grupos de 1, 2 y 4 | Élite con 2 héroes en las Mazmorras; combate normal con 4 en la Cripta, con 8 unidades en la iniciativa |
| Cooperativo | Dos pestañas (anfitrión e invitada) con el transporte local, élite en la Capilla. Cada una ve su héroe; la invitada abre «Compañeros». El modo online (Supabase) no se puede alcanzar desde este entorno |
| Resto | Laboratorio desplegado, ajustes, ayuda, registro y tablero clásico |

Antes y después, lado a lado, en `comparativas/` (13 pares a 1920 y 13 a 1280).

Vídeo de combate completo: `video/combate-santuario-jefe-1920.mp4`, de 3 min.

- Muestra un grupo de 4 contra el jefe de la Zona 1, con cambios de turno, hechizos, oleadas y victoria.
- La grabación carga el navegador de pruebas: en el vídeo, el juego va más lento de lo real.

`npm run build` compila limpio. `tests/escenarios.test.ts` pasa sus 4 pruebas con las nuevas casillas.

## 4. Rendimiento (`rendimiento.json`)

Medido en Chrome sin tarjeta gráfica, el peor caso, durante 5 s en reposo, con el alcance visible y apuntando:

- Las cinco salas dan entre 55,8 y 60 FPS a 1920 × 1080 y entre 57,6 y 60 a 1280 × 720.
- Con el HUD oculto se mide lo mismo (59,2 frente a 59,8 FPS): la diferencia es ruido del rasterizado por software,
  no coste del HUD.
- El HUD no usa filtros sobre superficies grandes. Las sombras sólo están en iconos y textos pequeños, y la mayoría de
  los componentes son estáticos mientras se juega.

## 5. Archivos

| Archivo | Cambio |
| --- | --- |
| `src/ui/combatHud8.ts` | Componentes nuevos: cartela, avisos, iniciativa, medallones y ventanas emergentes. No cambia el combate |
| `src/ui/combatHud8.css` | Composición y medidas, bajo `#app.combatmode.hud8` |
| `src/ui/combat.ts` | Nuevo esqueleto de la pantalla, héroe, hechizos, recurso de clase, fin de turno y medición del tablero clásico. Ya no se muestra una selección de hechizo que no pertenezca al héroe activo |
| `src/ui/relicView.ts` | `relicTray()`: bandeja con contador y estado de activación, sólo de lectura |
| `src/ui/app.ts` | Acción `hudpop` |
| `src/ui/ctx.ts` | El registro empieza cerrado salvo que el jugador lo deje abierto |
| `src/game/stages.ts` | `maxCenterY`, `exclude`, `uiSafe` y pavimento delantero de la Cripta |
| `src/render/stageDiag.ts` | Cajas del HUD nuevo en el diagnóstico |
| `src/ui/stageCombat.css` | El laboratorio se puede desplegar en los escenarios y el medidor de FPS no tapa la cartela |
| `tools/arte/validar-art-ui-09.cjs` (entonces `validar-art-ui-08-3.cjs`) | Validación |

Reglas de combate, balance, ilustraciones y barra de vida: **sin cambios**.

## 6. Recursos gráficos que faltan (para dirección artística)

No se ha creado ningún recurso nuevo. Donde falta una pieza se ha usado la aprobada más cercana:

| Falta | Solución provisional | Prioridad |
| --- | --- | --- |
| Icono ornamental de «Ajustes» (engranaje) para el medallón B02 | Icono pixel del ojo (`hud_art_ojo`) dentro del medallón | Alta |
| Iconos HD de PA y PM (cristal ámbar y gota azul de la referencia) | Rótulos «PA» y «PM» en Lora | Media |
| Insignia HD de escudo con número (referencia: escudo junto a la barra) | Icono pixel `hud_art_escudo` con la cifra encima | Media |
| Marco HD cuadrado para los retratos de la iniciativa, normal y del turno activo | Marcos pixel `retrato-normal` y `retrato-seleccionado` (ART.UI.02) | Media |
| Cartela HD de cabecera (la de la referencia) | Marco C05 `marco-inventario` | Baja |
| Indicadores de reliquia «lista» y «usada» | Halo dorado y rombo apagado dibujados con CSS | Baja |
| Corona o marca de jefe para la iniciativa | Glifo ♛ | Baja |

## 7. Incidencias pendientes

1. **Recurso de clase sobre el fin de turno.** En la esquina inferior derecha llega hasta el 75 % de la altura a
   1280 × 720. Por eso hay 7 casillas excluidas en cuatro salas. Los paneles más grandes (prisión, tambor y
   metamorfosis) se desplazan por dentro a 1280 × 720.
2. **Nombres de los hechizos.** Como en la referencia, la barra sólo muestra iconos. El nombre está en el tooltip y
   en la etiqueta accesible. Con más de unos 13 hechizos a 1280 × 720, la barra se desplaza en horizontal.
3. **Tablero clásico.** Usa el mismo HUD. El tablero se coloca entre la iniciativa y la franja inferior. Conserva su
   sombra (`drop-shadow`), que por software cuesta FPS; no se ha cambiado porque está fuera del alcance.
4. **Cooperativo online.** Sólo se ha probado con dos pestañas y el transporte local; Supabase no es alcanzable desde
   este entorno.
5. **Registro.** Ahora empieza cerrado. Los jugadores que lo tenían abierto lo conservan.
6. **Iniciativa.** El orden y los retratos son los de siempre; queda pendiente el marco HD de la sección 6.
7. **Pruebas preexistentes.** Siguen fallando las mismas 5 de mapas y salas de evento que ya fallaban antes de este
   trabajo.
8. ART.GLOBAL.03 sigue pendiente de aprobación; no se ha iniciado.
