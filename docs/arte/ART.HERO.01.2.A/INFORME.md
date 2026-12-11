# ART.HERO.01.2.A — Integración de Varkhan, el Quebrantado, y prueba de animación de reposo

Primer héroe del remake artístico. El Bárbaro (`id: 'barbaro'`, sin cambios) pasa a llamarse **Varkhan, el
Quebrantado**: cuatro vistas propias sin espejo en el tablero y su primera animación de reposo (sureste).

> **Sustituido por [ART.HERO.01.2.B](../ART.HERO.01.2.B/INFORME.md)** (no aprobado: degradación por reescalados sin
> filtrar y líneas del contorno). Los recursos de 192 px y el dibujo por vecino más próximo de esta fase ya no se usan.
>
> **Estado artístico: integrado, pendiente de aprobación visual del director.** Esta fase no declara aprobada la
> calidad definitiva de la animación. Las capturas y la grabación de este informe son ejecución real del juego
> (servidor local, Chrome sin interfaz), salvo las hojas de `capturas/comparativas/`, que son montajes.

## 1. Inventario de recursos

| Recurso | Original (intacto, `originales/`) | sha256 (12) | Uso |
| --- | --- | --- | --- |
| Estático sureste | `varkhan_estatico_se.jpg` (← `Create_pixel_art_character_sprite_e9950d68.jpg`) | `b27f2cdf3ccd` | referencia de escala de la vista SE (el juego usa el reposo) |
| Estático suroeste | `varkhan_estatico_so.jpg` (← `Character_pixel_art_sprite_gener…_6da8af02.jpg`) | `da96204328cc` | vista SO |
| Estático noreste | `varkhan_estatico_ne.jpg` (← `Creating_pixel_art_character_sprite_b16693d7.jpg`) | `8f08c12433a5` | vista NE |
| Estático noroeste | `varkhan_estatico_no.jpg` (← `Pixel_art_character_sprite_sheet_4ebad0aa.jpg`) | `ca12e4ad5017` | vista NO |
| Lámina de reposo SE 2 × 2 | `varkhan_reposo_se_lamina_2x2.jpg` (← `Create_idle_animation_sprite_sheet_3d2531ff.jpg`) | `efab360581bd` | 4 fotogramas del reposo |

Todos 1024 × 1024 JPEG sobre verde. No se entregaron la ilustración maestra ni la hoja anatómica (opcionales).

**Asignación de orientaciones.** Los nombres de archivo no indican la dirección; se dedujo por el giro de la cabeza y
la posición del brazo corrompido (lado derecho anatómico): de frente, cara hacia la derecha = SE (coincide con la
pose de la lámina de reposo) y cara hacia la izquierda = SO; de espaldas, perfil hacia la derecha con el brazo en
primer plano = NE y perfil hacia la izquierda = NO. Revisar en la galería si alguna no coincide con la intención.

**«Segunda lámina seleccionada».** El ZIP contenía una sola lámina de reposo; es la que se ha usado. Si existía otra,
no llegó en la entrega (ver §11).

## 2. Archivos originales y procesados

- Originales: `docs/arte/ART.HERO.01.2.A/originales/` (copias byte a byte, sha256 en `manifest.json`).
- Maestros editables: `maestros/varkhan_{se,sw,ne,nw}.pxo` (PXO v8, estructura de Pixelorama v1.2.4, capas
  «Original adaptado» y «Retoque»; el SE con 4 fotogramas, 2 fps y etiqueta `reposo`) y su PNG exportado. Ida y vuelta
  PXO → PNG verificada: diferencia máxima 0 en todos.
- Juego: `public/iso/units/varkhan/varkhan_se.png` (768 × 192, 4 fotogramas), `varkhan_{sw,ne,nw}.png` (192 × 192).
- Variantes y hojas de inspección (×3/×2 sin suavizado sobre cuadros): `resultados/192/`, `resultados/256/`.
- Procedencia y métricas: `manifest.json`. Proceso reproducible: `tools/arte/procesar-varkhan-art-hero-01-2a.py`.

## 3. Resolución definitiva: 192 × 192

- Retícula real de los originales: ≈ 4 px por píxel en los estáticos y ≈ 2,6 px en la lámina (autocorrelación de
  bordes). Su resolución nativa es ≈ 226 px de cuerpo (estáticos) y ≈ 180 px (reposo): no coinciden, así que todo se
  normaliza a una altura común.
- Cuerpo de **168 px** (cabeza a suela) en un fotograma de **192 × 192**: es la altura del bárbaro anterior en su
  lámina (168 px sobre `tilePx` = 128 / 0,72), así que Varkhan se ve exactamente al mismo tamaño junto a los demás
  héroes, conserva `HERO_SCALE` y no toca la escala de combate.
