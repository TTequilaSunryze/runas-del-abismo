import { describe, expect, it, vi } from 'vitest';
import { makeEnemy } from '../src/content/enemies';
import { SPELLS } from '../src/core/classes/spells';
import { cast, createCombat, current, endTurn, spellOf } from '../src/core/combat/engine';
import { chargePlan, isAvatar, mutationCells, mutationCount, mutationLevel, mutationOption, mutationSpell } from '../src/core/combat/metamorphosis';
import type { MutationRegion, Pos } from '../src/core/state';
import { heroSpec, newRun, type HeroSave, type RunState } from '../src/game/run';
import { Session } from '../src/game/session';
import type { Transport } from '../src/net/transport';

const pos = (x: number, y: number): Pos => ({ x, y });
const build = { owner: 'a', name: 'Brasa', cls: 'barbaro' as const, routes: ['base'] };
function arena(tweak?: (h: HeroSave) => void, points = [pos(3, 2), pos(5, 2), pos(8, 4)]) {
  const h = newRun('BARB', 9, [build]).heroes[0]!;
  tweak?.(h);
  const { state: c } = createCombat({ seed: 9, w: 10, h: 6, obstacles: [], units: [
    heroSpec(h, pos(2, 2)), ...points.map((p) => makeEnemy('esqueleto', p)),
  ] });
  c.deploy = null;
  const [u, ...foes] = c.units;
  c.turn = c.order.indexOf(u!.id);
  Object.assign(u!, { crit: 0, ap: 20 });
  for (const foe of foes) Object.assign(foe, { hp: 150, maxHp: 150, armor: 0, shield: 0, traits: [], statuses: {} });
  const use = (id: string, at = u!.pos, region?: MutationRegion) => cast(c, u!.id, 'b2_' + id, at, { region });
  const turn = () => {
    for (let i = 0; i < c.order.length && !c.over; i++) {
      endTurn(c, current(c)!.id);
      if (current(c) === u) break;
    }
    u!.ap = 20;
  };
  return { c, h, u: u!, foes, use, turn };
}

