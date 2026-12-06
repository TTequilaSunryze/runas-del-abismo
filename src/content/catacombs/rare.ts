/** VS.MAP.02.06 · Acontecimientos raros de las Catacumbas (EVR.001–EVR.015 y sus continuaciones). */
import type { NarrativeEvent } from '../narrativeEvents';
import { addLink, groupHasMark, linkCandidates, makeTreasure, reveal, revealable, treasureCandidates } from '../../game/eventEffects';
import {
  G, esc, fight, gold, group, heal, healFull, hurt, individual, leave, learn, mixed, o, relic, rune, s, stat, sv, temp, upChoose, v,
} from './kit';
import type { Fx } from '../../game/eventEffects';

const goldHalf: Fx = { kind: 'goldHalf' };

export const CATACOMB_RARE: NarrativeEvent[] = [
  individual({ id: 'EVR.001', rarity: 'rare', title: 'El corazón de piedra',
    intro: 'En el centro de una caverna late un corazón de mineral del tamaño de un escudo. Cada latido hace temblar las paredes y desprende una luz sorda que parece llamarte por tu nombre.' }, [
    o('fusionarse', 'Fusionarse con el corazón', 'Apoyas el pecho contra el mineral y sus latidos se sincronizan con los tuyos. Tu carne se endurece como la roca, y como la roca, se vuelve más pesada.', [stat('hp', 15), stat('armor', 2), stat('mp', -1)]),
    o('extraer', 'Extraer su energía', 'Hundes las manos en las grietas del corazón y bebes su luz. Tus heridas se cierran y tu cuerpo guarda parte de esa fuerza.', [heal(.5), stat('hp', 5)]),
    o('destruir', 'Destruirlo', 'Golpeas el corazón hasta que se parte. La explosión te desgarra, pero entre los fragmentos encuentras su núcleo intacto.', [relic('rare'), hurt(.2)]),
    leave('marcharse', 'Marcharse', 'Te alejas. Los latidos te acompañan durante varias galerías antes de perderse.'),
  ]),
  individual({ id: 'EVR.002', rarity: 'rare', title: 'El escriba de los destinos',
    intro: 'Un escriba sin ojos escribe sin cesar en un libro infinito. Cada línea altera un destino, cada borrón borra un recuerdo. Levanta la pluma y te ofrece una página en blanco.' }, [
    o('reescribir', 'Reescribir un conocimiento', 'El escriba tacha una de tus técnicas y escribe otra en su lugar, con la misma maestría que la anterior.', [{ kind: 'swap', choices: 3, keep: true }]),
    o('futuro', 'Consultar el futuro', 'El escriba pasa varias páginas y te muestra lo que aguarda en las galerías que aún no has pisado.', [{ kind: 'reveal', n: 2 }]),
    o('recuerdos', 'Entregar recuerdos', 'Le dictas uno de tus conocimientos y el escriba lo arranca de tu mente. A cambio, perfecciona otros dos.', [upChoose(2)], { pick: { from: 'spell', count: 1 } }),
    leave('marcharse', 'Marcharse', 'El escriba vuelve a su libro. Tu nombre aparece en la página siguiente, aunque no llegas a leer qué dice.'),
  ]),
  group({ id: 'EVR.003', rarity: 'rare', title: 'La legión arrodillada',
    intro: 'Cientos de esqueletos permanecen arrodillados ante su comandante, que se alza sobre un trono de escudos. Al veros, el comandante golpea el suelo con su estandarte: la legión aguarda su orden.' }, [
    s('desafio', 'Aceptar el desafío', 'El comandante acepta vuestro desafío y su guardia se levanta para defenderlo.', [], { fight: fight('elite', [relic('rare'), rune('common')], { boss: 'comandante' }) }),
    s('honrar', 'Honrar a la legión', 'Os arrodilláis junto a la legión. El comandante os reconoce como iguales y sus escudos os protegerán.', [temp('shield', 10, 3)]),
    s('estandarte', 'Robar el estandarte', '', [], { outcomes: [
      sv('gloria', 35, 'Arrancáis el estandarte antes de que la legión reaccione. Su poder fluye hacia vuestras armas.', [stat('power', 1)]),
      sv('furia', 65, 'La legión se levanta al unísono antes de que alcancéis la salida. Os cogen desprevenidos.', [], fight('elite', [relic('rare')], { boss: 'comandante', ap1: -1 })),
    ] }),
    s('marcharse', 'Marcharse', 'Os retiráis en silencio. La legión no se levanta.'),
  ]),
  individual({ id: 'EVR.004', rarity: 'rare', title: 'El coleccionista de almas',
    intro: 'Una entidad envuelta en cadenas exhibe almas encerradas en frascos de cristal. Guerreros y magos golpean el vidrio desde dentro. «Puedo cederte una», ofrece. «Pero el alma siempre cobra su espacio».' }, [
    o('guerrero', 'Absorber el alma del guerrero', 'El alma del guerrero entra en ti con un rugido. Tus golpes serán más fuertes, aunque tu cuerpo ha cedido parte de su espacio.', [stat('power', 2), stat('hp', -10)]),
    o('mago', 'Absorber el alma del mago', 'El mago te susurra sus secretos al entrar en tu cuerpo, y deja en tus manos una runa que llevaba consigo.', [learn(3), rune('rare'), stat('hp', -8)]),
    o('liberar', 'Liberar las almas', '', [], { outcomes: [
      v('gratitud', 70, 'Rompes los frascos y las almas se elevan agradecidas. Antes de partir, te curan y te dejan un presente.', [relic('rare'), heal(.25)]),
      v('ira', 30, 'Las almas liberadas se lanzan contra el primer ser vivo que encuentran: tú.', [hurt(.25)]),
    ] }),
    leave('rechazar', 'Rechazar el trato', 'El coleccionista hace sonar sus cadenas y se desvanece con su colección.'),
  ]),
  group({ id: 'EVR.005', rarity: 'rare', title: 'El sepulcro de las dos coronas',
    intro: 'Dos coronas descansan sobre un sepulcro doble: una de hierro, áspera y oscura; otra de plata, fría y brillante. Las inscripciones hablan de dos hermanos que se disputaron un trono hasta la muerte, y más allá.' }, [
    s('hierro', 'Elegir la corona de hierro', 'Tomáis la corona de hierro. Pesa como una promesa de guerra, y su dueño os espera más adelante.', [], {
      startsChain: { hint: 'La corona de hierro aguarda su trono en algún lugar más adelante.', lostText: 'La corona se desintegra. La disputa de los hermanos continúa.' } }),
    s('plata', 'Elegir la corona de plata', 'Tomáis la corona de plata. Su brillo frío promete protección, y su dueño os espera más adelante.', [], {
      startsChain: { hint: 'La corona de plata aguarda su trono en algún lugar más adelante.', lostText: 'La corona se desintegra. La disputa de los hermanos continúa.' } }),
    s('destruir', 'Destruir ambas coronas', 'Fundís ambas coronas en una sola llamarada. La disputa termina aquí, pero la explosión os alcanza.', [rune('common'), hurt(.1)]),
    s('marcharse', 'Marcharse', 'Dejáis las coronas sobre el sepulcro. Que los hermanos sigan esperando.'),
  ]),
  group({ id: 'EVR.005.B', rarity: 'rare', title: 'El trono olvidado',
    intro: 'Un trono antiguo preside una sala en ruinas. A un lado, el espectro de un rey con armadura de hierro; al otro, el de su hermano vestido de plata. Ambos se vuelven hacia la corona que portáis.' }, [
    s('depositar', 'Depositar la corona', 'Colocáis la corona sobre el trono. El hermano que la reclamaba se sienta por fin, y su bendición desciende sobre vosotros.', [], {
      variant: { hierro: [stat('power', 2)], plata: [stat('hp', 10), stat('armor', 1)] } }),
    s('rechazar', 'Rechazar al rey', 'Os negáis a coronar a ningún hermano. Los dos espectros desenvainan contra vosotros.', [], { fight: fight('elite', [relic('rare')]) }),
    s('destruir', 'Destruir la corona', 'Partís la corona sobre el brazo del trono. Los espectros se desvanecen y dejan tras de sí fragmentos de su poder.', [esc(4)]),
  ]),
  individual({ id: 'EVR.006', rarity: 'rare', title: 'La biblioteca prohibida',
    intro: 'Estanterías infinitas se pierden en la oscuridad. Los grimorios están encadenados a los atriles y algunas páginas, negras como la noche, susurran conocimientos que nadie debería escuchar.' }, [
    o('grimorio', 'Abrir el grimorio encadenado', 'Rompes las cadenas del grimorio y lo hojeas con avidez. Dos de tus técnicas cobran una nueva profundidad.', [upChoose(2)]),
    o('paginas', 'Leer las páginas negras', 'Las páginas negras graban en tu mente una técnica completa, a cambio de una parte de tu vitalidad.', [learn(3, 1), stat('hp', -5)]),
    o('susurros', 'Escuchar los susurros', '', [], { outcomes: [
      v('revelacion', 65, 'Los susurros te revelan secretos que perfeccionan una de tus técnicas.', [upChoose(1, 2)]),
      v('locura', 35, 'Los susurros no se detienen. Durante varios combates, tu mente tardará en despertar.', [temp('ap1', -1, 3)]),
    ] }),
    o('quemar', 'Quemar los escritos', 'Prendes fuego a las páginas negras. Entre las cenizas brillan fragmentos minerales.', [esc(5)]),
    leave('marcharse', 'Marcharse', 'Abandonas la biblioteca antes de que los libros decidan leerte a ti.'),
  ]),
  individual({ id: 'EVR.007', rarity: 'rare', title: 'El pozo de las ofrendas',
    intro: 'Un pozo sin fondo exhala un aliento tibio. Sus bordes están cubiertos de monedas, reliquias y uñas arrancadas. Quien arroja algo dentro recibe a cambio; quien mete la mano, se arriesga a perderla.' }, [
    o('reliquia', 'Sacrificar una reliquia rara', '', [], { pick: { from: 'relic', rarity: 'rare', count: 1 }, outcomes: [
      v('rara', 90, 'El pozo engulle tu reliquia y te devuelve otra, igualmente valiosa.', [relic('rare')]),
      v('legendaria', 10, 'El pozo ruge de satisfacción. Lo que te devuelve brilla con un poder legendario.', [relic('legendary')]),
    ] }),
    o('oro', 'Entregar el 50% del oro actual', 'Viertes tus monedas en el pozo. A cambio, una fuerza tibia se instala en tu cuerpo.', [goldHalf, stat('hp', 12)]),
    o('esencia', 'Entregar parte de la esencia vital', 'Dejas caer en el pozo parte de tu vida. Lo que recibes a cambio te hará más rápido.', [stat('hp', -15), stat('ap', 1)]),
    o('mano', 'Introducir la mano en el pozo', '', [], { outcomes: [
      v('premio', 40, 'Tus dedos rozan algo sólido entre la oscuridad. Lo sacas: una reliquia rara.', [relic('rare')]),
      v('mordida', 60, 'Algo en el fondo del pozo te muerde la mano.', [hurt(.25)]),
    ] }),
    leave('marcharse', 'Marcharse', 'Te apartas del borde. El pozo sigue respirando a tus espaldas.'),
  ]),
  group({ id: 'EVR.008', rarity: 'rare', title: 'El verdugo arrepentido',
    intro: 'Un verdugo gigantesco se arrodilla entre los espectros de sus víctimas. Cada una le susurra su condena. Al veros, levanta la cabeza: «Juzgadme», suplica, «o dejad que siga cumpliendo mi oficio».' }, [
    s('perdonar', 'Perdonarlo', 'Le ofrecéis el perdón. El verdugo llora y su protección os acompañará durante largo tiempo.', [temp('armor', 1, 5)]),
    s('justicia', 'Impartir justicia', 'El verdugo empuña su hacha. «Que así sea», dice, y se alza contra vosotros.', [], { fight: fight('elite', [relic('rare')], { boss: 'verdugo' }) }),
    s('victimas', 'Liberar a las víctimas', 'Rompéis las cadenas espectrales. Las víctimas os curan y os entregan su gratitud antes de desvanecerse.', [heal(.3), rune('rare')],
      { problem: (run) => groupHasMark(run, 'altruista') ? undefined : 'requisito' }),
    s('hacha', 'Reclamar el poder de su hacha', 'El verdugo os cede su hacha. Su poder se adhiere a vuestras armas, igual que su culpa.', [stat('power', 2), temp('ap1', -1, 3)]),
  ]),
  individual({ id: 'EVR.009', rarity: 'rare', title: 'La forja de los condenados',
    intro: 'Una forja funeraria arde con un fuego verde que no da calor. Sobre el yunque, un martillo de hueso aguarda a quien quiera reforjar sus runas con la desesperación de los condenados.' }, [
    o('sacrificar', 'Sacrificar 2 runas comunes', 'Las dos runas se funden en el fuego verde y renacen como una sola, mucho más poderosa.', [rune('rare', 3)], { pick: { from: 'rune', rarity: 'common', count: 2 } }),
    o('transformar', 'Transformar una runa rara', 'El martillo de hueso golpea tu runa hasta darle una nueva forma.', [{ kind: 'runeLike', rarity: 'rare', choices: 2 }], { pick: { from: 'rune', rarity: 'rare', count: 1 } }),
    o('escofinas', 'Entregar 5 escofinas', 'La forja devora los fragmentos y escupe una runa incandescente.', [esc(-5), rune('rare')]),
    o('reliquia', 'Sacrificar una reliquia común', 'La reliquia se deshace en la forja y deja una lluvia de fragmentos.', [esc(6)], { pick: { from: 'relic', rarity: 'common', count: 1 } }),
    leave('marcharse', 'Marcharse', 'El fuego verde sigue ardiendo sin calor cuando te alejas.'),
  ]),
  group({ id: 'EVR.010', rarity: 'rare', title: 'El funeral interminable',
    intro: 'Una procesión de dolientes encapuchados recorre las galerías cargando un ataúd. No tienen rostro y no se detienen. Uno de ellos os tiende una vela negra sin mirar atrás.' }, [
    s('acompanar', 'Acompañar la procesión', 'Aceptáis la vela negra y camináis con los dolientes. La procesión os guiará hasta su destino, más adelante.', [], {
      startsChain: { hint: 'La vela negra sigue encendida. La procesión aguarda su último funeral.', lostText: 'La vela se apaga y la procesión desaparece entre las sombras.' } }),
    s('ataud', 'Abrir el ataúd', 'Al abrir el ataúd, los dolientes arrojan sus capuchas y se lanzan contra vosotros.', [], { fight: fight('combat', [relic('rare')], { extra: 1 }) }),
    s('ofrenda', 'Realizar una ofrenda', 'Dejáis fragmentos sobre el ataúd. Los dolientes inclinan la cabeza y su paso os alivia.', [esc(-2), heal(.3)]),
    s('marcharse', 'Marcharse', 'Os apartáis y dejáis pasar la procesión. Sus pasos se pierden en la oscuridad.'),
  ]),
  group({ id: 'EVR.010.B', rarity: 'rare', title: 'El último funeral',
    intro: 'La procesión se detiene ante una tumba abierta. Los dolientes dejan el ataúd en el borde y se vuelven hacia vosotros. La vela negra arde con más fuerza: el funeral espera vuestra decisión.' }, [
    s('ritual', 'Completar el ritual', 'Depositáis la vela en la tumba. El funeral termina por fin y los dolientes os bendicen antes de desvanecerse.', [heal(.5), stat('hp', 8)]),
    s('resucitar', 'Resucitar al difunto', 'El difunto abre los ojos y, en agradecimiento, os enseña lo que aprendió en vida.', [{ kind: 'learn', choices: 3, orUpgrade: true }]),
    s('interrumpir', 'Interrumpir el funeral', 'Arrojáis el ataúd a la tumba. Los dolientes os atacan con toda su furia.', [], { fight: fight('elite', [relic('rare'), rune('rare')], { extra: 1 }) }),
    s('vela', 'Consumir la vela', 'Absorbéis la llama de la vela negra. Se apaga y deja una lluvia de fragmentos.', [esc(6)]),
  ]),
  group({ id: 'EVR.011', rarity: 'rare', title: 'El arquitecto de las tumbas',
    intro: 'Un arquitecto espectral traza planos sobre las paredes con un dedo luminoso. Las galerías se mueven a su voluntad. «Estas Catacumbas son mi obra inacabada», dice. «Puedo cambiarla para vosotros».' }, [
    s('pasadizo', 'Abrir un pasadizo oculto', 'El arquitecto traza una línea en la pared y la piedra se aparta, dejando un nuevo pasadizo.', [], {
      problem: (run) => linkCandidates(run).length ? undefined : 'mapa', apply: (run) => { addLink(run); return 'El arquitecto traza una línea en la pared y la piedra se aparta, dejando un nuevo pasadizo.'; } }),
    s('camara', 'Reconstruir una cámara', 'El arquitecto redibuja una cámara más adelante. Donde esperaban enemigos, ahora aguarda otra cosa.', [], {
      problem: (run) => treasureCandidates(run).length ? undefined : 'mapa', apply: (run) => { makeTreasure(run); return `El arquitecto redibuja una cámara más adelante. Donde esperaban enemigos, ahora aguarda ${run.noTreasure === 1 ? 'una sala desconocida' : 'un tesoro'}.`; } }),
    s('planos', 'Estudiar los planos', 'Los planos os revelan lo que aguarda en varias galerías que aún no habéis pisado.', [], {
      problem: (run) => revealable(run).length ? undefined : 'mapa', apply: (run) => { reveal(run, 3); return 'Los planos os revelan lo que aguarda en varias galerías que aún no habéis pisado.'; } }),
    s('ayudar', 'Ayudar a completar su obra', 'Trabajáis junto al arquitecto hasta completar su obra. Os paga con su propio material.', [rune('rare'), esc(2)],
      { problem: (run) => run.heroes.some((h) => h.cls === 'arquitecto') ? undefined : 'requisito' }),
    s('marcharse', 'Marcharse', 'El arquitecto vuelve a sus planos. Las galerías siguen cambiando a vuestras espaldas.'),
  ]),
  individual({ id: 'EVR.012', rarity: 'rare', title: 'La balanza de los pecados',
    intro: 'Una balanza de bronce flota en el aire. En un platillo descansan las virtudes; en el otro, los pecados. Quien pone algo en un lado recibe su equivalente en el otro.' }, [
    o('proteccion', 'Sacrificar protección', 'La balanza se inclina: pierdes parte de tu defensa y ganas fuerza a cambio.', [stat('armor', -2), stat('power', 3)]),
    o('fuerza', 'Sacrificar fuerza', 'Depositas tu fuerza en el platillo. A cambio, tu cuerpo se vuelve más resistente.', [stat('power', -2), stat('hp', 15), stat('armor', 1)]),
    o('vitalidad', 'Sacrificar vitalidad', 'Entregas parte de tu vida y tus pasos se vuelven más ligeros.', [stat('hp', -12), stat('mp', 1)]),
    o('movilidad', 'Sacrificar movilidad', 'Tus piernas pesan más, pero tus manos actúan más rápido.', [stat('mp', -1), stat('ap', 1)]),
    leave('rechazar', 'Rechazar el intercambio', 'Dejas la balanza en equilibrio y te marchas.'),
  ]),
  group({ id: 'EVR.013', rarity: 'rare', title: 'El ejército de los olvidados',
    intro: 'Un ejército de muertos aguarda en formación en una caverna inmensa. Su general levanta la espada: «Ningún vivo ha resistido nuestras tres oleadas. Demostrad que sois distintos».' }, [
    s('desafio', 'Aceptar el desafío', 'El general baja la espada y la primera oleada avanza.', [], { fight: fight('combat', [rune('common')], { waves: [
      { kind: 'elite', rewards: [relic('rare')] },
      { kind: 'elite', extra: 2, rewards: [rune('rare'), esc(5)] },
    ] }) }),
    s('homenaje', 'Rendir homenaje', 'Saludáis al ejército. El general os devuelve el saludo y su determinación se contagia a vuestras armas.', [temp('power', 2, 3)]),
    s('registrar', 'Registrar el campo', '', [], { outcomes: [
      sv('botin', 70, 'Entre los muertos que no llegaron a la formación encontráis fragmentos y monedas.', [esc(4), gold(G.medium)]),
      sv('emboscada', 30, 'Los muertos que creíais caídos se levantan y os hieren antes de volver a derrumbarse.', [hurt(.15)]),
    ] }),
    s('marcharse', 'Marcharse', 'Os retiráis. El ejército mantiene la formación, esperando a alguien más valiente.'),
  ]),
  individual({ id: 'EVR.014', rarity: 'rare', title: 'La prisión del tiempo',
    intro: 'Relojes de arena cuelgan del techo de una celda donde el tiempo no transcurre igual. Algunos avanzan, otros retroceden y uno, en el centro, se ha detenido por completo.' }, [
    o('adelantar', 'Adelantar el tiempo', 'Giras los relojes hacia delante. Durante un tiempo actuarás antes que nadie, pero el tiempo cobrará su deuda.', [temp('ap1', 2, 3), temp('ap1', -1, 3, 3)]),
    o('invertir', 'Invertir la arena', 'Inviertes el reloj central y tus heridas retroceden hasta desaparecer.', [healFull]),
    o('detener', 'Detener el reloj', 'Detienes el reloj y un instante congelado te protegerá en los próximos combates.', [temp('shield', 15, 3)]),
    o('romper', 'Romper el reloj', '', [], { outcomes: [
      v('instante', 60, 'El reloj estalla y un instante eterno te enseña lo que habrías aprendido en años.', [upChoose(1, 2)]),
      v('deuda', 40, 'El reloj estalla y la arena se lleva parte de tu tiempo de vida.', [stat('hp', -5)]),
    ] }),
    leave('marcharse', 'Marcharse', 'Sales de la celda. Al mirar atrás, ya no estás seguro de cuánto tiempo pasaste dentro.'),
  ]),
  mixed({ id: 'EVR.015', rarity: 'rare', title: 'El pacto de los hermanos',
    intro: 'Dos hermanos espectrales flotan unidos por una cadena de luz. Juraron protegerse más allá de la muerte, y os ofrecen compartir su pacto si estáis dispuestos a pagar su precio.' }, [
    { ...s('proteccion', 'Pacto de protección', 'Los hermanos sellan el pacto de protección. Cuando estéis al borde de la muerte, su luz os cubrirá.', [{ kind: 'trigger', id: 'pactProtect' }]) },
    { ...s('venganza', 'Pacto de venganza', 'Los hermanos sellan el pacto de venganza. La caída de uno encenderá la furia de los demás.', [{ kind: 'trigger', id: 'pactVengeance' }]),
      solo: { party: [{ kind: 'trigger', id: 'soloVengeance' }], result: 'Los hermanos sellan el pacto de venganza contigo. Cuando estés al borde de la muerte, su furia arderá en tus armas.' } },
    { ...s('sacrificio', 'Sacrificio voluntario', 'Un alma acepta cargar con el precio del pacto. Los hermanos la marcan y fortalecen a sus compañeros.'),
      contribution: { label: 'Ofrecerme voluntario', cost: { gold: 0 }, single: true }, volunteer: { fx: [stat('hp', -10)], others: [stat('hp', 8)] },
      solo: { party: [stat('hp', -10), stat('armor', 2)], result: 'Entregas parte de tu vida a los hermanos, y a cambio su cadena se convierte en tu armadura.' } },
    { ...s('cadenas', 'Romper las cadenas', 'Rompéis la cadena que une a los hermanos. Libres al fin, os dejan su poder antes de desvanecerse.', [rune('rare')]) },
    { ...s('marcharse', 'Marcharse', 'Los hermanos os observan partir, unidos para siempre.') },
  ]),
];

/** Decisión entre oleadas de EVR.013 (interna: no se sortea ni cuenta en el catálogo). */
export const CATACOMB_WAVE: NarrativeEvent = { ...group({ id: 'EVR.013.W', rarity: 'rare', title: 'El ejército de los olvidados',
  intro: 'La oleada cae y el general levanta de nuevo la espada. La siguiente formación aguarda su orden. Podéis retiraros ahora con lo ganado o seguir luchando.' }, [
  s('seguir', 'Afrontar la siguiente oleada', 'El general baja la espada y la siguiente oleada avanza.'),
  s('retirarse', 'Retirarse', 'Os retiráis con lo ganado. El general os saluda: pocos vivos llegan tan lejos.'),
]), sceneId: 'EVR.013', internal: true };
