/* Validación focalizada ART.UI.08.3. Sesiones Chromium desechables, sin guardados reales. */
const {chromium}=require('playwright');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const assert=require('node:assert/strict');
const origin=process.env.ART_RUNE_URL||'http://127.0.0.1:5183';
const out=process.env.ART_RUNE_EVIDENCE||'docs/evidencia/ART.UI.08.3';
fs.mkdirSync(out,{recursive:true});
async function ready(page) {
  await page.evaluate(async()=>{ await document.fonts.ready; await Promise.all([...document.images].map(img=>img.decode())); });
}
async function geometry(page, selector, height) {
  const data=await page.locator(selector).evaluateAll(cards=>cards.map(c=>{
    const r=c.getBoundingClientRect(), b=c.querySelector('.mc-action').getBoundingClientRect();
    return {top:r.top,bottom:r.bottom,button:b.bottom,w:c.clientWidth,scroll:c.scrollWidth};
  }));
  assert(data.length>=1);
  assert(data.every(c=>c.top>=0&&c.bottom<=height+1&&c.button<=height+1&&c.scroll<=c.w+1&&Math.abs(c.button-data[0].button)<=2),JSON.stringify(data));
  const panel=await page.locator('.r2artchoose').evaluate(el=>{
    const r=el.getBoundingClientRect(), footer=el.querySelector(':scope > footer').getBoundingClientRect();
    return {top:r.top,bottom:r.bottom,footer:footer.bottom};
  });
  assert(panel.top>=0&&panel.bottom<=height+1&&panel.footer<=height+1,JSON.stringify(panel));
  const clipped=await page.locator(selector+' .mc-copy').evaluateAll(els=>els.map((el,i)=>el.scrollHeight>el.clientHeight+1?i:-1).filter(i=>i>=0));
  for(const i of clipped) {
    const region=page.locator(selector+' .mc-copy').nth(i);
    await region.focus(); await page.keyboard.press('End');
    assert(await region.evaluate(el=>el.scrollTop>0),'Texto extenso accesible mediante teclado');
    await page.keyboard.press('Home'); await region.blur();
  }
}
(async()=>{
  const browser=await chromium.launch();
  try {
    for(const [width,height] of [[1280,720],[1920,1080]]) {
      const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
      const errors=[]; page.on('pageerror',e=>errors.push(String(e)));
      await page.goto(origin+'/art-ui-08-3.html'); await ready(page);
      const info=await page.evaluate(async()=>{
        const {RUNE2_LIST,RUNES2,runeProblem}=await import('/src/core/runes2.ts');
        const {REDESIGNS}=await import('/src/core/classes/redesign.ts');
        const {SPELLS}=await import('/src/core/classes/spells.ts');
        const list=RUNE2_LIST.filter(r=>r.rarity==='legendary');
        const all=Object.values(REDESIGNS).flatMap(c=>[...c.start,...c.learnable].map(id=>({id,cls:c.cls})));
        return {total:RUNE2_LIST.length,legendary:list.length,exclusive:list.filter(r=>r.category==='exclusive').length,
          specialized:list.filter(r=>r.category==='specialized').length,tf:list.every(r=>r.slot==='tf'),
          distinct:list.filter(r=>r.name==='Supernova').map(r=>r.id),
          exclusiveCorrect:list.filter(r=>r.category==='exclusive').every(r=>all.filter(s=>!runeProblem(r,SPELLS[s.id],s.cls)).length===1)};
      });
      assert.deepEqual([info.total,info.legendary,info.exclusive,info.specialized,info.tf,info.exclusiveCorrect],[90,27,24,3,true,true]);
      assert.equal(info.distinct.length,2);
      await page.waitForTimeout(1000);
      await page.screenshot({path:`${out}/rareza-${width}.png`,fullPage:true});
      await page.locator('.master-card[data-variant=rune-legendary]').hover();
      await page.locator('.master-card[data-variant=rune-legendary] .mc-action').focus();
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('.master-card[data-variant=rune-legendary]').getAttribute('data-state'),'selected');
      await page.screenshot({path:`${out}/seleccion-${width}.png`,fullPage:true});
      await page.locator('[data-tab=estados]').click(); await ready(page);
      assert.equal(await page.locator('.master-card[data-state=locked]').count(),2);
      assert(await page.locator('.master-card').filter({hasText:'Ranura ocupada'}).count());
      await page.screenshot({path:`${out}/estados-${width}.png`,fullPage:true});
      await page.locator('[data-tab=largas]').click(); await ready(page);
      await page.screenshot({path:`${out}/textos-largos-${width}.png`,fullPage:true});
      await page.locator('[data-tab=catalogo]').click(); await ready(page);
      const inv=await page.locator('.master-card').evaluateAll(cards=>cards.map(c=>({id:c.dataset.cardId,description:c.querySelector('.mc-description').textContent,src:c.querySelector('.mc-illustration').src,native:c.querySelector('.mc-illustration').naturalWidth,width:c.querySelector('.mc-illustration').getBoundingClientRect().width,overflow:c.scrollWidth>c.clientWidth+1})));
      assert.equal(inv.length,90); assert.equal(new Set(inv.map(x=>x.id)).size,90); assert(inv.every(x=>x.native===128&&x.width===256&&!x.overflow));
      const catalog=await page.evaluate(async()=>(await import('/src/core/runes2.ts')).RUNE2_LIST.map(r=>({id:r.id,text:r.text})));
      assert(inv.every(x=>catalog.find(r=>r.id===x.id)?.text===x.description));
      await page.waitForTimeout(250);
      assert(await page.locator('.master-card[data-fx-visible=false] .rarity-pixel').first().evaluate(e=>getComputedStyle(e).animationPlayState==='paused'));
      fs.writeFileSync(`${out}/inventario.json`,JSON.stringify({info,inv},null,2));
      await page.emulateMedia({reducedMotion:'reduce'});
      assert.equal(await page.locator('.rarity-pixel').first().evaluate(e=>getComputedStyle(e).animationName),'none');
      assert.deepEqual(errors,[]); await page.close();

      const videoDir=width===1280?fs.mkdtempSync(path.join(os.tmpdir(),'art083-video-')):undefined;
      const game=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,...(videoDir?{recordVideo:{dir:videoDir,size:{width,height}}}:{})});
      await game.goto(origin+'/?local&p=art083');
      await game.evaluate(async()=>{
        const {ui}=await import('/src/ui/ctx.ts');
        const {Session}=await import('/src/game/session.ts');
        const {joinRoom}=await import('/src/net/transport.ts');
        const g=await import('/src/game/run.ts');
        const run=g.newRun('ART083',4,[{owner:ui.myId,name:'Alaric',cls:'pistolero',routes:['base']}],{abyss:true});
        const session=new Session(await joinRoom(run.code,ui.myId,true),ui.myId,run.code,true,'visual');
        ui.session=session; session.run=run; ui.rerender();
      });
      await game.locator('.r2artchoose .master-card').first().waitFor(); await ready(game);
      assert.equal(await game.locator('[data-act=r2skip]').count(),0);
      await geometry(game,'.r2artchoose .master-card',height);
      await game.screenshot({path:`${out}/juego-inicial-${width}.png`});
      await game.locator('.r2artchoose .master-card .mc-action').first().click();
      await game.locator('[data-act=r2confirm]').click();
      const fixture=await game.evaluate(async()=>{
        const {ui}=await import('/src/ui/ctx.ts');
        const g=await import('/src/game/run.ts');
        const {RUNES2,placeProblem}=await import('/src/core/runes2.ts');
        const {makeOffer2}=await import('/src/game/runes2Loot.ts');
        const run=ui.session.run,h=run.heroes[0];
        if(h.runeOffers.length) throw Error('Runa inicial no consumida');
        // Selecciona una semilla de revisión cuyo resultado natural contiene las tres rarezas.
        // No se altera la generación ni la oferta resultante.
        let offer, seed;
        for(let i=1;i<2000;i++){
          const o=makeOffer2({rng:i},h,g.runeSkills(h),'combat',{zone:0});
          if(new Set(o.runes.map(id=>RUNES2[id].rarity)).size===3){offer=o;seed=i;break;}
        }
        if(!offer) throw Error('No hay semilla mixta');
        h.runeOffers=[offer];
        run.report={stamp:1,kind:'combat',turns:1,gold:0,damage:[],items:[],loot:[]}; ui.reportClosed=run.report.stamp;
        const snapshot=JSON.stringify(run); ui.rerender();
        if(JSON.stringify(run)!==snapshot) throw Error('Render muta la expedición');
        return {seed,ids:offer.runes,snapshot};
      });
      await game.locator('.r2artchoose .master-card').first().waitFor(); await ready(game); await game.waitForTimeout(1000);
      await geometry(game,'.r2artchoose .master-card',height);
      await game.screenshot({path:`${out}/juego-oferta-${width}.png`});
      if(videoDir) await game.waitForTimeout(4200);
      const legends=game.locator('.r2artchoose .master-card[data-variant=rune-legendary]');
      await legends.locator('.mc-action').focus(); await game.keyboard.press('Enter');
      await game.locator('.r2artengrave').waitFor();
      assert(await game.locator('.r2targets [aria-pressed=true]').evaluate(el=>document.activeElement===el),'Foco transferido al destino');
      assert(await game.evaluate(async s=>JSON.stringify((await import('/src/ui/ctx.ts')).ui.session.run)===s,fixture.snapshot));
      await game.screenshot({path:`${out}/juego-engarce-${width}.png`});
      await game.locator('[data-act=r2back]').click();
      assert.equal(await game.locator('.r2artchoose [data-fx-reveal=true]').count(),0);
      assert(await game.locator('.r2artchoose .master-card[data-variant=rune-legendary] .mc-action').evaluate(el=>document.activeElement===el),'Foco devuelto a la carta');
      await game.locator('.r2artchoose .master-card[data-variant=rune-legendary] .mc-action').click();
      const before=await game.evaluate(async()=>{
        const {ui}=await import('/src/ui/ctx.ts'); const {RUNES2}=await import('/src/core/runes2.ts');
        const h=ui.session.run.heroes[0], r=RUNES2[h.runeOffers[0].runes[ui.r2pick]];
        return {id:r.id,slot:r.slot,target:ui.r2target,count:h.runeOffers.length};
      });
      await game.locator('[data-act=r2confirm]').click();
      assert(await game.evaluate(async b=>{
        const h=(await import('/src/ui/ctx.ts')).ui.session.run.heroes[0];
        return h.runeOffers.length===b.count-1&&h.skillRunes[b.target][b.slot]===b.id;
      },before),'Engarce real una vez');
      // Oferta posterior de sustitución generada con una ranura ocupada y seis habilidades.
      const replacement=await game.evaluate(async b=>{
        const {ui}=await import('/src/ui/ctx.ts');
        const g=await import('/src/game/run.ts');
        const {REDESIGNS}=await import('/src/core/classes/redesign.ts');
        const {RUNES2,placeProblem}=await import('/src/core/runes2.ts');
        const {makeOffer2}=await import('/src/game/runes2Loot.ts');
        const run=ui.session.run,h=run.heroes[0];
        for(const id of REDESIGNS.pistolero.learnable.slice(0,3)) g.applyLearnedSpell(h,id);
        const skills=g.runeSkills(h);
        for(let i=1;i<2000;i++){
          const offer=makeOffer2({rng:i},h,skills,'combat',{zone:0});
          const idx=offer.runes.findIndex(id=>{
            const r=RUNES2[id], sk=skills.find(s=>s.id===b.target);
            return r.slot===b.slot&&!!placeProblem(r,sk.def,h.cls,h.skillRunes[b.target])&&!placeProblem(r,sk.def,h.cls,h.skillRunes[b.target],true);
          });
          if(idx<0)continue;
          h.runeOffers=[offer]; ui.rerender();
          return {idx, id:offer.runes[idx], target:b.target,slot:b.slot};
        }
        throw Error('No hay sustitución compatible generada');
      },before);
      await game.locator('.r2artchoose .master-card').first().waitFor(); await ready(game);
      await geometry(game,'.r2artchoose .master-card',height);
      await game.screenshot({path:`${out}/juego-ocupada-${width}.png`});
      await game.locator(`[data-act=r2pick][data-id="${replacement.idx}"]`).click();
      await game.locator(`[data-act=r2target][data-id="${replacement.target}"]`).click();
      assert(await game.locator('.r2loss').isVisible());
      await game.screenshot({path:`${out}/juego-sustitucion-${width}.png`});
      await game.locator('[data-act=r2confirm]').click();
      assert(await game.evaluate(async r=>{
        const h=(await import('/src/ui/ctx.ts')).ui.session.run.heroes[0];
        return h.runeOffers.length===0&&h.skillRunes[r.target][r.slot]===r.id;
      },replacement),'Sustitución real');
      console.log(`${width}×${height}: 90 runas, oferta generada semilla ${fixture.seed} ${fixture.ids.join('/')}, teclado, engarce, regreso sin repetición, pausa fuera de pantalla y movimiento reducido OK`);
      const video=game.video();
      await game.close();
      if(video) await video.saveAs(`${out}/animaciones-runtime.webm`);
    }
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
