import { describe, expect, it, vi } from 'vitest';
import { REDESIGNS } from '../src/core/classes/redesign';
import { SPELLS } from '../src/core/classes/spells';
import { cast, createCombat, current, endTurn, spellOf } from '../src/core/combat/engine';
import { echoPreview, echoesOf } from '../src/core/combat/shadowEchoes';
import type { Pos } from '../src/core/state';
import { makeEnemy } from '../src/content/enemies';
import { heroSpec, newRun, type HeroSave, type RunState } from '../src/game/run';
import { Session } from '../src/game/session';
import type { Transport } from '../src/net/transport';

const hero = { owner: 'a', name: 'Niebla', cls: 'acechador' as const, routes: ['base'] };
const a = { x: 2, y: 2 }, b = { x: 3, y: 3 }, target = { x: 4, y: 2 };
const at = (x: number, y: number): Pos => ({ x, y });

function arena(tweak?: (h: HeroSave) => void) {
  const h = newRun('S2', 7, [hero]).heroes[0]!;
  tweak?.(h);
  const other = newRun('S3', 8, [{ ...hero, owner: 'b' }]).heroes[0]!;
  const { state: c } = createCombat({ seed: 7, w: 10, h: 8, obstacles: [at(7, 2)],
    units: [heroSpec(h, at(1, 2)), heroSpec(other, at(3, 1)), makeEnemy('esqueleto', target), makeEnemy('esqueleto', at(8, 6))] });
  c.deploy = null;
  const [u, ally, foe, extra] = c.units as [typeof c.units[number], typeof c.units[number], typeof c.units[number], typeof c.units[number]];
  c.turn = c.order.indexOf(u.id);
  u.ap = 99;
  u.crit = 0;
  Object.assign(foe, { hp: 200, maxHp: 200, shield: 0, armor: 0, traits: [], statuses: {} });
  const use = (spell: string, p: Pos, shadowId?: number) => {
    const result = cast(c, u.id, 's2_' + spell, p, { shadowId });
    if (!result.ok) throw new Error(spell + ': ' + result.reason);
    return result.events;
  };
  const turn = () => {
    for (let i = 0; i < c.order.length && !c.over; i++) {
      endTurn(c, current(c)!.id);
      if (current(c) === u) break;
    }
    u.ap = 99;
  };
  return { h, c, u, ally, foe, extra, use, turn };
}