- Se probó **256 × 256** (cuerpo 224, `tilePx` × 224/168) en el juego real: mismo tamaño en pantalla y sin ganancia
  visible. En combate a 1920 × 1080 Varkhan ocupa ≈ 75 px CSS de alto (casilla de 114 px): ambas versiones se reducen
  al dibujar; 256 sólo añade peso y más píxeles descartados. Comparativa: `capturas/` y `resultados/256/`.

## 4. Método de extracción

1. **Lámina 2 × 2** cortada en celdas de 512 en el orden sup. izq. → sup. der. → inf. izq. → inf. der.
2. **Fondo**: un píxel es fondo si G − máx(R, B) > 45 (cubre el verde y sus mezclas con el contorno, que son el halo).
   Se descartan componentes sueltos (restos de compresión).
3. **Reducción sin interpolación**: cada píxel de destino toma el *medoide* de los píxeles de figura de su bloque de
   origen (el color real que mejor representa al bloque). No aparecen colores nuevos ni desenfoque; los contornos
   oscuros del pixel art se conservan. Un píxel es opaco si su bloque es figura en ≥ 50 % (alfa duro).
4. **Halo**: despill del verde (G ≤ máx(R, B) + 4) y limpieza de motas < 6 px. Verificado sin halo sobre fondo gris,
   cuadros y los cuatro escenarios de zona.
5. **Escala común** del reposo (altura media de los 4 fotogramas), para que la respiración se conserve y no haya saltos
   de tamaño: variación de alto 2 px (12–14 px de techo) frente a 168.
6. Herramientas: Python (Pillow, NumPy, OpenCV) con el escritor PXO ya usado en ART.GLOBAL.02/03. Pixelorama no está
   instalado en el entorno de esta fase: los PXO se generan con su estructura v8 y se verifican por ida y vuelta, pero
   no se abrieron en la aplicación (ver §11).

## 5. Sistema de anclaje

- Punto de apoyo = centro de la casilla **entre las dos botas**: en la franja inferior del cuerpo (22 % del alto) se
  parte la figura por su centro horizontal, se mide la suela de cada mitad y el apoyo es (centro, media de las suelas).
  En isométrica la bota adelantada queda más baja; así el centro de la casilla cae entre los pies en las cuatro vistas.
- En el fotograma: `foot = [0.5, 0.875]` → (96, 168). La bota más baja llega como mucho a y = 180 (12 px de margen).
- **Registro del reposo**: se buscó el desplazamiento (±10 px de origen) que alinea piernas y botas de cada fotograma
  con el primero: `[0,0] [0,−1] [0,0] [0,0]` (un píxel de origen corregido en el 2.º). En destino los cuatro tienen el
  mismo apoyo (96,5; 168) y la misma suela (y = 180).
- **Estabilización de botas**: en la franja de piernas, las diferencias de color < 60 (ruido JPEG que el medoide
  convierte en parpadeo) se toman del primer fotograma. Píxeles distintos en piernas: 16,4–17,2 % → 0,7–2,0 %. Torso,
  brazo y hacha no se tocan: la respiración y el pulso de las grietas se conservan.

## 6. Configuración de la animación

| Parámetro | Valor |
| --- | --- |
| Fotogramas | 4 (orden de la lámina) |
| Duración por fotograma | **500 ms** (`VARKHAN_IDLE_MS`) |
| Ciclo | 2 s, bucle continuo, desfasado por unidad (`u.id × 397`) |
| Respiración procedural | desactivada en SE (la lleva el arte); activa en las vistas estáticas, como el resto de héroes |

Se evaluó 250–400 ms: el pecho sube en tres pasos y baja en uno, y a ese ritmo se lee como jadeo y el brillo de las
grietas parpadea. A 500 ms el aliento es pausado y pesado, acorde con el personaje. Medido en el juego: cambio de
dibujo cada 423–591 ms (fluctuación de la grabación), 4 cambios por ciclo, pies sin desplazamiento.

## 7. Arquitectura e integración

- `src/render/gridrig.ts`: nuevo tipo `DirectionalViews` (una tira por diagonal `se/sw/ne/nw`, `tilePx`, `foot`)
  como campo opcional `views` de `GridRig`; `viewFacing(dir)` agrupa las 8 direcciones del tablero (`sheetDir`) en las 4
  diagonales (las 4 direcciones de casilla caen exactamente en ellas) y `viewLoop` da el dibujo del bucle.
