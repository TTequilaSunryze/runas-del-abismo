# VS.03.9.0 — Auditoría de progresión, salas y eventos

Base auditada: `021653d4939011150097207d801a60996f671c95`. Lectura estática del flujo conectado, catálogos y persistencia, con estimación analítica. Los efectos y precios de esta auditoría describen el código existente. Las alternativas y fases requieren aprobación.

## 1. Expedición y generación

[run.ts](../src/game/run.ts) (`newRun`, `setMap`, `chooseNode`, `leaveNode`) conecta selección de héroe y kit → asentamiento → Altar → mapa → salas → jefe → descenso o final. [zones.ts](../src/content/zones.ts) tiene tres zonas base y una cuarta opcional Abismo, excluida del diario. Selección sembrada de un jefe por zona: `prior/planidera`, `madre/cazador`, `rey/fundidora`, `devorarunas/eco`. El diario deriva semilla y dos modificadores de la fecha.

[map.ts](../src/game/map.ts) genera un grafo de filas, tres candidatos iniciales, 2–4 intermedios, 2–3 descansos alternativos en la penúltima, jefe único. Baraja el plan, restringe élites desde fila 3 y tiendas desde fila 2 (índice cero), intenta alternativa de fila al 65% y valida mínimo/máximo sobre todos los caminos antes de aceptar. Hasta 500 intentos de ritmo y 3000 de mapa, con reservas deterministas. Compacto: 8 salas + jefe, mínimo 4 bifurcaciones y 4 rutas, 2–5 combates (incluye élite, excluye jefe), 1 élite, 1–2 descansos, 1–2 tesoros, 1–3 desconocidos, 1–2 tiendas y racha máxima de 2 combates. Clásico: 14 + jefe, 6 bifurcaciones y 6 rutas mínimas, 4–9 combates, 1–2 élites, 2 descansos, 1–4 tesoros, 1–6 eventos, 0–2 tiendas y racha máxima de 2. El primer mapa añade una fila de Altar. [pace.ts](../src/game/pace.ts) marca `rhythm: 2` en nuevas expediciones y diarios desde 2026-12-01; los anteriores y las partidas clásicas conservan sus perfiles. `sin_descanso` sustituye descansos después de validar. Las garantías se refieren al mapa visible, anterior a resolver salas.

| Nodo o pantalla | Activación real | Titularidad |
| --- | --- | --- |
| `combat`, `elite`, `boss` | Filas del grafo. Enemigos por zona/profundidad, composición y espacio según tamaño del grupo. `buildFight`, `enemyList`, `customFight` si hay sala creada elegible | Combate grupal y botín individual |
| `event` | Continuación pendiente tiene prioridad; si no, llave de zona o jefe previo sin bajas permite Cámara una vez por zona; luego tirada base 10% combate, 5% jaula, 6% sangre si aún elegible, 12% forja si elegible. El tramo de sangre puede caer en forja si la sangre ya salió. Con ambas elegibles queda 67% evento antes de salas creadas | Voto grupal |
| `cage` | Emboscada; victoria libera aliado de `CAGE_ALLY` hasta cambio de zona, máximo dos aliados; botín según emboscada | Mixta |
| `sangre` | Combate endurecido, +25% vida y +2 poder enemigos; victoria ×1,5 oro de combate y oferta de runa de evento por héroe | Mixta |
| `vault` | Consume llave si existe, registra `g4_camara_${zone}` y abre `g4_camara`; la vía activa es el desconocido convertido por `resolveNode` | Grupal |
| `treasure` / `shrine` | El tesoro visible se convierte al 50% en cofre y al 50% en santuario | Mixta / individual |
| `rest` | Penúltima fila y alternativas del plan. Cada jugador elige curar 30% de vida máxima (21% a ascensión ≥3, 0 con `desatada`) o +2 Escofinas | Individual |
| `shop` | Grafo, compra con oro personal y existencias parcialmente compartidas | Mixta |
| `forge` | Conversión de desconocido, normalmente una vez por zona | Mixta |
| `altar` | Primera fila y estado inicial especial | Grupal |
| `blessing` | Solo transición de jefe no final, fuera del grafo; después se vota reliquia de equipo | Mixta |

`addRoutes` declara 70% de intentar Senda visible y prueba añadir Pasaje garantizando rutas, pero `makeMap` no la llama y no tiene otros consumidores activos en `src`. El texto de `consequences` promete elección de pasaje en mapa aunque el camino nuevo observado es por un `?`. `pickCustomRoom` usa salas publicadas elegibles; para evento hay máximo una por zona y tope 30%, después de continuaciones y conversiones. El [catálogo integrado](../src/content/salas.json) está vacío; el aporte externo depende de `setRoomSource`. Las salas creadas son encuentros configurables, con historia y recompensa, sin opciones narrativas canónicas en este inventario.

## 2. Botín, Runas 2.0 y compras

- **Victoria táctica.** `finishFight` acredita a cada héroe el mismo oro base, incluidos ausentes y caídos. Oro = redondeo de `(25 + 8*fight + bonus)` × 1,2 salvo jefe × 1,5 en compacto. Bonus 20 élite, 40 jefe, cero normal (jaula conserva tipo combate). Multiplicadores adicionales: `codicia`, presagio `oro` y pacto `avaricia` ×2 cada uno, `pobreza` ×0,5, `ecos_inestables` ×0,7 normal o ×1,5 otros, Senda ×1,5. `fight` es acumulado antes de acreditar. Caído vuelve con ≥30%; jefe cura 50% (35% con ascensión ≥3) salvo `desatada`; descenso añade otro 50% directo salvo el mismo pacto. Los consumibles gastados se copian desde cargas de combate. Probabilidad 40% en combate, segura élite/jefe salvo `ayuno` o pila llena. Distribución: `c_vida/c_fuego/c_humo/c_resu` = 40/25/25/10%; máximo tres por ID.
- **Equipo histórico.** `dropKindOf` trata emboscada como élite, jefe prevalece. Tirada normal `min(0.85, 0.5+0.1*z)`, élite/jefe 100%; compacto suma 0,25 hasta 0,95 en normal. Un objeto, dos en jefe. Precios por rareza 30/60/110/200; venta al 50%. En `noGear`, `dropGold` conserva probabilidad y rareza y paga 15/30/55/100 en vez del objeto. `tirano` eleva a Rare el primer botín de élite incluso si se convierte en oro. En clásico siguen equipar, vender, dar, alijo y mochila. Ninguno equivale a Ecos.
- **Botín de sala creada.** `c.reward.gold`, `item`, `relic`, `escofinas` se aplican por héroe. `relic` usa oferta rúnica de evento, con mínimo raro a partir de 2; sin equipo `item` usa `grantBounty`. `giveReward` también adapta el equipo de cofres y eventos. Tier >0 intenta oferta de evento, tier ≥2 prefiere rara; sin oferta usa consumible por distribución habitual y, si esa pila está llena, paga `30+15*z`. Revisar textos de objeto/reliquia, que en varias rutas describen la rama clásica.
- **Fuentes rúnicas.** Inicio hasta 3 comunes, `maldicion` añade evento. Primer combate no jefe del compacto ofrece runa si el botín no trae ya una de élite/emboscada. Segundo combate no jefe da oferta de mejora/aprendizaje si hay hueco para la oferta. Élite, emboscada, jefe y jefe final intentan oferta garantizada, pero el catálogo compatible puede agotarse. Senda, desafío `g2_desafio` y promesa `promesa_${zone}` (jefe sin bajas) añaden ofertas, incluso junto al botín normal. `runeBox` separa la tirada de ofertas del azar general; `skillOffer` llama a `shuffle(run,...)` con el azar general incluso desde tesoro.
- **Catálogo comprobado.** 90 entradas `D(...)` de [runes2.ts](../src/core/runes2.ts). `runeProblem` filtra requisitos/exclusiones de etiquetas y restricciones de clase/hechizo. Dos ranuras por habilidad, modificación `mod` y transformación `tf`. `placeProblem` valida duplicado y sustitución; el reemplazo confirmado destruye la anterior. `runeSkills` toma habilidades propias elegibles; `makeOffer2` excluye ocultas y las ya puestas en la misma ranura de ese hechizo, permite menos de 3, prioriza una exclusiva si disponible y después pesos exclusiva/especializada/universal 50/30/20. Aplicar consume la cabecera; cancelar selección en UI conserva la oferta; rechazar consume la oferta y da `10+5*z` de oro, incluso si se compró. El identificador de oferta protege de mensajes obsoletos cuando se envía, y el protocolo aún admite omitirlo.
- **Pesos común/rara/legendaria.** [runes2Loot.ts](../src/game/runes2Loot.ts): inicio 1/0/0, combate 50/30/20, evento y cofre 55/38/7, tienda 55/40/5, santuario 30/55/15, élite 15/65/20, jefe 0/55/45, final 0/20/80. Salvo inicio/final, rara ×(1+0,2z), legendaria ×(1+0,35z). Se reacondicionan según candidatas y mínimo si existe; pueden caer a otra rareza; cofre y santuario tienen pesos definidos, pero aquí sus rutas activas usan `event` o dan mejoras. Las exclusivas de jefe clásicas pertenecen a la ruta de botín antigua.
- **Habilidades/evoluciones.** `skillOffer` ofrece hasta dos avanzadas y rellena con mejoras. Al tope solo se sustituye una aprendida; `replaceRunes` traslada exclusivamente las compatibles y borra mejoras previas de la habilidad sustituida. `resolveSkillTrace` aplica las ranuras y las evoluciones a la habilidad efectiva, volver a resolver no modifica la ficha base. `offerBossReward` prioriza evoluciones propias para clases rediseñadas (máximo 2 por expedición), luego habilidad/mejora; en clásicas bendición de clase o mejora. `buildBossOffer` tiene alternativas de `60+40*z` oro, cura 50%, y `30+20*z` oro si falta relleno. `advanceZone` separa estos premios del jefe no final de las runas del combate y de las reliquias `reliquia_0..2`. El jefe final pone `won` inmediatamente: su runa queda en cola sin la fase normal de equiparla para seguir.
- **Mercader.** `gearlessShop` intenta tres runas diferentes compatibles con alguien del grupo, revalida para el comprador y marca existencias de uso único. Runas 2.0: 60/140/280 según común/rara/legendaria (tabla histórica también tiene 90/200). Mejora `70+20*z`, una por héroe y visita, sin duplicar oferta pendiente. Clásico: seis objetos compartidos. Consumibles ilimitados en stock, pila por héroe, 30/40/35/90 respectivamente; `ayuno` los excluye. Acción `potion` además contempla cura instantánea del 30% por 25, afectada por ascensión y bloqueada por `desatada`. `priceOf`: redondea ×1,25 a ascensión ≥4 y ×2 con `codicia`.
- **Forja.** `roomAction`: recalibra afijo compatible por `30+20*forgeUses`, calor +15; desguaza mochila por 1/2/3/5 Escofinas, calor +10; templa mejora elegible por 3 Escofinas, calor +20. Calor común por visita, techo 120; ≥40 próximo combate ardiente e inmune a quemadura; ≥80 además daño adyacente y +20% vida enemiga. `finishFight` consume sobrecarga. En `noGear` se pierde la fuente ordinaria de equipo para recalibrar/desguazar; quedan meditación, pacto y premios específicos. Una visita puede quedar vacía si no se ahorró. Distinguir `forge`, evento `forja`, `sp_forja` y escena del asentamiento.
- **Santuario y cofre.** Santuario usa `buildBossOffer`, normalmente hasta 3 elecciones; `agrietado` reduce plazas de mejoras (puede rellenar según lógica de oferta) y cura 20% al entrar. Cofre abierto una vez: 70% `giveReward(elite,1)` + `15+10*z` por héroe; 30% maldición equiprobable y sin premio ordinario: `mimico` −20% vida máxima como daño no letal, `avaro` −25% oro redondeado abajo, `grilletes` −1 PM dos combates, `oxido` −2 daño dos, `guardianes` emboscada, `eclipse` próximo presagio de regeneración. Al entrar en cofre se intenta además `skillOffer` al 35% por héroe rediseñado elegible, incluso si después hay maldición.

