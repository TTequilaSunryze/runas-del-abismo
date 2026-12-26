/** VS.MAP.02.01: configuración y grafo procedural de la expedición. */
import { rand, shuffle, type RngBox } from '../core/rng';
import { allPaths, type ActMap, type MapKind } from './map';

type Range = readonly [number, number];
type Service = 'shop'|'treasure'|'shrine'|'forge';
export interface ExpeditionProfile {
  rooms:number; combat:Range; unknown:Range; elites:Range; opening:number;
  services:Readonly<Record<Service,number>>;
}
export const EXPEDITION_PROFILES: readonly ExpeditionProfile[] = [
  {rooms:9, combat:[3,4],unknown:[2,4],elites:[0,1],opening:2,services:{shop:1,treasure:1,shrine:1,forge:1}},
  {rooms:11,combat:[3,5],unknown:[3,5],elites:[0,2],opening:0,services:{shop:1,treasure:2,shrine:1,forge:1}},
  {rooms:13,combat:[4,6],unknown:[4,6],elites:[0,3],opening:0,services:{shop:2,treasure:2,shrine:2,forge:2}},
  {rooms:11,combat:[4,6],unknown:[3,5],elites:[0,2],opening:0,services:{shop:1,treasure:1,shrine:1,forge:1}},
];
export const UNKNOWN_ROOM_WEIGHTS = {event:60,combat:12,treasure:8,shop:6,rest:5,shrine:5,forge:4} as const;
/**
 * MAP.SIN_TESORO: en las expediciones creadas sin salas del tesoro (`RunState.noTreasure`), la cuota del tesoro
 * (8 de 100) pasa a acontecimiento. Las expediciones anteriores conservan UNKNOWN_ROOM_WEIGHTS.
 */
export const UNKNOWN_ROOM_WEIGHTS_NO_TREASURE = {event:68,combat:12,treasure:0,shop:6,rest:5,shrine:5,forge:4} as const;
/** Preparada para el catálogo de acontecimientos de la siguiente fase; no inventa eventos. */
export const EVENT_RARITY_WEIGHTS = {common:65,rare:30,legendary:5} as const;
export type UnknownRoomKind = keyof typeof UNKNOWN_ROOM_WEIGHTS;
export type EventRarity = keyof typeof EVENT_RARITY_WEIGHTS;
export const OPENING_SPELL_OPTIONS=3;
export const MAP_ATTEMPTS=256;
const SERVICES:readonly Service[]=['shop','treasure','shrine','forge'];
const inRange=(n:number,r:Range)=>n>=r[0]&&n<=r[1];
export const expeditionNodeId=(zone:number,depth:number,index:number)=>`z${zone+1}:d${depth+1}:n${index+1}`;
function weightedKind<K extends string>(box:RngBox,weights:Readonly<Record<K,number>>,last:K):K {
  let r=rand(box)*100;
  for(const kind of Object.keys(weights) as K[])if((r-=weights[kind])<0)return kind;
  return last;
}
export const resolveUnknown=(box:RngBox,noTreasure=false):UnknownRoomKind=>weightedKind(box,noTreasure?UNKNOWN_ROOM_WEIGHTS_NO_TREASURE:UNKNOWN_ROOM_WEIGHTS,'forge');
/**
 * MAP.SIN_TESORO: perfil sin salas del tesoro. Cada sala del tesoro del perfil se sustituye por una sala desconocida
 * (que, al resolverse, es casi siempre un acontecimiento); el máximo de desconocidas por ruta crece en la misma cantidad
 * para que la sustitución no deje mapas sin solución.
 */
export function profileWithoutTreasure(p:ExpeditionProfile):ExpeditionProfile {
  const t=p.services.treasure;
  return {...p,unknown:[p.unknown[0],p.unknown[1]+t],services:{...p.services,treasure:0}};
}
/**
 * «Sin descanso» (RDA-BUG-301): el mapa ya no tiene hogueras de elección que quitar, así que el modificador cambia en cada
 * zona una sala desconocida segura por un combate. El descanso previo al jefe se mantiene.
 */
