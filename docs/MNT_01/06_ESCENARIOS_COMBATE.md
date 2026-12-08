# MNT.01 · 6. Especificación de 15 escenarios de combate (Zona 2, Zona 3 y Abismo)

**Alcance:** especificación para producción artística. Ninguno de estos escenarios se implementa todavía; hoy todas
las zonas juegan en las cinco salas de Zona 1 (`STAGE_ROLES` en `src/game/stageAssign.ts`).

## A. Referencia técnica: los escenarios ilustrados de Zona 1

Un escenario es **una ilustración completa prerenderizada** más una definición (`StageDef` en `src/game/stages.ts`) que
describe todo lo jugable. La imagen no lleva información funcional.

| Sala | Imagen | Rejilla | Casillas pisables | Libres | Capacidad (0,2) | Ancho de casilla | `figureScale` | Oclusores | Uso |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Osario | 1672×941 | 13×13 | 124 | 113 | 22 | 127 px | 1,45 | 6 | normal, élite, jefe |
| Capilla Profanada | 1376×768 | 11×12 | 90 | 85 | 17 | 107 px | 1,22 | 5 | normal, élite |
| Cripta Inundada | 1376×768 | 11×9 | 65 | 64 | 12 | 115 px | 1,31 | 3 | encuentros pequeños |
| Mazmorras del Olvido | 1376×768 | 13×12 | 111 | 104 | 20 | 115 px | 1,31 | 5 | normal, élite, grandes |
| Santuario Abisal | 1376×768 | 12×14 | 101 | 100 | 20 | 113 px | 1,29 | 3 | jefe de Zona 1 |

Lo que define cada sala: calibración de la rejilla (`grid.origin`, vectores `u` y `v` de una casilla), contorno del
pavimento (`floor`), corte bajo el HUD (`maxCenterY = 643` en 768 px de alto), casillas excluidas, obstáculos
(`blocks`, con `movement`/`sight`), **oclusores** (polígonos recortados de la propia imagen con su casilla de
profundidad, o `null` = primer plano siempre delante), 6 inicios de héroe, inicios de enemigo y luces aditivas.
Márgenes de interfaz a 1920×1080: 60 px arriba y 175 px abajo.

**Formato de entrega:** PNG o JPG de **1376×768** (16:9, se escala a la pantalla), proyección isométrica 2:1, sin
personajes, sin texto, con la arquitectura que tape (columnas, braseros, arcos en primer plano) pintada en la misma
imagen, para recortarla después como oclusor. Opcional: una versión «sin primer plano» facilita el recorte.

### Requisitos nuevos (perspectiva más alejada y superficie amplia)

1. **Casilla de ~96–104 px de ancho** en 1376 px (hoy 107–127). La cámara se aleja ≈15 % y la superficie crece sin
   cambiar la escala relativa de las figuras (`figureScale = 1,45 × ancho / 127` se mantiene por fórmula).
2. **Superficie mínima** (casillas pisables libres, sin contar exclusiones): normal ≥ 80, élite ≥ 90, jefe ≥ 105.
   Así la capacidad (`× 0,2`) es ≥ 16/18/21 unidades: cuatro héroes, invocaciones, objetivos de jefe y oleadas.
3. **Arquitectura proporcionada al personaje de ART.UI.09.1** (medido en el Santuario): un héroe mide de alto
   ≈ 0,55 veces el ancho de una casilla (≈ 60 px en la ilustración), un élite ≈ 0,8 y un jefe ≈ 1,1–1,25 (apartado 2
   de MNT.01). Las puertas actuales miden unas tres alturas de héroe: mantener esa relación. Ningún techo bajo sobre la
   zona pisable: los jefes deben caber de pie.
4. **Pavimento entre y = 260 y y = 643** (en 768 px): por encima de 260 queda arquitectura de fondo; por debajo de
   643, el HUD.
5. **Oclusión deliberada**: 2–4 elementos verticales en el tercio medio (columnas, troncos, braseros) y 1–2 piezas de
   primer plano en los bordes inferiores. Nunca un oclusor de primer plano sobre el centro del pavimento.
6. **Lectura de casilla**: el suelo debe tener un patrón regular (losas, raíces planas, placas) que ayude a calibrar
   la rejilla; nada de terreno caótico sin juntas.

## B. Zona 2 — El Bosque Corrompido