**Brecha de eventos rúnicos.** `c_forja_runas` llama a `transformRune`, que solo mira `h.runes` clásico: la opción de reforjar no transforma ninguna runa de habilidad de una partida 2.0 nueva. Fundir y `c_altar_familias` sí pasan por `sacrificeRune`: toma la última habilidad con runa según orden de claves y elige `mod` antes que `tf`; puede conservar la otra. `giveRuneOffer(..., false)` en 2.0 no fuerza común. Costes de algunos eventos se aplican antes de comprobar si hay candidatas; revisar políticas de compensación y textos.

## 3. Economía por zona

Escenario reproducible, sin simulación: compacto, ascensión 0, sin modificadores, pacto ni presagios económicos; 3 normales, 1 élite y 1 jefe (orden normal, normal, élite, normal, jefe), 1 descanso, 1 tesoro visible, 1 evento y 1 tienda. Excluye gastos, decisiones y recompensas del evento, rechazos, oro inicial y oro alternativo del santuario. Conversión de botín mediante esperanza de `rarityWeights` ponderada por 15/30/55/100, probabilidad 0,75/0,85/0,95/0,95 normal por zona, un intento seguro de élite y dos de jefe. Cofre: 50% de conversión ×70% de éxito, sin valorar el porcentaje perdido por `avaro` ni el oro condicional por inventario lleno. Redondeo a una décima.

| Zona (z) | Combates, fijo | Conversión, esperanza | Cofre, oro positivo esperado | Oro bruto por héroe |
| --- | ---: | ---: | ---: | ---: |
| Catacumbas (0) | 448 | 128,3 | 5,3 | 581,5 |
| Bosque (1) | 796 | 145,1 | 8,8 | 949,9 |
| Zona de ceniza (2) | 1144 | 160,3 | 12,3 | 1316,5 |
| Abismo (3, opcional) | 1492 | 167,5 | 15,8 | 1675,2 |

El grupo recibe aproximadamente estas cantidades por integrante (total aritmético ×N); cada compra, pérdida, botín y rechazo cambia el saldo individual. El crecimiento procede de `fight` global, mientras la mejora de tienda sube por zona y la runa conserva precio por rareza. La tienda solo ofrece una mejora por visita y comparte las runas, de modo que capacidad de gasto y acceso empeoran para grupos grandes aunque el oro agregado crezca. En ese escenario hay normalmente tres ofertas rúnicas de combate por zona incluida la temprana y la del jefe, más una común inicial en zona 1; la última termina en pantalla final. Consumibles esperados brutos 3,2 por héroe/zona antes de topes. Un descanso meditado da 2 Escofinas, insuficientes para el único templado sin saldo anterior. Desvíos y más/menos victorias afectan todas las zonas siguientes. Para Ecos y XP se aplican las fórmulas del apartado 5 al progreso total, sin convertir saldo de oro.

## 4. Altar y retirada futura

`setMap` añade el nodo inicial y reajusta enlaces, `newRun` entra directamente y fija `at/trail`, `Session.startRun` deriva primera expedición de `Meta.stats.runs`. [rooms.ts](../src/game/rooms.ts) ofrece dos pactos de [pacts.ts](../src/content/pacts.ts), apagado la primera vez. `roomDone` exige resultado; `sealPact` mayoría, voto anfitrión si empatado y válido, azar en empate restante. Todos los héroes pueden cerrar con sus votos; el host puede sellar anticipadamente con al menos un voto. `applyPact` materializa bonos en `h.boon` y ajusta vida; el resto vive en `run.pact` y en rasgos de combate.

| ID | Efectos y consumidores |
| --- | --- |
| `vacio` | +30% vida enemiga; rasgo `hambriento`, explosión al caer a sus aliados adyacentes, 20% vida máxima. |
| `desatada` | Rasgo de héroe y coste −1 PA mínimo 1; anula hoguera, cura de jefe, descenso y acción de poción directa. La promesa textual absoluta excede esos controles: hay curaciones de evento y santuario por otros caminos. |
| `sangre` | +3 poder y −20% máximo inicial, materializados en `boon`. Distinto de Senda y del presagio. |
| `hierro` | +4 armadura y −1 PM en `boon`. |
| `presteza` | +1 PM/+6 iniciativa de héroe y +1 PM enemigo. |
| `avaricia` | ×2 oro de combate, +2 poder enemigo. |
| `cristal` | +25 crítico de héroe, +15 enemigo. El modificador homónimo se gestiona aparte. |
| `espinas` | `thorns` refleja 30% cuerpo a cuerpo y +15% vida enemiga. |
| `ayuno` | +25% vida máxima, vacía consumibles al aplicar y bloquea existencias y botín ordinario de consumibles. Los eventos y `grantBounty` pueden entregar cargas por otros caminos. |
| `tirano` | Mínimo Rare en botín élite, +30% vida en élites y jefes. |
| `ecos` | +3 Escofinas iniciales a cada héroe, +15% vida enemiga. |
| `ceniza` | `ignite` en héroes, enemigos ardientes; revisar ramas de salas personalizadas y afijos. |
| `penumbra` | +1 PA de héroe, +25% vida y +1 poder enemigo. |

Dependencias: `RunOpts.firstRun`, `RunState.pact`/mapa/room, acciones `pact/seal` (`Session.apply`, `metaAction`), votación y salida; `buildFight`, `runEnemyMods`, `enemyOpts`, `customFight`, `dropLoot/dropGold`, `finishFight`, `advanceZone`, `restHeal`, tiendas y poción; rasgos en [engine.ts](../src/core/combat/engine.ts); textos, arte de altar y render de sala en [screens.ts](../src/ui/screens.ts) y [scenes.ts](../src/ui/scenes.ts), descubrimientos en Archivos/Atlas y normalizadores. También afecta a `specials.ts`: retos de jefe con condición `pact` y pruebas `class_<id>` de victoria con pacto. Acordar cómo se completan en partidas nuevas y preservar recompensas ya ganadas o por cobrar. `content/pacts.ts` también exporta maldiciones, calor, precios y descansos. `blessing` es una transición distinta aunque se llame Sala de los Pactos. `pacto`, `sp_altar` y `c_altar_familias` son eventos independientes.

