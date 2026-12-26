import { CONSUMABLES } from '../content/boons';
import { CATACOMB_EVENTS, catacombEvents } from '../content/zona1/redesignedEvents';
import { clear, giveKey, hasMark, mark } from '../content/branching';
import { EVENT_PILOTS, type Event2Def, type EventCost, type PersonalEffect, type PersonalOption, type SharedOption } from '../content/eventPilots';
import { boon, healPct } from '../content/zona1/events';
import { NARRATIVE_EVENTS, narrativeEvent } from '../content/narrativeEvents';
import { pick } from '../core/rng';
import type { EventRarity } from './expeditionMap';
import type { GroupEvent, HeroSave, RunState } from './run';
import { acceptChain, activeContinuation, canAcceptChain, chainCanAppear, isChainContinuation } from './narrativeChains';
import { applyAll, applyFx, applyPick, fxProblem, hasMark as heroHasMark, pickCandidates, pickProblem, rollWeighted, type FxCtx } from './eventEffects';

export interface NarrativeReceipt {
  id:string;
  outcome:string;
  sceneCue?:string;
  consequences: {kind:'hp'|'gold'|'escofinas'|'boon'|'item'|'note'; amount:number; stat?:string; item?:string; text?:string}[];
  continued?:true;
}
interface Participant {
  owner: string;
  vote?: string;
  choice?: string;
  contribution?: 'pay' | 'pass';
  paid?: number;
  result?: string;
  receipt?:NarrativeReceipt;
  /** VS.MAP.02.08: selector integrado pendiente tras el clic inicial (no permite cambiar de decisión). */
  picking?: { chosen: string[] };
}

export interface Event2State {
  instance: string;
  participants: Participant[];
  protagonist?: string;
  winner?: string;
  /** Resultado colectivo narrativo aplicado; espera los recibos de Continuar. */
  narrativeResolved?: true;
}

export type EventDecision = { a: 'event2'; instance: string; op: 'choose' | 'vote' | 'pay' | 'pass' | 'continue' | 'pick'; option: string };

function definition(run: RunState, id: string): Event2Def | undefined {
  const narrative=narrativeEvent(id);
  if(narrative&&run.mapV===1&&(!isChainContinuation(id)||activeContinuation(run,id)))return narrative;
  if (catacombEvents(run) && Object.hasOwn(CATACOMB_EVENTS, id)) return CATACOMB_EVENTS[id];
  return Object.hasOwn(EVENT_PILOTS, id) ? EVENT_PILOTS[id] : undefined;
}

/** La rareza del nodo ya está tirada. El anfitrión decide cómo resolver una rareza sin candidatos según el perfil guardado. */
export function selectNarrativeEvent(run:RunState,rarity:EventRarity|undefined):string|undefined {
  if(run.mapV!==1||!run.eventV||run.arena||!rarity)return;
  const eligible=Object.values(NARRATIVE_EVENTS).filter(e=>!e.internal&&e.zone===run.zone&&e.rarity===rarity&&!run.eventsSeen.includes(e.id)&&(!e.requires||e.requires(run))&&chainCanAppear(run,e.id));
  return eligible.length>1?pick(run,eligible).id:eligible[0]?.id;
}

export function openEvent(run: RunState, id: string): GroupEvent {
  const event: GroupEvent = { id, votes: {} };
  const def = run.eventV && !run.arena ? definition(run, id) : undefined;
  if (!def) return event;
  const chain=activeContinuation(run,id);
  const participants = run.heroes.filter((h) => h.hp > 0&&(!chain||Object.hasOwn(chain.accepted,h.owner)))
    .sort((a, b) => b.hp - a.hp || (a.owner < b.owner ? -1 : Number(a.owner > b.owner)))
    .map(({ owner }) => ({ owner }));
  event.v2 = { instance: `${run.eventV}:${run.zone}:${run.step}:${run.at}:${id}`, participants };
  if (def.mode === 'protagonist') event.v2.protagonist = participants[0]?.owner;
  return event;
}

