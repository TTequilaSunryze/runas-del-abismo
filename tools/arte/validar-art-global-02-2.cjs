/* ART.GLOBAL.02.2 — validación runtime: reliquias sin marco (tamaño, separación, consulta por cursor y teclado).
 * node validar.cjs <url> <carpeta> [subset]
 * Partidas locales desechables creadas por el motor; no toca guardados reales ni Supabase. */
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const [url, out, subset = 'all'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });

async function boot(page, query = 'local&p=g02') {
  await page.goto(`${url}?${query}`);
  await page.waitForFunction(() => document.getElementById('app')?.children.length);
}
/** Crea una expedición con el motor y la abre en la pantalla de mapa. */
async function openRun(page, o) {
  return page.evaluate(async (o) => {
    const g = await import('/src/game/run.ts'), { ui } = await import('/src/ui/ctx.ts');
    const { Session } = await import('/src/game/session.ts'), { joinRoom } = await import('/src/net/transport.ts');
    const { relicOfferKey } = await import('/src/game/relicLoot.ts');
    const { RELIC_CATALOG } = await import('/src/core/relicCatalog.ts');
    const names = ['Alaric', 'Brisa', 'Corvo', 'Dalia'], classes = ['pistolero', 'arquero', 'barbaro', 'zorro'];
    const party = Array.from({ length: o.players }, (_, i) => ({ owner: i ? `p${i}` : ui.myId, name: names[i], cls: classes[i], routes: ['base'] }));
    const run = g.newRun(`R1-${o.seed}`, o.seed, party, { abyss: true });
    for (const h of run.heroes) while (g.initialRelicPending(run).includes(h)) {
      const of = h.relicOffers[0]; const err = g.metaAction(run, h.owner, { a: 'relic', op: 'take', key: relicOfferKey(of, h.relicOffers.length), id: of.ids[0] });
      if (err) throw Error(err);
    }
    const me = run.heroes[0];
    if (o.relics !== undefined) { const ids = Object.keys(RELIC_CATALOG); me.relicV = 1; me.relics = Array.from({ length: o.relics }, (_, i) => ids[(i * 7) % ids.length]); }
    if (o.hp !== undefined) me.hp = Math.max(1, Math.round(g.heroMaxHp(me) * o.hp));
    run.zone = o.zone ?? 0;
    const steps = o.step ?? 1;
    run.trail = []; run.step = 0;
    for (let k = 0; k < steps; k++) { const i = g.availableNodes(run)[0]; run.trail.push(i); run.at = i; run.step++; }
    if (o.votes) { run.mapVotes = {}; run.heroes.forEach((h, k) => { if (k < o.votes) run.mapVotes[h.owner] = k % Math.max(1, (run.map[run.step] ?? []).length); }); }
    ui.session?.leave(); ui.session = new Session(await joinRoom(run.code, ui.myId, true), ui.myId, run.code, true, 'visual');
    if (o.offline) ui.session.t.connected = () => false;
    if (o.hostAway) ui.session.hostPresent = () => false;
    if (o.online) Object.defineProperty(ui.session.t, 'kind', { value: 'online' });
    if (o.notice) ui.notice = o.notice;
    ui.session.onChange = () => ui.rerender(); ui.session.run = run; ui.rerender();
    return { zone: run.zone, step: run.step, players: run.heroes.length, relics: me.relics.length };
  }, o);
}
async function settle(page, ms = 1300) {
  await page.waitForTimeout(500);
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))); });
  await page.waitForTimeout(ms);
}
/** Mediciones: solapamientos con la interfaz fija, desbordamientos y familias tipográficas. */
async function measure(page) {
  return page.evaluate(() => {
    const R = (e) => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
    const hit = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
    const vis = (e) => { const s = getComputedStyle(e); const b = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && b.width > 0 && b.height > 0; };
    const fixed = [...document.querySelectorAll('#app > .bar, #app > .relic-row, .orn-notices, .map-zone-cartela, .map-fixed-notices > *, .map-camera-bar, .map-vote-row, .siderail, .zoneclear')].filter(vis);
    const overlaps = [];
    for (const c of [...document.querySelectorAll('.map-diorama:is([data-nav-state="available"], .selected, [data-act]) .map-diorama-caption, .map-voters, .map-room:is(.available,[data-act]):not(.map-diorama)')].filter(vis)) {
      const cb = c.getBoundingClientRect();
      for (const f of fixed) if (hit(cb, f.getBoundingClientRect())) overlaps.push(`${c.className.split(' ')[0]}:${(c.textContent || '').trim().slice(0, 24)} ∩ ${f.className.split(' ')[0]}`);
    }
    for (let i = 0; i < fixed.length; i++) for (let j = i + 1; j < fixed.length; j++) {
      const a = fixed[i], b = fixed[j]; if (a.contains(b) || b.contains(a)) continue;
      if (hit(a.getBoundingClientRect(), b.getBoundingClientRect())) overlaps.push(`${a.className.split(' ')[0]} ∩ ${b.className.split(' ')[0]}`);
    }
    const passive = [];
    for (const c of [...document.querySelectorAll('.map-diorama:not([data-nav-state="available"]) .map-diorama-caption')].filter(vis)) { const cb = c.getBoundingClientRect(); for (const f of fixed) if (hit(cb, f.getBoundingClientRect())) passive.push(`${(c.textContent || '').trim().slice(0, 24)} ∩ ${f.className.split(' ')[0]}`); }
    const overflow = [];
    const bar = document.querySelector('#app > .bar');
    if (bar) { const bb = bar.getBoundingClientRect(); for (const e of bar.querySelectorAll('*')) { if (!vis(e)) continue; const r = e.getBoundingClientRect(); if (r.right > bb.right + 1 || r.left < bb.left - 1) overflow.push(`bar>${e.className || e.tagName}`); } }
    for (const e of document.querySelectorAll('#app > .bar .zone, .orn-count, .orn-hp > b, .map-zone-cartela h2, .orn-notice, .map-zoom-value')) if (vis(e) && e.scrollWidth > e.clientWidth + 1) overflow.push(`texto recortado: ${e.className || e.tagName} «${e.textContent.trim().slice(0, 30)}»`);
    for (const e of document.querySelectorAll('.orn-notices, #app > .relic-row, .map-zone-cartela')) if (vis(e)) { const r = e.getBoundingClientRect(); if (r.left < -1 || r.right > innerWidth + 1) overflow.push(`fuera de pantalla: ${e.className}`); }
    const row = document.querySelector('#app > .relic-row'), strip = row?.querySelector('.relic-strip');
    const font = (s) => { const e = document.querySelector(s); return e && vis(e) ? getComputedStyle(e).fontFamily.split(',')[0] : null; };
    const zoneEls = [...document.querySelectorAll('#app *')].filter((e) => vis(e) && e.children.length === 0 && /Catacumbas Olvidadas|Bosque Corrompido|Ruinas de Ceniza|^El Abismo$/.test(e.textContent || '') && !e.closest('.map-story, .map-panel, .lore-text')); const zoneTexts = zoneEls.length; const zoneWhere = zoneEls.map((e) => `${e.tagName}.${e.className}`);
    return {
      viewport: `${innerWidth}x${innerHeight}`, overlaps, passive, overflow, zoneNameCount: zoneTexts, zoneWhere,
      bar: bar ? R(bar) : null, relicRow: row ? { ...R(row), icons: row.querySelectorAll('.relic-icon').length, scrollable: strip.scrollWidth > strip.clientWidth + 1, arrows: [...row.querySelectorAll('.relic-arrow')].filter((a) => !a.hidden).length } : null,
      code: !!document.querySelector('#app > .bar .code-s'), legacyModal: !!document.getElementById('mapmodal'), mapButton: !!document.querySelector('#app > .bar [data-act="map"]'),
      notices: [...document.querySelectorAll('.orn-notice')].map((n) => n.textContent.trim()),
      rail: [...document.querySelectorAll('.siderail button')].map((b) => `${b.getAttribute('aria-label')}=>${(b.querySelector('img')?.getAttribute('src') || b.textContent).split('/').pop()}`),
      fonts: { bar: font('#app > .bar .orn-count'), cartela: font('.map-zone-cartela h2'), caption: font('.map-diorama-name'), tip: font('#tip'), zoom: font('.map-zoom-value') },
      relicLook: (() => { const icons = [...document.querySelectorAll('#app > .relic-row .relic-icon')]; if (!icons.length) return null; const a = icons[0].getBoundingClientRect(), b = icons[1]?.getBoundingClientRect(); const img = icons[0].querySelector('img').getBoundingClientRect(); const cs = getComputedStyle(icons[0]); const before = getComputedStyle(icons[0], '::before').content; const row = document.querySelector('#app > .relic-row').getBoundingClientRect(); const strip = document.querySelector('#app > .relic-row .relic-strip').getBoundingClientRect(); return { img: `${Math.round(img.width)}x${Math.round(img.height)}`, gap: b ? Math.round(b.left - a.right) : null, startsAtStripLeft: Math.round(a.left - strip.left), background: cs.backgroundImage + '|' + cs.backgroundColor, border: cs.borderTopWidth + '/' + cs.borderImageSource, before, rendering: getComputedStyle(icons[0].querySelector('img')).imageRendering, rowBg: getComputedStyle(document.querySelector('#app > .relic-row')).backgroundImage + '|' + getComputedStyle(document.querySelector('#app > .relic-row')).backgroundColor }; })(),
      emojiInBar: /[\u{1F300}-\u{1FAFF}✨✧⚠]/u.test(document.querySelector('#app > .bar')?.textContent || ''),
    };
  });
}

