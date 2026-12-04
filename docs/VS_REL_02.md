# VS.REL.02 · Implementación funcional de reliquias universales

**Fecha:** 4 de diciembre de 2026. **Base comprobada:** `47afb66` (ART.UI.08.5).

Dirección autorizó el catálogo y valores de las 112 reliquias, las probabilidades definitivas de inicio y élite, la actualización idempotente de los guardados y la publicación directa en main desde la copia aislada existente. Se mantiene la fase artística de iconos definitivos fuera de alcance.

## 1. Resultado y arquitectura

- Catálogo único de 112 IDs estables: 50 comunes (`C01–C50`), 40 raras (`R01–R40`), 22 legendarias (`L01–L22`). Son universales y personales. Las 112 tienen efecto registrado y comprobación funcional, individual o de sinergia con resultado específico.
- Motor existente: los ganchos centrales de `relicEffects.ts` trabajan sobre unidades y eventos de combate, sin simulador paralelo. Las estadísticas permanentes se derivan de `heroSpec`; los límites y contadores de combate se serializan en `Unit.relicBattle`. Los límites de una nueva batalla se reinician, pero las bajas permanentes se conservan.
- Adquisición y ofertas: `relicLoot.ts` centraliza pesos, identidad, validación, exclusión de duplicados, RNG propio y renovación. El anfitrión valida cada acción mediante `metaAction` y distribuye el RunState completo; los clientes no adjudican su inventario.
- Interfaz: Cámara de recompensas maestra existente, marcos previamente integrados por rareza, nombre, efecto, recurso provisional cuando procede, botones Obtener y Consultar. Se añade la pestaña **Reliquias** a la ficha personal. El mapa no se desbloquea con elecciones personales pendientes.
- La antigua recompensa colectiva no se genera en nuevas expediciones de este sistema. Los datos y eventos históricos se mantienen para no romper guardados anteriores. El laboratorio y los modos clásicos de compatibilidad no generan nuevas ofertas.
- No se modifican diseño base de héroes, evoluciones, valores base de hechizos, generador de mapa, escenarios, animaciones, metaprogresión, autenticación ni Supabase.

## 2. Obtención y economía

| Fuente | Común | Rara | Legendaria | Opciones |
|---|---:|---:|---:|---:|
| Inicio | 67% | 30% | 3% | 3 |
| Élite | 35% | 60% | 5% | 3 |
| Jefe | 0% | 0% | 100% | 1 automática |

Cada opción tira su rareza de forma independiente, y luego elige uniformemente entre IDs disponibles de esa rareza. Se excluyen IDs que ya posee ese héroe y los que ya figuran en la oferta. Los compañeros pueden tener el mismo ID. El jefe aplica directamente la legendaria, sin segundo clic. Si se agota una rareza, se registra el caso y no se cambia a otra: queda pendiente la decisión sobre una recompensa alternativa. La infraestructura de eventos y cofres admite entregas y ofertas de IDs explícitos (`grantRelic`, `queueExplicitRelicOffer`); no se inventan frecuencias, disponibilidad en tienda ni recompensas de tesoro.

Las ofertas de reliquias tienen nonce y clave de identidad para rechazar reintentos, selecciones ajenas y ofertas antiguas. Las renovaciones son una por zona y no cambian el RNG de mapas o combates. Las opciones adicionales se aplican a las recompensas elegibles; una runa ya comprada no puede renovarse. C44 descuenta el 10% del precio real personal, con el redondeo entero de la tienda actual. L21 duplica el oro de victoria y el botín monetario de combate; el oro adicional generado por otras reliquias sigue sumándose con su valor propio.

## 3. Persistencia y cooperativo

`HeroSave.relicV=1` identifica el nuevo inventario. `relicProgress` conserva bajas acumuladas, primera oferta y renovación por zona; `relicOffers` y `relicRng` conservan la elección exacta. La versión histórica de `migrateRunes` sigue convirtiendo reliquias antiguas según sus equivalencias; la nueva rama no convierte ni liquida IDs del nuevo catálogo. Reconoce también IDs inequívocos en un guardado intermedio sin marcador y deduplica sin perder IDs distintos. No crea una recompensa inicial en un guardado antiguo.

