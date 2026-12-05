/** ART.UI.08.7.4.R1. Sólo representación: conserva plan, aristas y coordenadas. */
import type { MapPoint } from './mapCamera';
import type { Connection, Gateway, ConnectionNode, Stone } from './mapConnections';

type Box={left:number;right:number;top:number;bottom:number};
type Segment={a:MapPoint;b:MapPoint;route:Connection;cuts:[number,number][]};
const dist=(a:MapPoint,b:MapPoint)=>Math.hypot(a.x-b.x,a.y-b.y);
const lerp=(a:MapPoint,b:MapPoint,t:number):MapPoint=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const cross=(a:MapPoint,b:MapPoint)=>a.x*b.y-a.y*b.x;
const sub=(a:MapPoint,b:MapPoint)=>({x:a.x-b.x,y:a.y-b.y});
const clamp=(n:number)=>Math.max(0,Math.min(1,n));

/** Escoge subconjuntos anidados y regulares del plan aprobado; ningún sprite se mueve. */
function tileTiers(route:Connection,chain:readonly MapPoint[]):Map<Stone,number> {
  const tiers=new Map<Stone,number>();
  const length=chain.slice(1).reduce((s,p,i)=>s+dist(p,chain[i]!),0);
  const candidates=route.stones.filter(s=>!s.underpass);
  const selected:number[]=[0,route.length];
  const fill=(count:number,tier:number)=>{
    while(tiers.size<Math.min(count,candidates.length)){
      let pick:Stone|undefined,best=-1;
      for(const s of candidates){if(tiers.has(s))continue;
        const spacing=Math.min(...selected.map(d=>Math.abs(s.distance-d)));
        // Preferir una pieza reconocible sin descompensar las distancias.
        const score=spacing*(.9+.1*Math.min(1,s.width/70));
        if(score>best){best=score;pick=s;}
      }
      if(!pick)break;tiers.set(pick,tier);selected.push(pick.distance);
    }
  };
  // Vista estratégica: máximo tres fragmentos independientes por arista.
  fill(Math.max(1,Math.min(3,Math.round(length/720))),0);
  fill(Math.max(tiers.size,Math.min(17,Math.ceil(length/150)-1)),1);
  fill(Math.max(tiers.size,Math.min(25,Math.ceil(length/108)-1)),2);
  for(const s of route.stones)if(!tiers.has(s))tiers.set(s,3);
  return tiers;
}

