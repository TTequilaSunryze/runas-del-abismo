import { narrativeEvent } from '../content/narrativeEvents';
import { narrativeControls, narrativePick, activeEvent2, type NarrativeReceipt } from '../game/events2';
import { statLabel } from '../game/eventEffects';
import { heroMaxHp, type RunState } from '../game/run';
import { STAT_NAME, type StatKey } from '../core/items/items';
import { CONSUMABLES } from '../content/boons';
import { createEventScene } from '../render/eventScene';
import { EVENT_SCENES } from '../render/eventScenes';
import { esc, ui } from './ctx';
import { iconUrl } from './gameicons';
import { NarrativeSubmission } from './narrativeSubmission';
import { narrativeShell,narrativeHeading,narrativeCopy,narrativeOption } from './narrativePresentation';
import { mountRelicBar } from './relicView';
import './narrativeEvent.css';

let instance='', container:HTMLElement|undefined, scene:Awaited<ReturnType<typeof createEventScene>>|undefined;
let revision=0,cueReceipt='',shownReceipt='';
const submission=new NarrativeSubmission();
let retryTimer:ReturnType<typeof setTimeout>|undefined;
function cancelRetry():void{if(retryTimer!==undefined){clearTimeout(retryTimer);retryTimer=undefined;}}
/** La animación conserva su tiempo y canvas durante envío y recibo. */
export function disposeNarrativeEvent():void {
  revision++;scene?.dispose();scene=undefined;container?.remove();container=undefined;instance='';cueReceipt='';shownReceipt='';
  cancelRetry();submission.reset();
  ui.root.classList.remove('narrative-mode');
}
if(typeof window!=='undefined')window.addEventListener('pagehide',disposeNarrativeEvent);

