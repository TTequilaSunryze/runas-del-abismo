# VS.03.3 · Tejedora Astral

La Tejedora 2.0 recibe Pulso astral, Impulso cinético y Colapso gravitatorio. Puede aprender Rebote astral, Singularidad, Intercambio dimensional, Fragmentación, Órbita letal y Supernova. Su pasiva Esferas astrales mantiene esferas por dueño, con duración por turnos propios. El impulso atraviesa enemigos, el rebote registra cada casilla realmente recorrida y una colisión consume las dos esferas implicadas.

Persistencia astral aumenta la duración que se lee del estado. Aceleración y Rebote usan la trayectoria emitida. Gravedad usa los desplazamientos confirmados. Órbita da escudo y genera al lado de la Tejedora. Gemela produce una aparición por esfera creada. Refracción lanza solo hacia receptores confirmados y Singularidad conserva la esfera mientras atrae otras. La runa Supernova encadena estallidos en los centros resueltos. Colisionadora añade el desplazamiento del impacto, Gravitacional usa los pasos de atracción resueltos y Orbital permite cuatro marcas y confirma daño de proximidad por receptor al empezar el turno.

El rig corporal conserva reposo, canalización y daño. La marcha y la caída reutilizan el anclaje y la oclusión del Arquitecto. El anfitrión sigue resolviendo inmediatamente. Los eventos transportan identidad, recorrido y centros de impacto. La cronología local sincroniza el daño, el sonido y los fotogramas. Un snapshot vuelve a mostrar las esferas vivas y descarta las secuencias pendientes.

| Recurso RGBA | Evento | Renderizado |
| --- | --- | --- |
| tejedora_orb_idle.png · 576 × 96 | Esfera vigente en el snapshot | Centro flotante de la esfera, con profundidad. En órbita sigue a su dueña. |
| tejedora_orb_summon.png · 576 × 96 | Creación confirmada por ID | Misma posición y escala que el bucle de la esfera. |
| tejedora_orb_collision.png · 768 × 128 | Resonancia cinética | Casilla del choque, al terminar el recorrido de la esfera. |
| tejedora_astral_projectile.png · 256 × 64 | Pulso, Fragmentación y Refracción | Trayectoria orientada desde la Tejedora o desde la esfera de origen. |
| tejedora_singularity.png · 1024 × 128 | Singularidad o Colapso | Centro gravitatorio validado. |
| tejedora_supernova.png · 1536 × 192 | Supernova o estallidos encadenados de la runa | Posición previa de cada esfera que estalla. |
| tejedora_astral_absorb.png · 576 × 96 | Consumo por Colapso o Fragmentación | Centro de la esfera consumida. |
| tejedora_walk.png · 1408 × 208 | Orden de movimiento | Pies interpolados, cuatro cuadros a 95 ms. |
| tejedora_death.png · 1408 × 208 | Muerte y cadáver | Posición del golpe letal. Cuadros de 120, 160, 200 y 420 ms. |

Los nueve JPEG de origen medían 1376 × 768. La Supernova original dispone los ocho paneles en dos filas y la exportación los ordena en una tira. Las transparencias y el escalado se aplican sin cambiar las proporciones. Las esferas activas usan 720 ms por bucle, la invocación 360 ms, la colisión 240 ms, Singularidad y Supernova 480 ms, y la absorción 300 ms. La cronología reutiliza el presupuesto de ocho trayectorias y doce contactos. El modo de movimiento reducido usa fotogramas estables en los efectos de tablero.
