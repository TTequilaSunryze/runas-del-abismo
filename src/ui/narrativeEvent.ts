import { narrativeEvent } from '../content/narrativeEvents';
import { narrativeControls, activeEvent2, type NarrativeReceipt } from '../game/events2';
import { heroMaxHp, type RunState } from '../game/run';
import { STAT_NAME, type StatKey } from '../core/items/items';
import { CONSUMABLES } from '../content/boons';
import { createEventScene } from '../render/eventScene';
import { EVENT_SCENES } from '../render/eventScenes';
import { esc, ui } from './ctx';
import { iconUrl } from './gameicons';
import { NarrativeSubmission } from './narrativeSubmission';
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
  const label=c.kind==='hp'?'vida':c.kind==='escofinas'?'escofinas':c.kind==='gold'?'oro':c.kind==='item'?(CONSUMABLES[c.item??'']?.name??c.item??'consumible'):STAT_NAME[c.stat as StatKey]??c.stat??'atributo';
  return `${c.amount>0?'+':''}${c.amount} ${label}`;
}
export function chooseNarrativeOption(run:RunState,id:string,expectedInstance:string):void {
  const session=ui.session;
  if(!session||session.run!==run||expectedInstance!==instance||activeEvent2(run)?.state.instance!==instance||
    !narrativeControls(run,ui.myId).some(o=>o.id===id&&!o.disabled))return;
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
  try {session.act({a:'event2',instance:token,op:'choose',option:id});}
  catch {cancelRetry();retry();}
}
/** Única pantalla para las entradas del catálogo que disponen de escena aprobada. */
export function renderNarrativeEvent(run:RunState):boolean {
  const active=activeEvent2(run),def=narrativeEvent(run.event?.id);
  // La participación colectiva conserva las reglas existentes de Event2; su presentación se conectará con su catálogo.
  if(!active||!def||def.mode!=='individual'){disposeNarrativeEvent();return false;}
  const config=EVENT_SCENES[def.sceneId];
  if(!config){disposeNarrativeEvent();return false;}
  if(instance!==active.state.instance||!container?.isConnected){
    disposeNarrativeEvent();
    instance=active.state.instance;
    ui.root.classList.add('narrative-mode');
    ui.root.innerHTML='<section class="narrative-event" aria-labelledby="narrative-title"><canvas class="narrative-scene" aria-hidden="true"></canvas><header class="narrative-hud"></header><article class="narrative-panel"></article></section>';
    container=ui.root.querySelector<HTMLElement>('.narrative-event')!;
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
  const options=narrativeControls(run,ui.myId);
  submission.reconcile(instance,!!p?.receipt||!p,options.filter(o=>!o.disabled).map(o=>o.id));
  if(!submission.submitting)cancelRetry();
  container.dataset.state=p?.receipt?.continued?'completed':p?.receipt?'resolved':submission.submitting?'submitting':'presenting';
  const hud=container.querySelector<HTMLElement>('.narrative-hud')!;
  hud.innerHTML=hero?`<span>${esc(hero.name)}</span><span><img src="${iconUrl('vida')}" alt="Vida"> ${hero.hp}/${heroMaxHp(hero)}</span><span><img src="${iconUrl('escofinas')}" alt="Escofinas"> ${hero.escofinas??0}</span>`:'';
  const panel=container.querySelector<HTMLElement>('.narrative-panel')!;
  const heading=`<h1 id="narrative-title">${esc(def.title)}</h1><div class="narrative-divider" aria-hidden="true"></div>`;
  if(p?.receipt){
    // Punto de extensión para efectos puntuales de próximos escenarios; el piloto no define señales.
    if(p.receipt.sceneCue&&cueReceipt!==p.receipt.id){
      cueReceipt=p.receipt.id;container.querySelector('canvas')?.dispatchEvent(new CustomEvent('event-scene-cue',{detail:{cue:p.receipt.sceneCue,receipt:cueReceipt}}));
    }
    const outcomes=p.receipt.consequences;
    panel.innerHTML=`${heading}<p class="narrative-copy">${esc(p.result??'')}</p><section class="narrative-receipt" aria-label="Consecuencias aplicadas"><h2>Consecuencias</h2>${outcomes.length?outcomes.map(c=>`<p class="${c.amount<0?'negative':'positive'}">${esc(consequenceText(c))}</p>`).join(''):'<p>Sin cambios.</p>'}</section>
      <button class="narrative-continue" data-act="event2" data-instance="${esc(active.state.instance)}" data-op="continue" data-id="${esc(p.receipt.id)}" ${p.receipt.continued?'disabled':''}>${p.receipt.continued?'Esperando al grupo…':'Continuar'}</button>`;
    if(shownReceipt!==p.receipt.id){const title=panel.querySelector<HTMLElement>('h1');title?.setAttribute('tabindex','-1');title?.focus({preventScroll:true});}
    shownReceipt=p.receipt.id;
  }else if(!p){
    panel.innerHTML=`${heading}<p class="narrative-copy">${esc(def.intro)}</p><p class="narrative-wait">Esperando las decisiones del grupo…</p>`;
  }else{
    const connected=!!ui.session?.t.connected()&&ui.session.hostPresent();
    const status=submission.submitting?'Resolviendo tu decisión…':!connected?'Sin conexión. Esperando al anfitrión…':submission.retryOption?'No llegó la respuesta. Puedes repetir la misma decisión.':'';
    panel.innerHTML=`${heading}<p class="narrative-copy">${esc(def.intro)}</p><div class="narrative-options" aria-label="Decisiones" aria-busy="${submission.submitting}">${options.map(o=>`<button class="narrative-option" data-act="narrativepick" data-instance="${esc(instance)}" data-id="${esc(o.id)}" ${o.disabled||!connected||!submission.canChoose(instance,o.id)?'disabled':''}>${esc(o.label)}</button>`).join('')}</div>
      <p class="narrative-status" role="status">${esc(status)}</p>`;
  }
  return true;
}
