/* ART.MAP.POC.01 — validación jugable del escenario ilustrado (Osario) a 1920×1080 y 1280×720.
 *   node validar-art-map-poc-01.cjs <url> <carpeta>
 * Partida de laboratorio local (nada cuenta para el progreso). Clics reales del ratón sobre el lienzo para la
 * correspondencia casilla↔píxel, el movimiento y los hechizos; el resto de turnos los juega la IA o una política sencilla. */
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const [url, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });

async function open(browser, w, h, tag) {
  // grabación breve del combate (a media resolución) sólo en la pasada de 1920
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...(w === 1920 ? { recordVideo: { dir: out, size: { width: 960, height: 540 } } } : {}) });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.goto(`${url}?local&p=poc${tag}${w}&escenario=osario`);
  await page.waitForTimeout(2500);
  await page.click('[data-act="tutoskip"]').catch(() => {});
  await page.waitForFunction(() => document.querySelector('#app.stagemode canvas#cv'), null, { timeout: 15000 });
  await page.waitForTimeout(1500);
  return { ctx, page, errors };
}
/** Centro de una casilla del motor en coordenadas de la ventana (misma proyección que el tablero). */
const cellPoint = (page, x, y) => page.evaluate(async ([x, y]) => {
  const { stageGeometry, stageOf } = await import('/src/game/stages.ts');
  const g = stageGeometry(stageOf('osario')), cv = document.getElementById('cv'), r = cv.getBoundingClientRect();
  const px = g.ox + (x + 0.5) * g.ux + (y + 0.5) * g.vx, py = g.oy + (x + 0.5) * g.uy + (y + 0.5) * g.vy;
  const K = (await import('/src/render/resolution.ts')).canvasK(); // ART.HERO.01.2.B: lienzo a resolución de pantalla
  return { x: r.left + (px * K / cv.width) * r.width, y: r.top + (py * K / cv.height) * r.height };
}, [x, y]);
const state = (page) => page.evaluate(async () => {
  const { ui } = await import('/src/ui/ctx.ts'), { current } = await import('/src/core/combat/engine.ts');
  const c = ui.session.run.combat, cur = current(c);
  return { round: c.round, over: c.over, cur: cur && { id: cur.id, kind: cur.kind, team: cur.team, ap: cur.ap, mp: cur.mp, pos: cur.pos },
    units: c.units.map((u) => ({ id: u.id, kind: u.kind, team: u.team, hp: u.hp, pos: u.pos })) };
});
/** Espera a que vuelva a ser turno de un héroe (la IA juega sola los suyos). */
async function waitHeroTurn(page, ms = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await state(page);
    if (s.over || (s.cur && s.cur.team === 'hero')) return s;
    await page.waitForTimeout(400);
  }
  return state(page);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const report = {};
  for (const [w, h] of [[1920, 1080], [1280, 720]]) {
    const R = (report[`${w}x${h}`] = {});
    const { ctx, page, errors } = await open(browser, w, h, 'v');
    await page.screenshot({ path: `${out}/01-inicio-${w}.png` });
    // 1. Pantalla completa: el lienzo cubre la ventana sin deformar la imagen.
    R.cover = await page.evaluate(() => { const r = document.getElementById('cv').getBoundingClientRect(), cv = document.getElementById('cv');
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, vw: innerWidth, vh: innerHeight, ratioImg: cv.width / cv.height, ratioCss: r.width / r.height }; });
    // 2. Correspondencia casilla ↔ píxel: el ratón sobre el centro de cada casilla pisable la señala a ella.
    const cells = await page.evaluate(async () => { const { stageGeometry, stageOf } = await import('/src/game/stages.ts'); return [...stageGeometry(stageOf('osario')).walk].map((k) => k.split(',').map(Number)); });
    let ok = 0, bad = [];
    for (const [x, y] of cells) {
      const p = await cellPoint(page, x, y);
      if (p.y > h - 175 || p.y < 70) continue; // bajo el HUD inferior o la barra superior
      await page.mouse.move(p.x, p.y);
      const hov = await page.evaluate(async () => (await import('/src/ui/ctx.ts')).ui.board.hoverCell());
      if (hov && hov.x === x && hov.y === y) ok++; else bad.push(`${x},${y}→${hov ? `${hov.x},${hov.y}` : 'nada'}`);
    }
    R.hover = { comprobadas: ok + bad.length, correctas: ok, errores: bad.slice(0, 10) };
    // 3. Movimiento con clic real: el Arquero (primer turno) va a una casilla alcanzable; se gastan PM.
    let s = await waitHeroTurn(page);
    const archer = s.cur;
    const target = { x: archer.pos.x + 2, y: archer.pos.y };
    const tp = await cellPoint(page, target.x, target.y);
    await page.mouse.move(tp.x, tp.y); await page.waitForTimeout(300);
    await page.screenshot({ path: `${out}/02-movimiento-trayectoria-${w}.png` });
    await page.mouse.click(tp.x, tp.y); await page.waitForTimeout(1800);
    s = await state(page);
    R.move = { from: archer.pos, to: s.cur?.pos, mpBefore: archer.mp, mpAfter: s.cur?.mp };
    await page.screenshot({ path: `${out}/03-tras-mover-${w}.png` });
    // 4. Hechizo con clic real: primera habilidad que admita algún enemigo en alcance; se gastan PA y hay daño.
    const plan = await page.evaluate(async () => {
      const { ui } = await import('/src/ui/ctx.ts'), E = await import('/src/core/combat/engine.ts');
      const c = ui.session.run.combat, me = E.current(c);
      for (const sp of me.spells) for (const t of c.units.filter((u) => u.team === 'enemy' && u.hp > 0))
        if (E.spellOf(me, sp.id) && !E.castProblem(c, me, E.spellOf(me, sp.id), t.pos)) return { spell: sp.id, at: t.pos, hp: t.hp, id: t.id, index: me.spells.indexOf(sp) };
      return null;
    });
    R.cast = { plan };
    if (plan) {
      const before = await state(page);
      await page.click(`#hud .sbtn[data-id="${plan.spell}"]`).catch(async () => { await page.keyboard.press(String(plan.index + 1)); });
      await page.waitForTimeout(400);
      const ep = await cellPoint(page, plan.at.x, plan.at.y);
      await page.mouse.move(ep.x, ep.y); await page.waitForTimeout(400);
      await page.screenshot({ path: `${out}/04-hechizo-alcance-${w}.png` });
      await page.mouse.click(ep.x, ep.y); await page.waitForTimeout(2600);
      const after = await state(page);
      R.cast.apBefore = before.cur.ap; R.cast.apAfter = after.cur?.ap;
      R.cast.hpBefore = plan.hp; R.cast.hpAfter = after.units.find((u) => u.id === plan.id)?.hp;
      await page.screenshot({ path: `${out}/05-hechizo-impacto-${w}.png` });
    }
    // 5. Línea de visión y bloqueos: casillas tras la columna y el sarcófago, y paso por obstáculos.
    R.los = await page.evaluate(async () => {
      const { ui } = await import('/src/ui/ctx.ts'), G = await import('/src/core/combat/grid.ts'), { stageGeometry, stageOf, engineCell } = await import('/src/game/stages.ts');
      const c = ui.session.run.combat, geo = stageGeometry(stageOf('osario')), at = (k) => engineCell(geo, k);
      const col = at('-2,-3');
      return {
        columnaBloqueaMovimiento: !G.isFree(c, col),
        sarcofagoBloquea: ['-1,-4', '0,-4', '1,-4', '0,-3', '1,-3'].every((k) => c.obstacles.includes(`${at(k).x},${at(k).y}`)),
        visionTapadaPorColumna: !G.hasLineOfSight(c, at('-2,-1'), at('-2,-5')),
        visionLibreAlLado: G.hasLineOfSight(c, at('-4,-1'), at('-4,-5')),
        rodeoColumna: G.pathTo(G.reachable(c, at('-2,-1'), 12, true), at('-2,-1'), at('-2,-5')).length,
        rodeoSarcofago: G.pathTo(G.reachable(c, at('0,-1'), 12, true), at('0,-1'), at('0,-6')).length,
        fueraDelPavimento: !G.isFree(c, { x: 0, y: 0 }) || c.voids.length > 0,
      };
    });
    // 6. Oclusión: una unidad detrás de la columna (tapada) y otra delante (encima). Sólo se mueven para la captura.
    await page.evaluate(async () => {
      const { ui } = await import('/src/ui/ctx.ts'), { stageGeometry, stageOf, engineCell } = await import('/src/game/stages.ts');
      const c = ui.session.run.combat, geo = stageGeometry(stageOf('osario'));
      const foes = c.units.filter((u) => u.team === 'enemy' && u.hp > 0);
      if (foes[0]) foes[0].pos = engineCell(geo, '-3,-4');
      if (foes[1]) foes[1].pos = engineCell(geo, '-1,-2');
      if (foes[2]) foes[2].pos = engineCell(geo, '-1,-5');
      ui.rerender();
    });
    await page.mouse.move(5, 5); await page.waitForTimeout(1200);
    await page.screenshot({ path: `${out}/06-oclusion-${w}.png` });
    const crop = w === 1920 ? { x: 700, y: 120, width: 760, height: 560 } : { x: 466, y: 80, width: 507, height: 373 };
    await page.screenshot({ path: `${out}/06-oclusion-detalle-${w}.png`, clip: crop });
    // 7. Turnos enemigos y final: se juega hasta el final con la IA enemiga y una política simple para los héroes.
    const log = [];
    for (let i = 0; i < 80; i++) {
      s = await waitHeroTurn(page);
      if (s.over) break;
      const act = await page.evaluate(async () => {
        const { ui } = await import('/src/ui/ctx.ts'), E = await import('/src/core/combat/engine.ts'), G = await import('/src/core/combat/grid.ts');
        const c = ui.session.run.combat, me = E.current(c), foes = c.units.filter((u) => u.team === 'enemy' && u.hp > 0);
        for (const sp of me.spells) for (const t of foes) if (E.spellOf(me, sp.id) && !E.castProblem(c, me, E.spellOf(me, sp.id), t.pos)) { ui.session.act({ a: 'cast', spell: sp.id, at: t.pos }); return `cast ${sp.id}`; }
        if (me.mp > 0 && foes.length) {
          const reach = G.reachable(c, me.pos, me.mp);
          let best = null, bd = 1e9;
          for (const k of reach.cost.keys()) { const [x, y] = k.split(',').map(Number); const d = Math.min(...foes.map((f) => G.dist({ x, y }, f.pos))); if (d < bd && d > 0) { bd = d; best = { x, y }; } }
          if (best && (best.x !== me.pos.x || best.y !== me.pos.y)) { ui.session.act({ a: 'move', to: best }); return 'move'; }
        }
        ui.session.act({ a: 'end' }); return 'end';
      });
      log.push(act);
      await page.waitForTimeout(act === 'end' ? 300 : 1300);
    }
    s = await state(page);
    R.fin = { over: s.over, round: s.round, acciones: log.length, enemigosVivos: s.units.filter((u) => u.team === 'enemy' && u.hp > 0).length };
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${out}/07-final-${w}.png` });
    // 8. Rendimiento: fotogramas por segundo durante 3 s.
    R.fps = await page.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else res(Math.round((n * 1000) / (performance.now() - t0))); }; requestAnimationFrame(f); }));
    R.errores = errors;
    const video = page.video();
    await ctx.close();
    if (video) fs.renameSync(await video.path(), `${out}/combate-${w}.webm`);
  }
  fs.writeFileSync(`${out}/validacion.json`, JSON.stringify(report, null, 1));
  console.log(JSON.stringify(report, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
