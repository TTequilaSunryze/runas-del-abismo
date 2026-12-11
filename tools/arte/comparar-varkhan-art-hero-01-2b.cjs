/* ART.HERO.01.2.B — comparativa de resoluciones y filtros de Varkhan DENTRO del juego real.
 *   node comparar-varkhan-art-hero-01-2b.cjs <url> <carpeta> [antes]
 * Para cada variante (resolución de la tira × filtro de remuestreo × contorno) cambia en caliente las vistas del bárbaro
 * (GRID_RIGS.barbaro.views: archivo, tilePx, filtro), fuerza cada orientación en el dibujo (el estado del combate no
 * cambia) y captura a 1920×1080 y 1280×720: las tres vistas estáticas y los cuatro dibujos del reposo SE. Mismo
 * tamaño visual, misma posición y mismo apoyo en todas: tilePx = 128/0,72 × fotograma/192.
 * Con «antes» captura la versión publicada anterior tal cual (sin cambiar nada).
 * Variables: DPR (devicePixelRatio), RES (p. ej. 1920x1080), SOLO (variantes), EXTRA (S:filtro:contorno).
 * Mide además el tiempo de dibujo por fotograma con cada filtro (FPS con el reposo en marcha).
 */
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const [url, out, mode] = process.argv.slice(2);
const BEFORE = mode === 'antes';
fs.mkdirSync(out, { recursive: true });
const BASE_TILE = 128 / 0.72;
const DIRS = { se: 1, sw: 7, ne: 3, nw: 5 };
const V = 'docs/arte/ART.HERO.01.2.B/variantes';
const meta = BEFORE ? null : JSON.parse(fs.readFileSync(`${__dirname}/../../docs/arte/ART.HERO.01.2.B/variantes.json`, 'utf8'));
/** Variantes: [nombre, carpeta o null (las tiras publicadas en 01.2.A), filtro, contorno] */
const VARIANTS = BEFORE ? [['antes', null, null, null]] : [
  ['192-medoide-nearest', null, 'nearest', null],
  ...['192', '256', '384', '512', 'original'].flatMap((S) => ['nearest', 'bilinear', 'high'].map((f) => [`${S}-${f}`, S, f, null])),
  ...(process.env.EXTRA ?? '').split(',').filter(Boolean).map((s) => { const [S, f, o] = s.split(':'); return [`${S}-${f}-${o}`, S, f, o]; }),
];
const report = {};
const ONLY = process.env.SOLO ? process.env.SOLO.split(',') : null;
const RESOLUTIONS = (process.env.RES ?? '1920x1080,1280x720').split(',').map((r) => r.split('x').map(Number));

async function setup(page, variant) {
  const [, S, filter, outline] = variant;
  await page.evaluate(async ([S, filter, outline, meta, V, BASE_TILE]) => {
    const G = await import('/src/render/gridrig.ts'), v = G.GRID_RIGS.barbaro.views;
    window.__orig ??= JSON.parse(JSON.stringify(v));
    const o = window.__orig;
    v.filter = filter ?? undefined; v.outline = outline || undefined;
    for (const d of ['se', 'sw', 'ne', 'nw']) {
      const m = S ? meta.variants[S][d] : null;
      v.views[d].file = m ? m.file : o.views[d].file;
      v.views[d].tilePx = m ? BASE_TILE * (m.frame / 192) : undefined;
      v.views[d].ms = d === 'se' ? 1500 : o.views[d].ms;
    }
    v.tilePx = o.tilePx;
  }, [S, filter, outline, meta, V, BASE_TILE]);
}