function lineDistance(p:MapPoint,a:MapPoint,b:MapPoint):number {
  const v=sub(b,a),w=sub(p,a),d=v.x*v.x+v.y*v.y;
  return dist(p,lerp(a,b,d?clamp((v.x*w.x+v.y*w.y)/d):0));
}
/** Simplificación conservadora de la trayectoria de losas, no del grafo. */
function simplify(points:readonly MapPoint[],tolerance:number):MapPoint[] {
  if(points.length<=2)return [...points];
  let max=0,at=0;for(let i=1;i<points.length-1;i++){const d=lineDistance(points[i]!,points[0]!,points.at(-1)!);if(d>max){max=d;at=i;}}
  if(max<=tolerance)return [points[0]!,points.at(-1)!];
  return [...simplify(points.slice(0,at+1),tolerance).slice(0,-1),...simplify(points.slice(at),tolerance)];
}
function smoothGuide(points:readonly MapPoint[]):MapPoint[]{
  // Curva local de tensión limitada. Mantiene los nudos de anclaje y no
  // reproduce los pequeños zigzags de los escalones de recuperación.
  const result=[points[0]!];
  for(let i=1;i<points.length;i++){
    const a=points[i-1]!,b=points[i]!,prev=points[i-2]??a,next=points[i+1]??b;
    const length=dist(a,b);if(length<1)continue;
    const tangent=(p:MapPoint,q:MapPoint)=>{const v=sub(q,p),l=Math.hypot(v.x,v.y)||1,amount=Math.min(l/6,length*.25);return {x:v.x/l*amount,y:v.y/l*amount};};
    const u=tangent(prev,b),v=tangent(a,next),c={x:a.x+u.x,y:a.y+u.y},d={x:b.x-v.x,y:b.y-v.y};
    const samples=Math.max(2,Math.min(7,Math.ceil(length/60)));
    for(let k=1;k<=samples;k++){const t=k/samples,q=1-t;result.push({x:q*q*q*a.x+3*q*q*t*c.x+3*q*t*t*d.x+t*t*t*b.x,y:q*q*q*a.y+3*q*q*t*c.y+3*q*t*t*d.y+t*t*t*b.y});}
  }
  return result;
}
function cutBox(s:Segment,b:Box){
  let lo=0,hi=1;
  for(const [a,d,min,max] of [[s.a.x,s.b.x-s.a.x,b.left,b.right],[s.a.y,s.b.y-s.a.y,b.top,b.bottom]]){
    if(Math.abs(d!)<1e-8){if(a!<min!||a!>max!)return;continue;}
    const t0=(min!-a!)/d!,t1=(max!-a!)/d!;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));if(hi<=lo)return;
  }
  if(hi>lo)s.cuts.push([lo,hi]);
}
const rank:Record<Connection['state'],number>={discarded:0,blocked:1,walked:2,available:3};
function intersection(a:Segment,b:Segment):[number,number]|undefined {
  const v=sub(a.b,a.a),w=sub(b.b,b.a),q=sub(b.a,a.a),det=cross(v,w);
  if(Math.abs(det)<.01)return;
  const t=cross(q,w)/det,u=cross(q,v)/det;
  if(t>0&&t<1&&u>0&&u<1)return [t,u];
}
function cutCircle(s:Segment,p:MapPoint,radius:number){
  const v=sub(s.b,s.a),w=sub(s.a,p),a=v.x*v.x+v.y*v.y,b=2*(v.x*w.x+v.y*w.y),c=w.x*w.x+w.y*w.y-radius*radius;
  const disc=b*b-4*a*c;if(disc<=0||a===0)return;
  const lo=(-b-Math.sqrt(disc))/(2*a),hi=(-b+Math.sqrt(disc))/(2*a);
  if(hi>0&&lo<1)s.cuts.push([lo,hi]);
}
function visibleParts(s:Segment):[MapPoint,MapPoint][] {
  const result:[MapPoint,MapPoint][]=[];let cursor=0;
  for(const [lo,hi] of s.cuts.map(([a,b])=>[clamp(a),clamp(b)] as const).sort((a,b)=>a[0]-b[0])){
    if(lo>cursor)result.push([lerp(s.a,s.b,cursor),lerp(s.a,s.b,lo)]);cursor=Math.max(cursor,hi);
  }
  if(cursor<1)result.push([lerp(s.a,s.b,cursor),s.b]);return result;
}