export function activeEvent2(run: RunState): { event: GroupEvent; state: Event2State; def: Event2Def } | undefined {
  const event = run.event;
  const def = event && definition(run, event.id);
  if (run.phase === 'event' && event?.v2 && def) return { event, state: event.v2, def };
}

function sharedProblem(run: RunState, option: SharedOption): string | undefined {
  const rule = option.requires;
  // Las consecuencias con coste (escofinas, oro) exigen que todos los participantes puedan pagarlas.
  const cur=run.event?.v2;
  if(option.party&&cur)for(const p of cur.participants){
    const h=run.heroes.find(x=>x.owner===p.owner);
    if(h&&fxProblem(run,h,option.party))return 'Esta decisión no está disponible';
  }
  if (rule && !hasMark(run, rule.mark) && !run.flags.includes(rule.orFlag)) return rule.need;
  const state=run.event?.v2;
  if(option.startsChain&&(!state?.participants[0]||!canAcceptChain(run,run.event!.id,option.startsChain,'group',state.participants[0].owner)))return 'Esta decisión no está disponible';
  return option.problem?.(run);
}

export function costAmount(hero: HeroSave, cost: EventCost): number {
  return cost.life !== undefined ? Math.ceil(hero.hp * cost.life) : cost.gold ?? 1;
}

export function costUnit(cost?: EventCost): string {
  if (cost?.item) return CONSUMABLES[cost.item]!.name.toLowerCase();
  return cost?.gold !== undefined ? 'oro' : 'vida';
}

function costProblem(hero: HeroSave, cost?: EventCost): string | undefined {
  if (!cost) return;
  const amount = costAmount(hero, cost);
  if (cost.item && !hero.bag2[cost.item]) return 'No tienes este consumible';
  if (cost.gold !== undefined && hero.gold < amount) return 'Oro insuficiente';
  if (cost.life !== undefined && hero.hp <= amount) return 'Vida insuficiente';
}

function pay(hero: HeroSave, cost: EventCost): number {
  const amount = costAmount(hero, cost);
  if (cost.gold !== undefined) hero.gold -= amount;
  else if (cost.item) hero.bag2[cost.item] = (hero.bag2[cost.item] ?? 0) - amount;
  else hero.hp -= amount;
  return amount;
}

function applyPersonal(run: RunState, hero: HeroSave, effect: PersonalEffect, ctx?: FxCtx): void {
  // Los catálogos históricos conservan su curación con reliquias y su bonificación directa.
  if (!ctx && effect.kind === 'heal') healPct(hero, effect.fraction);
  else if (!ctx && effect.kind === 'gold') hero.gold += effect.amount;
  else if (!ctx && effect.kind === 'escofinas') hero.escofinas=(hero.escofinas??0)+effect.amount;
  else if (!ctx && effect.kind === 'boon') boon(hero, effect.stat, effect.amount);
  else applyFx(run, hero, effect, ctx ?? { notes: [], src: run.event?.id ?? '' });
}

/** Presentación segura: el navegador sólo renderiza texto y disponibilidad, no el motivo ni los efectos. */
export function narrativeControls(run:RunState,owner:string) {
  if(!narrativeEvent(run.event?.id))return [];
  const p=activeEvent2(run)?.state.participants.find(x=>x.owner===owner);
  if(p?.picking)return [];
  // La operación sólo se expone en la fase de aportes, donde «aportar» y «no participar» comparten opción.
  return eventControls(run,owner).map(o=>({id:o.op==='pass'?`${o.id}:pass`:o.id,label:o.label,disabled:!!o.reason,...(o.op==='pay'||o.op==='pass'?{op:o.op}:{})}));
}
/** Selector integrado pendiente del jugador: candidatos visibles (sin efectos ni probabilidades). */
export function narrativePick(run:RunState,owner:string) {
  const active=activeEvent2(run),p=active?.state.participants.find(x=>x.owner===owner),hero=run.heroes.find(h=>h.owner===owner);
  if(!active||!p?.picking||!hero||p.receipt)return;
  const option=(active.def.options as readonly PersonalOption[]).find(o=>o.id===p.choice);
  if(!option?.pick)return;
  return {count:option.pick.count,chosen:p.picking.chosen,options:pickCandidates(hero,option.pick).map(c=>({...c,disabled:p.picking!.chosen.includes(c.id)}))};
}

