/* Galería completa de hechizos y comparación del modal local real. Nunca escribe guardados del jugador. */
const { chromium } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const out = process.env.ART_SPELL_EVIDENCE || 'docs/evidencia/ART.UI.08.2';
const origin = process.env.ART_SPELL_URL || 'http://127.0.0.1:5181';
fs.mkdirSync(out, { recursive: true });
const classes = ['arquitecto','esferas','carcelero','arquero','zorro','barbaro','acechador','pistolero'];

async function imagesReady(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(img => img.decode()));
  });
}
async function inspectCards(page) {
  await imagesReady(page);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Ancho de página');
  assert.equal(await page.locator('.master-card').evaluateAll(cards => cards.every(c => c.scrollWidth <= c.clientWidth && c.scrollHeight <= c.clientHeight + 1)), true, 'Sin corte de texto');
  const cards = await page.locator('.master-card').evaluateAll(rows => rows.map(card => ({
    id: card.dataset.cardId,
    art: card.querySelector('.mc-illustration').src,
    native: card.querySelector('.mc-illustration').naturalWidth,
    rendered: card.querySelector('.mc-illustration').getBoundingClientRect().width,
    costs: card.querySelectorAll('.mc-cost').length,
    rows: [...card.querySelectorAll('.mc-stat dt')].map(e => e.textContent),
  })));
  assert(cards.every(c => c.native === 48 && c.rendered === 96 && c.costs === 1 && !c.rows.includes('Coste')));
  return cards;
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const [width, height] of [[1280,720], [1920,1080]]) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
      await page.goto(origin + '/art-ui-08-2.html');
      await page.locator('.spell-atlas-tile').first().waitFor();
      await imagesReady(page);
      const atlas = await page.locator('.spell-atlas-tile').evaluateAll(tiles => tiles.map(t => ({
        id: t.dataset.spellId, name: t.querySelector('span').textContent, role: t.querySelector('small').textContent,
        cls: t.closest('section').querySelector('h2').textContent, url: t.querySelector('img').src,
        native: t.querySelector('img').naturalWidth, rendered: t.querySelector('img').getBoundingClientRect().width,
      })));
      assert.equal(atlas.length, 72); assert.equal(new Set(atlas.map(t => t.id)).size,72);
      assert.equal(new Set(atlas.map(t => t.url)).size,72);
      assert(atlas.every(t => t.native === 48 && t.rendered === 48), '72 ilustraciones nativas a 1×');
      if(width===1280) fs.writeFileSync(`${out}/inventario.json`,JSON.stringify(atlas.map(({url,...record})=>({...record,png:'public'+new URL(url).pathname,cardSize:96})),null,2)+'\n');
      await page.screenshot({path:`${out}/atlas-${width}.png`,fullPage:true});
      await page.locator('.spell-atlas-tile').first().focus();
      await page.keyboard.press('Enter');
      await page.locator('[data-card-id="a2_inscripcion"]').waitFor();
      assert.equal(await page.evaluate(() => document.activeElement?.closest('[data-card-id]')?.getAttribute('data-card-id')), 'a2_inscripcion');
      const seen = new Set();
      for (const cls of classes) {
        await page.locator(`[data-view=${cls}]`).click();
        const cards = await inspectCards(page);
        assert.equal(cards.length, 9);
        for (const c of cards) { assert(!seen.has(c.id)); seen.add(c.id); assert.equal(c.art, atlas.find(a => a.id === c.id).url); }
        await page.screenshot({path:`${out}/${cls}-${width}.png`,fullPage:true});
        if (cls === 'arquero') await page.screenshot({path:`${out}/arquero-viewport-${width}.png`});
      }
      assert.equal(seen.size,72);
      await page.locator('[data-view=compare]').click();
      await inspectCards(page);
      const compare = page.locator('.spell-grid').first().locator('.master-card');
      assert.equal(await compare.nth(0).locator('.mc-cost').innerText(),'2 PA');
      assert.equal(await compare.nth(2).locator('.mc-cost').innerText(),'1 PA');
      assert.equal(await compare.nth(2).locator('.mc-socket-icon img').count(),2);
      assert.match(await compare.nth(2).locator('.mc-detail').last().innerText(),/1\/3/);
      const action = compare.nth(0).locator('button');
      await action.focus(); await page.keyboard.press('Enter');
      assert.equal(await action.getAttribute('aria-pressed'),'true');
      await page.keyboard.press('Space'); assert.equal(await action.getAttribute('aria-pressed'),'false');
      const locked = page.locator('[data-state=locked] button');
      await locked.focus(); await page.keyboard.press('Enter');
      assert.equal(await locked.getAttribute('aria-disabled'),'true');
      await page.locator('[data-view=compare]').click();
      await inspectCards(page);
      await page.evaluate(() => { document.activeElement?.blur(); scrollTo(0,0); });
      await page.screenshot({path:`${out}/comparativa-${width}.png`,fullPage:true});
      await page.screenshot({path:`${out}/comparativa-viewport-${width}.png`});
      assert.deepEqual(errors,[]);
      assert.deepEqual(await page.evaluate(() => [localStorage.length,sessionStorage.length]),[0,0]);
      await page.close();

      // Pantalla del juego actual: misma semilla, oferta generada por el motor. Se sustituye
      // solamente el DOM del modal en este navegador desechable, no los archivos productivos.
      const game = await browser.newPage({ viewport:{width,height},deviceScaleFactor:1 });
      await game.goto(origin+'/?local&p=art082');
      await game.evaluate(async () => {
        const { ui } = await import('/src/ui/ctx.ts');
        const { Session } = await import('/src/game/session.ts');
        const { joinRoom } = await import('/src/net/transport.ts');
        const g = await import('/src/game/run.ts');
        const { RUNES2, placeProblem } = await import('/src/core/runes2.ts');
        const { offerKey2 } = await import('/src/game/runes2Loot.ts');
        const run = g.newRun('ART082',4,[{owner:ui.myId,name:'Alaric',cls:'arquero',routes:['base']}],{abyss:true});
        const h = run.heroes[0], offer = h.runeOffers[0];
        const spell = g.runeSkills(h).find(sk => !placeProblem(RUNES2[offer.runes[0]],sk.def,h.cls,undefined)).id;
        if (g.metaAction(run,h.owner,{a:'rune',op:'apply',idx:0,spell,offer:offerKey2(offer,h.runeOffers.length)})) throw Error('Runa inicial');
        h.bossOffer = g.skillOffer(run,h,3);
        // Fixture postcombate, no se simula una victoria ni se otorga botín.
        run.report = {stamp:1,kind:'combat',turns:1,gold:0,damage:[],items:[],loot:[]};
        ui.reportClosed = run.report.stamp;
        const session = new Session(await joinRoom(run.code,ui.myId,true),ui.myId,run.code,true,'visual');
        ui.session=session; session.run=run; ui.rerender();
      });
      await game.locator('.spellreward-grid .spellreward-card').first().waitFor();
      await imagesReady(game);
      await game.screenshot({path:`${out}/juego-actual-${width}.png`});
      const result = await game.evaluate(async () => {
        const { ui } = await import('/src/ui/ctx.ts');
        const { SPELLS } = await import('/src/core/classes/spells.ts');
        const { tuned, UPGRADES } = await import('/src/core/upgrades.ts');
        const { BOON_MODS } = await import('/src/core/boonmods.ts');
        const { resolveSkillTrace } = await import('/src/core/runes2.ts');
        const { spellRows } = await import('/src/ui/spellicons.ts');
        const { upCount } = await import('/src/game/run.ts');
        const { spellMasterData } = await import('/src/ui/spellMasterCard.ts');
        const { masterCard } = await import('/src/ui/masterCard.ts');
        const run = ui.session.run, h=run.heroes[0], snapshot=JSON.stringify(run);
        const grid=document.querySelector('.spellreward-grid');
        const original=[...grid.children];
        for (const [i,o] of h.bossOffer.entries()) {
          if (o.kind !== 'spell' && o.kind !== 'up') continue;
          const d=SPELLS[o.kind === 'spell'?o.id:o.spell];
          const have=[...h.boons.filter(b=>BOON_MODS[b]?.target===d.id),...(h.ups[d.id]??[])];
          const sockets=h.skillRunes?.[d.id]??{};
          const before=resolveSkillTrace(tuned(d,{ups:have}),sockets,h.cls,h.evolutions??[]).spell;
          const resolved=resolveSkillTrace(o.kind==='up'?tuned(d,{ups:[...have,o.up]}):d,sockets,h.cls,h.evolutions??[]);
          const after=resolved.spell;
          const notes=[];
          if (o.kind==='up') {
            const upgrade=UPGRADES[o.up]??BOON_MODS[o.up];
            const oldRows=new Map(spellRows(before));
            const changes=spellRows(after).filter(([key,value])=>oldRows.has(key)&&oldRows.get(key)!==value).map(([key,value])=>`${key} ${oldRows.get(key)} → ${value}`);
            notes.push(`${upgrade.name}: ${changes.length?changes.join(' · '):upgrade.text}`);
          }
          for (const t of resolved.traces) if(t.changes.length) notes.push(`${t.name}: ${t.changes.join(' · ')}`);
          const data=spellMasterData(after,{role:o.kind==='up'?'Mejora':'Avanzado',upgrades:o.kind==='up'?upCount(h,d.id)+1:0,sockets,notes,
            descriptionLabel:o.kind==='up'||resolved.traces.length?'Descripción base':undefined,density:'compact',actionLabel:o.kind==='up'?'Mejorar':'Aprender'});
          const preview=masterCard(data,'normal',()=>preview.setState('selected'));
          original[i].replaceWith(preview.element);
        }
        grid.classList.add('art082-preview');
        return { count:grid.querySelectorAll('.master-card').length, unchanged:JSON.stringify(run)===snapshot, offers:h.bossOffer.map(o=>o.kind) };
      });
      assert.equal(result.count,3); assert(result.unchanged);
      await game.addStyleTag({content:'#app .art082-preview {align-items:stretch} #app .art082-preview .mc-action {border:12px solid transparent;border-image:url("/ui/art-ui-02-1/secundario-normal.png") 6 fill / 12px stretch;padding:0 8px} #app .art082-preview .mc-action:hover {border-image-source:url("/ui/art-ui-02-1/secundario-hover.png")} #app .art082-preview .mc-action[aria-pressed=true] {border-image-source:url("/ui/art-ui-02-1/principal-selected.png")}'});
      await imagesReady(game);
      await game.screenshot({path:`${out}/juego-propuesta-${width}.png`});
      const overflow = await game.locator('.rewardstage-inner').evaluate(el => el.scrollHeight > el.clientHeight + 1);
      if (overflow) {
        await game.locator('.rewardstage-inner').evaluate(el=>el.scrollTop=el.scrollHeight);
        await game.screenshot({path:`${out}/juego-propuesta-pie-${width}.png`});
      }
      await game.close();
      console.log(`${width}×${height}: 72 iconos únicos a 1×/2×, 72 cartas, comparación efectiva, navegación y modal real ${result.offers.join('/')} OK. Scroll del modal: ${overflow}`);
    }
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