describe('Acechador de Sombras 2.0', () => {
  it('conserva las estadísticas, las partidas clásicas y el límite de habilidades', () => {
    const { h, u } = arena();
    expect([u.hp, u.armor, u.power, u.crit, u.maxAp, u.maxMp, u.initiative, u.tackle, u.dodge]).toEqual([60, 0, 0, 0, 6, 3, 16, 3, 6]);
    expect(heroSpec(h).crit).toBe(8);
    expect(u.spells.filter((s) => s.charges === undefined).map((s) => s.id)).toEqual(REDESIGNS.acechador!.start);
    expect(REDESIGNS.acechador!.maxSkills).toBe(6);
    delete h.classV;
    expect(heroSpec(h).spells.map((s) => s.id)).toContain('s_shuriken');
  });

  it('limita las creaciones, sustituye la sombra más antigua y expira a los tres turnos propios', () => {
    const { c, u, use, turn } = arena();
    use('presencia', a); use('presencia', b);
    expect(cast(c, u.id, 's2_presencia', at(2, 3)).ok).toBe(false);
    turn();
    use('presencia', at(2, 3)); use('presencia', at(1, 4));
    expect(echoesOf(u).map((e) => e.pos)).toEqual([b, at(2, 3), at(1, 4)]);
    turn(); turn();
    expect(echoesOf(u).map((e) => e.turns)).toEqual([1, 1]);
    turn();
    expect(echoesOf(u)).toHaveLength(0);
  });

  it('cobra la programación, golpea simultáneamente, conserva las vacías y aplica la pasiva una vez', () => {
    const { c, u, foe, use, turn } = arena();
    use('presencia', a); use('presencia', b); turn(); use('presencia', at(3, 2));
    const base = SPELLS.s2_incision!.dmg![0];
    use('incision', target);
    expect(foe.hp).toBe(200 - base);
    const before = u.ap, mp = u.mp;
    for (const e of echoesOf(u).slice(0, 2)) use('incision', target, e.id);
    expect(u.ap).toBe(before - 4);
    expect(foe.hp).toBe(200 - base);
    expect(echoPreview(c, u, spellOf(u, 's2_ocaso')!, u.pos, {})).toEqual([[target], [target]]);
    use('ocaso', u.pos);
    expect(foe.hp).toBe(200 - 3 * base - 8);
    expect(echoesOf(u).map((e) => e.pos)).toEqual([at(3, 2)]);
    expect(u.mp).toBe(mp + 1);
    expect(cast(c, u.id, 's2_ocaso', u.pos).ok).toBe(false);
  });

  it('mantiene el origen relativo al mover y usa la casilla de la sombra para el teletransporte', () => {
    const { c, u, foe, use } = arena((h) => { h.boons = ['s2_errante', 's2_paso', 's2_corte']; });
    use('presencia', at(3, 2));
    const id = echoesOf(u)[0]!.id;
    use('corte', target, id);
    const next = at(4, 3);
    expect(echoPreview(c, u, spellOf(u, 's2_errante')!, next, { shadowId: id })).toEqual([[at(5, 3)]]);
    use('errante', next, id);
    use('paso', next);
    expect(u.pos).toEqual(next);
    use('ocaso', next);
    expect(foe.hp).toBe(200);
    expect(echoesOf(u)).toHaveLength(0);
  });

  it('limita el señuelo a un ataque dirigido y valida sombras ajenas en un estado serializado', () => {
    const { c, u, ally, foe, use } = arena((h) => { h.boons = ['s2_reflejo']; });
    use('presencia', a);
    use('reflejo', a);
    const echo = echoesOf(u)[0]!;
    const saved = JSON.parse(JSON.stringify(c)) as typeof c;
    const copy = saved.units.find((x) => x.id === u.id)!;
    expect(echoesOf(copy)).toEqual([echo]);
    saved.turn = saved.order.indexOf(ally.id);
    expect(cast(saved, ally.id, 's2_incision', target, { shadowId: echo.id }).ok).toBe(false);
    c.turn = c.order.indexOf(foe.id);
    foe.pos = at(2, 1);
    u.pos = at(1, 1);
    foe.ap = 99;
    const attack = foe.spells.find((s) => SPELLS[s.id]?.target === 'enemy' && SPELLS[s.id]?.dmg)!;
    const hp = u.hp;
    const result = cast(c, foe.id, attack.id, u.pos);
    expect(result.ok).toBe(true);
    expect(u.hp).toBe(hp);
    expect(echo.decoy).toBeUndefined();
  });

  it('sincroniza posición y programación por el anfitrión, incluso al recuperar el guardado', () => {
    vi.useFakeTimers();
    const bus = new Map<string, Map<string, (p: unknown, from: string) => void>>();
    const transport = (id: string): Transport => {
      const listeners = new Map<string, (p: unknown, from: string) => void>();
      bus.set(id, listeners);
      return {
        kind: 'local',
        on: (event, callback) => { listeners.set(event, callback); },
        send: (event, payload) => { for (const [owner, handlers] of bus) if (owner !== id) handlers.get(event)?.(structuredClone(payload), id); },
        setPresence: () => undefined,
        peers: () => [...bus.keys()].filter((owner) => owner !== id).map((owner) => ({ id: owner, data: { host: owner === 'a' } })),
        onPeers: () => undefined,
        leave: () => { bus.delete(id); },
        connected: () => true,
      };
    };
    const host = new Session(transport('a'), 'a', 'S2', true, 's');
    const client = new Session(transport('b'), 'b', 'S2', false, 's');
    try {
      const { c, u, ally, use } = arena();
      use('presencia', a);
      c.turn = c.order.indexOf(ally.id);
      ally.ap = 8;
      const run = newRun('S2', 7, [hero, { ...hero, owner: 'b' }]);
      run.phase = 'combat'; run.combat = c;
      host.resume(run);
      client.act({ a: 'cast', spell: 's2_incision', at: target, shadowId: echoesOf(u)[0]!.id });
      const side = (session: Session, owner: string) => session.run!.combat!.units.find((unit) => unit.owner === owner)!;
      expect(echoesOf(side(host, 'a'))[0]!.attack).toBeUndefined();
      client.act({ a: 'cast', spell: 's2_presencia', at: b });
      const own = echoesOf(side(host, 'b'))[0]!;
      expect(own.pos).toEqual(b);
      client.act({ a: 'cast', spell: 's2_incision', at: target, shadowId: own.id });
      const synced = structuredClone(echoesOf(side(host, 'b')));
      expect(synced[0]!.attack?.spell).toBe('s2_incision');
      expect(echoesOf(side(client, 'b'))).toEqual(synced);
      host.resume(JSON.parse(JSON.stringify(host.run)) as RunState);
      expect(echoesOf(side(client, 'b'))).toEqual(synced);
    } finally {
      host.leave(); client.leave(); vi.useRealTimers();
    }
  });

  it('aplica alcance, sangrado, doble incisión, persistencia, espejismo y legión', () => {
    const { c, u, foe, extra, use, turn } = arena((h) => {
      h.skillRunes = { s2_incision: { mod: 'r2_s_filo', tf: 'r2_s_doble' }, s2_presencia: { mod: 'r2_s_persistencia', tf: 'r2_s_legion' } };
    });
    expect(spellOf(u, 's2_incision')!.range[1]).toBe(5);
    extra.pos = at(5, 2);
    const hp = extra.hp;
    use('incision', target);
    expect(extra.hp).toBeLessThan(hp);
    use('presencia', a); use('presencia', b);
    expect(echoesOf(u)[0]!.turns).toBe(4);
    turn(); use('presencia', at(2, 3)); use('presencia', at(1, 4));
    expect(echoesOf(u)).toHaveLength(4);
    const id = echoesOf(u)[0]!.id;
    use('incision', target, id);
    expect(echoesOf(u)[0]!.attack?.double).toBe(true);

    const rare = arena((h) => { h.skillRunes = { s2_incision: { tf: 'r2_s_herida' }, s2_presencia: { tf: 'r2_s_espejismo' } }; });
    rare.use('presencia', a); rare.use('presencia', b);
    expect(echoesOf(rare.u).map((e) => !!e.decoy)).toEqual([true, false]);
    rare.use('incision', target, echoesOf(rare.u)[1]!.id);
    rare.use('ocaso', rare.u.pos);
    expect(rare.foe.statuses.bleed?.turns).toBe(2);
    expect(c.over).toBeFalsy();
    expect(foe.hp).toBeLessThan(200);
  });

  it('aplica Ocaso veloz, Eco residual y Noche eterna sin programar ataques adicionales', () => {
    const run = arena((h) => { h.skillRunes = { s2_ocaso: { mod: 'r2_s_veloz', tf: 'r2_s_residual' } }; });
    run.use('presencia', a); run.use('presencia', b);
    for (const e of echoesOf(run.u)) run.use('incision', target, e.id);
    const mp = run.u.mp;
    run.use('ocaso', run.u.pos);
    expect(run.u.mp).toBe(mp + 2);
    expect(echoesOf(run.u)).toHaveLength(1);
    expect(echoesOf(run.u)[0]!.attack).toBeUndefined();

    const miss = arena((h) => { h.skillRunes = { s2_ocaso: { tf: 'r2_s_noche' } }; });
    miss.use('presencia', a);
    miss.use('incision', at(3, 2), echoesOf(miss.u)[0]!.id);
    miss.use('ocaso', miss.u.pos);
    expect(echoesOf(miss.u)[0]!.attack).toBeTruthy();
    expect(miss.foe.hp).toBe(200);
  });

  it('aplica las tres evoluciones y hace un solo disparo al caducar', () => {
    const { u, foe, use, turn } = arena((h) => { h.evolutions = ['s2_ejercito', 's2_eclipse']; });
    u.shadowEchoes = [];
    turn();
    expect(echoesOf(u)).toHaveLength(1);
    const [auto] = echoesOf(u);
    use('presencia', b);
    use('incision', target, auto!.id);
    use('incision', target, echoesOf(u)[1]!.id);
    turn(); turn(); turn();
    expect(foe.hp).toBe(200 - SPELLS.s2_incision!.dmg![0]);
    expect(echoesOf(u)).toHaveLength(1);
    expect(echoesOf(u)[0]!.attack).toBeUndefined();
    expect(u.shadowTurn?.ambush).toBe(true);

    const execute = arena((h) => { h.evolutions = ['s2_muerte']; });
    execute.use('presencia', a);
    execute.use('incision', target, echoesOf(execute.u)[0]!.id);
    execute.foe.hp = 1;
    const ap = execute.u.ap;
    execute.use('ocaso', execute.u.pos);
    expect(execute.u.ap).toBe(ap + 1);
    expect(execute.u.shadowTurn?.execution).toBe(true);
  });

  it('usa la cruz, consume Sentencia una sola vez y mantiene fija la zona al moverse el enemigo', () => {
    const { u, foe, extra, use } = arena((h) => { h.boons = ['s2_lluvia', 's2_sentencia']; });
    use('sentencia', target);
    expect(foe.shadowMarkedBy).toEqual([u.id]);
    use('presencia', a); use('presencia', b);
    use('lluvia', target, echoesOf(u)[0]!.id);
    use('incision', target, echoesOf(u)[1]!.id);
    foe.pos = at(4, 3);
    extra.pos = at(3, 2);
    const hp = foe.hp, otherHp = extra.hp;
    use('ocaso', u.pos);
    expect(foe.hp).toBe(hp - SPELLS.s2_lluvia!.dmg![0] - 12);
    expect(extra.hp).toBeLessThan(otherHp);
    expect(foe.shadowMarkedBy).toEqual([]);
  });
});
