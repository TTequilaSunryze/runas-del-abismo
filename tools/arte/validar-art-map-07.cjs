/* ART.MAP.07 — validación de la integración de los mapas de ruta y los veinte escenarios de combate (Zonas 1–4).
 *   node validar-art-map-07.cjs <url> <carpeta>
 * Basado en validar-art-map-poc-04.cjs. PARTES (variable de entorno, separadas por comas; por defecto todas):
 *  - mapas:      los cuatro mapas de ruta a 1920×1080, 1600×900 y 1280×720: arte de la zona (fondo y dioramas), recursos
 *                cargados, sello y navegación luminosa, salas seleccionables (clic real), sin solapes ni salas bajo el HUD.
 *  - salas:      los veinte escenarios en las tres resoluciones con el grupo de 4: casillas pisables, ninguna bajo el HUD
 *                (elementFromPoint en el centro de cada casilla), correspondencia ratón↔casilla, capturas.
 *  - combate:    combate completo con clics reales en cada escenario a 1920 (victoria) con FPS, derrota a 1280,
 *                «Repetir» y cambio de resolución en caliente.
 *  - guardado:   partida guardada antes de ART.MAP.07 (combate de la Zona 3 en una sala de las Catacumbas) que continúa;
 *                guardar y cargar a mitad de combate conserva el escenario.
 *  - expedicion: recorrido real por la interfaz de las zonas 1→2→3→4 (héroe reforzado para poder recorrerlas): combates,
 *                élites, jefes, transición entre zonas y regreso al mapa.
 *  - coop:       dos pestañas (BroadcastChannel) en un combate de élite de cada zona nueva: misma sala, obstáculos y
 *                posiciones en las dos, acciones del invitado, reconexión.
 * Partidas locales (laboratorio o expediciones en una sala local): nada se envía a Supabase.
 */
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const [url, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const PARTS = (process.env.PARTES ?? 'mapas,salas,combate,guardado,expedicion,coop').split(',');
const RES = [[1920, 1080], [1600, 900], [1280, 720]];
const ZONE_IDS = [['osario', 'capilla', 'cripta', 'mazmorras', 'santuario'],
  ['bosque_claro', 'bosque_hondonada', 'bosque_templo', 'bosque_nido', 'bosque_corazon'],
  ['ceniza_plaza', 'ceniza_forja', 'ceniza_catedral', 'ceniza_falla', 'ceniza_trono'],
  ['abismo_umbral', 'abismo_entranas', 'abismo_santuario', 'abismo_prision', 'abismo_corazon']];
const IDS = (process.env.SALAS ? process.env.SALAS.split(',') : ZONE_IDS.flat());
const HEROES = ['zorro', 'esferas', 'acechador', 'carcelero', 'barbaro', 'arquitecto', 'pistolero', 'arquero'];
const GROUP4 = ['barbaro', 'arquero', 'acechador', 'pistolero'];
const report = {};
const save = () => fs.writeFileSync(`${out}/validacion.json`, JSON.stringify(report, null, 1));

async function open(browser, w, h, tag, query = '') {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource|supabase|WebSocket/i.test(m.text())) errors.push(m.text()); });
  // se arranca con la entrada de pruebas de una sala (?escenario): deja la aplicación en la pantalla de combate con una
  // sesión de anfitrión local; después cada parte cambia de escena o reanuda partidas en esa misma sesión
  await page.goto(`${url}?local&p=map07${tag}&escenario=osario&grupo=barbaro${query}`);
  await page.waitForTimeout(2500);
  await page.click('[data-act="tutoskip"]').catch(() => {});
  await page.waitForFunction(() => document.querySelector('#app.stagemode canvas#cv'), null, { timeout: 90000 });
  await page.waitForTimeout(800);
  return { ctx, page, errors };
}
/** Laboratorio local en la misma página: escena y grupo (sin recargar). */
async function lab(page, scene, heroes = GROUP4, extra = {}) {
  await page.evaluate(async ([scene, heroes, extra]) => {
    const { ui } = await import('/src/ui/ctx.ts');
    if (!ui.session) {
      const { Session } = await import('/src/game/session.ts'); const { joinRoom } = await import('/src/net/transport.ts');
      ui.session = new Session(await joinRoom('M07' + Math.floor(Math.random() * 1e6), ui.myId, true), ui.myId, 'M07', true, 'v');
      ui.session.onChange = () => ui.rerender();
    }
    ui.logOpen = false;
    ui.session.startTraining('Prueba', heroes[0], { heroes, level: 1, zone: 0, asc: 0, gear: -1, depth: 0, ...extra }, scene);
    ui.rerender();
  }, [scene, heroes, extra]);
  await page.waitForFunction(() => document.querySelector('#app.stagemode canvas#cv'), null, { timeout: 60000 });
  await page.waitForTimeout(1600);
}
/** Expedición o partida ya construida (RunState) que el anfitrión reanuda (como al cargar una partida guardada). */
async function resume(page, build) {
  await page.evaluate(async (src) => {
    const { ui } = await import('/src/ui/ctx.ts');
    if (!ui.session) {
      const { Session } = await import('/src/game/session.ts'); const { joinRoom } = await import('/src/net/transport.ts');
      ui.session = new Session(await joinRoom('M07' + Math.floor(Math.random() * 1e6), ui.myId, true), ui.myId, 'M07', true, 'v');
      ui.session.onChange = () => ui.rerender();
    }
    const R = await import('/src/game/run.ts'), E = await import('/src/core/combat/engine.ts');
    // eslint-disable-next-line no-new-func
    const run = await new Function('R', 'E', 'me', `return (async () => { ${src} })()`)(R, E, ui.myId);
    ui.session.resume(run);
    ui.rerender();
  }, build);
  await page.waitForTimeout(2200);
}
const cellPoint = (page, x, y) => page.evaluate(async ([x, y]) => {
  const { ui } = await import('/src/ui/ctx.ts'), { stageGeometry, stageOf } = await import('/src/game/stages.ts');
  const g = stageGeometry(stageOf(ui.session.run.combat.stage)), cv = document.getElementById('cv'), r = cv.getBoundingClientRect();
  const px = g.ox + (x + 0.5) * g.ux + (y + 0.5) * g.vx, py = g.oy + (x + 0.5) * g.uy + (y + 0.5) * g.vy;
  const K = (await import('/src/render/resolution.ts')).canvasK(); // ART.HERO.01.2.B: lienzo a resolución de pantalla
  return { x: r.left + (px * K / cv.width) * r.width, y: r.top + (py * K / cv.height) * r.height };
}, [x, y]);
const state = (page) => page.evaluate(async () => {
  const { ui } = await import('/src/ui/ctx.ts'), { current } = await import('/src/core/combat/engine.ts');
  const run = ui.session?.run, c = run?.combat;
  if (!c) return { phase: run?.phase ?? null };
  const cur = current(c);
  return { phase: run.phase, round: c.round, over: c.over, stage: c.stage, deploy: !!c.deploy, w: c.w, h: c.h, cur: cur && { id: cur.id, kind: cur.kind, team: cur.team, ap: cur.ap, mp: cur.mp, pos: cur.pos, owner: cur.owner },
    units: c.units.map((u) => ({ id: u.id, kind: u.kind, team: u.team, hp: u.hp, maxHp: u.maxHp, pos: u.pos })), stagemode: document.getElementById('app').classList.contains('stagemode') };
});
async function waitHeroTurn(page, ms = 40000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await state(page);
    if (!s.round || s.over || (s.cur && s.cur.team === 'hero' && !s.deploy)) return s;
    await page.waitForTimeout(350);
  }
  return state(page);
}
/** Centro de cada casilla pisable: debe verse el lienzo (no un componente del HUD) y el ratón debe señalarla. */
async function hoverCheck(page, w, h, every = 1) {
  const cells = await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'), { stageGeometry, stageOf } = await import('/src/game/stages.ts'); const c = ui.session.run.combat;
    return [...stageGeometry(stageOf(c.stage)).walk].map((k) => k.split(',').map(Number)).map(([x, y]) => [x, y, c.obstacles.includes(`${x},${y}`)]); });
  let ok = 0; const bad = [], covered = [], outside = [];
  for (const [n, [x, y]] of cells.entries()) {
    if (n % every) continue;
    const p = await cellPoint(page, x, y);
    if (p.x < 0 || p.x > w || p.y < 0 || p.y > h) { outside.push(`${x},${y}`); continue; }
    const top = await page.evaluate(([px, py]) => { const e = document.elementFromPoint(px, py); return e?.id === 'cv' ? '' : `${e?.tagName}.${String(e?.className).slice(0, 40)}`; }, [p.x, p.y]);
    if (top) { covered.push(`${x},${y}→${top}`); continue; }
    await page.mouse.move(p.x, p.y);
    const hov = await page.evaluate(async () => (await import('/src/ui/ctx.ts')).ui.board.hoverCell());
    if (hov && hov.x === x && hov.y === y) ok++; else bad.push(`${x},${y}→${hov ? `${hov.x},${hov.y}` : 'nada'}`);
  }
  await page.mouse.move(5, h / 2);
  return { pisables: cells.length, libres: cells.filter((c) => !c[2]).length, comprobadas: ok + bad.length + covered.length + outside.length, correctas: ok,
    tapadasPorElHud: covered, fueraDeLaVentana: outside, errores: bad.slice(0, 10) };
}
const startFrames = (page) => page.evaluate(() => { window.__gaps = []; let last = 0; const f = (t) => { if (!window.__gaps) return; if (last) window.__gaps.push(t - last); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
const stopFrames = (page) => page.evaluate(() => { const g = (window.__gaps ?? []).slice().sort((a, b) => a - b); window.__gaps = null; if (!g.length) return null; const avg = g.reduce((s, x) => s + x, 0) / g.length;
  return { fotogramas: g.length, fps: +(1000 / avg).toFixed(1), mediaMs: +avg.toFixed(1), p95Ms: +g[Math.floor(g.length * 0.95)].toFixed(1), p99Ms: +g[Math.floor(g.length * 0.99)].toFixed(1), maxMs: +g.at(-1).toFixed(1), sobre33ms: g.filter((x) => x > 33.4).length }; });
const hudBoxes = (page) => page.evaluate(() => Object.fromEntries(['.h8-hero', '.h8-spellframe', '.h8-class', '.h8-end', '.h8-aux', '#init', '.h8-tl', '.h8-tr'].map((s) => {
  const e = document.querySelector(s); if (!e) return [s, null]; const b = e.getBoundingClientRect(); return [s, { top: Math.round(b.top), left: Math.round(b.left), w: Math.round(b.width), h: Math.round(b.height), alto: Math.round(innerHeight - b.top) }];
})));

/** Un paso de la política sencilla de héroe (la misma de tests/helpers.autoplay), mandado por la interfaz. */
const heroStep = (page) => page.evaluate(async () => {
  const { ui } = await import('/src/ui/ctx.ts'), E = await import('/src/core/combat/engine.ts'), G = await import('/src/core/combat/grid.ts'), { SPELLS } = await import('/src/core/classes/spells.ts');
  const s = ui.session.run.combat, u = E.current(s);
  if (!u || u.team !== 'hero' || s.over) return 'espera';
  const spells = u.spells.map((sp) => SPELLS[sp.id]).filter(Boolean).sort((a, b) => b.ap - a.ap);
  const hurt = s.units.filter((h) => h.team === 'hero' && G.alive(h) && h.hp < h.maxHp * 0.55).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
  const help = spells.filter((d) => d.heal || (d.shield && !d.dmg)).flatMap((d) => [...hurt, u].map((h) => ({ d, at: d.range[1] === 0 ? u.pos : h.pos }))).find(({ d, at }) => hurt.length && !E.castProblem(s, u, d, at));
  if (help) { ui.session.act({ a: 'cast', spell: help.d.id, at: help.at }); return `cast ${help.d.id}`; }
  const foes = s.units.filter((e) => e.team === 'enemy' && G.alive(e)).sort((a, b) => Number(b.ai === 'pillar') - Number(a.ai === 'pillar') || a.hp - b.hp);
  const opt = spells.filter((d) => d.target === 'enemy' && d.dmg).flatMap((d) => (d.range[1] === 0 ? [{ d, at: u.pos }] : foes.map((f) => ({ d, at: f.pos })))).find(({ d, at }) => !E.castProblem(s, u, d, at));
  if (opt) { ui.session.act({ a: 'cast', spell: opt.d.id, at: opt.at }); return `cast ${opt.d.id}`; }
  const goal = foes.sort((a, b) => Number(b.ai === 'pillar') - Number(a.ai === 'pillar') || G.dist(a.pos, u.pos) - G.dist(b.pos, u.pos))[0];
  // como autoplay: como mucho 10 acciones por turno; después, fin de turno
  const turnKey = u.id + ':' + s.round, done = ((window.__acts ??= {})[turnKey] = (window.__acts[turnKey] ?? 0) + 1);
  if (done > 10) { ui.session.act({ a: 'end' }); return 'end'; }
  if (u.mp > 0 && goal) {
    const reach = G.reachable(s, u.pos, u.mp), atk = spells.filter((d) => d.target === 'enemy' && d.dmg && d.ap <= u.ap), home = { ...u.pos };
    const score = (x, y) => { u.pos = { x, y }; const hit = atk.some((d) => foes.some((f) => !E.castProblem(s, u, d, d.range[1] === 0 ? u.pos : f.pos))); u.pos = home; return (hit ? 0 : 100) + G.dist({ x, y }, goal.pos); };
    const best = [...reach.cost.keys()].filter((k) => !s.obstacles.includes(k)).map((k) => k.split(',').map(Number)).sort((a, b) => score(a[0], a[1]) - score(b[0], b[1]))[0];
    if (best && (best[0] !== u.pos.x || best[1] !== u.pos.y)) { ui.session.act({ a: 'move', to: { x: best[0], y: best[1] } }); return 'move'; }
  }
  ui.session.act({ a: 'end' }); return 'end';
});
async function playCombat(page, log, maxActs = 400) {
  let s;
  for (let i = 0; i < maxActs; i++) {
    s = await state(page);
    if (s.deploy) { await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); ui.session.act({ a: 'deployready' }); }); await page.waitForTimeout(800); continue; }
    s = await waitHeroTurn(page);
    if (!s.round || s.over) break;
    const act = await heroStep(page);
    log.push(act);
    await page.waitForTimeout(act === 'end' ? 250 : act === 'espera' ? 400 : 1000);
  }
  return state(page);
}