Propuesta: retirar entrada y activación solo de nuevas partidas con marca explícita; conservar lectura y reglas de partidas activas con altar pendiente o pacto aplicado. No restar bonos por nombre ni volver a aplicarlos; son acumulados en `h.boon`. Indexación de `step`, enlaces, rastro, cálculo de salas, RNG y primer diario requieren comparación fijada a la versión. Preservar pantallas/catálogos históricos mientras haya instantáneas utilizables y entradas de Archivos. Si se exige convertir un guardado en altar sin sellar, definir avance equivalente sin alterar compras/ofertas ni volver a tirar mapa. Mantener `blessing` y reliquia interzona hasta que exista pantalla de reemplazo. Eliminar módulos compartidos antes de trasladar dependencias rompería forja, cofres y descanso.

## 5. Qué persiste y cómo se liquida

| Sistema real | Estado y límites |
| --- | --- |
| Ecos, `Meta.ecos` | Moneda permanente real en `rda_meta` y perfil opcional. Se ingresa por final, logros, contratos y reembolso legado. Se usa en la tienda de perfil: cosméticos y alternativas de habilidades/kits donde existen en el catálogo. `research.ts` exige evidencia y guarda el hallazgo sin cobrar Ecos. Escofinas, presagio/efecto Eco y pacto `ecos` son conceptos distintos. |
| Refugio/asentamiento | `ui/settlement.ts`, `refuge.ts`, `app.ts`: selección, edificios/puestos, diálogos, expedientes y salida. Volver mediante botón `again` pide al host regresar al lobby. La colección, tiendas y menús tienen entradas propias. Un circuito pospartida con resumen, recibo y siguiente objetivo es propuesta. |
| Archivos, Atlas y crónica | `archive.ts`, `archiveData.ts`, `atlas.ts`: descubrimiento, niveles, contadores y hitos por ID. Incluye regiones, pactos, especiales y contenido anterior. `recordArchive` se llama con cada actualización de sesión. El Grimorio registra descubrimiento/uso, también habilidades de kits y campeones; el Bestiario registra avistamiento y muertes. Brecha: el registro rúnico de `recordArchive` filtra por `RUNE_LIST` clásico y no lee `skillRunes`; lo mismo afecta el crédito de Buscarreliquias por runas. El catálogo visible de Runas 2.0 y el progreso archivado son rutas distintas. Dossiers en `research.ts` aplican requisitos de evidencia y registro de investigación. |
| Contratos/misiones | `contracts.ts` genera tres diarios (10 Ecos por contrato) y tres semanales (30 Ecos por contrato) por calendario UTC con IDs `d:<periodo>:<i>` y `w:<periodo>:<i>`, `trackContract` deduplica por clave acotada, `claimContractReward` exige completar, vigencia y ausencia en pagados. `specials.ts` conserva progreso de encargos especiales y cobra cosméticos una vez. Hay avance en curso, con independencia de la liquidación de Ecos. |
| Maestría y kits | `masteryXpFor`, `openRoutes`, `masteryOf`: XP por clase, umbrales 40/110/220/380/600, abre rutas/kits según catálogo. Niveles 1–4 sin ruta aportan 25 de oro inicial cada uno; por tanto la meta vigente conserva una ventaja de arranque. |
| Ascensiones, logros y récords | `maxAsc` hasta el límite de `MAX_ASC`, desbloqueo por victoria no diaria a ascensión vigente; afecta combate, precios y Ecos. `ACHIEVEMENTS`, stats, tutorial, descubrimientos y configuración de kit sobreviven. No confundir reto diario y su clasificación con contratos diarios. |
| Cosméticos y Salón | `cosmetics.ts`, `shop.ts`, `hall.ts`: propiedad, equipo visual, títulos/marcos/conjuntos y compras; `championOf/saveChampion` captura un campeón si se guarda explícitamente para equipo de duelo, también alimenta Némesis en nuevas expediciones. Preservar esos registros sin copiar el equipo de expedición a un héroe nuevo. |
| Mejoras permanentes antiguas | `refundPerks` reembolsa niveles legados a precios originales y vacía perks; conserva acreditación/aviso del reembolso. El catálogo permanente activo no vende las antiguas estadísticas. `buyItem` registra `cosmetics.spent` y valida propiedad; `grimoireGift` conserva la entrega única por descubrimientos legados. Preferencias, contactos y salas de editor también residen en perfil, sin relación con botín. |

`settle(run,myId)` vive en [meta.ts](../src/game/meta.ts), llamado desde render de fin en `screens.ts`. Solo para dueño incluido en partida terminada no arena. `roomsCleared` suma 15 por zona completa clásica + primer altar, aunque el mapa compacto tenga 9 por zona, y el paso actual acotado. `ROOM_SCALE=11/15`. Ecos normales = redondear `(4*salasEscaladas + 25*jefes + 60*victoria + 80*abyss_won + (abyss?30*max(0,z-2):0)) * (1+0.2*asc) * (daily?1.3:1+suma modEcos)`. XP de clase = redondear `(5*salasEscaladas+25*jefes+50*victoria)*(1+0.2*asc)`. Logros pueden acreditar Ecos aparte. Quitar el altar sin ajustar contabilidad afecta la primera zona y la comparabilidad de resultados.

| Desenlace | Camino implementado |
| --- | --- |
| Victoria | `finishFight` procesa botín y banderas; jefe final → `won`, `abyss_won` si corresponde; pantalla final liquida y muestra resultados. Descenso intermedio espera decisiones de presentes y rearma mapa, etapa y aliados; conserva recursos de la expedición y puede cobrar deuda. |
| Derrota | `finishFight` cambia inmediatamente a `lost`; no acredita el combate perdido. Fin liquida progreso anterior con fórmula de derrota. |
| Retirada | Existe `abandon` de instantánea local desde inicio con doble confirmación, borra `rda_snap` y `rda_host`, sin desenlace con liquidación. Salir a inicio/desconectar tampoco es retirada liquidable. |
| Regreso y nueva expedición | `again` → `backToLobby`: limpia partida e instantánea del host, cancela IA, envía `reset` repetido. `newRun` crea bolsa, vida, oro, runas, estado de clase, aliados, heat/flags y ofertas nuevos; solo toma entradas autorizadas de meta/lobby. |

### Autoridad, reconexión y duplicados

- [session.ts](../src/game/session.ts): los clientes envían `act`; el host usa identidad del remitente, comprueba dueño, fase, turno y restricciones, aplica motor o `metaAction` y retransmite `RunState` completo con eventos y revisión. Clientes descartan revisiones antiguas y repeticiones de presentación; heartbeat cada 3 s, `syncreq` tras reconectar o silencio, presencia con vencimiento 8 s. Las esperas de botín usan presentes; resolución automática de votaciones/Altar consulta todos los héroes. El host puede cerrar con votos recibidos y pasar turnos; no hay sucesión de anfitrión. Las revisiones protegen recepción visual, no son recibos de premios.
- [snapshot.ts](../src/game/snapshot.ts): `rda_snap` 30 min, escritura local limitada a aprox. una por segundo; host guarda todo, invitado solo datos para reunirse. `rda_host` guarda acceso de reanudación del anfitrión en línea. El host publica nube por cambio de zona, paso, fase o ronda, o tras cinco segundos en un cambio, mediante `save_run`; `load_run` recupera estado. `app.ts` entra en una sesión nueva y ejecuta `resume` como host o pide estado como invitado. El dueño se vincula al `rda_id` de navegador, distinto del ID de cuenta. Verificar continuidad si cambia dispositivo, perfil o almacenamiento. Sin tocar RPC ni permisos.
- **Brecha de liquidación.** `settle` usa clave derivada `code:zone:step:fight:dmg...`, sin ID inmutable de expedición o jugador en la clave. Deduplica por caché en memoria y `Meta.claimed` (ventana efectiva de 31 al guardar, unión hasta 40); el perfil local normalmente da aislamiento por jugador, no una garantía de recibo por dueño o entre dispositivos. Repetir render suele recuperar el mismo recibo sin sumar; un ausente que no ve estado terminal puede perder liquidación. El host no guarda instantánea terminal en nube en `afterChange` y borra la local. La copia remota anterior al final puede quedar disponible; reaplicar con otra huella o tras expirar la deduplicación puede divergir. `reset` repetido carece de ID de expedición en el mensaje mostrado; validar carreras con la partida siguiente. El nonce rúnico, votos por dueño, `roomDone`, `sold/boughtBy`, banderas y colas mitigan repeticiones dentro de una sesión, pero faltan recibos durables para estos desenlaces y acciones reintentables.
- **Migraciones.** `loadable` exige versión 9 y clases válidas. `migrateRun` llama `migrateRunes`, ajusta vida, limpia marcadores de clase y opciones de evolución inválidas, sanea bendiciones, retira estado `hobble` y stock antiguo de reliquia. Conserva ramas por `rhythm/noGear/runeSys/skillRunes/classV`; revisar guardados en combate y colas con IDs retirados. `meta()` normaliza `v:1`, archivos, contratos, cosméticos y perks legados. [account.ts](../src/net/account.ts) usa `mergeMeta` en primer vínculo, lectura remota más reciente según timestamp posteriormente y mezcla explícita para algunos subsistemas. Guarda perfil completo de forma diferida, sin transacción de liquidación. Máximos, unión o perfil más reciente no reconcilian dos variaciones independientes de saldo/XP ni todos los recibos. La protección exige evaluar doble pestaña, dos dispositivos, invitado al volver, guardado retrasado y borrado en ventana terminal. Preservar Ecos, XP, colecciones, compras/gastos, contratos pagados, investigaciones, títulos, campeones, kits y marcas de reembolso. No inferir saldo gastado ni limpiar campos por absentismo.

