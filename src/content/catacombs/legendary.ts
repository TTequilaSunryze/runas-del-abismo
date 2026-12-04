/** VS.MAP.02.07 · Acontecimientos legendarios de las Catacumbas (EVL.001–EVL.005 y su continuación). */
import type { NarrativeEvent } from '../narrativeEvents';
import { esc, fight, group, healFull, hurt, individual, learn, leave, o, relic, rune, s, stat, sv, temp, upChoose, v } from './kit';

export const CATACOMB_LEGENDARY: NarrativeEvent[] = [
  individual({ id: 'EVL.001', rarity: 'legendary', title: 'El dios enterrado',
    intro: 'Bajo las Catacumbas yace un dios encadenado. Sus cadenas, gruesas como columnas, atraviesan la roca en todas direcciones. Un ojo inmenso se abre en la oscuridad y te ofrece una parte de lo que fue.' }, [
    o('destruccion', 'Aceptar el poder de la destrucción', 'El dios te concede su ira. Tus golpes arrasarán cuanto toquen, aunque tu cuerpo apenas puede contenerlos.', [stat('power', 5), stat('hp', -15)]),
    o('eternidad', 'Aceptar el poder de la eternidad', 'El dios te concede su resistencia. Tu carne se vuelve casi imperecedera, y casi tan inmóvil como la suya.', [stat('hp', 25), stat('armor', 3), stat('mp', -1)]),
    o('voluntad', 'Aceptar el poder de la voluntad', 'El dios te concede su voluntad. Actuarás con una rapidez imposible, a costa de tu propia vida.', [stat('ap', 2), stat('hp', -20)]),
    o('cadena', 'Arrancar una cadena', '', [], { outcomes: [
      v('reliquia', 50, 'Una cadena cede y, con ella, cae un fragmento del poder divino convertido en reliquia.', [relic('legendary')]),
      v('ira', 50, 'La cadena se rompe y el dios descarga su ira contra ti.', [hurt(.4)]),
    ] }),
    leave('rechazar', 'Rechazar la divinidad', 'Das la espalda al dios. El ojo se cierra lentamente, paciente como solo puede serlo un dios.'),
  ]),
  individual({ id: 'EVL.002', rarity: 'legendary', title: 'La primera runa',
    intro: 'Suspendida en el centro de una cámara sellada flota la primera runa jamás grabada. Todas las demás son ecos de esta. Su luz atraviesa tu cuerpo y lee cada técnica que conoces.' }, [
    o('transformar', 'Transformar su conocimiento', 'La primera runa toca tus runas más sencillas y las eleva a una forma más pura.', [{ kind: 'runesUp', max: 3 }]),
    o('perfeccionar', 'Perfeccionar un hechizo', 'La runa se concentra en una de tus técnicas y la lleva a su forma definitiva.', [{ kind: 'upgrade', count: 1, levels: 'max', rune: 'rare' }]),
    o('absorber', 'Absorber su energía', 'Absorbes la luz de la primera runa. Tu cuerpo se vuelve más rápido y más ágil.', [stat('ap', 1), stat('mp', 1)]),
    o('fragmentar', 'Fragmentar la runa', 'La primera runa estalla en mil fragmentos. Entre ellos, dos conservan su forma.', [esc(12), rune('rare'), rune('rare')]),
    o('preservar', 'Preservarla', 'Envuelves la primera runa con cuidado. En tus manos se convierte en una reliquia de poder legendario.', [relic('legendary')]),
  ]),
  group({ id: 'EVL.003', rarity: 'legendary', title: 'El rey que nunca murió',
    intro: 'Sobre un trono de huesos se sienta un rey que lleva siglos sin morir del todo. Su cuerpo es polvo, pero su voluntad no se rinde. «Ayudadme», ordena, «o pagad el precio de mi hospitalidad».' }, [
    s('prometer', 'Prometer ayuda', 'El rey os entrega un sello funerario. «Mi cámara aguarda más adelante», dice. «Allí terminará todo».', [], {
      startsChain: { hint: 'El sello funerario del rey sigue intacto. Su cámara aguarda más adelante.', lostText: 'El sello funerario se desintegra. El rey continúa esperando.' } }),
    s('conocimiento', 'Solicitar conocimiento', 'El rey os revela técnicas que dominó durante siglos de no-muerte.', [upChoose(2)]),
    s('tesoros', 'Solicitar tesoros', 'El rey señala su tesoro con desdén. «Tomad lo que queráis. A mí ya no me sirve».', [relic('rare'), esc(5)]),
    s('marcharse', 'Marcharse', 'Os retiráis ante la mirada vacía del rey. Sigue esperando a alguien que lo libere.'),
  ]),
  group({ id: 'EVL.003.B', rarity: 'legendary', title: 'La cámara de la inmortalidad',
    intro: 'La cámara real guarda un cristal que late con una luz blanca. De él brotan las cadenas que mantienen al rey entre la vida y la muerte, ancladas a sellos de piedra que rodean el trono.' }, [
    s('destruir', 'Destruir el cristal', 'El cristal se quiebra y el rey muere por fin. Su último aliento se condensa en reliquias de poder legendario.', [relic('legendary')]),
    s('absorber', 'Absorber su energía', 'Absorbéis la luz del cristal. Os llena de una vida que no os pertenece.', [stat('hp', 20), healFull]),
    s('desafiar', 'Desafiar al rey', 'El rey se levanta de su trono. Mientras los sellos sigan en pie, ninguna herida lo matará.', [], {
      fight: fight('elite', [relic('legendary'), rune('rare'), upChoose(1), esc(5)], { boss: 'monarca' }) }),
    s('sellar', 'Volver a sellar la cámara', 'Volvéis a sellar la cámara. El rey os paga con lo que guardaba para su propia eternidad.', [rune('rare'), esc(8)]),
  ]),
  group({ id: 'EVL.004', rarity: 'legendary', title: 'El reflejo del destino',
    intro: 'Una sala de espejos os devuelve versiones oscuras de vosotros mismos. Los reflejos sonríen con vuestras caras y conocen cada una de vuestras técnicas. Uno de ellos apoya la mano en el cristal desde el otro lado.' }, [
    s('desafiar', 'Desafiar los reflejos', 'Los reflejos atraviesan los espejos con vuestras propias armas.', [], { fight: fight('elite', [relic('legendary'), rune('rare'), upChoose(2)], { boss: 'reflejos' }) }),
    s('conocimiento', 'Solicitar conocimiento', 'Los reflejos os muestran caminos que nunca tomasteis. Dos técnicas nuevas os esperan.', [learn(3), learn(3)]),
    s('atravesar', 'Permitir que los reflejos atraviesen los espejos', '', [], { outcomes: [
      sv('fusion', 70, 'Los reflejos se funden con vosotros y os devuelven lo mejor de lo que pudisteis ser.', [stat('ap', 1), stat('power', 2)]),
      sv('robo', 30, 'Los reflejos se llevan una parte de vosotros al volver al otro lado.', [stat('hp', -10), temp('ap1', -1, 3)]),
    ] }),
    s('destruir', 'Destruir los espejos', 'Los espejos estallan y, entre los cristales, brillan fragmentos de vuestros destinos.', [relic('rare'), rune('rare')]),
    s('marcharse', 'Marcharse', 'Os alejáis. Los reflejos se quedan observando cómo os marcháis.'),
  ]),
  group({ id: 'EVL.005', rarity: 'legendary', title: 'El último milagro',
    intro: 'Una luz cálida e imposible llena la cámara más profunda de las Catacumbas. Una voz sin origen os ofrece un último milagro, el único que estas galerías han concedido jamás.' }, [
    s('oportunidad', 'Solicitar una segunda oportunidad', 'La luz os marca. Cuando la muerte llegue, os devolverá una vez a la lucha.', [{ kind: 'trigger', id: 'revive' }]),
    s('fortaleza', 'Solicitar fortaleza', 'La luz endurece vuestros cuerpos y cierra todas vuestras heridas.', [stat('hp', 20), healFull, stat('armor', 2)]),
    s('conocimiento', 'Solicitar conocimiento', 'La luz ilumina vuestras técnicas y os entrega una runa a cada uno.', [upChoose(3), rune('rare')]),
    s('milagro', 'Solicitar un milagro permanente', 'La luz se queda con vosotros. Tras cada victoria, os curará.', [{ kind: 'trigger', id: 'miracle' }]),
    s('nada', 'No pedir nada', 'No pedís nada. La voz parece sorprendida y, por eso mismo, os concede algo legendario.', [relic('legendary')]),
  ]),
];
