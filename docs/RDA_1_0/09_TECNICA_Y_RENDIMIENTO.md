# 09 · Técnica y rendimiento

Auditoría RDA 1.0.01 sobre el commit `03366be`. Solo lectura del código, scripts aislados y suite automática.

## Resumen de estado

| Apartado | Estado | Lo esencial | Incidencias |
| --- | --- | --- | --- |
| Compilación y tipos | 🟢 COMPLETO | `npm run build` limpio en 8,4 s; un aviso de tamaño de paquete | RDA-PERF-508 |
| Flujo completo de la expedición | 🟢 COMPLETO (por script) | 160 expediciones simuladas de 1 a 4 jugadores terminan en la Zona 4 sin atascos | — |
| Pruebas automáticas | 🔴 ROTO | 46 fallos fijos; ninguno es un fallo del juego | RDA-TEC-505, RDA-TEC-506 |
| Publicación | 🟡 PARCIAL | Se despliega sin ejecutar pruebas y con páginas internas | RDA-TEC-505, RDA-TEC-517 |
| Carga inicial | 🟡 PARCIAL | 249 imágenes (15 MB) y 1,87 MB de JavaScript al abrir | RDA-PERF-507, RDA-PERF-508 |
| Fotogramas y memoria | ⚪ NO VERIFICADO | No medidos en navegador desde esta área | — |
| Integridad de recursos | 🟢 COMPLETO | Ninguna ruta comprobada apunta a un archivo inexistente | RDA-ART-524 |
| Dependencias | 🟡 PARCIAL | 0 avisos en producción, 6 en desarrollo | RDA-TEC-521 |
| Estructura del código | 🟡 PARCIAL | 51 ciclos de importación, archivos muy grandes, poco código muerto real | RDA-TEC-520 |
| Documentación técnica | 🟠 PROVISIONAL | README, GDD y backlog describen un juego anterior | RDA-TEC-518 |
| Repositorio | 🟡 PARCIAL | 1,8 GB, casi todo evidencias y originales | RDA-TEC-519 |

No se ha encontrado ningún P0 en esta área.

## Compilación y paquete publicado

| Pieza | Tamaño | Comprimido |
| --- | --- | --- |
| JavaScript principal | 1 074,6 kB | 353,9 kB |
| Catálogo de eventos narrativos (se precarga siempre) | 790,5 kB | 258,9 kB |
| CSS principal y de eventos | 223,6 + 200,3 kB | — |
| `public/` completo | 119 MB | — |

Reparto de `public/`: eventos 24 MB, música 24, unidades y efectos 20, mapa 14, escenarios 9, interfaz 8, personajes 8, iconos 5, fondos 4, vídeo 3 y héroes 3. Los eventos, los escenarios y los efectos se piden cuando hacen falta. **Las hojas de unidades no**: importar el tablero crea las 249 imágenes de todas las zonas (RDA-PERF-507).

`index.html` carga dos tipografías desde Google (RDA-TEC-522).

## Integridad de recursos

Se generaron las rutas desde los catálogos del código y se comprobó que existan en `public/`.

| Catálogo | Rutas | Faltan |
| --- | --- | --- |
| Unidades y tablero al arrancar | 249 | 0 |
| Hechizos de las 8 clases | 73 | 0 (`k2_inicial` no tiene imagen propia) |
| Runas 2.0 | 90 | 0 |
| Reliquias | 112 | 0 |
| Evoluciones | 24 | 0 |
| Efectos de combate | 64 | 0 |
| Mapa de ruta, cuatro zonas | 45 | 0 |
| Escenarios de combate | 20 | 0 |
| Escenas de eventos | 61 | 0 |
| Iconos de sala, estado y sustitutos de emoji | 13 + 27 + 59 | 0 |

En las escenas, otros 55 nombres del catálogo son los archivos originales de procedencia y no se cargan. Los retratos y figuras de personajes se revisaron por nombre, no con el script. La comprobación inversa halló unos 1,1 MB de candidatos sin uso (RDA-ART-524).

## Pruebas y publicación

- Suite completa: 1059 correctas, 46 fallos y 2 omitidas, en 21 archivos con fallos de 79.
- Los 46 son idénticos en dos repeticiones y ya fallaban en `5a6eeaa`, el commit más antiguo del clon. No son regresiones recientes ni intermitentes.
- `tests/iso.test.ts` no llega a ejecutarse; con el entorno preparado pasa 3 de 3 (RDA-TEC-506).
- El flujo de despliegue solo instala y compila. README afirma lo contrario.
- El detalle de cada fallo está en el documento 10.

## Estructura del código

| Medida | Valor |
| --- | --- |
| Líneas en `src/` | unas 51 100 |
| Archivos mayores | `board.ts` 3007, `engine.ts` 2964, `style.css` 2814, `run.ts` 2762 |
| Ciclos de importación | 51 |
| Archivos sin uso | 2 (`src/ui/mapConnections.ts`, `src/ui/mapConnectionLOD.ts`) |
| Exportaciones sin uso externo | 254 (muchas se usan dentro de su archivo) |

Conviven sistemas anteriores: cuatro clases ocultas, bendiciones y modificadores clásicos. Las 8 clases jugables ya no los usan, pero los guardados antiguos sí, así que no deben borrarse sin decidir antes qué pasa con esas partidas. Para 1.0 basta con retirar los dos archivos muertos; reestructurar ahora añadiría riesgo sin beneficio para el jugador.

## Contenido inalcanzable

Con 1500 resoluciones de «?» por zona, la Jaula y la Senda de sangre no aparecen nunca (RDA-CONT-514). Los especiales, los ramificados y la Cámara Rúnica solo salen en las zonas 2 a 4. En la Zona 1 es una decisión del catálogo oficial.

## Exposición pública

- No hay claves privadas en el código. La clave publicable de Supabase está en `src/net/config.ts` y es pública por diseño.
- Se publican tres páginas de revisión, varios parámetros de diagnóstico y el correo del creador (RDA-TEC-517).

## Cobertura y límites

- **Comprobado con pruebas o scripts:** compilación, suite completa, expediciones de principio a fin, resolución de salas, existencia de recursos y peso de la carga.
- **Límite de las expediciones simuladas:** los combates se dieron por ganados. Demuestran que el recorrido no se atasca, no que el juego sea superable ni esté equilibrado.
- **Comprobado por lectura:** estructura, configuración, flujo de publicación y parámetros públicos.
- **⚪ No verificado:** fotogramas por segundo, memoria, tiempo real de carga, móviles y navegadores distintos de Chromium.
- El historial del clon empieza en `5a6eeaa`, por lo que no se puede señalar qué cambio rompió cada prueba.
