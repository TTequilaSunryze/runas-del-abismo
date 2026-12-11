/* ART.MAP.POC.04 — validación de la integración definitiva de los escenarios y del HUD ART.UI.09.
 *   node validar-art-map-poc-04.cjs <url> <carpeta>
 * PARTES (variable de entorno, separadas por comas; por defecto todas):
 *  - salas:      las cinco salas a 1920×1080, 1600×900 y 1280×720 con el grupo de 4: superficie (casillas pisables), ninguna
 *                casilla bajo el HUD (elementFromPoint en el centro de cada casilla), correspondencia ratón↔casilla, capturas.
 *  - heroes:     los ocho héroes en las tres resoluciones (recurso de clase compacto, sin invadir la superficie).
 *  - modos:      normal, élite, jefe (laboratorio con el encuentro real), sala creada, arena, reto diario, acontecimiento
 *                y emboscada; todos con escenario; grupos de 1 a 4.
 *  - guardado:   una partida guardada con un combate del tablero clásico se carga y migra a un escenario; guardar y cargar
 *                a mitad de combate conserva el escenario.
 *  - combate:    combate completo con clics reales (movimiento, hechizo, fin de turno) hasta la victoria a 1920, derrota a
 *                1280, «Repetir», cambio de resolución en caliente y rendimiento (FPS) en cada sala.
 *  - expedicion: expedición real de la Zona 1 de principio a fin (1 jugador), jugada por la interfaz (Session.act).
 *  - coop:       dos pestañas (BroadcastChannel): misma sala en las dos, acciones del invitado, reconexión.
 * Partidas locales (laboratorio o expediciones en una sala local): nada se envía a Supabase.
 */
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const [url, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const PARTS = (process.env.PARTES ?? 'salas,heroes,modos,guardado,combate,expedicion,coop').split(',');
const RES = [[1920, 1080], [1600, 900], [1280, 720]];
const IDS = ['osario', 'capilla', 'cripta', 'mazmorras', 'santuario'];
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
  await page.goto(`${url}?local&p=poc04${tag}&escenario=osario&grupo=barbaro${query}`);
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
      ui.session = new Session(await joinRoom('P04' + Math.floor(Math.random() * 1e6), ui.myId, true), ui.myId, 'P04', true, 'v');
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
      ui.session = new Session(await joinRoom('P04' + Math.floor(Math.random() * 1e6), ui.myId, true), ui.myId, 'P04', true, 'v');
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

async function partHeroes(browser) {
  const R = (report.heroes = {});
  for (const [w, h] of RES) {
    const { ctx, page, errors } = await open(browser, w, h, `heroes${w}`);
    for (const cls of HEROES) {
      await lab(page, { kind: 'stage', id: 'osario' }, [cls]);
      await waitHeroTurn(page, 8000);
      await page.mouse.move(5, h / 2); await page.waitForTimeout(400);
      await page.screenshot({ path: `${out}/heroes/${cls}-${w}x${h}.png` });
      const boxes = await hudBoxes(page);
      // el recurso compacto se despliega al pasar el ratón
      const cls0 = boxes['.h8-class'];
      let desplegado = null;
      if (cls0) {
        await page.mouse.move(cls0.left + cls0.w / 2, cls0.top + Math.min(cls0.h, 30) / 2 + 4); await page.waitForTimeout(350);
        desplegado = await page.evaluate(() => { const e = document.querySelector('.h8-class'), b = e.getBoundingClientRect(); return { alto: Math.round(innerHeight - b.top), h: Math.round(b.height), contenido: e.scrollHeight, recortado: e.scrollHeight > e.clientHeight + 1 }; });
        if (w === 1280) await page.screenshot({ path: `${out}/heroes/${cls}-${w}x${h}-recurso-desplegado.png`, clip: { x: w * 0.5, y: h * 0.3, width: w * 0.5, height: h * 0.7 } });
        await page.mouse.move(5, h / 2); await page.waitForTimeout(250);
      }
      const compact = await page.evaluate(() => { const e = document.querySelector('.h8-class'); return e ? { contenido: e.scrollHeight, visible: e.clientHeight } : null; });
      (R[cls] ??= {})[`${w}x${h}`] = { hud: boxes, recurso: compact, recursoDesplegado: desplegado, nombre: await page.evaluate(() => document.querySelector('.h8-name')?.textContent) };
    }
    R[`errores${w}`] = errors;
    await ctx.close(); save();
  }
}

async function partModos(browser) {
  const R = (report.modos = {});
  const { ctx, page, errors } = await open(browser, 1920, 1080, 'modos');
  const shot = async (name) => { await page.mouse.move(5, 540); await page.waitForTimeout(500); await page.screenshot({ path: `${out}/modos/${name}.png` }); };
  // encuentros reales del laboratorio (buildFight): normal, élite y jefe; grupos de 1 a 4
  for (const [n, group] of [[1, ['barbaro']], [2, ['arquero', 'zorro']], [3, ['acechador', 'pistolero', 'esferas']], [4, ['carcelero', 'arquitecto', 'barbaro', 'arquero']]]) {
    for (const fight of ['combat', 'elite', 'boss']) {
      await lab(page, { kind: 'fight', fight }, group);
      const s = await state(page);
      R[`${fight}-${n}j`] = { escenario: s.stage, stagemode: s.stagemode, enemigos: s.units.filter((u) => u.team === 'enemy').length, heroes: s.units.filter((u) => u.team === 'hero').length };
      if (n === 4 || fight === 'boss') await shot(`${fight}-${n}j`);
    }
  }
  // sala creada (las del juego), con el plano del editor trasladado al escenario
  // el juego no trae salas creadas publicadas: se cargan dos como las del creador (forma propia de 8 × 5 y 12 × 7)
  const rooms = await page.evaluate(async () => {
    const R = await import('/src/game/run.ts'), S = await import('/src/game/salas.ts');
    const a = S.newRoom(0); a.id = 'val-a'; a.name = 'Sala creada de prueba'; a.w = 8; a.h = 5; a.cells = { '7,0': 'void', '4,2': 'brazier', '3,1': 'wall', '5,3': 'trap' };
    a.starts = [{ x: 0, y: 1 }, { x: 0, y: 3 }]; a.enemies = [{ kind: 'esqueleto', x: 6, y: 2 }, { kind: 'arquero', x: 6, y: 1, wave: 3 }];
    const b = S.newRoom(0); b.id = 'val-b'; b.name = 'Sala de élite creada'; b.kind = 'elite'; b.w = 12; b.h = 7; b.cells = { '6,3': 'wall', '2,5': 'puddle' };
    b.starts = [{ x: 0, y: 2 }, { x: 0, y: 4 }]; b.enemies = [{ kind: 'esqueleto', x: 10, y: 3 }, { kind: 'esqueleto', x: 10, y: 5 }, { kind: 'limo', x: 9, y: 1 }]; b.goal = { kind: 'survive', rounds: 4 };
    R.setRoomSource(() => [a, b]);
    return R.allRooms().map((r) => ({ id: r.id, name: r.name, kind: r.kind }));
  });
  R.salasCreadas = [];
  for (const r of rooms.slice(0, 4)) {
    await lab(page, { kind: 'room', id: r.id }, ['barbaro', 'arquero']);
    const s = await state(page);
    R.salasCreadas.push({ sala: r.name, tipo: r.kind, escenario: s.stage, enemigos: s.units.filter((u) => u.team === 'enemy').length });
  }
  await shot('sala-creada');
  // muñeco de prueba (laboratorio por defecto)
  await lab(page, { kind: 'dummies' }, ['barbaro']);
  R.laboratorio = { escenario: (await state(page)).stage };
  await shot('laboratorio-muneco');
  // arena, reto diario, acontecimiento con combate y emboscada: partidas reales reanudadas por el anfitrión
  const builds = {
    arena: `const src = R.newRun('A', 4, [{ owner: me, name: 'Ana', cls: 'guerrero', routes: ['baluarte'] }, { owner: 'b', name: 'Leo', cls: 'mago', routes: ['fuego'] }, { owner: 'c', name: 'Sara', cls: 'arquero', routes: ['francotirador'] }]);
      const team = src.heroes.map((h) => R.championOf(src, h)); return R.newArena('ARENA', 7, { owner: me, name: 'Yo', team }, { owner: null, name: 'IA', team });`,
    diario: `const run = R.newRun('DIA', 1, [{ owner: me, name: 'Yo', cls: 'barbaro', routes: ['base'] }], { daily: '2026-12-08' }); run.kind = 'combat'; run.combat = E.createCombat({ ...R.buildFight(run), deploy: true }).state; run.phase = 'combat'; return run;`,
    emboscada: `const run = R.newRun('EMB', 3, [{ owner: me, name: 'Yo', cls: 'pistolero', routes: ['base'] }]); run.kind = 'combat'; run.ambush = true; run.combat = E.createCombat({ ...R.buildFight(run), deploy: true }).state; run.phase = 'combat'; return run;`,
    acontecimiento: `const run = R.newRun('EVF', 5, [{ owner: me, name: 'Yo', cls: 'arquitecto', routes: ['base'] }]);
      run.eventFight = { wave: 0, owners: [me], spec: { kind: 'elite', extra: 1, boss: 'comandante', rewards: {} } }; run.kind = 'elite'; run.combat = E.createCombat({ ...R.buildFight(run), deploy: true }).state; run.phase = 'combat'; return run;`,
    zona3: `const run = R.newRun('Z3', 8, [{ owner: me, name: 'Yo', cls: 'esferas', routes: ['base'] }]); run.zone = 2; run.kind = 'boss'; run.combat = E.createCombat({ ...R.buildFight(run), deploy: true }).state; run.phase = 'combat'; return run;`,
  };
  for (const [name, src] of Object.entries(builds)) {
    try {
      await resume(page, src);
      const s = await state(page);
      R[name] = { escenario: s.stage, stagemode: s.stagemode, unidades: s.units?.length };
      await shot(name);
    } catch (e) { R[name] = { error: String(e).slice(0, 300) }; }
  }
  R.errores = errors;
  await ctx.close(); save();
}

async function partGuardado(browser) {
  const R = (report.guardado = {});
  const { ctx, page, errors } = await open(browser, 1920, 1080, 'guardado');
  // partida guardada antes de POC.04: combate en el tablero clásico (sin escenario), a mitad de la ronda 3
  await resume(page, `const run = R.newRun('OLD', 21, [{ owner: me, name: 'Yo', cls: 'barbaro', routes: ['base'] }, { owner: me, name: 'Bru', cls: 'arquero', routes: ['base'] }]);
    run.kind = 'combat';
    const units = R.buildFight(run).units.map((u, i) => ({ ...u, pos: { x: u.team === 'hero' ? 1 : 11, y: (i * 2) % 8 } }));
    const c = E.createCombat({ seed: 77, w: 14, h: 8, obstacles: [{ x: 6, y: 3 }, { x: 6, y: 4 }], braziers: [{ x: 8, y: 2 }], abyss: [{ x: 9, y: 6 }], traps: [{ x: 4, y: 1 }], units }).state;
    delete c.stage; c.round = 3; c.units[0].hp = Math.round(c.units[0].maxHp / 2);
    run.combat = c; run.phase = 'combat';
    window.__antes = JSON.parse(JSON.stringify(c));
    // así llega del almacenamiento: JSON
    return JSON.parse(JSON.stringify(run));`);
  const s = await state(page);
  R.migracion = await page.evaluate(async () => {
    const { ui } = await import('/src/ui/ctx.ts'), a = window.__antes, c = ui.session.run.combat;
    return { escenario: c.stage, ronda: [a.round, c.round], turno: [a.turn, c.turn], azar: [a.rng, c.rng], vidas: a.units.map((u) => u.hp).join(',') === c.units.map((u) => u.hp).join(','),
      orden: a.order.join(',') === c.order.join(','), braseros: c.braziers.length, abismos: c.abyss.length, tamano: `${a.w}×${a.h} → ${c.w}×${c.h}` };
  });
  R.migracion.stagemode = s.stagemode;
  await page.mouse.move(5, 540); await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/guardado/partida-antigua-migrada.png` });
  // guardar y cargar a mitad de combate (como al recargar la página): mismo escenario y mismo estado
  R.recarga = await page.evaluate(async () => {
    const { ui } = await import('/src/ui/ctx.ts'), before = JSON.stringify(ui.session.run.combat);
    const copy = JSON.parse(JSON.stringify(ui.session.run));
    ui.session.resume(copy); ui.rerender();
    return { mismoEstado: JSON.stringify(ui.session.run.combat) === before, escenario: ui.session.run.combat.stage };
  });
  await page.waitForTimeout(900);
  // jugar la partida migrada hasta el final
  const log = [];
  const fin = await playCombat(page, log, 900);
  R.migradaSeJuega = { resultado: fin.over ?? fin.phase, acciones: log.length };
  await page.screenshot({ path: `${out}/guardado/partida-antigua-final.png` });
  R.errores = errors;
  await ctx.close(); save();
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
      const fin = big ? await playCombat(page, log) : await (async () => { for (let i = 0; i < 60; i++) { const st = await waitHeroTurn(page); if (st.over) return st; await page.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); ui.session.act({ a: 'end' }); }); await page.waitForTimeout(350); } return state(page); })();
      await page.waitForTimeout(1500);
      r.fin = { resultado: fin.over, ronda: fin.round, acciones: log.length, panel: await page.evaluate(() => document.querySelector('#stageend h2')?.textContent ?? null) };
      await page.screenshot({ path: `${out}/combate/${id}-${w}-final.png` });
      if (big) r.rendimiento = await stopFrames(page);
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

/** Expedición real de la Zona 1 por la interfaz: la misma política que tests/zona1Policy.ts. */
async function partExpedicion(browser) {
  report.expediciones = [];
  for (const pair of (process.env.EXPEDICIONES ?? 'barbaro:18').split(',')) {
  const [CLS, SEEDS] = pair.split(':'), SEED = Number(SEEDS);
  const R = { clase: CLS, semilla: SEED, combates: [], pasos: [] };
  report.expediciones.push(R);
  const { ctx, page, errors } = await open(browser, 1920, 1080, 'expedicion');
  await resume(page, `return R.newRun('Z1WEB', ${SEED}, [{ owner: me, name: 'Validación', cls: '${CLS}', routes: ['base'] }]);`);
  let lastCombat = null;
  for (let n = 0; n < 1500; n++) {
    const info = await page.evaluate(async () => {
      const { ui } = await import('/src/ui/ctx.ts'), P = await import('/tests/zona1Policy.ts'), R = await import('/src/game/run.ts'), E2 = await import('/src/game/events2.ts');
      const s = ui.session, run = s.run, me = ui.myId;
      if (!run) return { fin: 'sin partida' };
      if (run.phase === 'won' || run.phase === 'lost' || run.zone > 0) return { fin: run.phase === 'lost' ? 'derrota' : `zona ${run.zone + 1}`, zona: run.zone };
      const h = run.heroes.find((x) => x.owner === me);
      if (run.phase !== 'combat') {
        const a = P.nextMeta(run, h, (x) => R.metaAction(JSON.parse(JSON.stringify(run)), me, x) === null);
        if (a) { s.act(a); return { paso: `elige ${a.a}`, fase: run.phase }; }
      }
      if (run.phase === 'combat') return { combate: true, escenario: run.combat.stage, tipo: run.kind, paso: run.step, over: run.combat.over };
      if (run.phase === 'map') {
        if (run.zoneClear) { s.leaveNode(); return { paso: 'sale de la zona' }; }
        const v = P.mapVote(run); if (v) s.act(v); else s.goNow();
        return { paso: `mapa ${run.step}`, fase: 'map' };
      }
      if (run.phase === 'event') {
        const ev2 = E2.activeEvent2(run);
        if (ev2 && !ev2.event.result) { const d = P.eventMove(run, me); if (d) { s.act(d); return { paso: `evento ${d.op}` }; } s.resolve(); return { paso: 'evento cerrar' }; }
        if (!ev2 && run.event && !run.event.result) { s.act({ a: 'vote', idx: 0 }); s.resolve(); return { paso: 'evento voto' }; }
        s.leaveNode(); return { paso: 'evento salir' };
      }
      if (run.phase === 'shop' || run.phase === 'room') { s.leaveNode(); return { paso: `${run.phase} salir` }; }
      return { paso: `fase ${run.phase}` };
    });
    if (info.fin) { R.fin = info.fin; break; }
    if (info.combate) {
      const key = `${info.paso}:${info.tipo}`;
      if (lastCombat !== key) {
        lastCombat = key;
        await page.waitForTimeout(1200); await page.mouse.move(5, 540);
        await page.screenshot({ path: `${out}/expedicion/${CLS}-${SEED}-${String(R.combates.length + 1).padStart(2, '0')}-${info.tipo}-${info.escenario}.png` });
        R.combates.push({ paso: info.paso, tipo: info.tipo, escenario: info.escenario });
        console.log(`expedición: combate ${info.tipo} en ${info.escenario} (paso ${info.paso})`);
      }
      const log = [];
      const fin = await playCombat(page, log, 500);
      R.combates.at(-1).resultado = fin.over ?? fin.phase;
      R.combates.at(-1).acciones = log.length;
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${out}/expedicion/${CLS}-${SEED}-${String(R.combates.length).padStart(2, '0')}-fin.png` });
      continue;
    }
    R.pasos.push(info.paso);
    await page.waitForTimeout(500);
  }
  await page.screenshot({ path: `${out}/expedicion/${CLS}-${SEED}-99-final.png` });
  R.errores = errors;
  await ctx.close(); save();
  if (R.fin !== 'derrota') break;
  }
}

