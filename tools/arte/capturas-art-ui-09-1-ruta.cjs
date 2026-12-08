// Capturas: mapa (selección de ruta) y combate en la Cripta, a una resolución.
const { chromium } = require('playwright-core');
const [W, H, out, tag] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4], process.argv[5] ?? ''];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const page = await (await b.newContext({ viewport: { width: W, height: H } })).newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(`http://localhost:${process.env.PORT||5173}/?local&p=u91${W}&escenario=cripta&grupo=barbaro,arquero,acechador,pistolero`);
  await page.waitForTimeout(2500); await page.click('[data-act="tutoskip"]').catch(() => {});
  await page.waitForFunction(() => document.querySelector('#app.stagemode canvas#cv'), null, { timeout: 90000 });
  await page.waitForTimeout(2000); await page.mouse.move(5, H / 2);
  await page.screenshot({ path: `${out}/combate-cripta-${W}${tag}.png` });
  // expedición real en el mapa con algunas reliquias
  await page.evaluate(async () => {
    const { ui } = await import('/src/ui/ctx.ts'), R = await import('/src/game/run.ts');
    const run = R.newRun('MAPA', 4, [{ owner: ui.myId, name: 'Rodrigo', cls: 'barbaro', routes: ['base'] }]);
    ui.session.resume(run); ui.rerender();
  });
  await page.waitForTimeout(2000);
  for (let i = 0; i < 8; i++) await page.evaluate(async () => {
    const { ui } = await import('/src/ui/ctx.ts'), P = await import('/tests/zona1Policy.ts'), R = await import('/src/game/run.ts');
    const run = ui.session.run, h = run.heroes[0];
    const a = P.nextMeta(run, h, (x) => R.metaAction(JSON.parse(JSON.stringify(run)), ui.myId, x) === null);
    if (a) ui.session.act(a);
  });
  await page.waitForTimeout(2500); await page.mouse.move(5, H / 2);
  await page.screenshot({ path: `${out}/mapa-${W}${tag}.png` });
  console.log(JSON.stringify(errs.slice(0, 5)));
  await b.close();
})();
