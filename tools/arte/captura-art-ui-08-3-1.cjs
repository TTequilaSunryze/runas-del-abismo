/* ART.UI.08.3.1: ofrecimientos reales en sesiones locales desechables. */
const {chromium}=require('playwright');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const assert=require('node:assert/strict');
const origin=process.env.ART_RUNE_URL||'http://127.0.0.1:5183';
const out=process.env.ART_RUNE_EVIDENCE||'docs/evidencia/ART.UI.08.3.1';
fs.mkdirSync(out,{recursive:true});
async function snapshot(page) { return page.evaluate(async()=>JSON.stringify((await import('/src/ui/ctx.ts')).ui.session.run)); }
async function ready(page) {
  await page.evaluate(async()=>{ await document.fonts.ready; await Promise.all([...document.images].map(img=>img.decode())); });
}
async function shot(page,name,width,height) {
  await ready(page);
  const box=await page.locator('.reward-chamber').boundingBox();
  assert(box&&box.y>=0&&box.y+box.height<=height+1&&box.x>=0&&box.x+box.width<=width+1,JSON.stringify(box));
  await page.screenshot({path:`${out}/${name}-${width}.png`});
}
async function fixture(page,mode) {
  return page.evaluate(async mode=>{
    const {ui}=await import('/src/ui/ctx.ts');
    const g=await import('/src/game/run.ts');
    const {REDESIGNS}=await import('/src/core/classes/redesign.ts');
    const {RUNES2,placeProblem}=await import('/src/core/runes2.ts');
    const {makeOffer2,offerKey2,socketRune2}=await import('/src/game/runes2Loot.ts');
    let run=ui.session.run,h=run.heroes[0];
    if(mode==='multi') {
      run=g.newRun('ART831',7,[{owner:ui.myId,name:'Alaric',cls:'arquero',routes:['base']}],{abyss:true});
      h=run.heroes[0];
      const initial=h.runeOffers[0], spell=g.runeSkills(h).find(sk=>!placeProblem(RUNES2[initial.runes[0]],sk.def,h.cls,undefined)).id;
      if(g.metaAction(run,h.owner,{a:'rune',op:'apply',idx:0,spell,offer:offerKey2(initial,h.runeOffers.length)})) throw Error('Runa inicial');
      for(const id of REDESIGNS.arquero.learnable.slice(0,3)) g.applyLearnedSpell(h,id);
      ui.session.run=run;
    }
    const skills=g.runeSkills(h);
    for(let seed=1;seed<3000;seed++){
      const offer=makeOffer2({rng:seed},h,skills,'combat',{zone:0});
      for(const [idx,id] of offer.runes.entries()){
        const r=RUNES2[id];
        const targets=skills.filter(sk=>!placeProblem(r,sk.def,h.cls,h.skillRunes?.[sk.id],true));
        const free=targets.filter(sk=>!placeProblem(r,sk.def,h.cls,h.skillRunes?.[sk.id]));
        const occupied=targets.filter(sk=>!free.includes(sk));
        let target;
        if(mode==='mixed'&&new Set(offer.runes.map(id=>RUNES2[id].rarity)).size===3&&r.category==='exclusive'&&r.rarity==='legendary'&&targets.length===1&&free.length===1) target=free[0];
        if(mode==='replace'&&r.category==='exclusive'&&targets.length===1&&occupied.length===1) target=occupied[0];
        if(mode==='multi'&&targets.length>1&&free.length) target=free[0];
        if(mode==='multiReplace'&&targets.length>1&&occupied.length) target=occupied[0];
        if(mode==='blocked'&&r.category==='exclusive'&&targets.length===1) target=targets[0];
        if(!target) continue;
        const old=h.skillRunes?.[target.id]?.[r.slot];
        if(mode==='blocked'&&socketRune2(h,r,target.id,skills,true)) throw Error('No se pudo preparar oferta obsoleta');
        h.runeOffers=[offer];
        run.report={stamp:1,kind:'combat',turns:1,gold:0,damage:[],items:[],loot:[]}; ui.reportClosed=run.report.stamp;
        const before=JSON.stringify(run); ui.rerender();
        if(JSON.stringify(run)!==before)throw Error('Render muta expedición');
        return {idx, id, target:target.id, slot:r.slot,old,seed,count:targets.length,gold:h.gold};
      }
    }
    throw Error('Fixture sin oferta natural: '+mode);
  },mode);
}
async function applied(page,f) {
  assert(await page.evaluate(async f=>{
    const h=(await import('/src/ui/ctx.ts')).ui.session.run.heroes[0];
    return h.runeOffers.length===0&&h.skillRunes[f.target][f.slot]===f.id;
  },f),'Una oferta se aplica exactamente una vez');
  await page.locator('.reward-chamber').waitFor({state:'hidden'});
}
(async()=>{
  const browser=await chromium.launch();
  try {
    for(const [width,height] of [[1280,720],[1920,1080]]) {
      const videoDir=width===1280?fs.mkdtempSync(path.join(os.tmpdir(),'art0831-video-')):undefined;
      const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,...(videoDir?{recordVideo:{dir:videoDir,size:{width,height}}}:{})});
      const errors=[];page.on('pageerror',e=>errors.push(String(e)));
      await page.goto(origin+'/?local&p=art0831');
      const initial=await page.evaluate(async()=>{
        const {ui}=await import('/src/ui/ctx.ts'),{Session}=await import('/src/game/session.ts'),{joinRoom}=await import('/src/net/transport.ts');
        const g=await import('/src/game/run.ts'),{RUNES2,placeProblem}=await import('/src/core/runes2.ts');
        const run=g.newRun('ART831',4,[{owner:ui.myId,name:'Alaric',cls:'pistolero',routes:['base']}],{abyss:true});
        const h=run.heroes[0], o=h.runeOffers[0], idx=o.runes.findIndex(id=>RUNES2[id].category==='exclusive'), id=o.runes[idx],r=RUNES2[id];
        const target=g.runeSkills(h).find(sk=>!placeProblem(r,sk.def,h.cls,undefined)).id;
        ui.session=new Session(await joinRoom(run.code,ui.myId,true),ui.myId,run.code,true,'visual');
        ui.session.onChange=()=>ui.rerender();
        ui.session.run=run;ui.rerender();
        return {idx,id,target,slot:r.slot};
      });
      const btn=idx=>page.locator(`[data-act=r2pick][data-id="${idx}"]`);
      await btn(initial.idx).waitFor();
      assert.equal(await btn(initial.idx).textContent(),'Engarzar runa');
      assert.equal(await page.locator('[data-act=r2skip]').count(),0);
      await shot(page,'juego-inicial-directo',width,height);
      await btn(initial.idx).focus();await page.keyboard.press('Enter');await applied(page,initial);
      const mixed=await fixture(page,'mixed');await btn(mixed.idx).waitFor();
      await page.waitForTimeout(1450);
      assert.equal(await page.locator('[data-fx-rarity=rare] .rarity-pixel').count(),9);
      assert.equal(await page.locator('[data-fx-rarity=legendary] .rarity-pixel').count(),18);
      assert.equal(await page.locator('[data-fx-rarity=common] .rarity-ambient').count(),0);
      assert.equal(await page.locator('[data-fx-rarity=rare] .rarity-ambient').evaluate(e=>getComputedStyle(e).animationDuration),'3.4s');
      assert.equal(await page.locator('[data-fx-rarity=legendary] .rarity-ambient').evaluate(e=>getComputedStyle(e).animationDuration),'2.8s');
      await shot(page,'juego-resplandores',width,height);
      if(videoDir)await page.waitForTimeout(3800);
      await page.emulateMedia({reducedMotion:'reduce'});
      assert.equal(await page.locator('.rarity-ambient').first().evaluate(e=>getComputedStyle(e).animationName),'none');
      await shot(page,'juego-movimiento-reducido',width,height);
      await page.emulateMedia({reducedMotion:'no-preference'});
      assert.equal(await btn(mixed.idx).textContent(),'Engarzar runa');
      await btn(mixed.idx).click();await applied(page,mixed);
      const replacement=await fixture(page,'replace');await btn(replacement.idx).waitFor();
      assert.equal(await btn(replacement.idx).textContent(),'Sustituir runa');
      assert(await page.locator(`.master-card[data-card-id="${replacement.id}"] .mc-rune-count`).textContent().then(s=>s.includes('Ranura ocupada')));
      const before=await snapshot(page);await btn(replacement.idx).click();
      assert.equal(await page.locator('.r2compact-rune').count(),2);
      await shot(page,'juego-sustitucion',width,height);
      await page.locator('[data-act=r2back]').click();assert.equal(await snapshot(page),before);
      assert.equal(await page.locator('.reward-chamber [data-fx-reveal=true]').count(),0);
      await btn(replacement.idx).click();await page.locator('[data-act=r2confirm]').click();await applied(page,replacement);
      const multi=await fixture(page,'multi');await btn(multi.idx).waitFor();
      assert.equal(await btn(multi.idx).textContent(),'Elegir hechizo');
      await btn(multi.idx).click();assert.equal(await page.locator('.r2compact-target').count(),multi.count);
      await shot(page,'juego-elegir-hechizo',width,height);
      assert.equal(await page.locator('[data-act=r2confirm]').count(),0);
      await page.locator(`[data-act=r2target][data-id="${multi.target}"]`).click();await applied(page,multi);
      const multiReplace=await fixture(page,'multiReplace');await btn(multiReplace.idx).waitFor();
      await btn(multiReplace.idx).click();await page.locator(`[data-act=r2target][data-id="${multiReplace.target}"]`).click();
      assert.equal(await page.locator('.r2compact-rune').count(),2);
      await shot(page,'juego-sustitucion-multiple',width,height);
      await page.locator('[data-act=r2confirm]').click();await applied(page,multiReplace);
      const blocked=await fixture(page,'blocked');
      const disabled=page.locator(`.master-card[data-card-id="${blocked.id}"] .mc-action`);
      await disabled.waitFor();assert(await disabled.isDisabled());
      await shot(page,'juego-sin-destino',width,height);
      await page.locator('[data-act=r2skip]').click();
      assert(await page.evaluate(async f=>{
        const {ui}=await import('/src/ui/ctx.ts'),{rejectGold}=await import('/src/game/runes2Loot.ts');
        const run=ui.session.run,h=run.heroes[0];
        return h.runeOffers.length===0&&h.gold===f.gold+rejectGold(run.zone);
      },blocked));
      assert.deepEqual(errors,[]);
      console.log(`${width}×${height}: directo, reemplazo/cancelación, múltiples libre/ocupado, bloqueo/rechazo, rarezas y movimiento reducido OK`);
      const video=page.video();await page.close();if(video)await video.saveAs(`${out}/resplandores-y-engarce.webm`);
    }
    // Dos pestañas del mismo navegador y el transporte local auténtico (BroadcastChannel).
    // No usa Supabase ni guardados de usuario.
    const ctx=await browser.newContext({viewport:{width:1280,height:720}});
    const host=await ctx.newPage(), guest=await ctx.newPage();
    await Promise.all([host.goto(origin+'/?local&p=art831host'),guest.goto(origin+'/?local&p=art831guest')]);
    for(const [page,isHost] of [[host,true],[guest,false]]) await page.evaluate(async isHost=>{
      const {ui}=await import('/src/ui/ctx.ts'),{Session}=await import('/src/game/session.ts'),{joinRoom}=await import('/src/net/transport.ts');
      ui.session=new Session(await joinRoom('ART831COOP',ui.myId,true),ui.myId,'ART831COOP',isHost,'visual');
      ui.session.onChange=()=>ui.rerender();
    },isHost);
    await host.evaluate(async()=>{
      const {ui}=await import('/src/ui/ctx.ts'),g=await import('/src/game/run.ts');
      ui.session.resume(g.newRun('ART831COOP',4,[
        {owner:'art831host',name:'Anfitrión',cls:'arquero',routes:['base']},
        {owner:'art831guest',name:'Invitado',cls:'pistolero',routes:['base']},
      ],{abyss:true}));
    });
    const guestButton=guest.locator('.reward-chamber .mc-action').filter({hasText:'Engarzar runa'}).first();
    await guestButton.waitFor();
    const guestChoice=await guestButton.evaluate(async el=>{
      const {ui}=await import('/src/ui/ctx.ts'),{runeRewardChoice}=await import('/src/ui/runes2.ts');
      const idx=Number(el.dataset.id),choice=runeRewardChoice(ui.session.run,idx);
      return {idx,spell:choice.targets[0].id,offer:choice.key,rune:choice.rune.id,slot:choice.rune.slot};
    });
    await shot(guest,'juego-cooperativo-invitado',1280,720);
    await guestButton.click();
    await host.waitForFunction(async c=>{
      const {ui}=await import('/src/ui/ctx.ts'),h=ui.session.run.heroes.find(h=>h.owner==='art831guest');
      return h.runeOffers.length===0&&h.skillRunes[c.spell][c.slot]===c.rune&&ui.session.run.heroes.find(h=>h.owner==='art831host').runeOffers.length>0;
    },guestChoice);
    await guest.waitForFunction(async()=>!(await import('/src/ui/ctx.ts')).ui.session.run.heroes.find(h=>h.owner==='art831guest').runeOffers.length);
    await guest.evaluate(async c=>{
      const {ui}=await import('/src/ui/ctx.ts');ui.session.act({a:'rune',op:'apply',idx:c.idx,spell:c.spell,offer:c.offer,replace:false});
    },guestChoice);
    await host.locator('.reward-chamber .mc-action').filter({hasText:'Engarzar runa'}).first().click();
    await guest.waitForFunction(async c=>{
      const {ui}=await import('/src/ui/ctx.ts'),run=ui.session.run,h=run.heroes.find(h=>h.owner==='art831guest');
      return run.heroes.every(h=>h.runeOffers.length===0)&&h.skillRunes[c.spell][c.slot]===c.rune;
    },guestChoice);
    console.log('Cooperativo real local: invitado y anfitrión eligen individualmente; sincronización y reintento obsoleto OK');
    await ctx.close();
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