- `src/render/board.ts`: `drawViewUnit` dibuja la vista de la orientación **sin espejo**. Las acciones conservan los
  mismos tiempos y momento de golpe de su secuencia (el combate no cambia): embestida hacia el objetivo, destello y
  retroceso al recibir daño, saltito por casilla al andar. Barra de vida a la altura medida de la vista. Cadáver y
  caída: la vista se apaga a gris y se desvanece (no se recurre a la caída del diseño anterior). Si una tira no ha
  cargado aún, se dibuja la lámina anterior para no dejar la casilla vacía. El Avatar de la metamorfosis conserva su
  lámina (no hay arte nuevo); los efectos e indicadores de mutación se siguen dibujando.
- Profundidad y oclusión: sin cambios (`drawGridUnit` sigue en el mismo orden por diagonal); verificado detrás de
  enemigos, columnas y escudos.
- Identidad: `CLASSES.barbaro.name = 'Varkhan'`, campos opcionales nuevos `epithet` y `lore` en `ClassDef` (texto
  visible, sin catálogo paralelo). El sobrenombre aparece bajo el nombre en la selección de héroe.
- Sin cambios en estadísticas, habilidades, costes, efectos, mecánicas, motor, guardados, metaprogresión ni Supabase.

### Archivos modificados

`src/render/gridrig.ts`, `src/render/board.ts`, `src/core/classes/classes.ts`, `src/ui/screens.ts`,
`src/ui/frontArt.css`, `tools/arte/LEEME.md`; nuevos `public/iso/units/varkhan/*`,
`tools/arte/procesar-varkhan-art-hero-01-2a.py`, `tools/arte/validar-art-hero-01-2a.cjs` y este directorio.

## 8. Capturas (ejecución real)

- Cuatro orientaciones: `capturas/orientaciones/varkhan_{se,sw,ne,nw}.png` (anterior: `antes_*.png`).
- Movimiento real a las cuatro casillas vecinas (vista registrada durante el paso): `movimiento_real_*.png`.
- Reposo dentro del juego: `capturas/reposo/varkhan_reposo_se_juego.gif` (anterior: `antes_reposo_juego.gif`).
- Comparativa antes/después: `capturas/comparativas/antes_despues_orientaciones.png`; original → adaptación →
  juego: `original_adaptacion_juego.png`; fotogramas del reposo ×3: `reposo_se_fotogramas_x3.png`.
- Resoluciones: `capturas/resoluciones/osario_grupo4_{1920x1080,1600x900,1280x720}.jpg` y recortes; una sala de
  cada zona (osario, bosque_claro, ceniza_plaza, abismo_umbral).
- Combate: acciones (`accion_*`), daño recibido (`dano_recibido_*`), victoria 1920 y derrota 1280.
- Cooperativo (anfitrión e invitado, dos Varkhan) y partida reanudada.
- Datos de todas las pruebas: `capturas/validacion.json`.

## 9. Validación

| Prueba | Resultado |
| --- | --- |
| Movimiento SE/SO/NE/NO (real) | la vista dibujada durante cada paso es la de su dirección (4/4) |
| Brazo corrompido | siempre en el lado derecho anatómico; ninguna vista se invierte |
| Reposo | 4 dibujos, ≈ 500 ms, pies fijos (suela y = 180 en los 4), sin saltos de tamaño |
| Combate individual 1920 | victoria en 3 rondas con habilidades reales (Espinas, Desgarrar), sin errores |
| Daño recibido | destello y retroceso en el golpe real de un enemigo |
| Derrota 1280 | panel «Derrota», cadáver gris, sin errores |
| Cooperativo (dos pestañas) | mismo estado en anfitrión e invitado tras 6 acciones, dos Varkhan, sin errores |
| Partida guardada | guardar y cargar en mitad de combate: estado idéntico; `cls: 'barbaro'` se muestra como Varkhan |
| 1920 × 1080 / 1600 × 900 / 1280 × 720 | casilla 114 / 95 / 76 px; Varkhan proporcionado; HUD intacto |
| Escenarios de las 4 zonas | legible en los cuatro; las grietas carmesí destacan sobre fondos fríos y cálidos |
| `npm run build` | limpio |
| Pruebas focalizadas | `laminas_grid` y `pistolero2` pasan; `v9` tiene 1 fallo **previo** (también en `main` sin cambios: recuento de bendiciones) |

**Rendimiento** (Chrome sin interfaz, mismo equipo; orientativo): reposo con grupo de 4 a 1920 — antes 47,0 fps
(media 21,3 ms), después 51,2 fps (19,5 ms); combate completo 56,8 fps (media 17,6 ms). Cuatro tiras (≈ 1,0 MB
descomprimidas en memoria) que se suman a la rejilla anterior de 4,7 MB, que sigue cargada para el Avatar. Sin pérdida apreciable.