## 6. Interfaz y arte

- [screens.ts](../src/ui/screens.ts) y [app.ts](../src/ui/app.ts) orquestan mapa, sala, evento, shop, reporte y final; [panels.ts](../src/ui/panels.ts) e [inspect.ts](../src/ui/inspect.ts) muestran recompensas/inspección; [runes2.ts de UI](../src/ui/runes2.ts) y [runes2.css](../src/ui/runes2.css) acompañan colocación, vista previa y confirmación; [shopview.ts](../src/ui/shopview.ts) contiene tienda. Auditar luego visibilidad de stock y comprador, elegibilidad, consecuencias diferidas, estado del ausente, botones del host y oferta final; hay textos legados de equipo y reliquias en partidas que convierten a runas, consumibles u oro.
- [scenes.ts](../src/ui/scenes.ts), [settlement.ts](../src/ui/settlement.ts), [style.css](../src/ui/style.css), [gameicons.ts](../src/ui/gameicons.ts), [icons.ts](../src/ui/icons.ts): fondos, escenas, marcos, iconos, glifos y fallback emoji. Inventario por carpeta en `public`: 15 fondos, 16 ficheros de héroes, 363 iconos, 444 recursos iso, 8 objetos, 38 NPC, 2 tiles, 11 pistas musicales, un vídeo. `src/ui/assets/hud` aporta 10 PNG de cromo. Es un inventario de archivos presentes, sin afirmar uso activo o uniformidad visual. Se detectan visuales DOM/CSS, iconos vectoriales y emoji en definiciones, y recursos ya rasterizados. La conformidad integral requiere revisar cada pantalla en ejecución, incluyendo fallback y tipografía.
- [board.ts](../src/render/board.ts), [sprites.ts](../src/render/sprites.ts) y [fxAtlas.ts](../src/render/fxAtlas.ts) usan Canvas 2D y sprites. Mantener filtrado nítido, capas e isométrico actual. Para VS.03.9.8, inventariar referencia/uso efectivo y preparar reemplazos pixel art de escenas, iconografía y cromo solo tras aprobar mecánicas; incluir contraste, legibilidad de votos y escalado. Three.js queda aplazado.

## 7. Decisiones y fases siguientes

**Política candidata por desenlace.** Victoria acredita el recorrido, final y logros elegibles; derrota acredita hitos consolidados del recorrido, con resumen explícito de qué se llevó; retirada, si se autoriza, puede consolidar hitos ya cerrados sin bono terminal o reservar crédito para retirada en lugares seguros. Desconexión conserva derecho de reanudar y elegibilidad pendiente salvo política de caducidad aprobada, con recuperación de recibo tras cierre del host. Oro, consumibles, runas equipadas, Escofinas, evoluciones y equipo siguen temporales. Definir qué hacer con elecciones finales sin uso táctico (descubrimiento, recuerdo cosmético o conversión explícita), y si el retirado conserva elegibilidad por hitos previos. Sin cuantías nuevas.

**Alternativas horizontales.** A) colección e investigación cosmética, con pruebas visibles y objetivo siguiente; B) kits y desafíos como opciones laterales de coste y potencia comparables, con acceso cooperativo consistente y sin bonificación acumulada de oro; C) crónica de expediciones, emblemas por logro y rotación de contratos, con normas claras de caducidad y repetición. Decidir qué se puede adquirir con Ecos, si conservar el oro de maestría por compatibilidad y cómo dar valor al tiempo sin premiar abandonos repetidos.

**Dependencias de diseño.** Identidad estable de expedición y participante, desenlace inmutable, adjudicación reproducible, recibo con estado pendiente/aplicado y efecto idempotente por jugador. Definir si basta persistencia local o si se autoriza diseño remoto posteriormente; la garantía offline multidispositivo necesita un mecanismo de reconciliación que el perfil actual no provee. Congelar contrato de estado temporal vs permanente y caminos de migración antes de quitar emisores. Acordar decisiones simultáneas, costes de quien está ausente, empates, visualización del beneficio por héroe y si hay stock reservado.

| Fase | Entregable a aprobar y dependencia |
| --- | --- |
| VS.03.9.1 | Retirar sistemas obsoletos en nuevas expediciones, empezando por Altar, con compatibilidad y equivalencia de pasos; preservar transición de jefe. |
| VS.03.9.2 | Unificar contrato de recompensas Runas 2.0, ausencia de candidatas, sustitución y premios finales; depende de preservar legado. |
| VS.03.9.3 | Tienda y forja: stock, rutas de Escofinas, acceso por jugador y coste/beneficio del calor; depende del contrato de recompensa. |
| VS.03.9.4 | Eventos: protocolo individual, grupal y mixto, ausencias, pago, decisiones y consecuencias; depende del contrato de recompensa. |
| VS.03.9.5 | Salas especiales y distribución real, llaves, conversión, arte requerido y accesibilidad; depende de .2–.4. |
| VS.03.9.6 | Fin, retirada si se aprueba, recibo durable y reconexión terminal; definir identidad y persistencia antes de integrar .7. |
| VS.03.9.7 | Refugio, resumen de retorno y meta horizontal, con migración de perfil y siguiente objetivo; depende de .6. |
| VS.03.9.8 | Rediseño pixel art de salas, interfaz y retornos con mecánicas cerradas. |
| VS.03.9.9 | Validación de solo y cooperativo, clásicos y modernos, diario, todas las salidas, reintentos, concurrencia, legibilidad y economía; acuerdo separado sobre pruebas. |

Aprobación pendiente: alcance exacto de retirada del Altar y duración del legado; objetivo del premio final; roles y quórum de eventos; stock y calor; crédito en derrota, retirada y ausencia; destino del oro de maestría; autoridad y soporte de recibos entre dispositivos. Incertidumbres: disponibilidad real de salas publicadas, cobertura de recursos activos y comportamiento de recuperación bajo latencia; requieren comprobación jugable focalizada posterior.

## Apéndice — Catálogo de eventos

62 eventos canónicos. `healPct` suma el porcentaje de vida máxima redondeado arriba con tope; `losePct` resta el porcentaje de vida actual redondeado arriba con mínimo 1. El host elige por mayoría; en empate gana el voto del host si está entre las opciones empatadas, o la primera opción permitida. `resolveEvent` registra `result`, llama una sola vez a `apply` y acota la vida. El host puede resolver con votos parciales, incluso sin votos para eventos ordinarios. Los eventos zonales, comunes y arranques G4 evitan IDs ya vistos hasta agotar candidatos; los especiales se seleccionan con probabilidad 35% condicionada a elegibilidad, pesos de `specialWeight` y máximo uno por zona; G4 encadena por banderas. Individual significa elección propia (como descanso), grupal una resolución compartida, mixta votación compartida con aplicación selectiva, billeteras condicionadas o una elección posterior por héroe. Un coste unánime de todo o nada cuenta como grupal si el resto del efecto es común; una entrega limitada por el inventario personal cuenta como mixta. Las opciones de abajo mantienen el orden de índice real. Los efectos incluyen el cuerpo de la función para distinguir sus reglas del texto mostrado.


### Zona 1 (7)

[ZONA1_EVENTS](../src/content/zona1/events.ts)

#### `pacto` — El Pacto del Osario (grupal)

- 0. **Aceptar el pacto**. Todos: +2 de daño y -12 de vida máxima, hasta el final. Efecto: `for (const h of run.heroes) { boon(h, 'power', 2); boon(h, 'hp', -12); }`.
- 1. **Rechazarlo**. Todos recuperan un 15% de vida. Efecto: `for (const h of run.heroes) healPct(h, 0.15);`.

#### `ofrendas` — La Puerta de las Ofrendas (grupal)