function notesOf(ctx:FxCtx):NarrativeReceipt['consequences'] {
  return ctx.notes.map(text=>({kind:'note' as const,amount:0,text}));
}
function consequenceSnapshot(hero:HeroSave) {
  return {hp:hero.hp,gold:hero.gold,escofinas:hero.escofinas??0,boon:{...hero.boon},bag:{...hero.bag2}};
}
function appliedConsequences(hero:HeroSave,before:ReturnType<typeof consequenceSnapshot>):NarrativeReceipt['consequences'] {
  const result:NarrativeReceipt['consequences']=[];
  for(const kind of ['hp','gold','escofinas'] as const){
    const amount=(hero[kind]??0)-before[kind];if(amount)result.push({kind,amount});
  }
  for(const [stat,amount] of Object.entries(hero.boon)){
    const delta=amount-(before.boon[stat as keyof typeof before.boon]??0);
    if(delta)result.push({kind:'boon',stat,amount:delta});
  }
  for(const item of new Set([...Object.keys(before.bag),...Object.keys(hero.bag2)])){
    const amount=(hero.bag2[item]??0)-(before.bag[item]??0);
    if(amount)result.push({kind:'item',item,amount});
  }
  return result;
}

// Los beneficios colectivos se mantienen. No se carga un coste ni se sustituye
// nada en nombre de un jugador que no está en la decisión.
function safeForAbsent(fx: PersonalEffect): boolean {
  switch (fx.kind) {
    case 'hurt': case 'goldHalf': case 'useHealItem': case 'swap': return false;
    case 'gold': case 'escofinas': case 'boon': return fx.amount >= 0;
    default: return true;
  }
}
function applyShared(run: RunState, option: SharedOption, present: readonly string[]): void {
  const chain=run.event&&activeContinuation(run,run.event.id);
  for (const effect of option.effects ?? []) {
    switch (effect.kind) {
      case 'ambush': run.ambush = true; break;
      case 'secret': giveKey(run); break;
      case 'mark': mark(run, effect.key); break;
      case 'clear': clear(run, effect.key); break;
      case 'party':
        for (const hero of run.heroes) if ((present.includes(hero.owner)||safeForAbsent(effect.effect))&&hero.hp > 0&&(!chain||Object.hasOwn(chain.accepted,hero.owner))) applyPersonal(run, hero, effect.effect);
        break;
    }
  }
}

