# 00 · Resumen ejecutivo

**RDA 1.0.01 — Auditoría integral** · SHA auditado `03366be1901930a5fee088e168c3e591d7d1cef8`

**Runas del Abismo tiene casi todo su contenido, pero aún no está listo para publicarse como 1.0.** El recorrido completo existe y no se atasca en solitario. Lo que falta es que no pierda partidas, que se pueda ganar, que todo lo que ofrece funcione y que las zonas 3 y 4 tengan enemigos dibujados.

Cumple **10 de los 35 criterios de publicación (29 %)**. Otros 6 están a medias, 16 no se cumplen y 3 no se han podido verificar. El porcentaje mide preparación para publicar, no contenido hecho (método en el documento 12).

Se registran **97 incidencias: 5 P0, 16 P1, 44 P2, 28 P3 y 4 P4**.

## Lo que bloquea

| ID | Problema |
| --- | --- |
| RDA-BUG-100 | «Hora del ocaso» cuelga el combate si mata al último enemigo marcado por Sentencia |
| RDA-BUG-101 | Los enemigos «Escindidos» comparten estado interno y la Salamandra puede colgar el combate |
| RDA-SAVE-402 | La expedición en solitario deja de poder continuarse 30 minutos después de cerrarla |
| RDA-COOP-400 | Un jugador que se va bloquea para siempre la expedición del grupo |
| RDA-BAL-103 | En solitario ninguna simulación completa la expedición: la vida de enemigos y jefes crece mucho más que el héroe |

## Estado por área

| Área | Estado | Situación | Incidencias principales | Informe |
| --- | --- | --- | --- | --- |
| Partida completa | 🟡 PARCIAL | Todo el recorrido funciona, pero ninguna simulación lo gana sin ayuda | RDA-BAL-103, RDA-SAVE-402 | 10 |
| Motor de combate | 🟡 PARCIAL | Sólido y determinista; dos cuelgues reproducibles | RDA-BUG-100, 101 | 02 |
| Héroes | 🟡 PARCIAL | Ocho completos en mecánica | RDA-BAL-207, RDA-ART-504 | 02 |
| Habilidades y evoluciones | 🟢 COMPLETO | 72 y 24, todas con efecto | RDA-BAL-206 | 03 |
| Runas y mejoras | 🔴 ROTO | Siete runas y cinco mejoras nulas en cinco héroes | RDA-BUG-201, 202 | 03 |
| Reliquias | 🟡 PARCIAL | 112 implementadas; cuatro sin uso | RDA-CONT-304 | 03 |
| Enemigos e IA | 🟡 PARCIAL | Funcionan; Explosivo es desmedido | RDA-BAL-102 | 04 |
| Zona 1 · Catacumbas Olvidadas | 🟢 COMPLETO | La más terminada; su segundo jefe es demasiado duro | RDA-BAL-105 | 04 |
| Zona 2 · Bosque Corrompido | 🟡 PARCIAL | Arte propio salvo dos sprites; eventos antiguos | RDA-ART-502, RDA-CONT-303 | 04 |
| Zona 3 · Ruinas de Ceniza | 🟠 PROVISIONAL | Escenarios definitivos; doce enemigos con silueta | RDA-ART-500 | 04 |
| Zona 4 · El Abismo | 🟠 PROVISIONAL | Igual, incluidos los jefes finales | RDA-ART-501 | 04 |
| Jefes | 🟡 PARCIAL | Ocho con reglas propias; dificultad descompensada | RDA-BAL-103, 105 | 04 |
| Mapa y salas | 🟡 PARCIAL | Sin rutas rotas; poca elección y Forja casi inútil | RDA-BAL-308, 310 | 05 |
| Eventos | 🟡 PARCIAL | Ninguno se atasca en solitario; Z2 a Z4 con formato antiguo | RDA-CONT-303 | 05 |
| Economía | 🟠 PROVISIONAL | El oro sobra desde la Zona 2 | RDA-BAL-300 | 05 |
| Metaprogresión y Refugio | 🔴 ROTO | Objetivos imposibles y tienda con 80 artículos inútiles | RDA-CONT-406, RDA-BUG-404 | 06 |
| Guardados | 🔴 ROTO | Copia fiel, pero caduca a los 30 minutos y se pierde entre dispositivos | RDA-SAVE-402, 403 | 06 |
| Cooperativo | 🔴 ROTO | Bien sincronizado; un ausente lo bloquea. Sin probar en redes reales | RDA-COOP-400, 401, 613 | 07 |
| Arte | 🟡 PARCIAL | Alto nivel, con huecos en Z3 y Z4 | RDA-ART-500 a 504 | 08 |
| Interfaz y experiencia | 🟡 PARCIAL | Dos estilos conviven; reloj en solitario | RDA-ART-602, RDA-UX-601 | 08 |
| Audio | 🟠 PROVISIONAL | Música correcta; efectos provisionales. Sin escuchar | RDA-AUD-509 | 08 |
| Técnica y despliegue | 🟡 PARCIAL | Compila y despliega; las pruebas no protegen | RDA-TEC-505 | 09 |
| Rendimiento | ⚪ NO VERIFICADO | Arranque medido; fluidez sin medir | RDA-PERF-612 | 09 |

