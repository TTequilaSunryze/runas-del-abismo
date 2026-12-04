/* Prueba de la página compilada: píxel entero, animación y coste de render. */
const {chromium}=require('playwright');
const fs=require('node:fs');const assert=require('node:assert/strict');
const out='docs/evidencia/ART.EVT.02.01', origin=process.env.ART_EVT_URL||'http://127.0.0.1:5184';
fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch();const results=[];try{for(const [width,height] of [[1280,720],[1920,1080]]){
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,...(width===1280?{recordVideo:{dir:out,size:{width,height}}}:{})});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(origin+'/art-evt-02-01.html');const canvas=page.locator('#event-scene');await page.locator('#event-scene[data-ready=true]').waitFor();
  const layout=await canvas.evaluate(c=>({internal:[c.width,c.height],css:[c.clientWidth,c.clientHeight],render:getComputedStyle(c).imageRendering,smoothing:c.getContext('2d').imageSmoothingEnabled}));
  assert.deepEqual(layout,{internal:[640,360],css:[width,height],render:'pixelated',smoothing:false});
  const hash=()=>canvas.evaluate(c=>{const ctx=c.getContext('2d');const digest=(a)=>{let h=2166136261;for(const x of a)h=Math.imul(h^x,16777619);return h>>>0;};return {full:digest(ctx.getImageData(0,0,640,360).data),right:digest(ctx.getImageData(350,0,290,360).data)};});
  const first=await hash();await page.screenshot({path:`${out}/escena-${width}.png`});await page.waitForTimeout(420);const second=await hash();assert.notEqual(first.full,second.full);assert.equal(first.right,second.right,'Zona narrativa sin efectos');await page.screenshot({path:`${out}/escena-fase2-${width}.png`});
  const timing=await page.evaluate(()=>new Promise(resolve=>{const intervals=[];let prev=0,start=0;function frame(ts){if(!start)start=ts;if(prev)intervals.push(ts-prev);prev=ts;if(ts-start<2500)requestAnimationFrame(frame);else{intervals.sort((a,b)=>a-b);resolve({frames:intervals.length,fps:intervals.length*1000/(ts-start),p95:intervals[Math.floor(intervals.length*.95)],max:intervals.at(-1)});}}requestAnimationFrame(frame);}));
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(100);const still=await hash();await page.waitForTimeout(300);assert.deepEqual(await hash(),still);assert.deepEqual(errors,[]);
  results.push({width,height,layout,timing,animationChanges:true,narrativeStable:true,reducedMotion:true,pageErrors:errors});
  const video=page.video();await context.close();if(video){await video.saveAs(`${out}/bucle-1280.webm`);await video.delete();}console.log(width,height,timing);
}fs.writeFileSync(`${out}/mediciones.json`,JSON.stringify(results,null,2));}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
