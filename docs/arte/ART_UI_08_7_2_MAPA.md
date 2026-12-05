# ART.UI.08.7.2 — Arquitectura ambiental del mapa

**Estado:** implementado y validado sobre `main` actualizado (base `7becf06`), preparado para publicación directa.

## Resultado

El mapa de Las Catacumbas Olvidadas ocupa el espacio disponible bajo la barra superior existente. Se retiran el tablero cuadriculado, los marcos cuadrados, la numeración de columnas y la leyenda permanente de esta vista. La ayuda desplegable conserva la lista de tipos de salas. El relato y los avisos no bloqueantes se consultan desde un desplegable; las acciones de recompensas, avance y voto permanecen disponibles.

Los 19 PNG de `public/map/` son copias exactas de los recursos aprobados en ART.UI.08.7.1: comparación SHA-256 sin diferencias. No se generaron ilustraciones ni se alteraron los originales. El mapa utiliza la fuente Lora Medium aprobada disponible en el remoto; la barra superior no se rediseña.

## Arquitectura

| Capa independiente | Implementación en esta fase |
| --- | --- |
| Fondo | PNG ambiental original 1376 × 768, cobertura proporcional sin mosaicos |
| Atmósfera posterior | Tinte ambiental estático |
| Sombras | Siluetas de los dioramas aprobados, oscuras y de baja opacidad |
| Puentes | Una conexión provisional por arista del grafo real |
| Localizaciones | Dioramas alineados por el anclaje `surface_center` de piedra |
| Iluminación | Indicador estático de la última sala recorrida |
| Atmósfera anterior | Viñeta estática sutil |
| Interfaz | Controles, ayuda, avisos y acciones originales fuera de la transformación de cámara |

### Archivos

- `src/ui/mapEnvironment.ts`: composición de capas, proyección del grafo y adaptación de los botones semánticos de `mapSvg`.
- `src/ui/mapCamera.ts`: cámara local, límites según recorrido, zoom anclado al cursor, arrastre con umbral de 6 píxeles, navegación accesible por teclado, recentrado y ajuste al viewport. Zoom máximo 200%; mínimo dinámico para ver todas las salas. Las transiciones respetan preferencias de movimiento reducido.
- `src/ui/mapEnvironment.css`: estilo visual exclusivamente de esta pantalla y recursos aprobados.
- `src/ui/mapAssetLayout.json`: dimensiones y anclajes del inventario aprobado.
- `src/ui/screens.ts`: llamada a la composición después de construir la pantalla real. No cambia ninguna regla.
- `public/map/`: recursos preparados organizados en backgrounds, dioramas, bridges, effects y ui.
- `tools/arte/captura_mapa_0872.cjs`: validación focalizada reproducible en navegador real con Vite y Playwright.

Los puentes se orientan provisionalmente hacia los anclajes este/oeste mediante rotación y escala uniforme; no se deforman las texturas. Su ancho aparente todavía varía con la distancia: el tratamiento definitivo de tramos y bifurcaciones queda expresamente fuera de esta fase. Los tipos históricos sin una ilustración propia utilizan temporalmente la plataforma neutra aprobada y mantienen su nombre y acciones. Las zonas posteriores mantienen su mapa original al no existir todavía fondos aprobados correspondientes. El mapa modal consultable desde otras pantallas se conserva intacto.

## Compatibilidad

Se reutilizan los botones reales que genera `mapSvg`, incluyendo `data-act`, `data-id`, accesibilidad, información contextual, accesos, votos y estados. Las posiciones se obtienen de `run.map` y las conexiones de `run.links`; no se duplica su lógica. La cámara no cambia `RunState` ni su esquema. El anfitrión sigue resolviendo las acciones de la sesión cooperativa.

## Validación

Expedición reproducible de semilla 47281, con el perfil procedural vigente en `main`: 16 salas, 23 conexiones y un acceso inicial. Se ejecutó el navegador a 1920 × 1080, 1600 × 900 y 1280 × 720 con resultados correctos en:

- Ocho capas presentes y conteo exacto de nodos, conexiones y accesos.
- Zoom de rueda, desplazamiento, recentrado y recorrido completo.
- Inmutabilidad de la expedición al usar la cámara y posición fija de los controles.
- Arrastrar desde una sala no la selecciona; el clic auténtico sí entra en combate.
- Regreso al mapa mediante `finishFight` tras simular una victoria en la partida aislada de prueba: avance, indicador actual y bloqueo por recompensa pendiente.
- Dos pestañas con transporte cooperativo local: voto del invitado sin avance prematuro, voto/decisión del anfitrión, sincronización de la sala y copia local guardada en combate.
- `npm run build`: TypeScript y Vite correctos. Permanece un aviso no bloqueante sobre tamaño de paquete. No se ejecutó la suite completa.

Capturas reales en `docs/evidencia/ART.UI.08.7.2/`: `mapa_1920x1080.png`, `mapa_1600x900.png`, `mapa_1280x720.png` y las tres vistas `recorrido_*`.

## Sincronización y revisión

Para respetar los cambios pendientes del checkout original, se preparó una copia limpia de la rama existente `main` desde GitHub, integrando únicamente los archivos específicos de las fases ART.UI.08.7.1 y 08.7.2. No se crearon ramas remotas ni se alteró la copia original. Se preservaron los cambios posteriores, incluida la generación procedural vigente, las recompensas modernas y las identificaciones de nodos. Se repitieron la compilación y toda la validación focalizada sobre esa versión. No se ha verificado el servicio cooperativo en línea.

No se inicia ART.UI.08.7.3 sin autorización expresa.