async function open(browser, w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DPR ?? 1) });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${url}?local&p=cmp012b${w}&escenario=osario&grupo=barbaro`);
  await page.waitForTimeout(2500);
  await page.click('[data-act="tutoskip"]').catch(() => {});
  await page.waitForFunction(() => document.querySelector('#app.stagemode canvas#cv'), null, { timeout: 90000 });
  await page.waitForTimeout(1500);
  // orientación forzada en el dibujo del bárbaro
  await page.evaluate(async () => {
    const { ui } = await import('/src/ui/ctx.ts'), b = ui.board;
    b.__o = b.gridFacesLeft;
    b.gridFacesLeft = function (c, u, ...r) { if (u.kind === 'barbaro' && window.__dir != null) { this.facing.set(u.id, window.__dir); return [4, 5, 6, 7].includes(window.__dir); } return b.__o.call(this, c, u, ...r); };
  });
  await page.mouse.move(3, 3);
  return { ctx, page, errors };
}

/** Caja de captura en píxeles CSS: la casilla de Varkhan (coordenadas del escenario → pantalla). */
const box = (page) => page.evaluate(async () => {
  const { ui } = await import('/src/ui/ctx.ts'), B = await import('/src/render/board.ts');
  const c = ui.session.run.combat, u = c.units.find((x) => x.kind === 'barbaro'), cv = document.getElementById('cv'), r = cv.getBoundingClientRect();
  const s = B.isoSize ? B.isoSize() : { w: cv.width }, k = r.width / s.w, p = B.isoPoint(u.pos.x + 0.5, u.pos.y + 0.5), q = B.isoPoint(u.pos.x + 1.5, u.pos.y + 0.5);
  const tile = Math.hypot(q.x - p.x, q.y - p.y) * k * Math.SQRT2;
  const W = Math.round(tile * 1.5), H = Math.round(tile * 1.9);
  return { x: Math.round(r.left + p.x * k - W / 2), y: Math.round(r.top + p.y * k - H * 0.86), width: W, height: H, id: u.id, backing: [cv.width, cv.height], css: [Math.round(r.width), Math.round(r.height)] };
});

async function idleShot(page, id, i, path, clip) {
  // el reposo va a 1500 ms por dibujo durante la captura: se espera a que esté a la vista el dibujo i
  for (let n = 0; n < 80; n++) {
    const ok = await page.evaluate(([id, i, P]) => { const t = performance.now() + id * 397, f = Math.floor(t / P) % 4, rest = P - (t % P); return f === i && rest > Math.min(250, P / 3); }, [id, i, BEFORE ? 500 : 1500]);
    if (ok) break;
    await page.waitForTimeout(BEFORE ? 20 : 100);
  }
  await page.screenshot({ path, clip });
}

const fps = async (page, ms = 3000) => page.evaluate((ms) => new Promise((res) => { const g = []; let last = 0; const t0 = performance.now();
  const f = (t) => { if (last) g.push(t - last); last = t; if (t - t0 < ms) requestAnimationFrame(f); else { g.sort((a, b) => a - b); const m = g.reduce((s, x) => s + x, 0) / g.length; res({ fps: +(1000 / m).toFixed(1), mediaMs: +m.toFixed(1), p95Ms: +g[Math.floor(g.length * 0.95)].toFixed(1) }); } };
  requestAnimationFrame(f); }), ms);

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  for (const [w, h] of RESOLUTIONS) {
    const { ctx, page, errors } = await open(browser, w, h);
    for (const variant of VARIANTS.filter((v) => !ONLY || ONLY.includes(v[0]))) {
      const name = variant[0], dir = `${out}/${w}x${h}/${name}`;
      fs.mkdirSync(dir, { recursive: true });
      if (!BEFORE) await setup(page, variant);
      await page.evaluate(() => { window.__dir = 1; });
      await page.waitForTimeout(1500);
      const clip = await box(page);
      const r = (report[`${w}x${h}`] ??= {})[name] = { lienzo: clip.backing, css: clip.css, caja: clip };
      for (const [d, code] of Object.entries(DIRS)) {
        if (d === 'se') continue;
        await page.evaluate((c) => { window.__dir = c; }, code); await page.waitForTimeout(500);
        await page.screenshot({ path: `${dir}/${d}.png`, clip });
      }
      await page.evaluate(() => { window.__dir = 1; }); await page.waitForTimeout(400);
      for (let i = 0; i < 4; i++) await idleShot(page, clip.id, i, `${dir}/se_${i}.png`, clip);
      if (w === 1920 && (BEFORE || ['192-medoide-nearest', '384-high', '512-high', 'original-high', '384-bilinear'].includes(name))) r.rendimiento = await fps(page);
      console.log(w, name, JSON.stringify(r.rendimiento ?? ''));
    }
    report[`errores${w}`] = errors;
    await ctx.close();
  }
  fs.writeFileSync(`${out}/comparativa.json`, JSON.stringify(report, null, 1));
  await browser.close();
})();
