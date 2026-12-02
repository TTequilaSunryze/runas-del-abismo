# VS.03.9.4A.1 — Dirección artística del Mercader Errante

Base `54399b6`. La composición de escritorio sitúa al mercader animado original junto al extremo iluminado del mostrador. El ajuste de encuadre y escala aprovecha la perspectiva del escenario existente. La placa inferior contiene el nombre y el diálogo.

El expositor reúne las pestañas de metal, el saldo personal y la salida. Runas muestra tres cartas con las ilustraciones originales del catálogo de 90, marcos por rareza y un sello de vendido. Provisiones y Servicios alojan hasta cuatro ofertas en una fila. Los destinos válidos de engarce o sustitución se muestran debajo de las cartas. El diálogo y el gesto de la moneda se activan al recibir la reducción de existencias confirmada por el anfitrión.

Se reutilizaron el interior de la tienda, el sprite y los controles, el marco y la piedra de UI.01/UI.02. La composición se hizo en CSS con estos recursos existentes, por lo que la fase no necesitó nuevas piezas de Pixelorama. El feedback de compra es visual. El trabajo se verificó en escritorio.

## Evidencia en Chromium

- 1280×720 · [Antes](evidencia/VS_03_9_4A_1/antes-1280.png) · [Runas](evidencia/VS_03_9_4A_1/runas-1280.png) · [Provisiones](evidencia/VS_03_9_4A_1/provisiones-1280.png) · [Servicios](evidencia/VS_03_9_4A_1/servicios-1280.png) · [Selección](evidencia/VS_03_9_4A_1/seleccion-1280.png) · [Vendido](evidencia/VS_03_9_4A_1/vendido-1280.png).
- 1920×1080 · [Runas](evidencia/VS_03_9_4A_1/runas-1920.png) · [Provisiones](evidencia/VS_03_9_4A_1/provisiones-1920.png) · [Servicios](evidencia/VS_03_9_4A_1/servicios-1920.png).

La visita de prueba se cargó desde una partida local preparada y se recorrió con los controles de la interfaz. Se comprobó la carga de recursos, el encuadre en las tres pestañas, la selección y cancelación sin cobro, la compra y el sello Vendido, la persistencia tras recargar, las cuatro compras de servicio y la salida al mapa. Las capturas se revisaron visualmente y los límites de las cartas, textos, destinos y pie se comprobaron en el navegador.

`npm run build` terminó con el aviso de Vite sobre tamaño del paquete. Pasaron las cinco pruebas de `tests/merchant.test.ts`, que cubren el engarce atómico, la reanudación, las existencias personales y los servicios.

Dos clientes Chromium conectados a Supabase compraron en simultáneo. Se comprobó el rechazo de la acción duplicada y la recuperación de los saldos y el stock al reconectar.

Pendiente de aprobación visual del usuario antes de iniciar la forja.
