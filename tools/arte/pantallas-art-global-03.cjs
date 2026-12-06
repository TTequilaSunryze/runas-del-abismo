/* ART.GLOBAL.03 — capturas reales de menús, selección de héroe, inventarios, resumen de combate y ventanas
 * de confirmación, con mediciones de desbordamiento y solapamiento.
 *   node pantallas-art-global-03.cjs <url> <carpeta> [filtro]
 * Partidas locales desechables creadas por el motor; no toca guardados reales ni Supabase. */
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const [url, out, only = ''] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const want = (n) => !only || only.split(',').some((f) => n.includes(f));

async function settle(page, ms = 700) {
  await page.waitForTimeout(250);
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))); });
  await page.waitForTimeout(ms);
}
async function boot(page, query = 'local&p=g03', saved = false) {
  if (saved) await page.addInitScript(() => localStorage.setItem('rda_host', JSON.stringify({ code: 'QWER' })));
  await page.goto(`${url}?${query}`);
  await page.waitForFunction(() => document.getElementById('app')?.children.length);
  await settle(page, 600);
}
const skipTutorial = (page) => page.locator('[data-act="tutoskip"]').first().click({ timeout: 2500 }).catch(() => {});

/** Desbordamientos de texto, controles fuera de pantalla y solapamientos entre controles hermanos. */
async function measure(page) {
  return page.evaluate(() => {
    const vis = (e) => { const s = getComputedStyle(e); const b = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && b.width > 1 && b.height > 1 && !e.closest('[hidden], [inert] .x'); };
    const name = (e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ').filter(Boolean).slice(0, 2).join('.')}«${(e.textContent || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 26)}»`;
    const hit = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
    const clipped = [], outside = [], overlaps = [];
    // Sólo las superficies de esta fase: portada y sus pantallas, selección de héroe, ficha lateral, ventanas y resumen.
    const SCOPE = '.front, .hsel, .side, .modal, dialog, .rs-modal';
    const inScope = (e) => !!e.closest(SCOPE) && !e.closest('.map-environment, .tip, #tip');
    const controls = [...document.querySelectorAll('button, [role=tab], .orn-btn, .orn-tab, .orn-row, h1, h2, h3, label, dt, dd, .hsel-spell span, .fkick, .portalcta, .relic-entry-name, .srow b')].filter(vis).filter(inScope);
    for (const e of controls) {
      const cs = getComputedStyle(e);
      // Un .orn-frame desborda a propósito con sus rombos y su muesca (pseudoelementos): no es texto cortado.
      if (!e.matches('.orn-frame') && (cs.overflow !== 'visible' || cs.textOverflow === 'ellipsis' || e.matches('button, .orn-btn, .orn-tab'))) {
        if (e.scrollWidth > e.clientWidth + 2 && cs.overflowX !== 'auto' && cs.overflowX !== 'scroll') clipped.push(name(e));
      }
      const r = e.getBoundingClientRect();
      const scroller = e.closest('.tabbody, .fpanel, .hmain, .fover-box, .mc-detail-sheet, .relic-strip, .hsel-roster, .chips, .kpicks, .side, .rs-cards, .dlist');
      if (!scroller && (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1)) outside.push(name(e));
    }
    const btns = [...document.querySelectorAll('button, .orn-btn')].filter(vis).filter(inScope).filter((e) => !e.closest('[inert]') || e.closest('.modal, .fover'));
    for (let i = 0; i < btns.length; i++) for (let j = i + 1; j < btns.length; j++) {
      const a = btns[i], b = btns[j]; if (a.contains(b) || b.contains(a)) continue;
      if (a.closest('.relic-strip, .hsel-roster') && a.parentElement === b.parentElement) continue;
      // Elementos bajo una capa modal (fondo inerte) no compiten con los controles de la capa.
      if (!!a.closest('.modal, .fover, dialog') !== !!b.closest('.modal, .fover, dialog')) continue;
      if (hit(a.getBoundingClientRect(), b.getBoundingClientRect())) overlaps.push(`${name(a)} ∩ ${name(b)}`);
    }
    const fonts = {};
    for (const [k, s] of Object.entries({ boton: '.orn-btn, .fitem, button.pri', pestana: '.orn-tab, .side .tabs button', titulo: '.hsel-card h1, .fhead h2', fila: '.orn-row, .srow' })) {
      const e = [...document.querySelectorAll(s)].find(vis); fonts[k] = e ? getComputedStyle(e).fontFamily.split(',')[0] : null;
    }
    const comps = {};
    const sel = { C01: '.orn-btn.pri', C02: '.orn-btn:not(.pri, .danger)', C03: '.orn-btn.danger', C04: '.orn-tab', C05: '.orn-frame', C06: '.orn-row', C07: '.orn-scroll' };
    for (const [c, q] of Object.entries(sel)) comps[c] = [...document.querySelectorAll(q)].filter(vis).length;
    // Estados: geometría estable (alto real = alto del componente) y sin texto partido en dos líneas.
    const geom = [];
    for (const e of [...document.querySelectorAll('.orn-btn, .orn-tab')].filter(vis)) {
      const h = e.getBoundingClientRect().height, want = parseFloat(getComputedStyle(e).getPropertyValue(e.matches('.orn-tab') ? '--orn-tab-h' : '--orn-btn-h')) || 0;
      if (Math.abs(h - parseFloat(getComputedStyle(e).height)) > 1) geom.push(`alto ${name(e)} ${h}`);
    }
    // Restos de la interfaz anterior en las superficies de la fase (marcos pixel, botones web).
    const legacy = [...document.querySelectorAll('button')].filter(vis).filter(inScope).filter((e) => !e.matches('.orn-btn, .orn-tab, .orn-medal, .orn-row, .relic-icon, .hsel-tile, .cell, .runestone, .raw, .fcard, .sbtn, .relic-arrow, [data-act=mute], .kslot, .kpick') && !e.closest('.orn-vol, .vol, .stage, .rs-choices, .r2workbench, .kitcfg')).map(name);
    return { viewport: `${innerWidth}x${innerHeight}`, clipped, outside, overlaps, fonts, comps, geom, legacy };
  });
}

/** Expedición creada con el motor y abierta en el mapa. */
async function openRun(page, o) {
  return page.evaluate(async (o) => {
    const g = await import('/src/game/run.ts'), { ui } = await import('/src/ui/ctx.ts');
    const { Session } = await import('/src/game/session.ts'), { joinRoom } = await import('/src/net/transport.ts');
    const { relicOfferKey } = await import('/src/game/relicLoot.ts');
    const { RELIC_CATALOG } = await import('/src/core/relicCatalog.ts');
    const { RUNES2, placeProblem } = await import('/src/core/runes2.ts');
    const names = ['Alaric', 'Brisa', 'Corvo', 'Dalia'], classes = ['pistolero', 'arquero', 'barbaro', 'zorro'];
    const party = Array.from({ length: o.players }, (_, i) => ({ owner: i ? `p${i}` : ui.myId, name: names[i], cls: o.cls && !i ? o.cls : classes[i], routes: ['base'] }));
    const run = g.newRun(`R1-${o.seed}`, o.seed, party, { abyss: true });
    for (const h of run.heroes) while (g.initialRelicPending(run).includes(h)) {
      const of = h.relicOffers[0]; const err = g.metaAction(run, h.owner, { a: 'relic', op: 'take', key: relicOfferKey(of, h.relicOffers.length), id: of.ids[0] });
      if (err) throw Error(err);
    }
    for (const h of run.heroes) h.runeOffers = [];
    const me = run.heroes[0];
    const ids = Object.keys(RELIC_CATALOG);
    if (o.relics !== undefined) for (const [k, h] of run.heroes.entries()) { h.relicV = 1; h.relics = Array.from({ length: k ? Math.min(4, o.relics) : o.relics }, (_, i) => ids[(i * 7 + k * 3) % ids.length]); }
    if (o.runes && me.skillRunes) {
      const runes = Object.values(RUNES2);
      for (const sk of g.runeSkills(me)) {
        const placed = [];
        for (const r of runes) { if (placed.length >= o.runes) break; if (!placeProblem(r, sk.def, me.cls, placed)) placed.push(r.id); }
        me.skillRunes[sk.id] = placed;
      }
    }
    if (o.gear) run.noGear = false;
    if (o.gold !== undefined) for (const h of run.heroes) h.gold = o.gold;
    if (o.report) {
      run.phase = 'map';
      run.report = { stamp: run.stamp, kind: 'combat', turns: 6, gold: 14, items: [], loot: [
        { owner: me.owner, icon: '💰', name: '+9 de oro', text: 'Botín del combate' },
        { owner: me.owner, icon: '', name: 'Poción de vida', text: 'Consumible de combate' }],
        damage: run.heroes.map((h, i) => ({ owner: h.owner, name: h.name, dmg: 40 + i * 13 })) };
    }
    ui.session?.leave(); ui.session = new Session(await joinRoom(run.code, ui.myId, true), ui.myId, run.code, true, 'visual');
    if (o.online) Object.defineProperty(ui.session.t, 'kind', { value: 'online' });
    ui.session.onChange = () => ui.rerender(); ui.session.run = run;
    if (o.tab) { ui.tab = o.tab; ui.sideOpen = true; }
    ui.rerender();
    return { players: run.heroes.length, relics: me.relics.length, runes2: !!me.skillRunes, gear: !run.noGear };
  }, o);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'], ignoreDefaultArgs: ['--hide-scrollbars'] });
  const report = [];
  for (const [w, h] of [[1280, 720], [1920, 1080]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: process.env.RM ? 'reduce' : 'no-preference' });
    const errors = [];
    const shot = async (page, n, extra = {}) => {
      if (!want(n)) return;
      await settle(page);
      const file = `${n}-${w}.png`;
      await page.screenshot({ path: `${out}/${file}` });
      report.push({ name: n, viewport: `${w}x${h}`, file, ...extra, m: await measure(page) });
    };
    // 1. Portada sin expedición, tutorial (ventana de confirmación) y pantallas del menú.
    let page = await ctx.newPage(); page.on('pageerror', (e) => errors.push(String(e)));
    await boot(page);
    await shot(page, 'tutorial-modal');
    await skipTutorial(page);
    await shot(page, 'portada-sin-expedicion');
    for (const [id, n] of [['play', 'seleccion-expedicion'], ['multi', 'multijugador'], ['settings', 'ajustes'], ['account', 'cuenta']]) {
      await page.click(`.fmenu [data-id="${id}"]`).catch((e) => errors.push(`${id} ${e}`));
      await shot(page, n);
      if (id === 'play') { await page.hover('.fcard.daily').catch(() => {}); await shot(page, 'reto-diario-hover'); await page.focus('.fcard[data-act="abyssgo"]').catch(() => {}); await page.keyboard.press('Tab'); await shot(page, 'seleccion-expedicion-teclado'); }
      await page.click('.fback').catch(() => {});
    }
    // Navegación por teclado del menú principal (foco visible).
    await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
    await shot(page, 'portada-teclado');
    await page.hover('.fmenu [data-id="settings"]').catch(() => {}); await shot(page, 'portada-hover');
    // 2. Selección de héroe: los ocho héroes, ascensión y modificadores.
    await page.evaluate(async () => { const m = (await import('/src/game/meta.ts')).meta(); m.maxAsc = 5; });
    await page.click('.fmenu [data-id="play"]'); await page.click('[data-act="abyssgo"]').catch((e) => errors.push('abyssgo ' + e));
    await page.waitForSelector('.hsel', { timeout: 8000 }).catch((e) => errors.push('hsel ' + e));
    const heroes = await page.evaluate(() => [...document.querySelectorAll('.hsel-tile')].map((b) => b.dataset.id));
    for (const id of heroes) { await page.click(`.hsel-tile[data-id="${id}"]`); await shot(page, `heroe-${id}`); }
    await page.click('[data-act="ascup"]').catch(() => {}); await page.click('[data-act="ascup"]').catch(() => {});
    await shot(page, 'heroe-ascension');
    await page.hover('[data-act="herook"]').catch(() => {}); await shot(page, 'heroe-confirmar-hover');
    await page.click('[data-act="overlay"][data-id="mods"]').catch((e) => errors.push('mods ' + e));
    await page.click('.modchip >> nth=0').catch(() => {}); await shot(page, 'heroe-modificadores');
    await page.click('.fover [data-act="overlay"][data-id=""]').catch(() => {});
    const kitHero = await page.evaluate(() => !!document.querySelector('[data-act="overlay"][data-id="kit"]'));
    if (kitHero) { await page.click('[data-act="overlay"][data-id="kit"]'); await shot(page, 'heroe-habilidades'); await page.click('.fover [data-act="overlay"][data-id=""]').catch(() => {}); }
    await page.close();
    // 3. Portada con expedición activa y confirmación de abandono.
    page = await ctx.newPage(); page.on('pageerror', (e) => errors.push(String(e)));
    await boot(page, 'local&p=g03b', true); await skipTutorial(page);
    await shot(page, 'portada-con-expedicion');
    await page.click('.fmenu [data-act="abandon"]').catch((e) => errors.push('abandon ' + e)); await shot(page, 'portada-confirmar-abandono');
    await page.close();
    // 4. Inventarios y paneles laterales.
    const runs = [
      ['inv-hechizos-solo', { players: 1, seed: 22, relics: 3, tab: 'hechizos' }],
      ['inv-hechizos-runas', { players: 1, seed: 22, relics: 3, runes: 3, tab: 'hechizos' }],
      ['inv-runas-vacio', { players: 1, seed: 22, relics: 3, tab: 'runas' }],
      ['inv-runas-muchas', { players: 1, seed: 22, relics: 3, runes: 4, tab: 'runas' }],
      ['inv-reliquias-vacio', { players: 1, seed: 22, relics: 0, tab: 'reliquias' }],
      ['inv-reliquias-30', { players: 1, seed: 22, relics: 30, tab: 'reliquias' }],
      ['inv-grupo-coop2', { players: 2, seed: 31, relics: 4, tab: 'grupo', online: true }],
      ['inv-grupo-coop4', { players: 4, seed: 44, relics: 12, tab: 'grupo', online: true }],
      ['inv-mochila-equipo', { players: 2, seed: 31, relics: 3, tab: 'equipo', gear: true }],
      ['resumen-combate', { players: 2, seed: 31, relics: 3, report: true }],
    ];
    for (const [n, o] of runs) {
      if (!want(n) && !(n === 'resumen-combate' && want('resumen'))) continue;
      page = await ctx.newPage(); page.on('pageerror', (e) => errors.push(String(e)));
      await boot(page, 'local&p=g03r');
      let info; try { info = await openRun(page, o); } catch (e) { errors.push(`${n} ${e}`); }
      await shot(page, n, { info });
      if (n === 'inv-reliquias-30') { await page.evaluate(() => { const b = document.querySelector('.side .tabbody'); if (b) b.scrollTop = b.scrollHeight; }); await shot(page, 'inv-reliquias-30-desplazado'); }
      if (n === 'inv-hechizos-solo') { await page.hover('.side .tabs button:not(.on) >> nth=0').catch(() => {}); await shot(page, 'inv-pestana-hover'); }
      if (n === 'inv-mochila-equipo') {
        await page.click('#app > .bar [data-act="leave"]').catch((e) => errors.push('leave ' + e)); await shot(page, 'confirmar-abandonar-expedicion');
      }
      if (n === 'resumen-combate') {
        await page.click('.rs-modal button:has-text("Ver resumen")').catch((e) => errors.push('resumen ' + e));
        await shot(page, 'resumen-combate-detalle');
      }
      await page.close();
    }
    report.push({ name: 'errores', viewport: `${w}x${h}`, errors });
    await ctx.close();
  }
  fs.writeFileSync(`${out}/pantallas.json`, JSON.stringify(report, null, 1));
  await browser.close();
  console.log(report.filter((r) => r.name === 'errores').map((r) => JSON.stringify(r)).join('\n'));
  console.log(report.length, 'capturas');
})().catch((e) => { console.error(e); process.exit(1); });
