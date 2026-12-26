# Evidencias de RDA 1.0.02

Material de apoyo de [FASE_02](../../RDA_1_0/FASE_02_ESTABILIDAD_GUARDADOS_PRUEBAS.md). Código anterior: `d224809`. Datos de prueba, sin cuentas ni partidas reales.

| Carpeta | Contenido |
| --- | --- |
| `capturas/` | Avisos, menú y HUD en Chromium |
| `datos/suite_*.txt` | Resultado de la suite completa antes y después |
| `datos/ocaso_*`, `salamandra_*`, `expedicion_4006_*` | Los dos cuelgues antes y después |
| `datos/fuzz_*.txt` | Combates aleatorios: semillas, cantidad y hallazgos |
| `datos/navegador_*.txt` | Registro de cada recorrido en navegador |
| `scripts/` | Herramientas usadas, con extensión `.txt` para que no se compilen |

Los scripts usan rutas absolutas del contenedor: para repetirlos hay que ajustarlas y quitar `.txt`. En `navegador_cooperativo.txt`, «solo: true» se debe a `?local=1`, el modo de pruebas entre pestañas, que no crea una sala en línea.
