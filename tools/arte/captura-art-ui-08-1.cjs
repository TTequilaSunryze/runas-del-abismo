/* Validación focalizada de la galería aislada. Requiere Playwright y Vite local. */
const { chromium } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const out = process.env.ART_CARD_EVIDENCE || 'docs/evidencia/ART.UI.08.1';
const url = process.env.ART_CARD_URL || 'http://127.0.0.1:5181/art-ui-08-1.html';
fs.mkdirSync(out, { recursive: true });

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const [width, height] of [[1280, 720], [1920, 1080]]) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
      await page.goto(url);
      async function ready() {
        await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all([...document.images].map(img => img.decode()));
        });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Ancho de galería');
        assert.equal(await page.locator('.master-card').evaluateAll(cards => cards.every(c => c.scrollWidth <= c.clientWidth && c.scrollHeight <= c.clientHeight + 1)), true, 'Cartas sin recortes');
      }
      async function tab(id) {
        await page.locator(`[data-tab=${id}]`).click();
        await page.evaluate(() => scrollTo(0, 0));
        await ready();
      }
      const shot = (name, fullPage = false) => page.screenshot({ path: `${out}/${name}-${width}.png`, fullPage });
      await ready();
      assert.equal(await page.locator('.master-card').count(), 9);
      assert.equal(await page.locator('.master-card').evaluateAll(cards => new Set(cards.map(c => c.dataset.variant)).size), 8);
      await shot('familias');
      await shot('familias-completo', true);
      await page.locator('[data-variant=evolution]').scrollIntoViewIfNeeded();
      await shot('objetos');
      await page.locator('[data-variant=narrative]').scrollIntoViewIfNeeded();
      await shot('narrativa');
      const options = page.locator('[data-variant=narrative] button');
      await options.nth(0).click();
      assert.equal(await options.nth(0).getAttribute('aria-pressed'), 'true');
      await options.nth(1).click();
      assert.equal(await options.nth(0).getAttribute('aria-pressed'), 'false');
      assert.equal(await options.nth(1).getAttribute('aria-pressed'), 'true');
      await tab('estados');
      const action = page.locator('.master-card').first().locator('button');
      await action.hover();
      await shot('estados-hover');
      await page.locator('[data-tab=estados]').focus();
      await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
      assert.equal(await action.evaluate(el => document.activeElement === el), true, 'Foco por teclado');
      await shot('estados-foco');
      await page.keyboard.press('Enter');
      assert.equal(await action.getAttribute('aria-pressed'), 'true');
      await page.keyboard.press('Space');
      assert.equal(await action.getAttribute('aria-pressed'), 'false');
      const locked = page.locator('[data-state=locked] button');
      await locked.focus(); await page.keyboard.press('Enter');
      assert.equal(await locked.getAttribute('aria-disabled'), 'true');
      assert.equal(await page.locator('[data-state=locked]').count(), 1);
      for (const state of ['sold','acquired','unavailable']) {
        const btn = page.locator(`[data-state=${state}] button`);
        await btn.focus(); await page.keyboard.press('Space');
        assert.equal(await btn.getAttribute('aria-disabled'), 'true');
        assert.equal(await page.locator(`[data-state=${state}]`).count(), 1);
      }
      await page.evaluate(() => scrollTo(0, 0));
      await shot('estados-completo', true);
      await tab('textos');
      await shot('textos-completo', true);
      await tab('runas');
      assert.equal(await page.locator('.master-card').count(), 90);
      assert.equal(await page.locator('.mc-illustration').evaluateAll(images => new Set(images.map(i => i.src)).size), 90);
      await shot('runas');
      assert.deepEqual(errors, []);
      assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
      console.log(`${width}×${height}: ocho variantes, seis estados, 90 imágenes, teclado, recortes y errores de página OK`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
