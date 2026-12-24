# Evidencias de RDA 1.0.01

Material de apoyo de los informes de `docs/RDA_1_0/`. SHA auditado: `03366be`. Datos de prueba, sin cuentas ni partidas reales.

| Carpeta | Contenido |
| --- | --- |
| `capturas/` | Seis montajes del juego en Chromium, a resolución reducida |
| `datos/expediciones.csv` | Una fila por expedición simulada: bot, clases, semilla, final, zona, paso y jefes |
| `datos/pruebas_fallidas.csv` | Los 46 fallos de la suite y el archivo que no se ejecuta |
| `datos/recorrido_*.txt` | Registro de tres recorridos en navegador |
| `datos/cooperativo_*.txt` | Comparaciones de estado entre pestañas |
| `scripts/` | Herramientas de la auditoría, con extensión `.txt` para que no se compilen |

Los scripts usan rutas absolutas del contenedor de la auditoría: para repetirlos hay que ajustarlas y quitar `.txt`.
