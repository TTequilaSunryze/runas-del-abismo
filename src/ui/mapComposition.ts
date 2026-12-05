/** ART.UI.08.7.3 — geometría puramente visual, estable por semilla y grafo. */
import type { MapPoint } from './mapCamera';

type Graph = readonly (readonly (readonly number[])[])[];
export const PLATFORM_SPAN = 384;
export const BOSS_SCALE = 1.18;

const indexes=(n:number)=>Array.from({length:n},(_,i)=>i);
function permutations(values:number[]):number[][] {
  if(values.length<2)return [values];
  return values.flatMap((v,i)=>permutations(values.filter((_,j)=>i!==j)).map(p=>[v,...p]));
}
const ranks=(order:readonly number[])=>{const r:number[]=[];order.forEach((v,i)=>r[v]=i);return r;};

/** Cruces entre extremos distintos en dos etapas contiguas; un extremo común no es un cruce. */
function edgeCost(a:readonly number[],b:readonly number[],edges:Graph[number]):{crossings:number;length:number} {
  const ar=ranks(a),br=ranks(b),pairs=edges.flatMap((to,i)=>to.map(j=>[ar[i]!,br[j]!] as const));
  let crossings=0,length=0;
  for(let i=0;i<pairs.length;i++){
    const [x,y]=pairs[i]!;
    length+=Math.abs((x+.5)/a.length-(y+.5)/b.length);
    for(let j=i+1;j<pairs.length;j++){
      const [u,v]=pairs[j]!;if((x-u)*(y-v)<0)crossings++;
    }
  }
  return {crossings,length};
}

/** Minimización global de cruces por programación dinámica, sin renumerar ningún nodo.
 * Los perfiles actuales tienen hasta cuatro salas. Para capas históricas mayores se
 * limita la búsqueda a cinco permutaciones representativas, incluyendo el orden original. */
export function orderMapStages(widths:readonly number[],links:Graph):number[][] {
  const choices=widths.map(n=>{
    const natural=indexes(n);
    if(n<=5)return permutations(natural);
    return [natural,[...natural].reverse(),[...natural.slice(1),0],[n-1,...natural.slice(0,-1)],natural.filter(i=>i%2===0).concat(natural.filter(i=>i%2!==0))];
  });
  type Score={crossings:number;length:number;prev:number};
  const cost:Score[][]=[choices[0]!.map(()=>({crossings:0,length:0,prev:-1}))];
  for(let k=1;k<choices.length;k++){
    cost[k]=choices[k]!.map(b=>{
      let best:Score={crossings:Infinity,length:Infinity,prev:-1};
      choices[k-1]!.forEach((a,i)=>{
        const old=cost[k-1]![i]!,edge=edgeCost(a,b,links[k-1]??[]);
        const trial={crossings:old.crossings+edge.crossings,length:old.length+edge.length,prev:i};
        if(trial.crossings<best.crossings||trial.crossings===best.crossings&&trial.length<best.length-1e-8)best=trial;
      });
      return best;
    });
  }
  const last=cost.at(-1)!;
  let selected=last.reduce((best,c,i)=>c.crossings<last[best]!.crossings||c.crossings===last[best]!.crossings&&c.length<last[best]!.length-1e-8?i:best,0);
  const orders:number[][]=[];
  for(let k=choices.length-1;k>=0;k--){orders[k]=choices[k]![selected]!;selected=cost[k]![selected]!.prev;}
  return orders;
}

export function mapCrossings(orders:readonly (readonly number[])[],links:Graph):number {
  return links.reduce((sum,edges,i)=>sum+edgeCost(orders[i]!,orders[i+1]!,edges).crossings,0);
}

// Mezcla local: no consume ni consulta el RNG vivo de la expedición.
function noise(seed:number,stage:number,slot:number):number {
  let n=(seed^Math.imul(stage+1,0x9e3779b1)^Math.imul(slot+11,0x85ebca6b))>>>0;
  n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
  return ((n^(n>>>16))>>>0)/0xffffffff;
}
const signed=(seed:number,k:number,i:number,span:number)=>(noise(seed,k,i)*2-1)*span;

export interface MapComposition { orders:number[][]; positions:MapPoint[][]; crossings:number; originalCrossings:number }

/** Las columnas conservan su avance; el orden visual y los desplazamientos no tocan índices.
 * Se reserva la envolvente máxima de cualquier arte aprobado, incluso antes de revelar
 * una incógnita, más espacio para el rótulo y accesos de los puentes. */
export function composeMap(widths:readonly number[],links:Graph,seed:number):MapComposition {
  if(!widths.length)return {orders:[],positions:[],crossings:0,originalCrossings:0};
  const orders=orderMapStages(widths,links),positions:MapPoint[][]=[];
  let x=0,center=0;
  for(const [k,order] of orders.entries()){
    const count=order.length,prior=widths[k-1]??count;
    if(k>0){
      // Más aire para las bifurcaciones y un espacio adicional antes del jefe.
      x+=735+45*(Math.max(count,prior)-1)+signed(seed,k,0,45)+(k===orders.length-1?45:0);
      const drift=(noise(seed,k,1)<.5?-1:1)*(105+90*noise(seed,k,2));
      center+=Math.abs(center+drift)>300?-drift:drift;
    }
    // 800+ unidades reservan no solo la silueta extrema, sino el rótulo
    // de tamaño mínimo legible al alejar la cámara hasta la vista global.
    const lane=800+Math.max(0,count-2)*28;
    const row:MapPoint[]=[];
    order.forEach((original,i)=>{
      row[original]={x:Math.round(x+signed(seed,k,10+i,42))||0,y:Math.round(center+(i-(count-1)/2)*lane+signed(seed,k,30+i,32))||0};
    });
    positions.push(row);
  }
  return {orders,positions,crossings:mapCrossings(orders,links),originalCrossings:mapCrossings(widths.map(indexes),links)};
}
