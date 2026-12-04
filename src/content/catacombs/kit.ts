/** Constructores compactos del catálogo de acontecimientos de las Catacumbas (VS.MAP.02.05–08). */
import type { PersonalOption, SharedOption } from '../eventPilots';
import type { NarrativeEvent } from '../narrativeEvents';
import { EVENT_BALANCE } from '../../game/eventBalance';
import type { FightSpec, Fx, TempStat } from '../../game/eventEffects';
import type { StatKey } from '../../core/items/items';
import type { ClassId } from '../../core/state';

export const G = EVENT_BALANCE.gold;
export const P = EVENT_BALANCE.price;

export const hurt = (fraction: number): Fx => ({ kind: 'hurt', fraction });
export const heal = (fraction: number): Fx => ({ kind: 'heal', fraction });
export const healFull: Fx = { kind: 'healFull' };
export const gold = (amount: number): Fx => ({ kind: 'gold', amount });
export const esc = (amount: number): Fx => ({ kind: 'escofinas', amount });
export const stat = (s: StatKey, amount: number): Fx => ({ kind: 'boon', stat: s, amount });
export const temp = (s: TempStat, amount: number, fights: number, after?: number): Fx => ({ kind: 'temp', stat: s, amount, fights, ...(after ? { after } : {}) });
export const relic = (rarity: 'common' | 'rare' | 'legendary'): Fx => ({ kind: 'relic', rarity });
export const rune = (rarity: 'common' | 'rare', choices = 1): Fx => ({ kind: 'rune', rarity, choices });
export const consumable = (id?: string): Fx => ({ kind: 'consumable', ...(id ? { id } : {}) });
export const learn = (choices = 1, lv?: number): Fx => ({ kind: 'learn', choices, ...(lv ? { lv } : {}) });
export const upRandom = (count = 1): Fx => ({ kind: 'upgrade', random: true, count });
export const upChoose = (count = 1, levels?: number | 'max'): Fx => ({ kind: 'upgrade', count, ...(levels ? { levels } : {}) });
export const altruist: Fx = { kind: 'mark', key: 'altruista' };
export const respect: Fx = { kind: 'mark', key: 'respeto' };

type Base = Omit<NarrativeEvent, 'mode' | 'options' | 'zone' | 'sceneId'>;
/** Acontecimiento individual de las Catacumbas (zona 0); la escena comparte el identificador oficial. */
export const individual = (e: Base, options: PersonalOption[]): NarrativeEvent => ({ ...e, zone: 0, sceneId: e.id, mode: 'individual', options });
export const group = (e: Base, options: Omit<SharedOption, 'contribution'>[]): NarrativeEvent => ({ ...e, zone: 0, sceneId: e.id, mode: 'group', options });
export const mixed = (e: Base, options: SharedOption[]): NarrativeEvent => ({ ...e, zone: 0, sceneId: e.id, mode: 'mixed', options });

/** Opción personal: identificador, texto de la decisión, desenlace y consecuencias. */
export const o = (id: string, label: string, result: string, effects: Fx[] = [], extra: Partial<PersonalOption> = {}): PersonalOption =>
  ({ id, label, hint: '', result, ...(effects.length ? { effects } : {}), ...extra });
/** Variante aleatoria con su propio desenlace. */
export const v = (id: string, weight: number, result: string, effects: Fx[] = []) => ({ id, weight, result, ...(effects.length ? { effects } : {}) });
/** Opción colectiva: las consecuencias se aplican a cada participante. */
export const s = (id: string, label: string, result: string, party: Fx[] = [], extra: Partial<SharedOption> = {}): Omit<SharedOption, 'contribution'> =>
  ({ id, label, hint: '', result, ...(party.length ? { party } : {}), ...extra });
export const sv = (id: string, weight: number, result: string, party: Fx[] = [], fight?: FightSpec) => ({ id, weight, result, ...(party.length ? { party } : {}), ...(fight ? { fight } : {}) });
export const only = (ids: ClassId[]) => ({ classes: { ids, need: 'Exclusiva de otra clase' } });
/** Combate especial voluntario con recompensa personal por héroe. */
export const fight = (kind: 'combat' | 'elite', rewards: Fx[], extra: Partial<FightSpec> = {}): FightSpec => ({ kind, rewards, ...extra });
export const leave = (id: string, label: string, result: string) => o(id, label, result);
