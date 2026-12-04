/** VS.MAP.02.05 · Acontecimientos comunes de las Catacumbas (EVC.002–EVC.030 y sus continuaciones). */
import type { NarrativeEvent } from '../narrativeEvents';
import { learnedOf, learnablePool } from '../../core/classes/redesign';
import {
  G, P, altruist, consumable, esc, fight, gold, group, heal, hurt, individual, leave, learn, mixed, o, only, relic, respect, rune, s, stat, sv,
  temp, upChoose, upRandom, v,
} from './kit';
import { EVENT_BALANCE } from '../../game/eventBalance';

const L = EVENT_BALANCE.lender;

export const CATACOMB_COMMON: NarrativeEvent[] = [
  individual({ id: 'EVC.002', rarity: 'common', title: 'El saqueador moribundo',
    intro: 'Apoyado contra una lápida, un saqueador respira a sorbos cortos. La sangre empapa su costado y su mano no suelta una mochila repleta. Al verte, intenta hablar, pero solo consigue señalar la herida y después la bolsa.' }, [
    o('ayudar', 'Ayudar al saqueador', 'Le das a beber tu remedio y la respiración del hombre se calma. Antes de perder el sentido, aprieta en tu mano una runa tallada: «Para quien no pasó de largo».',
      [{ kind: 'useHealItem' }, rune('common'), altruist]),
    o('robar', 'Robar su mochila', '', [], { outcomes: [
      v('oro', 70, 'Los dedos del saqueador ya no tienen fuerza para impedirlo. Entre trapos y huesos robados encuentras un puñado de monedas.', [gold(G.medium)]),
      v('trampa', 30, 'Al abrir la mochila salta un resorte oculto. Una aguja oxidada se hunde en tu mano: el saqueador protegía su botín incluso al borde de la muerte.', [hurt(.1)]),
    ] }),
    leave('abandonar', 'Abandonarlo', 'Sigues tu camino. Durante un buen trecho, el eco de su respiración te acompaña por la galería, hasta que deja de oírse.'),
  ]),
  individual({ id: 'EVC.003', rarity: 'common', title: 'El espejo agrietado',
    intro: 'Un espejo de marco ennegrecido cuelga de una pared que no sostiene nada más. Tu reflejo no te imita: ejecuta movimientos que nunca has aprendido, gestos de combate precisos que se repiten como una lección paciente.' }, [
    o('tocar', 'Tocar el espejo', 'El cristal se hunde como agua helada y algo te atraviesa el brazo. Cuando lo retiras, la técnica de tu reflejo vive ahora en tus músculos, junto a un corte limpio que no sabes cuándo te hiciste.',
      [learn(), hurt(.15)]),
    o('romper', 'Romper el espejo', 'El reflejo grita sin sonido mientras el cristal se derrumba. Entre las esquirlas recoges un fragmento mineral que aún vibra.', [esc(1)]),
    leave('alejarse', 'Alejarse', 'Le das la espalda al espejo. Al marcharte, juras que el reflejo sigue practicando, solo, en la oscuridad.'),
  ]),
  individual({ id: 'EVC.004', rarity: 'common', title: 'El cofre encadenado',
    intro: 'Un cofre de hierro descansa en un nicho, envuelto en cadenas gruesas que convergen en un mecanismo de engranajes. Alguien quería que lo que hay dentro no saliera nunca, o que nadie entrara a buscarlo.' }, [
    o('forzar', 'Forzar la cerradura', '', [], { outcomes: [
      v('reliquia', 20, 'La cerradura cede con un gemido. Dentro, envuelta en terciopelo podrido, descansa una reliquia que parece haberte estado esperando.', [relic('common')]),
      v('oro', 40, 'Las cadenas caen y el cofre se abre sobre un lecho de monedas antiguas, todavía brillantes.', [gold(G.medium)]),
      v('consumible', 20, 'Dentro solo hay un frasco bien sellado, protegido con más celo que cualquier tesoro.', [consumable()]),
      v('trampa', 20, 'El mecanismo se dispara antes de que la cerradura ceda. Las cadenas se tensan y te azotan con violencia.', [hurt(.15)]),
    ] }),
    o('desmontar', 'Desmontar el mecanismo', 'Con paciencia separas los engranajes uno a uno. El cofre sigue cerrado, pero en el corazón del mecanismo encuentras dos fragmentos minerales que lo alimentaban.', [esc(2)]),
    leave('abandonar', 'Abandonar el cofre', 'Dejas las cadenas en paz. Hay cosas en las Catacumbas que es mejor no liberar.'),
  ]),
  individual({ id: 'EVC.005', rarity: 'common', title: 'El círculo de sangre',
    intro: 'Un círculo trazado con sangre seca rodea el suelo de la cámara. Las inscripciones de su borde laten con una luz rojiza y prometen poder a quien complete el ritual con la suya propia.' }, [
    o('ritual', 'Completar el ritual', 'Te haces un corte en la palma y dejas caer la sangre en el centro. El círculo la bebe con avidez y un calor feroz te recorre los brazos.', [hurt(.1), temp('power', 2, 2)]),
    o('absorber', 'Absorber la energía residual', 'No alimentas el círculo; te limitas a acercar las manos al resplandor que queda. Una película tibia se queda adherida a tu piel como una armadura invisible.', [temp('shield', 5, 1)]),
    leave('abandonar', 'Abandonar el círculo', 'Rodeas el círculo sin pisarlo. Las inscripciones se apagan lentamente, decepcionadas.'),
  ]),
  individual({ id: 'EVC.006', rarity: 'common', title: 'El ídolo susurrante',
    intro: 'Sobre un altar diminuto, un ídolo de piedra negra murmura en una lengua que casi entiendes. Cuanto más te acercas, más claras se vuelven sus palabras y más te cuesta pensar en otra cosa.' }, [
    o('recoger', 'Recoger el ídolo', 'Guardas el ídolo y sus susurros se convierten en un zumbido constante tras tus ojos. Te ofrece poder, pero también te roba la calma al comienzo de cada lucha.', [relic('common'), temp('ap1', -1, 3)]),
    o('destruir', 'Destruirlo', 'Golpeas el ídolo contra el altar. Se parte con un chillido que te perfora los oídos y te hace sangrar la nariz.', [hurt(.05)]),
    leave('ignorar', 'Ignorarlo', 'Te tapas los oídos y sigues adelante. Los susurros te acompañan unos pasos y luego, ofendidos, se callan.'),
  ]),
  individual({ id: 'EVC.007', rarity: 'common', title: 'El aprendiz extraviado',
    intro: 'Un joven aprendiz, con la túnica rasgada y los ojos enrojecidos, se aferra a un cuaderno vacío. Lleva días perdido buscando a su maestro y te suplica cualquier conocimiento que le ayude a sobrevivir.' }, [
    o('compartir', 'Compartir conocimientos', 'Le enseñas lo que has aprendido en estas galerías. Al explicarlo en voz alta, descubres matices de tu propia técnica que nunca habías advertido.', [upRandom()],
      { problem: (_r, h) => learnedOf(h).length < 2 ? 'requisito' : undefined }),
    o('intercambiar', 'Intercambiar materiales', 'El aprendiz acepta tus fragmentos con manos temblorosas y, a cambio, te entrega una runa que su maestro le confió.', [esc(-2), rune('common')]),
    leave('despedirse', 'Despedirse', 'Le indicas una dirección cualquiera y le deseas suerte. Ninguno de los dos cree que vaya a necesitarla.'),
  ]),
  group({ id: 'EVC.008', rarity: 'common', title: 'El puente derrumbado',
    intro: 'Un puente de piedra cruza un abismo cuyo fondo no alcanza la luz. Faltan losas y las que quedan crujen bajo el polvo. Abajo, entre la oscuridad, algo se mueve sobre los escombros de otros que no lo lograron.' }, [
    s('cruzar', 'Cruzar el puente', '', [], { outcomes: [
      sv('oro', 75, 'Avanzáis losa a losa conteniendo la respiración. Al otro lado, junto a un cadáver que no tuvo vuestra suerte, encontráis una bolsa de monedas.', [gold(G.medium)]),
      sv('caida', 25, 'Una losa se desprende bajo vuestros pies. Lográis aferraros al borde, pero el golpe contra la piedra os deja magullados.', [hurt(.1)]),
    ] }),
    s('descender', 'Descender', 'Bajáis por las ruinas del puente hacia la oscuridad. Lo que se movía entre los escombros también os ha visto.', [],
      { fight: fight('combat', [relic('common')]) }),
    s('rodear', 'Buscar una ruta alternativa', 'Rodeáis el abismo por una cornisa estrecha y afilada. Llegáis al otro lado con las manos y las rodillas en carne viva.', [hurt(.05)]),
  ]),
  individual({ id: 'EVC.009', rarity: 'common', title: 'La anciana de los hilos',
    intro: 'Una anciana teje sentada sobre un ataúd, sin dejar de mover las agujas. Sostiene tres hilos —rojo, azul y dorado— y te ofrece uno sin levantar la vista. «Cada hilo ata un destino», dice. «Elige con cuidado».' }, [
    o('rojo', 'Elegir el hilo rojo', 'La anciana anuda el hilo rojo a tu muñeca. «Cuando la sangre te abandone, tirará de ti», murmura.', [{ kind: 'trigger', id: 'thread' }]),
    o('azul', 'Elegir el hilo azul', 'El hilo azul se disuelve en tu piel como agua fría. «Despertarás antes que tus enemigos», promete la anciana.', [temp('ap1', 1, 1)]),
    o('dorado', 'Elegir el hilo dorado', 'El hilo dorado se enrosca en tu bolsa. «La próxima sangre que derrames pagará mejor», sonríe la anciana.', [temp('goldPct', .25, 1)]),
    leave('rechazar', 'Rechazar los hilos', 'La anciana se encoge de hombros y sigue tejiendo. Al alejarte, oyes el chasquido de unas tijeras.'),
  ]),
  individual({ id: 'EVC.010', rarity: 'common', title: 'La colonia de hongos',
    intro: 'Una colonia de hongos rojos y azules cubre el pasadizo de pared a pared. Sus esporas flotan inmóviles en el aire, brillando débilmente, como si esperaran a que alguien se atreviera a respirarlas.' }, [
    o('rojo', 'Consumir un hongo rojo', 'El hongo sabe a hierro y a tierra. Durante un instante tu corazón late con una fuerza desconocida, y esa fuerza se queda.', [stat('hp', 3)]),
    o('azul', 'Consumir un hongo azul', 'Una frescura dulce cierra tus heridas, pero tus piernas responden con una lentitud extraña que tardará en pasar.', [heal(.2), temp('mp1', -1, 1)]),
    o('agua', 'Utilizar agua para neutralizar las esporas', 'Mojas un trapo y lo agitas ante ti. Las esporas caen al suelo, apagadas, y el paso queda despejado sin más contratiempos.'),
    o('atravesar', 'Atravesar la colonia', 'Avanzas a ciegas entre las esporas. Te queman los pulmones y la piel hasta que alcanzas el aire limpio al otro lado.', [hurt(.1)]),
  ]),
  individual({ id: 'EVC.011', rarity: 'common', title: 'El sepulturero ciego',
    intro: 'Un sepulturero de ojos lechosos barre el polvo de las tumbas con una escoba gastada. No puede verte, pero inclina la cabeza hacia tus pasos: «Hay demasiados muertos y muy pocas manos», se lamenta.' }, [
    o('ayudar', 'Ayudarlo a limpiar', 'Trabajáis en silencio entre las lápidas. Al terminar, el anciano te entrega dos fragmentos que encontró bajo las losas: «Los muertos pagan a quien los respeta».', [esc(2), altruist]),
    o('oro', 'Ofrecerle oro', 'El sepulturero palpa las monedas, asiente y saca de su delantal una runa envuelta en un pañuelo.', [gold(-P.offering), rune('common')]),
    o('registrar', 'Registrar su bolsa', 'En cuanto tus dedos rozan la bolsa, el anciano te golpea con el mango de la escoba con una precisión impropia de un ciego.', [hurt(.1)]),
    leave('marcharse', 'Marcharse', 'Te despides en voz baja. El sepulturero sigue barriendo, como si nunca hubieras estado allí.'),
  ]),
  individual({ id: 'EVC.012', rarity: 'common', title: 'El sarcófago vacío',
    intro: 'Un sarcófago abierto descansa en el centro de la cripta. No contiene ningún cuerpo, pero sus inscripciones cambian cada vez que parpadeas, y en el fondo distingues el contorno de un compartimento oculto.' }, [
    o('examinar', 'Examinar el compartimento', '', [], { outcomes: [
      v('oro', 60, 'El compartimento guarda las ofrendas que nadie llegó a reclamar: un puñado de monedas antiguas.', [gold(G.medium)]),
      v('reliquia', 25, 'Dentro descansa una reliquia envuelta en vendas. Quizá el sarcófago no esperaba un cuerpo, sino a un portador.', [relic('common')]),
      v('trampa', 15, 'Al abrir el compartimento, la tapa del sarcófago se cierra de golpe sobre tu brazo.', [hurt(.15)]),
    ] }),
    o('runa', 'Acercar una runa a las inscripciones', 'Las inscripciones se arremolinan alrededor de la runa y reescriben su forma. Cuando la retiras, ya no es la misma.', [],
      { pick: { from: 'rune', rarity: 'common', count: 1, transform: 'common' } }),
    o('cerrar', 'Cerrar el sarcófago', 'Deslizas la tapa hasta cerrarlo. Las inscripciones se detienen y una calma inesperada te alivia el cansancio.', [heal(.05)]),
  ]),
  individual({ id: 'EVC.013', rarity: 'common', title: 'La última guardia',
    intro: 'Un guardián muerto permanece en pie ante una puerta sellada, sostenido por su lanza y su armadura. Su cuerpo se ha convertido en polvo, pero su juramento sigue grabado en el escudo que aún protege.' }, [
    o('inclinarse', 'Inclinarse ante el guardián', 'Inclinas la cabeza ante el guardián. Por un instante, su escudo parece alzarse para cubrirte también a ti.', [temp('shield', 5, 2), respect]),
    o('insignia', 'Arrancarle la insignia', 'Arrancas la insignia de su pecho. La lanza cae sobre ti como si el muerto aún defendiera su honor.', [gold(G.medium), hurt(.1)]),
    o('juramento', 'Recitar su juramento', 'Lees en voz alta las palabras grabadas en el escudo. Cuando terminas, sientes su peso sobre tus hombros como una coraza.', [temp('armor', 1, 1)]),
  ]),
  group({ id: 'EVC.014', rarity: 'common', title: 'Las campanas del osario',
    intro: 'Cientos de campanas cuelgan del techo entre cuerdas de tendón y huesos ensartados. Un entramado de alambres recorre el suelo, listo para hacerlas sonar ante el menor paso en falso.' }, [
    s('silencio', 'Avanzar silenciosamente', '', [], { outcomes: [
      sv('silencio', 80, 'Avanzáis conteniendo el aliento. Ninguna campana suena, y el osario queda atrás tan mudo como lo encontrasteis.'),
      sv('alarma', 20, 'Un alambre cede bajo una bota. Una sola campana tañe, y desde las sombras responden pasos que se acercan.', [], fight('combat', [], { normal: true })),
    ] }),
    s('cortar', 'Cortar los alambres', 'Cortáis el entramado con cuidado. Entre los alambres encontráis fragmentos que alimentaban el mecanismo.', [esc(1)]),
    s('campanas', 'Hacer sonar las campanas', 'Tiráis de todas las cuerdas a la vez. El osario entero estalla en un clamor y los guardianes acuden a la llamada.', [],
      { fight: fight('combat', [rune('common')]) }),
  ]),
  individual({ id: 'EVC.015', rarity: 'common', title: 'El devorador de recuerdos',
    intro: 'Una silueta sin forma flota sobre un montón de cráneos vacíos. Se alimenta de recuerdos, de técnicas aprendidas y de nombres olvidados. Te observa con hambre, pero también con una extraña curiosidad.' }, [
    o('sacrificar', 'Sacrificar un recuerdo', 'Le ofreces uno de tus conocimientos. La entidad lo devora con un suspiro y deja en su lugar el eco de otra técnica que perteneció a alguien más.', [{ kind: 'swap', choices: 2 }]),
    o('explorar', 'Permitir que explore la mente', '', [], { outcomes: [
      v('lucidez', 60, 'La entidad hurga en tu memoria y, al marcharse, deja ordenado lo que antes estaba disperso.', [upRandom()]),
      v('vacio', 40, 'La entidad se lleva más de lo que debía. Durante un tiempo, tu mente tardará en despertar.', [temp('ap1', -2, 1)]),
    ] }),
    leave('rechazar', 'Rechazar la entidad', 'Cierras tu mente y la entidad retrocede, hambrienta, hacia los cráneos vacíos.'),
  ]),
  individual({ id: 'EVC.016', rarity: 'common', title: 'El altar de los desposeídos',
    intro: 'Decenas de manos de piedra emergen del altar, con las palmas abiertas hacia arriba. Algunas sostienen objetos; otras, gotas secas de sangre. Todas esperan una ofrenda.' }, [
    o('reliquia', 'Sacrificar una reliquia común', '', [], { pick: { from: 'relic', rarity: 'common', count: 1 }, outcomes: [
      v('comun', 70, 'Las manos se cierran sobre tu ofrenda y, al abrirse de nuevo, sostienen otra muy distinta.', [relic('common')]),
      v('rara', 30, 'Las manos tiemblan, satisfechas. Lo que te devuelven vale mucho más de lo que entregaste.', [relic('rare')]),
    ] }),
    o('sangre', 'Ofrecer sangre', 'Dejas correr tu sangre sobre las palmas de piedra. Las manos la absorben y, a cambio, tu cuerpo se endurece.', [hurt(.15), stat('hp', 5)]),
    o('examinar', 'Examinar las manos', 'Entre los dedos de piedra encuentras un fragmento mineral olvidado por algún peregrino.', [esc(1)]),
    leave('marcharse', 'Marcharse', 'Te alejas del altar. Las manos siguen abiertas, esperando a otro desposeído.'),
  ]),
  individual({ id: 'EVC.017', rarity: 'common', title: 'La cerradura imposible',
    intro: 'Una puerta de bronce sin bisagras ni pomo bloquea el paso. Su superficie es un mecanismo rúnico de anillos concéntricos que giran por su cuenta, formando patrones que parecen imposibles de resolver.' }, [
    o('forzar', 'Forzar la puerta', '', [], { outcomes: [
      v('oro', 50, 'La puerta cede con un estruendo. Detrás, un pequeño tesoro aguarda a quien tuviera la fuerza suficiente.', [gold(G.medium)]),
      v('descarga', 50, 'Los anillos rúnicos se encienden y una descarga te lanza contra la pared.', [hurt(.15)]),
    ] }),
    o('patron', 'Reconstruir el patrón', 'Reconoces la geometría de los anillos y la completas trazo a trazo. La puerta se abre y te entrega su núcleo rúnico.', [rune('rare')], only(['arquitecto'])),
    o('grietas', 'Examinar las grietas', 'En las grietas del bronce se han acumulado fragmentos minerales desprendidos del mecanismo.', [esc(2)]),
    leave('marcharse', 'Marcharse', 'Dejas la puerta con sus anillos girando, resolviendo eternamente su propio enigma.'),
  ]),
  individual({ id: 'EVC.018', rarity: 'common', title: 'La promesa del difunto',
    intro: 'Un espíritu pálido flota junto a un nicho vacío. Sostiene un medallón que todavía brilla y te suplica que lo devuelvas al lugar donde descansa su cuerpo. Solo así podrá encontrar la paz.' }, [
    o('aceptar', 'Aceptar su medallón', 'El espíritu deposita el medallón en tu mano. Está frío como el agua de una fuente profunda. «Mi cuerpo aguarda más adelante», susurra antes de desvanecerse.', [], {
      startsChain: { hint: 'El medallón del difunto sigue brillando. Su cuerpo aguarda en algún lugar más adelante.', lostText: 'El medallón pierde su brillo. El espíritu nunca encontrará descanso.' } }),
    o('exigir', 'Exigir una recompensa inmediata', 'El espíritu te mira con tristeza y deja caer unas monedas antes de desaparecer para siempre.', [gold(G.small)]),
    leave('ignorar', 'Ignorarlo', 'Pasas de largo. A tu espalda, el espíritu vuelve a flotar en silencio junto al nicho vacío.'),
  ]),
  individual({ id: 'EVC.018.B', rarity: 'common', title: 'El último descanso',
    intro: 'Un sarcófago sencillo, con un hueco en la tapa del tamaño exacto del medallón, aguarda al final de una galería olvidada. El medallón tiembla en tu mano, como si reconociera su hogar.' }, [
    o('depositar', 'Depositar el medallón', 'El medallón encaja en la tapa con un chasquido. Una luz cálida se eleva desde el sarcófago y, al apagarse, deja a tus pies el agradecimiento del difunto.', [relic('rare'), respect]),
    o('abrir', 'Abrir el sarcófago', 'Apartas la tapa y saqueas los bienes del difunto. Un frío espantoso te atraviesa el pecho: el espíritu no perdona.', [gold(G.large), hurt(.2)]),
    o('conservar', 'Conservar el medallón', 'Decides quedarte el medallón. Al apagarse su luz, se resquebraja y deja caer dos fragmentos minerales.', [esc(2)]),
  ]),
  individual({ id: 'EVC.019', rarity: 'common', title: 'El prestamista de huesos',
    intro: 'Tras una mesa de fémures, un prestamista sin rostro hojea un libro de cuentas encuadernado en piel. Sus deudores firman con sangre y pagan con lo que sea. «¿Necesitas algo?», pregunta con voz de pergamino.' }, [
    o('prestamo', 'Solicitar un préstamo', 'El prestamista empuja una bolsa de monedas sobre la mesa y anota tu nombre. «Te cobraré de tus próximas victorias», advierte.',
      [gold(L.loan), temp('goldHold', L.hold, L.fights)]),
    o('vitalidad', 'Vender parte de la vitalidad', 'El prestamista extiende la mano y sientes cómo algo se desprende de ti. A cambio, deja caer un puñado de monedas.', [stat('hp', -3), gold(L.vitality)]),
    o('libro', 'Examinar el libro', 'Entre las páginas del libro encuentras un fragmento mineral usado como marcapáginas.', [esc(1)]),
    leave('rechazar', 'Rechazar el trato', 'El prestamista cierra el libro con un golpe seco. «Volverás», dice. «Todos vuelven».'),
  ]),
  group({ id: 'EVC.020', rarity: 'common', title: 'La respiración de las Catacumbas',
    intro: 'Las galerías se contraen y se expanden con un ritmo lento y profundo, como los pulmones de una bestia dormida. Una corriente sobrenatural empuja polvo y huesos hacia vosotros.' }, [
    s('refugio', 'Buscar refugio', 'Os acurrucáis en un nicho hasta que la corriente amaina. Salís entumecidos, con las piernas pesadas.', [temp('mp1', -1, 1)]),
    s('contra', 'Avanzar contra la corriente', 'Avanzáis con la cabeza gacha mientras la corriente os desgarra la piel. Al otro lado, el viento ha acumulado fragmentos minerales.', [hurt(.1), esc(3)]),
    s('abrazar', 'Abrazar la corriente', '', [], { outcomes: [
      sv('aliento', 50, 'Os dejáis llevar por el aliento de las Catacumbas. La corriente os llena los pulmones de una energía extraña.', [temp('ap1', 1, 2)]),
      sv('golpe', 50, 'La corriente os arrastra contra las paredes como a muñecos de trapo.', [hurt(.15)]),
    ] }),
  ]),
  individual({ id: 'EVC.021', rarity: 'common', title: 'El mercader de los difuntos',
    intro: 'Un mercader de rostro tapado extiende su mercancía sobre un sudario: objetos envueltos, runas sin dueño y baratijas que todavía conservan el calor de sus antiguos propietarios.' }, [
    o('vender', 'Vender una reliquia común', 'El mercader examina tu reliquia, asiente y paga sin regatear.', [gold(P.sellCommon)], { pick: { from: 'relic', rarity: 'common', count: 1 } }),
    o('runa', 'Entregar 3 escofinas', 'El mercader pesa los fragmentos en la palma y te entrega una runa a cambio.', [esc(-3), rune('common')]),
    o('envuelto', 'Comprar un objeto envuelto', '', [], { base: [gold(-P.wrapped)], outcomes: [
      v('reliquia', 70, 'Al desenvolverlo descubres una reliquia que aún conserva el calor de su antiguo dueño.', [relic('common')]),
      v('vacio', 30, 'Dentro del sudario no hay más que polvo. El mercader ya no está cuando levantas la vista.'),
    ] }),
    leave('rechazar', 'Rechazar sus ofertas', 'El mercader recoge su sudario sin decir palabra y se pierde entre las tumbas.'),
  ]),
  individual({ id: 'EVC.022', rarity: 'common', title: 'El prisionero de la cripta',
    intro: 'Un prisionero encadenado a la pared levanta la cabeza al oírte. Lleva tanto tiempo allí que sus cadenas se han fundido con la piedra. «Sácame de aquí», suplica. «Te recompensaré».' }, [
    o('romper', 'Romper las cadenas', '', [], { outcomes: [
      v('libre', 75, 'Las cadenas ceden. El prisionero llora de alivio, cura tus heridas con una oración antigua y te entrega lo único que conservaba.', [heal(.15), consumable(), altruist]),
      v('trampa', 25, 'Al romper las cadenas, los grilletes vacíos se cierran sobre ti con una fuerza imposible.', [hurt(.15)]),
    ] }),
    o('mecanismo', 'Manipular el mecanismo', 'Reconoces el diseño de la prisión y la abres con un solo gesto. Dentro del mecanismo, alguien escondió una reliquia.', [relic('common')], only(['carcelero'])),
    o('exigir', 'Exigir sus pertenencias', 'El prisionero te entrega las monedas que escondía. No vuelve a mirarte.', [gold(G.medium)]),
    leave('marcharse', 'Marcharse', 'Te alejas. Los gritos del prisionero te persiguen por la galería.'),
  ]),
  individual({ id: 'EVC.023', rarity: 'common', title: 'La tumba sin nombre',
    intro: 'Una tumba sin nombre ni fecha. Sobre la losa, alguien dejó una vela sin encender y un pergamino enrollado. Es la única tumba de la galería que no está cubierta de polvo.' }, [
    o('vela', 'Encender la vela', 'La llama prende y una calidez suave te envuelve. Por un instante, alguien a quien nadie recuerda vela por ti.', [heal(.1), temp('shield', 5, 1)]),
    o('pergamino', 'Abrir el pergamino', 'El pergamino contiene anotaciones de combate escritas con una letra minuciosa. Aprendes de un maestro sin nombre.', [upRandom()]),
    o('nombre', 'Grabar un nombre', '', [], { outcomes: [
      v('aceptado', 50, 'Grabas un nombre en la losa y la tumba lo acepta. Algo del difunto pasa a formar parte de ti.', [stat('hp', 4)]),
      v('rechazado', 50, 'La piedra rechaza el nombre y se lleva algo tuyo a cambio.', [stat('hp', -2)]),
    ] }),
    leave('silencio', 'Respetar el silencio', 'Te quedas un momento en silencio ante la tumba y sigues tu camino.'),
  ]),
  individual({ id: 'EVC.024', rarity: 'common', title: 'La armería sepultada',
    intro: 'Una antigua armería quedó sepultada bajo un derrumbe. Entre el polvo distingues un martillo de guerra que aún irradia furia, cajas de munición arcana y un armario cerrado con cadenas.' }, [
    o('martillo', 'Absorber el poder del martillo', 'Empuñas el martillo y su furia salta a tus brazos. El arma se desmorona, pero su ira se queda contigo.', [temp('power', 2, 3)], only(['barbaro'])),
    o('municion', 'Examinar la munición arcana', 'Desmontas la munición y estudias sus cargas. Ahora entiendes cómo mejorar tus propios disparos.', [upChoose()], only(['pistolero'])),
    o('fragmentos', 'Recoger los fragmentos', 'Entre los escombros recoges fragmentos minerales de las armas destruidas.', [esc(3)]),
    o('armario', 'Forzar el armario', '', [], { outcomes: [
      v('reliquia', 65, 'El armario se abre y, entre armas oxidadas, encuentras una reliquia intacta.', [relic('common')]),
      v('derrumbe', 35, 'Al forzar las cadenas, parte del techo se derrumba sobre ti.', [hurt(.15)]),
    ] }),
  ]),
  group({ id: 'EVC.025', rarity: 'common', title: 'El banquete de los muertos',
    intro: 'Una larga mesa funeraria está servida para un banquete. Los comensales son esqueletos sentados en silencio, con copas llenas ante ellos. Hay sillas vacías, y parecen esperaros.' }, [
    s('comer', 'Sentarse a comer', '', [], { outcomes: [
      sv('festin', 60, 'La comida sabe a hogar y a días olvidados. Os levantáis de la mesa con fuerzas renovadas.', [heal(.25)]),
      sv('veneno', 40, 'La comida se convierte en ceniza en vuestras bocas. El banquete era para los muertos.', [hurt(.1), temp('ap1', -1, 1)]),
    ] }),
    s('brindar', 'Brindar sin comer', 'Alzáis las copas sin beber. Los esqueletos responden al brindis y os dejan un regalo junto al plato.', [consumable()]),
    s('robar', 'Robar las ofrendas', 'Al tocar las ofrendas, los comensales se levantan de sus sillas.', [], { fight: fight('combat', [relic('common')]) }),
    s('marcharse', 'Marcharse', 'Os marcháis sin ocupar las sillas vacías. Los comensales siguen esperando.'),
  ]),
  individual({ id: 'EVC.026', rarity: 'common', title: 'Los tres custodios',
    intro: 'Tres estatuas custodian una cámara: una sostiene una espada, otra un libro y la última una copa. Sobre ellas, una inscripción reza: «La fuerza destruye, el conocimiento perdura, pero únicamente la misericordia concede descanso».' }, [
    o('espada', 'Activar la estatua de la espada', 'La espada desciende y una onda de energía te golpea en el pecho. La fuerza solo sabe destruir.', [hurt(.1)]),
    o('libro', 'Activar la estatua del libro', 'Las páginas del libro de piedra se abren y te revelan un conocimiento que perdura.', [upRandom()]),
    o('copa', 'Activar la estatua de la copa', 'La copa se inclina y vierte sobre ti un agua cálida. La misericordia concede descanso, y también un presente.', [relic('common'), heal(.1)]),
    leave('marcharse', 'Marcharse', 'Dejas a los custodios en su vigilia eterna.'),
  ]),
  individual({ id: 'EVC.027', rarity: 'common', title: 'El mural de las almas',
    intro: 'Un mural funerario cubre toda la pared. Sus figuras sufren, se retuercen y extienden las manos hacia ti. Entre ellas acechan sombras inquietas, y en el centro aguarda una figura sin rostro.' }, [
    // PENDIENTE: ninguno de los ocho héroes es inequívocamente sanador; provisionalmente, el Carcelero (Redención espiritual).
    o('aliviar', 'Aliviar el sufrimiento', 'Posas la mano sobre las figuras y su dolor se calma. Su gratitud fluye hacia ti como un bálsamo.', [heal(.25), stat('hp', 3)], only(['carcelero'])),
    o('sombras', 'Entrar en contacto con las sombras', 'Las sombras reconocen a alguien que conoce su lenguaje. Te entregan un fragmento de su poder.', [rune('rare')], only(['acechador', 'carcelero'])),
    o('figura', 'Tocar la figura sin rostro', '', [], { problem: (_r, h) => learnablePool(h).length ? undefined : 'hechizos', outcomes: [
      v('rostro', 60, 'La figura toma tu rostro durante un instante y te muestra una técnica que nunca habías imaginado.', [learn()]),
      v('vacio', 40, 'La figura te arrebata algo y te deja una herida que no sangra.', [hurt(.15)]),
    ] }),
    o('fragmentos', 'Recoger fragmentos', 'Del mural se desprenden fragmentos minerales cargados de recuerdos ajenos.', [esc(2)]),
  ]),
  group({ id: 'EVC.028', rarity: 'common', title: 'El último cartógrafo',
    intro: 'El esqueleto de un cartógrafo sostiene todavía un mapa incompleto. En el margen, con letra temblorosa, advierte de una cámara oculta que nunca llegó a señalar.' }, [
    s('mapa', 'Recoger el mapa', 'Desplegáis el mapa con cuidado. Un símbolo extraño marca un lugar más adelante, en una galería que aún no habéis pisado.', [], {
      startsChain: { hint: 'El mapa del cartógrafo señala una cámara oculta más adelante.', lostText: 'Las anotaciones del cartógrafo permanecen incompletas para siempre.' } }),
    s('registrar', 'Registrar sus pertenencias', 'Entre las ropas del cartógrafo encontráis monedas y un fragmento mineral.', [gold(G.small), esc(1)]),
    s('enterrar', 'Enterrar sus restos', 'Dais sepultura al cartógrafo. Una paz inesperada os acompaña hacia el siguiente combate.', [temp('shield', 5, 1), respect]),
  ]),
  group({ id: 'EVC.028.B', rarity: 'common', title: 'La cámara inexistente',
    intro: 'Siguiendo el símbolo del mapa, encontráis una pared que suena hueca. Detrás aguarda una cámara que ningún mapa recoge: cofres polvorientos y un sarcófago sellado en el centro.' }, [
    s('cofres', 'Examinar los cofres', 'Los cofres guardan los hallazgos que el cartógrafo nunca llegó a reclamar.', [relic('common'), esc(2)]),
    s('sarcofago', 'Abrir el sarcófago', 'El sello se rompe y su guardián se levanta para defenderlo.', [], { fight: fight('combat', [relic('rare')]) }),
    s('documentar', 'Documentar el descubrimiento', 'Completáis el mapa del cartógrafo. Al hacerlo, comprendéis mejor vuestras propias técnicas.', [upRandom()]),
  ]),
  individual({ id: 'EVC.029', rarity: 'common', title: 'El tribunal de los muertos',
    intro: 'Cinco jueces espectrales enmascarados te rodean. «Las Catacumbas recuerdan cada paso», proclaman al unísono. «Cada mano tendida y cada tumba profanada. Ahora, responde».' }, [
    o('defender', 'Defender las propias acciones', 'Defiendes tus actos, pero los jueces no encuentran en ellos nada digno de recompensa. Te despiden en silencio.', [], {
      marked: { result: 'Los jueces deliberan en silencio. Las Catacumbas recuerdan tu compasión, y el tribunal te concede su favor.', effects: [relic('common')] } }),
    o('admitir', 'Admitir las faltas', 'Confiesas tus errores ante los jueces. Uno de ellos alza la mano y la carga que llevabas se disuelve.', [{ kind: 'cleanse' }]),
    o('compensar', 'Ofrecer una compensación', 'Entregas fragmentos a los jueces. Aceptan la ofrenda y te devuelven parte de tu vigor.', [esc(-2), heal(.2)]),
    o('rechazar', 'Rechazar el juicio', 'Desafías al tribunal. Los jueces se desvanecen, pero su condena te pesará al comienzo de tu próximo combate.', [temp('ap1', -1, 1)]),
  ]),
  mixed({ id: 'EVC.030', rarity: 'common', title: 'El sello de los condenados',
    intro: 'Una puerta de piedra se cierra a vuestras espaldas. En su sello hay una inscripción: «Una sola alma puede cargar con el sufrimiento de muchas». El sello exige un sacrificio para volver a abrirse.' }, [
    { ...s('compartir', 'Compartir la carga', 'Ponéis todos las manos sobre el sello y el dolor se reparte entre vosotros. La puerta se abre.', [hurt(.1)]) },
    { ...s('voluntario', 'Ofrecerse voluntariamente', 'Un alma da un paso al frente y carga sola con el tributo. El sello la marca y la fortalece. La puerta se abre y los demás pasan sin daño.'),
      contribution: { label: 'Ofrecerme voluntario', cost: { gold: 0 }, single: true }, volunteer: { fx: [hurt(.2), stat('hp', 10)] } },
    { ...s('destruir', 'Destruir el sello', '', [], { outcomes: [
      sv('libres', 60, 'El sello estalla y su energía os envuelve como una armadura.', [temp('shield', 10, 1)]),
      sv('castigo', 40, 'El sello se rompe, pero libera el sufrimiento que contenía sobre todos vosotros.', [hurt(.15)]),
    ] }) },
    { ...s('alimentar', 'Alimentar el sello con fragmentos', 'Entregáis fragmentos al sello y la puerta se abre sin exigir sangre.', [esc(-2)]) },
  ]),
];