/** La vista presenta los mismos permisos que vuelve a comprobar el anfitrión. */
export function eventControls(run: RunState, owner: string) {
  const active = activeEvent2(run);
  if (!active || active.event.result||active.state.narrativeResolved) return [];
  const { def, state } = active;
  const hero = run.heroes.find((h) => h.owner === owner && h.hp > 0);
  const p = state.participants.find((x) => x.owner === owner);
  const unavailable = !hero || !p ? 'No participas en este encuentro' : undefined;
  if (def.mode === 'individual' || def.mode === 'protagonist') {
    return def.options.map((option) => ({
      ...option, op: 'choose' as const, reason: unavailable || (def.mode === 'protagonist' && state.protagonist !== owner ? 'Decide el protagonista' :
        p?.choice ? 'Ya elegiste' : hero && option.classes && !option.classes.ids.includes(hero.cls) ? option.classes.need :
        hero && option.needMark && !heroHasMark(hero, option.needMark) ? 'Requisito' :
        hero && (option.problem?.(run, hero) || costProblem(hero, option.cost) || fxProblem(run, hero, [...(option.base ?? []), ...(option.outcomes ? [] : option.effects ?? [])]) ||
          (option.pick && pickProblem(hero, option.pick, option.pick.transform)) ||
          (option.startsChain&&(!canAcceptChain(run,active.event.id,option.startsChain,def.mode,owner)?'Esta decisión no está disponible':undefined)))), selected: p?.choice === option.id,
    }));
  }
  const options: readonly SharedOption[] = def.options;
  if (state.winner) {
    const option = options.find((x) => x.id === state.winner);
    if (!option?.contribution) return [];
    const { cost, label, single } = option.contribution;
    const reason = unavailable || (p?.contribution ? 'Ya respondiste' : undefined);
    const funded = single && state.participants.some((x) => x.contribution === 'pay');
    return [
      { id: option.id, label, hint: 'Solo tú pagas este coste.', op: 'pay' as const, cost, reason: reason || (funded ? 'Ya se cubrió el aporte' : undefined) || sharedProblem(run, option) || (hero && costProblem(hero, cost)), selected: p?.contribution === 'pay' },
      { id: option.id, label: 'No participar', hint: 'Conservas tus recursos.', op: 'pass' as const, cost: undefined, reason, selected: p?.contribution === 'pass' },
    ];
  }
  return options.map((option) => ({
    ...option, op: 'vote' as const, cost: option.contribution?.cost,
    reason: unavailable || (p?.vote ? 'Voto confirmado' : sharedProblem(run, option)),
    selected: p?.vote === option.id,
  }));
}

/** Resuelve la decisión personal de un participante (efectos, variante aleatoria, selector y recibo). */
function resolvePersonal(run: RunState, active: NonNullable<ReturnType<typeof activeEvent2>>, participant: Participant, hero: HeroSave, control: ReturnType<typeof eventControls>[number] & PersonalOption, picked?: string[]): void {
  const narrative=narrativeEvent(active.event.id);
  const before=narrative?consequenceSnapshot(hero):undefined;
  const ctx:FxCtx={notes:[],src:active.event.id,...(picked?{picked}:{})};
  if (control.cost) participant.paid = pay(hero, control.cost);
  if(control.pick&&picked)applyPick(run,hero,control.pick,picked,ctx,control.pick.transform);
  for(const effect of control.base??[])applyPersonal(run,hero,effect,ctx);
  const outcomes=control.outcomes;
  const outcome=outcomes?.length?rollWeighted(run,outcomes):undefined;
  const deserved=!!control.marked&&(heroHasMark(hero,'altruista')||heroHasMark(hero,'respeto'));
  for (const effect of (deserved?control.marked!.effects:outcome?outcome.effects:control.effects) ?? []) applyPersonal(run, hero, effect, narrative?ctx:undefined);
  participant.choice = control.id;
  participant.result = (deserved?control.marked!.result:undefined)??outcome?.result??control.apply?.(run, hero)??control.result;
  delete participant.picking;
  if(narrative&&before) {
    const sceneCue=outcome?.sceneCue??control.sceneCue;
    participant.receipt={id:`${active.state.instance}:${participant.owner}`,outcome:outcome?.id??control.id,consequences:[...appliedConsequences(hero,before),...notesOf(ctx)],...(sceneCue?{sceneCue}:{})};
    if(control.startsChain&&active.def.mode==='individual')acceptChain(run,active.event.id,control.startsChain,'individual',participant.owner,control.id,participant.result,participant.receipt);
  }
}

