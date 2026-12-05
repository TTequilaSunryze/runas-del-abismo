/** ART.UI.08.7.2 — representación ambiental; el mapa semántico sigue siendo la única fuente de acciones. */
import type { RunState, NodeKind } from '../game/run';
import { MapCamera, type MapBounds, type MapCameraState, type MapPoint } from './mapCamera';
import layout from './mapAssetLayout.json';
import './mapEnvironment.css';

interface ArtLayout { size: number[]; anchors: Record<string,number[]> }
const ASSETS: Record<string,ArtLayout> = layout;
const SRC=(id:string)=>`${import.meta.env.BASE_URL}map/${id}.png`;
const COLUMN=740, LANE=580;
const point=(p:number[]):MapPoint=>({x:p[0]!,y:p[1]!});
const art=(id:string)=>ASSETS[id]!;
const div=(cls:string)=>{const e=document.createElement('div');e.className=cls;return e;};
const text=(tag:'span'|'p'|'h2'|'summary',cls:string,value:string)=>{const e=document.createElement(tag);e.className=cls;e.textContent=value;return e;};
const img=(id:string,cls:string)=>{const e=document.createElement('img');e.className=cls;e.src=SRC(id);e.alt='';e.draggable=false;return e;};

interface VisualNode { button:HTMLButtonElement; artId:string; pos:MapPoint; left:number; top:number; width:number; height:number; west:MapPoint; east:MapPoint }
const approved:Partial<Record<NodeKind,string>>={combat:'combat',elite:'elite',forge:'forge',shrine:'sanctuary',treasure:'treasure',shop:'merchant',rest:'rest',event:'event',boss:'boss'};
function assetId(kind:NodeKind,button:HTMLButtonElement) {
  // El nuevo mapa conserva la revelación de eventos de main y los formatos históricos.
  // Un nodo sin arte específico usa la plataforma neutra, nunca un icono descartado.
  if(button.querySelector('img')?.src.includes('/desconocido.') || (kind==='event' && !button.classList.contains('visited') && !button.classList.contains('current')))return 'dioramas/unknown';
  return `dioramas/${approved[kind]??'platform_master'}`;
}

function place(el:HTMLElement,x:number,y:number,w:number,h:number) { Object.assign(el.style,{left:`${x}px`,top:`${y}px`,width:`${w}px`,height:`${h}px`}); }
function makeLayer(name:string) { const el=div(`map-env-layer map-layer-${name}`);el.dataset.layer=name;return el; }
let active:MapCamera|undefined;
let memory:{key:string;step:number;state:MapCameraState}|undefined;

