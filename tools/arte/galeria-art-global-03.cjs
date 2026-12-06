/* ART.GLOBAL.03 — galería runtime de los componentes C01–C07 en todos sus estados (CSS real del juego).
 *   node galeria-art-global-03.cjs <url> <carpeta> */
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const [url, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });

const SHOWCASE = `
<div style="position:absolute;inset:0;overflow:auto;padding:28px;background:#1b1820;display:grid;gap:22px;align-content:start;font:500 15px var(--font-story);color:#d9c7a6">
  ${['pri', 'sec', 'danger'].map((v) => `<div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap">
    <b style="width:180px">${{ pri: 'C01 principal', sec: 'C02 secundario', danger: 'C03 peligro' }[v]}</b>
    <button class="orn-btn ${v === 'sec' ? '' : v}">Normal</button>
    <button class="orn-btn ${v === 'sec' ? '' : v} is-hover">Hover</button>
    <button class="orn-btn ${v === 'sec' ? '' : v} is-active">Pulsado</button>
    <button class="orn-btn ${v === 'sec' ? '' : v}" disabled>Deshabilitado</button>
    <button class="orn-btn ${v === 'sec' ? '' : v}" style="width:340px">Ancho 340 px</button>
    <button class="orn-btn orn-sm ${v === 'sec' ? '' : v}">Compacto</button></div>`).join('')}
  <div style="display:flex;gap:18px;align-items:center"><b style="width:180px">C04 pestañas</b>
    <div class="orn-tabs" style="width:640px"><button class="orn-tab">Normal</button><button class="orn-tab on">Seleccionada</button><button class="orn-tab is-hover">Hover</button><button class="orn-tab" disabled>Deshabilitada</button></div></div>
  <div style="display:flex;gap:28px;align-items:flex-start">
    <div class="orn-frame orn-scroll" style="width:420px;height:420px;overflow:auto;padding:10px">
      <b class="orn-kicker">C05 marco maestro · C06 filas · C07 desplazamiento</b>
      ${['', 'is-hover', 'on', 'off'].map((s, i) => `<div class="orn-row ${s}" style="margin-top:10px;padding:6px 10px;min-height:64px"><b class="orn-title" style="font-size:20px">${['Normal', 'Hover', 'Seleccionada', 'Deshabilitada'][i]}</b><div class="orn-meta">Fila de inventario C06</div></div>`).join('')}
      ${Array.from({ length: 4 }, (_, i) => `<div class="orn-row" style="margin-top:10px;padding:6px 10px">Fila ${i + 5}</div>`).join('')}
    </div>
    <div class="orn-frame" style="width:300px;height:560px;padding:12px"><span class="orn-title">Marco alto</span></div>
    <div class="orn-frame" style="width:560px;height:240px;padding:12px"><span class="orn-title">Marco apaisado</span></div>
  </div>
</div>`;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'], ignoreDefaultArgs: ['--hide-scrollbars'] });
  for (const [w, h] of [[1280, 900], [1920, 1200]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.goto(`${url}?local&p=g03g`);
    await page.waitForFunction(() => document.getElementById('app')?.children.length);
    await page.evaluate((html) => { document.getElementById('app').innerHTML = html; }, SHOWCASE);
    await page.waitForTimeout(600);
    await page.evaluate(async () => { await document.fonts.ready; });
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${out}/componentes-${w}.png` });
    await page.close();
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
