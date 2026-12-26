# RDA 1.0.04 · Progreso seguro entre dispositivos

Implementación `8f2e72d` sobre `25d1129`. Rama `feature/rda-1-0-04-progreso-seguro`.

Se cierran **RDA-SAVE-403, 411, 412 y 420**. El criterio 25 se cumple con datos de prueba, según el alcance previsto para la fase. Quedan 82 incidencias abiertas, entre ellas 1 P0 y 12 P1. Se cumplen 16 de los 35 criterios de publicación (46 %).

## Qué cambia al jugar

| Incidencia | Comportamiento | Verificación |
| --- | --- | --- |
| SAVE-403 | Al entrar y antes de enviar cambios se lee el perfil remoto, se respaldan las copias anteriores y se unen sus avances. | Dos órdenes de conexión, fechas iguales, dispositivo desconectado y escritura de un tercero entre lectura y envío. |
| SAVE-411 | Al cerrar sesión se conserva una copia privada de la cuenta en el almacenamiento del navegador. La siguiente cuenta puede incorporar los avances del invitado. Cada titular tiene sus propios guardados. | Ida y vuelta entre dos cuentas, partida antigua, creación rechazada y pestaña con otra identidad. |
| SAVE-412 | Se avisa si faltan espacio o conexión, si se rechaza el guardado de sala o si el perfil es ilegible. El texto dañado se copia antes de sustituirlo. | Cuota agotada, JSON cortado, versión desconocida, red interrumpida, reintento y respuesta negativa de guardado. |
| SAVE-420 | La pestaña que abre la expedición individual reserva la escritura. Otra puede continuar cuando la primera sale al menú o se cierra. | Dos pestañas de Chromium. La segunda recibe el aviso y el guardado sigue idéntico. |

## Protección de datos

- El formato sigue siendo Meta v1. Los campos nuevos son opcionales. Se unen logros y desbloqueos. Se mantienen los máximos de ascensión y de contadores históricos sin identificador. Se conservan las reglas de Archivo, contratos, cosméticos y los límites del Salón.
- Los finales nuevos registran sus aportes por identidad. Dos finales distintos pueden sumar experiencia de la misma clase. Una copia repetida del mismo final no la duplica. Los Ecos identificados se cuentan una vez y se descuenta el coste de las compras únicas.
- La selección del equipo usa la fecha de edición. Las altas y bajas de amigos y campeones tienen una revisión por entrada. Se conserva la configuración de habilidades local de las clases que ya se configuraron.
- La escritura remota exige que coincidan usuario y `updated_at` de la lectura. Si otra escritura se adelantó, se vuelve a leer y a fusionar. Tras tres intentos se aplaza el envío. El reintento aumenta de 3 a 60 segundos y se reactiva al recuperar la red.
- El progreso activo sigue en `rda_meta`. Las claves con sufijos `:before:` y `:remote:` mantienen copias rotativas previas a la fusión. Las copias de cuentas apartadas usan `:account:`. Las de recuperación `:recovery:` guardan el texto ilegible. Si la copia obligatoria no cabe, se detiene la fusión.
- Se conserva la ubicación de las expediciones anteriores para el primer titular. Los demás usan claves separadas. La reserva de escritura utiliza Web Locks y, donde no existe, una marca renovable con caducidad de 18 segundos.

## Evidencia reproducible

1. [Cinco fallos en la base](../evidencia/RDA_1_0_04/antes.txt) y [26 regresiones actuales](../../tests/rda104.test.ts). Para repetirlas se ejecuta `npx vitest run tests/rda104.test.ts`.
2. [Guion de Chromium](../evidencia/RDA_1_0_04/navegador.cjs) y [resultado](../evidencia/RDA_1_0_04/navegador.txt). Desde la raíz, con Playwright y Chromium disponibles, se ejecuta `node docs/evidencia/RDA_1_0_04/navegador.cjs`. Usa un Vite temporal, contextos de navegador aislados y respuestas locales. Bloquea las peticiones externas.
3. [Validación de publicación](../evidencia/RDA_1_0_04/validacion.txt). Pasaron 1.551 pruebas de 84 archivos. Las dos simulaciones opcionales de equilibrio de `sim.test.ts` permanecen desactivadas por defecto. TypeScript y Vite completaron la compilación. Vite avisó del tamaño de los paquetes.

| Captura | 1280 × 720 | 1920 × 1080 |
| --- | --- | --- |
| Pestaña ocupada | [Ver](../evidencia/RDA_1_0_04/pestana-1280.jpg) | [Ver](../evidencia/RDA_1_0_04/pestana-1920.jpg) |
| Copia de recuperación | [Ver](../evidencia/RDA_1_0_04/respaldo-1280.jpg) | [Ver](../evidencia/RDA_1_0_04/respaldo-1920.jpg) |
| Sin conexión | [Ver](../evidencia/RDA_1_0_04/sin-red-1280.jpg) | [Ver](../evidencia/RDA_1_0_04/sin-red-1920.jpg) |
| Cuota agotada | [Ver](../evidencia/RDA_1_0_04/cuota-1280.jpg) | [Ver](../evidencia/RDA_1_0_04/cuota-1920.jpg) |

## Límites

- La nube se simuló. Queda por comprobar el servicio real con dos dispositivos físicos y redes distintas. No se modificaron autenticación, tablas, políticas, funciones ni migraciones de Supabase.
- Los totales antiguos carecen de un registro completo de cada operación. Para esos datos se toma el máximo conservado. No se pueden reconstruir aportes anteriores que ya se perdieron. Las copias de recuperación y los recibos nuevos ocupan espacio local.
- La separación de perfiles en el navegador evita mezclas accidentales. Cualquier persona con acceso al almacenamiento de ese navegador puede leer los datos locales.
- Sigue abierta RDA-SAVE-413 para los finales cooperativos sustituidos en el servidor. La fase 04 conserva la última copia de sala cuando falla la escritura local de un final hasta que llega la confirmación remota.