Las estadísticas se recalculan a partir de las reliquias poseídas, nunca se suman cada vez que se consulta la ficha. Las unidades invocadas no heredan el inventario ni sus contadores. El turno adicional L18 conserva el orden del grupo, restaura recursos al propietario y no incrementa su propio contador de cinco turnos. Las pruebas sobre transporte en memoria comprueban elección host/cliente, protección contra reintentos, guardado/restauración y turno adicional reenviado.

## 4. Resolución de efectos y decisiones técnicas

- Los ataques e impactos directos se distinguen de lanzamientos. C/R/L de ataque se resuelven en cada impacto directo del motor; R04 se refiere al primer lanzamiento dañino de cada turno, R05 y L04 exclusivamente a su objetivo principal. L04 captura el impacto de daño, no vuelve a llamar al lanzamiento ni duplica estados.
- Las rutas específicas de los ocho kits están conectadas: ataques normales, golpes tácticos, ecos principales, mutaciones, disparos, fusiones, esferas y circuitos. Los ecos y explosiones explícitamente secundarios no vuelven a activar los efectos de impacto primario. El daño periódico, trampas, glifos y muertes usan la atribución que ya determina el motor; no se inventa un propietario para daño que no lo tiene. Las estructuras/pilares no se cuentan como bajas de enemigo.
- L11 observa el daño letal tras protecciones existentes; limita una activación por combate. R15 limita tres reflexiones por turno enemigo; L10 no puede generar reflejos recursivos. Los costes voluntarios de vida respetan su regla original y sí pueden cruzar umbrales de vida. Los recursos obtenidos se entregan en la activación y conservan la regla de restauración de PA/PM del motor: no se introduce una reserva adicional entre turnos.
- R17 incrementa una vez por destinatario de cada hechizo; C24/R22/C27 se integran en curaciones según su fuente y conservan cap de vida y Corrupción. C33/R26 comprueban cualquier desplazamiento; C30/R25 las casillas recorridas en desplazamientos voluntarios. R29 y L20 excluyen consumibles y acciones auxiliares de preparación del kit (balas, alma, etc.).
- El oro, las elecciones y las acumulaciones son individuales. No se asigna ninguna potencia de balance no aprobada.

## 5. Comprobaciones

Pruebas específicas en `tests/relics.test.ts`; regresión cooperativa y runas en `tests/runas2.test.ts`; regresión de los ocho kits en `arquitecto2`, `barbaro2`, `acechador2`, `tejedora2`, `pistolero2` y `tres-clases2`; mercader, sin equipo, salas y ritmo. Los casos incluyen las seis sinergias obligatorias, ofertas personales, jefe automático, ausencia de colectivos nuevos, migración antigua/nueva, recompensas explícitas, agotamiento, azar separado, restricciones de L20, ataques múltiples, área de L04, reflexión y supervivencia, contadores y sincronización.

Resultado de la batería focalizada: **137/137 pruebas nuevas de reliquias aprobadas**, 22/22 de runas y cooperativo, 5/5 de mercader y 114/114 de los seis módulos de kits. Total de la ejecución: **313 aprobadas de 319**; seis fallos históricos reproducidos en la base indicada. `npm run build` finaliza correctamente (aviso no bloqueante de tamaño del bundle).

En una copia de sólo consulta del commit base (sin los cambios de VS.REL.02) se reprodujeron los seis fallos históricos de las suites de regresión:

1. `ritmo.test.ts`: huella del mapa oficial `470f1889` frente a `66dfc137`.
2. `rooms.test.ts`: frecuencia de forja, acceso de forja y acceso de descanso.
3. `sin_equipo.test.ts`: mochila de consumibles y expectativa histórica de tienda compartida (el mercader actual es personal).

No se corrigen ni se ocultan estos fallos ajenos. Los preparativos de pruebas que simulan una expedición ya avanzada se ajustan para cerrar la nueva oferta inicial y conservar las aserciones originales.

### Validación visual real (ART.001)

La comprobación se hizo ejecutando la aplicación, entrando al Asentamiento, descendiendo al Abismo, seleccionando una reliquia, engarzando la runa y abriendo el inventario. Se verificaron las tres tarjetas, nombres, efectos, botones accesibles, imágenes cargadas y marcos de rareza, y que la reliquia seleccionada persiste en la ficha. No son montajes:

