/* Capturas de la interfaz real con sesiones locales desechables y estados de mapa reproducibles.
 * Requiere Playwright disponible en NODE_PATH y Vite en el puerto indicado. */
const { chromium } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const dir = process.env.ART_MAP_EVIDENCE || 'docs/evidencia/ART.UI.06';
fs.mkdirSync(dir, { recursive: true });
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const [width, height] of [[1280,720], [1920,1080]]) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      await page.goto('http://localhost:5175/?local&p=art06');
      await page.evaluate(async () => {
        const { ui } = await import('/src/ui/ctx.ts');
        const { Session } = await import('/src/game/session.ts');
        const { joinRoom } = await import('/src/net/transport.ts');
        const game = await import('/src/game/run.ts');
        const { allPaths, makeActMap, addRoutes } = await import('/src/game/map.ts');
        const { RUNES2, placeProblem } = await import('/src/core/runes2.ts');
        const { offerKey2 } = await import('/src/game/runes2Loot.ts');
        const players = [{owner:ui.myId,name:'Alaric',cls:'arquitecto',routes:['base']},{owner:'art06b',name:'Morrigan',cls:'zorro',routes:['base']}];
        const run = game.newRun('ART06',17,players,{abyss:true});
        for (const h of run.heroes) {
          const offer = h.runeOffers[0];
          const spell = game.runeSkills(h).find(sk => !placeProblem(RUNES2[offer.runes[0]],sk.def,h.cls,undefined)).id;
          if (game.metaAction(run,h.owner,{a:'rune',op:'apply',idx:0,spell,offer:offerKey2(offer,h.runeOffers.length)})) throw Error('Runa inicial');
        }
        const session = new Session(await joinRoom(run.code,ui.myId,true),ui.myId,run.code,true,'visual');
        ui.session = session;
        session.onChange = () => ui.rerender();
        const start = structuredClone(run);
        const paths = allPaths({layers:run.map,links:run.links});
        const path = paths.find(p=>p.some((_,l)=>l>1 && run.map[l][p[l]]==='event')) || paths[0];
        const at = (step) => Object.assign(structuredClone(start),{step,trail:path.slice(0,step),at:path[step-1]??-1,note:''});
        window.art06 = {
          snapshot: () => JSON.stringify(session.run),
          show(name) {
            let r = structuredClone(start); ui.mapOpen = false;
            if(name==='ramas') {
              const step = path.findIndex((i,l)=>l>0 && run.links[l-1][path[l-1]].filter(j=>run.map[l][j]!=='vault').length>1);
              r = at(step>0?step:2);
              const next = game.availableNodes(r)[0];
              const err = game.metaAction(r,ui.myId,{a:'mapvote',idx:next}); if(err) throw Error(err);
            }
            if(name==='intermedio') r=at(4);
            if(name==='jefe') r=at(run.map.length-1);
            if(name==='evento') {
              const l=path.findIndex((i,j)=>run.map[j][i]==='event'); r=at(l);
              game.chooseNode(r,path[l]); ui.mapOpen=true;
            }
            if(name==='historico') {
              // Perfil de 15 salas y tipos persistidos en guardados de fases anteriores.
              const rng = {rng:17};
              const m = addRoutes(rng,makeActMap(rng));
              r.map=m.layers; r.links=m.links; r.step=3;
              // Ejemplo de compatibilidad visual: los seis tipos históricos en un guardado de prueba.
              const types=['cage','shrine','forge','altar','sangre','vault'];
              types.forEach((type,i)=>{r.map[i+3][0]=type;});
              r.trail=allPaths(m)[0].slice(0,r.step); r.at=r.trail[r.step-1];r.note='';
            }
            if(name.startsWith('zona')) {
              const target=Number(name.slice(4))-1;
              for(let i=0;i<target;i++){ r.zoneClear=true; game.advanceZone(r); r.phase='map';r.room=null; }
              // La captura de fondo aísla el mapa de las recompensas de transición.
              for(const h of r.heroes){h.boonOffer=null;h.bossOffer=null;h.runeOffers=[];h.evoOffer=[];}
              r.note='';
            }
            session.run=r; ui.rerender();
            return {nodes:r.map.flat().length,edges:r.links.flat(2).length,available:r.phase==='map'?game.availableNodes(r).length:0,types:[...new Set(r.map.flat())].length};
          }
        };
      });
      for (const name of ['inicio','ramas','intermedio','jefe','evento','zona2','zona3','zona4','historico']) {
        const expect = await page.evaluate(name => window.art06.show(name),name);
        const map = page.locator('.expedition-map').last();
        await page.waitForTimeout(1000);
        await map.waitFor();
        await page.evaluate(()=>document.fonts.ready);
        await map.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));
        assert.equal(await map.locator('.map-room').count(),expect.nodes);
        assert.equal(await map.locator('line.route').count(),expect.edges);
        assert.equal(await map.locator('.map-legend > span').count(),expect.types);
        assert.equal(await map.locator('.map-room[data-act]').count(),expect.available);
        if(name==='evento') assert.match(await map.locator('.map-room.current').getAttribute('aria-label'), /Evento:/);
        if(name==='ramas') assert.equal(await map.locator('.map-room.selected').count(),1);
        if(name==='historico') assert.equal(expect.types,13);
        assert.ok(await map.locator('.map-room').evaluateAll(nodes=>nodes.every((a,i)=>nodes.slice(i+1).every(b=>{
          const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();return x.right<=y.left||y.right<=x.left||x.bottom<=y.top||y.bottom<=x.top;
        }))),`Solapamiento en ${name} ${width}`);
        await page.screenshot({path:`${dir}/${name}-${width}.png`});
        const bounds=await map.boundingBox(); assert.ok(bounds.x>=0 && bounds.x+bounds.width<=width+1 && bounds.y+bounds.height<=height+1, `${name} ${width} ${JSON.stringify(bounds)}`);
        console.log(width,name,expect,bounds);
      }
      await page.evaluate(()=>window.art06.show('inicio'));
      await page.waitForTimeout(1000);
      const before = await page.evaluate(()=>window.art06.snapshot());
      const blocked = page.locator('.map-room.future').first();
      await blocked.focus(); await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(()=>window.art06.snapshot()),before);
      const available=page.locator('.map-room[data-act]').first();
      await available.focus(); await page.keyboard.press('Enter');
      await page.waitForFunction(()=>JSON.parse(window.art06.snapshot()).phase==='combat');
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exit(1);});
