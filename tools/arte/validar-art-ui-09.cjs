/* ART.UI.09 — validación del HUD por componentes sobre un escenario ilustrado (derivado de validar-art-map-poc-03.cjs).
 *   node validar-art-ui-09.cjs <url> <carpeta> <escenario> [grupo]
 * Además de lo de POC.03: ninguna casilla pisable queda bajo un componente del HUD (elementFromPoint debe ser el lienzo
 * en el centro de cada casilla), el botón «Fin de turno» pasa el turno con un clic real y el HUD sigue al héroe activo.
 *   GRABAR=0 desactiva el vídeo; RES=1920 o RES=1280 limita la pasada; CLASICO=0 omite la regresión del tablero clásico.
 * Derivado de validar-art-map-poc-02.cjs: las comprobaciones de visión, rodeo y oclusión salen de la configuración de la
 * sala (stages.ts) en vez de casillas fijas del Osario.
 * Partida de laboratorio local (nada cuenta para el progreso). Clics reales del ratón sobre el lienzo para la
 * correspondencia casilla↔píxel, el movimiento, el área de los hechizos y el lanzamiento; el resto de turnos los juega
 * la IA enemiga y una política sencilla para los héroes.
 *  - 1920×1080: combate completo hasta la victoria, grabado en vídeo, con medición de fotogramas durante todo el combate.
 *  - 1280×720: las mismas comprobaciones, derrota forzada (vida de los héroes a 1) y «Repetir combate».
 *  - cambio de resolución en caliente (1920 → 1280 → 1600×900 → 1920) con la correspondencia ratón↔casilla.
 *  - regresión: el tablero clásico sigue siendo el de siempre (sin modo escenario y con su sombra).
 */
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const [url, out, ID = 'osario', GROUP = ''] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });

