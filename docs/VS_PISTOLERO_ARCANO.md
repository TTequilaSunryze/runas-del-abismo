# Pistolero Arcano 2.0 · auditoría e integración visual

## Grimorio y tambor

| Acceso | Habilidades | Confirmación visual |
| --- | --- | --- |
| Kit | Disparo arcano, Recarga alquímica, Fusión balística | Disparo desde el arma, carga junto al personaje y reacción confirmada en destino. |
| Desbloqueables | Cámara ardiente, Giro de tambor, Paso de pólvora, Disparo de ruptura, Reacción alquímica, Última palabra | Conversión y rotación del tambor, polvo al salir, disparo con rotura de escudo, efecto de la bala conservada y ráfaga por impactos emitidos. |
| Auxiliares | Improvisación arcana, Fantasma del gatillo | Carga inicial y eco abisal de salida. |

El tambor FIFO guarda Ígnea, Glacial y Voltaica como `fire`, `ice` y `volt`. Capacidad 4, o 5 con Reserva. Recarga añade las balas elegidas al final y da 1 PM. Disparo y Ruptura consumen la primera cuando lo confirma el motor. Reacción usa su efecto sin consumirla. Fusión consume las dos primeras y el par es independiente del orden. Última palabra vacía el tambor, pero la ráfaga audiovisual solo muestra los disparos efectivamente resueltos. Improvisación permite elegir dos balas al inicio y da 1 PM en la primera fusión de elementos distintos de cada turno.

| Pareja | Reacción | Lámina de contacto |
| --- | --- | --- |
| Ígnea + Ígnea | Incineración, Quemadura | Fuego |
| Ígnea + Glacial | Choque térmico, cruz | Fuego y hielo |
| Ígnea + Voltaica | Tormenta incendiaria, saltos y Quemadura | Fuego y electricidad |
| Glacial + Glacial | Cero absoluto, ralentización | Hielo |
| Glacial + Voltaica | Parálisis conductora, ralentización también a adyacentes | Hielo y electricidad |
| Voltaica + Voltaica | Sobretensión, ignora armadura | Electricidad |
| Tres distintas con Trifusión | Cataclismo elemental, área y saltos | Fusión pura |

Las runas exclusivas son Perforante (`r2_p_perforante`), Propulsora (`r2_p_propulsora`), Réplica (`r2_p_replica`), Reserva (`r2_p_reserva`), Recarga táctica (`r2_p_tactica`), Alquimia pura (`r2_p_pura`), Catalizador (`r2_p_catalizador`), Reacción residual (`r2_p_residual`) y Trifusión (`r2_p_trifusion`). El trazo de penetración, el retroceso, el segundo impacto y la recuperación de bala leen la resolución efectiva. Las variantes de carga reflejan el tambor resultante en el HUD.

Corazón de pólvora (`p2_polvora`) marca la posición de las explosiones que causaron un efecto confirmado. Fantasma del gatillo (`p2_fantasma`) usa la acción temporal de desplazamiento. Tambor imposible (`p2_imposible`) usa el mismo destello de retorno de Reacción residual cuando una bala entra realmente en el tambor.

## Presentación

El rig existente conserva reposo, gesto arcano, disparo clásico, voltereta y reacción. La presentación 2.0 toma la pose de puntería del rig para anclar el destello al cañón. Comparte marcha de 95 ms por fotograma y caída de 120, 160, 200 y 420 ms con el Arquitecto. Las láminas corporales mantienen el pivote 176, 197,6. El registro compartido carga los atlas bajo demanda y ofrece geometría procedural mientras falte una imagen. Los efectos universales de tajo y veneno quedan registrados para usos futuros. El resto del juego conserva sus recetas.

Los metadatos visuales acompañan al evento de lanzamiento validado por el anfitrión. Las balas, las posiciones y los receptores se capturan durante la resolución. La cola existente gobierna audio y contactos, limita las trayectorias y elimina los efectos transitorios al recuperar un snapshot. El HUD y el estado autoritativo se actualizan con el resultado del motor. El modo de movimiento reducido conserva las confirmaciones sin proyectiles animados.

