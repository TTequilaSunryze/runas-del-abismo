# 01 · Auditoría general

RDA 1.0.01 · SHA auditado `03366be`. 97 incidencias: 5 P0, 16 P1, 44 P2, 28 P3 y 4 P4.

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

«Roto» significa que una función importante del área falla, no que toda el área esté inservible.

## Recorrido completo

| Paso | Estado | Método |
| --- | --- | --- |
| Portada, tutorial y elección de héroe | 🟢 | Navegador |
| Asentamiento y descenso | 🟢 | Navegador |
| Reliquia inicial y mapa | 🟢 | Navegador |
| Combate, recompensas, runas y evoluciones | 🟢 | Navegador |
| Eventos, descanso, santuario, forja y tienda | 🟢 | Navegador |
| Jefe y paso de zona 1 → 2 → 3 | 🟢 con ayuda | Navegador |
| Paso de zona 3 → 4 | 🟢 | Simulación con el motor |
| Jefe final y victoria | 🟢 con ayuda | Navegador, desde una partida guardada |
| Derrota, Ecos y nueva partida | 🟢 | Navegador |
| Ganar la expedición sin ayuda | 🔴 | 1.211 simulaciones y 2 partidas en navegador: ninguna |

## Contenido presente

| Elemento | Hecho | Con arte definitivo |
| --- | --- | --- |
| Héroes | 8 de 8 | 7 de 8 en el tablero (el Arquero es ajeno) |
| Habilidades | 72 de 72 | Todas con icono |
| Evoluciones | 24 de 24 | 3 con ilustración propia |
| Runas | 90 en catálogo; 6 inalcanzables | 90 |
| Reliquias | 112 de 112; 4 sin uso | 112 |
| Enemigos y jefes | 50 de 50 | 26 (15 en Z1, 11 en Z2, 0 en Z3 y 0 en Z4) |
| Escenarios de combate | 20 de 20 | 20 |
| Eventos de Z1 | 55 | 55 |
| Eventos de Z2 a Z4 | 20 zonales, más comunes y especiales | 0 |

La fila de enemigos descuenta los cuatro sprites ajenos (ent, tejedora, devorador y larva).

## Relación entre los problemas

1. **Las runas nulas falsean el equilibrio.** Hay que corregir RDA-BUG-201 y 202 antes de ajustar la dificultad.
2. **El rediseño de héroes dejó atrás la metaprogresión.** La tienda, el Grimorio, el Archivo, el Salón y varios contratos siguen apuntando al catálogo anterior.
3. **La retirada del equipo dejó salas y textos huérfanos:** Forja, Llave oxidada, mapa y descripciones.
4. **Las pruebas no siguieron los cambios.** Por eso los fallos de runas llegaron a `main` sin que nadie los viera.
5. **La vida enemiga se multiplica por varios factores a la vez** (zona, profundidad y grupo), mientras el héroe apenas crece.

## Método

Cinco agentes auditaron áreas separadas leyendo el código y ejecutando scripts sobre el motor real; el coordinador probó el juego en navegador, simuló expediciones y repitió las comprobaciones de los P0. No se modificó código, pruebas, arte, datos ni la base de datos.