- [Recompensa real a 1280 × 720](evidencia/VS_REL_02/VS-REL-02-reliquias-1280.jpg)
- [Recompensa real a 1920 × 1080](evidencia/VS_REL_02/VS-REL-02-reliquias-1920.jpg)
- [Inventario real a 1280 × 720](evidencia/VS_REL_02/VS-REL-02-inventario-1280.jpg)
- [Inventario real a 1920 × 1080](evidencia/VS_REL_02/VS-REL-02-inventario-1920.jpg)

La comprobación visual es de la interfaz funcional provisional, no aprobación del arte individual definitivo.

## 6. Resultado individual e inventario de recursos gráficos

**V:** efecto implementado y verificado por la comprobación específica indicada (motor, cálculo o expedición real). No significa que se hayan agotado todas las combinaciones posibles del juego.

**R:** recurso existente reutilizado; **A:** candidato existente para adaptar en ART.REL.01/02; **C:** no se identifica un motivo individual inequívoco, requiere recurso nuevo aprobado. En los casos A/C el recurso actual es el icono provisional existente `public/icons/runa_cristal.png`. Ningún candidato equivale a aprobación artística; rutas de candidatos relativas a `public/icons/`. No se produce ni retoca ningún PNG/PXO en esta fase. Cada ID tiene entrada gráfica independiente en el catálogo, lista para sustituir después.

### Comunes (50)

| ID | Nombre | Resultado V (comprobación) | Arte / candidato |
|---|---|---|---|
| C01 | Colmillo de lobo | +1 directo | C |
| C02 | Garra de hierro | adyacencia | C |
| C03 | Ojo del vigía | distancia ≥4 | A ojo.png |
| C04 | Daga mellada | primer ataque | A daga.png |
| C05 | Piedra del verdugo | vida enemiga <25% | A piedra_runica.png |
| C06 | Cuerno de guerra | siguiente golpe tras baja | C |
| C07 | Fragmento de obsidiana | primer ataque del tercer turno | A cristal.png |
| C08 | Espina del gigante | élite/jefe | A corona_espinas.png |
| C09 | Trébol marchito | crítico +5 pp | C |
| C10 | Colmillo afilado | daño crítico +2 | C |
| C11 | Moneda de la fortuna | oro por crítico y límite de 9 | A oro.png |
| C12 | Instinto depredador | +15 pp siguiente ataque | A amuleto_ojo.png |
| C13 | Fragmento carmesí | cura 2 primer crítico | A cristal.png |
| C14 | Pluma del cazador | +1 PM primer crítico | C |
| C15 | Corazón de piedra | +8 vida máxima | R corazon.png |
| C16 | Caparazón antiguo | +1 armadura | A armadura.png |
| C17 | Escama de dragón | escudo 6 al inicio | C |
| C18 | Amuleto del guardián | fin de turno sin daño | A amuleto.png |
| C19 | Broche de hierro | primer daño −2 | A medallon.png |
| C20 | Anillo de protección | umbral 30% único | A anillo.png |
| C21 | Escudo agrietado | muerte compartida, escudo 2 | A escudo.png |
| C22 | Raíz medicinal | victoria, cura 3 | A st_raices.png |
| C23 | Diente vampírico | baja propia, cura 2 | C |
| C24 | Cáliz de madera | curación +1 y cap | C |
| C25 | Semilla de savia | entrada en descanso +4 vida | C |
| C26 | Corazón marchito | inicio bajo 30%, +5 vida | A corazon.png |
| C27 | Vendas encantadas | consumible curativo +3 | C |
| C28 | Botas del peregrino | +1 PM primer turno | A botas_cuero.png |
| C29 | Sandalias del errante | +1 PM tercer turno | A botas.png |
| C30 | Botas de obsidiana | tres casillas, escudo 3 | A botas.png |
| C31 | Instinto del superviviente | primer cruce 50%, +1 PM | A amuleto_ojo.png |
| C32 | Piedra del caminante | primera baja, +1 PM | A piedra_runica.png |
| C33 | Ancla de hierro | no desplazarse, escudo 2 | C |
| C34 | Fragmento del tiempo | +1 PA primer turno | A cristal.png |
| C35 | Reloj de arena | +1 PA tercer turno | A reloj.png |
| C36 | Cristal de reserva | reserva al siguiente turno | A cristal.png |
| C37 | Medallón del esfuerzo | 0 PA, escudo 2 | A medallon.png |
| C38 | Glándula de víbora | primer veneno +1 | A veneno.png |
| C39 | Ascua latente | primera quemadura, 1 daño | A fuego.png |
| C40 | Cristal de escarcha | enemigo ralentizado +2 | A runa_cian.png |
| C41 | Aguja contaminada | envenenado +1 | C |
| C42 | Carbón maldito | quemado +1 | A fuego.png |
| C43 | Bolsa remendada | victoria +5 oro | A saco.png |
| C44 | Moneda del mercader | descuento personal | A oro.png |
| C45 | Llave oxidada | cofre +10, idempotente | A llave_vieja.png |
| C46 | Diario del explorador | sala desconocida +3 oro | A registro.png |
| C47 | Lupa del aprendiz | primera oferta rúnica +1 | C |
| C48 | Página olvidada | primera oferta de hechizos +1 | A pergamino.png |
| C49 | Dado desgastado | renovación de runas | C |
| C50 | Talismán del viajero | sala desconocida +2 vida | A amuleto.png |

