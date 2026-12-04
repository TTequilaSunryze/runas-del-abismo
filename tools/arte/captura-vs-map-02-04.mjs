/** Prueba visual local de UI real. Las definiciones de ejemplo sólo se inyectan en la página de desarrollo. */
import {spawn} from 'node:child_process';
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
const [exe,url,out]=process.argv.slice(2);
if(!exe||!url||!out||!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url))throw Error('Uso local: CHROMIUM URL_VITE EVIDENCIA');
mkdirSync(out,{recursive:true});
const browser=spawn(exe,['--remote-debugging-port=9339','--remote-debugging-address=127.0.0.1','--no-first-run','about:blank'],{stdio:'ignore',windowsHide:true});
let ws;
try{
  let tabs;
  for(let i=0;i<100;i++){try{tabs=await fetch('http://127.0.0.1:9339/json/list').then(r=>r.json());break;}catch{await delay(100);}}
  ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((ok,fail)=>{ws.addEventListener('open',ok,{once:true});ws.addEventListener('error',fail,{once:true});});
  let id=0;const pending=new Map();
  ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [ok,fail]=pending.get(m.id);pending.delete(m.id);m.error?fail(m.error):ok(m.result);}});
  const cdp=(method,params={})=>new Promise((ok,fail)=>{const n=++id;pending.set(n,[ok,fail]);ws.send(JSON.stringify({id:n,method,params}));});
  const evaluate=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
  const wait=async expression=>{for(let i=0;i<150;i++){if(await evaluate(expression))return;await delay(50);}throw Error('Estado ausente: '+expression);};
  const capture=async (name,w)=>{await evaluate('document.fonts.ready.then(()=>true)');await wait("!document.querySelector('#fade')||Number(getComputedStyle(document.querySelector('#fade')).opacity)<0.01");await delay(100);const {data}=await cdp('Page.captureScreenshot',{format:'png'});writeFileSync(join(out,`${name}-${w}.png`),Buffer.from(data,'base64'));};
  await cdp('Page.enable');
  for(const [w,h] of [[1280,720],[1920,1080]]){
    await cdp('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});
    await cdp('Page.navigate',{url:url+'/?local&p=CHAIN'+w});await wait("!!document.querySelector('#app')&&document.querySelector('#app').children.length>0");
    await evaluate(`(async()=>{
      const {ui}=await import('/src/ui/ctx.ts');const {Session}=await import('/src/game/session.ts');
      const {joinRoom}=await import('/src/net/transport.ts');const g=await import('/src/game/run.ts');
      const {allPaths}=await import('/src/game/map.ts');const {resolveUnknown,resolveEventRarity}=await import('/src/game/expeditionMap.ts');
      const {NARRATIVE_EVENTS}=await import('/src/content/narrativeEvents.ts');
      const catalog=NARRATIVE_EVENTS;
      catalog['EVC.018']={id:'EVC.018',zone:0,rarity:'common',mode:'individual',sceneId:'EVC.018',title:'La promesa del difunto',intro:'Texto de prueba local. Una figura espectral guarda silencio ante el nicho funerario.',options:[{id:'accept',label:'Aceptar la historia (prueba)',hint:'',result:'Resultado de prueba. La historia ha quedado registrada.',startsChain:{hint:'Pista de prueba: un símbolo funerario.',lostText:'Desenlace perdido de prueba.'}},{id:'decline',label:'Seguir el camino',hint:'',result:'Escena de prueba terminada.'}]};
      catalog['EVC.018.B']={id:'EVC.018.B',zone:0,rarity:'common',mode:'individual',sceneId:'EVC.018.B',title:'El último descanso',intro:'Texto de prueba local. La luz tenue sobre el sarcófago recuerda el encuentro anterior. La decisión no pertenece al catálogo jugable.',options:[{id:'finish',label:'Completar la historia (prueba)',hint:'',result:'Desenlace de prueba. El registro conserva la resolución.'}]};
      const run=g.newRun('CHAIN'+${w},496,[{owner:ui.myId,name:'Pistolero Arcano',cls:'arquero',routes:['base']}]);
      for(const h of run.heroes){h.relicOffers=[];h.runeOffers=[];h.relics=[];h.bossOffer=null;}
      const paths=allPaths({layers:run.map,links:run.links});
      const path=paths.find(p=>p.filter((i,d)=>run.map[d][i]==='event').length>=2);
      const depth=path.findIndex((i,d)=>run.map[d][i]==='event');
      run.step=depth;run.at=path[depth-1];run.trail=path.slice(0,depth);run.eventsSeen=['EVC.001'];
      for(let rng=0;;rng++){const box={rng};if(resolveUnknown(box)==='event'&&resolveEventRarity(box)==='common'){run.rng=rng;break;}}
      g.chooseNode(run,path[depth]);if(run.event.id!=='EVC.018')throw Error('origen');
      ui.session=new Session(await joinRoom(run.code,ui.myId,true),ui.myId,run.code,true,'visual');
      ui.session.run=run;ui.session.onChange=()=>ui.rerender();ui.rerender();
      window.chainTest={ui,run,paths,g};
    })()`);
    await wait("document.querySelector('canvas.narrative-scene')?.dataset.ready==='true'");await capture('origen',w);
    await evaluate("document.querySelector('[data-id=accept]').click()");
    await wait("!!document.querySelector('.narrative-continue')");
    await evaluate("document.querySelector('.narrative-continue').click()");
    await wait("!!document.querySelector('.chain-journal')");
    await evaluate("document.querySelector('.chain-journal summary').click()");
    const journal=await evaluate("(()=>{const e=document.querySelector('.chain-journal');const {run}=window.chainTest;const node=run.narrativeChains[0].reserved.id;return {text:e.innerText,concealed:!e.innerHTML.includes(node),map:[...document.querySelectorAll('[data-node-id]')].find(x=>x.dataset.nodeId===node)?.dataset.kind}})()");
    if(!journal.concealed||journal.map!=='event')throw Error(JSON.stringify(journal));
    await capture('ecos',w);
    await evaluate(`(()=>{const {run,ui,paths}=window.chainTest;const c=run.narrativeChains[0],{depth,index}=c.reserved;const path=paths.find(p=>p[depth]===index&&run.trail.every((i,d)=>p[d]===i));run.step=depth;run.at=path[depth-1];run.trail=path.slice(0,depth);ui.session.choose(index)})()`);
    await wait("document.querySelector('canvas.narrative-scene')?.dataset.ready==='true'&&document.querySelector('#narrative-title')?.textContent==='El último descanso'");
    const size=await evaluate("(()=>{const p=document.querySelector('.narrative-panel'),c=document.querySelector('canvas.narrative-scene');return {width:c.width,height:c.height,scroll:document.documentElement.scrollHeight>innerHeight,fit:p.querySelector('button').getBoundingClientRect().bottom<=innerHeight}})()");
    if(size.width!==640||size.height!==360||size.scroll||!size.fit)throw Error(JSON.stringify(size));
    await capture('continuacion',w);
    await evaluate("document.querySelector('[data-id=finish]').click()");await wait("!!document.querySelector('.narrative-continue')");await capture('desenlace',w);
    await evaluate("document.querySelector('.narrative-continue').click()");await wait("document.querySelector('.chain-journal')?.textContent.includes('Completada')");
    await evaluate("document.querySelector('.chain-journal summary').click()");await capture('ecos-completado',w);
  }
  console.log('Interfaz real, origen, Eco, continuación y desenlace en ambas resoluciones.');
}finally{ws?.close();browser.kill();}
