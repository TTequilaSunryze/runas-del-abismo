/** ART.UI.08.7.4.R2 — navegación ambiental. Nunca modifica el grafo ni RunState. */
import { availableNodes, type RunState } from '../game/run';
import type { MapPoint } from './mapCamera';

export type NavState='available'|'completed'|'future'|'discarded';
export interface NavNode { button:HTMLButtonElement; pos:MapPoint; west:MapPoint; east:MapPoint }
export interface NavEntry { id:string; col:number; index:number; state:NavState; node:NavNode; successors:string[]; caption:string }

/** Proyecta el estado del motor. El alcance futuro se propaga sólo por las
 * aristas reales a partir de las opciones que devuelve availableNodes(). */
export function navigationEntries(run:RunState,nodes:readonly (readonly NavNode[])[]):NavEntry[] {
  const reachable=nodes.map(()=>new Set<number>());
  for(const i of availableNodes(run))reachable[run.step]?.add(i);
  for(let col=run.step;col<run.links.length;col++)for(const i of reachable[col]??[])for(const j of run.links[col]?.[i]??[])reachable[col+1]?.add(j);
  return nodes.flatMap((row,col)=>row.map((node,index)=>{
    const completed=col<run.step&&run.trail[col]===index;
    const selectable=node.button.matches('[data-act="node"]');
    const sealed=node.button.classList.contains('sealed');
    const state:NavState=completed?'completed':selectable?'available':col>=run.step&&(reachable[col]?.has(index)||sealed)?'future':'discarded';
    const caption=state==='completed'?'Completada':state==='available'?(node.button.classList.contains('selected')?'Votado':'Disponible'):state==='discarded'?'Descartada':sealed?'Sellada':col===run.step&&reachable[col]?.has(index)?'Pendiente':'Futura';
    const successors=(run.links[col]?.[index]??[]).filter(j=>nodes[col+1]?.[j]&&!nodes[col+1]![j]!.button.classList.contains('sealed')).map(j=>`${col+1}:${j}`);
    return {id:`${col}:${index}`,col,index,state,node,successors,caption};
  }));
}

const div=(cls:string)=>{const e=document.createElement('div');e.className=cls;return e;};
function image(name:string,cls:string){const img=document.createElement('img');img.className=cls;img.src=`${import.meta.env.BASE_URL}map/effects/${name}.png`;img.alt='';img.draggable=false;return img;}
function place(e:HTMLElement,x:number,y:number,w:number,h:number){Object.assign(e.style,{left:`${x}px`,top:`${y}px`,width:`${w}px`,height:`${h}px`});}
const name=(entry:NavEntry)=>entry.node.button.querySelector('.map-diorama-name')?.textContent??'Sala';
let activation:{run:string;id:string;until:number}|undefined;

/** Efectos de presentación independientes. Las acciones siguen siendo los
 * botones semánticos originales, incluidos voto, bloqueo y teclado. */