Paleta base: verdes apagados `#22321f`–`#66784e`, savia negra, acentos ácido `#9be05a` y magenta `#c24a8a`.

**Z2-E01 · El Claro de las Raíces**
- Concepto: claro circular rodeado de troncos colosales; raíces planas forman el pavimento. Primer combate de la zona.
- Cromática: verde musgo y marrón, haces de luz verdosa desde las copas.
- Arquitectura: anillo de troncos (sin edificios), un tocón gigante al fondo.
- Decorativos: setas luminosas, huesos de presas, telarañas entre raíces.
- Superficie: óvalo amplio 12×11 (≈95 libres), centro despejado.
- Obstáculos: 2 tocones (bloquean movimiento y visión), 1 zona de raíz alta.
- Oclusión: 2 troncos en el tercio medio, ramas colgantes en las esquinas superiores (primer plano).
- Inicios: héroes abajo a la izquierda; enemigos arriba a la derecha y en el lateral (lobos que flanquean).
- Adecuación: normal ✔, élite ✔, jefe —.

**Z2-E02 · La Hondonada Pútrida**
- Concepto: depresión encharcada de savia negra con pasarelas de troncos.
- Cromática: negro-verdoso, reflejos aceitosos, niebla baja.
- Arquitectura: pasarelas de troncos atados, postes de una antigua aldea.
- Decorativos: charcos de savia (sin regla: decorado), juncos, cadáveres de ciervo.
- Superficie: tres plataformas unidas por pasarelas de 2 casillas de ancho (≈85 libres).
- Obstáculos: charcos profundos como vacío entre plataformas (no pisables).
- Oclusión: postes de la aldea; juncos de primer plano en el borde inferior.
- Inicios: héroes en la plataforma izquierda; enemigos repartidos en las otras dos.
- Adecuación: normal ✔, élite —, jefe —. Favorece a distancia y movilidad.

**Z2-E03 · El Templo Engullido**
- Concepto: ruinas de un templo de piedra que el bosque ha devorado; columnas abrazadas por raíces.
- Cromática: piedra gris verdosa, flores magenta parásitas.
- Arquitectura: columnata parcial, altar central partido, escalinata al fondo.
- Decorativos: estatuas cubiertas de musgo, braseros apagados.
- Superficie: nave rectangular 13×11 (≈100 libres) con pasillos laterales.
- Obstáculos: 4 columnas (bloquean visión), altar (bloquea movimiento).
- Oclusión: columnas del tercio medio; arco roto en primer plano a la derecha.
- Inicios: héroes en la entrada (abajo); enemigos junto al altar y en la escalinata.
- Adecuación: normal ✔, élite ✔, jefe ✔ (variante Cazador: trofeos de caza en las columnas).

**Z2-E04 · El Nido de la Tejedora**
- Concepto: cueva bajo un árbol hueco, paredes de telaraña.
- Cromática: blanco sucio de las telas sobre marrón oscuro; puntos cian de ojos.
- Arquitectura: interior de tronco, raíces como bóveda (alta: los jefes caben).
- Decorativos: capullos, huevos, restos envueltos.
- Superficie: compacta 11×10 (≈80 libres).
- Obstáculos: 3 capullos grandes.
- Oclusión: telas colgantes en primer plano superior; raíz-pilar central.
- Inicios: héroes por la entrada; enemigos al fondo y en los capullos laterales.
- Adecuación: normal ✔, élite ✔ (Reina de la zarza), jefe —.

**Z2-E05 · El Corazón del Bosque**
- Concepto: claro sagrado de la Madre Raíz; un árbol-madre gigante con corazón luminoso domina el fondo.
- Cromática: verde ácido intenso sobre negro, pulsos magenta.
- Arquitectura: anillo de menhires engullidos, raíces que convergen hacia el árbol.
- Decorativos: brotes luminosos (coinciden con la Raíz sanadora del jefe), ofrendas.
- Superficie: amplia 13×13 (≥110 libres), forma de abanico abierto hacia el árbol.
- Obstáculos: 2–3 menhires; el árbol queda fuera del pavimento.
- Oclusión: raíces gruesas en el tercio medio; menhir de primer plano en la esquina inferior izquierda.
- Inicios: héroes abajo; jefe al fondo centrado; guardias a los lados.
- Adecuación: jefe ✔ (los dos jefes de la zona), élite ✔.

## C. Zona 3 — Las Ruinas de Ceniza

