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
