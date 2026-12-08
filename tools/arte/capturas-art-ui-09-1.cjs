// Recorrido de capturas ART.UI.09.1: node tour.cjs W H carpeta [partes]
const { chromium } = require('playwright-core');
const fs = require('fs');
const [W, H, out, partsArg] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4], process.argv[5] ?? 'heroes,ventanas,expedicion'];
const parts = partsArg.split(',');
fs.mkdirSync(out, { recursive: true });
const HEROES = ['zorro', 'esferas', 'acechador', 'carcelero', 'barbaro', 'arquitecto', 'pistolero', 'arquero'];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const page = await (await b.newContext({ viewport: { width: W, height: H } })).newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(`http://localhost:5173/?local&p=tour${W}&escenario=osario&grupo=barbaro`);
  await page.waitForTimeout(2500); await page.click('[data-act="tutoskip"]').catch(() => {});
  await page.waitForFunction(() => document.querySelector('#app.stagemode canvas#cv'), null, { timeout: 90000 });
  await page.waitForTimeout(1200);
  const shot = async (name) => { await page.waitForTimeout(700); await page.screenshot({ path: `${out}/${name}-${W}.png` }); };
  const lab = (scene, heroes) => page.evaluate(async ([scene, heroes]) => { const { ui } = await import('/src/ui/ctx.ts'); ui.logOpen = false; ui.session.startTraining('Prueba', heroes[0], { heroes, level: 3, zone: 0, asc: 0, gear: -1, depth: 0 }, scene); ui.rerender(); }, [scene, heroes]);
  const click = async (sel) => { await page.click(sel).catch((e) => errs.push('click ' + sel)); await page.waitForTimeout(500); };
  if (parts.includes('heroes')) for (const cls of HEROES) { await lab({ kind: 'stage', id: 'osario' }, [cls]); await page.mouse.move(5, H / 2); await shot(`heroe-${cls}`); }
  if (parts.includes('ventanas')) {
    await lab({ kind: 'fight', fight: 'boss' }, ['barbaro', 'arquero', 'acechador', 'pistolero']);
    await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); ui.session.act({ a: 'deployready' }); });
    await page.waitForTimeout(1500); await page.mouse.move(5, H / 2); await shot('jefe-4heroes');
    // ficha de un enemigo
    await page.evaluate(() => document.querySelector('#init .tl.foe')?.click()); await shot('ficha-enemigo');
    await page.evaluate(() => document.querySelector('#init .tl.foe')?.click());
    await click('[data-act="togglelog"]'); await shot('registro'); await click('#clogwin [data-act="togglelog"]');
    for (const p of ['ajustes', 'ayuda', 'grupo']) { await click(`[data-act="hudpop"][data-id="${p}"]`); await shot(`pop-${p}`); await click(`[data-act="hudpop"][data-id="${p}"]`); }
    await click('[data-act="stats"]'); await shot('ficha-personaje'); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); if (ui.statsOpen) { ui.statsOpen = false; ui.rerender(); } });
    await click('[data-act="leave"]'); await shot('abandonar'); await page.mouse.move(5, H / 2); await page.waitForTimeout(3500);
    // tooltip de un hechizo
    await page.hover('#hud .h8-slot:not(.hud-empty-slot)').catch(() => {}); await shot('tooltip-hechizo');
  }
  if (parts.includes('expedicion')) {
    // expedición real con 14 reliquias, en combate, y la misma partida en el mapa
    await page.evaluate(async () => {
      const { ui } = await import('/src/ui/ctx.ts'), R = await import('/src/game/run.ts'), E = await import('/src/core/combat/engine.ts'), { RELIC_CATALOG } = await import('/src/core/relicCatalog.ts');
      const run = R.newRun('RELI', 6, [{ owner: ui.myId, name: 'Rodrigo', cls: 'arquero', routes: ['base'] }]);
      const h = run.heroes[0]; h.relicV = 1; h.relics = Object.keys(RELIC_CATALOG).slice(0, 14); h.gold = 137; h.relicOffers = []; h.runeOffers = [];
      run.kind = 'elite'; run.combat = E.createCombat({ ...R.buildFight(run), deploy: true }).state; run.phase = 'combat';
      window.__run = run; ui.session.resume(run); ui.rerender();
    });
    await page.waitForTimeout(2500); await page.mouse.move(5, H / 2); await shot('combate-reliquias');
    await page.hover('.relic-row .relic-icon').catch(() => {}); await shot('tooltip-reliquia');
    await page.mouse.move(5, H / 2);
    await click('[data-act="stats"]'); await shot('ficha-personaje');
    await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); ui.statsOpen = false; ui.rerender(); });
    await click('[data-act="map"]'); await shot('mapa-del-acto');
    await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); ui.mapOpen = false; ui.rerender(); });
    await click('[data-act="leave"]'); await shot('abandonar-confirmar'); await page.mouse.move(5, H / 2); await page.waitForTimeout(3600);
    // victoria: los enemigos caen y el turno avanza (recompensas del combate)
    await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); ui.session.act({ a: 'deployready' }); });
    await page.waitForTimeout(1500);
    await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); for (const u of ui.session.run.combat.units) if (u.team === 'enemy') u.hp = 1; ui.rerender(); });
    for (let i = 0; i < 25; i++) {
      const done = await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'), E = await import('/src/core/combat/engine.ts'), G = await import('/src/core/combat/grid.ts');
        const run = ui.session.run; if (run.phase !== 'combat') return true; const c = run.combat, u = E.current(c); if (!u || u.team !== 'hero') return false;
        const foe = c.units.find((x) => x.team === 'enemy' && x.hp > 0); if (!foe) { ui.session.act({ a: 'end' }); return false; }
        for (const sp of u.spells) { const d = E.spellOf(u, sp.id); if (d && d.dmg && !E.castProblem(c, u, d, foe.pos)) { ui.session.act({ a: 'cast', spell: d.id, at: foe.pos }); return false; } }
        const reach = G.reachable(c, u.pos, u.mp); let best = null, bd = 99; for (const k of reach.cost.keys()) { const [x, y] = k.split(',').map(Number); const d = Math.abs(x - foe.pos.x) + Math.abs(y - foe.pos.y); if (d < bd && !c.obstacles.includes(k)) { bd = d; best = { x, y }; } }
        if (best && u.mp > 0 && (best.x !== u.pos.x || best.y !== u.pos.y)) ui.session.act({ a: 'move', to: best }); else ui.session.act({ a: 'end' }); return false; });
      if (done) break; await page.waitForTimeout(900);
    }
    await page.waitForTimeout(2500); await shot('tras-victoria');
  }
  console.log(JSON.stringify(errs.slice(0, 8)));
  await b.close();
})();
