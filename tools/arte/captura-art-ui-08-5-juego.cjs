/* Prueba focalizada de la cámara productiva en sesiones locales desechables. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const out='docs/evidencia/ART.UI.08.5.INTEGRACION';
fs.mkdirSync(out,{recursive:true});
const url='http://127.0.0.1:5185/?local&p=art085';
async function shot(page,name,width,height){
  await page.locator('.reward-chamber').waitFor();
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('.reward-chamber img')].map(i=>i.decode()));});
  const areas=await page.locator('.rs-choices > .master-card').evaluateAll(cards=>cards.map(c=>{
    const r=c.getBoundingClientRect();const area=c.parentElement.getBoundingClientRect();const boxes=['.mc-heading','.mc-art','.mc-primary','.mc-body','.mc-footer','.mc-action'].map(s=>{const b=c.querySelector(s).getBoundingClientRect();return [b.x-r.x,b.y-r.y,b.width,b.height]});
    return {box:[r.width,r.height],areas:boxes,visible:r.y>=area.y-1&&r.bottom<=area.bottom+1&&r.left>=area.left-1&&r.right<=area.right+1};
  }));
  for(const a of areas){assert(a.visible,`${name} fuera de zona: ${JSON.stringify(a)}`);assert.deepEqual(a.box,areas[0].box);assert.deepEqual(a.areas,areas[0].areas);}
  const chamber=await page.locator('.reward-chamber').boundingBox();assert(chamber.y>=0&&chamber.y+chamber.height<=height+1);
  await page.screenshot({path:`${out}/${name}-${width}.png`});
  return areas;
}
async function state(page,mode){
  return page.evaluate(async mode=>{
    const {ui}=await import('/src/ui/ctx.ts');const g=await import('/src/game/run.ts');
    const run=ui.session.run,h=run.heroes[0];
    if(mode==='spells') {h.bossOffer=g.skillOffer(run,h,3);run.stamp++;run.report={stamp:run.stamp,kind:'combat',turns:5,gold:48,damage:[{owner:h.owner,name:h.name,dmg:126}],items:[],loot:[]};}
    if(mode==='swap') {
      const {skillsFull,learnablePool}=await import('/src/core/classes/redesign.ts');
      while(!skillsFull(h)){g.applyLearnedSpell(h,learnablePool(h)[0]);}
      h.bossOffer=g.skillOffer(run,h,3);run.stamp++;run.report={stamp:run.stamp,kind:'combat',turns:5,gold:48,damage:[],items:[],loot:[]};
    }
    if(mode==='auto') {run.stamp++;run.report={stamp:run.stamp,kind:'combat',turns:3,gold:32,damage:[{owner:h.owner,name:h.name,dmg:95}],items:[],loot:[]};}
    if(mode==='evolution'){run.phase='room';run.room={kind:'blessing',zone:run.zone};run.report=null;g.offerEvolution(h);}
    if(mode==='relic'){run.phase='event';run.room=null;run.event={id:'reliquia_0',votes:{}};}
    if(mode==='rune'){run.phase='map';run.room=null;run.event=null;run.stamp++;run.report={stamp:run.stamp,kind:'elite',turns:5,gold:54,damage:[{owner:h.owner,name:h.name,dmg:120}],items:[],loot:[]};g.giveRuneOffer(run,h,'elite');}
    const before=JSON.stringify(run);ui.rerender();if(JSON.stringify(run)!==before)throw Error('La cámara modificó el RunState');
    return {gold:h.gold,up:JSON.stringify(h.ups),boons:JSON.stringify(h.boons),evo:h.evolutions?.length??0};
  },mode);
}
(async()=>{
  const browser=await chromium.launch();
  try{
    for (const [width,height] of [[1280,720],[1920,1080]]){
      const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'});
      const errors=[];page.on('pageerror',e=>errors.push(String(e)));
      await page.goto(url);
      const initial=await page.evaluate(async()=>{
        const {ui}=await import('/src/ui/ctx.ts'),{Session}=await import('/src/game/session.ts'),{joinRoom}=await import('/src/net/transport.ts');
        const g=await import('/src/game/run.ts'),{RUNES2,placeProblem}=await import('/src/core/runes2.ts');
        const run=g.newRun('ART085',4,[{owner:ui.myId,name:'Alaric',cls:'pistolero',routes:['base']}],{abyss:true});
        const h=run.heroes[0],o=h.runeOffers[0],idx=o.runes.findIndex(id=>RUNES2[id].category==='exclusive');const r=RUNES2[o.runes[idx]],target=g.runeSkills(h).find(sk=>!placeProblem(r,sk.def,h.cls,undefined)).id;
        ui.session=new Session(await joinRoom(run.code,ui.myId,true),ui.myId,run.code,true,'visual');ui.session.onChange=()=>ui.rerender();ui.session.run=run;ui.rerender();return {idx,id:r.id,target,slot:r.slot};
      });
      const rune=page.locator(`.reward-chamber [data-act=r2pick][data-id="${initial.idx}"]`);
      await rune.waitFor();assert.equal(await page.locator('.reward-chamber [data-act=r2skip]').count(),0);
      await shot(page,'runa-inicial',width,height);await rune.focus();await page.keyboard.press('Enter');
      // Sistema Rúnico 2.0 sin límite: elegir la runa muestra los hechizos; el engarce se confirma con «Engarzar».
      await page.locator(`.reward-chamber [data-act=r2target][data-id="${initial.target}"]`).click();
      await page.locator('.reward-chamber [data-act=r2confirm]:not([disabled])').click();
      await page.waitForFunction(async f=>{const h=(await import('/src/ui/ctx.ts')).ui.session.run.heroes[0];return !h.runeOffers.length&&(h.skillRunes[f.target]??[]).includes(f.id);},initial);
      await state(page,'spells');await page.locator('.reward-chamber [data-act=bossreward]').first().waitFor();
      await shot(page,'hechizos',width,height);assert.equal(await page.locator('#victorymodal').count(),0);
      await page.getByRole('button',{name:'Ver resumen'}).click();await page.locator('.mc-detail-dialog[open]').waitFor();await page.screenshot({path:`${out}/resumen-${width}.png`});await page.getByRole('button',{name:'Cerrar resumen'}).click();
      await page.locator('.reward-chamber [data-act=bossreward]').first().click();await page.waitForFunction(async()=>!(await import('/src/ui/ctx.ts')).ui.session.run.heroes[0].bossOffer);
      await state(page,'swap');const learn=page.locator('.reward-chamber [data-act=bossreward]').filter({hasText:'Aprender'}).first();await learn.waitFor();
      const before=await page.evaluate(async()=>JSON.stringify((await import('/src/ui/ctx.ts')).ui.session.run));
      await learn.click();await page.locator('.reward-chamber [data-act=swapcancel]').waitFor();await shot(page,'sustituir-hechizo',width,height);
      await page.locator('.reward-chamber [data-act=swapcancel]').click();assert.equal(await page.evaluate(async()=>JSON.stringify((await import('/src/ui/ctx.ts')).ui.session.run)),before);
      await learn.click();await page.locator('.reward-chamber [data-act=swapgo]').first().click();await page.waitForFunction(async()=>!(await import('/src/ui/ctx.ts')).ui.session.run.heroes[0].bossOffer);
      await state(page,'auto');await page.locator('.reward-chamber [data-act=report]').waitFor();await shot(page,'botin',width,height);await page.locator('.reward-chamber [data-act=report]').click();await page.locator('.reward-chamber').waitFor({state:'hidden'});
      await state(page,'evolution');await page.locator('.reward-chamber [data-act=evolve]').first().waitFor();await shot(page,'evoluciones',width,height);await page.locator('.reward-chamber [data-act=evolve]').first().click();
      await page.waitForFunction(async()=>{const h=(await import('/src/ui/ctx.ts')).ui.session.run.heroes[0];return h.evolutions?.length===1&&!h.evoOffer;});await page.locator('.evolution-acquired-fx').waitFor({state:'hidden'});await shot(page,'espera',width,height);
      await state(page,'relic');await page.locator('.reward-chamber [data-act=vote]').first().waitFor();await shot(page,'reliquias',width,height);await page.locator('.reward-chamber [data-act=vote]').first().click();await page.waitForFunction(async()=>!!(await import('/src/ui/ctx.ts')).ui.session.run.event.result);
      await state(page,'rune');await page.locator('.reward-chamber [data-act=r2pick]').first().waitFor();await shot(page,'runa-elite',width,height);
      await page.locator('.reward-chamber [data-act=r2skip]').click();await page.waitForFunction(async()=>!(await import('/src/ui/ctx.ts')).ui.session.run.heroes[0].runeOffers.length);
      assert.deepEqual(errors,[]);await page.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
