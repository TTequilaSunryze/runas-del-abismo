/** ART.UI.08.7.4.R2 / 08.7.5 — navegación ambiental y despertar rúnico.
 * Nunca modifica el grafo, RunState, el motor ni las acciones de los botones. */
import { availableNodes, type RunState } from '../game/run';
import type { MapPoint } from './mapCamera';

export type NavState='available'|'completed'|'future'|'discarded';
/** `scale`: escala del arte del diorama; `artId`: recurso aprobado (anclajes del sello). */
export interface NavNode { button:HTMLButtonElement; artId:string; scale:number; pos:MapPoint; west:MapPoint; east:MapPoint }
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

// ---------------------------------------------------------------------------
// ART.UI.08.7.5 — sello rúnico aprobado (map_runic_seal_v2, sin redibujar).
// ---------------------------------------------------------------------------

/** Geometría medida de `effects/runic_seal.png` (píxeles del recurso de ejecución).
 * `outer`/`inner`: semiejes de los bordes de la banda, sin medallones ni resplandor. */
export const RUNIC_SEAL={src:'effects/runic_seal',width:478,height:314,center:{x:238.89,y:159.26},outer:{rx:225.12,ry:146.2},inner:{rx:159.72,ry:100.31}} as const;
/** Superficie circular medida sobre `platform_master` en píxeles de arte (escala de anclajes):
 * el centro real de la piedra queda 3,7 px por encima de `surface_center`. */
export const PLATFORM_ELLIPSE={rx:198.5,ry:104.9,dy:-3.7} as const;
/** Diámetro de la pista de inscripciones (línea media de la banda) respecto a la plataforma.
 * Dentro del intervalo aprobado 105–115 %: la banda queda entre el 91 % y el 129 %,
 * de modo que rodea la piedra y su arco posterior pasa por detrás de la arquitectura. */
export const SEAL_TRACK_DIAMETER=1.10;
/** Ajustes individuales por diorama (píxeles de arte). Todos comparten la plataforma
 * maestra; los valores se validan visualmente en las capturas individuales. */
export const SEAL_ANCHORS:Readonly<Record<string,{dx?:number;dy?:number;scale?:number}>>={
  'dioramas/platform_master':{},'dioramas/combat':{},'dioramas/elite':{},'dioramas/forge':{},'dioramas/sanctuary':{},
  'dioramas/treasure':{},'dioramas/merchant':{},'dioramas/rest':{dy:2},'dioramas/event':{},'dioramas/boss':{},'dioramas/unknown':{},
};
/** Proporción de la línea media de la banda respecto a su borde exterior. */
const TRACK=((RUNIC_SEAL.outer.rx+RUNIC_SEAL.inner.rx)/2)/RUNIC_SEAL.outer.rx;
/** Fracción vertical del recurso donde se separan las secciones posterior y frontal. */
const SPLIT=RUNIC_SEAL.center.y/RUNIC_SEAL.height;

export interface SealPlacement { left:number; top:number; width:number; height:number; cx:number; cy:number; rx:number; ry:number; platformRx:number; platformRy:number }
/** Coloca el sello respecto a la plataforma circular, nunca respecto al sprite completo.
 * La elipse se ajusta a la perspectiva de la piedra (compresión vertical uniforme). */
export function sealPlacement(node:Pick<NavNode,'artId'|'scale'|'pos'>):SealPlacement {
  const a=SEAL_ANCHORS[node.artId]??{},k=(SEAL_TRACK_DIAMETER/TRACK)*(a.scale??1),s=node.scale;
  const platformRx=PLATFORM_ELLIPSE.rx*s,platformRy=PLATFORM_ELLIPSE.ry*s;
  const rx=k*platformRx,ry=k*platformRy,sx=rx/RUNIC_SEAL.outer.rx,sy=ry/RUNIC_SEAL.outer.ry;
  const cx=node.pos.x+(a.dx??0)*s,cy=node.pos.y+(PLATFORM_ELLIPSE.dy+(a.dy??0))*s;
  return {left:cx-RUNIC_SEAL.center.x*sx,top:cy-RUNIC_SEAL.center.y*sy,width:RUNIC_SEAL.width*sx,height:RUNIC_SEAL.height*sy,cx,cy,rx,ry,platformRx,platformRy};
}