// ---------------------------------------------------------------------------------------------------------------------
async function partSalas(browser) {
  const R = (report.salas = {});
  for (const [w, h] of RES) {
    const { ctx, page, errors } = await open(browser, w, h, `salas${w}`);
    for (const id of IDS) {
      await lab(page, { kind: 'stage', id }, GROUP4);
      const st = await state(page);
      await page.mouse.move(5, h / 2);
      await page.screenshot({ path: `${out}/salas/${id}-${w}x${h}.png` });
      const cover = await page.evaluate(() => { const cv = document.getElementById('cv'), r = cv.getBoundingClientRect(); return r.left <= 0.5 && r.top <= 0.5 && r.right >= innerWidth - 0.5 && r.bottom >= innerHeight - 0.5; });
      (R[id] ??= {})[`${w}x${h}`] = { escenario: st.stage, cubreLaVentana: cover, superficie: await hoverCheck(page, w, h), hud: await hudBoxes(page) };
      console.log(`salas ${id} ${w}: tapadas ${R[id][`${w}x${h}`].superficie.tapadasPorElHud.length} pisables ${R[id][`${w}x${h}`].superficie.pisables}`);
    }
    R[`errores${w}`] = errors;
    await ctx.close(); save();
  }
}

async function partCombate(browser) {
  const R = (report.combate = {});
  for (const id of IDS) {
    for (const [w, h] of [[1920, 1080], [1280, 720]]) {
      const big = w === 1920, K = `${id}-${w}`;
      const { ctx, page, errors } = await open(browser, w, h, `comb${id}${w}`);
      await lab(page, { kind: 'stage', id }, ['barbaro', 'arquero']);
      const r = (R[K] = {});
      if (big) await startFrames(page);
      let s = await waitHeroTurn(page);
      // movimiento con clic real
      const dest = await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'), E = await import('/src/core/combat/engine.ts'), G = await import('/src/core/combat/grid.ts');
        const c = ui.session.run.combat, me = E.current(c), reach = G.reachable(c, me.pos, me.mp);
        let best = null; for (const [k, cost] of reach.cost) if (cost === Math.min(2, me.mp)) { const [x, y] = k.split(',').map(Number); if (!best || x > best.x) best = { x, y }; } return best; });
      if (dest) {
        const tp = await cellPoint(page, dest.x, dest.y);
        await page.mouse.move(tp.x, tp.y); await page.waitForTimeout(350);
        await page.mouse.click(tp.x, tp.y); await page.waitForTimeout(1800);
        const s2 = await state(page);
        r.movimiento = { destino: dest, llega: s2.cur?.pos, pm: [s.cur.mp, s2.cur?.mp] };
      }
      // fin de turno con clic real
      const before = await state(page);
      await page.click('.h8-endbtn:not([disabled])').catch(() => {});
      await page.waitForTimeout(800);
      const after = await state(page);
      r.finDeTurno = { cambia: before.cur?.id !== after.cur?.id };
      if (!big) await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); for (const u of ui.session.run.combat.units) if (u.team === 'hero') u.hp = 1; ui.rerender(); });
      const log = [];
      // ART.MAP.07: el rendimiento se mide durante 40 acciones reales; después, para no alargar veinte combates, los
      // enemigos quedan a 1 de vida (ninguna regla cambia) y el combate sigue por la interfaz hasta la victoria.
      if (big) { await playCombat(page, log, 40); r.rendimiento = await stopFrames(page); await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); for (const u of ui.session.run.combat.units) if (u.team === 'enemy' && u.hp > 0) u.hp = 1; ui.rerender(); }); }
      const fin = big ? await playCombat(page, log, 200) : await (async () => { for (let i = 0; i < 60; i++) { const st = await waitHeroTurn(page); if (st.over) return st; await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); ui.session.act({ a: 'end' }); }); await page.waitForTimeout(350); } return state(page); })();
      await page.waitForTimeout(1500);
      r.fin = { resultado: fin.over, ronda: fin.round, acciones: log.length, panel: await page.evaluate(() => document.querySelector('#stageend h2')?.textContent ?? null) };
      await page.screenshot({ path: `${out}/combate/${id}-${w}-final.png` });
      await page.click('#stageend [data-id="replay"]').catch(() => {});
      await page.waitForTimeout(2200);
      const again = await state(page);
      r.repetir = { escenario: again.stage, ronda: again.round, terminado: again.over ?? null };
      if (big) { await startFrames(page); await page.waitForTimeout(4000); r.rendimientoReposo = await stopFrames(page); }
      if (!big) {
        r.cambioDeResolucion = {};
        for (const [vw, vh] of [[1920, 1080], [1600, 900], [1280, 720]]) {
          await page.setViewportSize({ width: vw, height: vh }); await page.waitForTimeout(700);
          const sup = await hoverCheck(page, vw, vh, 3);
          r.cambioDeResolucion[`${vw}x${vh}`] = { correctas: sup.correctas, comprobadas: sup.comprobadas, tapadas: sup.tapadasPorElHud.length, errores: sup.errores.length };
        }
      }
      r.errores = errors;
      console.log(`combate ${K}: ${r.fin.resultado} ronda ${r.fin.ronda} fps ${r.rendimiento?.fps ?? '-'}`);
      await ctx.close(); save();
    }
  }
}

