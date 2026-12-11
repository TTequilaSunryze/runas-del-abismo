/* ART.HERO.01.2.A — validación de Varkhan (vistas por orientación y reposo sureste) en el juego real.
 *   node validar-art-hero-01-2a.cjs <url> <carpeta>
 * PARTES (variable de entorno, separadas por comas; por defecto todas):
 *  - orientaciones: las cuatro vistas en el tablero (orientación forzada en el dibujo) y movimiento real a las cuatro
 *                   casillas vecinas registrando la vista que se dibuja durante cada paso.
 *  - reposo:        grabación real del reposo sureste (capturas del lienzo con su hora) y medida de estabilidad de pies.
 *  - resoluciones:  1920×1080, 1600×900 y 1280×720 con el grupo de 4, más una sala de cada zona a 1920.
 *  - combate:       combate con clics/acciones reales (ataques, habilidades, daño recibido) hasta la victoria con FPS;
 *                   derrota a 1280; cadáver y caída.
 *  - guardado:      partida guardada en mitad de combate con el bárbaro que se reanuda (estado idéntico).
 *  - coop:          anfitrión (Varkhan) e invitado en dos pestañas: misma sala, acciones del invitado, sincronía.
 * Con ANTES=1 sólo hace capturas comparables (orientaciones, reposo y resoluciones) de la versión anterior.
 * Partidas locales: nada se envía a Supabase.
 */
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const [url, out] = process.argv.slice(2);
const BEFORE = process.env.ANTES === '1';
const PARTS = (process.env.PARTES ?? (BEFORE ? 'orientaciones,reposo,resoluciones' : 'orientaciones,reposo,resoluciones,combate,guardado,coop')).split(',');
const RES = [[1920, 1080], [1600, 900], [1280, 720]];
const GROUP4 = ['barbaro', 'arquero', 'acechador', 'pistolero'];
const ZONE_STAGES = ['osario', 'bosque_claro', 'ceniza_plaza', 'abismo_umbral'];
const DIRS = { se: 1, sw: 7, ne: 3, nw: 5 };
const report = {};
const save = () => fs.writeFileSync(`${out}/validacion.json`, JSON.stringify(report, null, 1));

