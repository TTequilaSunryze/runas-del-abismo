# ART.UI.05 · Multijugador

## Alcance

La fase cubre el menú multijugador, la creación y unión por código, la espera durante la elección de héroe, el Asentamiento cooperativo y la Puerta del Refugio. Las fichas muestran clase, aspecto, nombre, anfitrión y preparación a partir de la presencia de la sesión. Los avisos leen la conectividad del transporte y la presencia del anfitrión. Los invitados ausentes desaparecen de la lista de presencia. El código de sala se puede seleccionar como texto. El flujo existente carece de botón de copia.

La placa del portón permite usar por teclado la misma acción que el portón del escenario. Reutiliza el mismo cálculo de disponibilidad y el mismo manejador de preparación o inicio. Los cambios se limitan a la capa de interfaz.

## Recursos

- **Reutilizados.** Marco secundario y de diálogo, carta común, obsidiana, placas primaria y secundaria con sus estados, flecha, retratos, casillas, Pixelify Sans y control de volumen de la biblioteca aprobada y de ART.UI.03/.04. Se usan las escenas existentes de la cueva, el selector, el Asentamiento y la Puerta.
- **Adaptados en pantalla.** Formularios de entrada, fichas de jugadores, cabecera, avisos y placa del portón. El montaje usa los PNG aprobados con sus fuentes editables de Pixelorama. [Manifiesto de integración](ART.UI.05/manifiesto.json) · [Biblioteca aprobada](ART.UI.02.1/manifiesto.json)
- **Nuevos.** Cero piezas. Las combinaciones de marcos, retratos y placas cubren los estados requeridos.

## Corrección de ART.UI.04

Se aprueba ART.UI.04 en `283e42b` con la corrección solicitada. El DOM ya decía «Confirmar héroe». La tabla GSUB de la fuente local aplica `liga` a `f + i`, con un glifo de avance igual al de `f` a peso 700. Se desactiva la ligadura común solo en la confirmación de héroe. Se comparó el botón en Chromium con la ligadura activada y desactivada. Los demás detalles visuales de ART.UI.04 se difieren.

El informe anterior registra 17 de 19 pruebas focalizadas superadas. Los dos fallos de `mods.test.ts` existían en `339e536`. Uno compara identificadores `eventV` distintos y otro espera unidades de un combate nulo. [Informe de ART.UI.04](ART_UI_04_INTEGRACION.md)

## Capturas reales de Chromium

| Pantalla o estado | 1280 × 720 | 1920 × 1080 |
| --- | --- | --- |
| Multijugador, crear y unirse | [PNG](../evidencia/ART.UI.05/multijugador-1280.png) | [PNG](../evidencia/ART.UI.05/multijugador-1920.png) |
| Conectando | [PNG](../evidencia/ART.UI.05/conectando-1280.png) | [PNG](../evidencia/ART.UI.05/conectando-1920.png) |
| Error al conectar | [PNG](../evidencia/ART.UI.05/error-conexion-1280.png) | [PNG](../evidencia/ART.UI.05/error-conexion-1920.png) |
| Confirmar héroe | [PNG](../evidencia/ART.UI.05/confirmar-heroe-1280.png) | [PNG](../evidencia/ART.UI.05/confirmar-heroe-1920.png) |
| Selección cooperativa | [PNG](../evidencia/ART.UI.05/sala-seleccion-1280.png) | [PNG](../evidencia/ART.UI.05/sala-seleccion-1920.png) |
| Asentamiento | [PNG](../evidencia/ART.UI.05/asentamiento-1280.png) | [PNG](../evidencia/ART.UI.05/asentamiento-1920.png) |
| Puerta, invitado en espera | [PNG](../evidencia/ART.UI.05/puerta-espera-1280.png) | [PNG](../evidencia/ART.UI.05/puerta-espera-1920.png) |
| Puerta, invitado preparado | [PNG](../evidencia/ART.UI.05/puerta-cliente-preparado-1280.png) | [PNG](../evidencia/ART.UI.05/puerta-cliente-preparado-1920.png) |
| Puerta, anfitrión listo para descender | [PNG](../evidencia/ART.UI.05/puerta-preparado-1280.png) | [PNG](../evidencia/ART.UI.05/puerta-preparado-1920.png) |
| Conexión perdida | [PNG](../evidencia/ART.UI.05/reconectando-1280.png) | [PNG](../evidencia/ART.UI.05/reconectando-1920.png) |
| Anfitrión desconectado | [PNG](../evidencia/ART.UI.05/anfitrion-desconectado-1280.png) | [PNG](../evidencia/ART.UI.05/anfitrion-desconectado-1920.png) |
| Inicio de expedición | [PNG](../evidencia/ART.UI.05/expedicion-1280.png) | [PNG](../evidencia/ART.UI.05/expedicion-1920.png) |

## Validación

- Dos clientes con identificadores de prueba distintos crearon sala, eligieron héroe, llegaron al Asentamiento, confirmaron la preparación del invitado e iniciaron la misma expedición con dos participantes mediante Supabase Realtime a ambas resoluciones. Las pruebas usaron perfiles temporales del navegador, sin cuentas.
- A ambas resoluciones se forzó el cierre del WebSocket del anfitrión desde Chromium. El anfitrión mostró «Reconectando…», el invitado vio «Anfitrión desconectado» y ambos recuperaron la presencia al restablecer la conexión. Un corte durante la ventana inicial de comprobación de sala devolvió al invitado al menú. La comprobación de reconexión se hizo después de esa ventana.
- Se bloqueó el WebSocket antes de entrar para comprobar el aviso de error y la vuelta a la portada.
- Dos pestañas con `?local` comprobaron creación y unión por BroadcastChannel. Esta entrada de prueba usa el transporte local y conserva su presentación de un jugador.
- `npm run build` superado con el aviso de tamaño de Vite. El filtro `^cooperativo` de `tests/runas2.test.ts` superó 2 pruebas. No se ejecutó la suite completa.