/** Expedición en la zona `z` (índice), al principio de su mapa (se llega por el descenso real, advanceZone). */
const runAtZone = (z, seed, cls = 'barbaro', strong = false) => `const run = R.newRun('M07Z${z}', ${seed}, [{ owner: me, name: 'Validación', cls: '${cls}', routes: ['base'] }]);
  for (let k = 0; k < ${z}; k++) { run.zoneClear = true; R.advanceZone(run); }
  run.phase = 'map'; delete run.room; delete run.event;
  for (const h of run.heroes) { delete h.boonOffer; delete h.bossOffer; delete h.evoOffer; ${strong ? "h.boon.hp = (h.boon.hp ?? 0) + 2000; h.hp = 99999;" : ""} }
  return run;`;

/** Resuelve por la interfaz las elecciones pendientes (reliquia inicial…) hasta que el mapa ambiental está a la vista. */
async function settleMap(page) {
  for (let i = 0; i < 10; i++) {
    const acted = await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'), P = await import('/tests/zona1Policy.ts'), R = await import('/src/game/run.ts');
      const run = ui.session.run, me = ui.myId, h = run.heroes.find((x) => x.owner === me);
      const a = P.nextMeta(run, h, (x) => R.metaAction(JSON.parse(JSON.stringify(run)), me, x) === null); if (a) ui.session.act(a); return !!a; });
    if (!acted && (await page.$('.map-environment .map-diorama[data-act="node"]'))) return true;
    await page.waitForTimeout(1200);
  }
  return !!(await page.$('.map-environment'));
}

