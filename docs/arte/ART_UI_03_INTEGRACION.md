# ART.UI.03 · Menú principal, cuenta y ajustes

El usuario aprobó explícitamente los lotes **A, B y C refinados en ART.UI.02.1 y el logotipo dorado** en «Auditoría del juego» y ratificó la aprobación al pedir la integración de ART.UI.03. La aprobación corresponde a la biblioteca y a la composición de referencia. La revisión visual de la integración sigue pendiente del usuario.

## Recursos y montaje

- [Manifiesto de ART.UI.02.1](ART.UI.02.1/manifiesto.json) y [composición aprobada](ART.UI.02.1/LEEME.md).
- Del lote A se reutilizan el marco secundario, el marco de retrato y la textura de obsidiana. El marco secundario usa nueve cortes de 11 px de origen y esquinas de 22 px en pantalla. La obsidiana se repite a escala 2×.
- Del lote B se reutilizan las placas principal, secundaria y de peligro con sus estados, la flecha izquierda y las casillas. Las placas conservan los remates de 6 px y usan bandas superior e inferior de 3 px como en la composición aprobada. El paño se repite horizontalmente y se estira en altura. Se conservó el grabado de los maestros.
- El logotipo original se muestra a 368 × 178, el doble de su tamaño de origen. Pixelify Sans se carga en local. El perfil reutiliza el retrato real del héroe y muestra el emblema equipado por nombre en las pantallas de la fase.
- La pista y el cursor del volumen se dibujan con rectángulos de CSS inspirados en la composición aprobada. El control es compartido entre la cabecera y ajustes, usa el mismo volumen persistente y conserva el rango nativo para teclado. Se añadieron cero recursos gráficos y se conservan los PXO y PNG del manifiesto. El lote C queda disponible para las fases de cartas.
- La capa visual se limita a portada, cuenta y ajustes, incluido el tutorial abierto desde esas pantallas. El escenario, el portal y las partículas siguen a cargo del render animado del juego.

## Capturas del juego

| Pantalla | 1280 × 720 | 1920 × 1080 |
| --- | --- | --- |
| Menú sin partida | [PNG](../evidencia/ART.UI.03/menu-1280.png) | [PNG](../evidencia/ART.UI.03/menu-1920.png) |
| Menú con partida | [PNG](../evidencia/ART.UI.03/menu-partida-1280.png) | [PNG](../evidencia/ART.UI.03/menu-partida-1920.png) |
| Cuenta y acceso | [PNG](../evidencia/ART.UI.03/cuenta-1280.png) | [PNG](../evidencia/ART.UI.03/cuenta-1920.png) |
| Perfil conectado | [PNG](../evidencia/ART.UI.03/perfil-1280.png) | [PNG](../evidencia/ART.UI.03/perfil-1920.png) |
| Ajustes | [PNG](../evidencia/ART.UI.03/ajustes-1280.png) | [PNG](../evidencia/ART.UI.03/ajustes-1920.png) |

## Comprobaciones y límites

- Chromium renderizó y capturó el juego a ambas resoluciones. Se comprobó la carga de PNG y fuente, la nitidez, los cortes, el contraste visual, el correo largo y los textos con acentos y eñe. Se comprobaron los recursos aplicados en normal, hover, pulsado y deshabilitado, además del foco, silencio y confirmación de abandono.
- Se recorrió Jugar, se creó una expedición local desde la interfaz, se recargó el juego y se continuó desde el menú. El primer clic de abandono conservó la partida, el aviso caducó y el segundo clic dentro de la confirmación quitó la partida de prueba.
- Se recorrió Multijugador y se comprobó la creación de sala y la unión por código entre dos pestañas con el transporte local del juego. Realtime y guardado remoto quedan fuera de esta comprobación.
- Se recorrieron acceso y creación de cuenta hasta su validación de campos, y se recorrieron conexión, perfil y cierre de sesión con respuestas de red simuladas. El correo mostrado es ficticio. Queda pendiente comprobar autenticación y sincronización con una cuenta real.
- Se comprobó el volumen por teclado, la sincronización de ambos controles, el valor persistido, el silencio y el acceso al tutorial.
- El verificador de la biblioteca comprobó 55 piezas y el fotograma y las capas de 38 PXO. Se ejecutó npm run build. La suite completa queda reservada para una petición expresa.
