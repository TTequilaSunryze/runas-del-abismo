/** Catálogo narrativo. Añadir acontecimientos no exige modificar el motor ni la pantalla. */
import type { Event2Def } from './eventPilots';
import type { EventRarity } from '../game/expeditionMap';
import { CATACOMB_COMMON } from './catacombs/common';
import { CATACOMB_RARE, CATACOMB_WAVE } from './catacombs/rare';
import { CATACOMB_LEGENDARY } from './catacombs/legendary';

export type NarrativeEvent = Event2Def & {
  id: string;
  zone: number;
  rarity: EventRarity;
  title: string;
  intro: string;
  sceneId: string;
  /** Acontecimiento interno (decisión entre oleadas): nunca se sortea ni cuenta en el catálogo. */
  internal?: true;
  /** Reservado para cadenas cuyo requisito se evalúa sólo en el anfitrión. */
  requires?: (run: import('../game/run').RunState) => boolean;
};

export const NARRATIVE_EVENTS: Readonly<Record<string,NarrativeEvent>> = {
  'EVC.001': {
    id:'EVC.001', zone:0, rarity:'common', mode:'individual', sceneId:'EVC.001',
    title:'La fuente olvidada',
    intro:'En una cámara olvidada de las Catacumbas descubres una antigua fuente. A pesar del abandono, sus aguas permanecen sorprendentemente cristalinas. Entre las piedras del fondo distingues pequeños fragmentos minerales que brillan bajo la superficie.',
    options:[
      {id:'beber',label:'Beber de la fuente',hint:'',effects:[{kind:'heal',fraction:.15}],
        result:'El agua resulta extrañamente fresca. A medida que bebes, una agradable sensación recorre tu cuerpo y parte del cansancio acumulado durante la expedición desaparece.'},
      {id:'minerales',label:'Extraer los minerales',hint:'',effects:[{kind:'escofinas',amount:2}],
        result:'Introduces la mano entre las piedras del fondo y recuperas dos pequeños fragmentos minerales. Su dureza y brillo revelan que todavía pueden resultar útiles durante tu expedición.'},
      {id:'abandonar',label:'Abandonar la fuente',hint:'',
        result:'Decides no perturbar el silencio de la cámara. El sonido del agua continúa resonando entre los antiguos muros mientras te alejas.'},
    ],
  },
  // VS.MAP.02.05–07: catálogo completo de las Catacumbas y la decisión interna entre oleadas.
  ...Object.fromEntries([...CATACOMB_COMMON, ...CATACOMB_RARE, ...CATACOMB_LEGENDARY, CATACOMB_WAVE].map(e=>[e.id,e])),
};

export const narrativeEvent=(id:string|undefined):NarrativeEvent|undefined=>
  id&&Object.hasOwn(NARRATIVE_EVENTS,id)?NARRATIVE_EVENTS[id]:undefined;