async function open(browser, w, h, tag) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource|supabase|WebSocket/i.test(m.text())) errors.push(m.text()); });
  await page.goto(`${url}?local&p=hero012a${tag}&escenario=osario&grupo=barbaro`);
  await page.waitForTimeout(2500);
  await page.click('[data-act="tutoskip"]').catch(() => {});
  await page.waitForFunction(() => document.querySelector('#app.stagemode canvas#cv'), null, { timeout: 90000 });
  await page.waitForTimeout(800);
  return { ctx, page, errors };
}
async function lab(page, scene, heroes, extra = {}) {
  await page.evaluate(async ([scene, heroes, extra]) => {
    const { ui } = await import('/src/ui/ctx.ts');
    if (!ui.session) {
      const { Session } = await import('/src/game/session.ts'); const { joinRoom } = await import('/src/net/transport.ts');
      ui.session = new Session(await joinRoom('H12' + Math.floor(Math.random() * 1e6), ui.myId, true), ui.myId, 'H12', true, 'v');
      ui.session.onChange = () => ui.rerender();
    }
    ui.logOpen = false;
    ui.session.startTraining('Prueba', heroes[0], { heroes, level: 1, zone: 0, asc: 0, gear: -1, depth: 0, ...extra }, scene);
    ui.rerender();
  }, [scene, heroes, extra]);
  await page.waitForFunction(() => document.querySelector('#app.stagemode canvas#cv'), null, { timeout: 60000 });
  await page.waitForTimeout(1600);
}
async function resume(page, build) {
  await page.evaluate(async (src) => {
    const { ui } = await import('/src/ui/ctx.ts');
    if (!ui.session) {
      const { Session } = await import('/src/game/session.ts'); const { joinRoom } = await import('/src/net/transport.ts');
      ui.session = new Session(await joinRoom('H12' + Math.floor(Math.random() * 1e6), ui.myId, true), ui.myId, 'H12', true, 'v');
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
  return { phase: run.phase, round: c.round, over: c.over, stage: c.stage, deploy: !!c.deploy, cur: cur && { id: cur.id, kind: cur.kind, team: cur.team, ap: cur.ap, mp: cur.mp, pos: cur.pos, owner: cur.owner },
    units: c.units.map((u) => ({ id: u.id, kind: u.kind, team: u.team, hp: u.hp, maxHp: u.maxHp, pos: u.pos })) };
});
async function waitHeroTurn(page, ms = 40000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await state(page);
    if (!s.round || s.over || (s.cur && s.cur.team === 'hero' && !s.deploy)) return s;
    if (s.deploy) await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); ui.session.act({ a: 'deployready' }); });
    await page.waitForTimeout(350);
  }
  return state(page);
}
/** Caja de captura alrededor del bárbaro, proporcional a la casilla en pantalla (pies al 82 % del alto). */
async function heroBox(page) {
  const s = await state(page), b = s.units.find((u) => u.kind === 'barbaro' && u.team === 'hero');
  const p = await cellPoint(page, b.pos.x, b.pos.y), q = await cellPoint(page, b.pos.x + 1, b.pos.y);
  const tile = 2 * Math.hypot(q.x - p.x, q.y - p.y) / Math.SQRT2 * 1.0;
  const w = Math.round(tile * 2.4), h = Math.round(tile * 2.9);
  return { x: Math.max(0, Math.round(p.x - w / 2)), y: Math.max(0, Math.round(p.y - h * 0.82)), width: w, height: h, tile, id: b.id };
}
/** Fuerza la orientación del dibujo del bárbaro (sólo el dibujo: el estado del combate no cambia). */
const forceDir = (page, dir) => page.evaluate(async (dir) => {
  const { ui } = await import('/src/ui/ctx.ts'), b = ui.board;
  if (!b.__orig) { b.__orig = b.gridFacesLeft; b.gridFacesLeft = function (c, u, ...r) { if (window.__dir != null && u.kind === 'barbaro') { this.facing.set(u.id, window.__dir); return [4, 5, 6, 7].includes(window.__dir); } return b.__orig.call(this, c, u, ...r); }; }
  window.__dir = dir;
}, dir);
const startFrames = (page) => page.evaluate(() => { window.__gaps = []; let last = 0; const f = (t) => { if (!window.__gaps) return; if (last) window.__gaps.push(t - last); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
const stopFrames = (page) => page.evaluate(() => { const g = (window.__gaps ?? []).slice().sort((a, b) => a - b); window.__gaps = null; if (!g.length) return null; const avg = g.reduce((s, x) => s + x, 0) / g.length;
  return { fotogramas: g.length, fps: +(1000 / avg).toFixed(1), mediaMs: +avg.toFixed(1), p95Ms: +g[Math.floor(g.length * 0.95)].toFixed(1), maxMs: +g.at(-1).toFixed(1), sobre33ms: g.filter((x) => x > 33.4).length }; });

const heroStep = (page) => page.evaluate(async () => {
  const { ui } = await import('/src/ui/ctx.ts'), E = await import('/src/core/combat/engine.ts'), G = await import('/src/core/combat/grid.ts'), { SPELLS } = await import('/src/core/classes/spells.ts');
  const s = ui.session.run.combat, u = E.current(s);
  if (!u || u.team !== 'hero' || s.over) return 'espera';
  const spells = u.spells.map((sp) => SPELLS[sp.id]).filter(Boolean).sort((a, b) => b.ap - a.ap);
  const foes = s.units.filter((e) => e.team === 'enemy' && G.alive(e)).sort((a, b) => a.hp - b.hp);
  const self = spells.filter((d) => !d.dmg && d.range[1] === 0).find((d) => !E.castProblem(s, u, d, u.pos));
  const opt = spells.filter((d) => d.target === 'enemy' && d.dmg).flatMap((d) => (d.range[1] === 0 ? [{ d, at: u.pos }] : foes.map((f) => ({ d, at: f.pos })))).find(({ d, at }) => !E.castProblem(s, u, d, at));
  if (opt) { ui.session.act({ a: 'cast', spell: opt.d.id, at: opt.at }); return `cast ${opt.d.id}`; }
  const turnKey = u.id + ':' + s.round, done = ((window.__acts ??= {})[turnKey] = (window.__acts[turnKey] ?? 0) + 1);
  if (self && done < 3) { ui.session.act({ a: 'cast', spell: self.id, at: u.pos }); return `cast ${self.id}`; }
  if (done > 10) { ui.session.act({ a: 'end' }); return 'end'; }
  const goal = foes.sort((a, b) => G.dist(a.pos, u.pos) - G.dist(b.pos, u.pos))[0];
  if (u.mp > 0 && goal) {
    const reach = G.reachable(s, u.pos, u.mp);
    const best = [...reach.cost.keys()].filter((k) => !s.obstacles.includes(k)).map((k) => k.split(',').map(Number)).sort((a, b) => G.dist({ x: a[0], y: a[1] }, goal.pos) - G.dist({ x: b[0], y: b[1] }, goal.pos))[0];
    if (best && (best[0] !== u.pos.x || best[1] !== u.pos.y)) { ui.session.act({ a: 'move', to: { x: best[0], y: best[1] } }); return 'move'; }
  }
  ui.session.act({ a: 'end' }); return 'end';
});

// ---------------------------------------------------------------------------------------------------------------------
async function partOrientaciones(browser) {
  const R = (report.orientaciones = {});
  const { ctx, page, errors } = await open(browser, 1920, 1080, 'ori');
  await lab(page, { kind: 'stage', id: 'osario' }, ['barbaro']);
  await waitHeroTurn(page);
  const box = await heroBox(page);
  R.caja = box;
  for (const [name, dir] of Object.entries(DIRS)) {
    await forceDir(page, dir); await page.waitForTimeout(700); await page.mouse.move(5, 540);
    await page.screenshot({ path: `${out}/orientaciones/${name}.png`, clip: box });
  }
  await page.screenshot({ path: `${out}/orientaciones/tablero-ne.png` });
  await forceDir(page, null);
  if (!BEFORE) {
    // movimiento real: a cada casilla vecina libre y vuelta; se registra la vista dibujada durante el paso
    const moves = { se: [1, 0], sw: [0, 1], nw: [-1, 0], ne: [0, -1] };
    R.movimientoReal = {};
    for (const [name, [dx, dy]] of Object.entries(moves)) {
      await waitHeroTurn(page);
      const s = await state(page), me = s.units.find((u) => u.kind === 'barbaro');
      const to = { x: me.pos.x + dx, y: me.pos.y + dy };
      const ok = await page.evaluate(async ([to]) => { const { ui } = await import('/src/ui/ctx.ts'), G = await import('/src/core/combat/grid.ts'), E = await import('/src/core/combat/engine.ts');
        const c = ui.session.run.combat, u = E.current(c); const r = G.reachable(c, u.pos, u.mp); return r.cost.has(`${to.x},${to.y}`); }, [to]);
      if (!ok) { R.movimientoReal[name] = 'casilla no alcanzable'; continue; }
      await page.evaluate(async ([to]) => {
        const { ui } = await import('/src/ui/ctx.ts'), { viewFacing } = await import('/src/render/gridrig.ts');
        window.__seen = []; const id = ui.session.run.combat.units.find((u) => u.kind === 'barbaro').id;
        const t0 = performance.now(); const poll = () => { const d = ui.board.facing.get(id); window.__seen.push(d === undefined ? null : viewFacing(d)); if (performance.now() - t0 < 500) requestAnimationFrame(poll); };
        ui.session.act({ a: 'move', to }); requestAnimationFrame(poll);
      }, [to]);
      await page.waitForTimeout(170);
      const b2 = await heroBox(page);
      await page.screenshot({ path: `${out}/orientaciones/paso-${name}.png`, clip: { ...b2, y: b2.y - 20, height: b2.height + 40, x: b2.x - 40, width: b2.width + 80 } });
      await page.waitForTimeout(700);
      const seen = await page.evaluate(() => window.__seen);
      R.movimientoReal[name] = { vistas: [...new Set(seen.filter(Boolean))], esperada: name, correcta: seen.filter(Boolean).slice(1, 8).every((v) => v === name) };
      await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); const E = await import('/src/core/combat/engine.ts'); const c = ui.session.run.combat; const u = E.current(c); if (u.mp < 2) ui.session.act({ a: 'end' }); });
    }
  }
  R.errores = errors;
  await ctx.close(); save();
}