**Valoración artística (para el director).** La perspectiva de las cuatro vistas encaja con la cámara isométrica de
los escenarios; el tamaño frente a la casilla iguala al del bárbaro anterior; brazo y hacha se leen en SE y SO; en NE y
NO el brazo se reconoce por sus grietas aunque la figura se vea de espaldas. Al tamaño real de combate (≈ 75 px) el
detalle fino (runas del hacha, tatuajes) se pierde, como en el resto de héroes. El brillo de las grietas es intenso en
SE (lámina de reposo) y algo más contenido en las vistas estáticas: diferencia visible al girar. La vista SE es más
corpulenta que la SO por el propio original. **Pendiente de su revisión visual.**

## 10. Recomendaciones para producir las animaciones restantes

1. Entregar cada animación como lámina de una fila o 2 × 2 **por orientación** (SE, SO, NE, NO), mismo verde puro,
   mismo encuadre y la misma escala que la lámina de reposo SE (cuerpo ≈ 465 px en celda de 512, pies en la misma
   altura de la celda). Así la escala común y el registro de piernas funcionan sin retoques.
2. Mantener la proporción de la lámina de reposo (retícula ≈ 2,6 px). Los estáticos llegaron a otra escala (≈ 4 px):
   evitarlo reduce la diferencia de intensidad del carmesí entre vistas.
3. Orden mínimo por prioridad: reposo SO/NE/NO → andar (4 orientaciones, 4–6 fotogramas) → ataque del hacha →
   herido → muerte → furia (aura) → mutaciones (capas superpuestas alineadas con cada vista) → Avatar.
4. En cada animación, las botas deben permanecer en el mismo sitio salvo en andar; indicarlo en el prompt evita
   desplazamientos involuntarios.
5. Pedir la ilustración maestra y el retrato nuevos: la selección de héroe y el HUD siguen con el retrato anterior.

## 11. Problemas detectados y pendientes

- **Sin arte de acción**: ataques, furia y metamorfosis se leen con la vista en reposo (embestida, destello,
  retroceso). Se pierden la animación de tajo/aura del diseño anterior y las capas de mutación (piernas, corazón,
  brazos) sobre el cuerpo; los indicadores de mutación siguen. El Avatar usa aún su lámina antigua.
- **Retrato e ilustración** de selección y HUD: siguen los anteriores (no se entregaron originales nuevos).
- **Una sola lámina de reposo** en la entrega (la indicación pedía la segunda seleccionada).
- **Pixelorama** no disponible en este entorno: PXO verificados por ida y vuelta, no abiertos en la aplicación.
- **Orientaciones deducidas** de los originales (§1): confirmar.
- Prueba previa fallida en `tests/v9.test.ts` (ajena a esta fase).

## 12. Propuesta de estándar técnico para los otros siete héroes

| Elemento | Estándar |
| --- | --- |
| Datos | `GridRig.views: DirectionalViews` con `se`, `sw`, `ne`, `nw`; una tira PNG de una fila por orientación y animación |
| Fotograma | 192 × 192, cuerpo 168 px (ajustable por clase si su silueta lo pide, manteniendo `tilePx` = 128 / 0,72 × cuerpo / 168) |
| Anclaje | `foot = [0.5, 0.875]`, apoyo entre las dos botas (media de las suelas) |
| Espejo | prohibido: cada orientación con su dibujo; `viewFacing` agrupa las 8 direcciones del tablero |
| Reposo | 4 fotogramas, 500 ms por defecto; respiración procedural sólo en vistas de un dibujo |
| Proceso | `procesar-…py` como plantilla: croma por dominancia, medoide, despill, registro de piernas, estabilización, PXO + manifest |
| Validación | `validar-…cjs` como plantilla: orientaciones reales, grabación, 3 resoluciones, 4 zonas, combate, guardado, coop, antes/después |
| Rutas | `docs/arte/ART.HERO.<n>/{originales,maestros,resultados,capturas}`, `public/iso/units/<heroe>/` |
| Identidad | `ClassDef.name`, `epithet`, `lore`; el `id` de clase no cambia nunca |

## 13. Publicación

- Commit `dac0cf2` directamente en `main` (sin ramas, por indicación de la fase), `npm run build` limpio antes.
- Flujo «Compilación y despliegue a GitHub Pages» (ejecución 48792693423): `build` ✔ y `deploy` ✔.
- https://ttequilasunryze.github.io/runas-del-abismo/ responde con la portada del juego. Desde el entorno de esta
  fase no se pudo descargar directamente el recurso publicado (dominio no permitido por la red de la sesión); la
  comprobación visual del despliegue queda para el director.
