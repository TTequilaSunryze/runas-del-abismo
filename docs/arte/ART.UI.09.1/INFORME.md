# ART.UI.09.1 · Corrección integral de la interfaz de combate, unificación artística y escala de escenarios

Fase ejecutada directamente en `main` por autorización expresa de dirección artística. La pantalla de selección de ruta
es la referencia obligatoria. Las mecánicas, el balance y los guardados no cambian: todos los cambios son de presentación.

Carpetas:

| Carpeta | Contenido |
| --- | --- |
| `capturas/referencia/` | pantalla de selección de ruta (referencia) antes y después, a 1920, 1600 y 1280 |
| `capturas/hud-antes-despues/` | el mismo combate (Cripta, 4 héroes) con el HUD anterior y el nuevo, a 1920, 1600 y 1280 |
| `capturas/escenarios/` | las 5 salas con el grupo de 4 y los personajes al 50 %, a 1920, 1600 y 1280 |
| `capturas/heroes/` | los 8 héroes con su recurso de clase, a 1920, 1600 y 1280 |
| `capturas/submenus/` | ventanas, menús desplegables, tooltips, ficha, mapa del acto, registro, abandono y recompensas |
| `capturas/expedicion/` | submenús de la expedición (inventario, runas, reliquias, grupo, resumen, ajustes, portada) |
| `capturas/reliquias/` | combate de una expedición real con 14 reliquias y su tooltip |
| `resultados/` | validación automática (JSON), pruebas y comparación con la línea base |

## 1. Resumen de cambios

### Banda superior compartida (B01)
- El combate usa la misma banda que el mapa (`topBar` en `src/ui/panels.ts`): lugar, oro y escofinas, barra de vida B04
  y medallones B02 de sistema (relato, volumen con su deslizador, grimorio, ficha, ayuda y abandonar).
- En el combate la vida es la del **héroe del jugador local** (cooperativo incluido) con la previsualización del
  sacrificio del Bárbaro (`hpBar` con `after`: tramo «antes» en la misma barra B04). La barra de vida inferior antigua
  se retiró.
- Lugar: «Zona N · nombre» en expediciones, «Duelo: A contra B» en arena y «Laboratorio de combate» en el modo de pruebas.
- Abandonar pide confirmación con el botón destructivo C03 («¿Seguro? Pulsa otra vez» / «Termina para todos» en coop).

### Cartela, reliquias, iniciativa y avisos
- Cartela del escenario con la placa de «Las Catacumbas Olvidadas» (`.map-zone-cartela`, `placa-rareza.png`):
  nombre de la sala, ronda y tipo de encuentro (normal, élite, jefe, laboratorio).
- Reliquias siempre visibles bajo la cartela con su icono original y el anillo de rareza aprobado
  (`circulo-comun/raro/legendario.png`); contador sobre medallón B02, estados «lista» y «gastada», tooltip global
  ornamental. Hasta tres filas (14 reliquias en la captura) sin invadir la superficie táctica.
- Iniciativa horizontal bajo la banda con los marcos de retrato aprobados (`retrato-normal/seleccionado.png`) y los
  retratos originales; gema azul (aliado), roja (enemigo) y dorada (tú); corona para jefes; caídos atenuados.
- Avisos (turno, colocación, refuerzos, reloj, conexión, objetivo) con la cartela B08 (`aviso.png`) y Lora; los
  descubrimientos del Archivo usan la misma cartela en todas las pantallas (centrados fuera del combate y a la derecha en
  el combate, donde no tapan la iniciativa).

### HUD inferior
- Abajo a la izquierda: retrato circular (medallón B02), nombre, clase y estados. Sin barra de vida ni oro.
- Barra de hechizos más grande: marco circular HD de hechizo (`medallon-hechizo.png`) con el icono original, coste de PA
  dentro del marco sobre un medallón pequeño, atajo, usos, runas y espera. De 8 a 14 hechizos pasan a dos filas sin
  encoger los marcos; las ranuras vacías conservan el marco.
- PA, PM y escudo en medallones B02 con color propio (azul, verde y gris) y su sigla.
- Recursos de clase de los 8 héroes: Lora en todo el panel, fichas y ranuras con la fila C06 (normal, seleccionada,
  deshabilitada) en lugar de los cuadrados pixel de ART.UI.07, progreso con medallones B02. Sin barras de desplazamiento,
  sin texto cortado; a 1280 × 720 el panel es más ancho y compacto para no superar la altura del marco de hechizos.
- Botón de fin de turno C01 único para colocación («¡Listo!»), listo, fin de turno, espera, turno enemigo y coop.

