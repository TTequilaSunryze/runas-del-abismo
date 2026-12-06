# ART.GLOBAL.03 · Unificación ornamental de menús e inventarios

Estado: **integrada y publicada; pendiente de la aprobación visual final del director (Rodrigo).**
Base: `main` en `a8eec81` (ART.GLOBAL.02.3), comprobado al empezar; sin ramas nuevas ni cambios ajenos pendientes.

## 1. Resultado

Los menús, la selección de expedición y de héroe, la ficha lateral (inventarios), el resumen de combate, el tutorial
y la ficha del personaje usan ya los componentes ornamentales C01–C07 y Lora. No quedan botones pixel ni botones web
con degradado en esas superficies. Escenarios, ilustraciones, retratos y todo el pixel art (iconos de hechizos, runas,
reliquias y objetos) se conservan sin cambios.

| Superficie | Componentes |
| --- | --- |
| Menú principal | C01 Continuar (o Jugar sin partida activa), C02 Jugar con partida / Multijugador / Ajustes / Cuenta, C03 Abandonar partida y su estado armado «¿Seguro? Pulsa otra vez». Perfil en placa C06 con el retrato original en medallón B02 (nombre, título y emblema intactos). Logotipo y volumen B05 sin cambios. |
| Elegir expedición y reto diario | Cartas en C05, ilustraciones originales enmarcadas con C06 (dorado al pasar o enfocar), C01 «Iniciar expedición», C02 «Aceptar desafío», Lora en categoría, título, descripción y requisitos. «Volver» en C02. |
| Multijugador, ajustes, cuenta | Paneles C05, botones C01/C02, campos con borde de bronce y foco dorado. Volumen global B05 reutilizado. |
| Selección de héroe | Panel C05 (con desplazamiento C07 interior si un texto lo necesita), estadísticas en C06 con sus iconos originales, hechizos en C06 sin cortes de palabra, maestría con el marco B04 y su relleno en bronce, retratos del selector en C06 (el seleccionado en C06 dorado con halo), ascensión en placa C06 con el número en medallón B02, pasos −/+ y «Modificadores» en C02, «Confirmar héroe» en C01. Capas de modificadores y habilidades en C05 con fichas C06 (activas en dorado) y «Quitar todos» en C03. |
| Ficha lateral (inventarios) | Marco C05, cabecera con «Cerrar» (C02), pestañas C04 con los iconos B07/B11 aprobados, cuerpo con C07. Hechizos (Sistema Rúnico 2.0): nombre, coste, alcance, efecto y runas engarzadas en filas C06, sin el antiguo límite «0/4». Runas: Grimorio en C06 (gestión y engarce sin cambios). Reliquias: filas C06 con icono original, nombre, rareza, efecto, condición y contadores, cantidad variable sin ranuras vacías. Grupo: un C06 por integrante con vida B04 y reliquias sin marcos pixel. Equipo y mochila: casillas C06, acciones C01/C02/C03. |
| Resumen de combate | Cámara «Victoria» en C05 con Lora, «Ver resumen» C02, «Continuar» C01; hoja de resumen en ventana C05 con filas C06 (rondas, oro, botín, daño por héroe) y «Cerrar resumen» C02. Las cámaras de hechizos, runas y reliquias aprobadas no cambian. |
| Ventanas emergentes | Tutorial (C05, «Saltar» C02, «Siguiente» C01) y ficha del personaje (C05 con pestañas C04 y «Cerrar» C02). |

## 2. Originales C01–C07 (aprobados)

Copias byte a byte en `originales/`; 20 componentes separados, con fondo exterior transparente e interiores y texturas
opacos. La geometría de los estados se normalizó al estado normal de su familia (diferencias de 1–5 px de la lámina);
C01–C03 comparten exactamente la misma geometría.

| Lámina | Componentes (máster, px) |
| --- | --- |
| `C01-C03-botones-original.jpg` 1376×768 | C01, C02, C03 × normal, hover, pulsado (400×185) |
| `C04-pestanas-original.jpg` 1024×1024 | C04 normal, seleccionado, hover (890×266) |
| `C05-marco-maestro-original.jpg` 768×1376 | C05 normal (687×1273) |
| `C06-filas-original.jpg` 1024×1024 | C06 normal, hover, seleccionado (890×233) |
| `C07-desplazamiento-original.jpg` 1024×1024 | C07 pista (189×889), tirador normal, hover, pulsado (107×280) |

Maestros PNG RGBA a resolución original y proyectos PXO v8 en `maestros/` (26: los 20 originales y 6 derivados),
todos verificados ida y vuelta (Δ0). Detalle con sumas SHA-256 en `manifiesto.json`.

## 3. Recursos derivados