async function partMapas(browser) {
  const R = (report.mapas = {});
  for (const [w, h] of RES) {
    const { ctx, page, errors } = await open(browser, w, h, `mapas${w}`);
    for (let z = 0; z < 4; z++) {
      await resume(page, runAtZone(z, 22 + z));
      await settleMap(page);
      await page.waitForSelector('.map-environment', { timeout: 30000 });
      await page.waitForTimeout(1800);
      await page.mouse.move(5, h / 2);
      const info = await page.evaluate(async () => {
        const { ui } = await import('/src/ui/ctx.ts'), run = ui.session.run, v = document.querySelector('.map-environment');
        const imgs = [...document.querySelectorAll('.map-diorama-image')], land = document.querySelector('.map-landscape');
        const arts = [...document.querySelectorAll('.map-diorama')].map((b) => b.dataset.art);
        const vr = v.getBoundingClientRect();
        // superficies de las salas en pantalla (rombo de la piedra ≈ caja del 60 % central): solapes entre salas
        const boxes = [...document.querySelectorAll('.map-diorama')].map((b) => { const r = b.getBoundingClientRect(); return { id: b.dataset.mapIndex, l: r.left + r.width * .1, r: r.right - r.width * .1, t: r.top + r.height * .25, b: r.bottom - r.height * .2 }; });
        let overlaps = 0; for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const a = boxes[i], c = boxes[j]; const ox = Math.min(a.r, c.r) - Math.max(a.l, c.l), oy = Math.min(a.b, c.b) - Math.max(a.t, c.t); if (ox > 0 && oy > 0) overlaps++; }
        const avail = [...document.querySelectorAll('.map-diorama[data-act="node"]')];
        const reachable = avail.map((b) => { const x = Number(b.dataset.surfaceX), y = Number(b.dataset.surfaceY); const r = b.getBoundingClientRect(); const px = r.left + r.width / 2, py = r.top + r.height * .55; const e = document.elementFromPoint(px, py); return { id: b.dataset.mapIndex, visible: px > vr.left && px < vr.right && py > vr.top && py < vr.bottom, encima: e ? (b.contains(e) ? 'sala' : `${e.tagName}.${String(e.className).slice(0, 30)}`) : null }; });
        return { zona: run.zone, tema: v.dataset.zone, fondo: land?.getAttribute('src'), fondoCargado: !!land && land.complete && land.naturalWidth > 0,
          salas: arts.length, salasDelMapa: run.map.flat().length, recursos: [...new Set(arts)].sort(), dioramasCargados: imgs.filter((i) => i.complete && i.naturalWidth > 0).length,
          sellos: document.querySelectorAll('.map-nav-seal').length, disponibles: avail.length, accesibles: reachable, solapes: overlaps, zoom: v.dataset.zoom };
      });
      await page.screenshot({ path: `${out}/mapas/zona${z + 1}-${w}x${h}.png` });
      await page.click('[aria-label="Ver recorrido completo"]').catch(() => {}); await page.waitForTimeout(700); await page.mouse.move(5, h / 2);
      await page.screenshot({ path: `${out}/mapas/zona${z + 1}-recorrido-${w}x${h}.png` });
      // selección real de una sala disponible
      const target = await page.evaluate(() => { const b = document.querySelector('.map-diorama[data-act="node"]'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .55, kind: b.dataset.kind }; });
      await page.click('[aria-label="Centrar en posición actual"]').catch(() => {}); await page.waitForTimeout(600);
      const t2 = await page.evaluate(() => { const b = document.querySelector('.map-diorama[data-act="node"]'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .55, kind: b.dataset.kind }; });
      let tras = null;
      if (t2) {
        await page.mouse.move(t2.x, t2.y); await page.waitForTimeout(500);
        await page.screenshot({ path: `${out}/mapas/zona${z + 1}-foco-${w}x${h}.png` });
        await page.mouse.click(t2.x, t2.y); await page.waitForTimeout(2600);
        tras = await state(page);
      }
      info.seleccion = { tipo: t2?.kind ?? target?.kind ?? null, fase: tras?.phase ?? null, escenario: tras?.stage ?? null };
      (R[`zona${z + 1}`] ??= {})[`${w}x${h}`] = info;
      console.log(`mapa zona ${z + 1} ${w}: ${info.tema} salas ${info.salas}/${info.salasDelMapa} cargados ${info.dioramasCargados} solapes ${info.solapes} → ${info.seleccion.fase} ${info.seleccion.escenario ?? ''}`);
    }
    R[`errores${w}`] = errors;
    await ctx.close(); save();
  }
}