async function partReposo(browser) {
  const R = (report.reposo = {});
  const { ctx, page, errors } = await open(browser, 1920, 1080, 'rep');
  await lab(page, { kind: 'stage', id: 'osario' }, ['barbaro']);
  await waitHeroTurn(page);
  await forceDir(page, 1);
  await page.mouse.move(5, 540);
  const box = await heroBox(page);
  await page.waitForTimeout(600);
  const t0 = Date.now(), shots = [];
  while (Date.now() - t0 < 4300) {
    const t = Date.now() - t0, f = `${out}/reposo/f${String(shots.length).padStart(3, '0')}.png`;
    await page.screenshot({ path: f, clip: box });
    shots.push({ t, f });
  }
  R.capturas = shots.length; R.caja = box; R.tiempos = shots.map((s) => s.t);
  fs.writeFileSync(`${out}/reposo/tiempos.json`, JSON.stringify(shots));
  R.errores = errors;
  await ctx.close(); save();
}

async function partResoluciones(browser) {
  const R = (report.resoluciones = {});
  for (const [w, h] of RES) {
    const { ctx, page, errors } = await open(browser, w, h, `res${w}`);
    await lab(page, { kind: 'stage', id: 'osario' }, GROUP4);
    await waitHeroTurn(page);
    await page.mouse.move(5, h / 2); await page.waitForTimeout(500);
    await page.screenshot({ path: `${out}/resoluciones/osario-${w}x${h}.png` });
    const box = await heroBox(page);
    await page.screenshot({ path: `${out}/resoluciones/varkhan-${w}x${h}.png`, clip: box });
    // altura de Varkhan en pantalla frente a la casilla (píxeles CSS)
    R[`${w}x${h}`] = { casillaPx: +box.tile.toFixed(1), errores: errors };
    // una sala de cada zona con Varkhan solo (legible frente al escenario; el grupo de 4 ya se captura en el osario)
    if (w === 1920) for (const id of ZONE_STAGES) {
      await lab(page, { kind: 'stage', id }, ['barbaro']);
      await waitHeroTurn(page);
      await page.mouse.move(5, h / 2); await page.waitForTimeout(600);
      await page.screenshot({ path: `${out}/resoluciones/zona-${id}-${w}x${h}.png` });
      const b2 = await heroBox(page);
      await page.screenshot({ path: `${out}/resoluciones/zona-${id}-varkhan.png`, clip: b2 });
    }
    if (w === 1920 && !BEFORE) { await startFrames(page); await page.waitForTimeout(5000); R.rendimientoReposo = await stopFrames(page); }
    if (w === 1920 && BEFORE) { await startFrames(page); await page.waitForTimeout(5000); R.rendimientoReposoAntes = await stopFrames(page); }
    await ctx.close(); save();
  }
}

