/**
 * VS.MAP.02.05–08 · Selector de pruebas manuales de los acontecimientos de las Catacumbas.
 *
 * Herramienta de desarrollo aislada: crea expediciones de prueba en memoria con el motor real (Event2, efectos,
 * cadenas, combates especiales y recompensas). No usa sesión, red ni almacenamiento, así que nada de lo obtenido aquí
 * puede pasar a una partida normal.
 */
import { NARRATIVE_EVENTS, type NarrativeEvent } from '../content/narrativeEvents';
import { CATACOMB_CHAINS } from '../game/narrativeChains';
import { decideEvent, narrativeControls, narrativePick, openEvent, settleEvent2, activeEvent2, type EventDecision } from '../game/events2';
import { tempText } from '../game/eventEffects';
import { finishFight, heroMaxHp, leaveNode, metaAction, newRun, runeSkills, type HeroSave, type MetaAction, type RunState } from '../game/run';
import { expeditionNodeId } from '../game/expeditionMap';
import { EVENT_SCENES } from '../render/eventScenes';
import { PLAYABLE, CLASSES } from '../core/classes/classes';
import { learnablePool, learnedOf } from '../core/classes/redesign';
import { SPELLS } from '../core/classes/spells';
import { RELIC_CATALOG, RELIC_LIST } from '../core/relicCatalog';
import { RUNE2_LIST, RUNES2, placeProblem } from '../core/runes2';
import { compatibleSkills } from '../game/runes2Loot';
import type { ClassId } from '../core/state';
import './eventTester.css';

const app = document.querySelector<HTMLElement>('#tester')!;
const events = (Object.values(NARRATIVE_EVENTS) as NarrativeEvent[]).filter((e) => !e.internal).sort((a, b) => a.id.localeCompare(b.id, 'es', { numeric: true }));
const continuations = new Set<string>(Object.values(CATACOMB_CHAINS));
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

let run: RunState | null = null;
let log: string[] = [];
const cfg = { id: events[0]!.id, cls: PLAYABLE[0] as ClassId, party: 1, hp: 100, gold: 120, escofinas: 6, learned: 2, runes: 2, relics: 1, seed: 1 };

/** Escenario reproducible: héroes, recursos y posición en una sala desconocida de las Catacumbas. */
function prepare(): void {
  log = [];
  const def = NARRATIVE_EVENTS[cfg.id]!;
  const party = def.mode === 'individual' ? Math.max(1, cfg.party) : Math.max(1, cfg.party);
  const classes = [cfg.cls, ...PLAYABLE.filter((c) => c !== cfg.cls)].slice(0, party);
  run = newRun('PRUEBA', 1000 + cfg.seed, classes.map((cls, i) => ({ owner: 'p' + i, name: i ? CLASSES[cls].name.split(' ')[0]! : 'Tú', cls, routes: ['base'] })));
  run.flags.push('prueba-eventos');
  for (const h of run.heroes) {
    h.relicOffers = []; h.runeOffers = []; h.bossOffer = null;
    h.gold = cfg.gold; h.escofinas = cfg.escofinas; h.bag2.c_vida = 1;
    for (const id of learnablePool(h).slice(0, cfg.learned)) h.boons.push(id);
    h.relics = RELIC_LIST.filter((r) => r.rarity === 'common').slice(0, cfg.relics).map((r) => r.id)
      .concat(RELIC_LIST.filter((r) => r.rarity === 'rare').slice(0, cfg.relics ? 1 : 0).map((r) => r.id));
    for (const sk of runeSkills(h).slice(0, cfg.runes)) {
      const fit = (rarity: string) => RUNE2_LIST.find((r) => !r.hidden && r.rarity === rarity && r.slot === 'mod' && !placeProblem(r, sk.def, h.cls, h.skillRunes?.[sk.id]));
      const r = fit(sk === runeSkills(h)[0] ? 'rare' : 'common') ?? fit('common');
      if (r) (h.skillRunes ??= {})[sk.id] = { mod: r.id };
    }
    h.hp = Math.max(1, Math.round(heroMaxHp(h) * cfg.hp / 100));
  }
  run.step = 1; run.at = run.map[1]!.findIndex((k) => k === 'event'); if (run.at < 0) run.at = 0; run.trail = [0, run.at];
  if (continuations.has(cfg.id)) {
    const origin = Object.entries(CATACOMB_CHAINS).find(([, c]) => c === cfg.id)![0] as keyof typeof CATACOMB_CHAINS;
    (run.narrativeChains ??= []).push({ id: origin, origin, title: NARRATIVE_EVENTS[origin]!.title, continuation: cfg.id, zone: 0, rarity: def.rarity, originInstance: 'prueba',
      reserved: { id: expeditionNodeId(0, 1, run.at), depth: 1, index: run.at }, mode: def.mode === 'individual' ? 'individual' : 'group', status: 'active',
      accepted: Object.fromEntries(run.heroes.map((h) => [h.owner, { decision: variant.value || 'hierro', result: '', receipt: { id: '', outcome: '', consequences: [] }, hint: '', lostText: '' }])) });
  }
  run.phase = 'event';
  run.event = openEvent(run, cfg.id);
  render();
}

