/** ART.UI.08.7.4 — losas independientes, sin cambios en el grafo ni en la cámara. */
import type { MapPoint } from './mapCamera';
import stones from './mapStoneLayout.json';

export type ConnectionState='available'|'walked'|'blocked'|'discarded';
export interface ConnectionNode { pos:MapPoint; left:number; top:number; width:number; height:number; west:MapPoint; east:MapPoint; available:boolean; selectable?:boolean; sealed?:boolean; labelHalf?:number; labelBottom?:number }
export interface Stone { variant:string; x:number; y:number; left:number; top:number; width:number; height:number; distance:number; underpass?:boolean }
export interface Connection { id:string; col:number; from:number; to:number; state:ConnectionState; start:string; end:string; stones:Stone[]; gaps:number; length:number }
export interface Gateway { id:string; stone:Stone; state:ConnectionState; edges:string[] }
type Graph=readonly (readonly (readonly number[])[])[];
type Rect={left:number;top:number;right:number;bottom:number};
interface Plan { routes:Connection[]; gateways:Gateway[] }
const byId=new Map(stones.map(s=>[s.id,s]));
const priority:Record<ConnectionState,number>={discarded:0,blocked:1,walked:2,available:3};

function hash(seed:number,...values:number[]):number {
  let h=seed>>>0;for(const value of values){h=Math.imul(h^(value+0x9e3779b9),0x85ebca6b);h^=h>>>13;}
  h=Math.imul(h^(h>>>16),0x7feb352d);return ((h^(h>>>15))>>>0)/0x100000000;
}
const variant=(seed:number,col:number,i:number,j:number,k:number)=>{
  if(k%8===Math.floor(hash(seed,col,i,j,55)*8))return '06';
  const t=hash(seed,col,i,j,k);
  return t<.64?'01':t<.75?'02':t<.85?'03':t<.93?'04':'05';
};
const rect=(s:Stone):Rect=>({left:s.left,top:s.top,right:s.left+s.width,bottom:s.top+s.height});
const overlap=(a:Rect,b:Rect,pad=0)=>a.left<b.right+pad&&a.right+pad>b.left&&a.top<b.bottom+pad&&a.bottom+pad>b.top;
function makeStone(id:string,p:MapPoint,distance=0,scale=1):Stone {
  const art=byId.get(id)!,a=art.anchors.surface_center;
  const width=art.size[0]!/2*scale,height=art.size[1]!/2*scale;
  return {variant:id,x:p.x,y:p.y,left:p.x-a[0]!/2*scale,top:p.y-a[1]!/2*scale,width,height,distance};
}
const metric=(a:MapPoint,b:MapPoint)=>Math.hypot((a.x-b.x)/112,(a.y-b.y)/72);
function cubic(a:MapPoint,b:MapPoint,c:MapPoint,d:MapPoint,t:number):MapPoint {
  const q=1-t;return {x:q*q*q*a.x+3*q*q*t*b.x+3*q*t*t*c.x+t*t*t*d.x,y:q*q*q*a.y+3*q*q*t*b.y+3*q*t*t*c.y+t*t*t*d.y};
}
/** Distancia anisótropa: una losa horizontal es más ancha que alta. */
function curve(a:MapPoint,b:MapPoint,offset:number,scale:number,lane?:number) {
  const dx=b.x-a.x,dy=b.y-a.y;
  const c={x:a.x+dx*.42+offset,y:a.y+dy*.06},d={x:b.x-dx*.42+offset,y:b.y-dy*.06};
  const points=[{...a,d:0}];let length=0;
  const add=(p:MapPoint)=>{length+=metric(points.at(-1)!,p)/scale;points.push({...p,d:length});};
  if(lane===undefined){for(let k=1;k<=128;k++)add(cubic(a,c,d,b,k/128));}
  else {
    // Giro progresivo por un corredor propio. El centro del camino también
    // avanza horizontalmente: evita las columnas de escalones verticales.
    const sign=Math.sign(dy),turn=Math.min(360,Math.abs(dy)*.28);
    const spread=Math.min(64,Math.max(14,dx*.14));
    const enter={x:Math.max(a.x,lane-spread),y:a.y+sign*turn},leave={x:Math.min(b.x,lane+spread),y:b.y-sign*turn};
    for(let k=1;k<=40;k++)add(cubic(a,{x:enter.x,y:a.y},{x:enter.x,y:a.y+sign*turn*.45},enter,k/40));
    for(let k=1;k<=64;k++)add(cubic(enter,{x:enter.x,y:enter.y+(leave.y-enter.y)*.4},{x:leave.x,y:leave.y-(leave.y-enter.y)*.4},leave,k/64));
    for(let k=1;k<=40;k++)add(cubic(leave,{x:leave.x,y:b.y-sign*turn*.45},{x:leave.x,y:b.y},b,k/40));
  }
  const at=(s:number):MapPoint=>{
    const distance=Math.min(length,Math.max(0,s));let i=1;while(i<points.length-1&&points[i]!.d<distance)i++;
    const l=points[i-1]!,r=points[i]!,t=(distance-l.d)/Math.max(.0001,r.d-l.d);return {x:l.x+(r.x-l.x)*t,y:l.y+(r.y-l.y)*t};
  };
  return {length,at};
}