const cases = [
  ['mapa-z1-solo-0reliquias', { players: 1, seed: 22, step: 0, relics: 0 }],
  ['mapa-z1-solo-1reliquia', { players: 1, seed: 22, step: 1, relics: 1 }],
  ['mapa-z1-solo-5reliquias', { players: 1, seed: 22, step: 2, relics: 5 }],
  ['mapa-z1-solo-15reliquias', { players: 1, seed: 22, step: 3, relics: 15, hp: .55 }],
  ['mapa-z1-solo-30reliquias-avanzado', { players: 1, seed: 22, step: 5, relics: 30, hp: .3 }],
  ['mapa-z1-coop2-5reliquias-votos', { players: 2, seed: 31, step: 1, relics: 5, votes: 2, online: true }],
  ['mapa-z1-coop4-15reliquias-votos', { players: 4, seed: 44, step: 2, relics: 15, votes: 3, online: true }],
  ['mapa-z1-coop2-30reliquias-desconexion', { players: 2, seed: 31, step: 1, relics: 30, offline: true, online: true }],
  ['mapa-z1-coop4-0reliquias-anfitrion-ausente', { players: 4, seed: 44, step: 1, relics: 0, hostAway: true, online: true, notice: 'Invitación enviada a Brisa' }],
];

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const report = [];
  for (const [w, h] of [[1280, 720], [1920, 1080]]) {
    for (const [name, o] of cases) {
      if (subset !== 'all' && !name.includes(subset)) continue;
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
      await boot(page);
      let info;
      try { info = await openRun(page, o); } catch (e) { errors.push(String(e)); }
      await settle(page);
      // M sobre el escenario no debe abrir el tablero histórico (zona 1).
      if (!o.zone) { await page.keyboard.press('m'); await page.waitForTimeout(250); }
      const file = `${out}/${name}-${w}.png`;
      await page.screenshot({ path: file });
      report.push({ name, viewport: `${w}x${h}`, file: file.split('/').pop(), info, errors, m: await measure(page) });
      await page.close();
    }
    if (subset !== 'all' && subset !== 'extra') continue;
    // Tooltip de reliquia (B06), tooltip de medallón, foco por teclado y movimiento reducido.
    const page = await browser.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    await boot(page); await openRun(page, { players: 2, seed: 31, step: 1, relics: 15, votes: 1, online: true }); await settle(page);
    await page.hover('#app > .relic-row .relic-icon >> nth=2').catch(() => {}); await page.waitForTimeout(350);
    const tipHover = await page.evaluate(() => document.getElementById('tip').innerText);
    await page.screenshot({ path: `${out}/tooltip-reliquia-${w}.png` });
    await page.hover('.map-camera-controls .orn-medal >> nth=2'); await page.waitForTimeout(350);
    await page.screenshot({ path: `${out}/tooltip-medallon-${w}.png` });
    await page.click('.map-help > summary'); await page.waitForTimeout(250);
    await page.click('.map-notes > summary').catch(() => {}); await page.waitForTimeout(250);
    await page.mouse.move(5, h - 5);
    await page.screenshot({ path: `${out}/ayuda-relato-abiertos-${w}.png` });
    // Estados de los medallones: normal, hover, foco por teclado, pulsado y deshabilitado (este último simulado en el DOM).
    const medal = page.locator('.map-camera-controls .orn-medal').nth(1);
    const box = await medal.boundingBox();
    const clip = { x: Math.max(0, box.x - 120), y: Math.max(0, box.y - 20), width: 420, height: box.height + 40 };
    await page.mouse.move(5, 5); await page.waitForTimeout(150); await page.screenshot({ path: `${out}/estado-normal-${w}.png`, clip });
    await medal.hover(); await page.waitForTimeout(150); await page.screenshot({ path: `${out}/estado-hover-${w}.png`, clip });
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.waitForTimeout(120); await page.screenshot({ path: `${out}/estado-pulsado-${w}.png`, clip }); await page.mouse.up();
    await page.mouse.move(5, 5); await medal.focus(); await page.evaluate(() => { const e = document.activeElement; e.blur(); }); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await page.waitForTimeout(150); await page.screenshot({ path: `${out}/estado-foco-${w}.png`, clip });
    await page.mouse.move(5, 5); await page.evaluate(() => document.querySelectorAll('#app > .relic-row .relic-icon')[4].focus()); await page.waitForTimeout(300);
    const tipFocus = await page.evaluate(() => ({ visible: getComputedStyle(document.getElementById('tip')).display, text: document.getElementById('tip').innerText }));
    const relicFocusRing = await page.evaluate(() => getComputedStyle(document.activeElement.querySelector('img')).filter);
    await page.screenshot({ path: `${out}/foco-reliquia-${w}.png`, clip: { x: 0, y: 0, width: Math.min(w, 900), height: 220 } });
    const focusInfo = await page.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); return { el: e.className, outline: s.outlineStyle, ring: s.boxShadow.slice(0, 40), radius: s.borderRadius }; });
    await page.evaluate(() => document.querySelectorAll('.map-camera-controls .orn-medal').forEach((b) => { b.disabled = true; })); await page.mouse.move(5, 5); await page.waitForTimeout(150);
    await page.screenshot({ path: `${out}/estado-deshabilitado-${w}.png`, clip });
    await page.evaluate(() => document.querySelectorAll('.map-camera-controls .orn-medal').forEach((b) => { b.disabled = false; }));
    const keyboard = [];
    await page.click('body', { position: { x: 3, y: h / 2 } }).catch(() => {});
    for (let i = 0; i < 34; i++) { await page.keyboard.press('Tab'); keyboard.push(await page.evaluate(() => { const e = document.activeElement; return `${e.tagName.toLowerCase()}.${(e.className || '').toString().split(' ')[0]}[${e.getAttribute('aria-label') || e.getAttribute('data-act') || ''}]`; })); }
    await page.screenshot({ path: `${out}/foco-teclado-${w}.png` });
    const motion = await page.evaluate(() => ({ reduce: matchMedia('(prefers-reduced-motion: reduce)').matches, running: document.getAnimations().filter((a) => a.playState === 'running').length }));
    report.push({ name: 'interaccion', viewport: `${w}x${h}`, keyboard, motion, focusInfo, tipHover, tipFocus, relicFocusRing, errors });
    await page.close();
    // Componente de vida y escudo con estados reales de hpBar y volumen en sus estados.
    const comp = await browser.newPage({ viewport: { width: w, height: h } });
    await boot(comp); await openRun(comp, { players: 1, seed: 22, step: 1, relics: 0 }); await settle(comp, 600);
    await comp.evaluate(async () => {
      const { hpBar } = await import('/src/ui/panels.ts'); const { frontVolume } = await import('/src/ui/frontArt.ts');
      const box = document.createElement('div'); box.id = 'g02-componentes';
      Object.assign(box.style, { position: 'fixed', left: '40px', top: '140px', zIndex: 80, display: 'grid', gap: '14px', padding: '20px', background: 'rgba(12,9,16,.82)', font: '500 15px Lora', color: '#f0dfc0' });
      const rows = [['Vida completa', hpBar(60, 60)], ['Vida 70 %', hpBar(42, 60)], ['Vida crítica', hpBar(6, 60)], ['Vida + escudo', hpBar(40, 60, 15)], ['Escudo que supera el máximo', hpBar(55, 60, 25)], ['Sin vida', hpBar(0, 60)]];
      box.innerHTML = rows.map(([l, html]) => `<div style="display:flex;gap:16px;align-items:center"><span style="width:220px">${l}</span>${html}</div>`).join('') + `<div style="display:flex;gap:16px;align-items:center"><span style="width:220px">Volumen</span>${frontVolume()}</div>`;
      document.getElementById('app').append(box);
    });
    await comp.waitForTimeout(500);
    await comp.screenshot({ path: `${out}/componentes-vida-volumen-${w}.png`, clip: { x: 20, y: 120, width: Math.min(w - 40, 760), height: 470 } });
    await comp.close();
  }
  fs.writeFileSync(`${out}/mediciones.json`, JSON.stringify(report, null, 1));
  await browser.close();
  for (const r of report) console.log(r.name.padEnd(36), r.viewport, r.errors?.length ? `ERR ${r.errors[0].slice(0, 80)}` : '', r.m ? `ovl=${r.m.overlaps.length} ovf=${r.m.overflow.length} zona=${r.m.zoneNameCount} modal=${r.m.legacyModal} code=${r.m.code}` : JSON.stringify(r.motion ?? ''));
})().catch((e) => { console.error(e); process.exit(1); });