const div=(cls:string)=>{const e=document.createElement('div');e.className=cls;return e;};
function image(name:string,cls:string){const img=document.createElement('img');img.className=cls;img.src=`${import.meta.env.BASE_URL}map/${name}.png`;img.alt='';img.draggable=false;img.setAttribute('aria-hidden','true');return img;}
function place(e:HTMLElement,x:number,y:number,w:number,h:number){Object.assign(e.style,{left:`${x}px`,top:`${y}px`,width:`${w}px`,height:`${h}px`});}
const name=(entry:NavEntry)=>entry.node.button.querySelector('.map-diorama-name')?.textContent??'Sala';
const escapeHtml=(v:string)=>v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]!);
let activation:{run:string;id:string;until:number}|undefined;
/** Último estado visual conocido por expedición (sólo presentación, nunca se guarda). */
const lastStates=new Map<string,Map<string,NavState>>();
/** Duración del despertar (ms). Coincide con `--map-awaken-ms` en mapEnvironment.css. */
export const AWAKEN_MS=820;

/** Inicio programado de cada despertar (`expedición|sala` → ms de performance.now()). */
const awakenStart=new Map<string,number>();
/** Salas que deben despertar: pasaron de futura a disponible desde el último montaje.
 * Al comenzar la expedición (etapa 0 sin memoria) la primera sala también despierta.
 * Si la pantalla se repinta durante la animación, ésta continúa donde estaba. Tras un
 * fundido de escena, comienza cuando el mapa ya es visible. Devuelve el retardo (ms). */
function awakenings(key:string,run:RunState,entries:readonly NavEntry[]):Map<string,number> {
  const before=lastStates.get(key),out=new Map<string,number>(),now=performance.now();
  const delay=document.getElementById('fade')?.classList.contains('on')?260:0;
  for(const e of entries){
    if(e.state!=='available')continue;
    const id=`${key}|${e.id}`;
    if(before?before.get(e.id)==='future':run.step===0&&!awakenStart.has(id))awakenStart.set(id,now+delay);
    const at=awakenStart.get(id);if(at!==undefined&&now<at+AWAKEN_MS)out.set(e.id,at-now);
  }
  lastStates.set(key,new Map(entries.map(e=>[e.id,e.state])));
  for(const [id,at] of awakenStart)if(now>at+AWAKEN_MS*4)awakenStart.delete(id);
  if(lastStates.size>8)lastStates.delete(lastStates.keys().next().value!);
  return out;
}
const awakenStyle=(e:HTMLElement,delay:number)=>{e.classList.add('nav-awakening');e.style.setProperty('--awaken-delay',`${Math.round(delay)}ms`);};

/** Efectos de presentación independientes. Las acciones siguen siendo los
 * botones semánticos originales, incluidos voto, bloqueo y teclado.
 * El sello se divide en sección posterior (detrás del diorama) y frontal (delante). */