## Corrección de reproducción en combate

La validación anterior se hizo en un tablero aislado. Al repetirla en la aplicación publicada, con una partida recuperada mediante **Continuar** y 880 ms adicionales en las solicitudes de atlas, el primer disparo consumía la bala sin dibujar boca, proyectil ni impacto. El contacto fijaba el respaldo si la imagen seguía cargando al llegar el impacto. En la partida clásica el clic resolvía `g_disparo`, que estaba fuera de la cronología de los atlas.

Ahora el tablero precarga el lote al encontrar al Pistolero y la cronología espera a las imágenes pertinentes. Una descarga fallida, inválida o agotada a los 3 s permite el respaldo. Los disparos dirigidos y la recarga clásicos también usan la presentación compartida. El disparo sin elemento dibuja la lámina de proyectiles en gris. La versión con movimiento reducido usa fotogramas estáticos de recarga e impacto.

| PNG y dimensiones RGBA | Habilidad o evento | Reproducción | Anclaje | Problema corregido |
| --- | --- | --- | --- | --- |
| `pistolero_muzzle.png` · 384 × 64 | Lanzamiento de disparo confirmado | `drawDrumShot` → `drawFxAtlas` | Cañón de la pose `aimShot`, reflejado con el cuerpo | Precarga, ventana visible de 210 ms y entrada clásica |
| `pistolero_projectiles.png` · 256 × 192 | Bala Ígnea, Glacial o Voltaica confirmada | `drawDrumShot` → `drawFxAtlas`; filas 0, 1, 2 | Trayectoria orientada entre cañón y objetivo | Espera de carga, más recorrido visible y variante acromática para disparo sin elemento |
| `pistolero_fusion_fire_ice.png` · 768 × 128 | Choque térmico | `drumImpact` → `RuneTimeline.drawContact` | Objetivo primario confirmado | El atlas queda disponible antes del impacto |
| `pistolero_fusion_fire_lightning.png` · 768 × 128 | Tormenta incendiaria | `drumImpact` → `RuneTimeline.drawContact` | Objetivo primario confirmado | El atlas queda disponible antes del impacto |
| `pistolero_fusion_ice_lightning.png` · 768 × 128 | Parálisis conductora | `drumImpact` → `RuneTimeline.drawContact` | Objetivo primario confirmado | El atlas queda disponible antes del impacto |
| `pistolero_fusion_pure.png` · 768 × 128 | Cataclismo elemental con Trifusión real | `drumImpact` → `RuneTimeline.drawContact` | Objetivo primario confirmado | El atlas queda disponible antes del impacto |
| `pistolero_reload.png` · 576 × 96 | Recarga, carga inicial, giro o devolución efectiva de bala | `drumGesture` → `RuneTimeline.draw` | Zona del tambor en el lanzador | Precarga y escala aumentada; entrada clásica |
| `pistolero_walk.png` · 1408 × 208 | Trayecto de una orden de movimiento | `Board.drawGridUnit` → `gridFrame` | Pies interpolados y orden de profundidad | Validación de columnas 0–3 desde un clic sobre el tablero |
| `pistolero_death.png` · 1408 × 208 | Evento de muerte y cadáver | `flushFalls` / `Board.drawCorpse` → `gridFrame` | Casilla del golpe letal, a su profundidad | Validación de columnas 0–3 desde el ataque enemigo y persistencia de la última |

Las rutas de los efectos salen del registro `fxAtlas.ts` bajo `public/iso/fx`. Las corporales salen de `gridrig.ts` bajo `public/iso/units`. Los efectos usan celdas cuadradas y la marcha y la caída conservan sus celdas de 352 × 208, pivote y escala del rig. Los nueve recursos tienen una activación de combate comprobable. La validación en navegador intercepta únicamente las llamadas de dibujo para anotar el archivo, la fila, la columna y el anclaje, y captura el lienzo durante la reproducción. Las acciones entran por los controles del juego y las resuelve la sesión.
