# ART.HERO.01.5.B — Prueba de animación esquelética 2D de Varkhan (caminar SE)

Alternativa controlable a los ciclos de Flow: Varkhan se recorta en piezas articuladas a partir del sprite original
sureste aprobado (2048 × 2048) y se anima por código con cinemática inversa. **Prueba visual: el juego no cambia** (los
sprites aprobados siguen en `public/`; la prueba en el tablero se hizo en caliente, sin guardar nada).

> **Estado: pendiente de validación visual del director.**

## 1. Herramientas

| Herramienta | Uso |
| --- | --- |
| `tools/arte/esqueleto-varkhan-art-hero-01-5b.py` (Python, NumPy, OpenCV, Pillow) | recorte, reconstrucción, IK, composición, exportación 384 y PXO |
| `docs/arte/ART.HERO.01.5.B/rig_varkhan_se.json` | el esqueleto como **datos**: polígonos de piezas, pivotes, jerarquía, capas, zonas reconstruidas |
| `tools/arte/comparar-caminar-art-hero-01-5b.py` | normaliza la lámina de Flow con el mismo estándar y genera las comparativas y métricas |
| Juego real (Vite + Chrome) | prueba en caliente de la tira en la vista SE del tablero a 1920 × 1080 y 1280 × 720 |

Se descartaron Spine/DragonBones (no disponibles en el entorno y con licencias o exportadores ajenos al proyecto) y
Pixelorama (no tiene esqueletos ni IK). La solución propia es reproducible, versionable y produce exactamente el
formato aprobado.

## 2. Piezas, pivotes y jerarquía

`resultados/piezas_y_pivotes.png` muestra la segmentación. Piezas: **upper** (torso, cabeza, brazos, manos y hacha),
**faldón**, **muslo / pierna (caña de bota) / pie** de cada lado y un **relleno de sombra** entre las piernas.

```
pelvis ─ upper (sólido: el hacha es rígida y el agarre de las dos manos no puede romperse)
       ├ relleno de sombra (sólo existe bajo otras piezas)
       ├ faldón (oscila con retraso)
       ├ muslo delantero ─ pierna delantera ─ pie delantero
       └ muslo trasero  ─ pierna trasera  ─ pie trasero
capas: relleno · muslo T · pie T · pierna T · faldón · muslo D · pie D · pierna D · upper
```

Pivotes (píxeles del original): caderas (805, 1170) y (1238, 1140), rodillas en el borde superior de las polainas de
pelo (770, 1455) y (1262, 1312), tobillos en la caña (720, 1785) y (1272, 1562), faldón (1045, 1222).

**Viabilidad de separar más piezas.** Cabeza, brazos, antebrazos y manos no se separaron: brazos y manos están
delante del torso y sujetan el mango; moverlos exige reconstruir medio torso y, con las dos manos en el mango, el
hacha y los brazos sólo pueden moverse juntos. Para un ataque sí serán necesarios (ver §7).

## 3. Píxeles originales y zonas reconstruidas

- Cada píxel visible es del original: en reposo, el compuesto reproduce el sprite **sin un solo píxel distinto**
  (diferencia máxima 0).
- Sólo se reconstruye lo que en reposo queda tapado por una pieza superior: muslos bajo el brazo y bajo las polainas,
  empeines bajo la caña de la bota y el borde del faldón bajo la rodilla. Método: **reflejo** de los píxeles vecinos de
  la propia pieza (conserva textura y sombreado) y difusión para lo que el reflejo no alcanza.
- Juntas sin huecos: las polainas de pelo cubren la rodilla, la caña cubre el empeine y el faldón y el brazo cubren las
  caderas; el relleno de sombra evita que se vea el fondo entre faldón y muslo.

## 4. Ciclo de caminar

8 fotogramas a 110 ms (ciclo 0,88 s), caminando en el sitio (el motor desplaza la unidad):

- **Alternancia real**: cada pie recorre el suelo isométrico (dirección SE); apoyo la primera mitad de su fase y
  balanceo la segunda, con las piernas en contrafase.
- **Rodilla por IK de dos huesos** con las longitudes del dibujo, doblada hacia el mismo lado que en el original
  (el reposo es la identidad y la flexión es continua).
