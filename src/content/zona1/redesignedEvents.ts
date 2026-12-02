import { MAX_CONSUMABLE } from '../boons';
import type { Event2Def } from '../eventPilots';
import { rand } from '../../core/rng';
import { availableNodes, bossOf, type HeroSave, type RunState } from '../../game/run';
import { losePct, type EventDef } from './events';

const pot = 'c_vida', smoke = 'c_humo', fire = 'c_fuego';
const rest = (run: RunState) => run.map.length - 2;
export const catacombEvents = (run: RunState): boolean => run.catacombEventV === 1 && run.zone === 0 && !run.arena;

const heal = (fraction: number) => ({ kind: 'heal', fraction } as const);
const gold = (amount: number) => ({ kind: 'gold', amount } as const);
const party = (effect: ReturnType<typeof heal> | ReturnType<typeof gold>) => ({ kind: 'party', effect } as const);
const option = (id: string, label: string, hint: string, result = 'El grupo sigue su camino.') => ({ id, label, hint, result });
const pass = (id: string, label: string) => option(id, label, 'Conservas tus recursos.');

function supply(id: string) {
  return {
    problem: (_run: RunState, hero: HeroSave) => (hero.bag2[id] ?? 0) >= MAX_CONSUMABLE ? 'Llevas el máximo de este consumible' : undefined,
    apply: (_run: RunState, hero: HeroSave) => { hero.bag2[id] = (hero.bag2[id] ?? 0) + 1; },
  };
}

function tactic(stats: Partial<CatacombTactic>) {
  return (_run: RunState, hero: HeroSave) => {
    hero.catacombTactic = {
      shield: (hero.catacombTactic?.shield ?? 0) + (stats.shield ?? 0),
      initiative: (hero.catacombTactic?.initiative ?? 0) + (stats.initiative ?? 0),
      mp: (hero.catacombTactic?.mp ?? 0) + (stats.mp ?? 0),
    };
  };
}

export interface CatacombTactic { shield: number; initiative: number; mp: number }
export type CatacombAlly = 'caballero_aliado' | 'mercenario';

const followIds = ['cat_restos', 'cat_guardian', 'cat_criatura', 'cat_mercenario', 'cat_cache'] as const;
type FollowId = typeof followIds[number];
const queue = (id: FollowId) => (run: RunState) => {
  if (!run.eventsSeen.includes(id) && !(run.catacombFollow ??= []).includes(id)) run.catacombFollow.push(id);
};
export const nextCatacombEvent = (run: RunState) => catacombEvents(run) && run.step === rest(run) ? run.catacombFollow?.[0] : undefined;

function findPassage(run: RunState): void {
  queue('cat_cache')(run);
}

const secretHint = 'Revela un pasadizo opcional antes de la hoguera. Su depósito contiene 20 de oro por héroe.';
const secretProblem = (run: RunState) => run.eventsSeen.includes('cat_cache') || run.catacombFollow?.includes('cat_cache') ? 'Ya conocéis el pasadizo' : undefined;

function nextFightBeforeBoss(run: RunState): boolean {
  const walk = (step: number, nodes: readonly number[]): boolean => step < run.map.length - 1 && nodes.length > 0 && nodes.every((i) => {
    const kind = run.map[step]?.[i];
    return kind === 'combat' || kind === 'sangre' || kind === 'elite' || walk(step + 1, (run.links[step]?.[i] ?? []).filter((j) => run.map[step + 1]?.[j] !== 'vault'));
  });
  return walk(run.step + 1, run.links[run.step]?.[run.at] ?? []);
}

const ambushProblem = (run: RunState) => run.ambush ? 'Ya hay una emboscada pendiente' :
  !nextFightBeforeBoss(run) ? 'No hay combate garantizado antes del jefe' : undefined;
const allyProblem = (run: RunState) => run.catacombAlly || run.allies.length >= 2 ? 'No hay hueco para otro aliado temporal' : undefined;

function recruit(id: CatacombAlly) {
  return (run: RunState) => { run.catacombAlly = id; };
}

const guarding = (run: RunState): string => {
  const boss = bossOf(run).id;
  return boss === 'prior' ? 'El Prior Hueco combate con una escolta. Romped sus sellos funerarios y, en su segunda fase, los pilares que lo curan.' :
    'La Plañidera llega en la quinta ronda. Salid de la línea marcada o buscad cobertura.';
};