- **Estados deshabilitados** de C01, C02, C03, C04 y C06: derivados del normal (saturación 25 %, brillo 62 %).
- **Hover de C06**: +12 % de brillo y +10 % de contraste sobre el hover original (`C06.hover-contraste`).
- **Piezas de ejecución** (`public/ui/ornamental-global/c/`, 55 archivos WebP, 268 KiB):
  - botones y pestañas: remates fijos + tramo liso estirable (`border-image … fill / stretch`) y el ornamento central
    (rombos de C01–C03, cresta de C04) como pieza aparte con fundido lateral, superpuesta sin deformarse;
  - C05: nueve cortes sin los rombos laterales ni la muesca del filete superior, que van como piezas independientes;
    las uniones del relleno se funden en 18/12 px;
  - C06: nueve cortes simples;
  - C07: pista en tres piezas (remates + tramo) y tirador en cuatro (remates, tramo y rombo central). Anchura
    normalizada: el tirador ocupa el 64 % del ancho de la pista, centrado en su canal. **Ajuste técnico de
    legibilidad**: las piezas del tirador se aclaran un 22 % (los maestros no cambian), porque a 16–18 px pista y
    tirador comparten material y tono y el tirador no se distinguía.
- Galería de estados con el CSS real del juego: `galeria/componentes-1280.png` y `componentes-1920.png`.

## 4. Sistema de componentes

- `src/ui/ornamentalComponents.css`: C01–C07, estados, foco (halo dorado `--orn-focus`), tamaños y movimiento reducido.
  Las propiedades que definen la identidad del componente llevan `!important` para imponerse a las pieles heredadas
  (pixel y web) sin tocar sus archivos.
- `src/ui/ornamentalScreens.css`: sólo composición y tipografía por pantalla.
- `src/ui/ornamental.ts`: `ornButton`, `ornButtonClass` y precarga de los estados de interacción (sin parpadeo).
- Normas de uso en ART.001 («Componentes ornamentales C01–C07») y en `AGENTS.md`.

## 5. Archivos modificados

Código: `src/ui/ornamental.ts`, `src/ui/screens.ts`, `src/ui/panels.ts`, `src/ui/runes2.ts` (nuevo `spellbook2`, sólo
lectura; Grimorio en C06), `src/ui/relicView.ts` (nuevo `relicList`, sólo lectura), `src/ui/rewardChamber.ts` (sólo la
cámara «Victoria» y su hoja de resumen). Nuevos: `src/ui/ornamentalComponents.css`, `src/ui/ornamentalScreens.css`.
Recursos: `public/ui/ornamental-global/c/`. Herramientas: `tools/arte/preparar-art-global-03.py`,
`tools/arte/pantallas-art-global-03.cjs`, `tools/arte/galeria-art-global-03.cjs`. Documentación: esta carpeta,
`docs/arte/DIRECTIVA_ARTISTICA.md`, `AGENTS.md`. Ningún recurso anterior se ha eliminado.

No se han tocado: motor, reglas, balance, recompensas, economía, progresión, guardados, Supabase, sincronización, mapa
(banda B01, cartela, salas, fila de reliquias de ART.GLOBAL.02.2), HUD de combate, cámaras de recompensas aprobadas,
acontecimientos, mercaderes, santuarios ni forjas.

## 6. Decisiones técnicas

1. **El marco C05 nunca es el contenedor que se desplaza.** Un contenedor con desplazamiento recorta a su área de
   relleno los rombos y la muesca (que están sobre el borde) y además los cuenta como desbordamiento. El contenido largo
   va en `.orn-frame-body.orn-scroll` (selección de héroe, capas de modificadores y habilidades, ficha del personaje).
2. **Ficha lateral algo más ancha**: `clamp(500px, 34vw, 620px)` (antes `min(400px, …)`). Con 400 px la quinta pestaña
   («Grupo» en expediciones con equipo) quedaba fuera del panel antes de esta fase. «Cerrar» pasa a una cabecera propia.
3. **Cinco pestañas**: en expediciones con equipo, las pestañas no seleccionadas con icono muestran sólo el icono; el
   rótulo sigue disponible para lectores de pantalla.
4. **Pestaña Hechizos del Sistema Rúnico 2.0**: muestra las runas por hechizo y no el antiguo contador global «0/4»,
   que contradecía el sistema sin límite fijo. Las partidas clásicas conservan su vista.
5. **Selector de héroes**: ancho de retrato `clamp(84px, 6.9vw, 132px)` para que la ficha quepa sin desplazamiento a
   1280 × 720; los nombres se parten sólo entre palabras y nunca con puntos suspensivos.
6. **Maestría**: reutiliza el marco B04 y su relleno con un filtro bronce (sin recurso nuevo).
7. **Firefox** no admite barras ornamentales: usa `scrollbar-color` con el bronce de C07. Las barras horizontales
   (lámina vertical) usan el bronce liso.
