import { learnablePool, redesignOf } from '../core/classes/redesign';
import { activeEvent2 } from './events2';
import { pendingOf, rewardUpgradeChoices, type HeroSave, type RunState } from './run';

export const DECISION_MS = 60_000;
export const terminal = (r: RunState) => r.phase === 'won' || r.phase === 'lost';

export function identify(r: RunState, host: string, id?: string) {
  return r.coop ??= {
    id: id ?? `legacy-${r.code}-${r.seed0 ?? r.mapSeed ?? 0}-${host}`,
    host, excluded: [], order: {},
  };
}

export function scope(r: RunState) {
  return JSON.stringify([r.code, r.coop?.id, r.zone, r.step, r.stamp, r.phase, r.event?.v2?.instance, r.event?.id,
  r.room?.kind, r.combat?.round, r.combat?.turn, !!r.combat?.deploy]);
}

/** No incluye votos de terceros, revisiones ni latidos. Cada nueva elección tiene su propio plazo. */
export function decision(r: RunState, h: HeroSave) {
  const owner = h.owner;
  const make = (reason: string, detail?: unknown) => ({ reason, key: JSON.stringify([scope(r), owner, reason, detail]) });
  if (terminal(r) || r.phase === 'combat') return;
  if (r.phase === 'event' && r.event && !r.event.result) {
    const active = activeEvent2(r);
    if (!active) return Object.hasOwn(r.event.votes, owner) ? undefined : make('votación');
    const { state, def } = active;
    const p = state.participants.find(x => x.owner === owner);
    if (!p) return;
    if (p.receipt) return p.receipt.continued ? undefined : make('leer el resultado', p.receipt.id);
    if (p.picking) return make('selección', p.picking.chosen);
    if (def.mode === 'protagonist' && state.protagonist !== owner) return;
    if (def.mode === 'protagonist' || def.mode === 'individual') return p.choice ? undefined : make('decisión individual');
    if (state.winner) return p.contribution ? undefined : make('aporte voluntario', state.winner);
    return p.vote ? undefined : make('votación');
  }
  const pending = pendingOf(r, h);
  if (pending.length) return make(pending.join(', '), [h.relicOffers?.[0], h.runeOffers?.[0], h.bossOffer, h.heldOffers?.length, h.boonOffer, h.evoOffer, r.offers[owner]]);
  if (r.phase === 'map' && !r.zoneClear) return r.mapVotes?.[owner] === undefined ? make('votar el camino') : undefined;
  if (r.stamp > 0 && r.ready[owner] !== r.stamp) return make('pulsar Listo');
}

export function actionScope(r: RunState, owner: string) {
  const hero = r.heroes.find(h => h.owner === owner);
  return hero && decision(r, hero)?.key || scope(r);
}

/** Las runas y reliquias ya son colas. El hueco de habilidades es único. */
export function holdOffers(r: RunState, present: readonly string[]) {
  for (const h of r.heroes) if (!present.includes(h.owner) && h.bossOffer) {
    (h.heldOffers ??= []).unshift(h.bossOffer);
    h.offerHeld = true;
    h.bossOffer = null;
  }
}
export function restoreOffers(r: RunState) {
  if (r.phase === 'combat') return;
  for (const h of r.heroes) {
    if (r.coop && h.relicOffers?.length) {
      // Una reliquia ya obtenida por otra vía no se puede volver a elegir.
      for (const o of h.relicOffers) o.ids = o.ids.filter(id => !h.relics.includes(id));
      h.relicOffers = h.relicOffers.filter(o => o.ids.length);
    }
    while (h.heldOffers?.length && (h.offerHeld || !h.bossOffer)) {
      delete h.offerHeld;
      if (h.bossOffer) h.heldOffers.push(h.bossOffer);
      const next = h.heldOffers.shift()!.filter(o => {
        if (o.kind === 'up') return rewardUpgradeChoices(h, o.spell).includes(o.up);
        if (o.kind === 'spell' && redesignOf(h)) return learnablePool(h).includes(o.id);
        return true;
      });
      h.bossOffer = next.length ? next : null;
      if (!h.heldOffers.length) delete h.heldOffers;
    }
  }
}
