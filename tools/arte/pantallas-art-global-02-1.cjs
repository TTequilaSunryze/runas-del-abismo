/* ART.GLOBAL.02 — capturas de pantallas ajenas al mapa (componentes compartidos). */
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const [url, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const report = [];
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  for (const [w, h] of [[1280, 720], [1920, 1080]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    const shot = async (n) => { await page.waitForTimeout(700); await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: `${out}/${n}-${w}.png` }); };
    await page.goto(`${url}?local&p=g02s`); await page.waitForFunction(() => document.getElementById('app')?.children.length); await page.waitForTimeout(1200);
    // Portada y ajustes (volumen compartido).
    await page.locator('button', { hasText: 'Saltar' }).first().click({ timeout: 3000 }).catch(() => {});
    await shot('portada');
    await page.click('.fvol [data-act="mute"]', { timeout: 5000 }).catch((e) => errors.push('mute ' + e)); await page.waitForTimeout(300);
    await shot('portada-silenciado');
    await page.click('.fvol [data-act="mute"]', { timeout: 5000 }).catch(() => {}); await page.waitForTimeout(300);
    const settings = await page.$('[data-act="front"][data-id="settings"]');
    if (settings) { await settings.click({ timeout: 5000 }).catch((e) => errors.push('ajustes ' + e)); await shot('ajustes'); const back = await page.$('.fback'); if (back) await back.click({ timeout: 5000 }).catch(() => {}); }
    const play = await page.$('[data-act="front"][data-id="play"]');
    if (play) { await play.click({ timeout: 5000 }).catch((e) => errors.push('jugar ' + e)); await shot('seleccion-expedicion'); const back = await page.$('.fback'); if (back) await back.click({ timeout: 5000 }).catch(() => {}); }
    const multi = await page.$('[data-act="front"][data-id="multi"]');
    if (multi) { await multi.click({ timeout: 5000 }).catch((e) => errors.push('multi ' + e)); await shot('multijugador'); const back = await page.$('.fback'); if (back) await back.click({ timeout: 5000 }).catch(() => {}); }
    // Cámara de recompensas aprobada: reliquia inicial aún sin elegir (referencia ART.REL.05).
    await page.evaluate(async () => {
      const g = await import('/src/game/run.ts'), { ui } = await import('/src/ui/ctx.ts');
      const { Session } = await import('/src/game/session.ts'), { joinRoom } = await import('/src/net/transport.ts');
      const run = g.newRun('R1-23', 23, [{ owner: ui.myId, name: 'Alaric', cls: 'arquero', routes: ['base'] }], { abyss: true });
      ui.session?.leave(); ui.session = new Session(await joinRoom(run.code, ui.myId, true), ui.myId, run.code, true, 'visual');
      ui.session.onChange = () => ui.rerender(); ui.session.run = run; ui.rerender();
    });
    await page.waitForTimeout(1800); await shot('camara-reliquias');
    await page.hover('.master-card >> nth=0').catch(() => {}); await shot('camara-reliquias-hover');
    // Expedición: ficha lateral, ficha del personaje y combate reales.
    await page.evaluate(async () => {
      const g = await import('/src/game/run.ts'), { ui } = await import('/src/ui/ctx.ts');
      const { Session } = await import('/src/game/session.ts'), { joinRoom } = await import('/src/net/transport.ts');
      const { relicOfferKey } = await import('/src/game/relicLoot.ts');
      const run = g.newRun('R1-22', 22, [{ owner: ui.myId, name: 'Alaric', cls: 'pistolero', routes: ['base'] }], { abyss: true });
      const hero = run.heroes[0];
      while (g.initialRelicPending(run).includes(hero)) { const o = hero.relicOffers[0]; g.metaAction(run, hero.owner, { a: 'relic', op: 'take', key: relicOfferKey(o, hero.relicOffers.length), id: o.ids[0] }); }
      ui.session?.leave(); ui.session = new Session(await joinRoom(run.code, ui.myId, true), ui.myId, run.code, true, 'visual');
      ui.session.onChange = () => ui.rerender(); ui.session.run = run; ui.rerender();
    });
    await page.waitForTimeout(1200);
    await page.click('.siderail [data-id="hechizos"]', { timeout: 5000 }).catch((e) => errors.push('rail ' + e)); await shot('ficha-hechizos');
    await page.click('.siderail [data-id="grupo"]').catch(() => {}); await shot('ficha-grupo');
    await page.click('.siderail [data-id="grupo"]').catch(() => {});
    await page.click('#app > .bar [data-act="stats"]', { timeout: 5000 }).catch((e) => errors.push('stats ' + e)); await shot('ficha-personaje');
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    const statsClose = await page.$('#statsmodal [data-act="stats"], #statsmodal .close'); if (statsClose) await statsClose.click().catch(() => {});
    await page.evaluate(() => document.getElementById('statsmodal')?.remove());
    // Entrar en la primera sala accesible (combate) con el botón real del mapa.
    await page.click('.map-diorama[data-act="node"], .map-room[data-act="node"]', { timeout: 5000 }).catch((e) => errors.push('node ' + e));
    await page.waitForTimeout(2500);
    await shot('combate');
    await page.hover('.vol .orn-vol-track input').catch(() => {}); await shot('combate-volumen');
    report.push({ viewport: `${w}x${h}`, errors, screen: await page.evaluate(() => document.getElementById('app').dataset.screen) });
    await page.close();
  }
  fs.writeFileSync(`${out}/pantallas.json`, JSON.stringify(report, null, 1));
  await browser.close();
  console.log(JSON.stringify(report));
})().catch((e) => { console.error(e); process.exit(1); });
