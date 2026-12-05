/** ART.UI.08.7.2/3 — representación ambiental; el mapa semántico sigue siendo la única fuente de acciones. */
import type { RunState, NodeKind } from '../game/run';
import { MapCamera, type MapBounds, type MapCameraState, type MapPoint } from './mapCamera';
import { composeMap, PLATFORM_SPAN, BOSS_SCALE } from './mapComposition';
import { composeConnections, type Stone, type ConnectionState } from './mapConnections';
import { planConnectionLOD, updateConnectionLOD } from './mapConnectionLOD';
import layout from './mapAssetLayout.json';
import './mapEnvironment.css';

interface ArtLayout { size: number[]; anchors: Record<string,number[]> }
const ASSETS: Record<string,ArtLayout> = layout;
const SRC=(id:string)=>`${import.meta.env.BASE_URL}map/${id}.png`;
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
  const composition=composeMap(run.map.map(r=>r.length),run.links,run.mapSeed??run.seed0??0);
  viewport.dataset.crossings=String(composition.crossings);viewport.dataset.originalCrossings=String(composition.originalCrossings);
  viewport.dataset.layoutSeed=String(run.mapSeed??run.seed0??0);
  for(const [col,row] of run.map.entries()){
    all[col]=[];
    for(const [i,kind] of row.entries()){
      const button=buttons[index++]!;
      const visibleKind=(button.dataset.kind??kind) as NodeKind;
      const artId=assetId(visibleKind,button), a=art(artId), anchor=point(a.anchors.surface_center!);
      const west=point(a.anchors.west!),east=point(a.anchors.east!);
      const pos=composition.positions[col]![i]!;
      const scale=PLATFORM_SPAN/Math.hypot(east.x-west.x,east.y-west.y)*(kind==='boss'?BOSS_SCALE:1);
      const left=pos.x-anchor.x*scale,top=pos.y-anchor.y*scale,width=a.size[0]!*scale,height=a.size[1]!*scale;
      const absolute=(p:MapPoint)=>({x:left+p.x*scale,y:top+p.y*scale});
      const node:VisualNode={button,artId,pos,left,top,width,height,west:absolute(west),east:absolute(east)};all[col]!.push(node);
      const shade=img(artId,'map-diorama-shadow');place(shade,left+12,top+18,width,height);shadow.append(shade);
      button.classList.add('map-diorama');button.dataset.mapIndex=`${col}:${i}`;button.dataset.art=artId;
      button.dataset.surfaceX=String(pos.x);button.dataset.surfaceY=String(pos.y);button.dataset.artScale=String(scale);
      button.style.removeProperty('left');button.style.removeProperty('top');place(button,left,top,width,height);
      const old=button.querySelector('img');old?.replaceWith(img(artId,'map-diorama-image'));
      const name=(button.getAttribute('aria-label')??'').replace(/^Sala \d+: /,'').replace(/, [^,]+$/,'');
      const label=div('map-diorama-caption');label.append(text('span','map-diorama-name',name));
      const status=button.querySelector('.map-state');if(status)label.append(status);
      button.append(label);locations.append(button);
    }
  }
  // Las conexiones son una representación de las aristas existentes, nunca destinos clicables.
  // Anchuras de Lora Medium 24 px medidas en el navegador (redondeadas hacia arriba).
  // Si se revela un desconocido, sólo su envolvente textual se ajusta al nombre real.
  const labelWidth:Record<string,number>={Enemigo:101,'Élite':90,Descanso:110,Comerciante:148,Santuario:112,Tesoro:90,Forja:90,Jefe:90,Desconocido:148,Acontecimiento:181,'Altar histórico':165,'Senda de sangre':186,'Pasaje secreto':163,Jaula:90};
  const flat=all.flat(),stableWidth=Math.max(...flat.map(n=>n.pos.x+245))-Math.min(...flat.map(n=>n.pos.x-245))+260;
  const stableHeight=Math.max(...flat.map(n=>n.pos.y+270))-Math.min(...flat.map(n=>n.pos.y-355))+350;
  const labelScale=Math.max(1,.58/Math.min(1180/stableWidth,440/stableHeight));
  const connectionStart=performance.now();
  const connectionNodes=all.map(r=>r.map(n=>({...n,labelHalf:Math.ceil((labelWidth[n.button.querySelector('.map-diorama-name')?.textContent??'']??186)*labelScale/2)+12,labelBottom:Math.ceil(230*((n.east.x-n.west.x)/384)+6+51*labelScale+12),available:n.button.matches('.available,.selected,[data-act="node"]'),selectable:n.button.matches('[data-act="node"]'),sealed:n.button.classList.contains('sealed')})));
  const planned=composeConnections(connectionNodes,run.links,run.mapSeed??run.seed0??0,run.step,run.trail);
  viewport.dataset.connectionMs=String(performance.now()-connectionStart);
  const lodStart=performance.now(),lod=planConnectionLOD(planned.routes,planned.gateways,connectionNodes);
  viewport.dataset.lodPlanMs=String(performance.now()-lodStart);viewport.dataset.guideCrossings=String(lod.crossings);
  const appendStone=(container:HTMLElement,s:Stone,state:ConnectionState)=>{
    const tile=div(`map-stone state-${state}`);place(tile,s.left,s.top,s.width,s.height);
    tile.dataset.variant=s.variant;tile.dataset.distance=String(s.distance);tile.dataset.centerX=String(s.x);tile.dataset.centerY=String(s.y);
    tile.dataset.detailTier=String(lod.tiers.get(s)??3);
    tile.style.zIndex=String(Math.round(s.y+10000-(s.underpass?20000:0)));
    if(s.underpass){tile.classList.add('map-stone-underpass');tile.dataset.underpass='true';}
    tile.append(img(`bridges/stones/floating_stone_${s.variant}`,'map-stone-art'));
    if(s.variant==='06')tile.append(img('bridges/stones/floating_stone_06_light','map-stone-light'));
    container.append(tile);
  };
  for(const route of planned.routes){
    const bridge=div('map-bridge');bridge.dataset.edge=route.id;bridge.dataset.state=route.state;bridge.dataset.start=route.start;bridge.dataset.end=route.end;bridge.dataset.gaps=String(route.gaps);bridge.dataset.length=String(route.length);
    bridge.setAttribute('aria-hidden','true');
    const guide=document.createElementNS('http://www.w3.org/2000/svg','svg');guide.classList.add('map-route-guide');guide.setAttribute('aria-hidden','true');
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.classList.add('map-guide-path',`state-${route.state}`);path.setAttribute('d',lod.guides.get(route.id)??'');guide.append(path);bridge.append(guide);
    for(const s of route.stones)appendStone(bridge,s,route.state);bridges.append(bridge);
  }
  for(const gate of planned.gateways){const group=div('map-bridge-gateway');group.dataset.gate=gate.id;group.dataset.edges=gate.edges.join(' ');group.setAttribute('aria-hidden','true');appendStone(group,gate.stone,gate.state);bridges.append(group);}
  // La consulta de un destino destaca su camino real sin añadir clics ni cambiar
  // los estados. En un cruce permite seguir una alternativa concreta del grafo.
  const highlight=(id?:string)=>{
    const selected=new Set(planned.routes.filter(r=>r.state==='available'&&`${r.col+1}:${r.to}`===id).map(r=>r.id));
    for(const child of Array.from(bridges.children) as HTMLElement[]){
      const edges=child.dataset.edge?[child.dataset.edge]:(child.dataset.edges?.split(' ')??[]);
      const belongs=edges.some(e=>selected.has(e));
      child.classList.toggle('map-connection-focus',selected.size>0&&belongs);
      child.classList.toggle('map-connection-quiet',selected.size>0&&!belongs);
      if(child.dataset.edge){const id=child.dataset.edge,guide=child.querySelector('.map-guide-path');guide?.setAttribute('d',(belongs?lod.focusGuides:lod.guides).get(id)??'');}
    }
  };
  for(const n of all.flat())if(n.button.matches('[data-act="node"]')){
    n.button.addEventListener('pointerenter',()=>highlight(n.button.dataset.mapIndex));
    n.button.addEventListener('pointerleave',()=>highlight());
    n.button.addEventListener('focus',()=>highlight(n.button.dataset.mapIndex));
    n.button.addEventListener('blur',()=>highlight());
  }
  const nodes=all.flat();
  const bounds:MapBounds={left:Math.min(...nodes.map(n=>n.left))-70,top:Math.min(...nodes.map(n=>n.top))-28,right:Math.max(...nodes.map(n=>n.left+n.width))+70,bottom:Math.max(...nodes.map(n=>n.top+n.height+205))};
  // Centrar las alternativas accesibles, no una columna lógica ni el jefe futuro.
  const last=run.step>0?all[run.step-1]?.[run.trail[run.step-1]!]:undefined;
  const current=all[Math.min(run.step,all.length-1)]??all[0]!;
  const accessible=current.filter(n=>n.button.matches('.available,.selected,[data-act="node"]'));
  const focus=accessible.length?accessible:current;
  const focusBounds:MapBounds={left:Math.min(...focus.map(n=>n.left)),right:Math.max(...focus.map(n=>n.left+n.width)),top:Math.min(...focus.map(n=>n.top)),bottom:Math.max(...focus.map(n=>n.top+n.height+65))};
  const target={x:(focusBounds.left+focusBounds.right)/2,y:(focusBounds.top+focusBounds.bottom)/2};
  // Al inicio, abre el encuadre hacia la expedición sin apartar la sala accesible.
  if(run.step===0&&focus.length===1&&all[1])target.x+=Math.min(300,(all[1]![0]!.pos.x-focus[0]!.pos.x)*.36);
  if(last){
    const ring=img('effects/selection_ring','map-current-ring');const ar=art('effects/selection_ring');
    const scale=.62,w=ar.size[0]!*scale,h=ar.size[1]!*scale;
    place(ring,last.pos.x-w/2,last.pos.y+18-h/2,w,h);light.append(ring);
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
  const key=`${run.code}|${run.zone}|${run.mapSeed??run.seed0??0}|${JSON.stringify(run.map)}|${JSON.stringify(run.links)}`;
  const previous=memory?.key===key?memory:undefined;
  const detailSpan=focusBounds.bottom-focusBounds.top+82;
  camera=new MapCamera(viewport,world,bounds,target,(state,min)=>{memory={key,step:run.step,state};zoomLabel.textContent=`${Math.round(state.zoom*100)}%`;viewport.dataset.minZoom=String(min);updateConnectionLOD(viewport,state.zoom);},previous?.state,!!previous&&previous.step!==run.step,detailSpan);
  active=camera;
}