- 0. **Ofrecer sangre**. Todos pierden el 25% de su vida actual y ganan +2 de armadura y +5% de crítico. Efecto: `for (const h of run.heroes) { losePct(h, 0.25); boon(h, 'armor', 2); boon(h, 'crit', 5); }`.
- 1. **Pasar de largo**. No ocurre nada.

#### `cripta` — La Cripta Sellada (grupal)

- 0. **Romper el sello**. El próximo combate es una emboscada (+2 enemigos), pero su botín será de élite (mejor calidad). Efecto: `run.ambush = true;`.
- 1. **Dejarla en paz**. No ocurre nada.

#### `juicio` — El Juicio de los Muertos (mixto)

- 0. **Que cargue el más fuerte**. El héroe con más vida pierde el 40% de la suya; el resto se cura por completo. Efecto: `const top = [...run.heroes].sort((a, b) => b.hp - a.hp)[0]!; for (const h of run.heroes) { if (h === top && run.heroes.length > 1) losePct(h, 0.4); else healPct(h, 1); }`.
- 1. **Repartir la culpa**. Todos recuperan un 10% de vida y ganan +3 de iniciativa. Efecto: `for (const h of run.heroes) { healPct(h, 0.1); boon(h, 'initiative', 3); }`.

#### `prestamista` — El Prestamista de Huesos (mixto)

- 0. **Aceptar el préstamo**. Cada uno: +70 de oro ahora. Al llegar a la siguiente zona, devuelve 100 (o pierde 15 de vida máxima si no puede). Efecto: `for (const h of run.heroes) h.gold += 70; run.flags.push(\`deuda_${run.zone + 1}\`);`.
- 1. **Rechazarlo**. No ocurre nada.

#### `promesa` — La Promesa al Fantasma (mixto)

- 0. **Prometerlo**. Si vencéis al jefe de esta zona sin que caiga nadie, cada uno gana una reliquia rara. Efecto: `run.flags.push(\`promesa_${run.zone}\`);`.
- 1. **Darle una moneda**. Todos recuperan un 20% de vida. Efecto: `for (const h of run.heroes) healPct(h, 0.2);`.

#### `osario` — El Osario Viviente (grupal)

- 0. **Aceptar su espada**. El caballero lucha con vosotros hasta el final de la zona. Efecto: `addAlly(run, 'caballero_aliado');`.
- 1. **Aceptar su escudo**. Todos: +1 de armadura y +10 de vida máxima. Efecto: `for (const h of run.heroes) { boon(h, 'armor', 1); boon(h, 'hp', 10); h.hp += 10; }`.

### Zona 2 (7)

[ZONA2_EVENTS](../src/content/zona2/content.ts)

#### `claro` — El Claro de las Luciérnagas (grupal)

- 0. **Descansar entre las luces**. Todos recuperan el 50% de la vida, pero pierden 5 de iniciativa (somnolencia). Efecto: `for (const h of run.heroes) { healPct(h, 0.5); boon(h, 'initiative', -5); }`.
- 1. **Atrapar luciérnagas**. Todos ganan +8% de crítico. Efecto: `for (const h of run.heroes) boon(h, 'crit', 8);`.

#### `savia` — La Fuente de Savia Negra (grupal)

- 0. **Beber todos**. Todos: +18 de vida máxima y +1 de daño, pero pierden el 30% de la vida actual. Efecto: `for (const h of run.heroes) { boon(h, 'hp', 18); boon(h, 'power', 1); losePct(h, 0.3); }`.
- 1. **Llenar los odres**. Cada uno gana 30 de oro vendiéndola más tarde. Efecto: `for (const h of run.heroes) h.gold += 30;`.

#### `ermitano` — La Cabaña del Ermitaño (grupal)

- 0. **Pedirle ayuda**. Una sacerdotisa del bosque os acompaña hasta el final de la zona (cura y dispara). Efecto: `addAlly(run, 'sacerdotisa');`.
- 1. **Comer con él**. Todos se curan un 40% y ganan +10 de vida máxima. Efecto: `for (const h of run.heroes) { boon(h, 'hp', 10); healPct(h, 0.4); }`.

#### `nido` — El Nido de las Arañas (mixto)

- 0. **Saquearlo**. Cada uno gana una runa común; el próximo combate tiene presagio de Ciénaga. Efecto: `for (const h of run.heroes) giveRuneOffer(run, h, 'event', false); run.nextOmen = 'pantano';`.
- 1. **Quemarlo**. Todos: +1 de daño. Efecto: `for (const h of run.heroes) { boon(h, 'resPoison', 15); boon(h, 'power', 1); }`.

#### `espiritu` — El Espíritu del Ciervo (grupal)

- 0. **Seguirlo**. En el combate contra el jefe de esta zona, el espíritu lucha a vuestro lado. Efecto: `run.flags.push(\`espiritu_${run.zone}\`);`.
- 1. **Cazarlo**. Cada uno gana 50 de oro, pero todos pierden 5% de crítico (mala suerte). Efecto: `for (const h of run.heroes) { h.gold += 50; boon(h, 'crit', -5); }`.

#### `semillas` — Las Semillas Susurrantes (mixto)

- 0. **La semilla del fuego**. Todos ganan un objeto Uncommon o mejor. Efecto: `for (const h of run.heroes) giveReward(run, h, 'combat', 1);`.
- 1. **La semilla del veneno**. Todos ganan un objeto. Efecto: `for (const h of run.heroes) giveReward(run, h);`.
- 2. **La semilla del eco**. Todos ganan un objeto Rare o mejor, pero pierden el 20% de la vida actual. Efecto: `for (const h of run.heroes) { losePct(h, 0.2); giveReward(run, h, 'combat', 2); }`.

#### `lobo_herido` — El Lobo Herido (grupal)

- 0. **Curarlo**. El lobo os acompaña hasta el final de la zona. Efecto: `addAlly(run, 'lobo_aliado');`.
- 1. **Dejarlo en paz**. Todos recuperan un 15% de vida (paráis a descansar). Efecto: `for (const h of run.heroes) healPct(h, 0.15);`.

### Zona 3 (7)

[ZONA3_EVENTS](../src/content/zona3/content.ts)

#### `forja` — La Forja de Kael (grupal)

- 0. **Templar las armas**. Todos: +2 de daño. El calor cuesta el 20% de la vida actual. Efecto: `for (const h of run.heroes) { boon(h, 'power', 2); losePct(h, 0.2); }`.
- 1. **Reforzar las armaduras**. Todos: +2 de armadura. Efecto: `for (const h of run.heroes) { boon(h, 'armor', 2); boon(h, 'resFire', 15); }`.

#### `superviviente` — El Último Superviviente (mixto)

- 0. **Darle provisiones**. Cada uno paga 20 de oro (si lo tiene). Todos se curan por completo con su ungüento. Efecto: `for (const h of run.heroes) { h.gold = Math.max(0, h.gold - 20); healPct(h, 1); }`.
- 1. **Aceptar el cofre**. Cada uno gana 50 de oro. Efecto: `for (const h of run.heroes) h.gold += 50;`.

#### `cofre` — El Cofre Maldito (mixto)

- 0. **Abrirlo**. Cada uno gana una runa rara; el próximo élite tendrá 2 modificadores más. Efecto: `for (const h of run.heroes) giveRuneOffer(run, h, 'event', true); run.flags.push('cursed_elite');`.
- 1. **Dejarlo**. No ocurre nada.

#### `herrero` — El Último Herrero (grupal)

- 0. **Afilar las armas**. Todos: +1 de daño y +6% de crítico. Efecto: `for (const h of run.heroes) { boon(h, 'power', 1); boon(h, 'crit', 6); }`.
- 1. **Contratarlo**. Un guardia de forja lucha con vosotros hasta el final de la zona. Efecto: `addAlly(run, 'guardia_forja');`.

#### `oraculo` — El Oráculo de Hollín (mixto)

- 0. **Pagar 40 de oro cada uno**. Todos reciben una bendición de clase como la recompensa del jefe (si alguno no puede pagar, no hay trato). Efecto: `if (run.heroes.some((h) => h.gold < 40)) return 'El oráculo no fía.'; for (const h of run.heroes) { h.gold -= 40; offerBossReward(run, h); }`.
- 1. **Preguntar gratis**. El próximo combate tiene presagio de Bendición. Efecto: `run.nextOmen = 'bendicion';`.

#### `rio` — El Río de Lava (grupal)

- 0. **Cruzar corriendo**. Todos pierden el 20% de la vida actual, pero ganan +6 de iniciativa. Efecto: `for (const h of run.heroes) { losePct(h, 0.2); boon(h, 'initiative', 6); }`.
- 1. **Buscar otro camino**. El próximo combate es una emboscada (más enemigos, mejor botín). Efecto: `run.ambush = true;`.

#### `trono_ceniza` — El Trono de Ceniza (mixto)

