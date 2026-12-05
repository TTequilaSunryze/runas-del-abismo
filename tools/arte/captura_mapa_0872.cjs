/* Revisión visual local; ejecutarlo con Vite activo y Playwright disponible. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const output = process.argv[2] || 'docs/evidencia/ART.UI.08.7.2';
const url = process.env.RDA_MAP_URL || 'http://127.0.0.1:5187/';
fs.mkdirSync(output, { recursive: true });
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const [width, height] of [[1920,1080],[1600,900],[1280,720]]) {
      const page = await browser.newPage({ viewport: {width,height}, deviceScaleFactor: 1 });
      const errors = []; page.on('pageerror', e => errors.push(e.message));
      await page.goto(`${url}?local&p=map0872`);
      await page.waitForFunction(() => document.getElementById('app')?.children.length);
      const expected = await page.evaluate(async () => {
        const {ui}=await import('/src/ui/ctx.ts');
        const {Session}=await import('/src/game/session.ts');
        const {joinRoom}=await import('/src/net/transport.ts');
        const g=await import('/src/game/run.ts');
        const {RUNES2,placeProblem}=await import('/src/core/runes2.ts');
        const {offerKey2}=await import('/src/game/runes2Loot.ts');
        const {relicOfferKey}=await import('/src/game/relicLoot.ts');
        const run=g.newRun('ART0872',47281,[{owner:ui.myId,name:'Alaric',cls:'pistolero',routes:['base']}],{abyss:true});
        const h=run.heroes[0];
        while(g.initialRelicPending(run).includes(h)) {
          const o=h.relicOffers[0];const problem=g.metaAction(run,h.owner,{a:'relic',op:'take',key:relicOfferKey(o,h.relicOffers.length),id:o.ids[0]});if(problem)throw Error(problem);
        }
        while(g.initialRunePending(run).length) {
          const o=h.runeOffers[0];
          const choice=o.runes.findIndex(r=>g.runeSkills(h).some(sk=>!placeProblem(RUNES2[r],sk.def,h.cls,undefined)));
          const spell=g.runeSkills(h).find(sk=>!placeProblem(RUNES2[o.runes[choice]],sk.def,h.cls,undefined)).id;
          const problem=g.metaAction(run,h.owner,{a:'rune',op:'apply',idx:choice,spell,offer:offerKey2(o,h.runeOffers.length)});
          if(problem)throw Error(problem);
        }
        ui.session=new Session(await joinRoom(run.code,ui.myId,true),ui.myId,run.code,true,'visual');
        ui.session.onChange=()=>ui.rerender(); ui.session.run=run; ui.rerender();
        window.mapFixture={ui,run};
        return {nodes:run.map.flat().length,edges:run.links.flat(2).length,available:g.availableNodes(run).length,map:run.map};
      });
      const view=page.locator('.map-environment'); await view.waitFor();
      await page.evaluate(async()=>{ await document.fonts.ready; await Promise.all([...document.querySelectorAll('.map-environment img')].map(i=>i.decode())); });
      assert.equal(await page.locator('.map-diorama').count(),expected.nodes);
      assert.equal(await page.locator('.map-bridge').count(),expected.edges);
      assert.equal(await page.locator('.map-diorama[data-act=node]').count(),expected.available);
      assert.equal(await page.locator('[data-layer]').count(),8);
      await page.screenshot({path:path.join(output,`mapa_${width}x${height}.png`)});
      const snapshot=await page.evaluate(()=>JSON.stringify(window.mapFixture.run));
      const zoom=Number(await view.getAttribute('data-zoom'));
      const camera=page.getByRole('button',{name:'Centrar en posición actual'});
      const fixed=await camera.boundingBox();
      await page.mouse.move(width/2,height/2); await page.mouse.wheel(0,-450); await page.waitForTimeout(100);
      assert(Number(await view.getAttribute('data-zoom'))>zoom);
      const transform=await page.locator('.map-world').evaluate(e=>e.style.transform);
      await page.mouse.move(width/2,height/2);await page.mouse.down();await page.mouse.move(width/2-160,height/2+30,{steps:10});await page.mouse.up();
      assert.notEqual(await page.locator('.map-world').evaluate(e=>e.style.transform),transform);
      assert.deepEqual(await camera.boundingBox(),fixed);
      assert.equal(await page.evaluate(()=>JSON.stringify(window.mapFixture.run)),snapshot);
      await page.getByRole('button',{name:'Ver recorrido completo'}).click();await page.waitForTimeout(350);
      assert.equal(await view.getAttribute('data-zoom'),await view.getAttribute('data-min-zoom'));
      const bounds=await view.boundingBox();
      for(const node of await page.locator('.map-diorama').all()) {const b=await node.boundingBox();assert(b.x>=bounds.x-1&&b.y>=bounds.y-1&&b.x+b.width<=bounds.x+bounds.width+1&&b.y+b.height<=bounds.y+bounds.height+1);}
      await page.screenshot({path:path.join(output,`recorrido_${width}x${height}.png`)});
      await camera.click();await page.waitForTimeout(350);
      assert.equal(Number(await view.getAttribute('data-zoom')),zoom);
      const first=page.locator('.map-diorama[data-act=node]').first(), node=await first.boundingBox();
      await page.mouse.move(node.x+node.width/2,node.y+node.height/2);await page.mouse.down();await page.mouse.move(node.x+node.width/2+35,node.y+node.height/2+25,{steps:5});await page.mouse.up();await page.waitForTimeout(300);
      assert.equal(await page.evaluate(()=>JSON.stringify(window.mapFixture.run)),snapshot);
      await camera.click();await page.waitForTimeout(350);await first.click();await page.waitForTimeout(200);
      assert.notEqual(await page.evaluate(()=>window.mapFixture.run.phase),'map');
      // Victoria de prueba para recorrer el flujo real de regreso al mapa sin jugar el combate completo.
      await page.evaluate(async()=>{const {run,ui}=window.mapFixture;const g=await import('/src/game/run.ts');run.combat.over='win';g.finishFight(run);ui.rerender();});
      await page.locator('.map-current-ring').waitFor({state:'attached'});await page.waitForTimeout(380);
      assert.equal(await page.locator('.map-current-ring').count(),1);
      assert.equal(await page.evaluate(()=>window.mapFixture.run.step),1);
      assert.equal(await page.locator('.map-diorama[data-act=node]').count(),0); // sigue pendiente la recompensa real
      assert.deepEqual(errors,[]);
      console.log(`${width}x${height}: ${expected.nodes} salas, ${expected.edges} conexiones, ${expected.available} accesos; cámara, selección y capas correctas`,JSON.stringify(expected.map));
      await page.close();
    }
    // Dos pestañas reales del transporte local: el invitado vota, el anfitrión decide.
    const context=await browser.newContext({viewport:{width:1280,height:720}});
    const host=await context.newPage(), guest=await context.newPage();
    for (const [page,id] of [[host,'host0872'],[guest,'guest0872']]) {
      await page.goto(`${url}?local&p=${id}`);
      await page.waitForFunction(()=>document.getElementById('app')?.children.length);
      await page.evaluate(async (id)=>{
        const {ui}=await import('/src/ui/ctx.ts');const {Session}=await import('/src/game/session.ts');const {joinRoom}=await import('/src/net/transport.ts');
        ui.session=new Session(await joinRoom('COOP0872',id,true),id,'COOP0872',id==='host0872','visual');
        ui.session.onChange=()=>ui.rerender();ui.session.announce({name:id,cls:'pistolero',routes:['base'],host:id==='host0872'});
        window.coop=ui;
      },id);
    }
    await host.waitForFunction(()=>window.coop.session.lobby().some(p=>p.id==='guest0872'));
    await host.evaluate(async()=>{
      const g=await import('/src/game/run.ts');const {RUNES2,placeProblem}=await import('/src/core/runes2.ts');const {offerKey2}=await import('/src/game/runes2Loot.ts');
      const run=g.newRun('COOP0872',47281,['host0872','guest0872'].map(owner=>({owner,name:owner,cls:'pistolero',routes:['base']})),{abyss:true});
      const {relicOfferKey}=await import('/src/game/relicLoot.ts');
      for (const h of run.heroes) while(g.initialRelicPending(run).includes(h)) {
        const o=h.relicOffers[0];const problem=g.metaAction(run,h.owner,{a:'relic',op:'take',key:relicOfferKey(o,h.relicOffers.length),id:o.ids[0]});if(problem)throw Error(problem);
      }
      for (const h of run.heroes) while(g.initialRunePending(run).includes(h)) {
        const o=h.runeOffers[0]; const choice=o.runes.findIndex(r=>g.runeSkills(h).some(sk=>!placeProblem(RUNES2[r],sk.def,h.cls,undefined)));
        const spell=g.runeSkills(h).find(sk=>!placeProblem(RUNES2[o.runes[choice]],sk.def,h.cls,undefined)).id;
        const problem=g.metaAction(run,h.owner,{a:'rune',op:'apply',idx:choice,spell,offer:offerKey2(o,h.runeOffers.length)});if(problem)throw Error(problem);
      }
      window.coop.session.resume(run);
    });
    await guest.locator('.map-diorama[data-act=node]').first().waitFor();
    await guest.locator('.map-diorama[data-act=node]').first().click();
    await host.waitForFunction(()=>window.coop.session.run.mapVotes?.guest0872===0);
    assert.equal(await host.evaluate(()=>window.coop.session.run.phase),'map');
    await host.locator('.map-diorama[data-act=node]').first().click();
    await host.waitForFunction(()=>window.coop.session.run.phase==='combat');
    await guest.waitForFunction(()=>window.coop.session.run.phase==='combat');
    assert.equal(await host.evaluate(()=>window.coop.session.run.trail[0]),await guest.evaluate(()=>window.coop.session.run.trail[0]));
    await host.waitForFunction(async()=>{const {readSnapshot}=await import('/src/game/snapshot.ts');return readSnapshot()?.run?.phase==='combat';});
    console.log('Cooperativo local: voto del invitado, decisión del anfitrión y sincronización de la sala correctos.');
    await context.close();
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