export function decideEvent(run: RunState, owner: string, action: EventDecision): string | null {
  const active = activeEvent2(run);
  if (!active || active.event.result || action.instance !== active.state.instance) return 'El encuentro ya no está disponible';
  const participant = active.state.participants.find((x) => x.owner === owner);
  const hero = run.heroes.find((h) => h.owner === owner);
  const narrative=narrativeEvent(active.event.id);
  if(action.op==='continue'){
    if(!narrative||!participant?.receipt||participant.receipt.continued||action.option!==participant.receipt.id)return 'La decisión ya no está disponible';
    participant.receipt.continued=true;return null;
  }
  if(action.op==='pick'){
    // Selector integrado: la decisión ya está fijada; sólo se completa la selección, sin repetir tiradas.
    const choice=participant?.picking&&!participant.receipt?(active.def.options as readonly PersonalOption[]).find(o=>o.id===participant.choice):undefined;
    if(!choice?.pick||!hero||!participant?.picking)return 'Esta decisión no está disponible';
    if(!pickCandidates(hero,choice.pick).some(c=>c.id===action.option)||participant.picking.chosen.includes(action.option))return 'Esta decisión no está disponible';
    participant.picking.chosen.push(action.option);
    if(participant.picking.chosen.length>=choice.pick.count)
      resolvePersonal(run,active,participant,hero,{...choice,op:'choose' as const,reason:undefined,selected:true},[...participant.picking.chosen]);
    return null;
  }
  const control = eventControls(run, owner).find((x) => x.id === action.option && x.op === action.op);
  if (!control || !participant || !hero) return 'Decisión no válida';
  if (control.reason) return narrative?'Esta decisión no está disponible':control.reason;
  if (control.op === 'vote') participant.vote = control.id;
  else if (control.op === 'pass') participant.contribution = 'pass';
  else if (control.op === 'pay') {
    participant.paid = pay(hero, control.cost);
    participant.contribution = 'pay';
  } else {
    const personal=control as typeof control & PersonalOption;
    if(narrative&&personal.pick){participant.choice=control.id;participant.picking={chosen:[]};return null;}
    resolvePersonal(run,active,participant,hero,personal);
  }
  return null;
}