Paleta base: carbón y óxido `#3a2622`–`#8a6a5c`, lava `#ff8a30`, oro ennegrecido.

**Z3-E01 · La Calzada Real**
- Concepto: avenida de entrada a la capital, flanqueada por estatuas decapitadas.
- Cromática: gris ceniza, cielo de humo naranja.
- Arquitectura: calzada de losas, estatuas, arco triunfal derrumbado al fondo.
- Decorativos: carros volcados, estandartes quemados.
- Superficie: alargada en diagonal 13×10 (≈95 libres).
- Obstáculos: 2 estatuas caídas, 1 carro.
- Oclusión: estatuas en pie del tercio medio; arco en primer plano superior izquierdo.
- Inicios: héroes en un extremo de la calzada; enemigos en el otro y tras las estatuas.
- Adecuación: normal ✔, élite ✔.

**Z3-E02 · La Forja Desbordada**
- Concepto: taller de la Fundidora; crisoles volcados han formado canales de metal.
- Cromática: negro y naranja incandescente, chispas.
- Arquitectura: nave industrial con vigas, cadenas y crisoles.
- Decorativos: moldes, lingotes, yunques.
- Superficie: 12×11 (≈90 libres) dividida por dos canales de metal.
- Obstáculos: canales (vacío no pisable con pasos de 1–2 casillas), 2 yunques.
- Oclusión: crisol colgante y vigas; cadenas en primer plano.
- Inicios: héroes en la entrada; enemigos al otro lado de los canales.
- Adecuación: normal ✔, élite ✔, jefe ✔ (Fundidora: añadir válvulas del crisol en los extremos).

**Z3-E03 · El Patio de los Ahorcados**
- Concepto: patio de un fuerte con patíbulos; aquí servía el Verdugo.
- Cromática: rojo apagado, ceniza clara, sombras duras.
- Arquitectura: muralla, patíbulos, torre de vigilancia.
- Decorativos: cuerdas, jaulas colgantes, picas.
- Superficie: cuadrada 12×12 (≈100 libres), centro abierto.
- Obstáculos: 2 patíbulos, pozo central.
- Oclusión: patíbulos; jaulas colgantes de primer plano.
- Inicios: héroes por la puerta; enemigos en el estrado del verdugo.
- Adecuación: normal ✔, élite ✔ (Verdugo, Inquisidor).

**Z3-E04 · La Biblioteca en Llamas**
- Concepto: biblioteca de la corte con estanterías ardiendo; el Inquisidor quemó los libros.
- Cromática: marrón y oro con llamas amarillas, papel flotando.
- Arquitectura: estanterías altas en anillo, galería superior, cúpula rota.
- Decorativos: libros, atriles, vidrieras rotas.
- Superficie: 11×11 (≈82 libres) con pasillos entre estanterías.
- Obstáculos: 4 estanterías caídas (bloquean visión).
- Oclusión: estanterías en pie del tercio medio; galería en primer plano superior.
- Inicios: héroes en la entrada lateral; enemigos tras las estanterías.
- Adecuación: normal ✔, élite —. Favorece cuerpo a cuerpo y emboscadas.

**Z3-E05 · El Salón del Trono Calcinado**
- Concepto: salón del trono; el Rey sigue sentado entre brasas.
- Cromática: negro, oro y rojo, luz de pira detrás del trono.
- Arquitectura: nave con columnas monumentales, escalinata al trono (fuera del pavimento), techo hundido.
- Decorativos: braseros eternos (coinciden con los objetivos del jefe), estandartes.
- Superficie: amplia 13×13 (≥110 libres).
- Obstáculos: 4 columnas; braseros como objetos del encuentro (no pintar bloqueos donde aparecen).
- Oclusión: columnas del tercio medio; brasero de primer plano en cada esquina inferior.
- Inicios: héroes abajo; jefe en la base de la escalinata; guardias a los lados.
- Adecuación: jefe ✔ (Rey Calcinado; vale para la Fundidora con cambio de luces), élite ✔.

## D. El Abismo

Paleta base: negro violeta `#16121f`–`#5a4a8a`, cian rúnico `#52d9d0`, magenta `#ff4080`.

