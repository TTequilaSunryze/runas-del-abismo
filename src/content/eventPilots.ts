import type { RunState, HeroSave } from '../game/run';
import type { ClassId } from '../core/state';
import type { Fx, FightSpec, MarkKey, PickSpec } from '../game/eventEffects';
import type { Rarity2 } from '../core/runes2';

/** VS.MAP.02.08: vocabulario común de consecuencias (incluye curación, oro, escofinas y atributos históricos). */
export type PersonalEffect = Fx;
export type GroupEffect = { kind: 'ambush' | 'secret' }
  | { kind: 'mark' | 'clear'; key: string }
  | { kind: 'party'; effect: PersonalEffect };
export type EventCost = { gold: number; life?: never; item?: never }
  | { life: number; gold?: never; item?: never }
  | { item: string; gold?: never; life?: never };

interface Option {
  id: string;
  label: string;
  hint: string;
  result: string;
  /** Inicio de historia: textos aprobados, sin especificar ubicación de la reserva. */
  startsChain?: ChainStart;
}
export interface ChainStart { hint:string; lostText:string }

export interface PersonalOption extends Option {
  classes?: { ids: readonly ClassId[]; need: string };
  cost?: EventCost;
  effects?: readonly PersonalEffect[];
  problem?: (run: RunState, hero: HeroSave) => string | undefined;
  apply?: (run: RunState, hero: HeroSave) => string | void;
  /** Señal visual opcional de la resolución (no modifica sus efectos mecánicos). */
  sceneCue?: string;
  /** Variantes narrativas ponderadas; si existen, sustituyen los efectos y texto base. */
  outcomes?: readonly {id:string;weight:number;result:string;effects?:readonly PersonalEffect[];sceneCue?:string}[];
  /** VS.MAP.02.08: consecuencias fijas que se aplican siempre, antes de la variante (costes, por ejemplo). */
  base?: readonly PersonalEffect[];
  /** Selector integrado tras el clic: qué se entrega o transforma (`transform`: rareza de la runa resultante). */
  pick?: PickSpec & { transform?: Rarity2 };
  /** Requiere una acción previa registrada internamente (altruista o respetuosa). */
  needMark?: MarkKey;
  /** Desenlace alternativo si el héroe realizó antes una acción altruista o respetuosa (sin karma visible). */
  marked?: { result: string; effects: readonly Fx[] };
  /** EVR.005.B: consecuencias según la variante aceptada al iniciar la historia. */
  variant?: Readonly<Record<string, readonly Fx[]>>;
}

export interface SharedOption extends Option {
  requires?: { mark: string; orFlag: string; need: string };
  effects?: readonly GroupEffect[];
  contribution?: { label: string; cost: EventCost; single?: true };
  problem?: (run: RunState) => string | undefined;
  apply?: (run: RunState) => string | void;
  /** VS.MAP.02.08: consecuencias personales para cada participante (se comprueban en todos antes de votar). */
  party?: readonly Fx[];
  /** Tirada colectiva única con sus propias consecuencias personales. */
  outcomes?: readonly { id: string; weight: number; result: string; party?: readonly Fx[]; fight?: FightSpec }[];
  /** Combate especial voluntario en la misma sala. */
  fight?: FightSpec;
  /** Sacrificio voluntario: sólo quien lo acepta recibe `fx`; el resto, `others`. */
  volunteer?: { fx: readonly Fx[]; others?: readonly Fx[] };
  /** Adaptación para un único participante. */
  solo?: { party: readonly Fx[]; result?: string };
  /** Consecuencias según la variante aceptada al iniciar la historia (EVR.005.B). */
  variant?: Readonly<Record<string, readonly Fx[]>>;
}

type OptionsByMode = { individual: PersonalOption; protagonist: PersonalOption; group: Omit<SharedOption, 'contribution'>; mixed: SharedOption };
export type Event2Def = { [Mode in keyof OptionsByMode]: { mode: Mode; options: readonly OptionsByMode[Mode][] } }[keyof OptionsByMode];