/** Cierra solo con decisiones confirmadas. La presencia afecta la espera, no invalida votos emitidos. */
export function settleEvent2(run: RunState, host: string, present: readonly string[], force = false): boolean {
  const active = activeEvent2(run);
  if (!active || active.event.result) return false;
  const { event, state, def } = active;
  const narrative=narrativeEvent(event.id);
  const waiting = state.participants.filter((p) => present.includes(p.owner));
  const finish = (result: string): true => { event.result = result; return true; };
  const shared=narrative&&(def.mode==='group'||def.mode==='mixed');
  // Sólo los encuentros grupales narrativos usan esta segunda fase de lectura;
  // los eventos históricos conservan su votación y cierre originales.
  if(shared&&state.narrativeResolved){
    if((run.coop ? waiting : state.participants).some(p=>!p.receipt?.continued))return false;
    return finish('El grupo continúa su expedición.');
  }
  if (def.mode === 'individual') {
    if(narrativeEvent(event.id)){
      if((run.coop ? waiting : state.participants).some(p=>!p.receipt?.continued))return false;
      return finish('El grupo continúa su expedición.');
    }
    if (!force && waiting.some((p) => !p.choice)) return false;
    return finish(state.participants.some((p) => p.choice) ? 'Se han aplicado las decisiones individuales.' : 'El encuentro termina sin decisiones.');
  }
  if (def.mode === 'protagonist') {
    const lead = state.participants.find((p) => p.owner === state.protagonist);
    if (lead?.result) return finish(lead.result);
    if (lead && present.includes(lead.owner)) return force ? finish('El encuentro termina sin decisión.') : false;
    if (!waiting.length) return finish('El encuentro termina sin decisión.');
    state.protagonist = waiting[0]!.owner;
    return true;
  }
  const options: SharedOption[] = def.options.filter((o) => !sharedProblem(run, o));
  const before= shared?new Map(run.heroes.map(h=>[h.owner,consequenceSnapshot(h)])):undefined;
  const ctxs=new Map(state.participants.map(p=>[p.owner,{notes:[],src:event.id} as FxCtx]));
  function finishGroup(result:string,option?:SharedOption):true {
    if(!before)return finish(result);
    state.narrativeResolved=true;
    for(const p of state.participants){
      const h=run.heroes.find(hero=>hero.owner===p.owner),snapshot=before.get(p.owner);
      p.result=result;
      p.receipt={id:`${state.instance}:${p.owner}`,outcome:option?.id??'sin-decision',consequences:h&&snapshot?[...appliedConsequences(h,snapshot),...notesOf(ctxs.get(p.owner)!)]:[]};
      if(option?.startsChain)acceptChain(run,event.id,option.startsChain,'group',p.owner,option.id,result,p.receipt);
    }
    return true;
  }
  if (!state.winner) {
    if (!force && waiting.some((p) => !p.vote)) return false;
    const count = (id: string) => state.participants.filter((p) => p.vote === id).length;
    const max = Math.max(0, ...options.map((o) => count(o.id)));
    if (!max) return finishGroup('La votación termina sin una decisión.');
    const tied = options.filter((o) => count(o.id) === max);
    const hostVote = state.participants.find((p) => p.owner === host)?.vote;
    state.winner = (tied.find((o) => o.id === hostVote) ?? tied[0]!).id;
    // Con un único participante, el sacrificio voluntario usa su adaptación individual (sin fase de aportes).
    const won=options.find((o) => o.id === state.winner);
    if (won?.contribution && !(won.solo && state.participants.length===1)) return true;
  }
  const option: SharedOption | undefined = options.find((o) => o.id === state.winner) ?? (def.options as readonly SharedOption[]).find((o) => o.id === state.winner);
  if (!option) return finishGroup('La opción elegida ya no está disponible.');
  const solo=!!option.solo&&state.participants.length===1;
  if (option.contribution&&!solo) {
    const paid = state.participants.some((p) => p.contribution === 'pay');
    if (!force && !(option.contribution.single && paid) && waiting.some((p) => !p.contribution)) return false;
    if (!paid) return shared?finishGroup('Nadie da un paso al frente. El sello sigue esperando su tributo.'):finish('Nadie aceptó el coste. El trato queda sin efecto.');
  }
  applyShared(run, option, present);
  const chain=activeContinuation(run,event.id);
  const heroes=state.participants.map(p=>run.heroes.find(h=>h.owner===p.owner)).filter((h):h is HeroSave=>!!h&&h.hp>0&&(!chain||Object.hasOwn(chain.accepted,h.owner)));
  // Tirada colectiva única: todos comparten la misma variante, con consecuencias personales.
  const outcome=option.outcomes?.length?rollWeighted(run,option.outcomes):undefined;
  const volunteers=new Set(state.participants.filter(p=>p.contribution==='pay').map(p=>p.owner));
  for(const h of heroes){
    const ctx=ctxs.get(h.owner)!;
    if(solo){applyAll(run,h,option.solo!.party,ctx);continue;}
    const party = (effects: typeof option.party) =>
      applyAll(run,h,present.includes(h.owner) ? effects : effects?.filter(safeForAbsent),ctx);
    party(option.party);
    party(outcome?.party);
    if(option.variant&&chain)party(option.variant[chain.accepted[h.owner]?.decision??'']);
    if(option.volunteer){
      if(volunteers.has(h.owner))applyAll(run,h,option.volunteer.fx,ctx);
      else party(option.volunteer.others);
    }
  }
  const fight=outcome?.fight??option.fight;
  if(fight&&shared)run.eventFight={source:event.id,spec:fight,wave:0,owners:heroes.map(h=>h.owner)};
  if(shared)return finishGroup((solo?option.solo!.result:undefined)??outcome?.result??option.apply?.(run)??option.result,option);
  return finishGroup(`${option.label}. ${option.apply?.(run) ?? option.result}`,option);
}
