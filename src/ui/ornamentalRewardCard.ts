/** Perfil ornamental de la carta maestra. No conoce reglas, sesión ni catálogo. */
import type { CardState, MasterCardData } from './masterCard';
import './ornamentalRewardCard.css';

const labels:Record<CardState,string>={normal:'',selected:'Seleccionada',locked:'Bloqueada',acquired:'Adquirida',sold:'Vendida',unavailable:'No disponible'};
let sequence=0;
function el<K extends keyof HTMLElementTagNameMap>(tag:K,cls:string,text?:string):HTMLElementTagNameMap[K]{const n=document.createElement(tag);n.className=cls;if(text!==undefined)n.textContent=text;return n;}

export function ornamentalRewardCard(data:MasterCardData,initial:CardState,onSelect?: (id:string,option?:number)=>void){
  const card=el('article','ornamental-card');card.dataset.cardId=data.id;card.dataset.variant=data.variant;card.dataset.rarity=data.rarity??'common';card.dataset.structure='fixed';
  const uid=`ornamental-${++sequence}`;
  const category=el('p','orc-category',data.category);category.id=uid+'-category';
  const art=el('div','orc-art');const icon=el('img','orc-icon');icon.src=data.art;icon.alt='';icon.draggable=false;art.append(icon);
  const name=el('h3','orc-name',data.name);name.id=uid+'-name';
  const separator=el('div','orc-separator');separator.setAttribute('aria-hidden','true');
  const copy=el('div','orc-copy');copy.id=uid+'-copy';copy.append(el('p','orc-description',data.description));
  for(const condition of data.conditions??[])copy.append(el('p','orc-condition',condition));
  if(data.detail)copy.append(el('p','orc-condition',data.detail));
  const status=el('p','orc-status');status.id=uid+'-status';
  const select=el('button','orc-select');select.type='button';select.setAttribute('aria-label',`${data.actionLabel??'Elegir'}: ${data.name}`);select.setAttribute('aria-describedby',`${category.id} ${copy.id} ${status.id}`);
  let state=initial,overflow=false;
  function updateStatus(){status.textContent=[labels[state],(state==='locked'||state==='unavailable')?data.stateReason:undefined,overflow?data.overflowHint:undefined].filter(Boolean).join(' · ');}
  function setState(next:CardState){state=next;card.dataset.state=next;updateStatus();select.disabled=!onSelect||next!=='normal';select.setAttribute('aria-pressed',String(next==='selected'));}
  select.addEventListener('click',()=>{if(state==='normal')onSelect?.(data.id);});
  // La consulta íntegra vive en la propia carta. Si una futura familia desborda, se puede recorrer con teclado sin expandirla.
  const checkOverflow=()=>{overflow=copy.scrollHeight>copy.clientHeight+1;copy.toggleAttribute('data-overflow',overflow);if(overflow){copy.tabIndex=0;copy.setAttribute('aria-label',`Efecto completo: ${data.name}`);}else{copy.removeAttribute('tabindex');copy.removeAttribute('aria-label');}if(data.overflowHint)updateStatus();};
  const observer=new ResizeObserver(checkOverflow);void document.fonts.ready.then(()=>{if(card.isConnected)checkOverflow();});
  card.append(category,art,name,separator,copy,status,select);observer.observe(copy);
  // No retener observadores después de salir de la cámara.
  const cleanup=new MutationObserver(()=>{if(!card.isConnected){observer.disconnect();cleanup.disconnect();}});queueMicrotask(()=>{if(card.isConnected)cleanup.observe(document.body,{childList:true,subtree:true});else observer.disconnect();});
  setState(initial);return {element:card,setState};
}
