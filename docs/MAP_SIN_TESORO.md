# MAP.SIN_TESORO · Retirada de las salas del tesoro

Decisión del director (06/12/2026): las salas del tesoro desaparecen del mapa y su tasa de aparición pasa a salas
desconocidas o de acontecimiento.

## Qué cambia (sólo en expediciones nuevas)

- `newRun` marca las expediciones del mapa procedural (VS.MAP) con `RunState.noTreasure = 1`.
- **Generación del mapa** (`generateExpeditionMap`, `profileWithoutTreasure`): cada plaza de tesoro de los perfiles de
  zona (Z1: 1, Z2: 2, Z3: 2, Z4: 1) se reparte como sala desconocida en las mismas filas de elección. El máximo de
  desconocidas por ruta sube en la misma cantidad para que el validador siga encontrando mapas.
- **Resolución de las desconocidas** (`UNKNOWN_ROOM_WEIGHTS_NO_TREASURE`): la cuota del cofre (8 de 100) pasa a
  acontecimiento: acontecimiento 68, combate 12, mercader 6, hoguera 5, santuario 5, forja 4.
- **EVR.011 «Reconstruir una cámara»** y el efecto `mapTreasure`: convierten un combate posterior en una sala desconocida en
  lugar de un tesoro.

Simulación (3.000 mapas por zona y variante, con y sin «sin descanso»): 0 fallos de generación, 0 tesoros. Media de
desconocidas por mapa: Z1 3,22 → 3,61; Z2 5,00 → 6,70; Z3 6,03 → 8,00; Z4 4,72 → 5,76. En 100.000 resoluciones, 0 cofres.

## Qué no cambia

- Las partidas guardadas sin la marca (y el mapa clásico `makeMap`) conservan sus tesoros y su tabla de resolución; los
  mapas que generan son idénticos a los de antes (misma secuencia de azar).
- La sala del cofre, las reliquias del catálogo, la economía y el resto de fuentes de reliquias (élites, jefes,
  acontecimientos) no se han tocado. **Efecto de balance:** el cofre era una fuente garantizada de reliquias por zona;
  ahora esas reliquias sólo llegan por las demás fuentes.

## Pruebas

`tests/unknownRooms.test.ts` (nueva comprobación MAP.SIN_TESORO; el cofre se prueba como partida anterior) y
`tests/narrativeChains.test.ts` (valida el mapa con el perfil sin tesoro) actualizadas a la nueva regla.