describe('Metamorfosis abisal', () => {
  it('versiona el kit y conserva la Furia en las expediciones antiguas', () => {
    const { h, u } = arena();
    expect(u.fury).toBeUndefined();
    expect([u.maxHp, u.armor, u.power, u.maxAp, u.maxMp, u.initiative]).toEqual([60,1,0,6,3,11]);
    expect(u.spells.filter((sp) => sp.charges === undefined).map((sp) => sp.id)).toEqual(['b2_desgarrar','b2_embestida','b2_sacrificio']);
    delete h.classV;
    expect(heroSpec(h).fury).toBe(0);
    expect(heroSpec(h).spells.map((sp) => sp.id)).toContain('b_tajo');
  });

  it('valida PA, vida, escudo, parte ya sacrificada y requisito de Corazón de forma atómica', () => {
    const { use, u, turn } = arena();
    u.shield = 15;
    expect(use('sacrificio', u.pos, 'corazon').ok).toBe(false);
    expect(use('sacrificio').ok).toBe(false);
    expect([u.ap,u.hp,u.shield]).toEqual([20,60,15]);
    expect(use('sacrificio',u.pos,'brazos').ok).toBe(true);
    expect([u.ap,u.hp,u.shield]).toEqual([19,54,15]);
    // VS.HERO.01: sin límite por turno, pero cada parte una sola vez por combate
    expect(use('sacrificio',u.pos,'piernas').ok).toBe(true);
    expect(use('sacrificio',u.pos,'brazos').ok).toBe(false);
    turn(); u.hp = 6;
    expect(use('sacrificio',u.pos,'torso').ok).toBe(false);
    expect([u.ap,u.hp]).toEqual([20,6]);
  });

  it('completa Avatar en cuatro turnos y no traslada mutaciones al siguiente combate', () => {
    const { h, u, use, turn } = arena();
    for (const region of ['brazos', 'piernas', 'corazon', 'torso'] as const) {
      expect(use('sacrificio',u.pos,region).ok).toBe(true);
      if (region !== 'torso') { expect(isAvatar(u)).toBe(false); turn(); }
    }
    expect(mutationCount(u)).toBe(4);
    expect(isAvatar(u)).toBe(true);
    expect(u.hp).toBe(36);
    expect([u.maxAp, u.maxMp, u.mp]).toEqual([8, 5, 5]);
    expect(heroSpec(h).metamorphosis).toBeUndefined();
    expect(JSON.parse(JSON.stringify(u)).metamorphosis.levels).toEqual(u.metamorphosis!.levels);
  });

  it('comparte la geometría de Garras con la previsualización y cura 4 PV por golpe', () => {
    const { c, u, foes, use } = arena(undefined, [pos(3,2),pos(4,2),pos(3,3)]);
    use('sacrificio',u.pos,'brazos');
    const def = mutationSpell(u, spellOf(u,'b2_desgarrar')!);
    expect(mutationCells(c,u,def,foes[0]!.pos)).toEqual([pos(3,2),pos(4,2),pos(3,3),pos(3,1)]);
    expect(use('desgarrar',foes[0]!.pos).ok).toBe(true);
    // 20 de Desgarrar + 4 de Brazos en las tres casillas ocupadas; tres golpes curan 12 (tope en la vida máxima)
    expect(foes.map((f) => f.hp)).toEqual([126,126,126]);
    expect(u.hp).toBe(60);
    u.hp = 40;
    use('desgarrar',foes[0]!.pos);
    expect(u.hp).toBe(52);
  });

  it('permite atravesar solo con Piernas y da PM de Cazador (Avatar ya no daña al atravesar)', () => {
    const { c,u,foes,use } = arena((h) => { h.evolutions = ['b2_cazador']; });
    expect(chargePlan(c,u,pos(4,2))).toBeNull();
    u.metamorphosis = { levels: { brazos:1,piernas:2,torso:1,corazon:1 } };
    expect(chargePlan(c,u,pos(5,2))?.to).toEqual(pos(4,2));
    const mp = u.mp;
    expect(use('embestida',pos(5,2)).ok).toBe(true);
    expect(u.pos).toEqual(pos(4,2));
    expect(foes.map((f) => f.hp)).toEqual([150,132,150]);
    expect(u.mp).toBe(mp + 1);
    expect(use('embestida',pos(5,2)).ok).toBe(false);
  });

  it('aplica Espinas y represalia limitada, y Último titán solo ante un ataque letal', () => {
    const { c,u,foes,use } = arena((h) => { h.boons = ['b2_espinas']; h.evolutions = ['b2_titan']; });
    u.metamorphosis = { levels:{ torso:1 }};
    use('espinas');
    const foe = foes[0]!;
    const attack = foe.spells.find((x) => SPELLS[x.id]?.target === 'enemy' && SPELLS[x.id]?.dmg)!;
    c.turn = c.order.indexOf(foe.id);
    foe.ap = 99;
    expect(cast(c,foe.id,attack.id,u.pos).ok).toBe(true);
    expect(foe.hp).toBe(140);
    expect(foe.statuses.bleed?.turns).toBe(2);
    attack.cd = 0; delete attack.uses;
    u.hp = 1; u.shield = 0;
    expect(cast(c,foe.id,attack.id,u.pos).ok).toBe(true);
    expect(u.hp).toBe(1);
    expect(u.shield).toBe(15);
    expect(foe.hp).toBe(140);
    c.turn = c.order.indexOf(u.id);
    expect(use('sacrificio',u.pos,'brazos').ok).toBe(false);
  });

  it('resuelve runas de Sacrificio con el coste y el nivel efectivos', () => {
    const { u,use,turn } = arena((h) => {
      h.skillRunes = { b2_sacrificio: { mod:'r2_b_adaptativa', tf:'r2_b_aberrante' } };
    });
    const def = spellOf(u,'b2_sacrificio')!;
    expect(mutationOption(u,def,'brazos').cost).toBe(4);
    use('sacrificio',u.pos,'brazos');
    turn();
    expect(mutationOption(u,def,'brazos').cost).toBe(6);
    use('sacrificio',u.pos,'brazos');
    expect(mutationCount(u)).toBe(1);
    expect(mutationLevel(u,'brazos')).toBe(2);
    expect(mutationSpell(u,spellOf(u,'b2_desgarrar')!).range).toEqual([1,2]);
    expect(u.hp).toBe(50);
    const regen = arena((h) => { h.skillRunes = { b2_sacrificio: { tf:'r2_b_corrupta' } }; });
    regen.use('sacrificio',regen.u.pos,'torso');
    regen.turn(); regen.turn(); regen.turn();
    expect(regen.u.hp).toBe(58);
  });

  it('combina Colmillo, Carnicería, Hambre y la recuperación de Mandíbula', () => {
    const { u,foes,use } = arena((h) => {
      h.boons = ['b2_mandibula']; h.evolutions = ['b2_hambre'];
      h.skillRunes = { b2_desgarrar: { mod:'r2_b_colmillo',tf:'r2_b_carniceria' } };
    }, [pos(3,2),pos(4,2),pos(8,4)]);
    u.metamorphosis = { levels:{ brazos:1 }};
    u.hp = 30;
    foes[0]!.armor = 2;
    // 20 + 4 de Brazos − 2 de armadura + 2 de Colmillo; dos golpes (objetivo y detrás) curan 8
    expect(use('desgarrar',foes[0]!.pos).ok).toBe(true);
    expect(foes[0]!.hp).toBe(126);
    expect(foes[1]!.statuses.bleed?.turns).toBe(2);
    expect(u.hp).toBe(38);
    foes[0]!.hp = 1;
    use('mandibula',foes[0]!.pos);
    // golpes (+4 cada uno), remate (+2), Hambre (+8) y Mandíbula (+8), con tope en la vida máxima
    expect(u.hp).toBe(60);
    // Mandíbula 24 + 4 y Hambre 8 + 4 sobre el enemigo de detrás
    expect(foes[1]!.hp).toBe(86);
  });

  it('previsualiza Salto, consume Hemorragia una vez y calcula Catástrofe por región', () => {
    const { c,u,foes,use } = arena((h) => { h.boons = ['b2_salto','b2_catastrofe','b2_hemorragia']; },
      [pos(3,3),pos(4,2),pos(8,4)]);
    u.metamorphosis = { levels:{ brazos:1,piernas:1 }};
    const leap = spellOf(u,'b2_salto')!;
    expect(mutationCells(c,u,leap,pos(3,2))).toContainEqual(foes[0]!.pos);
    expect(use('hemorragia').ok).toBe(true);
    expect(use('salto',pos(3,2)).ok).toBe(true);
    // Salto: 12 de aterrizaje + 4 de Brazos
    expect(foes.map((f) => f.hp)).toEqual([134,134,150]);
    expect(use('catastrofe').ok).toBe(true);
    // Catástrofe: 24 + 8 por dos partes + 4 de Brazos; Hemorragia suma 12 al primer golpe directo
    expect(foes.map((f) => f.hp)).toEqual([86,98,150]);
    expect(u.metamorphosis.blood).toBeUndefined();
  });

  it('sincroniza mutaciones de dos Bárbaros y valida región y turno en el anfitrión', () => {
    vi.useFakeTimers();
    const bus = new Map<string, Map<string, (p: unknown, from: string) => void>>();
    const transport = (id: string): Transport => {
      const listeners = new Map<string, (p: unknown, from: string) => void>();
      bus.set(id, listeners);
      return {
        kind: 'local', on: (event, callback) => { listeners.set(event, callback); },
        send: (event, payload) => { for (const [owner, handlers] of bus) if (owner !== id) handlers.get(event)?.(structuredClone(payload), id); },
        setPresence: () => undefined,
        peers: () => [...bus.keys()].filter((owner) => owner !== id).map((owner) => ({ id: owner, data: { host: owner === 'a' } })),
        onPeers: () => undefined,
        leave: () => { bus.delete(id); },
        connected: () => true,
      };
    };
    const host = new Session(transport('a'), 'a', 'BARB', true, 's');
    const guest = new Session(transport('b'), 'b', 'BARB', false, 's');
    try {
      const run = newRun('BARB', 9, [build, { ...build, owner:'b' }]);
      const { state:c } = createCombat({ seed:8,w:9,h:7,obstacles:[],units:[
        heroSpec(run.heroes[0]!,pos(2,2)),heroSpec(run.heroes[1]!,pos(3,2)),makeEnemy('esqueleto',pos(6,2)),
      ] });
      const a=c.units[0]!, b=c.units[1]!;
      c.deploy=null; c.turn=c.order.indexOf(b.id); run.phase='combat'; run.combat=c;
      b.ap=6;
      host.resume(run);
      const act = (region: MutationRegion) => guest.act({a:'cast',spell:'b2_sacrificio',at:b.pos,region});
      act('corazon'); act('invalida' as MutationRegion);
      expect(host.run!.combat!.units[1]!.hp).toBe(60);
      act('piernas');
      expect(mutationCount(host.run!.combat!.units.find((u)=>u.id===a.id)!)).toBe(0);
      expect(mutationLevel(guest.run!.combat!.units[1]!, 'piernas')).toBe(1);
      expect(guest.run!.combat!.units[1]!.hp).toBe(54);
      host.resume(JSON.parse(JSON.stringify(host.run)) as RunState);
      expect(mutationLevel(guest.run!.combat!.units[1]!, 'piernas')).toBe(1);
    } finally { host.leave(); guest.leave(); vi.useRealTimers(); }
  });

  it('respeta Arrolladora, Depredador y Devoradora', () => {
    const crush = arena((h) => { h.skillRunes = { b2_embestida:{ mod:'r2_b_tendones',tf:'r2_b_arrolladora' } }; });
    expect(spellOf(crush.u,'b2_embestida')!.range[1]).toBe(4);
    crush.use('embestida',crush.foes[0]!.pos);
    expect(crush.foes[0]!.pos).toEqual(pos(3,3));
    const hunt = arena((h) => { h.skillRunes = { b2_embestida:{ tf:'r2_b_depredador' } }; });
    hunt.u.metamorphosis = { levels:{piernas:1} };
    hunt.foes[0]!.hp = 1;
    const ap = hunt.u.ap;
    hunt.use('embestida',hunt.foes[0]!.pos);
    expect(hunt.u.ap).toBe(ap);
    const devour = arena((h) => { h.skillRunes = { b2_desgarrar:{ tf:'r2_b_devoradora' } }; },[pos(3,2),pos(2,3),pos(1,2)]);
    devour.foes[0]!.hp = 1; devour.foes[2]!.hp = 1;
    devour.use('desgarrar',devour.foes[0]!.pos);
    expect(devour.foes[1]!.hp).toBe(140);
    devour.use('desgarrar',devour.foes[2]!.pos);
    expect(devour.foes[1]!.hp).toBe(140);
  });
});
