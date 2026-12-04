import { createEventScene } from '../render/eventScene';
import { EVENT_SCENES } from '../render/eventScenes';
const config=EVENT_SCENES['EVC.001']!;
const canvas=document.querySelector<HTMLCanvasElement>('#event-scene')!;
createEventScene(canvas,config).then(scene=>{canvas.dataset.ready='true';window.addEventListener('pagehide',()=>scene.dispose(),{once:true});}).catch(error=>{canvas.dataset.error=String(error);console.error(error);});