- 0. **Sentarse**. Cada uno gana un objeto Rare o mejor, pero todos pierden -10 de vida máxima. Efecto: `for (const h of run.heroes) { boon(h, 'hp', -10); giveReward(run, h, 'combat', 2); }`.
- 1. **Saquear sus joyas**. Cada uno gana 60 de oro. Efecto: `for (const h of run.heroes) h.gold += 60;`.

### Zona 4 (6)

[ZONA4_EVENTS](../src/content/zona4/content.ts)

#### `fuente_runas` — La Fuente de las Runas (mixto)

- 0. **Sumergir las manos**. Cada uno: un objeto Rare o mejor, pero pierde el 30% de la vida actual. Efecto: `for (const h of run.heroes) { losePct(h, 0.3); giveReward(run, h, 'elite', 2); }`.
- 1. **Beber de la fuente**. Todos se curan por completo. Efecto: `for (const h of run.heroes) healPct(h, 1);`.

#### `espejo` — El Espejo Oscuro (mixto)

- 0. **Aceptar el trato**. Cada uno: una runa rara. El próximo combate tiene un presagio de Luna de sangre. Efecto: `for (const h of run.heroes) giveRuneOffer(run, h, 'event', true); run.nextOmen = 'sangre';`.
- 1. **Romper el espejo**. Todos: +10% de crítico. Efecto: `for (const h of run.heroes) boon(h, 'crit', 10);`.

#### `caidos` — Los Caídos (grupal)

- 0. **Liberarlo**. Un aliado lucha con vosotros hasta el final de la zona. Efecto: `addAlly(run, 'caido');`.
- 1. **Tomar sus pertenencias**. Cada uno gana 70 de oro. Efecto: `for (const h of run.heroes) h.gold += 70;`.

#### `hambre` — El Hambre (mixto)

- 0. **Alimentarla**. Cada uno pierde 30 de oro (si tiene) y gana +20 de vida máxima. Efecto: `for (const h of run.heroes) { h.gold = Math.max(0, h.gold - 30); boon(h, 'hp', 20); h.hp += 20; }`.
- 1. **Huir**. El próximo combate es una emboscada (más enemigos, mejor botín). Efecto: `run.ambush = true;`.

#### `cartografo` — El Cartógrafo Ciego (grupal)

- 0. **Pagar 60 de oro cada uno**. Todos +1 PM y +6 de iniciativa (si alguno no puede pagar, no hay trato). Efecto: `if (run.heroes.some((h) => h.gold < 60)) return 'No os llega a todos. El cartógrafo se encoge de hombros.'; for (const h of run.heroes) { h.gold -= 60; boon(h, 'mp', 1); boon(h, 'initiative', 6); }`.
- 1. **Escuchar sus historias**. Todos recuperan un 25% de vida. Efecto: `for (const h of run.heroes) healPct(h, 0.25);`.

#### `trono` — El Trono Vacío (mixto)

- 0. **Sentarse por turnos**. Todos: +2 de daño y -15 de vida máxima. Efecto: `for (const h of run.heroes) { boon(h, 'power', 2); boon(h, 'hp', -15); }`.
- 1. **Destruirlo**. Cada uno gana una runa común. Efecto: `for (const h of run.heroes) giveRuneOffer(run, h, 'event', false);`.

### Comunes (12)

[COMMON_EVENTS](../src/content/commonEvents.ts)

#### `c_despojos` — El Montón de Despojos (mixto)

- 0. **Zambullirse**. Cada uno: pierde el 15% de su vida actual. Gana una runa a elegir Efecto: `const got = run.heroes.map((h) => { losePct(h, 0.15); return giveRuneOffer(run, h, 'event'); });`.
- 1. **Rebuscar en la superficie**. Cada uno: gana 60 de oro y un objeto aleatorio Efecto: `const t = itemNames(run, (h) => { h.gold += 60; return giveReward(run, h, 'combat'); });`.

#### `c_fuente` — La Fuente de Runas Apagadas (mixto)

- 0. **Beber**. Todos recuperan un 35% de vida Efecto: `for (const h of run.heroes) healPct(h, 0.35);`.
- 1. **Llenar los frascos**. Cada uno gana una Poción de curación para el combate Efecto: `for (const h of run.heroes) addConsumable(h, 'c_vida');`.

#### `c_mercader_ciego` — El Mercader Ciego (mixto)

- 0. **Pagarle 50 de oro**. Cada uno que pueda: paga 50 de oro y gana un objeto Rare o mejor Efecto: `const t = run.heroes.map((h) => { if (h.gold < 50) return \`${h.name}: sin oro\`; h.gold -= 50; return \`${h.name}: ${giveReward(run, h, 'elite', 2).name}\`; }).join(' · ');`.
- 1. **Robarle**. Cada uno: +90 de oro, pero el próximo combate es una emboscada Efecto: `for (const h of run.heroes) h.gold += 90; run.ambush = true;`.

#### `c_eco_caido` — El Eco de un Héroe Caído (mixto)

- 0. **Escuchar al eco**. Cada uno gana 2 Escofinas de Eco Efecto: `for (const h of run.heroes) h.escofinas = (h.escofinas ?? 0) + 2;`.
- 1. **Arrancar su arma**. Cada uno: pierde el 10% de su vida actual. Gana un objeto Uncommon o mejor Efecto: `const t = itemNames(run, (h) => { losePct(h, 0.1); return giveReward(run, h, 'combat', 1); });`.

#### `c_ojos_gema` — La Estatua de Ojos de Gema (grupal)

- 0. **Arrancar las gemas**. Cada uno: +120 de oro, pero el próximo combate llega con un presagio Efecto: `for (const h of run.heroes) h.gold += 120; run.nextOmen = pick(run, OMENS).id;`.
- 1. **Dejar una ofrenda**. Todos: +8 de vida máxima y recuperan un 10% de vida Efecto: `for (const h of run.heroes) { boon(h, 'hp', 8); h.hp += 8; healPct(h, 0.1); }`.

#### `c_explorador` — El Explorador Perdido (mixto)

- 0. **Registrar su mochila**. Cada uno: +40 de oro y una Bomba de humo para el combate Efecto: `for (const h of run.heroes) { h.gold += 40; addConsumable(h, 'c_humo'); }`.
- 1. **Darle sepultura**. Todos recuperan un 15% de vida y ganan +2 de iniciativa Efecto: `for (const h of run.heroes) { healPct(h, 0.15); boon(h, 'initiative', 2); }`.

#### `c_hongos` — Los Hongos de Luz (mixto)

- 0. **Comérselos**. Todos: a la suerte. Puede curar un 40% de vida o costar un 15% Efecto: `const ok = rand(run) < 0.6; for (const h of run.heroes) (ok ? healPct(h, 0.4) : losePct(h, 0.15));`.
- 1. **Recoger esporas**. Cada uno gana una Bomba de fuego para el combate Efecto: `for (const h of run.heroes) addConsumable(h, 'c_fuego');`.

#### `c_cofre_cadenas` — El Cofre Encadenado (mixto)

- 0. **Romper las cadenas**. Cada uno: pierde el 20% de su vida actual. Gana un objeto Rare o mejor Efecto: `const t = itemNames(run, (h) => { losePct(h, 0.2); return giveReward(run, h, 'elite', 2); });`.
- 1. **Forzar la cerradura**. Cada uno gana un objeto aleatorio Efecto: `const t = itemNames(run, (h) => giveReward(run, h, 'combat'));`.

#### `c_grieta` — La Grieta que Susurra (grupal)

- 0. **Asomarse**. Todos: +5% de crítico, pero pierden el 10% de su vida actual Efecto: `for (const h of run.heroes) { boon(h, 'crit', 5); losePct(h, 0.1); }`.
- 1. **Sellarla con piedras**. Todos: +1 de armadura Efecto: `for (const h of run.heroes) boon(h, 'armor', 1);`.

#### `c_campamento` — El Campamento Abandonado (grupal)

- 0. **Descansar un rato**. Todos recuperan un 25% de vida Efecto: `for (const h of run.heroes) healPct(h, 0.25);`.
- 1. **Saquear el campamento**. Cada uno: +70 de oro Efecto: `for (const h of run.heroes) h.gold += 70;`.

#### `c_forja_runas` — La Forja de Runas Rotas (mixto)

- 0. **Reforjar la runa**. Cada uno: su primera runa equipada se transforma en otra de la misma familia y una rareza más (hasta épica). Efecto: `const t = run.heroes.map((h) => transformRune(run, h)).filter(Boolean);`.
- 1. **Fundir la runa**. Cada uno: pierde su última runa equipada; a cambio, 90 de oro y recupera el 30% de la vida. Efecto: `const t = run.heroes.map((h) => { const n = sacrificeRune(h); if (!n) return ''; h.gold += 90; healPct(h, 0.3); return \`${h.name} funde ${n}\`; }).filter(Boolean);`.
- 2. **Llevarse las esquirlas**. Cada uno: una runa a elegir.