export function profileWithoutRest(p:ExpeditionProfile):ExpeditionProfile {
  return {...p,combat:[p.combat[0]+1,p.combat[1]+1],unknown:[p.unknown[0]-1,p.unknown[1]]};
}
/** Rareza objetivo para el futuro catálogo; no asigna artificialmente rareza a eventos antiguos. */
export const resolveEventRarity=(box:RngBox):EventRarity=>weightedKind(box,EVENT_RARITY_WEIGHTS,'legendary');
/** Validador independiente: verifica estructura, rutas completas y acceso sin élites. */
export function validateExpeditionMap(m:ActMap,p:ExpeditionProfile):string[] {
  const errors=new Set<string>(),L=m.layers.length;
  if(L!==p.rooms||m.links.length!==L-1||m.layers.some(row=>!row.length))return ['Longitud o capas inválidas'];
  if(m.layers.at(-2)?.length!==1||m.layers.at(-2)?.[0]!=='rest'||m.layers.at(-1)?.length!==1||m.layers.at(-1)?.[0]!=='boss')errors.add('Convergencia final inválida');
  for(let l=0;l<L-1;l++){
    const row=m.layers[l]!,next=m.layers[l+1]!,links=m.links[l]!;
    if(links.length!==row.length||links.some(to=>!to.length||new Set(to).size!==to.length||to.some(i=>!Number.isInteger(i)||i<0||i>=next.length)))return ['Conexiones inválidas o camino sin salida'];
    if(next.some((_,i)=>!links.some(to=>to.includes(i))))errors.add('Nodo inaccesible');
  }
  for(let l=0;l<p.opening;l++)if(m.layers[l]?.length!==1||m.layers[l]?.[0]!=='combat')errors.add('Apertura obligatoria inválida');
  if(!p.opening&&new Set(m.layers[0]).size<2)errors.add('Sin alternativas de inicio');
  if(m.layers.flat().some(k=>!['combat','event','elite','rest','boss',...SERVICES].includes(k)))errors.add('Tipo de sala no aprobado');
  let totalServices=0;
  for(const k of SERVICES){const n=m.layers.flat().filter(x=>x===k).length;totalServices+=n;if(n<p.services[k])errors.add(`Servicio insuficiente: ${k}`);}
  const safe=new Set<string>();let safePaths=0;
  for(const path of allPaths(m)){
    const nodes=path.map((i,l)=>m.layers[l]![i]!);
    const count=(k:MapKind)=>nodes.filter(x=>x===k).length;
    if(!inRange(count('combat'),p.combat))errors.add('Combates fuera de rango');
    if(!inRange(count('event'),p.unknown))errors.add('Desconocidas fuera de rango');
    if(!inRange(count('elite'),p.elites))errors.add('Élites fuera de rango');
    if(nodes.some((k,l)=>k==='event'&&nodes[l-1]==='event'&&nodes[l-2]==='event'))errors.add('Tres desconocidas seguidas');
    if(nodes.slice(0,-1).includes('boss'))errors.add('Jefe prematuro');
    if(!count('elite')){safePaths++;path.forEach((i,l)=>safe.add(`${l}:${i}`));}
    if(SERVICES.reduce((n,k)=>n+count(k),0)>=totalServices)errors.add('Ruta acapara todos los servicios');
  }
  if(!safePaths)errors.add('Sin ruta sin élites');
  m.layers.forEach((row,l)=>row.forEach((k,i)=>{if(SERVICES.includes(k as Service)&&!safe.has(`${l}:${i}`))errors.add('Servicio obliga a élite');}));
  if(m.layers.slice(p.opening,-2).filter(row=>new Set(row).size>1).length<2)errors.add('Mapa sin alternativas estratégicas');
  return [...errors];
}
/** Las filas de riesgo garantizan las cuotas mínimas; las de elección reparten los servicios.
 * Los cruces entre combate y desconocida de dos filas conservan el presupuesto de ruta.
 */