### Raras (40)

| ID | Nombre | Resultado V (comprobación) | Arte / candidato |
|---|---|---|---|
| R01 | Máscara de furia | vida propia <50%, +3 | A casco.png |
| R02 | Sangre de dragón | +2 daño, +6 vida | A sangre.png |
| R03 | Marca del verdugo | enemigo <25%, +4 | A sello.png |
| R04 | Pacto de sangre | primer hechizo dañino +4 | A sangre.png |
| R05 | Eco arcano | tercer lanzamiento, principal +5 | A cristal.png |
| R06 | Emblema de la conquista | baja propia, acumulación de combate | A amuleto.png |
| R07 | Ojo del tuerto | crítico +15 pp, vida −5 | A ojo.png |
| R08 | Pulso de la fortuna | acumulación +5 pp hasta crítico | A oro.png |
| R09 | Corazón carmesí | primer crítico, cura 4 | A corazon.png |
| R10 | Reloj fracturado | primer crítico, +1 PA | A reloj.png |
| R11 | Herida profunda | primer crítico, 2 veneno | A st_sangrado.png |
| R12 | Espejo del verdugo | cada tercer ataque crítico | A espejo.png |
| R13 | Piedra de muralla | inicio de turno, escudo 4 | A escudo.png |
| R14 | Coraza del coloso | +2 armadura | A armadura.png |
| R15 | Piel de erizo | reflexión adyacente máximo 3 | C |
| R16 | Último bastión | umbral 25%, escudo 15 | A escudo_runico.png |
| R17 | Cáliz de luz | escudo de hechizo +3 | C |
| R18 | Corazón del guardián | muerte compartida, escudo 5 | A corazon.png |
| R19 | Raíz viva | inicio de turno cura 3 | A st_raices.png |
| R20 | Cáliz de médula | +18 vida máxima | C |
| R21 | Alma devoradora | muerte compartida, cura 4 | A mano_espectral.png |
| R22 | Sangre regenerativa | curación de hechizo +3 | A sangre.png |
| R23 | Pacto del superviviente | victoria <40%, cura 10 | A pergamino.png |
| R24 | Pluma de grifo | +1 PM máximo | C |
| R25 | Botas del espectro | 3 casillas, siguiente daño +3 | A botas.png |
| R26 | Ancla del coloso | sin desplazamiento, escudo 6 | C |
| R27 | Brújula del vacío | primera baja propia +2 PM | A brujula.png |
| R28 | Reloj del amanecer | primer turno +2 PA | A reloj.png |
| R29 | Cristal de concentración | cada 3 hechizos, máximo 1/turno | A cristal.png |
| R30 | Semilla del tiempo | turnos pares +1 PA | C |
| R31 | Corazón del esfuerzo | 0 PA, cura 3 | A corazon.png |
| R32 | Cristal de estasis | primer estado duración +1 | A cristal.png |
| R33 | Colmillo de la peste | primer veneno +2 | C |
| R34 | Brasa eterna | primer ataque, quemadura 2 turnos | A fuego.png |
| R35 | Fragmento del invierno | primer ataque, lento 1 turno | A runa_cian.png |
| R36 | Marca de la corrupción | estado negativo, +2 daño | A st_maldicion.png |
| R37 | Bolsa sin fondo | victoria +15 oro | A saco.png |
| R38 | Lupa del tasador | todas las ofertas rúnicas +1 | C |
| R39 | Dado trucado | renovación de reliquias | C |
| R40 | Páginas del sabio | todas las ofertas de hechizos +1 | A libro_abierto.png |

