# ART.HERO.3D.01 — Varkhan desde su modelo 3D (reposo, marcha, hachazo, herida y caída en las cuatro diagonales)

> **Estado: propuesta pendiente de aprobación del director.** El juego publicado **no cambia**: las vistas aprobadas de
> ART.HERO.01.2.A siguen siendo las de Varkhan. La propuesta sólo se ve en el juego real añadiendo `?varkhan3d` a la
> dirección (p. ej. `?escenario=osario&grupo=barbaro&varkhan3d`).

## 1. Origen

| Paso | Herramienta | Resultado |
| --- | --- | --- |
| Original aprobado | Hoja «Varkhan · Modelo 3D · Hoja de referencia» entregada por el director (frente, lateral, espalda, retrato, despiece) | — |
| Forma 3D | Hunyuan3D 2.1 (Tencent, código abierto, demo gratuita) a partir de la vista frontal | malla de 264 k triángulos |
| Limpieza | `texturize.py` | fuera una bola flotante junto a la mano y una aguja espuria que salía de la mano de obsidiana |
| Color del cuerpo | `texturize.py` | proyección de las vistas de frente, espalda y lateral de la hoja con prueba de visibilidad |
| Cara | `face_project.py` | la cabeza se subdivide (×16) y se pinta con el **retrato de primer plano** de la hoja, ajustado por correlación (giro −56°); el otro lado, con el retrato espejado. Corrige la cara borrosa de la primera versión |
| Brazo de obsidiana | `obsidian.py` | placas de roca negra con grietas de lava generadas en 3D (Voronoi en reposo): se ve bien desde todos los ángulos, también las caras que la hoja no muestra |
| Hacha | `axe.py` | se reconstruye desde el despiece: mango de sección circular, hojas que se afilan hacia el filo, runas y piedra central con los colores de la imagen |
| Rig | `rig.py`, `pose.py` | 19 huesos, pesos de piel suavizados (4 influencias), cinemática inversa de brazos y piernas: las dos manos sujetan el mango en todas las poses |
| Animaciones | `anims.py` | reposo 4, marcha 8, hachazo 6 (impacto en el 4.º), herida 3, caída 6 |
| Exportación | `sprites.py` + `rast.c` | cámara isométrica 2:1 (30°), luz de pantalla común a las cuatro vistas, render ×2 y una única reducción Lanczos con alfa premultiplicado |

Galería: `galeria/00_hoja_modelo_sprite.png` (hoja → modelo → sprite), `01_aprobado_vs_3d_reposo_x1.png`,
`02_<animación>_4vistas.png`, `03_cara_retrato_proyectado.jpg`, `04_hacha_3d.jpg`.

## 2. Estándar (ART.HERO.01.2.B)

- Cuerpo de **336 px** de la cabeza a la suela, apoyo `foot = [0.5, 0.875]` entre las dos botas, filtro `high`, mismo
  `tilePx` que las vistas aprobadas: en el tablero mide y se apoya igual (ver `capturas/detalle_aprobado_vs_3d.png`).
- Reposo, marcha y herida en fotogramas de 384 × 384; **ataque y caída en 768 × 768** (el hacha alzada no cabe en 384).
  El apoyo va en fracción del fotograma y el cuerpo mide lo mismo en píxeles, así que el tablero los coloca igual.
- **Sin espejo**: cada diagonal se renderiza del modelo; el brazo de obsidiana siempre en su lado derecho anatómico.
- Tiras en `public/iso/units/varkhan3d/varkhan3d_<animación>_<vista>.png`; datos en `manifest.json`.

## 3. Integración (sólo con `?varkhan3d`)

- `src/render/gridrig.ts`: `DirectionalViews.actions` (acciones dibujadas por orientación, opcional), `actionCol`
  (el ataque se reparte para que el impacto caiga en el momento de golpe de la secuencia: el combate no cambia de
  tiempos), `actionOnce`, `actionMs` y la propuesta `VARKHAN_3D_VIEWS`.
- `src/render/board.ts`: con el parámetro, Varkhan usa `VARKHAN_3D_VIEWS`: hachazo en los hechizos de daño, marcha al
  desplazarse (sin el saltito), herida al recibir daño (sin el retroceso), caída al morir y su último dibujo como
  cadáver. Los hechizos de apoyo siguen leyéndose con la vista en reposo. Sin el parámetro nada cambia.
- Ningún cambio de motor, reglas, guardados ni datos.

Comprobado en el juego real (Vite + Chrome, `?escenario=osario&grupo=barbaro&varkhan3d`): carga, escala y apoyo a
1280 × 720 y 1920 × 1080 (`capturas/`) y la marcha durante un desplazamiento (`capturas/marcha_juego_1280.png`).
**Pendiente**: grabar en el juego el hachazo, la herida y la caída (el código está; no se pudo forzar un combate a
distancia de golpe de forma automática en esta sesión).

## 4. Diferencias con el arte aprobado (decisión del director)

1. **Estilo**: el render 3D es más suave y algo más oscuro que el pixel art pintado de ART.HERO.01.2.A; no pasa por
   Pixelorama ni tiene PXO (la directiva lo exige para recursos nuevos de pixel art).
2. **Diseño**: sigue la hoja 3D (hacha de doble hoja, una sola hombrera, faldón marrón); las vistas aprobadas llevan
   hacha de una hoja y faldón verdoso.
3. **Legibilidad**: de espaldas (NE/NO) el hacha queda tapada por el cuerpo en reposo.
4. **Cara**: fiel al retrato de frente y de tres cuartos; en perfil puro queda una costura suave junto a la oreja.

Opciones: (a) aprobar la propuesta tal cual; (b) usar sólo sus **acciones** (marcha, ataque, herida, caída) como guía
de poses para redibujarlas sobre el estilo aprobado; (c) pasar las tiras por Pixelorama (paleta y limpieza de
clusters) antes de decidir; (d) descartarla.