async function partCombate(browser) {
  const R = (report.combate = {});
  // victoria a 1920 con FPS; capturas de acción y de daño recibido
  {
    const { ctx, page, errors } = await open(browser, 1920, 1080, 'comb');
    await lab(page, { kind: 'stage', id: 'osario' }, ['barbaro', 'arquero']);
    await startFrames(page);
    const log = [], shots = { ataque: 0, dano: 0 }, captured = new Set();
    let hpPrev = null;
    for (let i = 0; i < 260; i++) {
      const s = await waitHeroTurn(page);
      if (!s.round || s.over) break;
      const me = s.units.find((u) => u.kind === 'barbaro');
      if (hpPrev !== null && me.hp < hpPrev && shots.dano < 2) { shots.dano++; }
      hpPrev = me.hp;
      const isMe = s.cur.kind === 'barbaro';
      const act = await heroStep(page);
      log.push(`${s.cur.kind}: ${act}`);
      if (isMe && act.startsWith('cast') && !captured.has(act) && shots.ataque < 4) {
        captured.add(act);
        await page.waitForTimeout(260);
        const b = await heroBox(page);
        await page.screenshot({ path: `${out}/combate/accion-${++shots.ataque}-${act.split(' ')[1]}.png`, clip: { x: Math.max(0, b.x - b.width / 2), y: Math.max(0, b.y - 20), width: b.width * 2, height: b.height + 40 } });
      }
      if (i === 40) { R.rendimiento = await stopFrames(page); }
      await page.waitForTimeout(act === 'end' ? 250 : 1000);
    }
    // daño recibido: un golpe enemigo real sobre Varkhan, capturado en el momento del impacto
    R.rendimiento ??= await stopFrames(page);
    const fin = await state(page);
    R.victoria = { resultado: fin.over, ronda: fin.round, acciones: log.length, accionesVarkhan: log.filter((l) => l.startsWith('barbaro')).slice(0, 30), panel: await page.evaluate(() => document.querySelector('#stageend h2')?.textContent ?? null) };
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/combate/victoria-1920.png` });
    R.erroresVictoria = errors;
    await ctx.close(); save();
  }
  // reacción al daño: se aplica daño por el motor (hurt) a Varkhan y se captura el retroceso/destello
  {
    const { ctx, page, errors } = await open(browser, 1920, 1080, 'dano');
    await lab(page, { kind: 'stage', id: 'osario' }, ['barbaro']);
    await waitHeroTurn(page);
    // sólo para la prueba: dos enemigos se colocan junto a Varkhan para que le golpeen en su turno
    await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); const c = ui.session.run.combat, b = c.units.find((u) => u.kind === 'barbaro');
      const free = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([dx, dy]) => ({ x: b.pos.x + dx, y: b.pos.y + dy })).filter((p) => p.x >= 0 && p.y >= 0 && p.x < c.w && p.y < c.h && !c.obstacles.includes(`${p.x},${p.y}`) && !c.units.some((u) => u.hp > 0 && u.pos.x === p.x && u.pos.y === p.y));
      c.units.filter((u) => u.team === 'enemy' && u.hp > 0).slice(0, 2).forEach((u, i) => { if (free[i]) u.pos = free[i]; }); ui.rerender(); });
    await page.waitForTimeout(600);
    const box = await heroBox(page);
    // el turno pasa a los enemigos: sus golpes reales disparan la reacción; se graban capturas durante su turno
    await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); ui.session.act({ a: 'end' }); });
    const t0 = Date.now(); let k = 0, hp0 = (await state(page)).units.find((u) => u.kind === 'barbaro').hp, hit = null;
    while (Date.now() - t0 < 9000 && k < 80) {
      await page.screenshot({ path: `${out}/combate/dano-${String(k++).padStart(2, '0')}.png`, clip: { ...box, x: box.x - 30, width: box.width + 60 } });
      const hp = (await state(page)).units.find((u) => u.kind === 'barbaro').hp;
      if (hp < hp0 && hit === null) hit = k; hp0 = hp;
    }
    R.danoRecibido = { capturas: k, primerGolpeEnCaptura: hit, errores: errors };
    await ctx.close(); save();
  }
  // derrota a 1280 y cadáver
  {
    const { ctx, page, errors } = await open(browser, 1280, 720, 'derrota');
    await lab(page, { kind: 'stage', id: 'osario' }, ['barbaro']);
    await waitHeroTurn(page);
    await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); for (const u of ui.session.run.combat.units) if (u.team === 'hero') u.hp = 1; ui.rerender(); });
    let fin;
    for (let i = 0; i < 40; i++) { fin = await waitHeroTurn(page); if (fin.over) break; await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); ui.session.act({ a: 'end' }); }); await page.waitForTimeout(300); }
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${out}/combate/derrota-1280.png` });
    R.derrota = { resultado: fin.over, panel: await page.evaluate(() => document.querySelector('#stageend h2')?.textContent ?? null), errores: errors };
    await ctx.close(); save();
  }
}