async function partGuardado07(browser) {
  const R = (report.guardado = {});
  const { ctx, page, errors } = await open(browser, 1920, 1080, 'guardado');
  // partida guardada antes de ART.MAP.07: combate de la Zona 3 que se jugaba en una sala de las Catacumbas (osario)
  await resume(page, `const run = R.newRun('OLD07', 21, [{ owner: me, name: 'Yo', cls: 'barbaro', routes: ['base'] }, { owner: me, name: 'Bru', cls: 'arquero', routes: ['base'] }]);
    for (let k = 0; k < 2; k++) { run.zoneClear = true; R.advanceZone(run); }
    delete run.room; delete run.event; for (const h of run.heroes) { delete h.boonOffer; delete h.bossOffer; delete h.evoOffer; }
    run.kind = 'combat'; run.step = 2;
    const S = await import('/src/game/stageAssign.ts'), ST = await import('/src/game/stages.ts');
    const lay = S.stageLayout(ST.STAGES.osario);
    const setup = R.buildFight(run);
    const free = S.stageOpenCells(ST.STAGES.osario);
    const units = setup.units.map((u, i) => ({ ...u, pos: u.team === 'hero' ? lay.starts[i % lay.starts.length] : free[free.length - 1 - i] }));
    const c = E.createCombat({ ...setup, units, w: lay.w, h: lay.h, obstacles: lay.obstacles, voids: lay.voids, stage: 'osario', deploy: false }).state;
    c.round = 2;
    run.combat = c; run.phase = 'combat';
    window.__antes = JSON.parse(JSON.stringify(c));
    return JSON.parse(JSON.stringify(run));`);
  const s = await state(page);
  R.partidaAnterior = await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'), a = window.__antes, c = ui.session.run.combat;
    return { zona: ui.session.run.zone, escenario: c.stage, sinCambios: JSON.stringify(a) === JSON.stringify(c) }; });
  R.partidaAnterior.stagemode = s.stagemode;
  await page.mouse.move(5, 540); await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/guardado/zona3-combate-anterior-en-osario.png` });
  const log = [];
  const fin = await playCombat(page, log, 300);
  R.partidaAnterior.resultado = fin.over ?? fin.phase;
  // el siguiente combate de la misma partida ya usa los escenarios de su zona
  R.siguienteCombate = await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'), R2 = await import('/src/game/run.ts'), E2 = await import('/src/core/combat/engine.ts');
    const run = JSON.parse(JSON.stringify(ui.session.run)); run.kind = 'combat'; run.step = 3; return E2.createCombat(R2.buildFight(run)).state.stage; });
  // guardar y cargar a mitad de combate (como al recargar la página): mismo escenario y mismo estado
  await resume(page, `${runAtZone(1, 33).replace('return run;', '')} run.kind = 'elite'; run.combat = E.createCombat({ ...R.buildFight(run), deploy: false }).state; run.phase = 'combat'; return run;`);
  await waitHeroTurn(page);
  R.recarga = await page.evaluate(async () => {
    const { ui } = await import('/src/ui/ctx.ts'), before = JSON.stringify(ui.session.run.combat);
    const copy = JSON.parse(JSON.stringify(ui.session.run));
    ui.session.resume(copy); ui.rerender();
    return { mismoEstado: JSON.stringify(ui.session.run.combat) === before, escenario: ui.session.run.combat.stage };
  });
  R.errores = errors;
  await ctx.close(); save();
}

/** Recorrido real por la interfaz de las zonas 1→4: la política de tests/zona1Policy.ts y un héroe reforzado. */
async function partExpedicion07(browser) {
  const R = (report.expedicion = { combates: [], zonas: [], pasos: 0 });
  const { ctx, page, errors } = await open(browser, 1920, 1080, 'expedicion');
  const start = Number(process.env.ZONA_INICIAL ?? 0);
  await resume(page, runAtZone(start, 18, 'barbaro', true));
  let lastCombat = null, lastZone = -1;
  for (let n = 0; n < 4000; n++) {
    const info = await page.evaluate(async () => {
      const { ui } = await import('/src/ui/ctx.ts'), P = await import('/tests/zona1Policy.ts'), R = await import('/src/game/run.ts'), E2 = await import('/src/game/events2.ts');
      const s = ui.session, run = s.run, me = ui.myId;
      if (!run) return { fin: 'sin partida' };
      if (run.phase === 'won' || run.phase === 'lost') return { fin: run.phase === 'lost' ? 'derrota' : 'victoria', zona: run.zone };
      for (const h of run.heroes) if (h.hp < 2000) h.hp = 99999;
      const h = run.heroes.find((x) => x.owner === me);
      if (run.phase !== 'combat') {
        const a = P.nextMeta(run, h, (x) => R.metaAction(JSON.parse(JSON.stringify(run)), me, x) === null);
        if (a) { s.act(a); return { paso: `elige ${a.a}`, fase: run.phase, zona: run.zone }; }
      }
      if (run.phase === 'combat') return { combate: true, escenario: run.combat.stage, tipo: run.kind, paso: run.step, over: run.combat.over, zona: run.zone };
      if (run.phase === 'map') {
        if (run.zoneClear) { s.leaveNode(); return { paso: 'sale de la zona', zona: run.zone, mapa: !!document.querySelector('.map-environment') }; }
        const v = P.mapVote(run); if (v) s.act(v); else s.goNow();
        return { paso: `mapa ${run.step}`, fase: 'map', zona: run.zone, tema: document.querySelector('.map-environment')?.dataset.zone ?? null };
      }
      if (run.phase === 'event') {
        const ev2 = E2.activeEvent2(run);
        if (ev2 && !ev2.event.result) { const d = P.eventMove(run, me); if (d) { s.act(d); return { paso: `evento ${d.op}`, zona: run.zone }; } s.resolve(); return { paso: 'evento cerrar', zona: run.zone }; }
        if (!ev2 && run.event && !run.event.result) { s.act({ a: 'vote', idx: 0 }); s.resolve(); return { paso: 'evento voto', zona: run.zone }; }
        s.leaveNode(); return { paso: 'evento salir', zona: run.zone };
      }
      if (run.phase === 'shop' || run.phase === 'room') { s.leaveNode(); return { paso: `${run.phase} salir`, zona: run.zone }; }
      return { paso: `fase ${run.phase}`, zona: run.zone };
    });
    if (info.zona !== undefined && info.zona !== lastZone) {
      lastZone = info.zona;
      await page.waitForTimeout(1500); await page.mouse.move(5, 540);
      await page.screenshot({ path: `${out}/expedicion/zona${info.zona + 1}-entrada.png` });
      R.zonas.push({ zona: info.zona + 1, mapa: await page.evaluate(() => document.querySelector('.map-environment')?.dataset.zone ?? null) });
      console.log(`expedición: zona ${info.zona + 1}`);
    }
    if (info.fin) { R.fin = info.fin; break; }
    if (info.combate) {
      const key = `${info.zona}:${info.paso}:${info.tipo}`;
      if (lastCombat !== key) {
        lastCombat = key;
        await page.waitForTimeout(1200); await page.mouse.move(5, 540);
        await page.screenshot({ path: `${out}/expedicion/z${info.zona + 1}-${String(R.combates.length + 1).padStart(2, '0')}-${info.tipo}-${info.escenario}.png` });
        R.combates.push({ zona: info.zona + 1, paso: info.paso, tipo: info.tipo, escenario: info.escenario });
        console.log(`expedición: zona ${info.zona + 1} combate ${info.tipo} en ${info.escenario} (paso ${info.paso})`);
      }
      // recorrido, no balance: los enemigos quedan a 1 de vida (también los que entran después) y el combate se juega por
      // la interfaz con la política sencilla hasta su final
      const log = [];
      let fin;
      for (let k = 0; k < 12; k++) {
        await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); const c = ui.session.run.combat; if (c) for (const u of c.units) if (u.team === 'enemy' && u.hp > 1) u.hp = 1; });
        fin = await playCombat(page, log, 30);
        if (fin.over || fin.phase !== 'combat') break;
      }
      R.combates.at(-1).resultado = fin.over ?? fin.phase;
      R.combates.at(-1).acciones = log.length;
      await page.waitForTimeout(1500);
      continue;
    }
    R.pasos++;
    await page.waitForTimeout(450);
  }
  await page.screenshot({ path: `${out}/expedicion/final.png` });
  R.errores = errors;
  await ctx.close(); save();
}

async function partCoop07(browser) {
  const R = (report.coop = {});
  for (const zone of [1, 2, 3]) {
    const Z = (R[`zona${zone + 1}`] = {});
    const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
    const host = await ctx.newPage(), cli = await ctx.newPage(), errors = [];
    for (const p of [host, cli]) p.on('pageerror', (e) => errors.push(String(e)));
    await host.goto(`${url}?local&p=map07host${zone}`); await cli.goto(`${url}?local&p=map07cli${zone}`);
    for (const p of [host, cli]) { await p.waitForTimeout(2500); await p.click('[data-act="tutoskip"]').catch(() => {}); }
    const code = 'C' + Math.floor(Math.random() * 1e5);
    const ids = {};
    for (const [name, p, isHost] of [['host', host, true], ['cli', cli, false]]) {
      ids[name] = await p.evaluate(async ([code, isHost]) => {
        const { ui } = await import('/src/ui/ctx.ts'), { Session } = await import('/src/game/session.ts'), { joinRoom } = await import('/src/net/transport.ts');
        ui.session = new Session(await joinRoom(code, ui.myId, true), ui.myId, code, isHost, 'v'); ui.session.onChange = () => ui.rerender();
        return ui.myId;
      }, [code, isHost]);
    }
    await host.waitForTimeout(1500);
    await host.evaluate(async ([h, c, zone]) => {
      const { ui } = await import('/src/ui/ctx.ts'), R = await import('/src/game/run.ts'), E = await import('/src/core/combat/engine.ts');
      const run = R.newRun('COOP' + zone, 9 + zone, [{ owner: h, name: 'Anfitrión', cls: 'barbaro', routes: ['base'] }, { owner: c, name: 'Invitado', cls: 'arquero', routes: ['base'] }]);
      for (let k = 0; k < zone; k++) { run.zoneClear = true; R.advanceZone(run); }
      delete run.room; delete run.event; for (const x of run.heroes) { delete x.boonOffer; delete x.bossOffer; delete x.evoOffer; }
      run.kind = 'elite'; run.step = 2; run.combat = E.createCombat({ ...R.buildFight(run), deploy: true }).state; run.phase = 'combat';
      ui.session.resume(run); ui.rerender();
    }, [ids.host, ids.cli, zone]);
    await host.waitForTimeout(3000);
    const tactical = (p) => p.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); const c = ui.session?.run?.combat; return c ? JSON.stringify({ stage: c.stage, w: c.w, h: c.h, obstacles: [...c.obstacles].sort(), voids: [...(c.voids ?? [])].sort() }) : null; });
    const both = async () => [await state(host), await state(cli)];
    let [a, b] = await both();
    Z.mismaSala = { anfitrion: a.stage, invitado: b.stage, iguales: a.stage === b.stage && !!a.stage, invitadoEnEscenario: b.stagemode, mismaConfiguracionTactica: (await tactical(host)) === (await tactical(cli)) };
    await host.screenshot({ path: `${out}/coop/zona${zone + 1}-anfitrion.png` }); await cli.screenshot({ path: `${out}/coop/zona${zone + 1}-invitado.png` });
    for (const p of [host, cli]) await p.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); ui.session.act({ a: 'deployready' }); });
    await host.waitForTimeout(2000);
    Z.acciones = [];
    for (let i = 0; i < 60; i++) {
      [a] = await both();
      if (a.over || !a.cur) break;
      const turnOf = a.cur.owner === ids.cli ? cli : a.cur.owner === ids.host ? host : null;
      if (!turnOf) { await host.waitForTimeout(500); continue; }
      const act = await heroStep(turnOf);
      Z.acciones.push(`${turnOf === cli ? 'invitado' : 'anfitrión'}: ${act}`);
      await host.waitForTimeout(1100);
      if (Z.acciones.filter((x) => x.startsWith('invitado') && !x.endsWith('espera')).length >= 3) break;
    }
    [a, b] = await both();
    Z.sincronizado = { posiciones: JSON.stringify(a.units?.map((u) => [u.id, u.pos, u.hp])) === JSON.stringify(b.units?.map((u) => [u.id, u.pos, u.hp])), ronda: [a.round, b.round] };
    await cli.reload(); await cli.waitForTimeout(2500); await cli.click('[data-act="tutoskip"]').catch(() => {});
    await cli.evaluate(async (code) => {
      const { ui } = await import('/src/ui/ctx.ts'), { Session } = await import('/src/game/session.ts'), { joinRoom } = await import('/src/net/transport.ts');
      ui.session = new Session(await joinRoom(code, ui.myId, true), ui.myId, code, false, 'v'); ui.session.onChange = () => ui.rerender();
    }, code);
    await cli.waitForTimeout(4000);
    [a, b] = await both();
    Z.reconexion = { escenario: b.stage ?? null, iguales: a.stage === b.stage, posiciones: JSON.stringify(a.units?.map((u) => [u.id, u.pos])) === JSON.stringify(b.units?.map((u) => [u.id, u.pos])), mismaConfiguracionTactica: (await tactical(host)) === (await tactical(cli)) };
    await cli.screenshot({ path: `${out}/coop/zona${zone + 1}-invitado-reconectado.png` });
    Z.errores = errors;
    console.log(`coop zona ${zone + 1}: ${JSON.stringify(Z.mismaSala)} reconexión ${JSON.stringify(Z.reconexion)}`);
    await ctx.close(); save();
  }
}

(async () => {
  for (const d of ['mapas', 'salas', 'guardado', 'combate', 'expedicion', 'coop']) fs.mkdirSync(`${out}/${d}`, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const parts = { mapas: partMapas, salas: partSalas, guardado: partGuardado07, combate: partCombate, expedicion: partExpedicion07, coop: partCoop07 };
  for (const p of PARTS) { const t0 = Date.now(); try { await parts[p](browser); } catch (e) { report[`error_${p}`] = String(e.stack ?? e).slice(0, 600); console.error(p, e); } report[`duracion_${p}`] = Math.round((Date.now() - t0) / 1000); save(); }
  await browser.close();
  console.log('hecho');
})();