export function mountMapNavigation(run:RunState,nodes:readonly (readonly NavNode[])[],lighting:HTMLElement,locations:HTMLElement,viewport:HTMLElement):HTMLElement {
  const start=performance.now(),entries=navigationEntries(run,nodes),byId=new Map(entries.map(e=>[e.id,e])),effects=new Map<string,HTMLElement>(),seals=new Map<string,HTMLElement[]>();
  const runKey=`${run.code}|${run.zone}|${run.step}`,mapKey=`${run.code}|${run.zone}|${run.mapSeed??run.seed0??0}`;
  const awaken=awakenings(mapKey,run,entries);
  const announce=div('map-nav-announcement');announce.setAttribute('aria-live','polite');
  const consultation=document.createElement('details');consultation.className='map-route-consult';
  const summary=document.createElement('summary');summary.textContent='Consultar próximos destinos';consultation.append(summary);
  const intro=document.createElement('p');intro.textContent='Las salas con sello turquesa se pueden elegir. Al enfocarlas, se iluminan sus siguientes destinos posibles, sin alterar los accesos.';consultation.append(intro);
  let hovered:string|undefined,focused:string|undefined,engaged:string|undefined;
  const preview=new Set<string>();
  const setCaption=(entry:NavEntry,value:string)=>{const label=entry.node.button.querySelector('.map-state');if(label)label.textContent=value;};
  // Profundidad: las salas más cercanas (mayor y) cubren a las lejanas; cada sala
  // reserva tres planos: sello posterior, diorama y sello frontal.
  const depth=new Map([...entries].sort((a,b)=>a.node.pos.y-b.node.pos.y||a.node.pos.x-b.node.pos.x).map((e,i)=>[e.id,i]));

  for(const entry of entries){
    const {node,state,id}=entry,button=node.button,z=depth.get(id)!*3;
    button.dataset.navState=state;
    button.dataset.successors=entry.successors.join(' ');
    button.style.zIndex=String(z+1);
    const previous=button.querySelector('.map-state')?.textContent??'';
    setCaption(entry,entry.caption);
    const aria=button.getAttribute('aria-label');if(aria)button.setAttribute('aria-label',aria.replace(/, [^,]+$/,`, ${entry.caption}`));
    const tip=button.dataset.tip;if(tip&&previous)button.dataset.tip=tip.replace(`${previous} · Sala`,`${entry.caption} · Sala`);
    if(awaken.has(id))awakenStyle(button,awaken.get(id)!);
    // El sello sólo existe en salas disponibles y completadas.
    if(state==='available'||state==='completed'){
      const p=sealPlacement(node),pieces:HTMLElement[]=[];
      for(const part of ['back','front'] as const){
        const seal=image(RUNIC_SEAL.src,`map-nav-seal map-nav-seal-${part}`);place(seal,p.left,p.top,p.width,p.height);
        seal.dataset.navId=id;seal.dataset.navState=state;seal.style.zIndex=String(part==='back'?z:z+2);
        seal.style.setProperty('--seal-split',`${(part==='back'?1-SPLIT:SPLIT)*100}%`);
        seal.style.setProperty('--nav-phase',`${((entry.col*7+entry.index*3)%11)*-.47}s`);
        if(awaken.has(id))awakenStyle(seal,awaken.get(id)!);
        locations.append(seal);pieces.push(seal);
      }
      seals.set(id,pieces);
      button.dataset.sealRx=p.rx.toFixed(2);button.dataset.sealRy=p.ry.toFixed(2);button.dataset.platformRx=p.platformRx.toFixed(2);
    }
    if(state==='future'||state==='discarded')continue;
    const p=sealPlacement(node),s=node.scale;
    const fx=div('map-nav-effect');fx.dataset.navId=id;fx.dataset.navState=state;fx.setAttribute('aria-hidden','true');
    fx.style.left=`${p.cx}px`;fx.style.top=`${p.cy}px`;fx.style.setProperty('--nav-phase',`${((entry.col*7+entry.index*3)%11)*-.47}s`);
    if(awaken.has(id))awakenStyle(fx,awaken.get(id)!);
    // Iluminación ambiental sobre la piedra: no recolorea el arte.
    const ambient=div('map-nav-ambient');place(ambient,-p.platformRx*.92,-p.platformRy*.92,p.platformRx*1.84,p.platformRy*1.84);fx.append(ambient);
    if(state==='available'){
      const pulse=div('map-nav-pulse');place(pulse,-p.rx,-p.ry,p.rx*2,p.ry*2);fx.append(pulse);
      const particles=div('map-nav-particles');
      for(let k=0;k<7;k++){
        // Partículas repartidas sobre la pista del sello, de forma determinista.
        const t=((k*137.5+entry.index*41+entry.col*23)%360)*Math.PI/180,r=.86+(k%3)*.05;
        const q=document.createElement('i');q.className=k>3?'map-nav-particle extra':'map-nav-particle';
        q.style.left=`${Math.cos(t)*p.rx*r}px`;q.style.top=`${Math.sin(t)*p.ry*r}px`;
        q.style.setProperty('--particle-delay',`${-(k*1.07+entry.col*.33)}s`);q.style.setProperty('--particle-rise',`${-(34+k*6)*s}px`);particles.append(q);
      }fx.append(particles);
      const next=entry.successors.map(x=>byId.get(x)).filter((x):x is NavEntry=>!!x);
      const destinations=next.length?next.map(n=>`${name(n)} (opción ${n.index+1})`).join(', '):'Fin de zona';
      const li=document.createElement('p');li.textContent=`${name(entry)} (opción ${entry.index+1}): ${destinations}`;consultation.append(li);
      // Tooltip contextual: añade los destinos posteriores reales al texto original.
      if(button.dataset.tip&&!button.dataset.tip.includes('map-tip-next'))button.dataset.tip+=`<div class="sm map-tip-next">Después: ${escapeHtml(next.length?next.map(name).join(' · '):'fin de zona')}</div>`;
    }
    effects.set(id,fx);lighting.append(fx);
  }
  if(!entries.some(e=>e.state==='available')){const p=document.createElement('p');p.textContent='No hay salas seleccionables en este momento.';consultation.append(p);}
  if(awaken.size)window.setTimeout(()=>{for(const e of viewport.querySelectorAll('.nav-awakening'))e.classList.remove('nav-awakening');},Math.max(...awaken.values())+AWAKEN_MS+60);

  const toggle=(id:string,cls:string,on:boolean)=>{byId.get(id)?.node.button.classList.toggle(cls,on);effects.get(id)?.classList.toggle(cls,on);for(const s of seals.get(id)??[])s.classList.toggle(cls,on);};
  const engage=()=>{
    const id=hovered??focused;if(id===engaged)return;
    if(engaged)toggle(engaged,'nav-engaged',false);
    for(const old of preview){const e=byId.get(old);toggle(old,'nav-preview',false);if(e)setCaption(e,e.caption);}
    preview.clear();engaged=id;
    const entry=id?byId.get(id):undefined;if(!entry||entry.state!=='available')return;
    toggle(entry.id,'nav-engaged',true);
    for(const successor of entry.successors){const next=byId.get(successor);if(!next||next.state!=='future')continue;preview.add(successor);toggle(successor,'nav-preview',true);setCaption(next,'Posible después');}
    if(focused===id)announce.textContent=`${name(entry)}, disponible. Próximos destinos: ${[...preview].map(x=>name(byId.get(x)!)).join(', ')||'fin de zona'}.`;
  };
  for(const entry of entries)if(entry.state==='available'){
    const button=entry.node.button,fx=effects.get(entry.id)!,pieces=seals.get(entry.id)??[];
    button.addEventListener('pointerenter',()=>{hovered=entry.id;engage();});
    button.addEventListener('pointerleave',()=>{if(hovered===entry.id)hovered=undefined;engage();});
    button.addEventListener('focus',()=>{if(button.matches(':focus-visible')){focused=entry.id;engage();}});
    button.addEventListener('blur',()=>{if(focused===entry.id)focused=undefined;engage();});
    const activate=(on:boolean)=>{for(const e of [fx,...pieces])e.classList.toggle('nav-activating',on);};
    button.addEventListener('click',()=>{
      // No se retiene, cancela ni demora el clic del motor. La activación vive
      // durante el fundido existente o el breve repintado de un voto cooperativo.
      activation={run:runKey,id:entry.id,until:performance.now()+360};activate(false);void fx.offsetWidth;activate(true);
      window.setTimeout(()=>activate(false),360);
    });
    if(activation?.run===runKey&&activation.id===entry.id&&performance.now()<activation.until){activate(true);window.setTimeout(()=>activate(false),Math.max(0,activation.until-performance.now()));}
  }
  lighting.append(announce);
  viewport.dataset.navigationMs=String(performance.now()-start);
  viewport.dataset.awakening=[...awaken.keys()].join(' ');
  return consultation;
}