const act = (op: EventDecision['op'], option: string): EventDecision => ({ a: 'event2', instance: run!.event!.v2!.instance, op, option });
function step(owner: string, op: EventDecision['op'], option: string): void {
  const err = decideEvent(run!, owner, act(op, option));
  log.push(err ? `✗ ${owner}: ${err}` : `✓ ${owner}: ${op} ${option}`);
}
/** El jugador p0 decide; el resto del grupo vota lo mismo y, si hay un sacrificio voluntario, se ofrece p0. */
function choose(id: string): void {
  if (!run?.event?.v2) return;
  const mode = activeEvent2(run)!.def.mode;
  const pick = narrativePick(run, 'p0');
  if (pick) step('p0', 'pick', id);
  else if (mode === 'individual') step('p0', 'choose', id);
  else {
    const control = narrativeControls(run, 'p0').find((c) => c.id === id);
    if (control?.op) step('p0', control.op, id.replace(/:pass$/, ''));
    else for (const p of run.event.v2.participants) step(p.owner, 'vote', id);
    if (control?.op) for (const p of run.event.v2.participants.slice(1)) step(p.owner, 'pass', id.replace(/:pass$/, ''));
  }
  settleEvent2(run, 'p0', run.heroes.map((h) => h.owner));
  render();
}
function proceed(): void {
  if (!run?.event?.v2) return;
  for (const p of run.event.v2.participants) if (p.receipt && !p.receipt.continued) step(p.owner, 'continue', p.receipt.id);
  if (settleEvent2(run, 'p0', run.heroes.map((h) => h.owner))) leaveNode(run);
  render();
}
function fight(result: 'win' | 'lose'): void {
  if (!run?.combat) return;
  run.combat.over = result;
  finishFight(run);
  log.push(result === 'win' ? '✓ Victoria simulada' : '✗ Derrota simulada');
  render();
}
function meta(a: MetaAction): void { const err = metaAction(run!, 'p0', a); log.push(err ? `✗ ${err}` : '✓ Recompensa aplicada'); render(); }

function heroSheet(h: HeroSave): string {
  const spells = [...(learnedOf(h))].map((id) => `${SPELLS[id]?.name ?? id}${h.ups[id]?.length ? ` +${h.ups[id]!.length}` : ''}`).join(', ') || '—';
  const runes = Object.entries(h.skillRunes ?? {}).flatMap(([sp, sr]) => [sr.mod, sr.tf].filter(Boolean).map((id) => `${RUNES2[id!]?.name} (${RUNES2[id!]?.rarity}) · ${SPELLS[sp]?.name}`)).join(', ') || '—';
  const boons = Object.entries(h.boon).filter(([, v]) => v).map(([k, v]) => `${k} ${v! > 0 ? '+' : ''}${v}`).join(', ') || '—';
  return `<article class="hero"><h3>${esc(h.name)} · ${esc(CLASSES[h.cls].name)}</h3>
    <p>Vida ${h.hp}/${heroMaxHp(h)} · Oro ${h.gold} · Escofinas ${h.escofinas ?? 0} · Consumibles ${esc(JSON.stringify(h.bag2))}</p>
    <p><b>Hechizos aprendidos:</b> ${esc(spells)}</p><p><b>Runas:</b> ${esc(runes)}</p>
    <p><b>Reliquias:</b> ${esc(h.relics.map((r) => RELIC_CATALOG[r]?.name ?? r).join(', ') || '—')}</p>
    <p><b>Atributos de la expedición:</b> ${esc(boons)}</p>
    <p><b>Efectos temporales:</b> ${esc((h.eventFx ?? []).map(tempText).join(' · ') || '—')}</p>
    <p><b>Disparadores:</b> ${esc((h.eventTriggers ?? []).join(', ') || '—')} · <b>Marcas internas:</b> ${esc((h.eventMarks ?? []).join(', ') || '—')}</p></article>`;
}