/** Reutiliza el DOM semántico de mapSvg: no reproduce disponibilidad, voto, revelación ni acceso. */
export function mountMapEnvironment(run:RunState, host:HTMLElement):void {
  const legacy=host.querySelector<HTMLElement>('.expedition-map');
  if(!legacy||run.zone!==0)return;
  const buttons=Array.from(legacy.querySelectorAll<HTMLButtonElement>('.map-room'));
  if(buttons.length!==run.map.flat().length)return;
  active?.dispose();
  const viewport=div('map-environment');viewport.tabIndex=0;viewport.setAttribute('role','region');viewport.setAttribute('aria-label','Escenario de exploración. Arrastra para desplazarte, usa la rueda para ampliar.');
  const background=makeLayer('background');background.append(img('backgrounds/catacombs','map-landscape'));
  const back=makeLayer('atmosphere-back'),world=div('map-world');
  const shadow=makeLayer('shadows'), bridges=makeLayer('bridges'), locations=makeLayer('locations'), light=makeLayer('lighting');
  const front=makeLayer('atmosphere-front');
  world.append(shadow,bridges,locations,light);viewport.append(background,back,world,front);
  const all:VisualNode[][]=[];let index=0;
  const maxRows=Math.max(1,...run.map.map(r=>r.length));
  for(const [col,row] of run.map.entries()){
    all[col]=[];
    for(const [i,kind] of row.entries()){
      const button=buttons[index++]!;
      const visibleKind=(button.dataset.kind??kind) as NodeKind;
      const artId=assetId(visibleKind,button), a=art(artId), anchor=point(a.anchors.surface_center!);
      const pos={x:300+col*COLUMN,y:300+(maxRows-1)*LANE/2+(i-(row.length-1)/2)*LANE};
      const left=pos.x-anchor.x,top=pos.y-anchor.y,width=a.size[0]!,height=a.size[1]!;
      const west=point(a.anchors.west!),east=point(a.anchors.east!);
      const absolute=(p:MapPoint)=>({x:left+p.x,y:top+p.y});
      const node:VisualNode={button,artId,pos,left,top,width,height,west:absolute(west),east:absolute(east)};all[col]!.push(node);
      const shade=img(artId,'map-diorama-shadow');place(shade,left+12,top+18,width,height);shadow.append(shade);
      button.classList.add('map-diorama');button.dataset.mapIndex=`${col}:${i}`;button.dataset.art=artId;
      button.style.removeProperty('left');button.style.removeProperty('top');place(button,left,top,width,height);
      const old=button.querySelector('img');old?.replaceWith(img(artId,'map-diorama-image'));
      const name=(button.getAttribute('aria-label')??'').replace(/^Sala \d+: /,'').replace(/, [^,]+$/,'');
      const label=div('map-diorama-caption');label.append(text('span','map-diorama-name',name));
      const status=button.querySelector('.map-state');if(status)label.append(status);
      button.append(label);locations.append(button);
    }
  }
  // Puentes provisionales: un único máster aprobado, inclinado y escalado de forma
  // uniforme entre los anclajes de las plataformas. No cambia el grafo ni sus reglas.
  const bridgeArt=art('bridges/bridge_master'),entry=point(bridgeArt.anchors.entry!),exit=point(bridgeArt.anchors.exit!);
  const nativeAngle=Math.atan2(exit.y-entry.y,exit.x-entry.x), nativeLength=Math.hypot(exit.x-entry.x,exit.y-entry.y);
  for(const [col,rows] of run.links.entries())for(const [i,targets] of rows.entries())for(const j of targets){
    const a=all[col]?.[i],b=all[col+1]?.[j];if(!a||!b)continue;
    const dx=b.west.x-a.east.x,dy=b.west.y-a.east.y;
    const bridge=img('bridges/bridge_master','map-bridge');bridge.dataset.edge=`${col}:${i}-${col+1}:${j}`;
    place(bridge,a.east.x-entry.x,a.east.y-entry.y,bridgeArt.size[0]!,bridgeArt.size[1]!);
    bridge.style.transformOrigin=`${entry.x}px ${entry.y}px`;
    bridge.style.transform=`rotate(${Math.atan2(dy,dx)-nativeAngle}rad) scale(${Math.hypot(dx,dy)/nativeLength})`;
    bridges.append(bridge);
  }
  const nodes=all.flat();
  const bounds:MapBounds={left:Math.min(...nodes.map(n=>n.left)),top:Math.min(...nodes.map(n=>n.top)),right:Math.max(...nodes.map(n=>n.left+n.width)),bottom:Math.max(...nodes.map(n=>n.top+n.height+72))};
  // En el mapa, el jugador está en la última sala recorrida; al entrar a una zona,
  // aún no hay sala recorrida, así que se centra el grupo de accesos iniciales.
  const last=run.step>0?all[run.step-1]?.[run.trail[run.step-1]!]:undefined;
  const current=all[Math.min(run.step,all.length-1)]??all[0]!;
  const target=last?.pos??{x:current.reduce((s,n)=>s+n.pos.x,0)/current.length+COLUMN*.85,y:current.reduce((s,n)=>s+n.pos.y,0)/current.length};
  if(last){
    const ring=img('effects/selection_ring','map-current-ring');const ar=art('effects/selection_ring');
    place(ring,last.pos.x-ar.size[0]!/2,last.pos.y-ar.size[1]!/2,ar.size[0]!,ar.size[1]!);light.append(ring);
  }
  // Interfaz fija: se trasladan los controles reales sin reescribir sus acciones.
  const ui=div('map-fixed-ui');ui.dataset.layer='interface';const topFixed=div('map-fixed-top'),bottom=div('map-fixed-bottom');
  const notice=div('map-fixed-notices');const notes=document.createElement('details');notes.className='map-notes';notes.append(text('summary','','Relato y avisos'));
  const title=legacy.querySelector('h2')?.textContent??'Las Catacumbas Olvidadas';
  const titleBlock=div('map-fixed-title');titleBlock.append(text('h2','',title));
  const oldLegend=Array.from(legacy.querySelectorAll('.map-legend span')).map(e=>e.textContent?.trim()??'').filter(Boolean);
  const help=document.createElement('details');help.className='map-help';help.append(text('summary','','Ayuda del mapa'),text('p','','Arrastra el escenario y usa la rueda para acercarte o alejarte. Pulsa una sala accesible para elegirla. Las flechas desplazan la cámara si el mapa tiene el foco.'),text('p','',`Tipos presentes: ${oldLegend.join(' · ')}`));
  topFixed.append(titleBlock,notice);
  for(const child of Array.from(host.children)){
    if(child===legacy||!(child instanceof HTMLElement)||child.matches('.modal'))continue;
    if(child.matches('.map-instruction'))titleBlock.append(child);
    else if(child.matches('.map-vote-row,.zoneclear'))bottom.append(child);
    else if(child.querySelector('[data-act]')||child.matches('details'))notice.append(child);
    else notes.append(child);
  }
  if(notes.children.length>1)notice.prepend(notes);
  const cameraBar=div('map-camera-bar');const controls=div('map-camera-controls');
  const control=(label:string,tooltip:string,fn:()=>void)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',tooltip);b.title=tooltip;b.addEventListener('click',fn);controls.append(b);return b;};
  const zoomLabel=text('span','map-zoom-value','');
  let camera:MapCamera;
  control('−','Alejar mapa',()=>camera.zoomBy(1/1.2));controls.append(zoomLabel);control('+','Acercar mapa',()=>camera.zoomBy(1.2));
  control('Centrar','Centrar en posición actual',()=>camera.recenter());control('Recorrido completo','Ver recorrido completo',()=>camera.overview());
  cameraBar.append(controls,help);bottom.prepend(cameraBar);ui.append(topFixed,bottom);
  legacy.replaceWith(viewport);host.append(ui);host.classList.add('ambient-map-host');
  const key=`${run.code}|${run.zone}|${JSON.stringify(run.map)}|${JSON.stringify(run.links)}`;
  const previous=memory?.key===key?memory:undefined;
  const detailSpan=(current.length-1)*LANE+Math.max(...current.map(n=>n.height))+125;
  camera=new MapCamera(viewport,world,bounds,target,(state,min)=>{memory={key,step:run.step,state};zoomLabel.textContent=`${Math.round(state.zoom*100)}%`;viewport.dataset.minZoom=String(min);},previous?.state,!!previous&&previous.step!==run.step,detailSpan);
  active=camera;
}