### Legendarias (22)

| ID | Nombre | Resultado V (comprobación) | Arte / candidato |
|---|---|---|---|
| L01 | Colmillo del Abismo | +4 directo | C |
| L02 | Corona de la masacre | +2 por baja propia, acumulación guardada | A corona_espinas.png |
| L03 | Veredicto final | enemigo <25%, +8 | A espada.png |
| L04 | Espejo del caos | repetir daño primario sin PA ni estados | A espejo.png |
| L05 | Filo del verdugo | crítico x2, no doble multiplicador | R hacha.png |
| L06 | Corona del azar | primer ataque crítico; ocho héroes | A corona_espinas.png |
| L07 | Alma del depredador | primer crítico +1 PA/+1 PM/cura 3 | A mano_espectral.png |
| L08 | Corazón de adamantita | armadura +4 | A corazon.png |
| L09 | Fortaleza eterna | escudo 8 inicio de turno | A escudo_demonio.png |
| L10 | Espejo de espinas | reflexión 4 no recursiva | A espejo.png |
| L11 | Corazón del Abismo | daño letal una vez, 1 PV +10 escudo | A corazon.png |
| L12 | Corona de la inmortalidad | +30 vida máxima | A corona_espinas.png |
| L13 | Alma insaciable | muerte compartida cura 8 | A mano_espectral.png |
| L14 | Reloj sin agujas | +1 PA máximo | R reloj.png |
| L15 | Alas del vacío | +2 PM máximo | C |
| L16 | Cristal infinito | baja propia +2 PA, una por turno | A cristal.png |
| L17 | Fragmento de eternidad | primer turno +3 PA +2 PM | A cristal.png |
| L18 | Pacto de la eternidad | quinto turno, turno completo adicional | A pergamino.png |
| L19 | Corazón del titán | daño por bloques de 10 PV máximos | A corazon.png |
| L20 | Grilletes del tiempo | primer hechizo 0 PA, otros requisitos | C |
| L21 | Mano de Midas | oro de victoria x2 | A mano_espectral.png |
| L22 | Piedra de la trascendencia | PA/PM/vida/daño por legendaria propia | A piedra_runica.png |

Tres recursos existentes reutilizados, 109 iconos individuales pendientes de adaptación o creación definitiva. No se han eliminado ni modificado originales, recursos de Pixelorama ni imágenes del juego.

## 7. Archivos y alcance

Nuevos: `src/core/relicCatalog.ts`, `src/core/combat/relicEffects.ts`, `src/game/relicLoot.ts`, `tests/relics.test.ts`, este informe y cuatro capturas en `docs/evidencia/VS_REL_02`.

Modificados:

- Motor/estado: `src/core/state.ts`, `engine.ts`, `astral.ts`, `circuits.ts`, `metamorphosis.ts`, `prison.ts` (estos cinco últimos en `src/core/combat/`).
- Expedición: `src/game/run.ts`, `relicLoot.ts` (nuevo), `runeLoot.ts`, `runes2Loot.ts`, `session.ts`, `merchant.ts`, `rooms.ts`, `src/content/zona1/events.ts`.
- Interfaz: `src/ui/app.ts`, `ctx.ts`, `masterCard.css`, `panels.ts`, `rewardChamber.ts`, `screens.ts`, `shopview.ts`.
- Pruebas existentes conservadas y preparativos adaptados: `tests/merchant.test.ts`, `tests/runas2.test.ts`, `tests/sin_equipo.test.ts`.

Eliminaciones: ninguna. Los cambios concurrentes pendientes de ART.UI.06.2 permanecen en la copia principal sin tocar. No se crea ninguna rama nueva.

## 8. Pendientes y despliegue

- Pendientes de definición aprobada futura: probabilidades específicas de eventos/tesoros, posibles fuentes adicionales y alternativa de agotamiento. No bloquean el comportamiento actual; no se ha inventado ninguna alternativa.
- Pendientes artísticos: ART.REL.01, ART.REL.02 y ART.REL.03. La entrega actual usa exclusivamente recursos existentes y el placeholder identificado.
- La corrección de los seis fallos históricos de pruebas no pertenece a esta fase. Se mantiene el comportamiento base fuera de las reliquias.
- El identificador del commit publicado y la comprobación de GitHub Pages se comunican en el cierre de VS.REL.02; el documento forma parte del mismo commit de implementación.