function pending(h: HeroSave): string {
  if (h.owner !== 'p0') return '';
  const out: string[] = [];
  h.bossOffer?.forEach((o, i) => {
    const label = o.kind === 'up' ? `Mejorar ${SPELLS[o.spell]?.name}${o.more ? ` (+${o.more})` : ''}` : o.kind === 'spell' ? `Aprender ${SPELLS[o.id]?.name}${o.swap ? ' (sustituye)' : ''}` : o.kind;
    const replace = o.kind === 'spell' && o.swap ? learnedOf(h)[0] : undefined;
    out.push(`<button data-meta='${JSON.stringify({ a: 'bossreward', idx: i, ...(replace ? { replace } : {}) })}'>${esc(label)}${replace ? ` → sustituye ${esc(SPELLS[replace]?.name ?? replace)}` : ''}</button>`);
  });
  const offer = h.runeOffers?.[0];
  if (offer) offer.runes.forEach((id, idx) => {
    const sk = compatibleSkills(h, runeSkills(h), RUNES2[id]!)[0];
    if (sk) out.push(`<button data-meta='${JSON.stringify({ a: 'rune', op: 'apply', idx, spell: sk.id, replace: true })}'>Engarzar ${esc(RUNES2[id]!.name)} (${RUNES2[id]!.rarity}) en ${esc(SPELLS[sk.id]?.name ?? sk.id)}</button>`);
  });
  return out.length ? `<section class="pending"><h3>Recompensas por elegir</h3>${out.join('')}</section>` : '';
}