export function mountMapNavigation(run:RunState,nodes:readonly (readonly NavNode[])[],lighting:HTMLElement,viewport:HTMLElement):HTMLElement {
  const start=performance.now(),entries=navigationEntries(run,nodes),byId=new Map(entries.map(e=>[e.id,e])),effects=new Map<string,HTMLElement>();
  const runKey=`${run.code}|${run.zone}|${run.step}`;
  const announce=div('map-nav-announcement');announce.setAttribute('aria-live','polite');
  const consultation=document.createElement('details');consultation.className='map-route-consult';
  const summary=document.createElement('summary');summary.textContent='Consultar próximos destinos';consultation.append(summary);
  const intro=document.createElement('p');intro.textContent='Las salas turquesa se pueden elegir. Al enfocarlas, se iluminan sus siguientes destinos posibles, sin alterar los accesos.';consultation.append(intro);
  let hovered:string|undefined,focused:string|undefined,engaged:string|undefined;
  const preview=new Set<string>();
  const setCaption=(entry:NavEntry,value:string)=>{const label=entry.node.button.querySelector('.map-state');if(label)label.textContent=value;};

  for(const entry of entries){
    const {node,state,id}=entry,button=node.button;
    button.dataset.navState=state;
    button.dataset.successors=entry.successors.join(' ');
    const previous=button.querySelector('.map-state')?.textContent??'';
    setCaption(entry,entry.caption);
    const aria=button.getAttribute('aria-label');if(aria)button.setAttribute('aria-label',aria.replace(/, [^,]+$/,`, ${entry.caption}`));
    const tip=button.dataset.tip;if(tip&&previous)button.dataset.tip=tip.replace(`${previous} · Sala`,`${entry.caption} · Sala`);
    if(state==='discarded')continue;
    const span=Math.hypot(node.east.x-node.west.x,node.east.y-node.west.y),s=span/384;
    const fx=div('map-nav-effect');fx.dataset.navId=id;fx.dataset.navState=state;fx.setAttribute('aria-hidden','true');
    fx.style.left=`${node.pos.x}px`;fx.style.top=`${node.pos.y}px`;fx.style.setProperty('--nav-phase',`${((entry.col*7+entry.index*3)%11)*-.31}s`);
    // Resplandor de superficie: limitado a la piedra delantera; el arte no se recolorea.
    const ambient=div('map-nav-ambient');place(ambient,-span*.35,0,span*.7,92*s);fx.append(ambient);
    const runes=image('runic_lighting','map-nav-runes');const rw=span*.49,rh=rw*57/384;
    place(runes,-rw/2,50*s-rh/2,rw,rh);fx.append(runes);
    if(state==='available'){
      const ring=image('selection_ring','map-nav-ring'),w=span*.57,h=w*227/384;
      place(ring,-w/2,15*s-h/2,w,h);fx.append(ring);
      const particles=div('map-nav-particles');
      for(let k=0;k<5;k++){
        const p=document.createElement('i');p.className=k>2?'map-nav-particle extra':'map-nav-particle';
        const x=(-75+(k*37+entry.index*13)%151)*s,y=(37+(k*11)%25)*s;
        p.style.left=`${x}px`;p.style.top=`${y}px`;p.style.setProperty('--particle-delay',`${-(k*1.17+entry.col*.33)}s`);p.style.setProperty('--particle-rise',`${-(30+k*7)*s}px`);particles.append(p);
      }fx.append(particles);
      const li=document.createElement('p');const next=entry.successors.map(x=>byId.get(x)).filter((x):x is NavEntry=>!!x);
      const destinations=next.length?next.map(n=>`${name(n)} (opción ${n.index+1})`).join(', '):'Fin de zona';
      li.textContent=`${name(entry)} (opción ${entry.index+1}): ${destinations}`;consultation.append(li);
    }
    effects.set(id,fx);lighting.append(fx);
  }
  if(!entries.some(e=>e.state==='available')){const p=document.createElement('p');p.textContent='No hay salas seleccionables en este momento.';consultation.append(p);}

  const engage=()=>{
    const id=hovered??focused;if(id===engaged)return;
    if(engaged){byId.get(engaged)?.node.button.classList.remove('nav-engaged');effects.get(engaged)?.classList.remove('nav-engaged');}
    for(const old of preview){const e=byId.get(old);e?.node.button.classList.remove('nav-preview');effects.get(old)?.classList.remove('nav-preview');if(e)setCaption(e,e.caption);}
    preview.clear();engaged=id;
    const entry=id?byId.get(id):undefined;if(!entry||entry.state!=='available')return;
    entry.node.button.classList.add('nav-engaged');effects.get(entry.id)?.classList.add('nav-engaged');
    for(const successor of entry.successors){const next=byId.get(successor);if(!next||next.state!=='future')continue;preview.add(successor);next.node.button.classList.add('nav-preview');effects.get(successor)?.classList.add('nav-preview');setCaption(next,'Posible después');}
    if(focused===id)announce.textContent=`${name(entry)}, disponible. Próximos destinos: ${[...preview].map(x=>name(byId.get(x)!)).join(', ')||'fin de zona'}.`;
  };
  for(const entry of entries)if(entry.state==='available'){
    const button=entry.node.button,fx=effects.get(entry.id)!;
    button.addEventListener('pointerenter',()=>{hovered=entry.id;engage();});
    button.addEventListener('pointerleave',()=>{if(hovered===entry.id)hovered=undefined;engage();});
    button.addEventListener('focus',()=>{if(button.matches(':focus-visible')){focused=entry.id;engage();}});
    button.addEventListener('blur',()=>{if(focused===entry.id)focused=undefined;engage();});
    button.addEventListener('click',()=>{
      // No se retiene, cancela ni demora el clic del motor. La activación vive
      // durante el fundido existente o el breve repintado de un voto cooperativo.
      activation={run:runKey,id:entry.id,until:performance.now()+360};fx.classList.remove('nav-activating');void fx.offsetWidth;fx.classList.add('nav-activating');
      window.setTimeout(()=>fx.classList.remove('nav-activating'),360);
    });
    if(activation?.run===runKey&&activation.id===entry.id&&performance.now()<activation.until){fx.classList.add('nav-activating');window.setTimeout(()=>fx.classList.remove('nav-activating'),Math.max(0,activation.until-performance.now()));}
  }
  lighting.append(announce);
  viewport.dataset.navigationMs=String(performance.now()-start);
  return consultation;
}
