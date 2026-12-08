/**
 * ART.MAP.POC.04 — Política sencilla para recorrer una expedición entera sin intervención (pruebas y validación en el
 * navegador). Sólo decide qué acción de jugador mandar; quien la usa la aplica con las mismas funciones que el juego
 * (metaAction en las pruebas, Session.act en el navegador), así que el anfitrión valida cada paso como siempre.
 * No importa nada de vitest: el validador del navegador la carga tal cual desde el servidor de Vite.
 */
import { expeditionNodeId } from '../src/game/expeditionMap';
import { activeEvent2, eventControls, narrativePick } from '../src/game/events2';
import { availableNodes, runeSkills, type HeroSave, type MetaAction, type RunState } from '../src/game/run';
import { relicOfferKey } from '../src/game/relicLoot';
import { offerKey2 } from '../src/game/runes2Loot';

/**
 * Siguiente acción pendiente de un héroe fuera del combate, o null si no tiene nada que elegir. `valid` comprueba una
 * acción sin aplicarla (en las pruebas, sobre una copia de la partida) para elegir un engarce de runa que encaje.
 */
export function nextMeta(run: RunState, h: HeroSave, valid: (a: MetaAction) => boolean): MetaAction | null {
  const relic = h.relicOffers?.[0];
  if (relic) return { a: 'relic', op: 'take', key: relicOfferKey(relic, h.relicOffers!.length), id: relic.ids[0] } as unknown as MetaAction;
  const rune = h.runeOffers?.[0];
  if (rune) {
    if (rune.sys === 2) {
      const offer = offerKey2(rune, h.runeOffers!.length);
      for (let idx = 0; idx < rune.runes.length; idx++) for (const sk of runeSkills(h)) {
        const a = { a: 'rune', op: 'apply', offer, idx, spell: sk.id } as unknown as MetaAction;
        if (valid(a)) return a;
      }
      return { a: 'rune', op: 'skip', offer } as unknown as MetaAction;
    }
    return { a: 'rune', op: 'skip' } as unknown as MetaAction;
  }
  if (run.offers[h.owner]) return { a: 'pick', idx: 0 };
  if (h.bossOffer) {
    // la primera opción que se pueda tomar (si pide sustituir una habilidad, la primera que lo admita)
    const spells = runeSkills(h).map((sk) => sk.id);
    for (let idx = 0; idx < h.bossOffer.length; idx++) for (const replace of [undefined, ...spells]) {
      const a = { a: 'bossreward', idx, ...(replace ? { replace } : {}) } as unknown as MetaAction;
      if (valid(a)) return a;
    }
    return { a: 'bossreward', idx: 0 } as MetaAction;
  }
  if (h.boonOffer) return { a: 'boon', idx: 0 } as MetaAction;
  if (h.evoOffer?.length) return { a: 'evolve', idx: 0 } as MetaAction;
  if (run.phase === 'room' && run.room?.kind === 'rest' && (run.room as { picks: Record<string, unknown> }).picks[h.owner] === undefined) return { a: 'room', op: 'rest', idx: 0 } as unknown as MetaAction;
  return null;
}

/** Voto de camino: el primer nodo disponible (con su id estable en los mapas nuevos). */
export function mapVote(run: RunState): MetaAction | null {
  const idx = availableNodes(run)[0];
  if (idx === undefined) return null;
  return { a: 'mapvote', idx, ...(run.mapV === 1 ? { nodeId: expeditionNodeId(run.zone, run.step, idx) } : {}) } as unknown as MetaAction;
}

/**
 * Decisión de un participante en un acontecimiento con decisiones (events2): continuar tras leer el resultado, completar
 * un selector pendiente o elegir la primera opción disponible. Null si no le queda nada por decidir.
 */
export function eventMove(run: RunState, owner: string): MetaAction | null {
  const active = activeEvent2(run);
  if (!active || active.event.result) return null;
  const instance = active.state.instance, p = active.state.participants.find((x) => x.owner === owner);
  if (!p) return null;
  const d = (op: string, option: string) => ({ a: 'event2', instance, op, option } as unknown as MetaAction);
  if (p.receipt && !p.receipt.continued) return d('continue', p.receipt.id);
  const pick = narrativePick(run, owner);
  if (pick) { const c = pick.options.find((o) => !o.disabled); return c ? d('pick', c.id) : null; }
  if (p.choice || p.vote || p.contribution) return null;
  const c = eventControls(run, owner).find((o) => !o.reason);
  return c ? d(c.op, c.id) : null;
}
