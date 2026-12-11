/** ART.UI.08.7.2/3/5 — representación ambiental; el mapa semántico sigue siendo la única fuente de acciones. */
import type { RunState, NodeKind } from '../game/run';
import { MapCamera, type MapBounds, type MapCameraState, type MapPoint } from './mapCamera';
import { composeMap, PLATFORM_SPAN, BOSS_SCALE } from './mapComposition';
import { mountMapNavigation } from './mapNavigation';
import './mapEnvironment.css';
import { medalElement, ornamentalIcon } from './ornamental';
import { dioramaId, MAP_ASSETS as ASSETS, zoneMapArt, zoneMapUrls, ZONE_MAP_ART, type ZoneMapArt } from './mapZones';
import { zoneStages } from '../game/stageAssign';
import { preloadStages } from '../render/stageArt';

const SRC=(id:string)=>`${import.meta.env.BASE_URL}map/${id}.png`;
const point=(p:number[]):MapPoint=>({x:p[0]!,y:p[1]!});
const art=(id:string)=>ASSETS[id]!;
const div=(cls:string)=>{const e=document.createElement('div');e.className=cls;return e;};
const text=(tag:'span'|'p'|'h2'|'summary',cls:string,value:string)=>{const e=document.createElement(tag);e.className=cls;e.textContent=value;return e;};
const img=(id:string,cls:string)=>{const e=document.createElement('img');e.className=cls;e.src=SRC(id);e.alt='';e.draggable=false;return e;};

interface VisualNode { button:HTMLButtonElement; artId:string; scale:number; pos:MapPoint; left:number; top:number; width:number; height:number; west:MapPoint; east:MapPoint }
function assetId(zone:ZoneMapArt,kind:NodeKind,button:HTMLButtonElement) {
  // El nuevo mapa conserva la revelación de eventos de main y los formatos históricos.
  // Un nodo sin arte específico (tesoro fuera de la Zona 1, jaula, altar, senda de sangre, pasaje secreto) usa la
  // plataforma neutra de su zona, nunca un icono descartado. ART.MAP.07: el encuentro desconocido (sin revelar) y el
  // acontecimiento revelado tienen dioramas distintos en todas las zonas.
  const unknown=!!button.querySelector('img')?.src.includes('/desconocido.') || (kind==='event' && !button.classList.contains('visited') && !button.classList.contains('current'));
  return dioramaId(zone,kind,unknown);
}

/** Recursos ya pedidos en esta sesión (el navegador los conserva en su caché). */
const warmed=new Set<string>();
function warm(urls:readonly string[]) { for(const url of urls){ if(warmed.has(url))continue; warmed.add(url); const i=new Image(); i.decoding='async'; i.src=url; } }
const idle=(fn:()=>void):void=>{ if(typeof window.requestIdleCallback==='function')window.requestIdleCallback(fn,{timeout:1500}); else setTimeout(fn,300); };
/**
 * ART.MAP.07.7 — carga anticipada sin bloquear: con el mapa a la vista se preparan los cinco escenarios de combate de la
 * zona (sólo esos: los de otras zonas se liberan) y, al llegar a la sala del jefe, el mapa de la zona siguiente, para que
 * el combate y el descenso no muestren un fondo vacío.
 */
function preloadAround(run:RunState) {
  idle(()=>{
    preloadStages(zoneStages(run.zone));
    const next=ZONE_MAP_ART[run.zone+1];
    if(next&&run.step>=run.map.length-1)warm(zoneMapUrls(next,import.meta.env.BASE_URL));
  });
}

function place(el:HTMLElement,x:number,y:number,w:number,h:number) { Object.assign(el.style,{left:`${x}px`,top:`${y}px`,width:`${w}px`,height:`${h}px`}); }
function makeLayer(name:string) { const el=div(`map-env-layer map-layer-${name}`);el.dataset.layer=name;return el; }
let active:MapCamera|undefined;
let memory:{key:string;step:number;state:MapCameraState}|undefined;