## Diez problemas que resolver primero

1. La expedición en solitario se pierde a los 30 minutos de cerrarla (RDA-SAVE-402).
2. El combate se cuelga con «Hora del ocaso» y con la Salamandra escindida (RDA-BUG-100 y 101).
3. Un jugador ausente bloquea al grupo para siempre (RDA-COOP-400 y 401).
4. Jugar en dos dispositivos borra progreso permanente (RDA-SAVE-403).
5. Siete runas y cinco mejoras no hacen nada en cinco héroes (RDA-BUG-201 y 202).
6. Ninguna simulación gana la expedición; La Plañidera es el primer muro (RDA-BAL-103 y 105).
7. Desde la Zona 2, un enemigo Explosivo puede matar de un golpe a quien lo remata de cerca (RDA-BAL-102).
8. El reloj de 60 segundos corre también en solitario (RDA-UX-601).
9. 46 pruebas en rojo y publicación sin pruebas (RDA-TEC-505).
10. Recursos sin licencia documentada ya publicados (RDA-ART-502 y RDA-AUD-503).

## Plan

Se proponen **18 fases más, RDA 1.0.02 a 1.0.19, y 2 de reserva**. La siguiente es **RDA 1.0.02 — Cuelgues, guardado y red de pruebas**, que no empieza hasta que el director la pida. Los 26 originales de personaje se pueden preparar en paralelo desde hoy.

## Límites de esta auditoría

- El cooperativo se probó en memoria y entre pestañas, **no con dispositivos ni redes reales**.
- La dificultad se midió con bots, no con personas.
- No se ha escuchado el audio ni medido la fluidez en equipos reales.
- No se ha tocado ni consultado la base de datos.

## Documentos

| N.º | Documento |
| --- | --- |
| 01 | [Auditoría general](01_AUDITORIA_GENERAL.md) |
| 02 | [Combate y héroes](02_COMBATE_Y_HEROES.md) |
| 03 | [Hechizos, runas y reliquias](03_HECHIZOS_RUNAS_Y_RELIQUIAS.md) |
| 04 | [Enemigos, zonas y jefes](04_ENEMIGOS_ZONAS_Y_JEFES.md) |
| 05 | [Mapa, eventos y economía](05_MAPA_EVENTOS_Y_ECONOMIA.md) |
| 06 | [Metaprogresión y guardados](06_METAPROGRESION_Y_GUARDADOS.md) |
| 07 | [Cooperativo](07_COOPERATIVO.md) |
| 08 | [Arte, interfaz, experiencia y audio](08_ARTE_UI_UX_Y_AUDIO.md) |
| 09 | [Técnica y rendimiento](09_TECNICA_Y_RENDIMIENTO.md) |
| 10 | [Pruebas y simulaciones](10_RESULTADOS_PRUEBAS_Y_SIMULACIONES.md) |
| 11 | [Registro de incidencias](11_REGISTRO_INCIDENCIAS.md) |
| 12 | [Criterios de la 1.0](12_CRITERIOS_VERSION_1_0.md) |
| 13 | [Hoja de ruta](13_HOJA_DE_RUTA_DEFINITIVA.md) |
| 14 | [Recursos pendientes del director](14_RECURSOS_PENDIENTES_DIRECTOR.md) |
| 15 | [Matriz de cobertura](15_MATRIZ_DE_COBERTURA.md) |