#### `c_altar_familias` — El Altar de las Cuatro Familias (mixto)

- 0. **Ofrecer sangre**. Cada uno: pierde el 20% de su vida actual y elige entre runas raras o mejores. Efecto: `const o = run.heroes.map((h) => { losePct(h, 0.2); return giveRuneOffer(run, h, 'shrine', true); });`.
- 1. **Dejar una runa**. Cada uno: pierde su última runa equipada y elige entre 3 runas nuevas. Efecto: `const t = run.heroes.map((h) => (sacrificeRune(h) ? giveRuneOffer(run, h, 'shrine') : null));`.
- 2. **Marcharse**. Nada cambia.

### Especiales (10)

[SPECIAL_EVENTS](../src/content/specialEvents.ts)

#### `sp_mercader` — El Mercader Errante (mixto)

Selección: `special` `'especial'`.

- 0. **Comprar una runa rara**. Quien tenga 120 de oro paga 120 y recibe una runa rara. Quien no, no recibe nada. Efecto: `let n = 0; each(run, (h) => { if (h.gold >= 120) { h.gold -= 120; if (giveRuneOffer(run, h, 'event', true)) n++; } });`.
- 1. **Venderle vida**. Todos: −10 de vida máxima hasta el final y +150 de oro. Efecto: `each(run, (h) => { boon(h, 'hp', -10); h.gold += 150; });`.
- 2. **Seguir el camino**. No ocurre nada.

#### `sp_altar` — El Altar Olvidado (grupal)

Selección: `special` `'especial'`.

- 0. **Beber de ambos cuencos**. Todos: +3 de daño hasta el final, pero Grilletes de plomo (−1 PM) durante 3 combates. Efecto: `each(run, (h) => boon(h, 'power', 3)); hex(run, 'grilletes', 3);`.
- 1. **Beber solo la luz**. Todos recuperan un 30% de vida. Efecto: `each(run, (h) => healPct(h, 0.3));`.

#### `sp_camara` — La Cámara Sellada (mixto)

Selección: `special` `'especial'`.

- 0. **Pagar la cerradura**. Quien tenga 80 de oro paga 80 y recibe un objeto raro o mejor. Efecto: `let n = 0; each(run, (h) => { if (h.gold >= 80) { h.gold -= 80; giveReward(run, h, 'elite', 1); n++; } });`.
- 1. **Forzar la puerta**. 50%: todos reciben un objeto épico. 50%: una trampa os quita el 30% de la vida actual. Efecto: `if (rand(run) < 0.5) { each(run, (h) => giveReward(run, h, 'boss', 2)); return '¡La puerta cede! El ajuar es vuestro.'; } each(run, (h) => losePct(h, 0.3));`.
- 2. **Dejarla**. No ocurre nada.

#### `sp_viajero` — El Viajero del Abismo (mixto)

Selección: `zones` `[1, 2, 3]`, `special` `'raro'`.

- 0. **Aceptar el fardo**. Cada uno recibe una runa rara, pero el jefe de esta zona tendrá +25% de vida. Efecto: `const t = relicNames(run, true); run.flags.push(\`g2_carga_${run.zone}\`);`.
- 1. **Guiarle hacia la salida**. Todos recuperan un 25% de vida y ganan 40 de oro. Efecto: `each(run, (h) => { healPct(h, 0.25); h.gold += 40; });`.
- 2. **Apartarse**. No ocurre nada.

#### `sp_eco` — Eco de una Expedición Perdida (grupal)

Selección: `zones` `[0, 1, 2]`, `special` `'raro'`.

- 0. **Escuchar el eco**. Todos pierden el 10% de su vida actual. Se desvela una historia en las Crónicas del Archivo. Efecto: `each(run, (h) => losePct(h, 0.1)); if (!run.flags.includes('lore_eco')) run.flags.push('lore_eco');`.
- 1. **Saquear sus restos**. Todos ganan 60 de oro, pero el próximo combate es una emboscada (+2 enemigos). Efecto: `each(run, (h) => { h.gold += 60; }); run.ambush = true;`.

#### `sp_forja` — La Forja Prohibida (mixto)

Selección: `zones` `[1, 2, 3]`, `special` `'especial'`.

- 0. **Templar con sangre**. Cada uno recibe un objeto épico o mejor; todos: −12 de vida máxima hasta el final. Efecto: `each(run, (h) => { giveReward(run, h, 'boss', 2); boon(h, 'hp', -12); });`.
- 1. **Templar con oro**. Quien tenga 100 de oro paga 100 y recibe un objeto raro o mejor. Efecto: `let n = 0; each(run, (h) => { if (h.gold >= 100) { h.gold -= 100; giveReward(run, h, 'elite', 1); n++; } });`.
- 2. **No tocarla**. No ocurre nada.

#### `sp_destinos` — El Santuario de Dos Destinos (grupal)

Selección: `special` `'especial'`.

- 0. **El destino del guerrero**. Todos: +2 de daño hasta el final. Efecto: `each(run, (h) => boon(h, 'power', 2));`.
- 1. **El destino del superviviente**. Todos: +15 de vida máxima hasta el final. Efecto: `each(run, (h) => { boon(h, 'hp', 15); h.hp = Math.min(heroMaxHp(h), h.hp + 15); });`.

#### `sp_campeon` — El Desafío del Campeón (mixto)

Selección: `special` `'raro'`.

- 0. **Arrancar el estandarte**. El próximo combate es una emboscada (+2 enemigos). Si lo ganáis, cada uno recibe una runa rara. Efecto: `run.ambush = true; if (!run.flags.includes('g2_desafio')) run.flags.push('g2_desafio');`.
- 1. **Dejarlo en pie**. No ocurre nada.

#### `sp_anomalia` — Anomalía Rúnica (grupal)

Selección: `special` `'especial'`.

- 0. **Fijar la Calma**. El próximo combate tendrá el presagio Calma (+1 PA para los héroes), pero todos pierden el 15% de su vida actual. Efecto: `run.nextOmen = 'calma'; each(run, (h) => losePct(h, 0.15));`.
- 1. **Fijar la Luna de sangre**. El próximo combate tendrá el presagio Luna de sangre (todos +2 de daño; los enemigos, +1). Efecto: `run.nextOmen = 'sangre';`.
- 2. **Dejar que giren**. No ocurre nada.

#### `sp_tesoro` — El Tesoro Custodiado (mixto)

Selección: `special` `'raro'`.

- 0. **Apostar la mitad del oro**. Cada uno arriesga la mitad de su oro: 60% de doblarla, 40% de perderla (una tirada para todo el grupo). Efecto: `const win = rand(run) < 0.6; each(run, (h) => { const st = Math.floor(h.gold / 2); h.gold += win ? st : -st; });`.
- 1. **Robar una sola moneda**. Todos ganan 25 de oro. Efecto: `each(run, (h) => { h.gold += 25; });`.

### Ramificados (10)

[BRANCH_EVENTS](../src/content/branching.ts)

#### `g4_cartografo` — El Cartógrafo Perdido (grupal)

Selección: `zones` `[0, 1, 2]`, `starter` `true`.

- 0. **Escoltarlo hasta su refugio**. Todos pierden el 15% de su vida actual. Os da la llave rúnica del pasaje sellado de esta zona. Os esperará más adelante. Efecto: `each(run, (h) => losePct(h, 0.15)); giveKey(run); mark(run, 'g4_carto_amigo');`.
- 1. **Quitarle el mapa**. Llave rúnica de esta zona y +40 de oro cada uno, pero alguien vendrá a cobrárselo. Efecto: `giveKey(run); each(run, (h) => { h.gold += 40; }); mark(run, 'g4_carto_robado');`.
- 2. **Comprarle una copia**. Cuesta 35 de oro a cada uno (si alguien no puede pagar, no hay trato). Llave rúnica de esta zona. Efecto: `if (!allPay(run, 35)) return 'No reunís el oro. El anciano se aleja murmurando.'; giveKey(run);`.

#### `g4_carto_refugio` — El Refugio del Cartógrafo (grupal)

Selección: `requires` `(run) => pendingFrom(run, 'g4_carto_amigo')`.

- 0. **Descansar junto al fuego**. Todos recuperan un 35% de vida. Efecto: `each(run, (h) => healPct(h, 0.35)); clear(run, 'g4_carto_amigo');`.
- 1. **Pedirle el mapa de esta zona**. Llave rúnica de esta zona y +25 de oro cada uno. Efecto: `giveKey(run); each(run, (h) => { h.gold += 25; }); clear(run, 'g4_carto_amigo');`.
- 2. **Presentarle al prisionero liberado**. Juntos trazan la ruta: llave rúnica de esta zona y todos recuperan un 15% de vida. Condición: `(run) => hasMark(run, 'g4_preso_libre') || run.flags.includes('g4_preso_libre_ok')`. Efecto: `giveKey(run); each(run, (h) => healPct(h, 0.15)); clear(run, 'g4_carto_amigo');`.