async function partGuardado(browser) {
  const R = (report.guardado = {});
  const { ctx, page, errors } = await open(browser, 1920, 1080, 'guard');
  // partida creada con el esquema actual (idéntico al anterior: esta fase no cambia guardados) a mitad de combate
  await resume(page, `const run = R.newRun('H12SAVE', 31, [{ owner: me, name: 'Yo', cls: 'barbaro', routes: ['base'] }, { owner: me, name: 'Bru', cls: 'arquero', routes: ['base'] }]);
    delete run.room; delete run.event; for (const h of run.heroes) { delete h.boonOffer; delete h.bossOffer; delete h.evoOffer; }
    run.kind = 'combat'; run.step = 2; run.combat = E.createCombat({ ...R.buildFight(run), deploy: false }).state; run.phase = 'combat';
    window.__antes = JSON.stringify(run); return JSON.parse(JSON.stringify(run));`);
  await waitHeroTurn(page);
  R.reanudada = await page.evaluate(async () => {
    const { ui } = await import('/src/ui/ctx.ts'), { CLASSES } = await import('/src/core/classes/classes.ts');
    // guardar (copia JSON, como el almacenamiento) y cargar en mitad del combate: el estado debe ser idéntico
    const run = ui.session.run, saved = JSON.stringify(run), first = JSON.parse(window.__antes);
    ui.session.resume(JSON.parse(saved)); ui.rerender();
    return { clsGuardada: first.heroes[0].cls, nombreVisible: CLASSES[first.heroes[0].cls].name, sobrenombre: CLASSES[first.heroes[0].cls].epithet,
      mismoEstado: JSON.stringify(ui.session.run) === saved, nombresDeHeroeIntactos: ui.session.run.heroes.map((h) => h.name).join(',') === first.heroes.map((h) => h.name).join(',') };
  });
  await page.waitForTimeout(1200); await page.mouse.move(5, 540);
  await page.screenshot({ path: `${out}/guardado/reanudada.png` });
  R.errores = errors;
  await ctx.close(); save();
}

