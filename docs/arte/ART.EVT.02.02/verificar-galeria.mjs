// Validación de la galería real con Chromium local (sin dependencias adicionales).
import {spawn} from 'node:child_process';
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
const [exe,url,out]=process.argv.slice(2);
if(!exe||!url||!out)throw Error('Uso: node verificar-galeria.mjs CHROMIUM URL EVIDENCIA');
mkdirSync(out,{recursive:true});
const browser=spawn(exe,['--remote-debugging-port=9338','--remote-debugging-address=127.0.0.1','--no-first-run','about:blank'],{stdio:'ignore',windowsHide:true});
let ws;
try{
  let tabs;
  for(let i=0;i<100;i++){try{tabs=await fetch('http://127.0.0.1:9338/json/list').then(r=>r.json());break;}catch{await delay(100);}}
  ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((ok,fail)=>{ws.addEventListener('open',ok,{once:true});ws.addEventListener('error',fail,{once:true});});
  let id=0;const pending=new Map();
  ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [ok,fail]=pending.get(m.id);pending.delete(m.id);m.error?fail(m.error):ok(m.result);}});
  const cdp=(method,params={})=>new Promise((ok,fail)=>{const n=++id;pending.set(n,[ok,fail]);ws.send(JSON.stringify({id:n,method,params}));});
  const evaluate=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
  await cdp('Page.enable');
  const waitReady=async()=>{
    for(let i=0;i<100;i++){const ready=await evaluate("document.querySelector('canvas')?.dataset.ready==='true'");if(ready)return;await delay(50);}
    throw Error('Escena no cargada: '+await evaluate("document.querySelector('#scene-info')?.textContent"));
  };
  await cdp('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
  await cdp('Page.navigate',{url});await waitReady();await evaluate('document.fonts.ready.then(()=>true)');
  const ids=await evaluate("[...document.querySelector('#scene-id').options].map(o=>o.value)");
  if(ids.length!==55||new Set(ids).size!==55)throw Error('Inventario incorrecto');
  const choose=async scene=>{await evaluate(`(()=>{const s=document.querySelector('#scene-id');s.value=${JSON.stringify(scene)};s.dispatchEvent(new Event('change'));return true})()`);await waitReady();};
  const results=[];
  for(const [w,h] of [[1280,720],[1920,1080]]){
    await cdp('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});
    for(const scene of ids){
    await choose(scene);
    const r=await evaluate(`(()=>{const c=document.querySelector('canvas'),p=document.querySelector('.narrative-panel'),b=p.querySelector('button:last-child');const r=c.getBoundingClientRect();return {size:[c.width,c.height],ratio:r.width/r.height,overflow:document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight,panelFits:b.getBoundingClientRect().bottom<=innerHeight}})()`);
    if(r.overflow||!r.panelFits||Math.abs(r.ratio-16/9)>.001||r.size.join()!=='640,360')throw Error('Geometría '+scene);
    results.push({scene,viewport:[w,h],...r});
    }
  }
  for(const [rarity,count] of [['comun',32],['rara',17],['legendaria',6],['',55]]){
    const n=await evaluate(`(()=>{const s=document.querySelector('#rarity');s.value=${JSON.stringify(rarity)};s.dispatchEvent(new Event('change'));return document.querySelector('#scene-id').options.length})()`);
    if(n!==count)throw Error('Filtro incorrecto: '+rarity);await waitReady();
  }
  for(const [w,h] of [[1280,720],[1920,1080]]){
    await cdp('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});
    for(const scene of ['EVC.001','EVC.018.B','EVR.010','EVL.003.B']){
      await choose(scene);await evaluate('document.fonts.ready.then(()=>true)');await delay(150);
      const {data}=await cdp('Page.captureScreenshot',{format:'png'});
      writeFileSync(join(out,`${scene}-${w}.png`),Buffer.from(data,'base64'));
    }
    await evaluate("document.querySelector('.narrative-option').click()");
    if(!await evaluate("!!document.querySelector('.narrative-continue')&&!document.querySelector('.narrative-option')"))throw Error('Elección directa');
    await evaluate("document.querySelector('.narrative-continue').click()");
    await evaluate("document.querySelector('#art').click();document.querySelector('#hide').click()");
    const {data}=await cdp('Page.captureScreenshot',{format:'png'});writeFileSync(join(out,`arte-${w}.png`),Buffer.from(data,'base64'));
    await evaluate("document.querySelector('#art').click();document.dispatchEvent(new KeyboardEvent('keydown',{key:'h',bubbles:true}))");
  }
  writeFileSync(join(out,'validacion.json'),JSON.stringify(results,null,2));
  console.log(`55/55 escenas cargadas; geometría correcta; capturas de ambas resoluciones y elección directa.`);
}finally{ws?.close();browser.kill();}
