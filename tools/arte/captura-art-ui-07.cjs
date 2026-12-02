/* Capturas reproducibles de ocho héroes en combate real, sin tocar guardados del jugador. */
const { chromium } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const dir = process.env.ART_HUD_EVIDENCE || 'docs/evidencia/ART.UI.07';
fs.mkdirSync(dir, {recursive:true});
(async () => {
  const browser = await chromium.launch({headless:true});
  try {
    for (const [width,height] of [[1280,720],[1920,1080]]) {
      for (const cls of (process.env.ART_HUD_CLASSES || 'zorro,esferas,acechador,carcelero,barbaro,arquitecto,pistolero,arquero').split(',')) {
        const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
        await page.goto('http://localhost:5175/?local&p=art07');
        await page.evaluate(async cls => {
          const {ui} = await import('/src/ui/ctx.ts');
          const {Session} = await import('/src/game/session.ts');
          const {joinRoom} = await import('/src/net/transport.ts');
          const {addLog} = await import('/src/ui/combat.ts');
          const game = await import('/src/game/run.ts');
          const {RUNES2,placeProblem} = await import('/src/core/runes2.ts');
          const {offerKey2} = await import('/src/game/runes2Loot.ts');
          const run = game.newRun('ART07',17,[{owner:ui.myId,name:'Alaric',cls,routes:['base']}],{abyss:true});
          const h=run.heroes[0], offer=h.runeOffers[0];
          const spell=game.runeSkills(h).find(sk=>!placeProblem(RUNES2[offer.runes[0]],sk.def,h.cls,undefined)).id;
          if(game.metaAction(run,h.owner,{a:'rune',op:'apply',idx:0,spell,offer:offerKey2(offer,h.runeOffers.length)})) throw Error('Runa inicial');
          game.chooseNode(run,game.availableNodes(run)[0]);
          if(!run.combat) throw Error('Combate no generado');
          const session=new Session(await joinRoom(run.code,ui.myId,true),ui.myId,run.code,true,'visual');
          ui.session=session; session.run=run; session.onChange=(events)=>{addLog(events);ui.rerender();}; ui.rerender();
        },cls);
        await page.locator('#hud[data-class="'+cls+'"]').waitFor();
        const intro=page.locator('[data-act=introok]'); if(await intro.count()) await intro.click();
        await page.waitForTimeout(500);
        const metrics=await page.evaluate(async()=>{
          await document.fonts.ready;
          const images=[...document.querySelectorAll('#hud img,#init img,#enemy-intent img')];
          await Promise.all(images.map(i=>i.decode()));
          const box=(s)=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};};
          const resource=document.querySelector('.combat-resource');
          return {hud:box('#hud'),board:box('#cv'),resource:box('.combat-resource'),resourceScroll:resource.scrollHeight-resource.clientHeight,images:images.length};
        });
        assert(metrics.hud.y>=0&&metrics.hud.y+metrics.hud.h<=height+1);
        assert(metrics.board.w>0&&metrics.board.h>0&&metrics.images>0);
        await page.screenshot({path:`${dir}/${cls}-${width}.png`});
        if(cls==='arquitecto'||process.env.ART_HUD_TURNS==='1') {
          const ready=page.locator('[data-act=deployready]');
          if(await ready.count() && await ready.isEnabled()) {
            await ready.click();
            await page.locator('[data-act=end]').waitFor();
            await page.screenshot({path:`${dir}/${process.env.ART_HUD_TURNS==='1'?cls+'-':''}turno-${width}.png`});
          }
        }
        if(cls==='arquitecto') {
          await page.locator('#init .tl').last().focus();
          await page.keyboard.press('Enter');
          await page.locator('#uinspect.open').waitFor();
          await page.screenshot({path:`${dir}/inspeccion-${width}.png`});
          await page.keyboard.press('Escape');
          await page.locator('#uinspect').waitFor({state:'hidden'});
          const spell=page.locator('.spellbar button:not(:disabled)').first();
          if(await spell.count()) { await spell.hover(); await page.locator('#tip').waitFor({state:'visible'}); await page.screenshot({path:`${dir}/tooltip-${width}.png`}); }
          await page.mouse.move(640, 200);
          const end=page.locator('[data-act=end]');
          if(await end.count() && await end.isEnabled()) { await end.click(); await page.waitForTimeout(1000); }
          if(!await page.locator('#clogwin').evaluate(el=>el.classList.contains('open'))) await page.locator('#logbtn').click();
          await page.locator('#clogwin #ltabs button[data-id=c]').click();
          await page.mouse.move(640, 200);
          await page.waitForTimeout(500);
          await page.screenshot({path:`${dir}/registro-${width}.png`});
        }
        console.log(width,cls,metrics);
        await page.close();
      }
    }
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