/** Reutiliza el DOM semántico de mapSvg: no reproduce disponibilidad, voto, revelación ni acceso. */
export function mountMapEnvironment(run:RunState, host:HTMLElement):void {
  const legacy=host.querySelector<HTMLElement>('.expedition-map');
  const zone=zoneMapArt(run.zone);
  if(!legacy||!zone)return;
  const buttons=Array.from(legacy.querySelectorAll<HTMLButtonElement>('.map-room'));
  if(buttons.length!==run.map.flat().length)return;
  active?.dispose();
  const viewport=div('map-environment');viewport.dataset.zone=zone.key;viewport.tabIndex=0;viewport.setAttribute('role','region');viewport.setAttribute('aria-label','Escenario de exploración. Arrastra para desplazarte, usa la rueda para ampliar.');
  const background=makeLayer('background');const landscape=document.createElement('img');landscape.className='map-landscape';landscape.alt='';landscape.draggable=false;landscape.src=`${import.meta.env.BASE_URL}map/${zone.background}`;background.append(landscape);
  const back=makeLayer('atmosphere-back'),world=div('map-world');
  const shadow=makeLayer('shadows'), locations=makeLayer('locations'), light=makeLayer('lighting');
  const front=makeLayer('atmosphere-front');
  world.append(shadow,locations,light);viewport.append(background,back,world,front);
  const all:VisualNode[][]=[];let index=0;
  const composition=composeMap(run.map.map(r=>r.length),run.links,run.mapSeed??run.seed0??0);
  viewport.dataset.crossings=String(composition.crossings);viewport.dataset.originalCrossings=String(composition.originalCrossings);
  viewport.dataset.layoutSeed=String(run.mapSeed??run.seed0??0);
  for(const [col,row] of run.map.entries()){
    all[col]=[];
    for(const [i,kind] of row.entries()){
      const button=buttons[index++]!;
      const visibleKind=(button.dataset.kind??kind) as NodeKind;
      const artId=assetId(zone,visibleKind,button), a=art(artId), anchor=point(a.anchors.surface_center!);
      const west=point(a.anchors.west!),east=point(a.anchors.east!);
      const pos=composition.positions[col]![i]!;
      const scale=PLATFORM_SPAN/Math.hypot(east.x-west.x,east.y-west.y)*(kind==='boss'?BOSS_SCALE:1);
      const left=pos.x-anchor.x*scale,top=pos.y-anchor.y*scale,width=a.size[0]!*scale,height=a.size[1]!*scale;
      const absolute=(p:MapPoint)=>({x:left+p.x*scale,y:top+p.y*scale});
      const node:VisualNode={button,artId,scale,pos,left,top,width,height,west:absolute(west),east:absolute(east)};all[col]!.push(node);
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
  // R2: el grafo se consulta únicamente para estados y destinos posteriores.
  // No se crea ninguna geometría de arista, losa, guía ni LOD de puentes.
  // 08.7.5: el sello rúnico se intercala por profundidad con los dioramas (capa de localizaciones).
  const consultation=mountMapNavigation(run,all,light,locations,viewport);
  const nodes=all.flat();
  const bounds:MapBounds={left:Math.min(...nodes.map(n=>n.left))-70,top:Math.min(...nodes.map(n=>n.top))-28,right:Math.max(...nodes.map(n=>n.left+n.width))+70,bottom:Math.max(...nodes.map(n=>n.top+n.height+205))};
  // Centrar las alternativas accesibles, no una columna lógica ni el jefe futuro.
  const current=all[Math.min(run.step,all.length-1)]??all[0]!;
  const accessible=current.filter(n=>n.button.matches('.available,.selected,[data-act="node"]'));
  // ART.GLOBAL.02: la sala de procedencia también entra en el encuadre inicial para que la interfaz
  // fija (cartela, votos, controles) nunca tape el último paso recorrido.
  const origin=run.step>0?all[run.step-1]?.[run.trail?.[run.step-1]??-1]:undefined;
  const focus=[...(accessible.length?accessible:current),...(origin?[origin]:[])];
  const focusBounds:MapBounds={left:Math.min(...focus.map(n=>n.left)),right:Math.max(...focus.map(n=>n.left+n.width)),top:Math.min(...focus.map(n=>n.top)),bottom:Math.max(...focus.map(n=>n.top+n.height+65))};
  const target={x:(focusBounds.left+focusBounds.right)/2,y:(focusBounds.top+focusBounds.bottom)/2};
  // Al inicio, abre el encuadre hacia la expedición sin apartar la sala accesible.
  if(run.step===0&&focus.length===1&&all[1])target.x+=Math.min(300,(all[1]![0]!.pos.x-focus[0]!.pos.x)*.36);
  // Interfaz fija: se trasladan los controles reales sin reescribir sus acciones.
  const ui=div('map-fixed-ui');ui.dataset.layer='interface';const topFixed=div('map-fixed-top'),bottom=div('map-fixed-bottom');
  const notice=div('map-fixed-notices');const notes=document.createElement('details');notes.className='map-notes';notes.append(text('summary','','Relato y avisos'));
  // ART.GLOBAL.02: cartela única con el nombre de la zona, su progreso y la instrucción de navegación.
  const title=legacy.querySelector('h2')?.textContent??'';
  const titleBlock=div('map-fixed-title map-zone-cartela');titleBlock.append(text('h2','',title));
  const oldLegend=Array.from(legacy.querySelectorAll('.map-legend span')).map(e=>e.textContent?.trim()??'').filter(Boolean);
  const help=document.createElement('details');help.className='map-help';const helpSummary=document.createElement('summary');helpSummary.className='orn-medal';helpSummary.setAttribute('aria-label','Ayuda del mapa');helpSummary.dataset.tip='<b>Ayuda del mapa</b>';helpSummary.innerHTML=ornamentalIcon('ayuda');help.append(helpSummary,text('p','','Arrastra el escenario y usa la rueda para acercarte o alejarte. Pulsa una sala accesible para elegirla. Las flechas desplazan la cámara si el mapa tiene el foco.'),text('p','',`Tipos presentes: ${oldLegend.join(' · ')}`));
  help.append(consultation);
  topFixed.append(titleBlock,notice);
  for(const child of Array.from(host.children)){
    if(child===legacy||!(child instanceof HTMLElement)||child.matches('.modal'))continue;
    if(child.matches('.map-instruction'))titleBlock.append(child);
    else if(child.matches('.map-vote-row,.zoneclear'))bottom.append(child);
    else if(child.querySelector('[data-act]')||child.matches('details'))notice.append(child);
    else notes.append(child);
  }
  if(notes.children.length>1)notice.prepend(notes);
  // B06: el contenido de los desplegables se consulta en un panel de nueve cortes.
  for(const d of [help,notes]){const panel=div('orn-panel map-panel');panel.append(...Array.from(d.children).filter(c=>c.tagName!=='SUMMARY'));d.append(panel);}
  const cameraBar=div('map-camera-bar');const controls=div('map-camera-controls');
  // ART.GLOBAL.02: medallones B02 con los iconos B07; mismas funciones de cámara y porcentaje visible.
  const zoomLabel=text('span','map-zoom-value','');zoomLabel.setAttribute('aria-live','polite');
  let camera:MapCamera;
  controls.append(medalElement('Alejar mapa','alejar',()=>camera.zoomBy(1/1.2)),zoomLabel,medalElement('Acercar mapa','acercar',()=>camera.zoomBy(1.2)),
    medalElement('Centrar en posición actual','centrar',()=>camera.recenter()),medalElement('Ver recorrido completo','recorrido',()=>camera.overview()));
  cameraBar.append(controls,help);bottom.prepend(cameraBar);ui.append(topFixed,bottom);
  legacy.replaceWith(viewport);host.append(ui);host.classList.add('ambient-map-host');
  const key=`${run.code}|${run.zone}|${run.mapSeed??run.seed0??0}|${JSON.stringify(run.map)}|${JSON.stringify(run.links)}`;
  const previous=memory?.key===key?memory:undefined;
  // Rótulos de dos líneas bajo cada sala: se reservan en el encuadre de detalle.
  const detailSpan=focusBounds.bottom-focusBounds.top+150;
  camera=new MapCamera(viewport,world,bounds,target,(state,min)=>{memory={key,step:run.step,state};zoomLabel.textContent=`${Math.round(state.zoom*100)}%`;viewport.dataset.minZoom=String(min);},previous?.state,!!previous&&previous.step!==run.step,detailSpan);
  active=camera;
  preloadAround(run);
}