function render(): void {
  const def = NARRATIVE_EVENTS[cfg.id]!;
  const scene = EVENT_SCENES[def.sceneId];
  let stage = '';
  if (run?.phase === 'event' && run.event?.v2) {
    const cur = NARRATIVE_EVENTS[run.event.id]!;
    const p = run.event.v2.participants.find((x) => x.owner === 'p0');
    const pick = narrativePick(run, 'p0');
    const options = pick ? pick.options.map((o) => ({ ...o, op: 'pick' })) : narrativeControls(run, 'p0');
    stage = `<h2>${esc(cur.title)}</h2><p class="story">${esc(cur.intro)}</p>
      ${p?.receipt ? `<p class="story">${esc(p.result ?? '')}</p><ul class="receipt">${run.event.v2.participants.map((x) => `<li><b>${esc(run!.heroes.find((h) => h.owner === x.owner)!.name)}:</b> ${esc((x.receipt?.consequences ?? []).map((c) => c.kind === 'note' ? c.text : `${c.amount > 0 ? '+' : ''}${c.amount} ${c.stat ?? c.item ?? c.kind}`).join(' · ') || 'Sin cambios')}</li>`).join('')}</ul>
        <button class="primary" data-proceed>Continuar</button>`
      : `${pick ? `<p>Selección: elige ${pick.count - pick.chosen.length}.</p>` : ''}<div class="options">${options.map((o) => `<button data-choose="${esc(o.id)}" ${o.disabled ? 'disabled' : ''}>${esc(o.label)}</button>`).join('')}</div>`}`;
  } else if (run?.phase === 'combat' && run.combat) {
    const foes = run.combat.units.filter((u) => u.team !== 'hero');
    stage = `<h2>Combate especial · ${esc(run.eventFight?.source ?? 'combate')}${run.eventFight?.wave ? ` · oleada ${run.eventFight.wave + 1}` : ''}</h2>
      <ul>${foes.map((u) => `<li>${esc(u.name)} · ${u.hp} PV${u.traits?.filter((t) => t.startsWith('ev_')).length ? ` · ${esc(u.traits!.filter((t) => t.startsWith('ev_')).join(', '))}` : ''}</li>`).join('')}</ul>
      <p>Héroes: ${run.combat.units.filter((u) => u.team === 'hero' && u.owner).map((u) => `${esc(u.name)} (escudo ${u.shield}, daño +${u.power}, PA ${u.maxAp + u.apMod})`).join(' · ')}</p>
      <button class="primary" data-fight="win">Simular victoria</button> <button data-fight="lose">Simular derrota</button>`;
  } else if (run) {
    stage = `<h2>${run.phase === 'lost' ? 'Expedición perdida' : 'De vuelta en el mapa'}</h2><p>${esc(run.note ?? '')}</p>${run.report?.loot.length ? `<ul>${run.report.loot.map((l) => `<li>${esc(l.name)}</li>`).join('')}</ul>` : ''}`;
  }
  app.innerHTML = `<header><h1>Acontecimientos de las Catacumbas · Pruebas</h1><p>Entorno aislado: expediciones en memoria con el motor real; nada se guarda ni pasa a partidas normales.</p></header>
  <section class="controls">
    <label>Acontecimiento <select id="ev">${events.map((e) => `<option value="${e.id}" ${e.id === cfg.id ? 'selected' : ''}>${e.id} · ${esc(e.title)}${continuations.has(e.id) ? ' (continuación)' : ''} · ${e.mode === 'individual' ? 'individual' : 'colectivo'}</option>`).join('')}</select></label>
    <label>Héroe <select id="cls">${PLAYABLE.map((c) => `<option value="${c}" ${c === cfg.cls ? 'selected' : ''}>${esc(CLASSES[c].name)}</option>`).join('')}</select></label>
    <label>Grupo <input id="party" type="number" min="1" max="4" value="${cfg.party}"></label>
    <label>Vida % <input id="hp" type="number" min="1" max="100" value="${cfg.hp}"></label>
    <label>Oro <input id="gold" type="number" min="0" value="${cfg.gold}"></label>
    <label>Escofinas <input id="escofinas" type="number" min="0" value="${cfg.escofinas}"></label>
    <label>Hechizos aprendidos <input id="learned" type="number" min="0" max="3" value="${cfg.learned}"></label>
    <label>Runas <input id="runes" type="number" min="0" max="4" value="${cfg.runes}"></label>
    <label>Reliquias comunes <input id="relics" type="number" min="0" max="4" value="${cfg.relics}"></label>
    <label>Semilla <input id="seed" type="number" min="1" value="${cfg.seed}"></label>
    ${cfg.id === 'EVR.005.B' ? '' : ''}<span id="variant-slot"></span>
    <button class="primary" id="reset">Preparar / reiniciar escenario</button>
  </section>
  <main class="stage" style="--bg:url('${scene?.background ?? ''}')">${stage}</main>
  <section class="heroes">${run ? run.heroes.map((h) => heroSheet(h) + pending(h)).join('') : ''}</section>
  <section class="log"><h3>Registro</h3><pre>${esc(log.join('\n'))}</pre></section>`;
  if (cfg.id === 'EVR.005.B') app.querySelector('#variant-slot')!.append(variantLabel);
}

const variant = document.createElement('select');
variant.innerHTML = '<option value="hierro">Corona de hierro</option><option value="plata">Corona de plata</option>';
const variantLabel = document.createElement('label');
variantLabel.append('Variante ', variant);

app.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('button');
  if (!el || el.hasAttribute('disabled')) return;
  if (el.id === 'reset') { read(); prepare(); }
  else if (el.dataset.choose) choose(el.dataset.choose);
  else if (el.dataset.proceed !== undefined) proceed();
  else if (el.dataset.fight) fight(el.dataset.fight as 'win' | 'lose');
  else if (el.dataset.meta) meta(JSON.parse(el.dataset.meta) as MetaAction);
});
app.addEventListener('change', (e) => { if ((e.target as HTMLElement).id === 'ev') { read(); prepare(); } });
function read(): void {
  const val = (id: string) => (app.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`)?.value ?? '');
  cfg.id = val('ev') || cfg.id; cfg.cls = (val('cls') || cfg.cls) as ClassId;
  for (const k of ['party', 'hp', 'gold', 'escofinas', 'learned', 'runes', 'relics', 'seed'] as const) cfg[k] = Math.max(0, Number(val(k)) || 0);
  cfg.party = Math.min(4, Math.max(1, cfg.party)); cfg.hp = Math.min(100, Math.max(1, cfg.hp)); cfg.seed = Math.max(1, cfg.seed);
}
const fromHash = decodeURIComponent(location.hash.slice(1));
if (NARRATIVE_EVENTS[fromHash]) cfg.id = fromHash;
prepare();
