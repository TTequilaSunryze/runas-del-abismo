# ART.HERO.01.5.C — Perfeccionamiento de la marcha de Varkhan (SE)

Mejora del ciclo esquelético aprobado en ART.HERO.01.5.B y prueba temporal en el tablero: Varkhan recorre cinco
casillas con los pasos sincronizados con el desplazamiento. **El juego publicado no cambia**: la prueba se hizo con el
parche temporal `prueba_tablero.patch` en el servidor local y el código se restauró después.

> **Estado: pendiente de validación visual del director.**

## 1. Cambios en el ciclo

Mismo rig, mismas piezas y mismos píxeles originales (01.5.B); sólo cambia el movimiento
(`tools/arte/esqueleto-varkhan-art-hero-01-5c.py`):

| Parámetro | 01.5.B | 01.5.C |
| --- | --- | --- |
| Dibujos por ciclo | 8 | **12** (más fluido con la zancada mayor) |
| Zancada (medio paso, px del original) | 60 | 75 (+25 %, punto de partida) · **150 (recomendada)** · 225 (alternativa) |
| Caída de la pelvis tras el contacto | 9, en el contacto | **18, con 0,045 de ciclo de retraso** (amortigua el peso: marcha pesada) |
| Transferencia de peso lateral | 10 | **18**, sincronizada con el apoyo |
| Oscilación de torso y hombros | ±1,2° | **±2,4°**, con retraso respecto a la pelvis |
| Faldón | ±3° | ±4°, con retraso |
| Despegue / recepción del pie | 14° / −7° | 16° / −8° |
| Hacha | rígida | rígida, parte del bloque superior: agarre intacto |

Exportación 384 × 384 con el estándar 01.2.B (un Lanczos premultiplicado, apoyo `[0.5, 0.875]`) y PXO verificado
(diferencia 0) en `zancada_<S>/`. Poses por dibujo y métricas en `zancada_<S>/marcha.json`.

## 2. Sincronía con el desplazamiento

Medido en el juego: **una casilla equivale a ≈ 1500 px del original** a lo largo de la marcha (osario 1492,
bosque_claro 1507, ceniza_plaza 1498, abismo_umbral 1507: la figura y la casilla escalan igual en todos los
escenarios). El pie apoyado retrocede 4·S por ciclo, así que:

| Zancada S | Pasos por casilla | Ciclos por casilla | ms por casilla con pasos de 300 ms |
| --- | --- | --- | --- |
| 75 (+25 %) | 10 | 5 | 3000 |
| **150** | **5** | **2,5** | **1500** |
| 225 | 3,3 | 1,67 | 1000 |
| 300 (descartada) | 2,5 | 1,25 | 750: la pelvis tiene que hundirse 148 px y el muslo trasero gira 90°; se rompe la figura |

En la prueba, el dibujo de la marcha sale de la **distancia recorrida** (no del reloj):
`dibujo = ⌊casillas · ciclos_por_casilla · 12⌋ mód 12`, y la figura avanza a saltos de un dibujo
(1/30 de casilla con S = 150). Resultado: el pie apoyado queda fijo en el suelo; deriva máxima calculada
**0,13 px de pantalla a 1080p** (S = 150) y 0,19 px (S = 225), también al arrancar y frenar con la aceleración del
tablero.

**Decisión pendiente (ritmo de juego).** Hoy un héroe tarda 380 ms por casilla. A ese ritmo, unos pasos que no
patinen tendrían que ser de 76 ms con S = 150 (una carrera) o necesitarían una zancada de ≈ 750 px, que el recorte 2D
no admite sin romperse. Para una marcha pesada creíble, Varkhan debe tardar **≈ 1,0–1,5 s por casilla**: 1500 ms con la
zancada 150 (pasos cortos y firmes) o 1000 ms con la zancada 225 (pasos más largos, más rápidos). Afecta a cuánto dura
el desplazamiento en pantalla, no a las reglas.

## 3. Grabaciones del recorrido real

`grabaciones/` (MP4 H.264, 25 fps; el recorte va ampliado ×3 sin suavizado y también hay versión a pantalla completa):

- `varkhan_marcha_zancada150.mp4` — **recomendada**: S = 150, 1500 ms por casilla, 5 casillas hacia el SE.
- `varkhan_marcha_zancada225.mp4` — alternativa: S = 225, 1000 ms por casilla.
- Cada una incluye 1,6 s de reposo previo, el arranque, la marcha con la aceleración del tablero y la vuelta al reposo
  (la animación de reposo sureste aprobada).

Condiciones de la prueba (no son del juego): Varkhan se coloca en una fila con seis casillas libres, se le dan puntos
de movimiento para cinco casillas y se le mantiene mirando al SE también en reposo para ver la transición en la misma
vista (en el juego se gira hacia el enemigo más cercano). El movimiento lo ejecuta el motor real (`move`), sin errores.
Guion: `tools/arte/grabar-marcha-art-hero-01-5c.cjs`.

## 4. Calidad y limitaciones

- Sin deformaciones ni estiramientos (sólo rotación y traslación de piezas); juntas cubiertas por polainas, caña, faldón
  y brazo; en reposo el compuesto sigue siendo idéntico al original.
- Con zancada 150–225 asoma más muslo delantero bajo el faldón en el balanceo y la rodilla se ve fuera de la polaina:
  plausible, pero es la parte que más delata el recorte.
- La oscilación de hombros es una rotación del bloque superior (brazos, hacha y torso juntos): no hay balanceo
  independiente de brazos, coherente con el agarre a dos manos.
- La sincronía exacta exige que el tablero use el dibujo según la distancia (no según el tiempo) y avance la figura a
  saltos de dibujo; es lo que hace el parche de prueba.

## 5. Para integrarlo (cuando se apruebe)

1. Añadir a `DirectionalViews` una tira de marcha por orientación y su `ciclosPorCasilla`.
2. En `drawViewUnit`, al andar: dibujo por distancia y posición a saltos de dibujo (como el parche), sin el saltito
   procedimental.
3. Tiempo por casilla propio de la vista (p. ej. `msPorCasilla` en el rig) en lugar del `STEP_MS` común.
4. Producir SO, NE y NO con el mismo método (un rig por orientación).
