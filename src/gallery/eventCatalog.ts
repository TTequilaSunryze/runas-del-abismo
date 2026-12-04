import { createEventScene } from '../render/eventScene';
import { EVENT_SCENE_CATALOG, EVENT_SCENES } from '../render/eventScenes';
import { narrativeShell,narrativeHeading,narrativeCopy,narrativeOption } from '../ui/narrativePresentation';
import '../ui/style.css';
import '../ui/frontArt.css';
import '../ui/narrativeEvent.css';
import './eventCatalog.css';

const root=document.querySelector<HTMLElement>('#app')!;
const controls=document.querySelector<HTMLElement>('#catalog-controls')!;
controls.innerHTML=`<strong>ART.EVT.02.02 · Desarrollo</strong><span id="scene-info" role="status"></span>
  <div class="catalog-row"><button id="prev" aria-label="Anterior">◀</button><select id="rarity" aria-label="Rareza"><option value="">Todas</option><option value="comun">Común</option><option value="rara">Rara</option><option value="legendaria">Legendaria</option></select><select id="scene-id" aria-label="Escena"></select><button id="next" aria-label="Siguiente">▶</button></div>
  <div class="catalog-row"><button id="art" aria-pressed="false">Sólo ilustración</button><button id="full">Pantalla completa</button><button id="hide" title="H para recuperar los controles">Ocultar (H)</button></div>`;
const selector=controls.querySelector<HTMLSelectElement>('#scene-id')!;
const rarity=controls.querySelector<HTMLSelectElement>('#rarity')!;
const info=controls.querySelector<HTMLElement>('#scene-info')!;
let current=EVENT_SCENE_CATALOG[0]!, scene:Awaited<ReturnType<typeof createEventScene>>|undefined;
let revision=0,artOnly=false;
const filtered=()=>EVENT_SCENE_CATALOG.filter(e=>!rarity.value||e.rarity===rarity.value);
function refreshSelector(){
  const entries=filtered();
  selector.replaceChildren(...entries.map(e=>new Option(`${e.id} · ${e.title}`,e.id)));
  if(!entries.includes(current)) current=entries[0]!;
  selector.value=current.id;
}
function release(){revision++;scene?.dispose();scene=undefined;}
function preview(){
  release();
  root.innerHTML=narrativeShell;
  const container=root.querySelector<HTMLElement>('.narrative-event')!;
  container.classList.toggle('static-scene',current.mode==='static');
  container.classList.toggle('catalog-art-only',artOnly);
  const canvas=container.querySelector<HTMLCanvasElement>('canvas')!;
  const panel=container.querySelector<HTMLElement>('.narrative-panel')!;
  const hud=container.querySelector<HTMLElement>('.narrative-hud')!;
  hud.textContent='Previsualización de desarrollo · sin efectos de juego';
  const heading=narrativeHeading(current.title);
  const present=()=>{
    panel.innerHTML=heading+narrativeCopy('Texto de muestra exclusivo de desarrollo. Entre los vestigios de estas Catacumbas, una presencia silenciosa invita a detenerse y observar.')+
      '<div class="narrative-options" aria-label="Decisiones de ejemplo">'+['Examinar la escena','Observar desde lejos','Seguir el camino'].map(label=>narrativeOption(label,'type="button"')).join('')+'</div>';
    panel.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{
      panel.innerHTML=heading+narrativeCopy('Continuación de muestra. La decisión se ha seleccionado; no hay consecuencias mecánicas.')+'<button class="narrative-continue">Continuar</button>';
      panel.querySelector('button')!.addEventListener('click',present,{once:true});
    },{once:true}));
  };
  present();
  const description=`${current.id} · ${current.rarity} · ${current.mode==='animated'?'Animada':'Estática'}${current.continuationOf?' · Continuación de '+current.continuationOf:''}`;
  info.textContent=description+' · Cargando…';
  const token=revision;
  void createEventScene(canvas,EVENT_SCENES[current.id]!).then(result=>{
    if(token!==revision){result.dispose();return;}
    scene=result;canvas.dataset.ready='true';info.textContent=description;
  }).catch(error=>{
    if(token!==revision)return;
    canvas.dataset.error='true';info.textContent=description+' · Error al cargar';console.error(error);
  });
}
function move(delta:number){
  const entries=filtered(),index=entries.indexOf(current);
  current=entries[(index+delta+entries.length)%entries.length]!;
  selector.value=current.id;preview();
}
selector.addEventListener('change',()=>{current=filtered().find(e=>e.id===selector.value)!;preview();});
rarity.addEventListener('change',()=>{refreshSelector();preview();});
controls.querySelector('#prev')!.addEventListener('click',()=>move(-1));
controls.querySelector('#next')!.addEventListener('click',()=>move(1));
controls.querySelector('#art')!.addEventListener('click',e=>{
  artOnly=!artOnly;root.querySelector('.narrative-event')?.classList.toggle('catalog-art-only',artOnly);
  (e.currentTarget as HTMLElement).setAttribute('aria-pressed',String(artOnly));
});
controls.querySelector('#full')!.addEventListener('click',()=>{void (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(console.error);});
controls.querySelector('#hide')!.addEventListener('click',()=>controls.classList.add('catalog-hidden'));
window.addEventListener('keydown',e=>{
  if(e.key.toLowerCase()==='h'){controls.classList.toggle('catalog-hidden');return;}
  if(e.target instanceof HTMLSelectElement||e.target instanceof HTMLButtonElement)return;
  if(e.key==='ArrowLeft')move(-1);else if(e.key==='ArrowRight')move(1);
});
window.addEventListener('pagehide',release);
const requested=new URLSearchParams(location.search).get('id');
current=EVENT_SCENE_CATALOG.find(e=>e.id===requested)??current;
refreshSelector();preview();
