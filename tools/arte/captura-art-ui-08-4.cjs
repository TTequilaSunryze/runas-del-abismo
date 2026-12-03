/* Evidencia de navegador: catálogo íntegro y flujo real de selección. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const origin=process.env.ART084_URL||'http://127.0.0.1:5182',out=process.env.ART084_EVIDENCE||'docs/evidencia/ART.UI.08.4';
fs.mkdirSync(out,{recursive:true});
const selector='.master-card[data-evolution-presentation]';
async function ready(page){ await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()));}); }
async function measure(page){return page.locator(selector+':not(.evolution-acquired-fx)').evaluateAll(cards=>cards.map(c=>{
  const r=c.getBoundingClientRect();const areas=['.mc-category','.mc-name','.mc-art','.mc-illustration','.mc-copy','.mc-equipment','.mc-action','.mc-inspect'].map(s=>{const p=c.querySelector(s).getBoundingClientRect();return [p.x-r.x,p.y-r.y,p.width,p.height].map(n=>Math.round(n*10)/10);});
  const img=c.querySelector('.mc-illustration');return {id:c.dataset.cardId,card:[r.width,r.height].map(n=>Math.round(n*10)/10),areas,bottom:r.bottom,asset:img.getAttribute('src'),native:[img.naturalWidth,img.naturalHeight],text:c.querySelector('.mc-description').textContent};
}));}
function aligned(rows,height){assert(rows.length);for(const r of rows){assert.deepEqual(r.card,rows[0].card);assert.deepEqual(r.areas,rows[0].areas);assert(r.bottom<=height+1,JSON.stringify(r));assert(r.native.every(n=>n>0));}}
async function fixture(page,cls,code){await page.goto(origin+'/?local&p='+code);await page.evaluate(async({cls,code})=>{
  const {ui}=await import('/src/ui/ctx.ts');const {Session}=await import('/src/game/session.ts');const {joinRoom}=await import('/src/net/transport.ts');const g=await import('/src/game/run.ts');
  const {RUNES2,placeProblem}=await import('/src/core/runes2.ts');const {offerKey2}=await import('/src/game/runes2Loot.ts');
  const run=g.newRun(code,4,[{owner:ui.myId,name:'Alaric',cls,routes:['base']}],{abyss:true});
  const h=run.heroes[0],offer=h.runeOffers[0];const spell=g.runeSkills(h).find(sk=>!placeProblem(RUNES2[offer.runes[0]],sk.def,h.cls,undefined)).id;
  if(g.metaAction(run,h.owner,{a:'rune',op:'apply',idx:0,spell,offer:offerKey2(offer,h.runeOffers.length)}))throw Error('Runa inicial');
  g.offerEvolution(h);run.report={stamp:1,kind:'combat',turns:1,gold:0,damage:[],items:[],loot:[]};ui.reportClosed=1;
  ui.session=new Session(await joinRoom(run.code,ui.myId,true),ui.myId,run.code,true,'visual');ui.session.run=run;ui.session.onChange=()=>ui.rerender();ui.rerender();
},{cls,code});}
(async()=>{const browser=await chromium.launch();try{for(const [width,height] of [[1280,720],[1920,1080]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(origin+'/art-ui-08-4.html');const records=[];const classes=await page.locator('nav [data-cls]').evaluateAll(els=>els.map(e=>e.dataset.cls));
  for(const cls of classes){await page.locator(`[data-cls=${cls}]`).click();await ready(page);const rows=await measure(page);aligned(rows,height);assert.equal(rows.length,3);records.push(...rows);await page.screenshot({path:`${out}/${cls}-${width}.png`});
    await page.locator(selector).first().hover();assert.deepEqual(await measure(page),rows);await page.getByRole('button',{name:'Mostrar selección'}).click();assert.deepEqual(await measure(page),rows);
    await page.locator(selector).first().locator('.mc-action').click();assert.deepEqual(await measure(page),rows);await page.emulateMedia({reducedMotion:'reduce'});assert.deepEqual(await measure(page),rows);await page.emulateMedia({reducedMotion:'no-preference'});
  }assert.equal(new Set(records.map(r=>r.id)).size,24);
  const catalog=await page.evaluate(async()=>Object.fromEntries(Object.values((await import('/src/core/evolutions.ts')).EVOLUTIONS).map(e=>[e.id,e.text])));for(const r of records)assert.equal(r.text,catalog[r.id]);
  await page.locator('[data-cls=arquitecto]').click();await ready(page);const card=page.locator(selector).first(),copy=await card.locator('.mc-description').textContent();await card.locator('.mc-inspect').click();assert.equal(await page.locator('dialog[open] .mc-description').textContent(),copy);await page.screenshot({path:`${out}/consulta-${width}.png`});await page.keyboard.press('Escape');assert(await card.locator('.mc-inspect').evaluate(el=>el===document.activeElement));
  await page.getByRole('button',{name:'Dos opciones'}).click();await ready(page);aligned(await measure(page),height);await page.screenshot({path:`${out}/galeria-dos-${width}.png`});
  await page.getByRole('button',{name:'Una opción (muestra)'}).click();await ready(page);assert.equal((await measure(page)).length,1);aligned(await measure(page),height);
  assert(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1));
  assert.deepEqual(errors,[]);await page.close();
  const game=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});game.on('pageerror',e=>errors.push(String(e)));
  await fixture(game,'arquitecto','ART084'+width);await game.locator(selector).first().waitFor();await ready(game);const first=await measure(game);aligned(first,height);assert.equal(first.length,3);assert(await game.locator('.reward-chamber').evaluate(el=>el.scrollHeight<=el.clientHeight+1));await game.screenshot({path:`${out}/juego-tres-${width}.png`});
  await game.locator(selector).first().locator('.mc-action').click();await game.waitForFunction(async id=>(await import('/src/ui/ctx.ts')).ui.session.run.heroes[0].evolutions.includes(id),first[0].id);await game.screenshot({path:`${out}/juego-adquirida-${width}.png`});
  await game.evaluate(async()=>{const {ui}=await import('/src/ui/ctx.ts'),g=await import('/src/game/run.ts');const run=ui.session.run,h=run.heroes[0];if(!g.metaAction(run,h.owner,{a:'evolve',idx:0}))throw Error('Duplicado');if(!g.offerEvolution(h))throw Error('Segunda elección');ui.rerender();});
  await game.locator('.evolution-acquired-fx').waitFor({state:'hidden'});await ready(game);const second=await measure(game);aligned(second,height);assert.equal(second.length,2);assert(!second.some(r=>r.id===first[0].id));await game.screenshot({path:`${out}/juego-dos-${width}.png`});
  await game.locator(selector+':not(.evolution-acquired-fx)').first().locator('.mc-action').click();await game.waitForFunction(async()=>{const {ui}=await import('/src/ui/ctx.ts');const g=await import('/src/game/run.ts'),h=ui.session.run.heroes[0];return h.evolutions.length===2&&!g.offerEvolution(h);});
  assert.deepEqual(errors,[]);await game.close();fs.writeFileSync(`${out}/mediciones-${width}.json`,JSON.stringify(records,null,2));console.log(`${width}x${height}: 24 evoluciones, geometría, imágenes y selección real OK`);
}
  const ctx=await browser.newContext({viewport:{width:1280,height:720}}),host=await ctx.newPage(),guest=await ctx.newPage();
  await Promise.all([host.goto(origin+'/?local&p=art084host'),guest.goto(origin+'/?local&p=art084guest')]);
  for(const [page,isHost] of [[host,true],[guest,false]]) await page.evaluate(async isHost=>{
    const {ui}=await import('/src/ui/ctx.ts'),{Session}=await import('/src/game/session.ts'),{joinRoom}=await import('/src/net/transport.ts');
    ui.session=new Session(await joinRoom('ART084COOP',ui.myId,true),ui.myId,'ART084COOP',isHost,'visual');ui.session.onChange=()=>ui.rerender();
  },isHost);
  await host.evaluate(async()=>{
    const {ui}=await import('/src/ui/ctx.ts'),g=await import('/src/game/run.ts'),{RUNES2,placeProblem}=await import('/src/core/runes2.ts'),{offerKey2}=await import('/src/game/runes2Loot.ts');
    const run=g.newRun('ART084COOP',4,[{owner:'art084host',name:'Anfitrión',cls:'arquitecto',routes:['base']},{owner:'art084guest',name:'Invitado',cls:'pistolero',routes:['base']}],{abyss:true});
    for(const h of run.heroes){const offer=h.runeOffers[0],spell=g.runeSkills(h).find(sk=>!placeProblem(RUNES2[offer.runes[0]],sk.def,h.cls,undefined)).id;if(g.metaAction(run,h.owner,{a:'rune',op:'apply',idx:0,spell,offer:offerKey2(offer,h.runeOffers.length)}))throw Error('Runa inicial');g.offerEvolution(h);}
    ui.session.resume(run);
  });
  const guestCard=guest.locator(selector).first();await guestCard.waitFor();const guestId=await guestCard.getAttribute('data-card-id');await guest.screenshot({path:`${out}/cooperativo-invitado-1280.png`});await guestCard.locator('.mc-action').click();
  await host.waitForFunction(async id=>{const {ui}=await import('/src/ui/ctx.ts'),r=ui.session.run;return r.heroes.find(h=>h.owner==='art084guest').evolutions.includes(id)&&r.heroes.find(h=>h.owner==='art084host').evoOffer.length===3;},guestId);
  await guest.waitForFunction(async id=>(await import('/src/ui/ctx.ts')).ui.session.run.heroes.find(h=>h.owner==='art084guest').evolutions.includes(id),guestId);
  await guest.evaluate(async()=>{(await import('/src/ui/ctx.ts')).ui.session.act({a:'evolve',idx:0});});
  await host.locator(selector).first().locator('.mc-action').click();
  await guest.waitForFunction(async()=>{const {ui}=await import('/src/ui/ctx.ts');return ui.session.run.heroes.every(h=>h.evolutions.length===1&&!h.evoOffer);});
  console.log('Cooperativo: elección individual, sincronización y rechazo de duplicado OK');await ctx.close();
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
