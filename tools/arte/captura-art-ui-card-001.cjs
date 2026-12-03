/* Medición estructural de familias y consulta ampliada. Navegador local desechable. */
const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const origin=process.env.ART_CARD001_URL||'http://127.0.0.1:5182';
const out=process.env.ART_CARD001_EVIDENCE||'docs/evidencia/ART.UI.CARD.001';
fs.mkdirSync(out,{recursive:true});
const selectors=['.mc-heading','.mc-category','.mc-name','.mc-art','.mc-illustration','.mc-primary','.mc-copy','.mc-equipment','.mc-footer','.mc-action','.mc-inspect'];
async function ready(page){ await page.evaluate(async()=>{ await document.fonts.ready; await Promise.all([...document.images].map(i=>i.decode())); }); }
async function geometry(page,selector='.master-card'){
  return page.locator(selector).evaluateAll((cards,selectors)=>cards.map(card=>{
    const r=card.getBoundingClientRect();
    const round=n=>Math.round(n*10)/10;
    return {id:card.dataset.cardId, card:[round(r.width),round(r.height)],
      areas:selectors.map(s=>{const el=card.querySelector(s);if(!el)return null;const p=el.getBoundingClientRect();return [round(p.x-r.x),round(p.y-r.y),round(p.width),round(p.height)];}),
      overflow:card.scrollWidth>card.clientWidth+1};
  }),selectors);
}
function same(rows,label){
  assert(rows.length>=1,label);
  const first=rows[0];
  for(const row of rows){
    assert(!row.overflow,label+' desborda horizontalmente '+row.id);
    for (const [i,v] of row.card.entries()) assert(Math.abs(v-first.card[i])<=1,label+' dimensión '+row.id+' '+JSON.stringify([first.card,row.card]));
    for(const [i,area] of row.areas.entries()){
      if(!area||!first.areas[i])continue;
      assert(area.every((v,j)=>Math.abs(v-first.areas[i][j])<=1),label+' '+selectors[i]+' '+row.id+' '+JSON.stringify([first.areas[i],area]));
    }
  }
}
async function detail(page,selector='.master-card'){
  const cards=page.locator(selector);
  const i=await cards.evaluateAll(els=>els.map((c,i)=>({i,length:c.querySelector('.mc-description').textContent.length})).sort((a,b)=>b.length-a.length)[0].i);
  const card=cards.nth(i), button=card.locator('.mc-inspect'), text=await card.locator('.mc-description').textContent();
  await button.click(); const dialog=page.locator('dialog.mc-detail-dialog[open]'); await dialog.waitFor();
  assert.equal(await dialog.locator('.mc-description').textContent(),text,'Consulta íntegra');
  await page.keyboard.press('Escape'); await dialog.waitFor({state:'detached'});
  assert(await button.evaluate(el=>document.activeElement===el),'Foco devuelto');
}
async function state(page,selector='.master-card'){
  const before=await geometry(page,selector);
  const card=page.locator(selector).first();
  await card.hover(); const hovered=await geometry(page,selector);
  assert.deepEqual(hovered,before,'Hover no desplaza');
  await card.locator('.mc-action').click();
  assert.deepEqual(await geometry(page,selector),before,'Selección no desplaza');
}
async function bounds(page,selector,height){
  const rows=await page.locator(selector).evaluateAll(cards=>cards.map(c=>{
    const r=c.getBoundingClientRect(), b=c.querySelector('.mc-action').getBoundingClientRect();
    return {y:r.y,bottom:r.bottom,button:b.bottom};
  }));
  assert(rows.every(c=>c.y>=0&&c.bottom<=height+1&&c.button<=height+1),JSON.stringify(rows));
}
(async()=>{
  const browser=await chromium.launch();
  try{
    for(const [width,height] of [[1280,720],[1920,1080]]){
      const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
      const errors=[];page.on('pageerror',e=>errors.push(String(e)));
      const record={};
      await page.goto(origin+'/art-ui-08-2.html');
      for(const cls of ['arquitecto','esferas','carcelero','arquero','zorro','barbaro','acechador','pistolero']){
        await page.locator('[data-view='+cls+']').click();await ready(page);
        const rows=await geometry(page);assert.equal(rows.length,9);same(rows,cls);record[cls]=rows[0];
      }
      await page.locator('[data-view=long]').click();await ready(page);
      same(await geometry(page),'Hechizos largos');await detail(page);await state(page);
      await page.evaluate(()=>scrollTo(0,0)); await page.screenshot({path:`${out}/hechizos-${width}.png`,fullPage:true});
      await page.locator('[data-view=compare]').click();await ready(page);
      same(await geometry(page),'Hechizos estados/engarces');
      await page.screenshot({path:`${out}/hechizos-estados-${width}.png`,fullPage:true});
      await page.goto(origin+'/art-ui-08-3.html'); await ready(page);
      same(await geometry(page),'Runas rarezas');
      const animationStart=await geometry(page);await page.waitForTimeout(1000);
      assert.deepEqual(await geometry(page),animationStart,'Revelación y ambientación no desplazan');
      await state(page);await detail(page);
      await page.screenshot({path:`${out}/runas-rareza-${width}.png`,fullPage:true});
      await page.locator('[data-tab=estados]').click();await ready(page);same(await geometry(page),'Runas estados y ranuras');
      await page.emulateMedia({reducedMotion:'reduce'});same(await geometry(page),'Runas movimiento reducido');
      await page.emulateMedia({reducedMotion:'no-preference'});
      await page.locator('[data-tab=catalogo]').click();await ready(page);
      const runes=await geometry(page);assert.equal(runes.length,90);same(runes,'90 runas');record.runas=runes[0];
      await page.locator('[data-tab=largas]').click();await ready(page);same(await geometry(page),'Runas largas');await detail(page);
      await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:`${out}/runas-largas-${width}.png`,fullPage:true});
      await page.goto(origin+'/art-ui-08-1.html');
      for(const tab of ['evoluciones','reliquias','consumibles']){
        await page.locator('[data-tab='+tab+']').click();await ready(page);
        const rows=await geometry(page);same(rows,tab);record[tab]=rows[0];
        await state(page);await detail(page);await page.evaluate(()=>scrollTo(0,0));
        await page.screenshot({path:`${out}/${tab}-${width}.png`,fullPage:true});
        if(tab==='evoluciones'){
          await page.locator('.master-card .mc-inspect').first().click();
          await page.screenshot({path:`${out}/consulta-evolucion-${width}.png`});
          await page.keyboard.press('Escape');
        }
      }
      assert.deepEqual(errors,[]);await page.close();
      const game=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
      await game.goto(origin+'/?local&p=card001');
      await game.evaluate(async()=>{
        const {ui}=await import('/src/ui/ctx.ts');const {Session}=await import('/src/game/session.ts');
        const {joinRoom}=await import('/src/net/transport.ts');const g=await import('/src/game/run.ts');
        const run=g.newRun('CARD001',4,[{owner:ui.myId,name:'Alaric',cls:'pistolero',routes:['base']}],{abyss:true});
        const session=new Session(await joinRoom(run.code,ui.myId,true),ui.myId,run.code,true,'visual');
        ui.session=session;session.run=run;ui.rerender();
      });
      await game.locator('.reward-chamber .master-card').first().waitFor();await ready(game);
      same(await geometry(game,'.reward-chamber .master-card'),'Oferta rúnica real');await bounds(game,'.reward-chamber .master-card',height);
      await detail(game,'.reward-chamber .master-card');await game.screenshot({path:`${out}/juego-runas-${width}.png`});
      await game.evaluate(async()=>{
        const {ui}=await import('/src/ui/ctx.ts');const g=await import('/src/game/run.ts');
        const {RUNES2,placeProblem}=await import('/src/core/runes2.ts');const {offerKey2}=await import('/src/game/runes2Loot.ts');
        const run=ui.session.run,h=run.heroes[0],offer=h.runeOffers[0];
        const spell=g.runeSkills(h).find(sk=>!placeProblem(RUNES2[offer.runes[0]],sk.def,h.cls,undefined)).id;
        if(g.metaAction(run,h.owner,{a:'rune',op:'apply',idx:0,spell,offer:offerKey2(offer,h.runeOffers.length)}))throw Error('Runa inicial');
        h.bossOffer=g.skillOffer(run,h,3);run.report={stamp:1,kind:'combat',turns:1,gold:0,damage:[],items:[],loot:[]};
        ui.reportClosed=run.report.stamp;ui.rerender();
      });
      await game.locator('.reward-chamber .master-card[data-variant=spell]').first().waitFor();await ready(game);
      same(await geometry(game,'.reward-chamber .master-card'),'Oferta hechizos real');await bounds(game,'.reward-chamber .master-card',height);
      await detail(game,'.reward-chamber .master-card');await game.screenshot({path:`${out}/juego-hechizos-${width}.png`});
      assert.equal(await game.locator('.reward-chamber').evaluate(el=>el.scrollHeight<=el.clientHeight+1),true,'Sin scroll exterior');
      await game.close();
      fs.writeFileSync(`${out}/mediciones-${width}.json`,JSON.stringify(record,null,2));
      console.log(`${width}×${height}: retícula idéntica (72 hechizos, 90 runas y familias); consulta íntegra, hover y estados; ofertas reales con botones visibles.`);
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