**AB-E01 · El Umbral Roto**
- Concepto: primera plataforma del Abismo; restos de las tres zonas anteriores encajados en obsidiana.
- Cromática: violeta oscuro con islas de color de cada zona (verde, ocre).
- Arquitectura: plataforma flotante con un arco de catacumba partido.
- Decorativos: raíces del bosque, sillares quemados, runas flotando.
- Superficie: 12×11 (≈90 libres), bordes irregulares (vacío alrededor).
- Obstáculos: 2 bloques de piedra, huecos al vacío como no pisables.
- Oclusión: arco partido; runas de primer plano (translúcidas, sin tapar casillas).
- Inicios: héroes en el arco; enemigos en el borde opuesto.
- Adecuación: normal ✔, élite ✔.

**AB-E02 · El Archipiélago Rúnico**
- Concepto: varias islas unidas por puentes de luz rúnica.
- Cromática: negro con puentes cian.
- Arquitectura: islas de obsidiana, obeliscos.
- Decorativos: cadenas que cuelgan hacia la nada.
- Superficie: 4 islas unidas (≈85 libres).
- Obstáculos: obeliscos (bloquean visión).
- Oclusión: obeliscos; isla de primer plano en la esquina inferior.
- Inicios: héroes en una isla; enemigos repartidos.
- Adecuación: normal ✔. Favorece movilidad (parpadeo de los errantes).

**AB-E03 · La Cámara de los Ecos**
- Concepto: sala circular cuyas paredes reflejan siluetas de héroes caídos.
- Cromática: violeta pálido, siluetas blancas.
- Arquitectura: anfiteatro de espejos de obsidiana.
- Decorativos: armas de expediciones anteriores clavadas en el suelo.
- Superficie: circular 12×12 (≈100 libres).
- Obstáculos: 3 espejos rotos en el anillo interior.
- Oclusión: espejos; gradas de primer plano.
- Inicios: héroes al sur; enemigos al norte y en los espejos.
- Adecuación: normal ✔, élite ✔, jefe ✔ (Eco de los Caídos).

**AB-E04 · La Bóveda del Mímico**
- Concepto: tesorería de runas: cofres, vitrinas, monedas suspendidas.
- Cromática: oro viejo sobre negro violeta.
- Arquitectura: bóveda de cañón alta, estanterías de runas.
- Decorativos: cofres (algunos con ojos), runas en vitrinas.
- Superficie: rectangular 13×10 (≈95 libres).
- Obstáculos: 3 pilas de cofres.
- Oclusión: estanterías del tercio medio; cofre gigante de primer plano.
- Inicios: héroes en la entrada; enemigos entre los cofres.
- Adecuación: normal ✔, élite ✔ (Mímico, Centinela).

**AB-E05 · La Garganta del Devorador**
- Concepto: el fondo del Abismo; un remolino que traga runas ocupa el fondo de la imagen.
- Cromática: negro absoluto, espiral magenta y cian.
- Arquitectura: anillo de obsidiana alrededor del remolino, obeliscos hambrientos.
- Decorativos: runas siendo absorbidas, fragmentos de todas las zonas.
- Superficie: amplia en media luna 13×13 (≥110 libres).
- Obstáculos: obeliscos como objetos del encuentro (no pintar bloqueos donde aparecen).
- Oclusión: dientes de obsidiana del tercio medio; fragmentos de primer plano.
- Inicios: héroes abajo; jefe al borde del remolino.
- Adecuación: jefe ✔ (Devorador de Runas y Eco), élite ✔.

## E. Asignación propuesta tras la producción

| Rol | Zona 2 | Zona 3 | Abismo |
| --- | --- | --- | --- |
| Normal | E01, E02, E03, E04 | E01, E02, E03, E04 | E01, E02, E03, E04 |
| Élite | E01, E03, E04, E05 | E01, E02, E03, E05 | E01, E03, E04, E05 |
| Jefe | E05 (E03 de reserva) | E05 (E02 para la Fundidora) | E05 (E03 para el Eco) |

`STAGE_ROLES` pasaría a indexarse por zona; la elección sigue siendo determinista por hash y no consume el azar.

## F. Prompt de partida (inglés)

> Full-screen isometric pixel art battle arena, 1376×768, dark fantasy, {ZONE}. {SCENE}. Wide camera, 2:1 isometric
> floor made of regular readable tiles about 100 px wide, open central floor, 2–4 tall vertical elements in the middle
> third, doors about two tiles tall, nothing in the bottom 125 px but floor and low foreground props, no characters,
> no UI, no text. Palette: {PALETTE}.
