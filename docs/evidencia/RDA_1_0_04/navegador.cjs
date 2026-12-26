// Ejecutar con node desde la raíz con Playwright disponible. Ninguna petición externa sale de Chromium.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const rows=new Map();
const errors=[];
const url='http://127.0.0.1:5196/?local';
const log=console.log;
const act=s=>'[data-act="'+s+'"]';

(async()=>{
 const server=await require(path.resolve('node_modules/vite')).createServer({
   server:{port:5196,host:'127.0.0.1',strictPort:true,hmr:false,watch:null},
   plugins:[{name:'perfiles-aislados',enforce:'pre',transform(src,id){
     if(id.endsWith('/src/net/transport.ts'))return src.replace('export function supabase()', 'function originalDB()')+
       '\nexport function supabase(){return window.simulatedDB}';
   }}]});
 await server.listen();
 const browser=await chromium.launch();
 try {
  async function profile(){
   const ctx=await browser.newContext({viewport:{width:1280,height:720}});
   await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:5196/')?r.continue():r.abort());
   await ctx.exposeFunction('profileDB',({id,patch,version})=>{
     const row=rows.get(id);
     if (!patch)return {data:row??null};
     if(version && row?.updated_at!==version)return {data:null};
     rows.set(id,{...row,updated_at:new Date().toISOString(),...patch});
     return {data:rows.get(id)};
   });
   await ctx.addInitScript(()=>{
     const native=Storage.prototype.setItem;
     Storage.prototype.setItem=function(k,v){
       if(window.full && k.startsWith('rda_meta'))throw Error('quota');
       native.call(this,k,v);
     };
     window.simulatedDB={
       auth:{getSession:async()=>({data:{session:null}}),signInWithPassword:async({email})=>{
         const id=email.split('@')[0];return {data:{user:{id,email,user_metadata:{name:id}}}};
       },signOut:async()=>({})},
       from(table){
         if(table!=='profiles')throw Error('tabla ajena a la prueba');
         const args={};
         const q={eq:(k,v)=>{args[k==='user_id'?'id':'version']=v;return q},select:()=>q,
           update:patch=>{args.patch=patch;return q},insert:patch=>{args.patch=patch;args.id=patch.user_id;return q},
           maybeSingle:async()=>window.offline?{error:{message:'network'}}:window.profileDB(args),
           single:()=>q.maybeSingle()};
         return q;
       }};
   });
   return ctx;
  }
  async function page(ctx,broken=false){
   const p=await ctx.newPage(); p.setDefaultTimeout(18000);
   p.on('pageerror',e=>errors.push(e.message));
   if(broken)await p.addInitScript(()=>localStorage.setItem('rda_meta','{"ecos":123,'));
   await p.goto(url,{waitUntil:'domcontentloaded'});
   await p.waitForSelector('[data-id="play"]');
   if(await p.locator(act('tutoskip')).count())await p.click(act('tutoskip'));
   return p;
  }
  async function snap(p,type){
   for(const width of [1280,1920]){
     await p.setViewportSize({width,height:width*9/16});
     await p.waitForTimeout(300);
     assert(await p.locator('.save-status').evaluate(el=>{
       const b=el.getBoundingClientRect();return b.width>0&&b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight&&el.scrollHeight<=el.clientHeight+1;
     }));
     await p.screenshot({path:path.join(__dirname,type+'-'+width+'.jpg'),quality:80});
   }
   log(type,'OK');
  }
  const same=await profile(),a=await page(same),b=await page(same);
  await a.evaluate(async()=>{
    const {newRun}=await import('/src/game/run.ts');
    const {saveSnapshot}=await import('/src/game/snapshot.ts');
    const {ui}=await import('/src/ui/ctx.ts');
    const r=newRun('SOLO',496,[{name:'Ana',cls:'zorro',owner:ui.myId,routes:['base']}]);
    saveSnapshot({code:r.code,host:true,local:true,run:r},true);
  });
  await Promise.all([a.reload({waitUntil:'domcontentloaded'}),b.reload({waitUntil:'domcontentloaded'})]);
  await a.click(act('soloresume'));
  await a.waitForFunction(()=>window.__rda.session?.run?.code==='SOLO');
  const raw=await a.evaluate(()=>localStorage.getItem('rda_snap'));
  await b.click(act('soloresume'));
  await b.waitForSelector('[data-dismiss="solo"]');
  assert.equal(await b.evaluate(()=>window.__rda.session),null);
  assert.equal(await b.evaluate(()=>localStorage.getItem('rda_snap')),raw);
  await snap(b,'pestana');
  await a.evaluate(async()=>{ const {meta,saveMeta}=await import('/src/game/meta.ts');meta().achievements.push('victoria');saveMeta() });
  await b.waitForFunction(async()=> (await import('/src/game/meta.ts')).meta().achievements.includes('victoria'));
  await b.evaluate(async()=>{ const {meta,saveMeta}=await import('/src/game/meta.ts');meta().mastery.zorro=300;saveMeta() });
  await a.waitForFunction(async()=> (await import('/src/game/meta.ts')).meta().mastery.zorro===300);
  await a.close();
  await b.click('[data-dismiss="solo"]');await b.click(act('soloresume'));
  await b.waitForFunction(()=>window.__rda.session?.run?.code==='SOLO');
  log('Relevo de pestaña y storage bidireccional OK');
  await same.close();
  const broken=await page(await profile(),true);
  await broken.waitForSelector('[data-dismiss="corrupt"]');
  assert(await broken.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('rda_meta:recovery:')&&localStorage.getItem(k)==='{"ecos":123,')));
  await snap(broken,'respaldo');
  await broken.close();
  const one=await page(await profile()),two=await page(await profile());
  async function login(p,id){
    if(await p.locator(act('tutoskip')).count())await p.click(act('tutoskip'));
    if(!(await p.locator('#acemail').count()))await p.locator('[data-id="account"]').first().click();
    await p.fill('#acemail',id+'@example.invalid');await p.fill('#acpass','simulado');await p.click(act('login'));
    await p.waitForSelector(act('logout'));
  }
  await login(one,'ana');await login(two,'ana');
  await one.evaluate(async()=>{ const {meta,saveMeta}=await import('/src/game/meta.ts');window.offline=true;meta().mastery.zorro=345;meta().achievements.push('victoria');saveMeta() });
  await two.evaluate(async()=>{ const {meta,saveMeta}=await import('/src/game/meta.ts');meta().mastery.arquero=121;meta().maxAsc=2;saveMeta() });
  await one.waitForSelector('[data-dismiss="cloud"]');await snap(one,'sin-red');
  await one.evaluate(()=>{window.offline=false;dispatchEvent(new Event('online'))});
  await one.waitForFunction(async()=> (await import('/src/game/meta.ts')).meta().mastery.arquero===121);
  await two.evaluate(()=>dispatchEvent(new Event('online')));
  await two.waitForFunction(async()=> (await import('/src/game/meta.ts')).meta().mastery.zorro===345);
  assert.equal(rows.get('ana').meta.maxAsc,2);
  await two.click(act('logout'));await two.waitForSelector('#acemail');await login(two,'bea');
  assert.equal(await two.evaluate(async()=> (await import('/src/game/meta.ts')).meta().mastery.zorro),undefined);
  log('Dos perfiles, fusión tras reconexión y cambio de cuenta OK');
  await one.evaluate(async()=>{window.full=true;const m=await import('/src/game/meta.ts');m.meta().maxAsc=3;m.saveMeta()});
  await one.waitForSelector('[data-dismiss="local"]');await snap(one,'cuota');
  await one.evaluate(()=>window.full=false);await one.click('[data-retry]');
  assert.equal(await one.evaluate(()=>JSON.parse(localStorage.getItem('rda_meta')).maxAsc),3);
  assert.deepEqual(errors,[]);
  log('Sin excepciones de página');
 }finally{if(errors.length)log(errors.slice(0,3));await browser.close();await server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