const roomsAhead = (run: RunState): string => {
  const labels: Record<string, string> = { combat: 'combate', elite: 'élite', event: 'sala desconocida', shop: 'mercader', treasure: 'tesoro', rest: 'hoguera', sangre: 'Senda de sangre' };
  const rooms = [...new Set(availableNodes({ ...run, step: run.step + 1 }).map((i) => run.map[run.step + 1]?.[i]).filter(Boolean))];
  return `Salidas de esta sala: ${rooms.map((k) => labels[k!] ?? k).join(', ')}.`;
};

type Entry = Event2Def & Pick<EventDef, 'title' | 'text'>;
export const CATACOMB_EVENTS: Readonly<Record<string, Entry>> = {
  pacto: { title: 'El Guardián del Osario', text: 'Un guardián recoge los huesos que alguien arrancó de sus nichos.', mode: 'group', options: [
    { ...option('escuchar', 'Escuchar al guardián', 'Información sobre el jefe de esta expedición.'), apply: guarding },
    { ...option('ayudar', 'Ayudar a ordenar los nichos', 'El guardián os espera antes de la hoguera con una protección para el jefe.'), apply: queue('cat_guardian') },
    { ...option('saquear', 'Saquear el osario', '+30 de oro por héroe vivo. Riesgo del 50% de emboscada en el próximo combate (+2 enemigos y botín de élite).'), problem: ambushProblem,
      effects: [party(gold(30))], apply: (run) => {
        if (rand(run) >= 0.5) return 'El guardián no os sigue.';
        run.ambush = true;
        return 'El guardián despierta a dos centinelas para emboscaros.';
      } },
  ] },
  ofrendas: { title: 'La Puerta de las Ofrendas', text: 'Ante el bronce hay un cuenco de sangre y una ranura para monedas.', mode: 'individual', options: [
    { ...option('sangre', 'Ofrecer sangre', '+12 de escudo inicial en tu próximo combate.'), cost: { life: 0.20 }, apply: tactic({ shield: 12 }) },
    { ...option('oro', 'Comprar una bomba de humo', 'Recibes una bomba de humo.'), cost: { gold: 25 }, ...supply(smoke) },
    pass('pasar', 'Pasar de largo'),
  ] },
  cripta: { title: 'La Cripta Sellada', text: 'Un sello funerario contiene a los centinelas de la cripta.', mode: 'group', options: [
    { ...option('romper', 'Romper el sello', 'Emboscada segura en el próximo combate (+2 enemigos y botín de élite).'), problem: ambushProblem, effects: [{ kind: 'ambush' }] },
    { ...option('descifrar', 'Descifrar el sello', secretHint), problem: secretProblem, apply: findPassage },
    { ...option('reconstruir', 'Reconstruir el sello', 'Un Arquitecto vivo protege al grupo. +8 de escudo inicial en el próximo combate.'),
      problem: (run) => run.heroes.some((h) => h.cls === 'arquitecto' && h.hp > 0) ? undefined : 'Requiere un Arquitecto vivo',
      apply: (run) => { for (const h of run.heroes) if (h.hp > 0) tactic({ shield: 8 })(run, h); } },
    { ...option('apaciguar', 'Apaciguar a los centinelas', 'Un Carcelero vivo descubre una bolsa funeraria. +25 de oro por héroe vivo.'),
      problem: (run) => run.heroes.some((h) => h.cls === 'carcelero' && h.hp > 0) ? undefined : 'Requiere un Carcelero vivo', effects: [party(gold(25))] },
    pass('dejar', 'Dejarla sellada'),
  ] },
  juicio: { title: 'El Juicio de los Muertos', text: 'El tribunal espectral llama a uno de vosotros a declarar.', mode: 'protagonist', options: [
    { ...option('cargar', 'Someterse a la prueba', '+5 de iniciativa en tu próximo combate.'), cost: { life: 0.25 }, apply: tactic({ initiative: 5 }) },
    { ...option('plegaria', 'Defenderse con una plegaria', 'Recuperas el 15% de tu vida máxima.'), classes: { ids: ['clerigo'], need: 'Opción exclusiva del Clérigo' }, effects: [heal(0.15)] },
    pass('retirarse', 'Abandonar el tribunal'),
  ] },
  prestamista: { title: 'El Prestamista de Huesos', text: 'El prestamista abre una cuenta distinta para cada héroe.', mode: 'individual', options: [
    { ...option('prestamo', 'Pedir un préstamo', 'Recibes 50 de oro. Al vencer al jefe debes 65. Si te falta oro, entregas el que tengas y pierdes el 20% de tu vida actual sin caer.'),
      problem: (_run, h) => h.catacombDebt ? 'Ya tienes un préstamo' : undefined,
      effects: [gold(50)], apply: (_run, h) => { h.catacombDebt = 65; } },
    { ...option('trueque', 'Cambiar una poción por una bomba de fuego', 'Recibes una bomba de fuego.'), cost: { item: pot }, ...supply(fire) },
    pass('rechazar', 'Rechazar el trato'),
  ] },
  promesa: { title: 'La Promesa al Fantasma', text: 'Un niño busca los restos de su hermana, sepultados sin nombre.', mode: 'group', options: [
    { ...option('prometer', 'Buscar los restos de su hermana', 'Podréis recuperarlos en una tumba junto a la hoguera previa al jefe.'), apply: queue('cat_restos') },
    { ...option('consolar', 'Consolar al fantasma', 'Cada héroe vivo recupera el 15% de su vida máxima.'), effects: [party(heal(0.15))] },
    pass('seguir', 'Continuar'),
  ] },
  osario: { title: 'El Osario Viviente', text: 'Un caballero intenta cerrar una grieta en su armadura.', mode: 'mixed', options: [
    { ...option('reparar', 'Reparar su armadura', 'Un voluntario paga 35 de oro. El Caballero de hueso participa en el próximo combate.'), problem: allyProblem,
      contribution: { label: 'Pagar la reparación', cost: { gold: 35 }, single: true }, apply: recruit('caballero_aliado') },
    { ...option('informacion', 'Pedir información', 'Información sobre el jefe de la zona.'), apply: guarding },
    pass('descansar', 'Dejarlo descansar'),
  ] },
  cat_sepulturero: { title: 'El Sepulturero Ciego', text: 'Un sepulturero tantea las lápidas en busca de una tumba marcada.', mode: 'protagonist', options: [
    { ...option('ayudar', 'Ayudar a localizar la tumba', secretHint), problem: secretProblem, apply: findPassage },
    { ...option('preguntar', 'Preguntar por las próximas salas', 'Identifica las salidas directas del mapa.'), apply: roomsAhead },
    pass('seguir', 'Despedirse'),
  ] },
  cat_corredor: { title: 'El Corredor Derrumbado', text: 'Un superviviente pide ayuda bajo una viga desprendida.', mode: 'mixed', options: [
    { ...option('rescatar', 'Rescatar al superviviente', 'Un voluntario pierde el 15% de su vida actual. Recibís 25 de oro por héroe vivo.'),
      contribution: { label: 'Levantar la viga', cost: { life: 0.15 }, single: true }, effects: [party(gold(25))] },
    { ...option('rodeo', 'Tomar el rodeo seguro', 'Información sobre las salidas directas del mapa.'), apply: roomsAhead },
  ] },
  cat_encadenada: { title: 'La Criatura Encadenada', text: 'Una criatura herida tira de sus cadenas. Entre sus dedos asoma una llave.', mode: 'group', options: [
    { ...option('liberar', 'Liberarla', 'La criatura volverá antes de la hoguera con una recompensa que podréis aceptar.'), apply: queue('cat_criatura') },
    { ...option('interrogar', 'Interrogarla', secretHint), problem: secretProblem, apply: findPassage },
    { ...option('ejecutar', 'Ejecutarla y registrar el nicho', '+15 de oro por héroe vivo. −2 de iniciativa en el próximo combate.'), effects: [party(gold(15))],
      apply: (run) => { for (const h of run.heroes) if (h.hp > 0) tactic({ initiative: -2 })(run, h); } },
  ] },
  cat_espejo: { title: 'El Espejo de los Difuntos', text: 'Cada reflejo muestra un futuro distinto. El espejo devuelve la mirada.', mode: 'individual', options: [
    { ...option('mirar', 'Mirar tu reflejo', 'En el próximo combate tienes un 75% de ganar +1 PM inicial y máximo, y un 25% de sufrir −3 de iniciativa.'), apply: (run, hero) => {
      if (rand(run) < 0.75) { tactic({ mp: 1 })(run, hero); return 'Viste un camino seguro. +1 PM en el próximo combate.'; }
      tactic({ initiative: -3 })(run, hero);
      return 'Viste tu propia muerte. −3 de iniciativa en el próximo combate.';
    } },
    pass('apartar', 'Apartar la mirada'),
  ] },
  cat_moribundo: { title: 'El Mercenario Moribundo', text: 'Un mercenario sangra junto a su espada. Aún puede hablar y negociar.', mode: 'mixed', options: [
    { ...option('donar', 'Donar una poción', 'Un voluntario entrega una poción de curación. El mercenario os reencontrará antes de la hoguera.'),
      contribution: { label: 'Entregar una poción de curación', cost: { item: pot }, single: true }, apply: queue('cat_mercenario') },
    { ...option('contratar', 'Contratar al mercenario', 'Un voluntario paga 40 de oro. El mercenario se une durante el próximo combate.'), problem: allyProblem,
      contribution: { label: 'Pagar al mercenario', cost: { gold: 40 }, single: true }, apply: recruit('mercenario') },
    pass('abandonar', 'Abandonarlo a su suerte'),
  ] },
  cat_restos: { title: 'La Tumba sin Nombre', text: 'Junto a la hoguera hay un nicho con la marca que os mostró el fantasma.', mode: 'group', options: [
    { ...option('devolver', 'Recuperar y devolver los restos', 'Cada héroe vivo recupera el 25% de su vida máxima.', 'Los hermanos pueden descansar.'), effects: [party(heal(0.25))] },
    pass('seguir', 'Dejar la tumba intacta'),
  ] },
  cat_guardian: { title: 'El Regreso del Guardián', text: 'El guardián os enseña a prepararos para atravesar el último umbral.', mode: 'group', options: [
    { ...option('aceptar', 'Aceptar su protección', '+12 de escudo inicial para cada héroe en el combate contra el jefe.'),
      apply: (run) => { run.catacombBossShield = 12; } },
    pass('seguir', 'Despedirse'),
  ] },
  cat_criatura: { title: 'El Regreso de la Criatura', text: 'Libre de las cadenas, la criatura deja una bolsa a distancia y se marcha.', mode: 'group', options: [
    { ...option('recoger', 'Recoger la bolsa', '+25 de oro por héroe vivo.'), effects: [party(gold(25))] },
    pass('seguir', 'Dejar la bolsa'),
  ] },
  cat_mercenario: { title: 'El Regreso del Mercenario', text: 'El mercenario ha sobrevivido. Os devuelve la ayuda con parte de su paga.', mode: 'group', options: [
    { ...option('aceptar', 'Aceptar la paga', '+20 de oro por héroe vivo.'), effects: [party(gold(20))] },
    pass('seguir', 'Dejarle la paga'),
  ] },
  cat_cache: { title: 'El Pasadizo Funerario', text: 'Un pasillo detrás de los nichos lleva a un depósito que quedó fuera del saqueo.', mode: 'group', options: [
    { ...option('explorar', 'Explorar el pasadizo', '+20 de oro por héroe vivo.'), effects: [party(gold(20))] },
    pass('seguir', 'Dejar el depósito sellado'),
  ] },
};

export const CATACOMB_STARTERS = Object.keys(CATACOMB_EVENTS).filter((id) => !followIds.some((follow) => follow === id));
export const catacombEventDisplay = (id: string): EventDef | undefined => {
  const def = Object.hasOwn(CATACOMB_EVENTS, id) ? CATACOMB_EVENTS[id] : undefined;
  if (def) return { id, title: def.title, text: def.text, options: [] };
};

export function settleCatacombDebts(run: RunState): string[] {
  return run.heroes.flatMap((h) => {
    const debt = h.catacombDebt;
    if (!debt) return [];
    delete h.catacombDebt;
    const paid = Math.min(h.gold, debt);
    h.gold -= paid;
    if (paid < debt) losePct(h, 0.20);
    return [`${h.name}: pagó ${paid} de oro al prestamista${paid < debt ? ' y perdió el 20% de su vida actual' : ''}`];
  });
}