/** Estado de presentación derivado del camino real y de las opciones semánticas. */
export function connectionStates(nodes:readonly (readonly ConnectionNode[])[],links:Graph,step:number,trail:readonly number[]):Map<string,ConnectionState> {
  const reachable:Array<Set<number>>=nodes.map(()=>new Set());
  nodes[step]?.forEach((n,i)=>{if(n.available)reachable[step]!.add(i);});
  for(let col=step;col<links.length;col++)for(const i of reachable[col]??[])for(const j of links[col]?.[i]??[])reachable[col+1]?.add(j);
  const states=new Map<string,ConnectionState>();
  links.forEach((rows,col)=>rows.forEach((to,i)=>to.forEach(j=>{
    const id=`${col}:${i}-${col+1}:${j}`;
    const walked=col+1<step&&trail[col]===i&&trail[col+1]===j;
    const target=nodes[col+1]?.[j];
    const current=col+1===step&&trail[col]===i;
    const available=current&&!!(target?.selectable??target?.available);
    const temporarilyBlocked=current&&(target?.available||target?.sealed);
    const spent=col<step||!reachable[col]?.has(i)||!reachable[col+1]?.has(j);
    states.set(id,walked?'walked':available?'available':temporarilyBlocked?'blocked':spent?'discarded':'blocked');
  })));
  return states;
}

/** Las puertas de salida/llegada se comparten solo entre aristas que tienen un
 * extremo lógico común. Las intersecciones ajenas no comparten ninguna losa. */