function candidate(box:RngBox,p:ExpeditionProfile,noOptionalRest:boolean,extraUnknown=0):ActMap {
  const fixedC=p.combat[0],fixedE=p.unknown[0],flex=p.rooms-2-fixedC-fixedE;
  if(flex<1||p.opening>fixedC)throw new Error('VS.MAP: presupuesto de salas incompatible');
  // MAP.SIN_TESORO: las plazas del tesoro se reparten como salas desconocidas en las mismas filas de elección.
  const serviceList:MapKind[]=shuffle(box,[...SERVICES.flatMap(k=>Array.from({length:p.services[k]},():MapKind=>k)),...Array.from({length:extraUnknown},():MapKind=>'event')]);
  if(serviceList.length<flex||serviceList.length>flex*3)throw new Error('VS.MAP: presupuesto de servicios incompatible');
  const rows:MapKind[][]=Array.from({length:flex},()=>[]);
  serviceList.forEach((k,i)=>rows[i%flex]!.push(k));
  const risk=shuffle(box,Array.from({length:flex},(_,i)=>i));
  for(let i=0;i<Math.min(p.elites[1],flex);i++)rows[risk[i]!]!.push('elite');
  for(let i=0;i<Math.min(p.combat[1]-fixedC,flex);i++){
    const row=rows[risk[(i+1)%flex]!]!;if(row.length<4)row.push('combat');
  }
  for(let i=0;i<Math.min(p.unknown[1]-fixedE,flex);i++){
    // Sin tesoro, una fila que ya ofrece una desconocida no repite la misma alternativa.
    const row=rows[risk[i]!]!;if(row.length<4&&rand(box)<.6&&!(extraUnknown&&row.includes('event')))row.push('event');
  }
  // Toda fila de servicios tiene alternativas, incluso sin afectar cuotas de combate.
  for(const row of rows)if(row.length===1)row.push(noOptionalRest?'combat':'rest');
  const opening:MapKind[][]=Array.from({length:p.opening},()=>['combat']);
  const remaining=shuffle(box,[...Array.from({length:fixedC-p.opening},():MapKind[]=>['combat']),...Array.from({length:fixedE},():MapKind[]=>['event']),...rows.map(r=>shuffle(box,r))]);
  // Si no hay apertura fija, empieza siempre con una elección real.
  if(!p.opening&&remaining[0]!.length===1){const idx=remaining.findIndex(r=>r.length>1);[remaining[0],remaining[idx]]=[remaining[idx]!,remaining[0]!];}
  const layers=[...opening,...remaining,['rest'] as MapKind[],['boss'] as MapKind[]];
  const coupled=new Set<number>();
  for(let l=p.opening;l<layers.length-3;l++){
    const a=layers[l]!,b=layers[l+1]!;
    if(a.length===1&&b.length===1&&((a[0]==='combat'&&b[0]==='event')||(a[0]==='event'&&b[0]==='combat'))&&rand(box)<.65){
      layers[l]=[a[0]!,b[0]!];layers[l+1]=[b[0]!,a[0]!];coupled.add(l);l++;
    }
  }
  const links=layers.slice(0,-1).map((row,l)=>row.map((_,i)=>coupled.has(l)?[i]:layers[l+1]!.map((_,j)=>j)));
  return {layers,links};
}
export function generateExpeditionMap(box:RngBox,zone:number,noOptionalRest=false,noTreasure=false):ActMap {
  const base=EXPEDITION_PROFILES[zone];if(!base)throw new Error(`VS.MAP: zona ${zone+1} no configurada`);
  const kind=noTreasure?profileWithoutTreasure(base):base,p=noOptionalRest?profileWithoutRest(kind):kind,extra=noTreasure?base.services.treasure:0;
  let errors:string[]=[];
  for(let i=0;i<MAP_ATTEMPTS;i++){const m=candidate(box,p,noOptionalRest,extra);errors=validateExpeditionMap(m,p);if(!errors.length)return m;}
  throw new Error(`VS.MAP: zona ${zone+1} sin solución en ${MAP_ATTEMPTS} intentos: ${errors.join('; ')}`);
}
