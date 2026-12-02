# VS.03.9.4A — El Mercader Errante

La tienda se abre en las Catacumbas de las expediciones nuevas con el ritmo actual y fuera del reto diario. Los guardados anteriores conservan su catálogo, incluso si se reanudan dentro de la tienda. Las demás zonas mantienen su comercio habitual.

## Catálogo personal

| Pestaña | Producto | Existencias por héroe y visita | Precio base en oro |
| --- | --- | ---: | ---: |
| Runas | Runa común, rara o legendaria | 3 ofertas distintas en total | 60, 140 o 280 |
| Provisiones | Poción de curación | 2 | 30 |
| Provisiones | Bomba de fuego | 2 | 40 |
| Provisiones | Bomba de humo | 2 | 35 |
| Provisiones | Poción de resurrección | 1 | 90 |
| Servicios | Curación inmediata | 1 | 25 |
| Servicios | Mejora de hechizo | 1 | 70 |
| Servicios | Aprendizaje de hechizo | 1 | 100 |
| Servicios | Información de exploración | 1 | 25 |

El escaparate usa el generador de runas existente con los pesos de mercader 55/40/5 para común/rara/legendaria y sus reglas de categoría y candidatos disponibles. Cada tirada toma las habilidades actuales del héroe. El precio final aplica los modificadores de Ascensión y Codicia. Los consumibles conservan su tope de mochila y sus restricciones de pacto.

Al elegir destino para una runa se muestran los engarces válidos y la runa que se perdería al sustituirla. El botón de engarce aplica el cambio y el cobro en la misma acción. Cancelar se resuelve en la interfaz. La compra carece de recompensa pendiente y de compensación por rechazo.

## Servicios

- **Curación inmediata.** Recupera el 30 % de la vida máxima, redondeado hacia arriba y limitado por el daño recibido. Se desactiva con vida completa o Magia Desatada.
- **Mejora de hechizo.** Se ofrece una mejora concreta generada con las reglas de las recompensas existentes. Se comprueba de nuevo que el hechizo sigue equipado y que la mejora tiene cabida antes de aplicarla.
- **Aprendizaje de hechizo.** Se ofrece una habilidad avanzada concreta si la clase tiene alguna por aprender. Con el máximo de aprendidas, se elige cuál sustituir y se muestra qué runas se perderían. La transferencia de las compatibles y la retirada de las mejoras del hechizo sustituido usan la misma lógica que las recompensas.
- **Información de exploración.** Las expediciones que usan el Mercader muestran las salas futuras veladas hasta que llegas a su fila, salvo el jefe. La compra muestra al héroe categorías reales de nodos conectados durante las dos filas siguientes y los conserva visibles en su mapa. Los encuentros cuyo resultado se determina al entrar conservan su incertidumbre. Se omiten las salas desconocidas, el jefe y las revelaciones repetidas. Sin salas nuevas, el botón queda desactivado y el anfitrión rechaza el pago.

## Guardado y cooperativo

El anfitrión genera las ofertas una vez al entrar con un azar independiente del mapa, el combate y las recompensas. El identificador de visita y las existencias esperadas identifican la unidad que se está comprando. El anfitrión usa el actor de la sesión, busca su oferta en el catálogo, valida el saldo y la elegibilidad y aplica el beneficio antes de descontar precio y stock. Guarda en local y replica el resultado en el estado completo. La persistencia en la nube incluye los cambios de existencias para que dos compras en la misma sala se guarden aunque lleguen seguidas.

## Arte reutilizado

| Recurso | Ruta |
| --- | --- |
| Lámina del mercader, cuatro fotogramas de la primera fila | [public/npc/mercader_idle.png](../public/npc/mercader_idle.png) |
| Sprite estático para movimiento reducido | [public/npc/mercader.png](../public/npc/mercader.png) |
| Retrato y escenario existentes | [Retrato](../public/npc/mercader_retrato.jpg) · [Escenario](../public/bg/mercader.jpg) |
| Textura, marco 9-slice y cuatro estados de botón | [PNG de UI.01/UI.02](../public/ui/recompensas-hechizos) · [Fuentes Pixelorama de UI.01](arte/UI.01) |
| Iconos de oro, provisiones, servicios y runas | [Iconos](../public/icons) · [Runas](../public/icons/runes2) |

Los recursos existentes cubren la pantalla. Las únicas imágenes nuevas son las capturas de evidencia y quedan fuera de los recursos del juego.

La revisión de escritorio usa el interior de la tienda como fondo de pantalla completa. El sprite animado queda dentro de su propio marco y el catálogo deja visible el escenario entre los paneles. Al volver al mapa se recupera su fondo habitual.

## Validación

- Base verificada en [Actions](https://github.com/TTequilaSunryze/runas-del-abismo/actions/runs/46887253180). GitHub Pages registró un despliegue correcto de VS.03.9.3 desde la revisión `6666916`.
- 33 pruebas focalizadas superadas en mercader, Runas 2.0 y Eventos 2.0. Cubren compatibilidad, saldo, tope, stock independiente, reenvíos, restauración, precios, servicios, salida y reglas anteriores. En ritmo, 21 de 22 pruebas pasaron. La huella clásica volvió a dar `470f1889` frente a `66dfc137`, el mismo fallo registrado en [VS.03.9.3](VS_03_9_3_EVENTOS_PROGRESION_CATACUMBAS.md).
- Chromium a 1280×720 y perfil móvil a 390×844. Se reanudó una partida de prueba en una tienda del mapa generado, se canceló y completó un engarce, se compraron provisiones y servicios, se recargó el navegador y se volvió al mapa. Se verificaron respuestas HTTP correctas para sprite, lámina, retrato, escenario, marco, textura, botones e iconos. Con movimiento reducido se comprobó la decodificación del sprite estático. [Escritorio](evidencia/VS_03_9_4A/mercader-escritorio.png) · [Móvil](evidencia/VS_03_9_4A/mercader-movil.png)
- Supabase real con dos perfiles aislados en una sala de prueba. Anfitrión e invitada compraron bomba de fuego simultáneamente. Ambos pasaron de 1.000 a 960 de oro con una unidad restante en su inventario comercial. Se reenvió la acción de la invitada, se reconectó y se comprobó el saldo en ambos clientes y en el estado recuperado con el RPC existente.
- `npm run build` superado. La verificación jugable parte de un guardado de prueba en la tienda y recorre el flujo hasta volver al mapa. Queda la aprobación visual y funcional de la fase.
