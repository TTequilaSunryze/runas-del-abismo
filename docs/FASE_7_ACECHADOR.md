# Fase 7.0 · Acechador de Sombras 2.0

## Reglas provisionales

- Las distancias de lanzamiento y de Sombra errante son Manhattan. Al programar, se usa la posición de la sombra y el alcance efectivo de la habilidad, incluidas las runas y los estados de alcance. Se comprueba la línea de visión en ese momento. Las casillas quedan fijadas por desplazamiento relativo a la sombra.
- Lluvia espectral y Sentencia nocturna tienen alcance inicial de 1 a 4. La cruz de Lluvia comprende el centro y sus cuatro vecinas cardinales. Falso reflejo y Paso entre tinieblas apuntan a una sombra propia desde cualquier distancia.
- Presencia ilusoria permite colocar una sombra en una casilla transitable aunque esté ocupada por una unidad. Una misma casilla admite una sombra por propietario. Paso entre tinieblas exige una casilla libre. Ejército de nadie elige la primera vecina cardinal libre, en orden oeste, este, norte y sur.
- Herida espectral aplica una carga de Sangrado por dos turnos del objetivo con el daño periódico del motor. Sentencia nocturna deja una marca por Acechador hasta su siguiente impacto almacenado o hasta el fin del combate.
- El primer ataque enemigo dirigido al dueño con daño de objetivo único puede desviarse si la sombra señuelo cumple alcance y visión. Ataques globales, líneas, áreas, rebotes, cargas y ataques por la espalda quedan fuera. La redirección gasta el ataque atacante y deja la sombra vacía. El señuelo caduca al comienzo del siguiente turno del dueño.
- Se usa la escala de daño de héroes vigente en el repositorio. Los números de diseño pasan por el multiplicador común del juego y por las defensas del objetivo. La cifra de previsualización es una estimación antes de armadura y escudo.
- Eclipse perpetuo dispara la primera sombra preparada que caduca en ese turno propio y consume todas las sombras caducadas. Puede contar para los límites de PA y PM de la emboscada, sin aplicar efectos exclusivos de Hora del ocaso.

## Coste de preparar una emboscada

Dos Incisiones directas cuestan 4 PA. Dos Incisiones programadas desde sombras creadas para la ocasión cuestan 7 PA, distribuidos como 2 PA de colocación, 4 PA de programación y 1 PA de Ocaso. El pago adicional se justifica si la posición permite alcanzar casillas inaccesibles, cubrir varias unidades con Lluvia o concentrar daño en el turno de ejecución. Dos golpes directos contra un enemigo que ya está a alcance suelen ser más eficientes.

Las pruebas de regresión verifican coste, alcance remoto y daño simultáneo. Falta observar en partidas completas la frecuencia con que se logra esa ventaja frente a enemigos móviles. Si es baja, conviene medir primero impacto de reducir un PA de preparación en un escenario de prueba. Los costes de lanzamiento de la especificación se conservan.