export interface ConnectionLOD { tiers:Map<Stone,number>; guides:Map<string,string>; focusGuides:Map<string,string>; crossings:number }
export function planConnectionLOD(routes:readonly Connection[],gateways:readonly Gateway[],nodes:readonly (readonly ConnectionNode[])[]):ConnectionLOD {
  const gates=new Map(gateways.map(g=>[g.id,g.stone]));const tiers=new Map<Stone,number>(),segments:Segment[]=[];
  for(const gate of gateways)tiers.set(gate.stone,0);
  const boxes:Box[]=nodes.flatMap(row=>row.flatMap(n=>{
    const span=n.east.x-n.west.x,half=span/2+13;
    return [{left:n.pos.x-half,right:n.pos.x+half,top:n.pos.y-300*(span/384),bottom:n.pos.y+230*(span/384)},
      {left:n.pos.x-(n.labelHalf??410),right:n.pos.x+(n.labelHalf??410),top:n.pos.y+205*(span/384),bottom:n.pos.y+(n.labelBottom??470*(span/384))}];
  }));
  for(const route of routes){
    const chain=[gates.get(route.start)!,...route.stones,gates.get(route.end)!];
    for(const [stone,tier] of tileTiers(route,chain))tiers.set(stone,tier);
    const knots=new Set(simplify(chain,66));
    for(const stone of route.stones)if(tiers.get(stone)===0)knots.add(stone);
    const p=smoothGuide(chain.filter(point=>knots.has(point)));
    for(let i=1;i<p.length;i++){const s:Segment={a:p[i-1]!,b:p[i]!,route,cuts:[]};if(dist(s.a,s.b)>1){for(const box of boxes)cutBox(s,box);segments.push(s);}}
  }
  // Un cruce ajeno conserva un recorte en la guía inferior. Las bifurcaciones
  // auténticas tienen un origen/llegada común y no necesitan un corte allí.
  const serialize=()=>{
    const guides=new Map<string,string[]>(),lastPoint=new Map<string,MapPoint>();
    const fmt=(p:MapPoint)=>`${Math.round(p.x*10)/10} ${Math.round(p.y*10)/10}`;
    for(const s of segments){const parts=guides.get(s.route.id)??[];for(const [a,b] of visibleParts(s))if(dist(a,b)>2){const last=lastPoint.get(s.route.id);parts.push(last&&dist(last,a)<.8?`L${fmt(b)}`:`M${fmt(a)}L${fmt(b)}`);lastPoint.set(s.route.id,b);}guides.set(s.route.id,parts);}
    return new Map([...guides].map(([key,value])=>[key,value.join(' ')]));
  };
  // El recorrido que se consulta puede leerse completo; conserva los recortes
  // de arquitectura, pero queda por encima de las guías ajenas atenuadas.
  const focusGuides=serialize();
  let crossings=0;const crossingCuts=new Map<string,MapPoint[]>();
  for(let i=0;i<segments.length;i++)for(let j=i+1;j<segments.length;j++){
    const a=segments[i]!,b=segments[j]!;if(a.route===b.route)continue;
    // Los recorridos están por corredores; evita comparar etapas remotas.
    if(Math.abs(a.route.col-b.route.col)>1)continue;
    const hit=intersection(a,b);if(!hit)continue;
    const p=lerp(a.a,a.b,hit[0]);
    const shared=[a.route.start,a.route.end].filter(id=>id===b.route.start||id===b.route.end);
    if(shared.some(id=>dist(p,gates.get(id)!)<85))continue;
    const aAbove=rank[a.route.state]>rank[b.route.state]||(rank[a.route.state]===rank[b.route.state]&&a.route.id<b.route.id);
    const lower=aAbove?b:a,points=crossingCuts.get(lower.route.id)??[];points.push(p);crossingCuts.set(lower.route.id,points);crossings++;
  }
  for(const s of segments)for(const p of crossingCuts.get(s.route.id)??[])cutCircle(s,p,27);
  return {tiers,guides:serialize(),focusGuides,crossings};
}

const smooth=(a:number,b:number,z:number)=>{const t=clamp((z-a)/(b-a));return t*t*(3-2*t);};
/** Sólo cuatro variables de representación y visibilidad. No recompone ni mide
 *  el grafo durante el arrastre: la cámara y su estado no se modifican. */
export function updateConnectionLOD(viewport:HTMLElement,zoom:number):void {
  if(Number(viewport.dataset.lodZoom)===zoom)return;
  const start=performance.now();viewport.dataset.lodZoom=String(zoom);
  const weights=[smooth(.34,.62,zoom),smooth(.76,1.04,zoom),smooth(1.16,1.78,zoom)];
  weights.forEach((v,i)=>{viewport.style.setProperty(`--map-lod-a${i+1}`,String(v));viewport.style.setProperty(`--map-lod-v${i+1}`,v>0?'visible':'hidden');});
  const guide=1-smooth(.38,1.22,zoom);
  viewport.style.setProperty('--map-guide-alpha',String(guide));viewport.style.setProperty('--map-guide-visible',guide>0?'visible':'hidden');
  viewport.style.setProperty('--map-guide-width',String(Math.max(1.5,1.1/zoom)));
  viewport.dataset.lodMs=String(performance.now()-start);
  viewport.dataset.lodUpdates=String(Number(viewport.dataset.lodUpdates??0)+1);
}
