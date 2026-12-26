# RDA 26 · Animaciones del tablero · Versión 1 aprobada

Base de revisión `91e4500`. Los 26 diseños de partida cuentan con aprobación del director. El director aprobó también las animaciones y su adaptación al tablero presentadas en `94f6ce7`. Producción desde Codex con generación de imágenes referenciada, recorte por componentes, anclaje y empaquetado de PNG sin Pixelorama.

## Cobertura

- 24 enemigos con cuatro variantes de jefe. Cada fila de 128 × 128 por celda tiene los pies en (64, 120). Reposo, marcha, ataque, reacción y caída usan 4, 8, 6, 4 y 6 cuadros. La segunda fase añade seis cuadros de transformación. Impacto en el cuarto cuadro de ataque. Las miniaturas independientes evitan mostrar la silueta provisional al entrar al combate.
- El Arquero usa las mismas celdas, con siete cuadros de ataque y seis de lanzamiento. Suelta el proyectil en el séptimo. La flecha procede del dibujo aprobado. El Arquero óseo conserva su definición.
- Varkhan y el Avatar utilizan ocho tiras de siete poses de 384 × 384, ancladas en (192, 336). Cada diagonal tiene su tira. Se conserva el reposo del tablero y el reloj de las habilidades. El cadáver mantiene la última pose. El retrato vertical se ha adaptado del original aprobado.
- Las 899 celdas incluyen pausas, repeticiones y variaciones de posición, iluminación y retroceso. En particular la marcha alterna apoyo y zancada, y parte de las reacciones reutiliza el cuerpo en reposo. No son 899 ilustraciones distintas. Enemigos y Arquero usan una vista con inversión lateral. El Avatar comparte poses de caída con Varkhan en las vistas posteriores.

## Comprobaciones

- Compilación con TypeScript y Vite correcta. Sigue el aviso de tamaño de los paquetes.
- Doce comprobaciones de `tests/vs_hero_01.test.ts` superadas.
- Chromium en perfiles aislados con el laboratorio de combate. Siete configuraciones en 1280 × 720 y 1920 × 1080. Se sustituyeron las formaciones en memoria para inspección, con posiciones controladas y eventos visuales de ataque y fase. Se comprobaron la carga y las dimensiones de las 899 celdas. Las capturas son del tablero real en laboratorio. No acreditan una expedición natural ni validación multijugador.
- El código de combate y de persistencia permanece intacto. Los recursos heredados de los personajes reemplazados no se han eliminado del repositorio. La revisión de licencias y su retirada de la distribución siguen pendientes.
- El flujo de Pages exige la suite completa y la compilación antes de publicar.