### Submenús
- Componentes C01–C07 en todo el juego: los 111 botones heredados (`mini`, `pri`, `sq`, `danger`) de combate,
  expedición, runas, comerciante, asentamiento y avisos pasan a `.orn-btn` (C02, C01 o C03; `.orn-sm` para los
  pequeños). El estado `.on` de los botones conmutables usa la imagen «pulsado» de C02.
- Ficha de unidad (`#uinspect`): marco C05, vida con la barra B04, estadísticas en filas C06, cierre C02.
- Registro de combate: pestañas C04, entradas con regla dorada, sin barra de desplazamiento visible.
- Desplegables del combate (grupo, ajustes, ayuda), intenciones y tooltips: marco C05 y Lora.
- Mapa del acto consultado desde cualquier pantalla: marco C05, título Lora y cierre C02.
- Ficha del personaje, recompensas, victoria/derrota, resumen, inventario, runas y ajustes ya eran ornamentales
  (ART.GLOBAL.03 y ART.REW): se verificaron con las nuevas capturas.

### Escenarios y personajes
- Personajes al 50 % (`UNIT_SCALE = 0.5` en `src/render/board.ts`), aplicado al dibujo alrededor del punto de apoyo:
  pies, sombras, anillos de selección, oclusión, animaciones y diferencias de tamaño naturales se conservan. Las barras
  de vida y los nombres se reducen menos (0,72) para seguir legibles. El contorno se aligera (1 px, alfa 0,38).
  La escala es solo visual: casillas, alcances y zonas de clic no cambian.

## 2. Limitación de las ilustraciones (encuadre)

Las cinco ilustraciones ya se muestran **completas**: el lienzo usa *cover* en 16:9 y el recorte es de un 0,8 %
(osario 1672 × 941; capilla, cripta, mazmorras y santuario 1376 × 768). No hay margen de imagen para alejar la cámara.
La reducción de los personajes al 50 % da casi todo el efecto de «perspectiva más alejada», pero un encuadre realmente
más abierto exige **ampliar las ilustraciones** (más arquitectura alrededor de la sala, mismo punto de fuga y misma
rejilla). Hace falta que dirección artística entregue versiones extendidas (sugerencia: 2400 × 1350 o mayor, con la sala
actual centrada y al ~70 % del ancho) para recalibrarlas en `src/game/stages.ts`.

## 3. Componentes reutilizados

| Componente | Recurso | Uso nuevo |
| --- | --- | --- |
| B01 banda | `ornamental-global/banda.png` | banda del combate |
| B02 medallón | `medallon-normal/hover/seleccionado.png` | sistema, PA/PM/escudo, retrato, costes, contadores de reliquias, pips de clase |
| B04 vida | `vida-marco.png`, `vida-relleno.png` | vida del héroe local, ficha de unidad |
| B08 aviso | `aviso.png`, `aviso-centro.png` | avisos de combate y del Archivo |
| C01–C03 | `c/boton-*.webp` | fin de turno, 111 botones heredados, abandonar |
| C04 pestaña | `c/pestana-*.webp` | registro de combate |
| C05 marco | `c/marco-inventario.webp` | desplegables, ventanas, ficha de unidad, mapa del acto |
| C06 fila | `c/fila-*.webp` | recursos de clase, estadísticas de la ficha |
| Placa de zona | `rewards-ornamental/placa-rareza.png` | cartela del escenario |
| Marco de hechizo | `rewards-ornamental/medallon-hechizo.png` | barra de hechizos |
| Anillos de rareza | `rewards-ornamental/circulo-*.png` | reliquias del combate |
| Marco de retrato | `art-ui-02/retrato-normal/seleccionado.png` | iniciativa |

No se ha creado ningún recurso gráfico nuevo.

## 4. Recursos que faltan (para pedir a dirección artística)

1. **Icono de ajustes (engranaje) HD** para la banda; hoy se usa el ojo pixel `hud_art_ojo`.
2. **Iconos HD de PA, PM y escudo** para los medallones (hoy son siglas en color).
3. **Piezas HD de los recursos de clase**: almas del Carcelero, partes del Bárbaro, balas del Pistolero, esencias del
   Zorro, ecos del Acechador, orbes del Arquitecto (hoy iconos pixel dentro de filas C06).
4. **Marco de iniciativa HD** con variantes aliado, enemigo, activo y caído (hoy retrato ART.UI.02 + gema CSS).
5. **Corona de jefe** HD para la iniciativa.
6. **Marcadores de estado de reliquia** (lista, gastada, contador) a juego con los anillos de rareza.
7. **Ilustraciones ampliadas de los 5 escenarios** (sección 2).
8. **Placa de cabecera de ventana** a juego con C05 para los títulos de los desplegables.

## 5. Validación

Ver `VALIDACION.md` y `resultados/`.

## 6. Publicación

Ver `PUBLICACION.md`.