async function open(browser, w, h, tag, video) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...(video ? { recordVideo: { dir: out, size: { width: w, height: h } } } : {}) });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.goto(`${url}?local&p=ui083${ID}${tag}${w}&escenario=${ID}${GROUP ? `&grupo=${GROUP}` : ''}`);
  await page.waitForTimeout(2500);
  await page.click('[data-act="tutoskip"]').catch(() => {});
  await page.waitForFunction(() => document.querySelector('#app.stagemode canvas#cv'), null, { timeout: 15000 });
  await page.waitForTimeout(1500);
  return { ctx, page, errors };
}
/** Centro de una casilla del motor en coordenadas de la ventana (misma proyección que el tablero). */
const cellPoint = (page, x, y) => page.evaluate(async ([x, y, ID]) => {
  const { stageGeometry, stageOf } = await import('/src/game/stages.ts');
  const g = stageGeometry(stageOf(ID)), cv = document.getElementById('cv'), r = cv.getBoundingClientRect();
  const px = g.ox + (x + 0.5) * g.ux + (y + 0.5) * g.vx, py = g.oy + (x + 0.5) * g.uy + (y + 0.5) * g.vy;
  const K = (await import('/src/render/resolution.ts')).canvasK(); // ART.HERO.01.2.B: lienzo a resolución de pantalla
  return { x: r.left + (px * K / cv.width) * r.width, y: r.top + (py * K / cv.height) * r.height };
}, [x, y, ID]);
const state = (page) => page.evaluate(async () => {
  const { ui } = await import('/src/ui/ctx.ts'), { current } = await import('/src/core/combat/engine.ts');
  const c = ui.session.run.combat, cur = current(c);
  return { round: c.round, over: c.over, stage: c.stage, cur: cur && { id: cur.id, kind: cur.kind, team: cur.team, ap: cur.ap, mp: cur.mp, pos: cur.pos },
    units: c.units.map((u) => ({ id: u.id, kind: u.kind, team: u.team, hp: u.hp, maxHp: u.maxHp, pos: u.pos })) };
});
async function waitHeroTurn(page, ms = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await state(page);
    if (s.over || (s.cur && s.cur.team === 'hero')) return s;
    await page.waitForTimeout(400);
  }
  return state(page);
}
/** Ratón sobre el centro de cada casilla pisable visible: debe señalar esa misma casilla. */
async function hoverCheck(page, w, h, every = 1) {
  const cells = await page.evaluate(async (ID) => { const { stageGeometry, stageOf } = await import('/src/game/stages.ts'); return [...stageGeometry(stageOf(ID)).walk].map((k) => k.split(',').map(Number)); }, ID);
  let ok = 0; const bad = [], covered = [];
  for (const [n, [x, y]] of cells.entries()) {
    if (n % every) continue;
    const p = await cellPoint(page, x, y);
    if (p.x < 0 || p.x > w || p.y < 0 || p.y > h) { bad.push(`${x},${y}→fuera de la ventana`); continue; }
    // ART.UI.09: el centro de cada casilla pisable debe quedar libre de componentes del HUD
    const top = await page.evaluate(([px, py]) => { const e = document.elementFromPoint(px, py); return e?.id === 'cv' ? '' : `${e?.tagName}.${e?.className}`; }, [p.x, p.y]);
    if (top) { covered.push(`${x},${y}→${top}`); continue; }
    await page.mouse.move(p.x, p.y);
    const hov = await page.evaluate(async () => (await import('/src/ui/ctx.ts')).ui.board.hoverCell());
    if (hov && hov.x === x && hov.y === y) ok++; else bad.push(`${x},${y}→${hov ? `${hov.x},${hov.y}` : 'nada'}`);
  }
  return { comprobadas: ok + bad.length + covered.length, correctas: ok, tapadasPorElHud: covered.slice(0, 10), errores: bad.slice(0, 10) };
}
/** Registro de intervalos entre fotogramas dentro de la página (para medir todo un combate). */
const startFrames = (page) => page.evaluate(() => { window.__gaps = []; let last = 0; const f = (t) => { if (!window.__gaps) return; if (last) window.__gaps.push(t - last); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
const stopFrames = (page) => page.evaluate(() => { const g = window.__gaps.slice().sort((a, b) => a - b); window.__gaps = null; const avg = g.reduce((s, x) => s + x, 0) / g.length;
  return { fotogramas: g.length, fps: +(1000 / avg).toFixed(1), mediaMs: +avg.toFixed(1), p95Ms: +g[Math.floor(g.length * 0.95)].toFixed(1), p99Ms: +g[Math.floor(g.length * 0.99)].toFixed(1), maxMs: +g.at(-1).toFixed(1), sobre33ms: g.filter((x) => x > 33.4).length }; });

async function playToEnd(page, log) {
  let s;
  for (let i = 0; i < 200; i++) {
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
  return state(page);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const report = {};
  for (const [w, h] of [[1920, 1080], [1280, 720]].filter(([w]) => !process.env.RES || String(w) === process.env.RES)) {
    const big = w === 1920;
    const R = (report[`${w}x${h}`] = {});
    const { ctx, page, errors } = await open(browser, w, h, 'v', big && process.env.GRABAR !== '0');
    if (big) await startFrames(page);
    await page.mouse.move(5, h / 2);
    await page.screenshot({ path: `${out}/01-inicio-${w}.png` });
    R.cover = await page.evaluate(() => { const cv = document.getElementById('cv'), r = cv.getBoundingClientRect();
      return { left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom), vw: innerWidth, vh: innerHeight,
        ratioImg: +(cv.width / cv.height).toFixed(4), ratioCss: +(r.width / r.height).toFixed(4), filtro: getComputedStyle(cv).filter }; });
    R.hover = await hoverCheck(page, w, h);
    // movimiento con clic real
    let s = await waitHeroTurn(page);
    const mover = s.cur;
    const dest = await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'), E = await import('/src/core/combat/engine.ts'), G = await import('/src/core/combat/grid.ts');
      const c = ui.session.run.combat, me = E.current(c), reach = G.reachable(c, me.pos, me.mp);
      let best = null; for (const [k, cost] of reach.cost) if (cost === Math.min(2, me.mp)) { const [x, y] = k.split(',').map(Number); if (!best || x > best.x) best = { x, y }; }
      return best; });
    const tp = await cellPoint(page, dest.x, dest.y);
    await page.mouse.move(tp.x, tp.y); await page.waitForTimeout(350);
    await page.screenshot({ path: `${out}/02-alcance-y-trayectoria-${w}.png` });
    await page.mouse.click(tp.x, tp.y); await page.waitForTimeout(1800);
    s = await state(page);
    R.move = { quien: mover.kind, desde: mover.pos, destino: dest, llega: s.cur?.pos, pmAntes: mover.mp, pmDespues: s.cur?.mp };
    // lanzamiento con clic real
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
      await page.click(`#hud [data-id="${plan.spell}"]`).catch(async () => { await page.keyboard.press(String(plan.index + 1)); });
      await page.waitForTimeout(400);
      const ep = await cellPoint(page, plan.at.x, plan.at.y);
      await page.mouse.move(ep.x, ep.y); await page.waitForTimeout(400);
      await page.screenshot({ path: `${out}/04-hechizo-apuntado-${w}.png` });
      await page.mouse.click(ep.x, ep.y); await page.waitForTimeout(2600);
      const after = await state(page);
      Object.assign(R.cast, { paAntes: before.cur.ap, paDespues: after.cur?.ap, vidaAntes: plan.hp, vidaDespues: after.units.find((u) => u.id === plan.id)?.hp });
      await page.screenshot({ path: `${out}/05-hechizo-impacto-${w}.png` });
    }
    // fin de turno con un clic real en el botón del HUD: el turno pasa a otra unidad y el HUD sigue al héroe activo
    const beforeEnd = await state(page);
    await page.screenshot({ path: `${out}/06b-antes-fin-de-turno-${w}.png` });
    await page.click('.h8-endbtn:not([disabled])').catch(() => {});
    await page.waitForTimeout(700);
    const afterEnd = await state(page);
    R.finDeTurno = { antes: beforeEnd.cur?.kind, despues: afterEnd.cur?.kind, cambia: beforeEnd.cur?.id !== afterEnd.cur?.id, hudDe: await page.evaluate(() => document.querySelector('.h8-name')?.textContent ?? null) };
    s = await waitHeroTurn(page);
    const area = await page.evaluate(async () => {
      const { ui } = await import('/src/ui/ctx.ts'), E = await import('/src/core/combat/engine.ts'), G = await import('/src/core/combat/grid.ts');
      const c = ui.session.run.combat, me = E.current(c);
      if (!me || me.team !== 'hero') return null;
      for (const sp of me.spells) {
        const def = E.spellOf(me, sp.id);
        if (!def || def.range[1] === 0 || def.id === 'b2_sacrificio') continue;
        for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) if (G.dist({ x, y }, me.pos) >= 2 && !E.castProblem(c, me, def, { x, y })) return { quien: me.kind, id: sp.id, index: me.spells.indexOf(sp), at: { x, y } };
      }
      return null;
    });
    R.area = area;
    if (area) {
      await page.click(`#hud [data-id="${area.id}"]`).catch(async () => { await page.keyboard.press(String(area.index + 1)); });
      await page.waitForTimeout(300);
      const ap = await cellPoint(page, area.at.x, area.at.y);
      await page.mouse.move(ap.x, ap.y); await page.waitForTimeout(450);
      await page.screenshot({ path: `${out}/03-area-${w}.png` });
      await page.mouse.click(ap.x, ap.y, { button: 'right' }); await page.waitForTimeout(250);
    }
    // línea de visión, obstáculos y rodeos, a partir de la configuración de la sala
    R.lineaDeVision = await page.evaluate(async (ID) => {
      const { ui } = await import('/src/ui/ctx.ts'), G = await import('/src/core/combat/grid.ts'), { stageGeometry, stageOf, engineCell } = await import('/src/game/stages.ts');
      const c = ui.session.run.combat, def = stageOf(ID), geo = stageGeometry(def), at = (k) => engineCell(geo, k), K = (p) => `${p.x},${p.y}`;
      const free = (p) => geo.walk.has(K(p)) && !c.obstacles.includes(K(p));
      const out = { obstaculosEnElMotor: Object.fromEntries(def.blocks.map((b) => [b.id, b.cells.every((k) => c.obstacles.includes(K(at(k))))])), tapan: [], rodeos: [] };
      // para cada obstáculo: dos casillas libres a ambos lados en línea recta (fila o columna del motor)
      for (const b of def.blocks.filter((x) => x.movement)) {
        let done = false;
        for (const k of b.cells) for (const [dx, dy] of [[1, 0], [0, 1]]) for (let d = 1; d <= 3 && !done; d++) {
          const p = at(k), a = { x: p.x - dx * d, y: p.y - dy * d }, z = { x: p.x + dx * d, y: p.y + dy * d };
          if (!free(a) || !free(z)) continue;
          const path = G.pathTo(G.reachable(c, a, 30, true), a, z);
          out.tapan.push({ obstaculo: b.id, desde: K(a), hasta: K(z), vision: G.hasLineOfSight(c, a, z) });
          out.rodeos.push({ obstaculo: b.id, pasos: path.length, directo: G.dist(a, z) });
          done = true;
        }
      }
      // una línea limpia entre dos casillas libres del mismo frente
      const walk = [...geo.walk].map((k) => k.split(',').map(Number)).map(([x, y]) => ({ x, y })).filter(free);
      let clear = null;
      for (const a of walk) for (const z of walk) if (!clear && a.y === z.y && z.x - a.x >= 3 && G.lineCells(a, z).every(free)) clear = { a, z };
      out.visionLibre = clear ? G.hasLineOfSight(c, clear.a, clear.z) : null;
      out.fueraDelPavimentoBloqueado = (c.voids ?? []).length > 0 && (c.voids ?? []).every((k) => c.obstacles.includes(k));
      return out;
    }, ID);
    // oclusión: enemigos detrás de las capas ancladas de la sala (sólo se recolocan para la captura)
    const occ = await page.evaluate(async (ID) => {
      const { ui } = await import('/src/ui/ctx.ts'), { stageGeometry, stageOf, engineCell } = await import('/src/game/stages.ts');
      const c = ui.session.run.combat, def = stageOf(ID), geo = stageGeometry(def), K = (p) => `${p.x},${p.y}`;
      const foes = c.units.filter((u) => u.team === 'enemy' && u.hp > 0), saved = foes.map((u) => ({ id: u.id, pos: { ...u.pos } }));
      const busy = new Set(c.units.filter((u) => u.hp > 0).map((u) => K(u.pos)));
      const pt = (p) => ({ x: geo.ox + (p.x + 0.5) * geo.ux + (p.y + 0.5) * geo.vx, y: geo.oy + (p.x + 0.5) * geo.uy + (p.y + 0.5) * geo.vy });
      const placed = [];
      for (const o of def.occluders.filter((x) => x.anchor)) {
        const an = engineCell(geo, o.anchor), xs = o.poly.map((q) => q[0]), ys = o.poly.map((q) => q[1]);
        const cx = (Math.min(...xs) + Math.max(...xs)) / 2, bottom = Math.max(...ys);
        const cand = [...geo.walk].map((k) => k.split(',').map(Number)).map(([x, y]) => ({ x, y }))
          .filter((p) => !c.obstacles.includes(K(p)) && !busy.has(K(p)) && p.x + p.y < an.x + an.y && pt(p).y < bottom + 10)
          .sort((p, q) => Math.abs(pt(p).x - cx) + Math.abs(pt(p).y - bottom) - (Math.abs(pt(q).x - cx) + Math.abs(pt(q).y - bottom)));
        const u = foes[placed.length];
        if (!u || !cand[0]) continue;
        u.pos = cand[0]; busy.add(K(cand[0])); placed.push({ capa: o.id, casilla: K(cand[0]) });
      }
      ui.rerender(); return { saved, placed, crop: (() => { const ps = placed.map((p) => pt({ x: +p.casilla.split(',')[0], y: +p.casilla.split(',')[1] })); return ps.length ? ps[0] : pt({ x: geo.w / 2, y: geo.h / 2 }); })() };
    }, ID);
    const saved = occ.saved;
    R.oclusion = occ.placed;
    await page.mouse.move(5, h / 2); await page.waitForTimeout(900);
    const cvr = await page.evaluate(() => { const cv = document.getElementById('cv'), r = cv.getBoundingClientRect(); return { l: r.left, t: r.top, k: r.width / cv.width }; });
    const cw = big ? 720 : 480, ch = big ? 560 : 373, ccx = cvr.l + occ.crop.x * cvr.k, ccy = cvr.t + occ.crop.y * cvr.k;
    const crop = { x: Math.max(0, Math.min(w - cw, ccx - cw / 2)), y: Math.max(0, Math.min(h - ch, ccy - ch * 0.62)), width: cw, height: ch };
    await page.screenshot({ path: `${out}/06-oclusion-reposo-${w}.png`, clip: crop });
    // ratón sobre la unidad oculta tras la columna: la columna se vuelve translúcida (transición suave)
    const hid = await page.evaluate(async (id) => { const { ui } = await import('/src/ui/ctx.ts'); return ui.session.run.combat.units.find((u) => u.id === id).pos; }, saved[0]?.id);
    const hp = await cellPoint(page, hid.x, hid.y);
    await page.mouse.move(hp.x, hp.y); await page.waitForTimeout(500);
    await page.screenshot({ path: `${out}/07-oclusion-señalada-${w}.png`, clip: crop });
    await page.evaluate(async (saved) => { const { ui } = await import('/src/ui/ctx.ts'); for (const s of saved) { const u = ui.session.run.combat.units.find((x) => x.id === s.id); if (u) u.pos = s.pos; } ui.rerender(); }, saved);
    // diagnóstico (F3)
    await page.keyboard.press('F3'); await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}/08-diagnostico-${w}.png` });
    R.medidor = await page.evaluate(() => document.querySelector('.stage-meter')?.textContent ?? null);
    await page.keyboard.press('F3'); await page.waitForTimeout(300);
    // final: victoria a 1920 (combate completo), derrota forzada a 1280
    if (!big) await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); for (const u of ui.session.run.combat.units) if (u.team === 'hero') u.hp = 1; ui.rerender(); });
    const log = [];
    const fin = big ? await playToEnd(page, log) : await (async () => { for (let i = 0; i < 40; i++) { const st = await waitHeroTurn(page); if (st.over) return st; await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); ui.session.act({ a: 'end' }); }); log.push('end'); await page.waitForTimeout(400); } return state(page); })();
    await page.waitForTimeout(1600);
    R.fin = { resultado: fin.over, ronda: fin.round, acciones: log.length, panel: await page.evaluate(() => document.querySelector('#stageend h2')?.textContent ?? null) };
    await page.screenshot({ path: `${out}/09-final-${w}.png` });
    if (big) R.rendimientoCombate = await stopFrames(page);
    // repetir combate desde el panel final
    await page.click('#stageend [data-id="replay"]').catch(() => {});
    await page.waitForTimeout(2500);
    const again = await state(page);
    R.repetir = { escenario: again.stage, ronda: again.round, terminado: again.over ?? null, vidaCompleta: again.units.every((u) => u.hp === u.maxHp), panelCerrado: await page.evaluate(() => !document.getElementById('stageend')) };
    await page.screenshot({ path: `${out}/10-repetido-${w}.png` });
    // rendimiento en reposo y apuntando, tras repetir
    await startFrames(page); await page.waitForTimeout(4000); R.rendimientoReposo = await stopFrames(page);
    if (!big) {
      // cambio de resolución en caliente
      R.cambioDeResolucion = {};
      for (const [vw, vh] of [[1920, 1080], [1600, 900], [1280, 720]]) {
        await page.setViewportSize({ width: vw, height: vh }); await page.waitForTimeout(700);
        const cov = await page.evaluate(() => { const r = document.getElementById('cv').getBoundingClientRect(); return r.left <= 0.5 && r.top <= 0.5 && r.right >= innerWidth - 0.5 && r.bottom >= innerHeight - 0.5; });
        R.cambioDeResolucion[`${vw}x${vh}`] = { cubre: cov, raton: await hoverCheck(page, vw, vh, 3) };
      }
      await page.screenshot({ path: `${out}/11-tras-cambio-de-resolucion-1280.png` });
    }
    R.errores = errors;
    const video = page.video();
    await ctx.close();
    if (video) fs.renameSync(await video.path(), `${out}/combate-${w}.webm`);
  }
  // regresión del tablero clásico
  if (process.env.CLASICO !== '0') {
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`${url}?local&p=poc2clasico`); await page.waitForTimeout(2500);
    await page.click('[data-act="tutoskip"]').catch(() => {});
    await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); const { Session } = await import('/src/game/session.ts'); const { joinRoom } = await import('/src/net/transport.ts');
      ui.session = new Session(await joinRoom('CLAS', ui.myId, true), ui.myId, 'CLAS', true, 'v'); ui.session.onChange = () => ui.rerender();
      ui.session.startTraining('Prueba', 'barbaro', { heroes: ['barbaro', 'arquero'], level: 1, zone: 0, asc: 0, gear: -1, depth: 0 }, { kind: 'fight', fight: 'combat' }); ui.rerender(); });
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `${out}/12-tablero-clasico-1920.png` });
    report.clasico = await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); const cv = document.getElementById('cv');
      return { clases: document.getElementById('app').className, escenario: ui.session.run.combat.stage ?? null, filtro: getComputedStyle(cv).filter, lienzo: `${cv.width}×${cv.height}` }; });
    report.clasico.errores = errors;
    await ctx.close();
  }
  fs.writeFileSync(`${out}/validacion.json`, JSON.stringify(report, null, 1));
  console.log(JSON.stringify(report, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