8. Se retiran los emojis de los títulos de la ficha del personaje (📊, 👥) y del Grimorio (📖).

## 7. Validación

Capturas reales a 1280 × 720 y 1920 × 1080 (`comparativas/` antes/después, 37 pantallas × 2 resoluciones;
`capturas/despues/`), con `tools/arte/pantallas-art-global-03.cjs`: portada con y sin expedición, confirmación de
abandono, tutorial, elegir expedición y reto diario (hover y teclado), multijugador, ajustes, cuenta, los ocho héroes,
ascensión, modificadores, hechizos (con y sin runas), runas (vacío y muchas), reliquias (0 y 30, con desplazamiento),
grupo en cooperativo de 2 y 4, equipo y mochila con la confirmación de abandonar expedición, resumen de combate y su
hoja. También con movimiento reducido (`mediciones/pantallas-movimiento-reducido.json`).

- **Mediciones** (`mediciones/pantallas-despues.json`): 0 textos cortados, 0 controles fuera de pantalla, 0
  solapamientos entre controles y 0 botones o pestañas con altura distinta de la de su componente, en las 76 capturas.
  Antes de la fase había solapamientos en la ficha lateral y la pestaña «Grupo» quedaba fuera con cinco pestañas.
- **Estados**: galería con normal, hover, pulsado, deshabilitado y seleccionado; hover y foco capturados en pantalla.
- **Teclado**: orden de tabulación del menú y de la selección de héroe recorrido con foco visible en cada control.
- **Errores de página**: ninguno.
- **Compilación**: `npm run build` limpia (tsc + vite).
- **Pruebas**: suite completa antes (main `a8eec81`) y después: 1090 pruebas, 1041 correctas, 47 fallidas, 2 omitidas.
  Las listas de fallidas son **idénticas** (`mediciones/pruebas-fallidas-main-a8eec81.txt`, con el mensaje de cada una,
  y `pruebas-fallidas-despues.txt`). Se identificaron una a una: todas son de lógica de expedición (generación de salas,
  fases, archivo, contratos, telemetría y despliegue: 18 esperan un combate donde el ritmo compacto genera un
  acontecimiento, 5 comparan umbrales numéricos, 3 leen un combate nulo…). Sólo `v4` y `v5` importan módulos de
  interfaz y sus cuatro fallos son de reglas (fase, jaula, mapa sin hogueras, espera del anfitrión), no de presentación.
  Ninguna regresión nueva.

## 8. Incidencias

- **Oro del resumen de combate (preexistente, documentada sin tocar la economía).** La cifra «Oro +N» de la cabecera de
  la cámara «Victoria» es `report.gold`, el oro común del combate. El botín en oro de las expediciones sin equipo
  (`dropGold`) y las bonificaciones de reliquias se suman al héroe aparte y sólo aparecen como filas del botín. Por
  tanto el héroe recibe más de lo que dice la cabecera: en 20 casos comprobados con el motor (semillas 8, 11, 23, 31
  y 44, combate y élite, dos héroes) 17 discrepan; p. ej. cabecera +45, recibido +75 (+30 de botín). Detalle en
  `mediciones/coherencia-oro-resumen.tsv`. La hoja de resumen sí lista el botín en oro en su propia fila. Corregirlo
  bien requiere que el motor guarde el total por héroe en el informe: queda pendiente de decisión.
- **Pixelorama no está disponible en este entorno.** Los PXO se generan con la estructura de Pixelorama v1.2.4 y se han
  verificado ida y vuelta leyendo sus capas, pero **no se han abierto en Pixelorama**.
- No hay icono ornamental aprobado para «Reliquias»: su pestaña va sin icono (no se ha creado ninguno).

## 9. Limitaciones y pendientes

- Fuera de alcance y sin migrar: pestañas del Asentamiento (Archivo, Tienda, Logros, Salón, Amigos, Reto diario como
  clasificación), sala de cooperativo, acontecimientos, mercaderes, santuarios, forjas y HUD de combate.
- A 1280 × 720 los rombos laterales del marco C05 miden unos 16 × 34 px y se perciben como un detalle discreto.
- Para el director: valorar el ancho de la ficha lateral, las pestañas sólo con icono en el caso de cinco y el
  aclarado técnico del tirador C07.

## 10. Publicación

- Commit en `main`: `958b04e` (sobre `a8eec81`, sin cambios ajenos pendientes; sin ramas nuevas).
- Despliegue de GitHub Pages: ejecución `47693372906`, *build* y *deploy* correctos.
- **Comprobación de la web publicada: no realizada.** Este entorno no puede acceder al sitio publicado (el proxy lo
  bloquea), así que el despliegue se confirma por el resultado de la ejecución, no por una visita a la web.
