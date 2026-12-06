/** Perfil ornamental de la carta maestra. No conoce reglas, sesión ni catálogo. */
import type { CardState, MasterCardData } from './masterCard';
import './ornamentalRewardCard.css';

const labels:Record<CardState,string>={normal:'',selected:'Seleccionada',locked:'Bloqueada',acquired:'Adquirida',sold:'Vendida',unavailable:'No disponible'};
let sequence=0;
function el<K extends keyof HTMLElementTagNameMap>(tag:K,cls:string,text?:string):HTMLElementTagNameMap[K]{const n=document.createElement(tag);n.className=cls;if(text!==undefined)n.textContent=text;return n;}

export function ornamentalRewardCard(data:MasterCardData,initial:CardState,onSelect?: (id:string,option?:number)=>void){
  const card=el('article','ornamental-card');card.dataset.cardId=data.id;card.dataset.variant=data.variant;if(data.rarity)card.dataset.rarity=data.rarity;card.dataset.structure='fixed';
  if(data.upgradeName)card.dataset.upgrade='true';
  const uid=`ornamental-${++sequence}`;
  const category=el('p','orc-category',data.category);category.id=uid+'-category';
  const art=el('div','orc-art');const icon=el('img','orc-icon');icon.src=data.art;icon.alt='';icon.draggable=false;art.append(icon);
  const name=el('h3','orc-name',data.name);name.id=uid+'-name';
  if(data.upgradeName||data.abilityType){name.replaceChildren(el('span','',data.name),el('small','orc-ability-type',data.upgradeName??data.abilityType));}
  const separator=el('div','orc-separator');separator.setAttribute('aria-hidden','true');
  const copy=el('div','orc-copy');copy.id=uid+'-copy';
  if(data.metrics?.length){const metrics=el('div','orc-metrics');for(const m of data.metrics){const stat=el('span','orc-metric');stat.dataset.metric=m.key;stat.append(el('strong','',m.value),el('small','',m.label));if(m.detail)stat.title=m.detail;metrics.append(stat);}copy.append(metrics);}
  copy.append(el('p','orc-description',data.description));
  if(data.comparison?.length){const changes=el('div','orc-comparison');for(const c of data.comparison)changes.append(el('p','orc-condition',`${c.label}: ${c.before} → ${c.after}`));copy.append(changes);}
  for(const [label,value] of data.stats??[])copy.append(el('p','orc-condition',`${label}: ${value}`));
  for(const condition of data.conditions??[])copy.append(el('p','orc-condition',condition));
  if(data.detail)copy.append(el('p','orc-condition',data.detail));
  const progress=el('div','orc-upgrade-progress');if(data.progressTrack){const {current,total,offered=1}=data.progressTrack;const next=Math.min(total,current+offered);progress.setAttribute('aria-label',`Mejoras ${current}/${total} → ${next}/${total}`);for(let i=0;i<total;i++){const gem=el('i',i<current?'filled':i<next?'offered':'empty');gem.setAttribute('aria-hidden','true');progress.append(gem);}progress.append(el('span','',`${current}/${total} → ${next}/${total}`));}
  const status=el('p','orc-status');status.id=uid+'-status';
  const select=el('button','orc-select');select.type='button';select.setAttribute('aria-label',`${data.actionLabel??'Elegir'}: ${data.name}`);select.setAttribute('aria-describedby',`${category.id} ${copy.id} ${status.id}`);
  const inspect=el('button','orc-inspect','Consultar efecto completo');inspect.type='button';inspect.hidden=true;
  function consult(){
    const focus=document.activeElement;const dialog=el('dialog','mc-detail-dialog');dialog.setAttribute('aria-label',data.name);
    const sheet=el('section','mc-detail-sheet');sheet.append(el('h2','mc-detail-title',data.name));
    const contents=copy.cloneNode(true) as HTMLElement;contents.className='orc-detail-copy';contents.removeAttribute('id');sheet.append(contents);if(data.progressTrack)sheet.append(progress.cloneNode(true));
    for(const text of data.fullDetails??[])sheet.append(el('p','',text));
    const close=el('button','mc-inspect','Cerrar consulta');close.type='button';close.onclick=()=>dialog.close();dialog.append(sheet,close);
    dialog.addEventListener('close',()=>{dialog.remove();if(focus instanceof HTMLElement&&focus.isConnected)focus.focus();},{once:true});dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});document.body.append(dialog);dialog.showModal();close.focus();
  }
  inspect.onclick=consult;card.addEventListener('contextmenu',e=>{e.preventDefault();consult();});select.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='i'){e.preventDefault();consult();}});
  let state=initial,overflow=false;
  function updateStatus(){status.textContent=[labels[state],(state==='locked'||state==='unavailable')?data.stateReason:undefined].filter(Boolean).join(' · ');inspect.hidden=!overflow;}
  function setState(next:CardState){state=next;card.dataset.state=next;updateStatus();select.disabled=!onSelect||next!=='normal';select.setAttribute('aria-pressed',String(next==='selected'));}
  select.addEventListener('click',()=>{if(state==='normal')onSelect?.(data.id);});
  // La consulta íntegra vive en la propia carta. Si una futura familia desborda, se puede recorrer con teclado sin expandirla.
  const checkOverflow=()=>{if(!card.getBoundingClientRect().width)return;overflow=copy.scrollHeight>copy.clientHeight+1;copy.toggleAttribute('data-overflow',overflow);updateStatus();};
  const observer=new ResizeObserver(checkOverflow);void document.fonts.ready.then(()=>{if(card.isConnected)checkOverflow();});
  const bottom=el('div','orc-bottom');if(data.progressTrack)bottom.append(progress);bottom.append(status,inspect);card.append(category,art,name,separator,copy,bottom,select);observer.observe(copy);
  // No retener observadores después de salir de la cámara.
  const cleanup=new MutationObserver(()=>{if(!card.isConnected){observer.disconnect();cleanup.disconnect();}});queueMicrotask(()=>{if(card.isConnected)cleanup.observe(document.body,{childList:true,subtree:true});else observer.disconnect();});
  setState(initial);return {element:card,setState};
}
