# ART.UI.08.4 — Cartas de evoluciones

Estado: implementación validada y aprobada expresamente por la dirección artística el 3 de diciembre de 2026. Se autoriza la integración y publicación de ART.UI.08.4. Se incorporó ART.UI.08.3.1 aprobada antes de iniciar esta fase. ART.UI.CARD.001 sigue siendo obligatoria para todas las familias. La aprobación no autoriza iniciar 08.5.

## Auditoría e inventario

`src/core/evolutions.ts` contiene 24 evoluciones, tres por héroe. Se muestra exactamente su `name` y `text` ya resuelto por el catálogo. `offerEvolution`, `metaAction` (`evolve`), `heroSpec`, guardado y sincronización permanecen intactos. Se ofrecen tres opciones inicialmente, dos tras adquirir una y ninguna al alcanzar el límite previsto (dos por expedición). Las evoluciones pertenecen al personaje, no son runas.

Los 24 PNG originales estaban disponibles y fueron decodificados en navegador. Tres del Arquero son específicos de evolución; los otros 21 son iconos de sus propias mecánicas que ya reutilizaba el ofrecimiento anterior. No faltan archivos ni hay sustituciones, reinterpretaciones ni nuevas ilustraciones. Los 23 originales de 48×48 y el de 96×96 se muestran a 192×192, con escalado entero de 4× o 2×.

| ID | Fuente relativa a `public/` (PNG) |
| --- | --- |
| a2_nucleo | icons/arquitecto2/sobrecarga |
| a2_viviente | icons/arquitecto2/bastion |
| a2_imposible | icons/arquitecto2/prisma |
| t2_colisionadora | icons/tejedora2/colapso |
| t2_gravitacional | icons/tejedora2/singularidad |
| t2_orbital | icons/tejedora2/orbita |
| k2_segunda | icons/carcelero2/vital |
| k2_puertas | icons/carcelero2/protectora |
| k2_rey | icons/carcelero2/juicio |
| r2_horizonte_evo | ui/evoluciones/r2_horizonte_evo |
| r2_geometria | ui/evoluciones/r2_geometria |
| r2_cazador | ui/evoluciones/r2_cazador |
| z2_resonante | icons/zorro2/transmutacion |
| z2_contagio | icons/zorro2/maldicion |
| z2_eclipse_evo | icons/zorro2/eclipse |
| b2_hambre | icons/barbaro2/mandibula |
| b2_cazador | icons/barbaro2/embestida |
| b2_titan | icons/barbaro2/torso |
| s2_muerte | icons/acechador2/sentencia |
| s2_ejercito | icons/acechador2/errante |
| s2_eclipse | icons/acechador2/ocaso |
| p2_polvora | icons/pistolero2/fusion |
| p2_fantasma | icons/pistolero2/fantasma |
| p2_imposible | icons/pistolero2/tambor (96×96) |

## Implementación

- `evolutionMasterCard.ts` / `.css`: adaptador del componente maestro (categoría, nombre, arte, efecto real, duración, acción y consulta ampliada); retícula idéntica por familia. No muestra costes, rarezas, engarces ni mecánicas ajenas. Fondo obsidiana y marco gótico, botones principales/secundarios y Pixelify Sans de ART.UI.02.1. No se ha modificado ningún PNG/PXO, por lo que no se requiere una nueva producción Pixelorama bajo ART.PIPELINE.01.
- `rarityFx.ts` / `.css`: perfil visual específico de evolución (no una rareza del juego). Reutiliza el observador, iluminación ambiental, partículas y movimiento reducido de 08.3. Amatista y oro envejecido, ambientación detrás del PNG, revelación 750 ms y confirmación de adquisición de 700 ms. Sin transformaciones de carta o desplazamiento estructural.
- `panels.ts` / `app.ts`: el ofrecimiento real abre «Despertar del poder» para el héroe local; monta el número exacto de opciones del estado. Selección directa mediante `Session.act`, guarda temporal de reintento de interfaz y confirmación ornamental tras observar el identificador adquirido en el estado autorizado. La confirmación no recibe clics ni bloquea el flujo.
- `art-ui-08-4.html`, `src/gallery/evolutionCards.*`: galería aislada, ocho clases y 24 cartas, controles para revelar de nuevo, cantidad de opciones, selección/adquisición y consulta. La muestra de una opción sirve solo para evaluar composición, no simula una regla de juego nueva.

## Evidencia y validación

Galería local: `npm run dev`, abrir `http://localhost:5173/art-ui-08-4.html`. El script `tools/arte/captura-art-ui-08-4.cjs` utiliza Chromium real y una partida desechable local; puede recibir `ART084_URL`. Los PNG y las mediciones de ambos tamaños están en [evidencia](../evidencia/ART.UI.08.4/).

- 1280×720 y 1920×1080: ocho grupos completos, 24 IDs únicos, textos idénticos al catálogo e imágenes cargadas. Medición de dimensiones y áreas estructurales reservadas incluida en los JSON. Las cartas mantienen retícula al revelar, seleccionar y adquirir, con hover y movimiento reducido; el modal real no necesita desplazamiento exterior.
- Extremidades reales: texto mínimo de 45 caracteres (`z2_contagio`), máximo de 186 (`a2_nucleo`). Consulta íntegra por teclado y retorno de foco comprobados. A 1280×720 la composición real de tres cartas usa el espacio horizontal disponible para conservar la legibilidad.
- Partida local: oferta real con tres opciones, elección directa, confirmación visual, segunda oferta real con dos, exclusión de la ya adquirida, rechazo de duplicado y límite de dos. Cooperativo de dos pestañas con transporte auténtico BroadcastChannel: invitado y anfitrión eligen individualmente, reciben el estado sincronizado y un reintento obsoleto no duplica.
- Pruebas focalizadas: `npx vitest run tests/arquitecto2.test.ts -t evolucion`, cuatro aprobadas. No se ejecutó la suite completa. Compilación TypeScript y Vite aprobada.

Capturas destacadas: [tres 1280](../evidencia/ART.UI.08.4/juego-tres-1280.png), [tres 1920](../evidencia/ART.UI.08.4/juego-tres-1920.png), [dos 1280](../evidencia/ART.UI.08.4/juego-dos-1280.png), [dos 1920](../evidencia/ART.UI.08.4/juego-dos-1920.png), [adquisición](../evidencia/ART.UI.08.4/juego-adquirida-1280.png), [consulta](../evidencia/ART.UI.08.4/consulta-1280.png), [cooperativo](../evidencia/ART.UI.08.4/cooperativo-invitado-1280.png). Para referencia estructural previa: [galería CARD.001](../evidencia/ART.UI.CARD.001/evoluciones-1280.png).

Limitaciones: ninguna ilustración compleja ha sido creada; los iconos mecánicos no son ilustraciones narrativas dedicadas. Si la dirección desea futuros originales específicos, deberán solicitarse y aprobarse aparte. La galería permite evaluar las animaciones en vivo; las imágenes son capturas reales, no montajes. No se ha probado Supabase remoto ni publicado ningún cambio, por expresa restricción de fase.