/** Variantes de participación para IDs del catálogo existente. */
export const EVENT_PILOTS: Readonly<Partial<Record<string, Event2Def>>> = {
  ofrendas: { mode: 'individual', options: [
    { id: 'sangre', label: 'Ofrecer sangre', hint: '+2 de armadura y +5% de crítico.', cost: { life: 0.25 },
      effects: [{ kind: 'boon', stat: 'armor', amount: 2 }, { kind: 'boon', stat: 'crit', amount: 5 }],
      result: 'El bronce reconoce tu ofrenda.' },
    { id: 'pasar', label: 'Pasar de largo', hint: 'Conservas tus recursos.', result: 'Dejas intacto el cuenco.' },
  ] },
  juicio: { mode: 'protagonist', options: [
    { id: 'cargar', label: 'Cargar con la culpa', hint: '+3 de iniciativa.', cost: { life: 0.4 },
      effects: [{ kind: 'boon', stat: 'initiative', amount: 3 }], result: 'Los espectros aceptan tu sentencia.' },
    { id: 'plegaria', label: 'Recitar una plegaria', hint: 'Recuperas el 10% de tu vida máxima.', classes: { ids: ['clerigo'], need: 'Opción exclusiva del Clérigo' },
      effects: [{ kind: 'heal', fraction: 0.1 }], result: 'Tu plegaria calma a los espectros.' },
    { id: 'retirarse', label: 'Retirarse del tribunal', hint: 'Conservas tus recursos.', result: 'El tribunal se disuelve.' },
  ] },
  cripta: { mode: 'group', options: [
    { id: 'romper', label: 'Romper el sello', hint: 'El próximo combate tendrá una emboscada y botín de élite.',
      effects: [{ kind: 'ambush' }], result: 'La losa cede. Algo se despierta al otro lado.' },
    { id: 'dejar', label: 'Dejarla en paz', hint: 'La cripta sigue sellada.', result: 'Los muertos siguen dormidos.' },
  ] },
  g4_cartografo: { mode: 'mixed', options: [
    { id: 'escoltar', label: 'Escoltar al cartógrafo', hint: 'Abre el pasaje de esta zona y permite reencontrarlo más adelante.',
      contribution: { label: 'Ofrecerme como escolta', cost: { life: 0.15 } },
      effects: [{ kind: 'secret' }, { kind: 'mark', key: 'g4_carto_amigo' }], result: 'El cartógrafo llega a salvo y entrega la llave.' },
    { id: 'comprar', label: 'Comprarle una copia', hint: 'Abre el pasaje de esta zona.',
      contribution: { label: 'Aportar oro', cost: { gold: 35 } }, effects: [{ kind: 'secret' }],
      result: 'Con la copia en mano, encontráis el pasaje.' },
    { id: 'seguir', label: 'Seguir el camino', hint: 'El pasaje sigue cerrado.', result: 'El cartógrafo se despide.' },
  ] },
  g4_carto_refugio: { mode: 'group', options: [
    { id: 'descansar', label: 'Descansar junto al fuego', hint: 'Todos recuperan un 35% de vida máxima.',
      effects: [{ kind: 'party', effect: { kind: 'heal', fraction: 0.35 } }, { kind: 'clear', key: 'g4_carto_amigo' }],
      result: 'Dormís sin sobresaltos por primera vez en días.' },
    { id: 'mapa', label: 'Pedirle el mapa de esta zona', hint: 'Abre el pasaje y todos ganan 25 de oro.',
      effects: [{ kind: 'secret' }, { kind: 'party', effect: { kind: 'gold', amount: 25 } }, { kind: 'clear', key: 'g4_carto_amigo' }],
      result: 'Marca con su dedo una grieta que nadie más conoce.' },
    { id: 'prisionero', label: 'Presentarle al prisionero liberado', hint: 'Abre el pasaje y todos recuperan un 15% de vida máxima.',
      requires: { mark: 'g4_preso_libre', orFlag: 'g4_preso_libre_ok', need: 'Requiere haber liberado al prisionero' }, effects: [{ kind: 'secret' }, { kind: 'party', effect: { kind: 'heal', fraction: 0.15 } },
        { kind: 'clear', key: 'g4_carto_amigo' }], result: 'Los dos viejos trazan la ruta juntos.' },
  ] },
};
