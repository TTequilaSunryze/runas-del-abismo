import type { AlchemyKind, CombatState, GameEvent, Pos, SoulKind, StatusKind, Unit } from '../state';

export interface TacticalOpts {
  soul?: SoulKind;
  convert?: SoulKind;
  condition?: AlchemyKind;
  anchor?: Pos;
  relocation?: string;
  twin?: Pos;
  conditions?: { unit: number; condition: AlchemyKind }[];
}

export interface TacticalContext {
  hit(s: CombatState, from: Unit, target: Unit, raw: number, source: string, ev: GameEvent[], opts?: { pierce?: boolean; direct?: boolean }): number;
  status(u: Unit, kind: StatusKind, turns: number, stacks: number, ev: GameEvent[]): boolean;
  heal(u: Unit, amount: number, ev: GameEvent[]): void;
  walk(s: CombatState, u: Unit, to: Pos, ev: GameEvent[], onFoot?: boolean): void;
  shift(s: CombatState, u: Unit, dx: number, dy: number, cells: number, ev: GameEvent[]): void;
}
