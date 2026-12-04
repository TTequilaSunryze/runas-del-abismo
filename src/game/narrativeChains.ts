/** VS.MAP.02.04: reservas sobre el grafo existente, sin azar adicional ni contenido jugable ficticio. */
import { narrativeEvent } from '../content/narrativeEvents';
import type { ChainStart } from '../content/eventPilots';
import { expeditionNodeId, type EventRarity } from './expeditionMap';
import type { NarrativeReceipt, Event2State } from './events2';
import type { RunState } from './run';

export const CATACOMB_CHAINS = {
  'EVC.018':'EVC.018.B', 'EVC.028':'EVC.028.B', 'EVR.005':'EVR.005.B',
  'EVR.010':'EVR.010.B', 'EVL.003':'EVL.003.B',
} as const;
type Origin = keyof typeof CATACOMB_CHAINS;
export interface NarrativeChain {
  id:Origin; origin:Origin; title:string; continuation:string; zone:number; rarity:EventRarity;
  originInstance:string; reserved:{id:string;depth:number;index:number};
  mode:'individual'|'group'; status:'active'|'completed'|'lost';
  accepted:Record<string,{decision:string;result:string;receipt:NarrativeReceipt;hint:string;lostText:string}>;
  resolution?:Event2State;
}
const isOrigin=(id:string):id is Origin=>Object.hasOwn(CATACOMB_CHAINS,id);
export const isChainContinuation=(id:string)=>Object.values<string>(CATACOMB_CHAINS).includes(id);

/** Recorre exclusivamente las aristas alcanzables desde el nodo actual. */
export function futureUnknowns(run:RunState,depth=run.step,index=run.at):NarrativeChain['reserved'][] {
  if(run.mapV!==1||run.chainV!==1||run.zone!==0||run.arena)return [];
  let frontier=[index];
  const found:NarrativeChain['reserved'][]=[];
  for(let d=depth+1;d<run.map.length;d++){
    frontier=[...new Set(frontier.flatMap(i=>run.links[d-1]?.[i]??[]))].sort((a,b)=>a-b);
    for(const i of frontier)if(run.map[d]?.[i]==='event'){
      const id=expeditionNodeId(run.zone,d,i);
      if(!run.mapResolved?.[id]&&!run.mapUnknownEvents?.[id]&&!run.mapRewards?.[id]&&!run.narrativeChains?.some(c=>c.reserved.id===id))
        found.push({id,depth:d,index:i});
    }
  }
  return found;
}
/** Una definición inicial sólo se sortea si su continuación real y un destino viable existen. */
export function chainCanAppear(run:RunState,id:string):boolean {
  if(isChainContinuation(id))return false;
  if(!isOrigin(id))return true;
  const origin=narrativeEvent(id), target=narrativeEvent(CATACOMB_CHAINS[id]);
  return !!origin&&!!target&&origin.zone===run.zone&&target.zone===run.zone&&origin.rarity===target.rarity&&
    origin.sceneId===id&&target.sceneId===target.id&&
    (origin.mode==='individual'||origin.mode==='group')&&target.mode===origin.mode&&
    (id!=='EVC.018'||origin.mode==='individual')&&target.options.length>0&&
    origin.options.some(o=>o.startsChain&&o.startsChain.hint&&o.startsChain.lostText)&&
    !run.eventsSeen.includes(target.id)&&!run.narrativeChains?.some(c=>c.id===id)&&futureUnknowns(run).length>0;
}
export function canAcceptChain(run:RunState,id:string,start:ChainStart|undefined,mode:string,owner:string):boolean {
  if(!start)return true;
  if(!isOrigin(id)||!start.hint||!start.lostText||run.phase!=='event'||!run.event?.v2||
    run.event.id!==id||run.zone!==0||run.mapV!==1||run.chainV!==1||narrativeEvent(id)?.mode!==mode||
    run.map[run.step]?.[run.at]!=='event'||run.trail[run.step]!==run.at)return false;
  const existing=run.narrativeChains?.find(c=>c.id===id);
  if(existing)return existing.status==='active'&&existing.originInstance===run.event.v2.instance&&
    existing.mode===mode&&!Object.hasOwn(existing.accepted,owner);
  return chainCanAppear(run,id);
}
/** Se invoca únicamente tras una decisión validada por el motor; no aplica efectos. */
export function acceptChain(run:RunState,id:string,start:ChainStart,mode:'individual'|'group',owner:string,decision:string,result:string,receipt:NarrativeReceipt):void {
  if(!canAcceptChain(run,id,start,mode,owner)||!isOrigin(id))return;
  let chain=run.narrativeChains?.find(c=>c.id===id);
  if(!chain){
    // La última desconocida alcanzable deja disponibles las anteriores para otras historias.
    // Desempate estable por índice, sin consumir el RNG de la expedición.
    const reserved=futureUnknowns(run).at(-1)!;
    chain={id,origin:id,title:narrativeEvent(id)!.title,continuation:CATACOMB_CHAINS[id],zone:run.zone,rarity:narrativeEvent(id)!.rarity,
      originInstance:run.event!.v2!.instance,reserved,mode,status:'active',accepted:{}};
    (run.narrativeChains??=[]).push(chain);
  }
  chain.accepted[owner]={decision,result,receipt:structuredClone(receipt),hint:start.hint,lostText:start.lostText};
}
export const reservedChain=(run:RunState,nodeId:string)=>run.narrativeChains?.find(c=>c.zone===run.zone&&c.status==='active'&&c.reserved.id===nodeId);
export function continuationReady(chain:NarrativeChain):boolean {
  const target=narrativeEvent(chain.continuation);
  return chain.zone===0&&CATACOMB_CHAINS[chain.id]===chain.continuation&&!!target&&
    target.sceneId===chain.continuation&&target.mode===chain.mode&&target.zone===chain.zone&&target.rarity===chain.rarity&&target.options.length>0;
}
export const activeContinuation=(run:RunState,id:string)=>run.narrativeChains?.find(c=>c.zone===run.zone&&c.status==='active'&&c.continuation===id&&c.reserved.id===expeditionNodeId(run.zone,run.step,run.at));
export function completeChain(run:RunState,id:string,resolution:Event2State):void {
  const chain=activeContinuation(run,id);
  if(chain){chain.status='completed';chain.resolution=structuredClone(resolution);}
}
/** Al salir de la zona se conserva el historial sin transportar reservas ni entregar premios. */
export function closeChains(run:RunState):void {
  for(const chain of run.narrativeChains??[])if(chain.zone===run.zone&&chain.status==='active')chain.status='lost';
}
/** Proyección deliberadamente sin reserva, identificador de destino, rareza, recibos ni recompensas. */
export function chainJournal(run:RunState,owner:string) {
  return (run.narrativeChains??[]).filter(c=>Object.hasOwn(c.accepted,owner)).map(c=>{
    const accepted=c.accepted[owner]!, resolved=c.resolution?.participants.find(p=>p.owner===owner);
    // Un héroe aceptante que no llegó a participar no adquiere un desenlace ajeno.
    const status=c.status==='completed'&&!resolved?.receipt?'lost':c.status;
    return {title:c.title,status,text:status==='lost'?accepted.lostText:status==='completed'?resolved?.result??accepted.hint:accepted.hint};
  });
}
