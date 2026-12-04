import { narrativeEvent } from '../content/narrativeEvents';
import { narrativeControls, activeEvent2, type NarrativeReceipt } from '../game/events2';
import { heroMaxHp, type RunState } from '../game/run';
import { STAT_NAME, type StatKey } from '../core/items/items';
import { CONSUMABLES } from '../content/boons';
import { createEventScene } from '../render/eventScene';
import { EVENT_SCENES } from '../render/eventScenes';
import { esc, ui } from './ctx';
import { iconUrl } from './gameicons';
import './narrativeEvent.css';

let instance='', selected='', container:HTMLElement|undefined, scene:Awaited<ReturnType<typeof createEventScene>>|undefined;
let revision=0,cueReceipt='',shownReceipt='';
/** La animación conserva su tiempo y canvas durante selección, confirmación y recibo. */
export function disposeNarrativeEvent():void {
  revision++;scene?.dispose();scene=undefined;container?.remove();container=undefined;instance='';selected='';cueReceipt='';shownReceipt='';
  ui.root.classList.remove('narrative-mode');
}
if(typeof window!=='undefined')window.addEventListener('pagehide',disposeNarrativeEvent);

function consequenceText(c:NarrativeReceipt['consequences'][number]):string {
  const label=c.kind==='hp'?'vida':c.kind==='escofinas'?'escofinas':c.kind==='gold'?'oro':c.kind==='item'?(CONSUMABLES[c.item??'']?.name??c.item??'consumible'):STAT_NAME[c.stat as StatKey]??c.stat??'atributo';
  return `${c.amount>0?'+':''}${c.amount} ${label}`;
}
export function selectNarrativeOption(run:RunState,id:string):void {
  if(activeEvent2(run)?.state.instance!==instance||!narrativeControls(run,ui.myId).some(o=>o.id===id&&!o.disabled))return;
  selected=id;renderNarrativeEvent(run);
  container?.querySelector<HTMLButtonElement>('.narrative-confirm')?.focus({preventScroll:true});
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
  const hud=container.querySelector<HTMLElement>('.narrative-hud')!;
  hud.innerHTML=hero?`<span>${esc(hero.name)}</span><span><img src="${iconUrl('vida')}" alt="Vida"> ${hero.hp}/${heroMaxHp(hero)}</span><span><img src="${iconUrl('escofinas')}" alt="Escofinas"> ${hero.escofinas??0}</span>`:'';
  const panel=container.querySelector<HTMLElement>('.narrative-panel')!;
  const heading=`<h1 id="narrative-title">${esc(def.title)}</h1><div class="narrative-divider" aria-hidden="true"></div>`;
  if(p?.receipt){
    selected='';
    // Punto de extensión para efectos puntuales de próximos escenarios; el piloto no define señales.
    if(p.receipt.sceneCue&&cueReceipt!==p.receipt.id){
      cueReceipt=p.receipt.id;container.querySelector('canvas')?.dispatchEvent(new CustomEvent('event-scene-cue',{detail:{cue:p.receipt.sceneCue,receipt:cueReceipt}}));
    }
    const outcomes=p.receipt.consequences;
    panel.innerHTML=`${heading}<p class="narrative-copy">${esc(p.result??'')}</p><section class="narrative-receipt" aria-label="Consecuencias aplicadas"><h2>Consecuencias</h2>${outcomes.length?outcomes.map(c=>`<p class="${c.amount<0?'negative':'positive'}">${esc(consequenceText(c))}</p>`).join(''):'<p>Sin cambios.</p>'}</section>
      <button class="narrative-confirm" data-act="event2" data-instance="${esc(active.state.instance)}" data-op="continue" data-id="${esc(p.receipt.id)}" ${p.receipt.continued?'disabled':''}>${p.receipt.continued?'Esperando al grupo…':'Continuar'}</button>`;
    if(shownReceipt!==p.receipt.id&&!p.receipt.continued)panel.querySelector<HTMLButtonElement>('.narrative-confirm')?.focus({preventScroll:true});
    shownReceipt=p.receipt.id;
  }else if(!p){
    selected='';panel.innerHTML=`${heading}<p class="narrative-copy">${esc(def.intro)}</p><p class="narrative-wait">Esperando las decisiones del grupo…</p>`;
  }else{
    const options=narrativeControls(run,ui.myId);
    if(!options.some(o=>o.id===selected&&!o.disabled))selected='';
    panel.innerHTML=`${heading}<p class="narrative-copy">${esc(def.intro)}</p><div class="narrative-options" aria-label="Decisiones">${options.map(o=>`<button class="narrative-option" data-act="narrativepick" data-id="${esc(o.id)}" aria-pressed="${selected===o.id}" ${o.disabled?'disabled':''}>${esc(o.label)}</button>`).join('')}</div>
      <button class="narrative-confirm" data-act="event2" data-instance="${esc(active.state.instance)}" data-op="choose" data-id="${esc(selected)}" ${selected?'':'disabled'}>Confirmar decisión</button>`;
  }
  return true;
}