#### `g4_cazarrecompensas` — Los Cazarrecompensas (mixto)

Selección: `requires` `(run) => pendingFrom(run, 'g4_carto_robado')`.

- 0. **Pagar la recompensa**. Cuesta 50 de oro a cada uno. Si alguien no puede, os emboscan igualmente en el próximo combate. Efecto: `clear(run, 'g4_carto_robado'); if (allPay(run, 50)) return 'Cuentan las monedas y se apartan.'; run.ambush = true;`.
- 1. **Plantarles cara**. El próximo combate es una emboscada (más enemigos), pero al ganarla cada uno recibe una runa rara. Efecto: `clear(run, 'g4_carto_robado'); run.ambush = true; if (!run.flags.includes('g2_desafio')) run.flags.push('g2_desafio');`.
- 2. **Devolverles la llave**. Perdéis la llave rúnica de esta zona y todos recuperan un 10% de vida. Condición: `(run) => run.flags.includes(keyFlag(run.zone))`. Efecto: `clear(run, 'g4_carto_robado'); run.flags = run.flags.filter((f) => f !== keyFlag(run.zone)); each(run, (h) => healPct(h, 0.1));`.

#### `g4_prisionero` — El Prisionero de las Cadenas (grupal)

Selección: `zones` `[0, 1, 2]`, `starter` `true`.

- 0. **Liberarlo**. Todos pierden el 20% de su vida actual. Lucha a vuestro lado hasta el final de la zona y no olvidará el favor. Efecto: `each(run, (h) => losePct(h, 0.2)); addAlly(run, CAGE_ALLY[run.zone] ?? 'mercenario'); mark(run, 'g4_preso_libre');`.
- 1. **Entregarlo a los carceleros**. +70 de oro cada uno. Puede que vuelva. Efecto: `each(run, (h) => { h.gold += 70; }); mark(run, 'g4_preso_vendido');`.
- 2. **Interrogarlo y seguir**. Os cuenta dónde está el pasaje sellado: llave rúnica de esta zona. Efecto: `giveKey(run);`.

#### `g4_preso_regreso` — El Regreso del Prisionero (mixto)

Selección: `requires` `(run) => pendingFrom(run, 'g4_preso_libre')`.

- 0. **Que vuelva a luchar con vosotros**. Se une al grupo hasta el final de esta zona. Efecto: `addAlly(run, CAGE_ALLY[run.zone] ?? 'mercenario'); clear(run, 'g4_preso_libre'); run.flags.push('g4_preso_libre_ok');`.
- 1. **Aceptar su botín**. Cada uno recibe una runa. Efecto: `const n = run.heroes.map((h) => giveRuneOffer(run, h, 'event')).filter(Boolean).length; clear(run, 'g4_preso_libre'); run.flags.push('g4_preso_libre_ok');`.

#### `g4_preso_venganza` — La Venganza del Prisionero (mixto)

Selección: `requires` `(run) => pendingFrom(run, 'g4_preso_vendido')`.

- 0. **Devolverle el oro**. Quien tenga 70 de oro lo paga; quien no, pierde el 20% de su vida actual. Efecto: `each(run, (h) => { if (h.gold >= 70) h.gold -= 70; else losePct(h, 0.2); }); clear(run, 'g4_preso_vendido');`.
- 1. **Enfrentarlo**. El próximo combate es una emboscada, pero sus enemigos llevan el doble de oro. Efecto: `run.ambush = true; run.nextOmen = 'oro'; clear(run, 'g4_preso_vendido');`.

#### `g4_fuente` — La Fuente de las Ánimas (mixto)

Selección: `zones` `[1, 2, 3]`, `starter` `true`.

- 0. **Beber**. Todos: +1 de daño hasta el final. La fuente vendrá a cobrar en otra zona. Efecto: `each(run, (h) => boon(h, 'power', 1)); mark(run, 'g4_fuente_bebida');`.
- 1. **Llenar frascos**. Cada uno recibe una Poción de curación (si le cabe). Efecto: `each(run, (h) => { h.bag2.c_vida = Math.min(MAX_CONSUMABLE, (h.bag2.c_vida ?? 0) + 1); });`.
- 2. **Sellarla con sangre**. Todos pierden el 20% de su vida actual, pero el jefe de esta zona llega con un 15% menos de vida. Efecto: `each(run, (h) => losePct(h, 0.2)); if (!run.flags.includes(weakBossFlag(run.zone))) run.flags.push(weakBossFlag(run.zone));`.

#### `g4_sed` — La Sed de las Ánimas (mixto)

Selección: `requires` `(run) => pendingFrom(run, 'g4_fuente_bebida')`.

- 0. **Pagar con sangre**. Todos: −10 de vida máxima hasta el final. Conserváis el daño. Efecto: `each(run, (h) => boon(h, 'hp', -10)); clear(run, 'g4_fuente_bebida');`.
- 1. **Devolver el poder**. Todos pierden el +1 de daño de la fuente. Efecto: `each(run, (h) => boon(h, 'power', -1)); clear(run, 'g4_fuente_bebida');`.
- 2. **Pagar con oro**. Quien tenga 60 de oro lo paga y conserva el daño; quien no, lo pierde. Efecto: `each(run, (h) => { if (h.gold >= 60) h.gold -= 60; else boon(h, 'power', -1); }); clear(run, 'g4_fuente_bebida');`.

#### `g4_heraldo` — El Heraldo del Guardián (mixto)

Selección: `zones` `[1, 2]`, `starter` `true`.

- 0. **Aceptar el trato**. Cada uno elige ahora una bendición de su clase (como la recompensa de un jefe), pero el jefe de esta zona tendrá +25% de vida. Efecto: `each(run, (h) => offerBossReward(run, h)); if (!run.flags.includes(\`g2_carga_${run.zone}\`)) run.flags.push(\`g2_carga_${run.zone}\`);`.
- 1. **Ofrecer sangre en su lugar**. Todos: −8 de vida máxima hasta el final; cada uno recibe una runa. Efecto: `each(run, (h) => { boon(h, 'hp', -8); giveRuneOffer(run, h, 'event'); });`.
- 2. **Romperle el cuerno**. +50 de oro cada uno, pero el próximo élite sale con dos modificadores más. Efecto: `each(run, (h) => { h.gold += 50; }); if (!run.flags.includes('cursed_elite')) run.flags.push('cursed_elite');`.

#### `g4_camara` — La Cámara Rúnica (mixto)

- 0. **Llevarse el ajuar**. Cada uno recibe una runa rara. Efecto: `const n = run.heroes.map((h) => giveRuneOffer(run, h, 'event', true)).filter(Boolean).length;`.
- 1. **Leer los grabados**. Cada uno elige una bendición de su clase (como la recompensa de un jefe). Efecto: `each(run, (h) => offerBossReward(run, h));`.
- 2. **Ofrecerle la sed de la fuente**. La fuente ya no os cobrará: conserváis el daño y todos recuperan un 25% de vida. Condición: `(run) => hasMark(run, 'g4_fuente_bebida')`. Efecto: `clear(run, 'g4_fuente_bebida'); each(run, (h) => healPct(h, 0.25));`.
- 3. **Descansar en la cámara**. Todos recuperan un 50% de vida y se rompen las maldiciones activas. Efecto: `each(run, (h) => healPct(h, 0.5)); run.hexes = [];`.

### Reliquias entre zonas (3)

[RELIC_EVENTS](../src/content/relics.ts)

#### `reliquia_0` — El relicario del Prior (grupal)

- 0. **Cáliz de médula**. Todos: +18 de vida máxima. Efecto: `for (const h of run.heroes) { boon(h, 'hp', 18); h.hp += 18; }`.
- 1. **Colmillo del osario**. Todos: +1 de daño. Efecto: `for (const h of run.heroes) boon(h, 'power', 1);`.
- 2. **Reloj de arena fúnebre**. Todos: +6 de iniciativa y +1 PM. Efecto: `for (const h of run.heroes) { boon(h, 'initiative', 6); boon(h, 'mp', 1); }`.

#### `reliquia_1` — El corazón de la Madre Raíz (grupal)

- 0. **Semilla de corteza**. Todos: +2 de armadura. Efecto: `for (const h of run.heroes) boon(h, 'armor', 2);`.
- 1. **Semilla de espino**. Todos: +12% de crítico. Efecto: `for (const h of run.heroes) boon(h, 'crit', 12);`.
- 2. **Semilla de savia**. Todos: +1 PA. Efecto: `for (const h of run.heroes) boon(h, 'ap', 1);`.

#### `reliquia_2` — Lo que dejó el Rey (grupal)

Disponible al descender de Ceniza al Abismo opcional. Se añade con `RELIC_EVENTS.push`.

- 0. **Brasa eterna**. Todos +2 poder y +15 resistencia al fuego.
- 1. **Velo de humo**. Todos +25 resistencia a sombra y +6 iniciativa.
- 2. **Corona fundida**. Todos +25 vida máxima y +25 vida actual.