export function composeConnections(nodes:readonly (readonly ConnectionNode[])[],links:Graph,seed:number,step:number,trail:readonly number[]):Plan {
  const states=connectionStates(nodes,links,step,trail),routes:Connection[]=[],gateways=new Map<string,Gateway>();
  const forbidden:Rect[]=nodes.flatMap(row=>row.flatMap(n=>{
    // Envolvente estable incluso al revelar el contenido de una sala desconocida.
    const span=n.east.x-n.west.x,half=span/2+12;
    return [{left:n.pos.x-half,right:n.pos.x+half,top:n.pos.y-300*(span/384),bottom:n.pos.y+230*(span/384)},
      // Reserva conservadora de lectura (incluido zoom global); no se encamina por el rótulo.
      {left:n.pos.x-(n.labelHalf??410),right:n.pos.x+(n.labelHalf??410),top:n.pos.y+205*(span/384),bottom:n.pos.y+(n.labelBottom??470*(span/384))}];
  }));
  // Búsqueda espacial por corredor: una caja nunca se reserva dos veces.
  const bins=new Map<string,Rect[]>();
  const cells=(r:Rect)=>{const a:string[]=[];for(let x=Math.floor((r.left-4)/128);x<=Math.floor((r.right+4)/128);x++)for(let y=Math.floor((r.top-4)/128);y<=Math.floor((r.bottom+4)/128);y++)a.push(`${x}:${y}`);return a;};
  const reserve=(r:Rect)=>{for(const k of cells(r)){const group=bins.get(k)??[];group.push(r);bins.set(k,group);}};
  const free=(s:Stone)=>{const r=rect(s);return !forbidden.some(b=>overlap(r,b,1))&&!cells(r).some(k=>(bins.get(k)??[]).some(b=>overlap(r,b,3)));};
  const mutable:Array<{route:Connection; a:MapPoint;b:MapPoint;offset:number;scale:number;lane?:number;left:number;right:number}>=[];
  links.forEach((rows,col)=>{
    const specs=rows.flatMap((targets,i)=>targets.map(j=>({i,j,targets,a:nodes[col]?.[i],b:nodes[col+1]?.[j],lane:-1}))).filter(e=>e.a&&e.b);
    // Colorea intervalos verticales: los caminos con tramos simultáneos reciben
    // carriles distintos. Los que no coinciden en altura pueden reutilizar uno.
    const lanes:number[]=[];
    const vertical=specs.filter(e=>Math.abs(e.a!.pos.y-e.b!.pos.y)>210).sort((a,b)=>Math.min(a.a!.pos.y,a.b!.pos.y)-Math.min(b.a!.pos.y,b.b!.pos.y)||a.i-b.i||a.j-b.j);
    for(const e of vertical){const lo=Math.min(e.a!.pos.y,e.b!.pos.y),hi=Math.max(e.a!.pos.y,e.b!.pos.y);let l=lanes.findIndex(end=>end+75<lo);if(l<0)l=lanes.length;lanes[l]=hi;e.lane=l;}
    const left=Math.max(...specs.map(e=>e.a!.pos.x+(e.a!.east.x-e.a!.west.x)/2));
    const right=Math.min(...specs.map(e=>e.b!.pos.x-(e.b!.east.x-e.b!.west.x)/2));
    const corridor=right-left;
    // Cuando el grafo obliga a muchos carriles simultáneos, se reduce la escala
    // uniformemente en este corredor, sin cambiar ni la perspectiva ni la forma.
    const scale=Math.min(1,Math.max(.52,(corridor-34)/(Math.max(1,lanes.length)*110+176)));
    const portOffset=12+50*scale,innerLeft=left+portOffset+50*scale+7,innerRight=right-portOffset-50*scale-7;
    const laneX=(l:number)=>lanes.length===1?(innerLeft+innerRight)/2:innerLeft+(innerRight-innerLeft)*l/Math.max(1,lanes.length-1);
    for(const spec of specs){const {i,j,targets,a,b}=spec;if(!a||!b)continue;
    const id=`${col}:${i}-${col+1}:${j}`,state=states.get(id)!;
    const start=`${col}:${i}:out`,end=`${col+1}:${j}:in`;
    const pointA={x:a.pos.x+(a.east.x-a.west.x)/2+portOffset,y:a.pos.y},pointB={x:b.pos.x-(b.east.x-b.west.x)/2-portOffset,y:b.pos.y};
    const addGate=(key:string,p:MapPoint,n:number,degree:number)=>{
      let gate=gateways.get(key);
      if(!gate){const rune=degree>1||hash(seed,col,n,81)<.30;gate={id:key,stone:makeStone(rune?'06':'01',p,0,scale),state,edges:[]};gateways.set(key,gate);reserve(rect(gate.stone));}
      gate.edges.push(id);if(priority[state]>priority[gate.state])gate.state=state;
    };
    const incoming=rows.filter(to=>to.includes(j)).length;
    addGate(start,pointA,i,targets.length);addGate(end,pointB,j,incoming);
    const route={id,col,from:i,to:j,state,start,end,stones:[],gaps:0,length:0};routes.push(route);
    // Un pequeño desplazamiento del control central evita curvas idénticas en haces densos.
    const fraction=targets.length>1?targets.indexOf(j)/(targets.length-1)-.5:0;
    const offset=Math.max(-36,Math.min(36,fraction*56+(hash(seed,col,i,j,27)-.5)*16));
    mutable.push({route,a:pointA,b:pointB,offset,scale,lane:spec.lane<0?undefined:laneX(spec.lane),left:left+17,right:right-17});
    }
  });
  // Se reserva por franjas de altura, no por una ruta completa: así una arista
  // densa no puede acaparar todo el corredor de las demás.
  mutable.sort((a,b)=>metric(a.a,a.b)-metric(b.a,b.b)||a.route.id.localeCompare(b.route.id));
  type Sample={entry:typeof mutable[number];p:ReturnType<typeof curve>;desired:number;id:string;stepSize:number;y:number};
  const samples:Sample[]=[];
  for(const entry of mutable){
    const {route,a,b,offset,scale,lane}=entry,p=curve(a,b,offset,scale,lane);route.length=p.length;
    const count=Math.max(1,Math.round(p.length));const stepSize=p.length/count;
    for(let k=1;k<count;k++){
      const desired=k*stepSize,id=variant(seed,route.col,route.from,route.to,k);
      samples.push({entry,p,desired,id,stepSize,y:p.at(desired).y+(hash(seed,route.col,route.from,route.to,k,91)-.5)*18*scale});
    }
  }
  samples.sort((a,b)=>a.y-b.y||a.entry.route.id.localeCompare(b.entry.route.id));
  for(const sample of samples){
      const {entry,p,desired,id,stepSize}=sample,{route,scale}=entry;
      let chosen:Stone|undefined;
      for(const delta of [0,-.18,.18,-.34,.34,-.48,.48]){
        const distance=desired+stepSize*delta;if(distance<.58||p.length-distance<.58||route.stones.some(s=>Math.abs(s.distance-distance)<.62))continue;
        const point=p.at(distance);
        for(const v of id==='02'?['02']:[id,'02']){const s=makeStone(v,point,distance,scale);if(free(s)){chosen=s;break;}}
        if(chosen)break;
      }
      if(chosen){route.stones.push(chosen);reserve(rect(chosen));}else route.gaps++;
  }
  routes.forEach(route=>route.stones.sort((a,b)=>a.distance-b.distance));
  // Segunda pasada: las interrupciones grandes se recuperan con la losa mediana,
  // desplazándola localmente dentro del corredor si la primera trayectoria choca.
  for(const entry of mutable){
    const {route,a,b,offset,scale,lane,left,right}=entry,p=curve(a,b,offset,scale,lane);
    const distances=[0,...route.stones.map(s=>s.distance),p.length];
    const extras:Stone[]=[];
    for(let i=1;i<distances.length;i++){
      const start=distances[i-1]!,end=distances[i]!;
      if(end-start<2.1)continue;
      const count=Math.ceil(end-start);let prev=start;
      for(let k=1;k<count;k++){
        const desired=start+(end-start)*k/count;let chosen:Stone|undefined;
        for(const delta of [0,-.17,.17,-.35,.35]){
          const d=desired+delta;if(d-prev<.65||end-d<.65)continue;
          const point=p.at(d);
          for(const shift of [0,-16,16,-32,32,-48,48,-64,64,-80,80]){
            const x=point.x+shift;if(x<left||x>right)continue;
            const candidate=makeStone('02',{x,y:point.y},d,scale*.88);
            if(free(candidate)){chosen=candidate;break;}
          }if(chosen)break;
        }
        if(chosen){extras.push(chosen);reserve(rect(chosen));prev=chosen.distance;}
      }
    }
    route.stones.push(...extras);route.stones.sort((a,b)=>a.distance-b.distance);route.gaps=Math.max(0,route.gaps-extras.length);
  }
  // Último recurso geométrico para interrupciones largas: busca un rodeo local
  // en espacio libre, con losas medianas del mismo arte. No cruza salas/rótulos
  // ni reserva un punto que pertenezca a otra arista.
  for(const entry of mutable){
    const {route,a,b,scale,left,right}=entry;
    const chain=[{x:a.x,y:a.y,distance:0},...route.stones,{x:b.x,y:b.y,distance:route.length}];
    const added:Stone[]=[];
    for(let i=1;i<chain.length;i++){
      const start=chain[i-1]!,end=chain[i]!;
      if(end.distance-start.distance<3.4)continue;
      const localScale=scale*.66,probe=makeStone('02',start,0,localScale);
      const sx=probe.width+5,sy=probe.height+5;
      const minX=left-175,maxX=right+175,minY=Math.min(start.y,end.y)-Math.max(90,sy*3),maxY=Math.max(start.y,end.y)+Math.max(90,sy*3);
      type Cell={ix:number;iy:number;g:number;f:number;key:string;parent?:Cell;stone?:Stone};
      const first:Cell={ix:0,iy:0,key:'0:0',g:0,f:metric(start,end)};
      const open=[first],best=new Map<string,number>([[first.key,0]]);let goal:Cell|undefined;
      const neighbors=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
      for(let iteration=0;iteration<1600&&open.length;iteration++){
        let at=0;for(let j=1;j<open.length;j++)if(open[j]!.f<open[at]!.f)at=j;
        const cur=open.splice(at,1)[0]!;
        if(cur.g>(best.get(cur.key)??Infinity)+1e-8)continue;
        const point={x:start.x+cur.ix*sx,y:start.y+cur.iy*sy};
        if(cur.stone&&metric(point,end)/scale<1.38){goal=cur;break;}
        // El escalón anterior puede ser más ancho que el medio de recuperación.
        // En su salida se admite un paso de dos celdas, que sigue siendo un salto corto.
        for(const [dx,dy] of cur===first?[...neighbors,...neighbors.map(([x,y])=>[x!*2,y!*2])]:neighbors){
          const ix=cur.ix+dx!,iy=cur.iy+dy!,x=start.x+ix*sx,y=start.y+iy*sy;
          if(x<minX||x>maxX||y<minY||y>maxY)continue;
          const key=`${ix}:${iy}`,stone=makeStone('02',{x,y},0,localScale);if(!free(stone))continue;
          const ratio=Math.max(0,Math.min(1,(y-start.y)/(end.y-start.y||1)));
          const drift=Math.abs(x-(start.x+(end.x-start.x)*ratio))/Math.max(50,sx*4);
          const g=cur.g+Math.hypot(dx!,dy!)+drift*.12;if(g>=(best.get(key)??Infinity))continue;
          best.set(key,g);open.push({ix,iy,key,g,f:g+Math.hypot((x-end.x)/sx,(y-end.y)/sy),parent:cur,stone});
        }
      }
      if(!goal)continue;
      const path:Stone[]=[];for(let q:Cell|undefined=goal;q?.stone;q=q.parent)path.unshift(q.stone);
      // Si una vuelta estrecha acercase dos losas del rodeo, se conserva el hueco.
      if(path.some((s,k)=>path.slice(k+1).some(t=>overlap(rect(s),rect(t),3))))continue;
      path.forEach((s,k)=>{s.distance=start.distance+(end.distance-start.distance)*(k+1)/(path.length+1);reserve(rect(s));added.push(s);});
    }
    route.stones.push(...added);route.stones.sort((a,b)=>a.distance-b.distance);route.gaps=Math.max(0,route.gaps-added.length);
  }
  // En un cruce real, dos escalones a distinta altura pueden quedar parcialmente
  // ocluidos. Sólo se admite una intersección transversal, nunca dos rutas que
  // discurren juntas ni un escalón de un nodo/puerta. La inferior lleva sombra.
  const allPlaced=routes.flatMap(route=>route.stones.map(stone=>({route,stone})));
  const gateRects=[...gateways.values()].map(g=>rect(g.stone));
  const tangent=(route:Connection,stone:Stone)=>{
    const list=route.stones,k=list.indexOf(stone),prev=list[k-1]??gateways.get(route.start)!.stone,next=list[k+1]??gateways.get(route.end)!.stone;
    return {x:next.x-prev.x,y:next.y-prev.y};
  };
  for(const entry of mutable){
    const {route,a,b,offset,scale,lane}=entry,p=curve(a,b,offset,scale,lane);
    const ds=[0,...route.stones.map(s=>s.distance),p.length],extra:Stone[]=[];
    for(let i=1;i<ds.length;i++){
      const start=ds[i-1]!,end=ds[i]!;if(end-start<2.8)continue;
      const count=Math.ceil(end-start);
      for(let k=1;k<count;k++){
        const distance=start+(end-start)*k/count,point=p.at(distance);
        const before=p.at(distance-.4),after=p.at(distance+.4),v={x:after.x-before.x,y:after.y-before.y};
        const s=makeStone('02',point,distance,scale*.88),r=rect(s);
        if(forbidden.some(t=>overlap(r,t,1))||gateRects.some(t=>overlap(r,t,3)))continue;
        const hits=allPlaced.filter(t=>overlap(r,rect(t.stone),2));
        if(hits.length!==1||hits[0]!.route===route||hits[0]!.stone.underpass)continue;
        const hit=hits[0]!,t=rect(hit.stone),w=tangent(hit.route,hit.stone);
        const sin=Math.abs(v.x*w.y-v.y*w.x)/(Math.hypot(v.x,v.y)*Math.hypot(w.x,w.y)||1);
        const area=Math.max(0,Math.min(r.right,t.right)-Math.max(r.left,t.left))*Math.max(0,Math.min(r.bottom,t.bottom)-Math.max(r.top,t.top));
        if(sin<.6||area>s.width*s.height*.48)continue;
        s.underpass=true;extra.push(s);allPlaced.push({route,stone:s});
      }
    }
    route.stones.push(...extra);route.stones.sort((a,b)=>a.distance-b.distance);route.gaps=Math.max(0,route.gaps-extra.length);
  }
  // Marca la continuidad de los huecos inevitables con la losa rúnica ya
  // aprobada. Sólo cambia la variante si cabe en la misma envolvente reservada.
  for(const route of routes){
    const chain=[gateways.get(route.start)!.stone,...route.stones,gateways.get(route.end)!.stone];
    const marks=new Set<Stone>();
    for(let i=1;i<chain.length;i++)if(Math.hypot(chain[i]!.x-chain[i-1]!.x,chain[i]!.y-chain[i-1]!.y)>170){marks.add(chain[i-1]!);marks.add(chain[i]!);}
    for(const s of marks){
      if(s.underpass||s.variant==='06'||!route.stones.includes(s))continue;
      const rune=makeStone('06',s,s.distance,Math.min(s.width/(byId.get('06')!.size[0]!/2),s.height/(byId.get('06')!.size[1]!/2))*.97),r=rect(rune),old=rect(s);
      if(r.left>=old.left-1&&r.right<=old.right+1&&r.top>=old.top-1&&r.bottom<=old.bottom+1)Object.assign(s,rune);
    }
  }
  // La recuperación de huecos puede sobrerrepresentar la variante mediana.
  // Conserva una mayoría visual de la principal en su misma caja de reserva,
  // respetando el centro de superficie y sin mover ni estirar ninguna piedra.
  const allStones=[...routes.flatMap(r=>r.stones),...[...gateways.values()].map(g=>g.stone)];
  let mainCount=allStones.filter(s=>s.variant==='01').length;
  const mainTarget=Math.ceil(allStones.length*.48);
  const mainArt=byId.get('01')!;
  const candidates=routes.flatMap(r=>r.stones.filter(s=>s.variant==='02'&&!s.underpass).map((s,k)=>({s,order:hash(seed,r.col,r.from,r.to,k,125)}))).sort((a,b)=>a.order-b.order);
  for(const {s} of candidates){
    if(mainCount>=mainTarget)break;
    const principal=makeStone('01',s,s.distance,Math.min(s.width/(mainArt.size[0]!/2),s.height/(mainArt.size[1]!/2))*.96),r=rect(principal),old=rect(s);
    if(r.left>=old.left&&r.right<=old.right&&r.top>=old.top&&r.bottom<=old.bottom){Object.assign(s,principal);mainCount++;}
  }
  return {routes,gateways:[...gateways.values()]};
}