- **Peso**: la pelvis baja en los contactos y se desplaza hacia el pie de apoyo; el torso contrarrota ±1,2°; el faldón
  oscila ±3° con retraso; el pie recibe con el talón y despega con la puntera.
- **Sin deformar**: cada pieza sólo rota y se traslada (una pasada bicúbica a 2048, alfa premultiplicado); ningún hueso
  se estira. La pierna trasera, más corta en pantalla por el escorzo, baja la cadera en proporción.
- Parámetros ajustables en el guion (`STRIDE`, `LIFT`, `DROP`, `BOB`, `SHIFT`, `CENTER`…); poses por fotograma en
  `esqueleto.json`.

## 5. Exportación 384 × 384 (compatible con el sistema aprobado)

`resultados/varkhan_se_caminar_384.png` (3072 × 384, 8 columnas) y `caminar_0..7.png`: un único Lanczos premultiplicado
desde el compuesto a resolución original, cuerpo 336 px, apoyo `[0.5, 0.875]` — el estándar de ART.HERO.01.2.B, así que
entra en `DirectionalViews` cambiando sólo la tira y `cols`. PXO v8 editable `varkhan_se_caminar_384.pxo` (ida y
vuelta: diferencia 0). Prueba en el tablero: `comparativas/juego_*_caminar_x2.gif` y `juego_1920x1080_fotogramas_x2.png`.

## 6. Comparación con Flow

`comparativas/esqueleto_vs_flow_x1.gif` / `_x2.gif` (mismo ciclo) y `esqueleto_vs_flow_fotogramas.png`.

| Criterio | Esqueleto 2D | Flow |
| --- | --- | --- |
| Fidelidad al diseño aprobado | idéntico píxel a píxel (mismas grietas, runas, hacha) | redibuja cada fotograma: grietas, runas y proporciones cambian |
| Anatomía de las piernas | alternancia correcta y constante; nunca se cruzan ni intercambian | zancada más amplia y viva, pero la forma y la posición de las piernas cambian de un fotograma a otro sin una fase clara |
| Estabilidad (384 px) | apoyo ±2,5 px, techo ±3 px | apoyo ±23,5 px, techo ±9 px |
| Hacha y agarre | rígida, agarre exacto | cambia de ángulo y de forma |
| Control | parámetros numéricos, repetible | regenerar y esperar |
| Expresividad | contenida: no hay giro de cadera 3D ni escorzo de piernas | más natural en volumen |

## 7. Limitaciones

- Es animación de recortes en el plano: no hay rotación 3D. Zancada y flexión deben ser moderadas; más amplitud
  revela que las piezas giran en el plano de la pantalla.
- La parte superior se mueve como un bloque (balanceo y contrarrotación): sin balanceo de brazos, coherente con el
  agarre a dos manos del hacha, pero un ataque necesitará separar brazos y hacha y reconstruir el torso detrás.
- La pierna delantera revela algo de rodilla fuera de la polaina en el balanceo (anatómicamente plausible); quedan
  pequeños mechones del pelo de la polaina que, al ampliar, se ven como trazos cortos.
- Cada vista (SE, SO, NE, NO) necesita su propio rig: el dibujo de cada orientación es distinto.
- Definir polígonos y pivotes lleva unas horas por vista; animar después es inmediato.

## 8. Reutilización para los ocho héroes y los enemigos

Viable y recomendable para **caminar, reposo, recibir daño y respirar**, siempre partiendo del estático aprobado de
cada orientación: se copia el rig JSON, se ajustan polígonos y pivotes y se reutilizan el motor y los parámetros. Para
ataques y animaciones con mucho volumen (giros, golpes por encima de la cabeza) conviene un modelo híbrido: esqueleto
para el cuerpo y piezas extra dibujadas (o encargadas) para las zonas que el original no muestra. Los enemigos con
silueta simple son los mejores candidatos.

**Pasos para integrar cuando se apruebe**: generar las cuatro orientaciones, añadir el estado de andar en
`DirectionalViews` (hoy sólo hay reposo por vista) y que el tablero use la tira de andar mientras la unidad se desplaza.
