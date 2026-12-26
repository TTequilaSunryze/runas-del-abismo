// Ejecutar con node desde la raíz con Playwright disponible. El transporte de prueba
// vive únicamente en el servidor Vite efímero. Se bloquea toda solicitud externa.
const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const server=await require(path.resolve('node_modules/vite')).createServer({
   server:{port:5195,host:'127.0.0.1',strictPort:true,hmr:false,watch:null},
   plugins:[{name:'sala-aislada',enforce:'pre',transform(src,id){
     if(!id.endsWith('/src/net/transport.ts'))return;
     return src.replace(/export (async )?function (joinRoom|loadRun|saveRun)\(/g,'function original_$2(')
      .replace(/function original_(saveRun|loadRun)/g,'async function original_$1')+
      '\nexport async function joinRoom(code,id){return window.link(id)}; export async function loadRun(){return null};export async function saveRun(){return true}';
   }}]});
 await server.listen();
 const browser=await chromium.launch();
 const peers=new Map(), errors=[];let silenceHost=false;
 try{
 async function profile(id){
   const ctx=await browser.newContext({viewport:{width:1280,height:720}});
   await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:5195/')?r.continue():r.abort());
   const page=await ctx.newPage();page.setDefaultTimeout(24000);
   page.on('pageerror',e=>errors.push(String(e)));
   await page.exposeFunction('relay',async(e,p)=>{
     if(silenceHost&&id==='h')return;
     await Promise.all([...peers].filter(([key])=>key!==id).map(([,other])=>other.evaluate(([e,p,from])=>window.receive?.(e,p,from),[e,p,id]).catch(()=>{})));
   });
   await page.addInitScript(()=>{
     const now=Date.now.bind(Date);window.delta=0;Date.now=()=>now()+window.delta;
     window.link=id=>{
       const handlers=new Map();
       window.receive=(e,p,from)=>{if(e==='here')window.lastNotice=p;handlers.get(e)?.(p,from)};
       return {kind:'online',on:(e,fn)=>handlers.set(e,fn),send:(e,p)=>void window.relay(e,p),
        peers:()=>[],setPresence(){},connected:()=>true,onPeers(){},leave(){window.receive=undefined}};
     };
   });
   peers.set(id,page);
   await page.goto('http://127.0.0.1:5195/?p='+id,{waitUntil:'domcontentloaded'});
   await page.waitForSelector('[data-id="multi"]');if(await page.locator('[data-act="tutoskip"]').count())await page.click('[data-act="tutoskip"]');
   await page.locator('[data-id="multi"]').first().click();
   return page;
 }
 async function snap(page,kind){
   for(const width of [1280,1920]){
     await page.setViewportSize({width,height:width*9/16});
     await page.waitForTimeout(650);
     assert(await page.locator('#coop-status').evaluate(el=>{const b=el.getBoundingClientRect();return b.left>=0&&b.top>=0&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1}));
     await page.screenshot({path:path.join(__dirname,kind+'-'+width+'.jpg'),quality:80});
   }
   console.log(kind,'OK');
 }
 const host=await profile('h'),g=await profile('c');
 await host.locator('[data-act="create"]').click();
 await host.waitForFunction(()=>window.__rda.session?.isHost);
 const code=await host.evaluate(()=>window.__rda.session.code);
 const enter=async(p)=>{await p.fill('#code',code);await p.click('[data-act="join"]');await p.waitForFunction(()=>!!window.__rda.session)};
 const solo=await g.evaluate(async()=>{
    const {Session}=await import('/src/game/session.ts');
    const {newRun,availableNodes}=await import('/src/game/run.ts');
    const r=newRun('SOLO',496,[{name:'Lía',cls:'zorro',routes:['base'],owner:'c'}]);
    r.heroes[0].relicOffers=[];
    const link={...window.link('c'),kind:'local',send(){}};
    const s=new Session(link,'c','SOLO',true,'');
    s.resume(r);s.choose(availableNodes(r)[0]);
    if(r.combat?.deploy)s.act({a:'deployready',force:true});
    const {saveSnapshot}=await import('/src/game/snapshot.ts');
    saveSnapshot({code:r.code,host:true,local:true,run:r},true);
    if(!r.combat||s.turnEndsAt!==0)throw Error('reloj en solitario');
    s.leave();
    return localStorage.getItem('rda_snap');
 });
 assert(solo);
 await enter(g);
 await g.evaluate(()=>window.__rda.session.announce({name:'Lía',cls:'zorro',routes:['base'],ready:true}));
 await host.waitForFunction(()=>window.__rda.session.lobby().some(p=>p.id==='c'&&p.ready));
 await host.evaluate(async()=>{
    const s=window.__rda.session;
    s.startRun();
    const r=s.run;
    for(const h of r.heroes){h.relicOffers=[];h.runeOffers=[]}
    const {openEvent}=await import('/src/game/events2.ts');
    r.event=openEvent(r,'EVC.001');r.phase='event';s.resume(r);
    const v=r.event.v2;
    s.act({a:'event2',instance:v.instance,op:'choose',option:'minerales'});
    s.act({a:'event2',instance:v.instance,op:'continue',option:v.participants.find(p=>p.owner==='h').receipt.id});
 });
 await host.waitForTimeout(1400);if(await host.locator('.introskip').count())await host.click('.introskip');
 await host.waitForSelector('#coop-status .coop-row');
 await host.waitForTimeout(1800);
 await snap(host,'espera');
 await host.evaluate(()=>{window.delta+=61000;window.receive('here',window.lastNotice,'c')});
 await host.waitForSelector('[data-coop="skip"]');
 await snap(host,'control');
 await g.reload({waitUntil:'domcontentloaded'});
 await g.click('[data-act="reconnect"]');
 await g.waitForSelector('[data-coop="ok"]');
 assert.equal(await g.evaluate(()=>localStorage.getItem('rda_host')),null);
 assert.equal(await g.evaluate(()=>window.__rda.session.run.heroes.find(h=>h.owner==='c').name),'Lía');
 await snap(g,'reconexion');
 await g.click('[data-coop="ok"]');
 silenceHost=true;
 await g.evaluate(()=>window.delta+=12000);
 await g.waitForSelector('#coop-status.coop-modal');
 await snap(g,'pausa');
 silenceHost=false;
 await host.evaluate(()=>{window.__rda.session.t.send('here',{host:true,name:'Anfitrión'})});
 await g.waitForSelector('[data-coop="ok"]');
 await host.click('[data-coop="skip"]');
 await host.waitForFunction(()=>window.__rda.session.run.phase==='map');
 await g.waitForFunction(()=>window.__rda.session.run.phase==='map');
 // Dos participantes simulados adicionales ocupan los otros asientos.
 const fifth=await profile('quinto');
 await host.evaluate(()=>{const s=window.__rda.session;for(const owner of ['c2','c3'])s.run.heroes.push({...structuredClone(s.run.heroes[0]),owner,name:owner})});
 await enter(fifth);
 await fifth.waitForFunction(()=>document.querySelector('#coop-status')?.textContent.includes('Sala llena'));
 await snap(fifth,'llena');
 assert.equal(await g.evaluate(()=>localStorage.getItem('rda_snap')),solo);
 console.log('Solitario sin reloj y guardado intacto');
 assert.deepEqual(errors,[]);
 console.log('Perfiles aislados y sincronización OK');
 } finally {console.log(errors.slice(0,3));await browser.close();await server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
