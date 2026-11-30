# VS.03.1.2 · VFX del Arquitecto Rúnico

| Atlas | Tamaño | Retícula | Pivote | Tiempo por cuadro | Peso |
| --- | --- | --- | --- | --- | --- |
| `arquitecto_impact.png` | 320 × 64 | 5 × 1 | (32, 32) | 40 ms | 11 677 B |
| `arquitecto_shield.png` | 384 × 96 | 4 × 1 | (48, 80) | 60 ms | 29 903 B |
| `arquitecto_burst.png` | 768 × 128 | 6 × 1 | (64, 96) | 40 ms | 32 098 B |

Los PNG RGBA8 sRGB suman 73 678 B (72,0 KiB). Cada fotograma tiene al menos dos píxeles transparentes de margen. Impacto y explosión cierran con un cuadro transparente.

Los JPEG originales se recortaron por fotograma. El impacto se registró por el centro del destello, el escudo por la base y la explosión por el punto de ignición. Se aplicó un solo factor de escala por tira con vecino más próximo (20,9 %, 28,2 % y 26,9 %). Para separar el negro, se descontó el pedestal del JPEG y se recuperó el color de borde antes de componer sobre el tablero. Se conservaron las líneas oscuras con señal por encima del fondo. Las motas más tenues pueden perderse en el remuestreo.

Lanza y Bastión solicitan sus atlas al recibir una tanda con resultados de daño o escudo. La confirmación del motor inicia el contacto en el mismo cuadro que la reacción y el audio. Si falla la carga o llega tarde, el contacto completo usa el dibujo procedural. El modo de movimiento reducido y las confirmaciones compactadas conservan esa variante. Los contactos se ordenan por la profundidad de la casilla entre figuras y obstáculos. Las trayectorias, los nodos y los indicadores persistentes siguen siendo procedurales.

La explosión está disponible en el catálogo de atlas para reutilizarse. Su activación jugable queda pendiente de Sobrecarga en VS.03.1.3.

## Verificación local

Se verificaron las cuatro combinaciones de Lanza y Bastión, directa y por red de nodos, en el tablero de combate de Chromium de escritorio. Se compararon 180 cuadros por escena en Chromium headless con el mismo tablero, semilla y secuencia de lanzamientos.

| Escena | Dibujo p95 piloto → VS.03.1.2 | Intervalo RAF p95 piloto → VS.03.1.2 |
| --- | --- | --- |
| Isométrico en reposo | 4,1 → 4,6 ms | 16,8 → 16,7 ms |
| Isométrico, Lanza por red | 4,7 → 4,6 ms | 16,8 → 16,8 ms |
| Plano, Lanza por red | 1,0 → 0,8 ms | 16,7 → 16,8 ms |

Esta muestra no reprodujo el intervalo RAF de 23,4 ms observado anteriormente. Quedan pendientes las mediciones en móvil y en una partida online de cuatro jugadores.