async function partCoop(browser) {
  const R = (report.coop = {});
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const host = await ctx.newPage(), cli = await ctx.newPage(), errors = [];
  for (const p of [host, cli]) p.on('pageerror', (e) => errors.push(String(e)));
  await host.goto(`${url}?local&p=h12host`); await cli.goto(`${url}?local&p=h12cli`);
  for (const p of [host, cli]) { await p.waitForTimeout(2500); await p.click('[data-act="tutoskip"]').catch(() => {}); }
  const code = 'C' + Math.floor(Math.random() * 1e5), ids = {};
  for (const [name, p, isHost] of [['host', host, true], ['cli', cli, false]]) {
    ids[name] = await p.evaluate(async ([code, isHost]) => {
      const { ui } = await import('/src/ui/ctx.ts'), { Session } = await import('/src/game/session.ts'), { joinRoom } = await import('/src/net/transport.ts');
      ui.session = new Session(await joinRoom(code, ui.myId, true), ui.myId, code, isHost, 'v'); ui.session.onChange = () => ui.rerender();
      return ui.myId;
    }, [code, isHost]);
  }
  await host.waitForTimeout(1500);
  await host.evaluate(async ([h, c]) => {
    const { ui } = await import('/src/ui/ctx.ts'), R = await import('/src/game/run.ts'), E = await import('/src/core/combat/engine.ts');
    const run = R.newRun('COOPH12', 12, [{ owner: h, name: 'Anfitrión', cls: 'barbaro', routes: ['base'] }, { owner: c, name: 'Invitado', cls: 'barbaro', routes: ['base'] }]);
    delete run.room; delete run.event; for (const x of run.heroes) { delete x.boonOffer; delete x.bossOffer; delete x.evoOffer; }
    run.kind = 'combat'; run.step = 2; run.combat = E.createCombat({ ...R.buildFight(run), deploy: true }).state; run.phase = 'combat';
    // sólo para la prueba: enemigos resistentes, para que el combate dure lo bastante (ninguna regla del juego cambia)
    for (const u of run.combat.units) if (u.team === 'enemy') { u.maxHp *= 6; u.hp = u.maxHp; }
    ui.session.resume(run); ui.rerender();
  }, [ids.host, ids.cli]);
  await host.waitForTimeout(3000);
  for (const p of [host, cli]) await p.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); ui.session.act({ a: 'deployready' }); });
  await host.waitForTimeout(2000);
  R.acciones = [];
  for (let i = 0; i < 60; i++) {
    const a = await state(host);
    if (a.over || !a.cur) break;
    const turnOf = a.cur.owner === ids.cli ? cli : a.cur.owner === ids.host ? host : null;
    if (!turnOf) { await host.waitForTimeout(500); continue; }
    const act = await heroStep(turnOf);
    R.acciones.push(`${turnOf === cli ? 'invitado' : 'anfitrión'}: ${act}`);
    await host.waitForTimeout(1100);
    if (R.acciones.length === 3) { await host.bringToFront(); await host.screenshot({ path: `${out}/coop/anfitrion-combate.png` }); await cli.bringToFront(); await cli.screenshot({ path: `${out}/coop/invitado-combate.png` }); }
    if (R.acciones.filter((x) => x.startsWith('invitado') && !x.endsWith('espera')).length >= 4) break;
  }
  const [a, b] = [await state(host), await state(cli)];
  R.sincronizado = JSON.stringify(a.units?.map((u) => [u.id, u.pos, u.hp])) === JSON.stringify(b.units?.map((u) => [u.id, u.pos, u.hp]));
  R.dosVarkhan = a.units?.filter((u) => u.kind === 'barbaro').length;
  await host.mouse.move(5, 450); await cli.mouse.move(5, 450); await host.waitForTimeout(500);
  await host.screenshot({ path: `${out}/coop/anfitrion.png` }); await cli.screenshot({ path: `${out}/coop/invitado.png` });
  R.errores = errors;
  await ctx.close(); save();
}

(async () => {
  for (const d of ['orientaciones', 'reposo', 'resoluciones', 'combate', 'guardado', 'coop']) fs.mkdirSync(`${out}/${d}`, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const parts = { orientaciones: partOrientaciones, reposo: partReposo, resoluciones: partResoluciones, combate: partCombate, guardado: partGuardado, coop: partCoop };
  for (const p of PARTS) { const t0 = Date.now(); try { await parts[p](browser); } catch (e) { report[`error_${p}`] = String(e.stack ?? e).slice(0, 600); console.error(p, e); } report[`duracion_${p}`] = Math.round((Date.now() - t0) / 1000); save(); console.log('parte', p, 'hecha'); }
  await browser.close();
  console.log('hecho');
})();