async function partCoop(browser) {
  const R = (report.coop = {});
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const host = await ctx.newPage(), cli = await ctx.newPage(), errors = [];
  for (const p of [host, cli]) p.on('pageerror', (e) => errors.push(String(e)));
  await host.goto(`${url}?local&p=poc04host`); await cli.goto(`${url}?local&p=poc04cli`);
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
  await host.evaluate(async ([h, c]) => {
    const { ui } = await import('/src/ui/ctx.ts'), R = await import('/src/game/run.ts'), E = await import('/src/core/combat/engine.ts');
    const run = R.newRun('COOP', 9, [{ owner: h, name: 'Anfitrión', cls: 'barbaro', routes: ['base'] }, { owner: c, name: 'Invitado', cls: 'arquero', routes: ['base'] }]);
    run.kind = 'elite'; run.combat = E.createCombat({ ...R.buildFight(run), deploy: true }).state; run.phase = 'combat';
    ui.session.resume(run); ui.rerender();
  }, [ids.host, ids.cli]);
  await host.waitForTimeout(3000);
  const both = async () => [await state(host), await state(cli)];
  let [a, b] = await both();
  R.mismaSala = { anfitrion: a.stage, invitado: b.stage, iguales: a.stage === b.stage && !!a.stage, invitadoEnEscenario: b.stagemode };
  await host.screenshot({ path: `${out}/coop/anfitrion.png` }); await cli.screenshot({ path: `${out}/coop/invitado.png` });
  // colocación: los dos pulsan «Listo»
  for (const p of [host, cli]) await p.evaluate(async () => { const { ui } = await import('/src/ui/ctx.ts'); ui.session.act({ a: 'deployready' }); });
  await host.waitForTimeout(2000);
  // turnos: cada uno juega el suyo hasta que el invitado haya actuado
  R.acciones = [];
  for (let i = 0; i < 60; i++) {
    [a] = await both();
    if (a.over || !a.cur) break;
    const turnOf = a.cur.owner === ids.cli ? cli : a.cur.owner === ids.host ? host : null;
    if (!turnOf) { await host.waitForTimeout(500); continue; }
    const act = await heroStep(turnOf);
    R.acciones.push(`${turnOf === cli ? 'invitado' : 'anfitrión'}: ${act}`);
    await host.waitForTimeout(1100);
    if (R.acciones.filter((x) => x.startsWith('invitado') && !x.endsWith('espera')).length >= 3) break;
  }
  R.faseTrasAcciones = [(await state(host)).phase, (await state(cli)).phase];
  [a, b] = await both();
  R.sincronizado = { posiciones: JSON.stringify(a.units?.map((u) => [u.id, u.pos, u.hp])) === JSON.stringify(b.units?.map((u) => [u.id, u.pos, u.hp])), ronda: [a.round, b.round] };
  // reconexión: el invitado recarga la página y vuelve a la sala
  await cli.reload(); await cli.waitForTimeout(2500); await cli.click('[data-act="tutoskip"]').catch(() => {});
  await cli.evaluate(async (code) => {
    const { ui } = await import('/src/ui/ctx.ts'), { Session } = await import('/src/game/session.ts'), { joinRoom } = await import('/src/net/transport.ts');
    ui.session = new Session(await joinRoom(code, ui.myId, true), ui.myId, code, false, 'v'); ui.session.onChange = () => ui.rerender();
  }, code);
  await cli.waitForTimeout(4000);
  [a, b] = await both();
  R.reconexion = { invitadoId: await cli.evaluate(async () => (await import('/src/ui/ctx.ts')).ui.myId), mismoId: ids.cli === await cli.evaluate(async () => (await import('/src/ui/ctx.ts')).ui.myId),
    escenario: b.stage ?? null, iguales: a.stage === b.stage, posiciones: JSON.stringify(a.units?.map((u) => [u.id, u.pos])) === JSON.stringify(b.units?.map((u) => [u.id, u.pos])) };
  await cli.screenshot({ path: `${out}/coop/invitado-reconectado.png` });
  R.errores = errors;
  await ctx.close(); save();
}

(async () => {
  for (const d of ['salas', 'heroes', 'modos', 'guardado', 'combate', 'expedicion', 'coop']) fs.mkdirSync(`${out}/${d}`, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const parts = { salas: partSalas, heroes: partHeroes, modos: partModos, guardado: partGuardado, combate: partCombate, expedicion: partExpedicion, coop: partCoop };
  for (const p of PARTS) { const t0 = Date.now(); try { await parts[p](browser); } catch (e) { report[`error_${p}`] = String(e.stack ?? e).slice(0, 600); console.error(p, e); } report[`duracion_${p}`] = Math.round((Date.now() - t0) / 1000); save(); }
  await browser.close();
  console.log('hecho');
})();
