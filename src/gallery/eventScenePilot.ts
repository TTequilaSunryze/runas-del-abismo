import { createEventScene, type EventSceneConfig, type SpriteEffect } from '../render/eventScene';
import manifest from '../../docs/arte/ART.EVT.02.01/manifiesto.json';

const asset=(file:string)=>`${import.meta.env.BASE_URL}eventos/evc001/${file}`;
// Los grupos se pueden usar como conjunto o como instancias independientes de la misma lámina.
const cuts: Record<string, readonly number[]>={'FX.02':[0,7,30,239,244],'FX.09':[0,52,124,179,208],'FX.11':[0,35,135,200]};
const spriteEffects: SpriteEffect[]=manifest.effects.flatMap(e=>{
  const effect:SpriteEffect={...e,kind:'sprite',file:asset(`${e.id}.png`)};
  const boundaries=cuts[e.id];if(!boundaries)return [effect];
  return boundaries.slice(0,-1).map((u,i)=>({...effect,id:`${e.id}.${i+1}`,x:e.x+u,clip:[u,0,boundaries[i+1]!-u,e.frameHeight],initialFrame:i%e.frames}));
});
const config:EventSceneConfig={id:manifest.id,width:manifest.size[0]!,height:manifest.size[1]!,background:asset('EVC.001-fondo.png'),effects:[
  ...spriteEffects,
  {id:'FX.dust',kind:'dust',x:16,y:24,width:325,height:280,count:29,seed:101,scale:1,speed:1,opacity:.32,intensity:.75,order:7,initialFrame:0,enabled:true},
  {id:'FX.mist',kind:'mist',x:2,y:302,width:345,height:54,count:18,seed:510,scale:1,speed:.7,opacity:.42,intensity:.55,order:8,initialFrame:0,enabled:true},
]};
const canvas=document.querySelector<HTMLCanvasElement>('#event-scene')!;
createEventScene(canvas,config).then(scene=>{canvas.dataset.ready='true';window.addEventListener('pagehide',()=>scene.dispose(),{once:true});}).catch(error=>{canvas.dataset.error=String(error);console.error(error);});