function consequenceText(c:NarrativeReceipt['consequences'][number]):string {
  if(c.kind==='note')return c.text??'';
  if(c.kind==='boon')return `${c.amount>0?'+':''}${c.amount} ${statLabel(c.stat??'')}`;
  const label=c.kind==='hp'?'vida':c.kind==='escofinas'?'escofinas':c.kind==='gold'?'oro':c.kind==='item'?(CONSUMABLES[c.item??'']?.name??c.item??'consumible'):STAT_NAME[c.stat as StatKey]??c.stat??'atributo';
  return `${c.amount>0?'+':''}${c.amount} ${label}`;
}
export function chooseNarrativeOption(run:RunState,id:string,expectedInstance:string):void {
  const session=ui.session;
  const control=narrativeControls(run,ui.myId).find(o=>o.id===id&&!o.disabled);
  const picking=narrativePick(run,ui.myId)?.options.some(o=>o.id===id&&!o.disabled);
  if(!session||session.run!==run||expectedInstance!==instance||activeEvent2(run)?.state.instance!==instance||(!control&&!picking))return;
  if(!session.t.connected()||!session.hostPresent()){renderNarrativeEvent(run);return;}
  if(!submission.begin(instance,id))return;
  // Bloquear antes de enviar: incluso un transporte local puede responder de forma síncrona.
  renderNarrativeEvent(run);
  cancelRetry();
  const token=instance;
  const retry=()=>{
    retryTimer=undefined;
    const now=session.run;
    if(ui.session!==session||!now||activeEvent2(now)?.state.instance!==token)return;
    submission.timeout(token,id);
    // Si la respuesta se perdió, se solicita el estado y sólo se permite reenviar la misma elección.
    if(!session.isHost&&session.t.connected())try{session.t.send('syncreq',null);}catch{/* el reintento seguirá disponible */}
    if(session.run&&activeEvent2(session.run)?.state.instance===token)renderNarrativeEvent(session.run);
  };
  retryTimer=setTimeout(retry,6000);
  const mode=activeEvent2(run)?.def.mode;
  const op=picking?'pick':control?.op??(mode==='individual'?'choose':'vote');
  try {session.act({a:'event2',instance:token,op,option:op==='pass'?id.replace(/:pass$/,''):id});}
  catch {cancelRetry();retry();}
}
/** Única pantalla para las entradas del catálogo que disponen de escena aprobada. */
export function renderNarrativeEvent(run:RunState):boolean {
  const active=activeEvent2(run),def=narrativeEvent(run.event?.id);
  // Grupal reutiliza exclusivamente el voto ya previsto en Event2; no se crean modos nuevos.
  if(!active||!def||(def.mode!=='individual'&&def.mode!=='group'&&def.mode!=='mixed')){disposeNarrativeEvent();return false;}
  const config=EVENT_SCENES[def.sceneId];
  if(!config){disposeNarrativeEvent();return false;}
  if(instance!==active.state.instance||!container?.isConnected){
    disposeNarrativeEvent();
    instance=active.state.instance;
    ui.root.classList.add('narrative-mode');
    ui.root.innerHTML=narrativeShell;
    container=ui.root.querySelector<HTMLElement>('.narrative-event')!;
    container.classList.toggle('static-scene',!config.effects.some(e=>e.enabled));
    container.addEventListener('keydown',e=>{if(e.repeat&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();}},true);
    const canvas=container.querySelector<HTMLCanvasElement>('canvas')!;
    canvas.style.backgroundImage=`url("${config.background}")`;
    const token=++revision;
    void createEventScene(canvas,config).then(s=>{
      if(token!==revision||!canvas.isConnected){s.dispose();return;}
      scene=s;canvas.dataset.ready='true';
    }).catch(error=>{if(token===revision){canvas.dataset.error='true';console.error(error);}});
  }
  const hero=run.heroes.find(h=>h.owner===ui.myId);
  const p=active.state.participants.find(x=>x.owner===ui.myId);
  const pickState=narrativePick(run,ui.myId);
  const options=pickState?pickState.options.map(o=>({id:o.id,label:o.label,disabled:o.disabled})):narrativeControls(run,ui.myId);
  submission.reconcile(instance,!!p?.receipt||!p,options.filter(o=>!o.disabled).map(o=>o.id));
  if(!submission.submitting)cancelRetry();
  container.dataset.state=p?.receipt?.continued?'completed':p?.receipt?'resolved':submission.submitting?'submitting':'presenting';
  const hud=container.querySelector<HTMLElement>('.narrative-hud')!;
  hud.innerHTML=hero?`<span>${esc(hero.name)}</span><span><img src="${iconUrl('vida')}" alt="Vida"> ${hero.hp}/${heroMaxHp(hero)}</span><span><img src="${iconUrl('escofinas')}" alt="Escofinas"> ${hero.escofinas??0}</span>`:'';
  const panel=container.querySelector<HTMLElement>('.narrative-panel')!;
  const heading=narrativeHeading(def.title);
  if(p?.receipt){
    // Punto de extensión para efectos puntuales de próximos escenarios; el piloto no define señales.
    if(p.receipt.sceneCue&&cueReceipt!==p.receipt.id){
      cueReceipt=p.receipt.id;container.querySelector('canvas')?.dispatchEvent(new CustomEvent('event-scene-cue',{detail:{cue:p.receipt.sceneCue,receipt:cueReceipt}}));
    }
    const outcomes=p.receipt.consequences;
    panel.innerHTML=`${heading}${narrativeCopy(p.result??'')}<section class="narrative-receipt" aria-label="Consecuencias aplicadas"><h2>Consecuencias</h2>${outcomes.length?outcomes.map(c=>`<p class="${c.amount<0?'negative':'positive'}">${esc(consequenceText(c))}</p>`).join(''):'<p>Sin cambios.</p>'}</section>
      <button class="narrative-continue" data-act="event2" data-instance="${esc(active.state.instance)}" data-op="continue" data-id="${esc(p.receipt.id)}" ${p.receipt.continued?'disabled':''}>${p.receipt.continued?'Esperando al grupo…':'Continuar'}</button>`;
    if(shownReceipt!==p.receipt.id){const title=panel.querySelector<HTMLElement>('h1');title?.setAttribute('tabindex','-1');title?.focus({preventScroll:true});}
    shownReceipt=p.receipt.id;
  }else if(!p){
    panel.innerHTML=`${heading}${narrativeCopy(def.intro)}<p class="narrative-wait">Esperando las decisiones del grupo…</p>`;
  }else if(def.mode!=='individual'&&p.vote&&!options.some(o=>!o.disabled)){
    panel.innerHTML=`${heading}${narrativeCopy(def.intro)}<p class="narrative-wait" role="status">Esperando las decisiones del grupo…</p>`;
  }else{
    const connected=!!ui.session?.t.connected()&&ui.session.hostPresent();
    const status=submission.submitting?'Resolviendo tu decisión…':!connected?'Sin conexión. Esperando al anfitrión…':submission.retryOption?'No llegó la respuesta. Puedes repetir la misma decisión.':'';
    const prompt=pickState?`<p class="narrative-wait">${pickState.count>1?(pickState.chosen.length?`Elige ${pickState.count - pickState.chosen.length} más.`:`Elige ${pickState.count}.`):'Elige una.'}</p>`:'';
    panel.innerHTML=`${heading}${narrativeCopy(def.intro)}${prompt}<div class="narrative-options" aria-label="Decisiones" aria-busy="${submission.submitting}">${options.map(o=>narrativeOption(o.label,`data-act="narrativepick" data-instance="${esc(instance)}" data-id="${esc(o.id)}" ${o.disabled||!connected||!submission.canChoose(instance,o.id)?'disabled':''}`)).join('')}</div>
      <p class="narrative-status" role="status">${esc(status)}</p>`;
  }
  mountRelicBar(run);
  return true;
}
