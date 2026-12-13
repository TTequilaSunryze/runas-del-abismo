/* ART.HERO.01.5.C — grabación MP4 de Varkhan recorriendo cinco casillas en el tablero real (prueba temporal).
 *   node grabar-marcha-art-hero-01-5c.cjs <url> <carpeta> <tira.png> <ciclosPorCasilla> <msPorCasilla> [nombre]
 * Requiere el parche temporal docs/arte/ART.HERO.01.5.C/prueba_tablero.patch aplicado en el servidor local (no se
 * publica). Coloca a Varkhan en una fila con cinco casillas libres hacia el SE (sólo para la prueba: posición y puntos
 * de movimiento), lo deja en reposo, ordena el movimiento real por el motor (`move`) y graba el inicio, la marcha y la
 * vuelta al reposo. El dibujo de la marcha sale de la distancia recorrida: el pie apoyado queda fijo en el suelo.
 */
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const [url, out, strip, cycles, msTile, name = 'marcha'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, recordVideo: { dir: `${out}/tmp_${name}`, size: { width: 1920, height: 1080 } } });
  const t0 = Date.now();
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${url}?local&p=marcha&escenario=osario&grupo=barbaro`);
  await page.waitForTimeout(2500);
  await page.click('[data-act="tutoskip"]').catch(() => {});
  await page.waitForFunction(() => document.querySelector('#app.stagemode canvas#cv'), null, { timeout: 90000 });
  // turno del héroe (en el laboratorio puede empezar el enemigo)
  for (let i = 0; i < 60; i++) {
    const ok = await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'), E = await import('/src/core/combat/engine.ts');
      const c = ui.session.run.combat; if (c.deploy) ui.session.act({ a: 'deployready' }); const u = E.current(c); return !!u && u.team === 'hero' && !c.deploy; });
    if (ok) break;
    await page.waitForTimeout(400);
  }
  const plan = await page.evaluate(async () => {
    const { ui } = await import('/src/ui/ctx.ts'), G = await import('/src/core/combat/grid.ts'), B = await import('/src/render/board.ts'), ST = await import('/src/game/stages.ts');
    const c = ui.session.run.combat, u = c.units.find((x) => x.kind === 'barbaro'), geo = ST.stageGeometry(ST.stageOf(c.stage));
    const free = (x, y) => geo.walk.has(`${x},${y}`) && !c.obstacles.includes(`${x},${y}`) && !c.units.some((o) => o !== u && o.hp > 0 && o.pos.x === x && o.pos.y === y);
    // fila con seis casillas libres seguidas hacia +x (SE), lo más centrada posible y lejos de los enemigos
    let best = null;
    for (let y = 0; y < c.h; y++) for (let x = 1; x + 5 < c.w; x++) {
      let ok = true; for (let k = -1; k <= 5; k++) ok &&= free(x + k, y);
      if (!ok) continue;
      const d = Math.min(...c.units.filter((o) => o.team === 'enemy' && o.hp > 0).map((o) => Math.abs(o.pos.x - x - 2) + Math.abs(o.pos.y - y)));
      const score = Math.min(d, 6) - Math.abs(y - c.h / 2) * 0.5 - Math.abs(x + 2.5 - c.w / 2) * 0.4;
      if (!best || score > best.score) best = { x, y, score };
    }
    u.pos = { x: best.x, y: best.y }; u.mp = 12;                    // sólo para la prueba
    // sólo para la prueba: Varkhan mira al SE también en reposo (antes y después), para ver la transición
    // marcha → reposo en la misma vista; el resto del tiempo el tablero lo orienta hacia el enemigo más cercano
    const bd = ui.board, orig = bd.gridFacesLeft;
    bd.gridFacesLeft = function (cc, uu, ...r) { if (uu.kind === 'barbaro') { this.facing.set(uu.id, 1); return false; } return orig.call(this, cc, uu, ...r); };
    ui.board.shown.set(u.id, { ...u.pos }); ui.logOpen = false; ui.rerender();
    const cv = document.getElementById('cv'), r = cv.getBoundingClientRect(), k = r.width / B.isoSize().w;
    const a = B.isoPoint(best.x + 0.5, best.y + 0.5), b = B.isoPoint(best.x + 5.5, best.y + 0.5);
    return { start: best, a: { x: r.left + a.x * k, y: r.top + a.y * k }, b: { x: r.left + b.x * k, y: r.top + b.y * k }, id: u.id };
  });
  await page.evaluate(([file, cycles, ms]) => { window.__varkhanWalk = { file, cols: 12, cyclesPerTile: Number(cycles), msPerTile: Number(ms) }; }, [strip, cycles, msTile]);
  await page.mouse.move(3, 3);
  await page.waitForTimeout(2200);                                   // reposo antes de arrancar
  const tMove = Date.now() - t0;
  await page.evaluate(async ([to]) => { const { ui } = await import('/src/ui/ctx.ts'); ui.session.act({ a: 'move', to }); }, [{ x: plan.start.x + 5, y: plan.start.y }]);
  await page.waitForTimeout(5 * Number(msTile) + 2600);              // marcha y vuelta al reposo
  const fin = await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); return ui.session.run.combat.units.find((x) => x.kind === 'barbaro').pos; });
  const tEnd = Date.now() - t0;
  const video = page.video();
  await ctx.close();
  const raw = await video.path();
  // recorte: el recorrido con margen, ampliado ×3 sin suavizado; desde 1,6 s antes del arranque hasta el final
  const W = Math.round(Math.abs(plan.b.x - plan.a.x) + 260), H = Math.round(Math.abs(plan.b.y - plan.a.y) + 250);
  const X = Math.max(0, Math.round(Math.min(plan.a.x, plan.b.x) - 130)), Y = Math.max(0, Math.round(Math.min(plan.a.y, plan.b.y) - 200));
  const crop = `crop=${Math.min(W, 1920 - X) & ~1}:${Math.min(H, 1080 - Y) & ~1}:${X}:${Y}`;
  const ss = Math.max(0, (tMove - 1600) / 1000), dur = (tEnd - tMove + 1600) / 1000;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(ss), '-i', raw, '-t', String(dur), '-vf', `${crop},scale=iw*3:ih*3:flags=neighbor`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '25', `${out}/${name}.mp4`]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(ss), '-i', raw, '-t', String(dur), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', '25', `${out}/${name}_pantalla_completa.mp4`]);
  fs.rmSync(`${out}/tmp_${name}`, { recursive: true, force: true });
  fs.writeFileSync(`${out}/${name}.json`, JSON.stringify({ plan, final: fin, msPorCasilla: Number(msTile), ciclosPorCasilla: Number(cycles), crop, inicio_s: ss, duracion_s: dur, errores: errors }, null, 1));
  console.log(name, JSON.stringify({ final: fin, start: plan.start, errores: errors.length }));
  await browser.close();
})();
