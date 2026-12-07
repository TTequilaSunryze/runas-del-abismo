import { combatRuneDetails, combatRuneSlots } from './runes2';
import './combatHud.css';
import './stageCombat.css';
import { aimProblem, aimRange } from '../render/targeting';
// Pantalla de combate: tablero, orden de iniciativa, barra de hechizos y registro.
import { CLASSES, PLAYABLE } from '../core/classes/classes';
import { allRooms, gearless, isTraining, labOn, labSceneOf, labSetupOf, type LabCheat, type LabSetup } from '../game/run';
import { stageOf } from '../game/stages';
import { MAX_LEVEL } from '../core/classes/classes';
import { ENEMIES } from '../content/enemies';
import { ZONES } from '../content/zones';
import { ZONE_SHORT } from '../game/salas';
import { enemyOptions } from './editor';
import { canRooms, canTest, isCreatorAccount } from '../game/meta';
import type { ClassId } from '../core/state';
import { SPELLS } from '../core/classes/spells';
import { avatarDamagePct, isAvatar, isMetamorph, META as MUTATION_META, MUTATIONS, mutationCount, mutationOption, mutationSpell, REGIONS, sacrificedThisTurn } from '../core/combat/metamorphosis';
import { castProblem, MAG_MAX, apCost, current, furyCrit, furyPower, getUnit, scytheBonus, spellOf } from '../core/combat/engine';
import { archerShotInfo, resourcePips, specialtyPanel } from './classCombatHud';
import { marksOf } from '../core/combat/marks';
import { ASTRAL, isAstralUnit, maxOrbs, orbsOfOwner } from '../core/combat/astral';
import { canProgram, echoCapacity, echoesOf, isEchoUnit } from '../core/combat/shadowEchoes';
import { BULLETS, BULLET_INFO, drumCap, drumOf, isBullet, isDrumUnit, nextFusion, type Bullet } from '../core/combat/drum';
import { CIRCUIT, fortressBank, heroDmg, geoBonusReady, isCircuitUnit, maxNodes, nodesOf } from '../core/combat/circuits';
import type { CombatState, Unit } from '../core/state';
import { OMENS } from '../content/modes';
import type { GameEvent } from '../core/state';
import { Board, STATUS_NAME, setAuxFast } from '../render/board';
import { paceOf } from '../game/pace';
import { esc, store, tip, ui, type LogEntry } from './ctx';
import { statusGi } from './gameicons';
import { TRAIT_TEXT, statusChipHtml, statusTipHtml, unitSheet, unitThumb } from './inspect';
import { STATUSES } from '../core/statuses';
import type { StatusKind } from '../core/state';
import { spellIcon, spellTip } from './icons';
import { blessingBar, escofinas, sysButtons } from './panels';

/** Registro de combate: quién lanza qué, a quién golpea, cuánto daño y qué efectos deja (con colores y detalle al pasar el ratón). */
export function addLog(events: GameEvent[]): void {
  const c = ui.session?.run?.combat;
  if (!c) return;
  const n = (id: number): string => { const u = getUnit(c, id); return `<b class="${u?.team === 'hero' ? 'lh' : 'le'}" data-act="uinspect" data-id="${id}">${esc(u?.name ?? '?')}</b>`; };
  const at = Date.now();
  for (const e of events) {
    let s = '';
    if (e.t === 'turn') s = `<div class="lturn">— Turno de ${n(e.unit)} · ronda ${e.round} —</div>`;
    else if (e.t === 'cast') { const d = SPELLS[e.spell]; const echo = e.echo; s = `<div class="lcast ${echo ? 'lecho' : ''}" ${d ? tip(spellTip(d)) : ''}>${d ? spellIcon(d, false) : '✦'}<span>${n(e.unit)} ${echo ? 'repite (eco rúnico)' : 'lanza'} <b class="lsp">${esc(d?.name ?? e.spell)}</b></span></div>`; }
    else if (e.t === 'damage') {
      const src = e.source && !SPELLS[e.source] && e.source !== 'melee' ? (SOURCE_NAME[e.source] ?? e.source) : '';
      const detail = `<b>${e.amount} de daño</b>${e.crit ? ' · crítico' : ''}${e.absorbed ? `<div class="sm">${e.absorbed} los absorbió el escudo</div>` : ''}${src ? `<div class="sm">Origen: ${esc(src)}</div>` : ''}${e.source && STATUS_OF_SOURCE[e.source] ? `<div class="sm dim">${esc(STATUSES[STATUS_OF_SOURCE[e.source]!]!.text)}</div>` : ''}`;
      s = `<div class="lfx ${e.crit ? 'kcrit' : 'kdmg'}" ${tip(detail)}>↳ ${n(e.unit)} <b class="ldmg">−${e.amount} PV</b>${e.crit ? ' <span class="lcrit">¡crítico!</span>' : ''}${e.absorbed ? ` <span class="lsh">(${e.absorbed} al escudo)</span>` : ''}${src ? ` <span class="dim">· ${e.source && STATUS_OF_SOURCE[e.source] ? statusGi(STATUS_OF_SOURCE[e.source]!) : ''}${esc(src)}</span>` : ''}</div>`;
    }
    else if (e.t === 'heal') s = `<div class="lfx kheal">↳ ${n(e.unit)} <b class="lheal">+${e.amount} PV</b></div>`;
    else if (e.t === 'shield') s = `<div class="lfx kshield">↳ ${n(e.unit)} <b class="lsh">+${e.amount} escudo</b></div>`;
    else if (e.t === 'status') { const st = STATUSES[e.kind]; const u = getUnit(c, e.unit); s = `<div class="lfx kst" style="--st:${st?.color ?? '#c9a0ff'}" ${tip(statusTipHtml(e.kind, e.turns, u?.statuses[e.kind]?.stacks ?? 1, u))}>↳ ${n(e.unit)}: ${statusGi(e.kind, st?.icon ?? '')}<span class="lst">${esc(STATUS_NAME[e.kind] ?? e.kind)}</span> <span class="dim">(${e.turns} t.)</span> <span class="lwhy">${esc(shortRule(e.kind))}</span></div>`; }
    else if (e.t === 'push') s = `<div class="lfx">↳ ${n(e.unit)} es desplazado</div>`;
    else if (e.t === 'skip') s = `<div class="lfx kctl">↳ ${n(e.unit)} pierde el turno</div>`;
    else if (e.t === 'death') s = `<div class="ldeath">✝ ${n(e.unit)} cae</div>`;
    else if (e.t === 'summon') s = `<div class="lfx bad">✦ Aparece ${n(e.unit)}</div>`;
    else if (e.t === 'trap') s = `<div class="lfx">↳ ${n(e.unit)} pisa unas púas</div>`;
    else if (e.t === 'explode' && e.astral) s = `<div class="lfx bad">${e.astral.kind === 'nova' ? '✦ Estallido astral' : '✦ Resonancia cinética'}</div>`;
    else if (e.t === 'explode') s = `<div class="lfx bad">💥 ${n(e.unit)} explota</div>`;
    else if (e.t === 'split') s = `<div class="lfx bad">${n(e.unit)} se divide</div>`;
    else if (e.t === 'blink') s = `<div class="lfx bad">${n(e.unit)} aparece de las sombras</div>`;
    else if (e.t === 'snare') s = `<div class="lfx kctl">↳ ${n(e.unit)} cae en un cepo</div>`;
    else if (e.t === 'drain' && (e.ap < 0 || e.mp < 0)) s = `<div class="lfx kctl">↳ ${n(e.unit)} pierde ${[e.ap ? `<b class="lap">${-e.ap} PA</b>` : '', e.mp ? `<b class="lmp">${-e.mp} PM</b>` : ''].filter(Boolean).join(' y ')}</div>`;
    else if (e.t === 'drain' && (e.ap > 0 || e.mp > 0)) s = `<div class="lfx">↳ ${n(e.unit)} gana ${[e.ap ? `<b class="lap">${e.ap} PA</b>` : '', e.mp ? `<b class="lmp">${e.mp} PM</b>` : ''].filter(Boolean).join(' y ')}</div>`;
    else if (e.t === 'resist') s = `<div class="lfx">↳ ${n(e.unit)}: ${esc(e.what)}</div>`;
    else if (e.t === 'revive') s = `<div class="lfx lheal">${n(e.unit)} vuelve a la vida</div>`;
    else if (e.t === 'stuck') s = `<div class="lfx">↳ ${n(e.unit)} queda atrapado en el charco</div>`;
    else if (e.t === 'devour') s = `<div class="lfx bad">${n(e.unit)} devora un cadáver</div>`;
    else if (e.t === 'raise') s = `<div class="lfx bad">${n(e.unit)} alza a un muerto</div>`;
    else if (e.t === 'soul') s = `<div class="lfx">💀 ${n(e.unit)} cosecha un alma${e.armor ? ` (+${e.armor} armadura)` : ''}</div>`;
    else if (e.t === 'caged') s = `<div class="lfx">↳ ${n(e.unit)} choca con la caja</div>`;
    else if (e.t === 'detonate') s = `<div class="lfx">💥 ${n(e.unit)} detona ${e.amount}</div>`;
    else if (e.t === 'note') s = `<div class="lfx lnote ${/runa|Eco|eco|sinergia|Condena/i.test(e.text) ? 'krune' : ''}">${esc(e.text)}</div>`;
    else if (e.t === 'phase') s = `<div class="lturn bad">¡Segunda fase: ${n(e.unit)}!</div>`;
    else if (e.t === 'bossEnter') s = `<div class="lturn bad">👑 ¡${n(e.unit)} entra en combate!</div>`;
    else if (e.t === 'over') s = `<div class="lturn"><b>${e.result === 'win' ? '¡Victoria!' : 'Derrota'}</b></div>`;
    if (s) ui.log.push({ at, k: 'c', html: s });
    if (e.t === 'cast') { const d = SPELLS[e.spell]; const u = getUnit(c, e.unit); if (d && u) ui.toast = { text: `${esc(u.name)} · ${esc(d.name)}${e.echo ? ' (eco)' : ''}`, team: u.team, at: Date.now() }; }
  }
  ui.log.splice(0, Math.max(0, ui.log.length - 200));
}

/** Fuentes de daño que son un estado (para explicar de dónde sale ese daño). */
const STATUS_OF_SOURCE: Record<string, StatusKind> = { burn: 'burn', poison: 'poison', bleed: 'bleed', condena: 'doom', marca: 'deathmark' };
/** La regla del estado en pocas palabras, para el propio registro (el detalle completo va en el tooltip). */
function shortRule(kind: StatusKind): string {
  const t = STATUSES[kind]?.text ?? '';
  const first = t.split(/(?<=\.)\s/)[0] ?? t;
  return first.length > 70 ? `${first.slice(0, 68)}…` : first;
}

const SOURCE_NAME: Record<string, string> = { charm: 'encanto', burn: 'quemadura', poison: 'veneno', bleed: 'sangrado', thorns: 'espinas', bomb: 'explosión', vacio: 'estallido del vacío', volcan: 'estallido', marca: 'Marca de la muerte', fire: 'fuego', abyss: 'caída al abismo', trap: 'púas' };


/** Estado del panel del laboratorio (borrador del montaje, herramienta de clic e invocación elegida). */
const lab = { draft: null as LabSetup | null, tool: null as null | 'spawn' | 'remove', kind: 'esqueleto', team: 'enemy' as 'enemy' | 'hero', room: '', html: '' };
const GEAR = ['Sin objetos', 'Comunes o mejores', 'Poco comunes o mejores', 'Raros o mejores', 'Legendarios'];

/** Texto de la sala creada que ya cerró este jugador. */
let introSeen = '';
export function closeIntro(key: string): void { introSeen = key; document.getElementById('intromodal')?.remove(); }
/** Recompensa extra de una sala creada, en palabras. */
export function rewardText(r: NonNullable<CombatState['reward']>): string {
  const RAR = ['común o mejor', 'poco común o mejor', 'raro o mejor', 'legendario'];
  return [r.gold ? `${r.gold} de oro` : '', r.item !== undefined ? `un objeto ${RAR[r.item] ?? ''}` : '', r.relic ? `una reliquia${r.relic >= 2 ? ' rara' : ''}` : '', r.escofinas ? `${r.escofinas} Escofina${r.escofinas > 1 ? 's' : ''} de Eco` : ''].filter(Boolean).join(', ') + ' para cada uno';
}

/** Objetivo y refuerzos de las salas creadas. */
function goalHtml(c: CombatState): string {
  const out: string[] = [];
  if (c.goal?.kind === 'survive') out.push(`<span class="pill sm" ${tip('Ganáis al aguantar estas rondas (o acabando antes con todos los enemigos).')}>🎯 Sobrevivid: ronda ${Math.min(c.round, c.goal.rounds)}/${c.goal.rounds}</span>`);
  if (c.goal?.kind === 'targets' && c.units.some((u) => u.goal)) out.push(`<span class="pill sm" ${tip('Ganáis al acabar con los enemigos marcados con ★.')}>★ Objetivos: ${c.units.filter((u) => u.goal && u.hp > 0).length} en pie</span>`);
  const next = c.waves?.[0];
  if (next) out.push(`<span class="pill sm bad" ${tip('Llegan más enemigos al empezar esa ronda (o en cuanto no quede ninguno).')}>⚠ Refuerzos: ronda ${next.round}${c.waves!.length > 1 ? ` (+${c.waves!.length - 1} oleada${c.waves!.length > 2 ? 's' : ''})` : ''}</span>`);
  return out.join('');
}

/** Laboratorio del creador: montaje, escenario, invocar, IA y trucos. */
function trainingTools(c: CombatState): string {
  const run = ui.session!.run!;
  const st = labSetupOf(run), sc = labSceneOf(run), d = (lab.draft ??= { ...st, heroes: [...st.heroes] });
  const dummies = c.units.filter((u) => u.hp > 0 && u.traits?.includes('dummy'));
  const dmg = dummies.reduce((n, x) => n + (x.maxHp - x.hp), 0);
  const sel = (name: string, opts: Array<[string | number, string]>, v: string | number): string => `<select data-labset="${name}">${opts.map(([k, txt]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${esc(txt)}</option>`).join('')}</select>`;
  const changedSetup = JSON.stringify(d) !== JSON.stringify(st);
  const rooms = allRooms();
  if (!rooms.some((r) => r.id === lab.room)) lab.room = (sc.kind === 'room' ? sc.id : rooms.at(-1)?.id) ?? '';
  const ai = labOn(run, 'puppet') ? 'puppet' : labOn(run, 'still') ? 'still' : 'normal';
  const on = (k: LabCheat): string => (labOn(run, k) ? 'on' : '');
  const sceneName = sc.kind === 'room' ? `Sala: ${rooms.find((r) => r.id === sc.id)?.name ?? '?'}` : sc.kind === 'fight' ? (sc.fight === 'boss' ? `Jefe: ${ENEMIES[ZONES[st.zone]?.bosses[sc.boss ?? 0]?.id ?? '']?.name ?? '?'}` : `${sc.fight === 'elite' ? 'Élite' : 'Combate'} de la zona ${st.zone + 1}`) : 'Muñecos';
  return `<div class="labsec"><div class="lbl">👥 Montaje</div>
      <div class="labrow">${[0, 1, 2, 3].map((i) => sel(`hero${i}`, [...(i ? [['', '—'] as [string, string]] : []), ...PLAYABLE.map((k) => [k, CLASSES[k].name] as [string, string])], d.heroes[i] ?? '')).join('')}</div>
      <div class="labrow sm">Nivel ${sel('level', Array.from({ length: MAX_LEVEL }, (_, i) => [i + 1, String(i + 1)]), d.level)} Zona ${sel('zone', ZONE_SHORT.map((z, i) => [i, `${i + 1} · ${z}`]), d.zone)}</div>
      <div class="labrow sm">Ascensión ${sel('asc', Array.from({ length: 11 }, (_, i) => [i, String(i)]), d.asc)} Profundidad ${sel('depth', Array.from({ length: 6 }, (_, i) => [i, i ? `sala ${i + 1}` : 'primera sala']), d.depth)}</div>
      ${gearless(run) ? '' : `<div class="labrow sm">Objetos ${sel('gear', GEAR.map((g, i) => [i - 1, g]), d.gear)}</div>`}
      <button class="mini ${changedSetup ? 'pri' : ''}" data-act="labsetup" ${changedSetup ? '' : 'disabled'}>Aplicar montaje</button></div>
    <div class="labsec"><div class="lbl">🗺️ Escenario <span class="dim sm">· ${esc(sceneName)}</span></div>
      <div class="labrow"><button class="mini" data-act="labscene" data-id='{"kind":"dummies"}'>🎯 Muñecos</button><button class="mini" data-act="labscene" data-id='{"kind":"fight","fight":"combat"}'>⚔️ Combate</button><button class="mini" data-act="labscene" data-id='{"kind":"fight","fight":"elite"}'>☠️ Élite</button><button class="mini" data-act="train" data-id="replay">↺ Repetir</button></div>
      <div class="labrow">${ZONES.map((z) => z.bosses.map((b, bi) => `<button class="mini" data-act="labboss" data-id="${ZONES.indexOf(z)}:${bi}" title="Zona ${ZONES.indexOf(z) + 1}">👑 ${esc(ENEMIES[b.id]?.name ?? b.id)}</button>`).join('')).join('')}</div>
      ${rooms.length ? `<div class="labrow"><select data-labset="room">${rooms.map((r) => `<option value="${esc(r.id)}" ${r.id === lab.room ? 'selected' : ''}>${esc(r.name)} · Z${r.zone + 1}</option>`).join('')}</select><button class="mini" data-act="labroom">Cargar sala</button>${sc.kind === 'room' && canRooms() ? `<button class="mini" data-act="editor" data-id="${esc(sc.id)}">🛠️ Editarla</button>` : ''}</div>` : '<div class="dim sm">Aún no has creado salas: ábrelas desde el Editor de salas.</div>'}
      <div class="dim sm">Combate, élite y jefes salen como en una expedición, con la zona y profundidad del montaje.</div></div>
    <div class="labsec"><div class="lbl">✨ Invocar</div>
      <div class="labrow"><select data-labset="kind">${enemyOptions(lab.kind)}</select>${sel('team', [['enemy', 'Enemigo'], ['hero', 'Aliado']], lab.team)}</div>
      <div class="labrow"><button class="mini ${lab.tool === 'spawn' ? 'on' : ''}" data-act="labtool" data-id="spawn">📍 Colocar con clic</button><button class="mini ${lab.tool === 'remove' ? 'on' : ''}" data-act="labtool" data-id="remove">❌ Quitar con clic</button><button class="mini" data-act="train" data-id="kill">💀 Matar enemigos</button></div>
      ${lab.tool ? `<div class="sm good">${lab.tool === 'spawn' ? 'Haz clic en el tablero para colocarlo' : 'Haz clic en un personaje para quitarlo'} · clic otra vez en el botón para volver a jugar</div>` : ''}</div>
    <div class="labsec"><div class="lbl">🤖 IA de los enemigos</div>
      <div class="labrow"><button class="mini ${ai === 'normal' ? 'on' : ''}" data-act="train" data-id="aimode:normal">Normal</button><button class="mini ${ai === 'still' ? 'on' : ''}" data-act="train" data-id="aimode:still">Quieta</button><button class="mini ${ai === 'puppet' ? 'on' : ''}" data-act="train" data-id="aimode:puppet">🎮 La llevas tú</button></div>
      ${ai !== 'normal' ? '<div class="labrow"><button class="mini" data-act="train" data-id="ai">▶ Que juegue la IA este turno</button><button class="mini" data-act="train" data-id="skip">⏭ Pasar turno</button></div>' : ''}
      <div class="dim sm">${ai === 'puppet' ? 'En el turno de cada enemigo mueves y lanzas sus ataques tú, con su barra de hechizos.' : ai === 'still' ? 'Los enemigos esperan: pasa su turno o deja que juegue la IA.' : 'Los enemigos juegan solos.'}</div></div>
    ${canTest() ? '<div class="labsec"><div class="lbl">📊 Telemetría</div><div class="labrow"><button class="mini" data-act="telemetry">📊 Abrir telemetría</button></div></div>' : ''}
    ${isCreatorAccount() ? '<div class="labsec"><div class="lbl">⚖️ Equilibrio</div><div class="labrow"><button class="mini" data-act="balance">⚖️ Ajustar héroes, habilidades y enemigos</button></div></div>' : ''}
    <div class="labsec"><div class="lbl">🧪 Trucos</div>
      <div class="labrow"><button class="mini ${on('god')}" data-act="train" data-id="flag:god">❤️ Vida infinita</button><button class="mini ${on('ap')}" data-act="train" data-id="flag:ap">⚡ PA y PM infinitos</button><button class="mini ${on('cd')}" data-act="train" data-id="flag:cd">⏱️ Sin esperas</button></div>
      <div class="labrow"><button class="mini" data-act="train" data-id="refill">⚡ Recargar</button><button class="mini" data-act="train" data-id="cd">⏱️ Reiniciar esperas</button><button class="mini" data-act="train" data-id="heal">💚 Curar todo</button></div>
      <div class="labrow sm">Muñeco a ${[1, 2, 3, 4, 6, 8].map((n) => `<button class="mini" data-act="train" data-id="dummy:${n}">${n}</button>`).join('')} · daño a muñecos: <b>${dmg}</b></div></div>`;
}

/** Repinta el panel del laboratorio (solo si cambia: así no se cierra un desplegable abierto) y engancha los clics del tablero. */
function paintLab(): void {
  const s = ui.session, c = s?.run?.combat, board = ui.board;
  if (!s || !c || !board) return;
  const tb = document.getElementById('train');
  if (!tb) { board.pick = null; return; }
  const html = trainingTools(c);
  if (html !== lab.html || !tb.innerHTML) { tb.innerHTML = html; lab.html = html; }
  board.pick = lab.tool ? (p) => { s.act({ a: 'train', op: lab.tool === 'spawn' ? `spawn:${lab.kind}:${p.x}:${p.y}:${lab.team}` : `remove:${p.x}:${p.y}` }); } : null;
}

/** Cambios en los desplegables del laboratorio. */
document.addEventListener('change', (ev) => {
  const el = ev.target as HTMLSelectElement;
  const k = el.dataset?.labset;
  if (!k || !ui.session?.run) return;
  const run = ui.session.run, d = (lab.draft ??= { ...labSetupOf(run) });
  if (k.startsWith('hero')) { const i = Number(k.slice(4)); const h = [...d.heroes]; if (el.value) h[i] = el.value as ClassId; else h.splice(i, 1); d.heroes = h.filter(Boolean).slice(0, 4); }
  else if (k === 'kind') { lab.kind = el.value; lab.tool = 'spawn'; }
  else if (k === 'team') lab.team = el.value === 'hero' ? 'hero' : 'enemy';
  else if (k === 'room') lab.room = el.value;
  else (d as unknown as Record<string, number>)[k] = Number(el.value);
  paintLab();
});

/** Botones del laboratorio que no son una acción directa sobre el combate. */
export function labClick(act: string, id: string): boolean {
  const s = ui.session, run = s?.run;
  if (!s || !run || !isTraining(run)) return false;
  if (act === 'labsetup') { if (lab.draft) s.act({ a: 'train', op: `setup:${JSON.stringify(lab.draft)}` }); lab.draft = null; }
  else if (act === 'labscene') { lab.tool = null; s.act({ a: 'train', op: `scene:${id}` }); }
  else if (act === 'labboss') { const [z, b] = id.split(':').map(Number); lab.draft = { ...(lab.draft ?? labSetupOf(run)), zone: z! }; s.act({ a: 'train', op: `setup:${JSON.stringify(lab.draft)}` }); s.act({ a: 'train', op: `scene:${JSON.stringify({ kind: 'fight', fight: 'boss', boss: b })}` }); lab.draft = null; }
  else if (act === 'labroom') { if (lab.room) s.act({ a: 'train', op: `scene:${JSON.stringify({ kind: 'room', id: lab.room })}` }); lab.draft = null; }
  else if (act === 'labtool') lab.tool = lab.tool === id ? null : id as 'spawn' | 'remove';
  else return false;
  paintLab();
  return true;
}

/** Las barras superior e inferior miden según la pantalla: el CSS las usa para colocar el tablero y las ventanas. */
function fitCombat(): void {
  const info = document.getElementById('info'), hud = document.getElementById('hud');
  if (!info || !hud) return;
  ui.root.style.setProperty('--ctop', `${info.offsetHeight}px`);
  ui.root.style.setProperty('--chud', `${hud.offsetHeight}px`);
}
if (typeof window !== 'undefined') window.addEventListener('resize', () => { if (ui.screen === 'combat') { fitCombat(); placeLogWin(); } });

// ---------- cámara del tablero: zoom con la rueda y desplazamiento arrastrando con el botón central (o Alt + arrastrar) ----------
const view = { z: 1, x: 0, y: 0 };
const ZMIN = 1, ZMAX = 2.6;
function applyView(): void {
  const cv = document.getElementById('cv');
  if (!cv) return;
  // ART.MAP.POC.01: el escenario ilustrado tiene la cámara fija (ocupa toda la pantalla)
  if (ui.root.classList.contains('stagemode')) { view.z = 1; view.x = 0; view.y = 0; }
  if (view.z <= ZMIN) { view.z = ZMIN; view.x = 0; view.y = 0; }
  cv.style.transform = view.z === 1 ? '' : `translate(${view.x}px, ${view.y}px) scale(${view.z})`;
  document.getElementById('zoomlbl')?.replaceChildren(`${Math.round(view.z * 100)}%`);
}
export function zoomBoard(dir: number, cx?: number, cy?: number): void {
  const st = document.getElementById('cstage');
  if (!st) return;
  const r = st.getBoundingClientRect();
  const px = (cx ?? r.left + r.width / 2) - (r.left + r.width / 2), py = (cy ?? r.top + r.height / 2) - (r.top + r.height / 2);
  const z0 = view.z, z1 = Math.max(ZMIN, Math.min(ZMAX, dir === 0 ? 1 : z0 * (dir > 0 ? 1.15 : 1 / 1.15)));
  // el punto bajo el ratón se queda quieto al hacer zoom
  view.x = px - ((px - view.x) * z1) / z0; view.y = py - ((py - view.y) * z1) / z0; view.z = z1;
  applyView();
}
function installCamera(st: HTMLElement): void {
  st.addEventListener('wheel', (e) => { e.preventDefault(); if (ui.root.classList.contains('stagemode')) return; zoomBoard(e.deltaY < 0 ? 1 : -1, e.clientX, e.clientY); }, { passive: false });
  let pan: { x: number; y: number; vx: number; vy: number } | null = null;
  st.addEventListener('pointerdown', (e) => { if (e.button === 1 || (e.button === 0 && e.altKey)) { e.preventDefault(); pan = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }; st.setPointerCapture(e.pointerId); st.classList.add('panning'); } });
  st.addEventListener('pointermove', (e) => { if (!pan) return; view.x = pan.vx + e.clientX - pan.x; view.y = pan.vy + e.clientY - pan.y; if (view.z > 1) applyView(); });
  const stop = (): void => { pan = null; st.classList.remove('panning'); };
  st.addEventListener('pointerup', stop); st.addEventListener('pointercancel', stop);
  st.addEventListener('auxclick', (e) => { if (e.button === 1) e.preventDefault(); });
}

// ---------- ventana del registro: se arrastra por la cabecera, cambia de tamaño y de opacidad, y se recuerda ----------
interface LogWin { x: number; y: number; w: number; h: number; op: number; tab: 'all' | 'c' | 'g' }
const LOGWIN_KEY = 'rda_logwin';
const logWin: LogWin = (() => {
  const def: LogWin = { x: -1, y: -1, w: -1, h: -1, op: 1, tab: 'all' };
  try { const v = JSON.parse(store.get(LOGWIN_KEY) ?? 'null') as Partial<LogWin> | null; return v ? { ...def, ...v, op: Math.max(0.25, Math.min(1, Number(v.op) || def.op)) } : def; } catch { return def; }
})();
let logSize = { w: 0, h: 0 };
const saveLogWin = (): void => store.set(LOGWIN_KEY, JSON.stringify(logWin));
/** Coloca la ventana del registro (por defecto, a la derecha encima de la barra) sin dejarla fuera de la pantalla. */
function placeLogWin(): void {
  const w = document.getElementById('clogwin');
  if (!w) return;
  const top = parseFloat(getComputedStyle(ui.root).getPropertyValue('--ctop')) || 48, hud = parseFloat(getComputedStyle(ui.root).getPropertyValue('--chud')) || 120;
  const rail = Math.max(215, Math.min(375, Math.round(innerWidth * .195)));
  const W = Math.min(logWin.w > 0 ? logWin.w : rail - 16, innerWidth - 24);
  const H = Math.min(logWin.h > 0 ? logWin.h : Math.round(innerHeight * .29), Math.max(120, innerHeight - top - hud - 32));
  logSize = { w: W, h: H };
  const x = logWin.x < 0 ? innerWidth - W - 14 : Math.max(0, Math.min(innerWidth - W, logWin.x));
  const y = logWin.y < 0 ? innerHeight - hud - H - 24 : Math.max(top, Math.min(innerHeight - 40, logWin.y));
  Object.assign(w.style, { left: `${x}px`, top: `${y}px`, width: `${W}px`, height: `${H}px` });
  w.style.setProperty('--lop', String(logWin.op));
}
function installLogWin(w: HTMLElement): void {
  const head = w.querySelector<HTMLElement>('.cwinh')!;
  let drag: { x: number; y: number; l: number; t: number } | null = null;
  head.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('button, input')) return;
    const r = w.getBoundingClientRect();
    drag = { x: e.clientX, y: e.clientY, l: r.left, t: r.top };
    head.setPointerCapture(e.pointerId);
  });
  head.addEventListener('pointermove', (e) => {
    if (!drag) return;
    logWin.x = Math.round(drag.l + e.clientX - drag.x); logWin.y = Math.round(drag.t + e.clientY - drag.y);
    placeLogWin();
  });
  head.addEventListener('pointerup', () => { if (drag) { drag = null; saveLogWin(); } });
  // tamaño: el navegador lo cambia con el asa de la esquina (CSS resize); se guarda al soltar
  new ResizeObserver(() => { if (!w.offsetWidth) return; const r = w.getBoundingClientRect(); if (Math.abs(r.width - logSize.w) > 2 || Math.abs(r.height - logSize.h) > 2) { logWin.w = Math.round(r.width); logWin.h = Math.round(r.height); saveLogWin(); } }).observe(w);
  w.querySelector<HTMLInputElement>('#logop')!.addEventListener('input', (e) => { logWin.op = Number((e.target as HTMLInputElement).value) / 100; w.style.setProperty('--lop', String(logWin.op)); saveLogWin(); });
}
/** Cambia la pestaña del registro (todo, combate o grupo). */
export function logTab(t: string): void { logWin.tab = t === 'c' || t === 'g' ? t : 'all'; saveLogWin(); ui.rerender(); }
/** Entradas visibles según la pestaña, en orden de llegada. */
function logEntries(): LogEntry[] {
  if (logWin.tab === 'c') return ui.log;
  if (logWin.tab === 'g') return ui.glog;
  return [...ui.log, ...ui.glog].sort((a, b) => a.at - b.at);
}

// ---------- ficha de unidad ----------
let inspectId: number | null = null;
/** Abre (o cierra, con null) la ficha de una unidad del combate. */
export function inspectUnit(id: number | null): void { inspectId = inspectId === id ? null : id; ui.rerender(); }

/** Mis estados en la barra inferior: icono, cargas y turnos; al pasar el ratón, qué hacen y cuánto me van a quitar. */
function myStatuses(me: Unit): string {
  const list = Object.entries(me.statuses).filter(([kind, v]) => kind !== 'hobble' && v) as Array<[StatusKind, { turns: number; stacks: number }]>;
  return list.length ? `<div class="mystl">${list.map(([k, v]) => statusChipHtml(k, v.turns, v.stacks, me)).join('')}</div>` : '';
}

export function combatScreen(events: GameEvent[]): void {
  const s = ui.session!, run = s.run!, c = run.combat!;
  if (ui.screen !== 'combat') {
    view.z = 1; view.x = 0; view.y = 0;
    ui.root.innerHTML = `<div id="info" class="bar cinfo hud-frame"></div>
      <div class="cgrid"><div class="stage" id="cstage"><canvas id="cv"></canvas><div id="toast" class="casttoast"></div>
        <div class="czoom"><button class="sq" data-act="zoom" data-id="-1" ${tip('Alejar (rueda del ratón)')}>−</button><button class="sq zl" data-act="zoom" data-id="0" ${tip('Encuadre normal')}><span id="zoomlbl">100%</span></button><button class="sq" data-act="zoom" data-id="1" ${tip('Acercar (rueda del ratón). Con zoom, arrastra con el botón central o con Alt + clic para mover la vista.')}>+</button></div></div>
      <aside class="cside"><div class="cbox cturns hud-frame"><div class="cboxh hud-heading">Orden de iniciativa</div><div id="init" class="timeline"></div></div>
      ${isTraining(run) ? '<div class="cbox trainbox"><div class="cboxh">🧪 Laboratorio</div><div id="train"></div></div>' : ''}</aside>
      <section id="enemy-intent" class="hud-frame" aria-label="Intención enemiga"></section>
      <nav class="crail"><button class="sq" id="logbtn" data-act="togglelog" ${tip('<b>Registro</b><div class="sm">Combate y novedades del grupo. Arrastra la ventana por su cabecera, cambia su tamaño desde la esquina y su opacidad con la barra.</div>')} aria-label="Registro">📜</button></nav></div>
      <div id="clogwin" class="cwin clogbox hud-frame"><div class="cwinh"><span class="cwint">${combatIcon('libro_abierto')} Registro de combate</span><span class="grow"></span><button class="sq" data-act="togglelog" ${tip('Cerrar (el botón 📜 la vuelve a abrir)')}>✕</button></div><div class="combat-log-tools"><div class="ltabs" id="ltabs"></div><label class="lop" ${tip('Opacidad de la ventana')}>◐<input id="logop" type="range" min="25" max="100" value="${Math.round(logWin.op * 100)}"></label></div><div id="log" class="clog"></div></div>
      <div id="uinspect" class="cwin uinspect hud-frame"></div>
      <div id="hud" class="dhud hud-frame"></div>`;
    ui.board?.destroy();
    ui.board = new Board(document.getElementById('cv') as HTMLCanvasElement, s);
    ui.board.onSelect = () => ui.rerender();
    ui.board.onHover = (at) => {
      const caster = s.myUnit(), combat = s.run?.combat;
      const panel = document.getElementById('archer-shot-info');
      if (caster && combat && panel && ui.board) panel.innerHTML = archerShotInfo(combat, caster, ui.board.sel, at, ui.board.tactical);
    };
    ui.ammo = []; ui.ammoSlot = -1;
    ui.combatItemsOpen = false;
    ui.board.castPreview = () => {
      const caster = s.myUnit(), id = ui.board?.sel;
      return caster && id ? drumSelection(caster, id) : {};
    };
    ui.board.castExtra = () => {
      const caster = s.myUnit(), id = ui.board?.sel;
      const out = caster && id ? drumSelection(caster, id) : {};
      if (caster && id && ammoLimit(caster, id)) ui.ammo = [];
      if (id === 'p2_recarga') ui.ammoSlot = -1;
      return out;
    };
    ui.board.onInspect = (id) => { inspectId = id; ui.rerender(); };
    installCamera(document.getElementById('cstage')!);
    installLogWin(document.getElementById('clogwin')!);
    inspectId = null;
    s.onPing = (p) => {
      const run2 = ui.session?.run; const i = run2 ? run2.heroes.findIndex((h) => h.owner === p.from) : -1;
      const name = i >= 0 ? run2!.heroes[i]!.name : '?';
      ui.board?.pings.push({ x: p.x, y: p.y, at: Date.now(), col: ['#e8607a', '#5a9cf0', '#5fcf70', '#e8bd40'][Math.max(0, i) % 4]!, name });
      ui.log.push({ at: Date.now(), k: 'c', html: `<div class="lfx lnote">📍 <b class="p${Math.max(0, i) % 4}">${esc(name)}</b> señala una casilla</div>` }); ui.rerender();
    };
  }
  ui.root.classList.remove('toolmode');
  ui.root.classList.add('combatmode');
  ui.root.classList.toggle('stagemode', !!c.stage);
  // ART.MAP.POC.01: final del combate en el escenario (el laboratorio deja el combate en pantalla al acabar)
  document.getElementById('stageend')?.remove();
  if (c.stage && c.over && isTraining(run)) {
    const end = document.createElement('div');
    end.id = 'stageend'; end.className = 'stage-end'; end.setAttribute('role', 'dialog'); end.setAttribute('aria-label', 'Fin del combate');
    end.innerHTML = `<div class="orn-frame"><h2>${c.over === 'win' ? 'Victoria' : 'Derrota'}</h2><p>${esc(stageOf(c.stage)?.name ?? 'La sala')} ${c.over === 'win' ? 'queda en silencio.' : 'se cobra a sus visitantes.'} Ronda ${c.round}.</p>
      <div class="row"><button class="orn-btn pri" data-act="train" data-id="replay">Repetir combate</button><button class="orn-btn" data-act="home">Salir al menú</button></div></div>`;
    ui.root.append(end);
  }
  document.getElementById('clogwin')?.classList.toggle('open', ui.logOpen);
  document.getElementById('logbtn')?.classList.toggle('on', ui.logOpen);
  const board = ui.board!;
  board.showBars = ui.hpBars;
  // Fase 1.2: con tiempos ágiles, aliados e invocaciones andan al paso de los enemigos
  setAuxFast(paceOf(run).tempo);
  // Fase 1.1: la duración estimada de las animaciones de la tanda va a la perspectiva local (no cambia nada visible)
  const animMs = board.applyEvents(events);
  if (events.length) s.telemetry.noteAnimation(animMs);
  (document.getElementById('cv') as HTMLCanvasElement).style.setProperty('--ar', String(board.aspect(c)));
  document.getElementById('cstage')?.classList.toggle('pinging', board.pingMode);
  const cur = current(c), me = s.myUnit(), myTurn = s.isMyTurn();
  const omenDef = run.omen ? OMENS.find((o) => o.id === run.omen) : undefined;
  if (!myTurn && board.sel) board.sel = null;
  const left = s.turnEndsAt ? Math.max(0, Math.ceil((s.turnEndsAt - Date.now()) / 1000)) : 0;
  const kind = (isTraining(run) ? '🧪 Laboratorio' : run.arena ? `🏟️ Duelo: ${esc(run.arena.nameA)} contra ${esc(run.arena.nameB)}` : run.kind === 'boss' ? '👑 JEFE' : run.kind === 'elite' ? '☠️ Élite' : '⚔️ Combate')
    // Fase 1.1: aviso visible mientras se juega con un experimento de vida enemiga (el ritmo nuevo ya no es experimento)
    + (run.exp && run.exp.id !== 'A' ? ` · 🧪 Exp. ${run.exp.id}` : '');
  const owners = new Set(c.units.filter((u) => u.team === 'hero' && u.owner && u.hp > 0).map((u) => u.owner));
  document.getElementById('info')!.innerHTML = `<div class="combat-brand"><img src="${import.meta.env.BASE_URL}icons/runa_cristal.png" alt=""><strong>Runas del Abismo</strong></div><div class="combat-location"><strong>${esc(ZONES[run.zone]?.name ?? kind)}</strong><span class="sm">${run.arena ? '' : `Zona ${run.zone + 1} · sala ${run.step + 1}/${run.map.length} · `}ronda ${c.round}${c.biome ? ` · ${esc(c.biome)}` : ''}</span></div><div class="combat-notices">${run.arena ? '' : blessingBar(run)}<span class="combat-kind">${kind}</span>${goalHtml(c)}${c.round >= 30 ? `<span class="bad sm" ${tip('Muerte súbita: el Abismo consume a todos al empezar su turno (5% de la vida máxima por cada ronda desde la 30).')}>☠ El Abismo consume</span>` : c.round >= 26 ? `<span class="bad sm">☠ ronda 30: muerte súbita</span>` : ''}${c.round >= 20 ? `<span class="bad sm" ${tip('Desde la ronda 20 nadie se regenera ni recibe escudos automáticos, y los pilares dejan de curar.')}>⌛ Sin regeneración</span>` : c.round >= 16 ? `<span class="dim sm">⌛ ronda 20: fin de regeneración</span>` : ''}${(c.marks ?? []).some((m) => m.kind === 'omen') ? `<span class="bad sm" ${tip('El jefe ha marcado casillas en rojo: estallan al empezar su próximo turno. Salid de ellas (o cubríos tras un obstáculo si es una línea).')}>⚠ Ataque anunciado</span>` : ''}${omenDef ? `<span class="pill sm omen" ${tip(`<b>${omenDef.icon} ${esc(omenDef.name)}</b><div class="sm">${esc(omenDef.text)}</div>`)}>${omenDef.icon} ${esc(omenDef.name)}</span>` : ''}
    <span class="turn ${myTurn || c.deploy ? 'mine' : ''}">${c.deploy ? 'COLOCACIÓN' : c.over ? (c.over === 'win' ? '¡Victoria!' : 'Derrota') : myTurn ? 'TU TURNO' : cur ? `Turno de ${esc(cur.name)}` : ''}</span><span id="clock" class="dim">${left && !c.over ? `${left}s` : ''}</span>
    ${ui.notice ? `<span class="bad">${esc(ui.notice)}</span>` : ''}${!s.t.connected() ? '<span class="bad">⚠ Conexión perdida: reconectando…</span>' : !s.hostPresent() ? '<span class="bad">Anfitrión desconectado: partida en pausa</span>' : ''}
    ${c.deploy ? `<span class="sm">Elige una de las casillas de inicio azules · listos ${c.deploy.ready.length}/${owners.size}</span>${s.isHost && c.deploy.ready.length ? '<button class="mini" data-act="readyall">Empezar ya</button>' : ''}` : ''}
    ${s.isHost && cur && !cur.ai && !myTurn && !c.over ? '<button class="mini" data-act="skip">Pasar su turno</button>' : ''}</div><div class="combat-controls">${sysButtons(true)}</div>`;
  // orden de turnos: miniaturas con la apariencia actual; clic = ficha completa de la unidad
  const heroIdx = new Map(c.units.filter((u) => u.team === 'hero' && u.summoner === undefined).map((u, i) => [u.id, i]));
  renderEnemyIntent(c, me, heroIdx, cur);
  const mineTeam = me?.team ?? 'hero';
  paintLab();
  const timeline = document.getElementById('init')!;
  const initiativeScroll = timeline.scrollTop;
  const previousActive = timeline.querySelector('.tl.on')?.getAttribute('data-id');
  timeline.innerHTML = c.order.map((id) => getUnit(c, id)!).filter((u) => u && u.hp > 0)
    .map((u) => { const tot = Math.max(u.maxHp, u.hp + u.shield); const pct = Math.max(0, Math.min(100, (u.hp / tot) * 100)); const spct = (u.shield / tot) * 100; const ally = u.team === mineTeam;
      const sts = Object.entries(u.statuses).filter(([kind, v]) => kind !== 'hobble' && v) as Array<[StatusKind, { turns: number; stacks: number }]>;
      return `<button type="button" class="tl ${cur?.id === u.id ? 'on' : ''} ${ally ? 'ally' : 'foe'} ${u.id === me?.id ? 'isme' : ''} ${u.rank === 'elite' || u.ai === 'boss' ? 'big' : ''} ${inspectId === u.id ? 'insp' : ''}" data-act="uinspect" data-id="${u.id}" aria-label="Ficha de ${esc(u.name)}, iniciativa ${u.initiative}${cur?.id === u.id ? ', turno actual' : ''}" aria-pressed="${inspectId === u.id}" ${tip(`<b>${esc(u.name)}</b><div class="sm">${u.hp}/${u.maxHp} PV${u.shield ? ` · 🛡 ${u.shield}` : ''} · iniciativa ${u.initiative}</div><div class="sm"><span class="lap">${u.ap} PA</span> · <span class="lmp">${u.mp} PM</span> · armadura ${Math.floor(u.armor)}</div>${sts.map(([k, v]) => `<div class="sm">${statusGi(k)} ${esc(STATUS_NAME[k] ?? k)}${v.stacks > 1 && STATUSES[k]?.stack === 'add' ? ` ×${v.stacks}` : ''} (${v.turns} t.)</div>`).join('')}${(u.traits ?? []).map((t) => TRAIT_TEXT[t] ? `<div class="sm dim">${esc(TRAIT_TEXT[t]!)}</div>` : '').join('')}<div class="sm dim">Clic o Enter: ficha completa</div>`)}>
        <img src="${unitThumb(u, heroIdx.get(u.id) ?? 0)}" alt=""><span class="tlini" ${tip('Iniciativa: ordena la cola de turnos. La cola alterna un aliado y un enemigo, empezando por la iniciativa más alta.')}>${u.initiative}</span><i class="tlhp"><b style="width:${pct}%"></b>${u.shield ? `<s style="left:${pct}%;width:${spct}%"></s>` : ''}</i>${sts.length ? `<span class="tlst">${sts.slice(0, 4).map(([k]) => statusGi(k)).join('')}</span>` : ''}<span class="tln">${esc(u.name.split(' ')[0]!)}</span>${u.id === me?.id ? '<span class="tlme">TÚ</span>' : ''}</button>`; }).join('');
  timeline.scrollTop = initiativeScroll;
  if (cur && previousActive !== String(cur.id)) {
    const active = timeline.querySelector('.tl.on');
    if (active) {
      const row = active.getBoundingClientRect(), viewport = timeline.getBoundingClientRect();
      if (row.bottom > viewport.bottom) timeline.scrollTop += row.bottom - viewport.bottom + 6;
      else if (row.top < viewport.top) timeline.scrollTop -= viewport.top - row.top + 6;
    }
  }
  // Ficha, habilidades, recursos de clase y acciones de combate.
  const deploying = !!c.deploy;
  const ready = deploying && c.deploy!.ready.includes(s.myId);
  const endBtn = deploying
    ? `<button class="pri endturn ${ready ? 'done' : 'glow'}" data-act="deployready" ${ready || !me ? 'disabled' : ''}><span class="combat-action-glyph" aria-hidden="true">${combatIcon('espada_runica')}</span>${ready ? '✔ Listo' : '¡Listo!'}<small>(E)</small></button>`
    : `<button class="pri endturn ${myTurn ? 'glow' : ''}" data-act="end" ${myTurn ? '' : 'disabled'}><span class="combat-action-glyph" aria-hidden="true">${combatIcon('espada_runica')}</span>${myTurn ? 'Pasar turno' : 'Esperando…'}<small>(E)</small></button>`;
  const aimed = me && board.sel ? spellOf(me, board.sel) : undefined;
  const itemButtons = me?.spells.filter((sp) => (sp.charges ?? 0) > 0).map((sp) => {
    const d = spellOf(me, sp.id)!;
    const off = !myTurn || (sp.charges ?? 0) <= 0 || me.hp <= 0;
    return `<button class="sbtn item ${board.sel === d.id ? 'on' : ''}" data-act="spell" data-id="${d.id}" ${off ? 'disabled' : ''} ${tip(spellTip(d, `<div class="sm">Te quedan ${sp.charges}</div>`))}><span class="sicon">${combatIcon(d.id)}</span><span class="cost free">${apCost(me, d.id, c)}</span><span class="cdn qty">x${sp.charges}</span><small>${esc(d.name.replace('Poción de ', 'P. ').replace('Bomba de ', 'B. '))}</small></button>`;
  }) ?? [];
  const hud = document.getElementById('hud')!;
  hud.classList.toggle('pixel-combat-hud', !!me);
  hud.classList.toggle('metamorph-hud', !!me && isMetamorph(me));
  hud.dataset.class = me?.kind ?? '';
  const scrollable = ['.spellbar', '.combat-resource', '.combat-item-list'];
  const scrollPositions = scrollable.map((selector) => {
    const element = hud.querySelector(selector);
    return [element?.scrollLeft ?? 0, element?.scrollTop ?? 0] as const;
  });
  hud.innerHTML = me
    ? `<div class="dme pixelhero hud-inset"><span class="hud-portrait" data-act="uinspect" data-id="${me.id}"><img class="dport" src="${unitThumb(me, heroIdx.get(me.id) ?? 0)}" alt="" ${tip('Tu ficha: estados, recursos y runas')}></span><div class="dmeinfo"><b>${esc(me.name)}</b><div class="combat-class-name">${esc(CLASSES[me.kind as ClassId]?.name ?? me.name)}</div><div class="pixelhero-vitals">${healthPreview(c, me, board, myTurn)}<div class="pixelhero-points"><span class="lap" ${tip('Puntos de acción')}>${combatIcon('runa_cian')} ${me.ap} PA</span><span class="lmp" ${tip('Puntos de movimiento')}>${combatIcon('botas')} ${me.mp} PM</span><span class="lsh" ${tip('Escudo')}>${combatIcon('escudo')} ${me.shield} ESC</span></div></div>${(() => { const hs = run.heroes.find((x) => x.owner === me.owner); return hs ? `<div class="sm"><span class="pill">💰 ${hs.gold}</span> ${escofinas(hs)}</div>` : ''; })()}${myStatuses(me)}</div></div>
      <div class="spellcluster">
      ${aimed && me && myTurn && !deploying ? `<div class="row sm"><span>${esc(aimed.name)}${aimed.special === 'a2move' ? (board.tactical.anchor ? ' · Elige destino' : ' · Elige un nodo propio') : ''} · ${apCost(me, aimed.id, c)} PA · ${aimed.special === 'implode' ? 'Semillas propias' : aimed.range[1] ? 'Alcance ' + aimed.range[0] + '–' + aimRange(me, mutationSpell(me, aimed)) : 'Sobre ti'}</span><button class="mini" data-act="tacticalcancel">Cancelar (Esc)</button></div>` : ''}
      <div class="spellbar" aria-label="Habilidades">${me.spells.map((sp, i) => ({ sp, i })).filter(({ sp }) => sp.charges === undefined).map(({ sp, i }) => { const d = mutationSpell(me, spellOf(me, sp.id)!); const cost = apCost(me, sp.id, c); const spent = !!d.perTurn && (sp.uses ?? 0) >= d.perTurn; const blocked = d.special === 'a2move' && !nodesOf(c, me.id).some((n) => !aimProblem(c, me, d, n.pos, {}));
        const stepUnready = d.id === 'z2_nueve_caminos' && me.alchemy2?.kitsuneReady !== c.round + ':' + c.turn;
        const off = !myTurn || me.ap < cost || sp.cd > 0 || spent || me.hp <= 0 || blocked || stepUnready;
        // Corte de Guadaña: el icono cambia de color con la carga (gris → violeta → magenta con almas)
        const chg = d.special === 'scythe' ? Math.min(3, me.scytheCharge ?? 0) : -1;
        const slots = sp.temp ? undefined : me.runeSlots?.[sp.id];
        const chgTip = chg >= 0 ? `<div class="sm" style="color:#d88bff">Carga ${chg}/3: +${scytheBonus(me)} de daño</div>` : '';
        return `<button class="sbtn ${board.sel === d.id ? 'on' : ''} ${sp.cd > 0 ? 'cd' : ''} ${chg >= 0 ? `chg${chg}` : ''}" data-act="spell" data-id="${d.id}" ${off ? 'disabled' : ''} ${tip(spellTip(d, `${chgTip}${me.runeSlots && !sp.temp ? combatRuneDetails(slots) : ''}${sp.cd > 0 ? `<div class="sm bad">Disponible en ${sp.cd} turno(s)</div>` : ''}${d.perTurn ? `<div class="sm ${spent ? 'bad' : 'dim'}">Usado ${sp.uses ?? 0}/${d.perTurn} este turno</div>` : ''}${sp.free ? '<div class="sm good">¡Gratis tras rematar!</div>' : ''}`))}>
          <kbd>${i + 1}</kbd>${spellIcon(d, false)}<span class="cost ${sp.free ? 'free' : ''}">${cost}</span>${d.perTurn ? `<span class="uses">${(d.perTurn - (sp.uses ?? 0))}/${d.perTurn}</span>` : ''}${sp.cd > 0 ? `<span class="cdn">${sp.cd}</span>` : ''}<small>${esc(d.name)}</small>${me.runeSlots && !sp.temp ? `<span class="combat-rune-slots">${combatRuneSlots(slots)}</span>` : ''}</button>`; }).join('')}
      ${'<span class="sbtn hud-empty-slot" aria-hidden="true">◇</span>'.repeat(Math.max(0, 6 - me.spells.filter((sp) => sp.charges === undefined).length))}</div>
      </div>
      <div class="combat-resource">${isEchoUnit(me) ? echoPanel(c, me, board, myTurn) : isDrumUnit(me) ? drumPanel(c, me, board, myTurn) : isMetamorph(me) ? metamorphPanel(c, me, board, myTurn) : specialtyPanel(c, me, board, myTurn)}
      ${resourceModule(c, me)}</div>
      <div class="combat-aux"><div class="combat-items" data-count="${Math.min(itemButtons.length, 4)}">${itemButtons.slice(0, 3).join('')}${itemButtons.length > 1 ? `<div class="combat-items-more"><button type="button" data-act="combatitems" aria-expanded="${ui.combatItemsOpen}" aria-controls="combat-item-list" aria-label="Todos los consumibles">${combatIcon('hud_bolsa')}<span>${itemButtons.length}</span></button><div id="combat-item-list" class="combat-item-list hud-frame" aria-label="Todos los consumibles" ${ui.combatItemsOpen ? '' : 'hidden'}>${itemButtons.join('')}</div></div>` : ''}</div>${!deploying && left && !c.over ? `<span class="dclock ${left <= 10 ? 'bad' : ''}">⏱ ${left}s</span>` : ''}<button class="ping ${board.pingMode ? 'on' : ''}" data-act="pingmode" ${tip('<b>Señalar casilla</b><div class="sm">Haz clic en una casilla para marcarla a todo el grupo (también con la tecla G sobre la casilla).</div>')}><span class="combat-action-glyph" aria-hidden="true">${combatIcon('hud_senal')}</span><small>Señalar (G)</small></button></div><div class="dend">${endBtn}</div>`
    : '<span class="dim">Estás como espectador en este combate.</span>';
  scrollable.forEach((selector, i) => hud.querySelector(selector)?.scrollTo(...scrollPositions[i]!));
  // salas creadas: texto al entrar (cada jugador lo cierra por su cuenta)
  const introKey = c.story?.intro ? `${run.code}:${run.step}:${run.zone}:${c.story.title}` : '';
  document.getElementById('intromodal')?.remove();
  if (introKey && introSeen !== introKey && c.round <= 1) ui.root.insertAdjacentHTML('beforeend', `<div class="modal" id="intromodal"><div class="panel note storybox"><h3>${esc(c.story!.title)}</h3><p>${esc(c.story!.intro!).replace(/\n/g, '<br>')}</p>${run.combat?.reward ? `<div class="sm good">Recompensa al ganar: ${rewardText(run.combat.reward)}</div>` : ''}<div class="row center"><button class="pri" data-act="introok" data-id="${esc(introKey)}">Adelante</button></div></div></div>`);
  fitCombat();
  // ficha de la unidad abierta (se cierra sola si la unidad desaparece del combate)
  const insp = document.getElementById('uinspect')!;
  const iu = inspectId !== null ? getUnit(c, inspectId) : undefined;
  if (inspectId !== null && !iu) inspectId = null;
  insp.classList.toggle('open', !!iu);
  insp.innerHTML = iu ? unitSheet(c, iu, heroIdx.get(iu.id) ?? 0) : '';
  // registro: pestañas, entradas y desplazamiento al final si ya se estaba abajo
  placeLogWin();
  const counts = { all: ui.log.length + ui.glog.length, c: ui.log.length, g: ui.glog.length };
  document.getElementById('ltabs')!.innerHTML = ([['all', 'Todo'], ['c', 'Combate'], ['g', 'Grupo']] as const).map(([k, t]) => `<button class="mini ${logWin.tab === k ? 'on' : ''}" data-act="logtab" data-id="${k}" ${tip(k === 'g' ? 'Runas, bendiciones, mejoras, objetos y niveles de cada jugador' : k === 'c' ? 'Lo que pasa en este combate' : 'Todo junto, en orden')}>${t}<small>${counts[k]}</small></button>`).join('');
  const lg = document.getElementById('log')!;
  const atBottom = lg.scrollHeight - lg.scrollTop - lg.clientHeight < 40;
  lg.innerHTML = logEntries().map((e) => e.html).join('') || '<div class="dim sm">Aún no ha pasado nada.</div>';
  if (atBottom || events.length) lg.scrollTop = 1e9;
  // cartel flotante con el hechizo que se acaba de lanzar
  const t = ui.toast;
  const el = document.getElementById('toast')!;
  if (t && Date.now() - t.at < 1600 && el.dataset.at !== String(t.at)) { el.dataset.at = String(t.at); el.className = `casttoast ${t.team === 'hero' ? 'ally' : 'foe'}`; el.innerHTML = t.text; void el.offsetWidth; el.classList.add('show'); }
  applyView();
}

/** Estado de los recursos de la clase, también para partidas con las reglas clásicas. */
function resourceHtml(c: CombatState, me: Unit): string {
  const out: string[] = [];
  if (me.kind === 'esferas' && !isAstralUnit(me)) {
    const n = marksOf(c, 'sphere', me.id).length, max = me.traits?.includes('poder') ? 5 : 3;
    out.push(`<div class="sm res" ${tip('Esferas oscuras tuyas en el tablero.')}>🔮 Esferas ${n}/${max}</div>`);
  }
  if (me.fury !== undefined) out.push(`<div class="sm res fury" ${tip('Furia: +20 al golpear, +10 al recibir daño. Cada 40: +1 de daño (máx. +2); cada 20: +6% de crítico. Si pasas un turno sin atacar ni recibir daño, pierdes 20.')}>🔥 Furia <span class="fbar"><i style="width:${me.fury}%"></i></span> ${me.fury}/100 · +${furyPower(me)} daño · +${furyCrit(me)}% crít.</div>`);
  const marked = c.units.filter((u) => u.hp > 0 && u.statuses.deathmark?.from === me.id);
  if (marked.length) out.push(`<div class="sm res bad">☠ Marca de la muerte: ${marked.map((u) => `${esc(u.name.split(' ')[0]!)} guarda ${u.statuses.deathmark!.stacks} (${u.statuses.deathmark!.turns} t.)`).join(' · ')}</div>`);
  if (me.kind === 'acechador' && !isEchoUnit(me)) { const n = marksOf(c, 'shadow', me.id).length; out.push(`<div class="sm res">Sombras ${n}</div>`); }
  if (me.magazine !== undefined) { const full = me.magazine >= MAG_MAX; out.push(`<div class="sm res mag ${full ? 'good' : ''}" ${tip(`Cargador arcano: cada disparo suma 1 carga. Con ${MAG_MAX}, el siguiente disparo es un crítico seguro con daño elemental extra y vacía el tambor.`)}>Cargador ${'●'.repeat(me.magazine)}${'○'.repeat(Math.max(0, MAG_MAX - me.magazine))}${full ? ' · ¡próximo disparo crítico!' : ''}</div>`); }
  // Pistolero 2.0: tambor en orden (la primera se dispara antes), siguiente fusión y selección rápida de munición
  // Tejedora 2.0: esferas y la que caduca antes (leído del motor)
  if (isAstralUnit(me)) {
    const os = orbsOfOwner(c, me.id), next = os.length ? Math.min(...os.map((m) => m.turns)) : 0, orbit = os.some((m) => m.sub === 'orbit');
    out.push(`<div class="sm res" ${tip(`Esferas astrales: no bloquean, duran ${ASTRAL.orbTurns} turnos propios y atraviesan a los enemigos al moverse. Resonancia cinética: si una choca con otra tuya, estallan (${heroDmg(ASTRAL.collision)} de daño en la casilla y alrededor).`)}>🔮 Esferas ${os.length}/${maxOrbs(me)}${os.length ? ` · la próxima caduca en ${next} t.` : ''}${orbit ? ' · órbita activa' : ''}</div>`);
  }
  // Arquitecto 2.0: nodos, duración del que caduca antes, Geometría Bélica y Fortaleza (todo leído del motor)
  if (isCircuitUnit(me)) {
    const ns = nodesOf(c, me.id), geo = geoBonusReady(c, me), fort = fortressBank(me);
    const next = ns.length ? Math.min(...ns.map((m) => m.turns)) : 0;
    out.push(`<div class="sm res ${geo ? 'good' : ''}" ${tip(`Circuito: tus nodos alineados (a ${CIRCUIT.linkMax} casillas o menos, sin obstáculos entre ellos) se conectan. Lanza conductora y Bastión sobre un nodo propio activan toda su red. Geometría Bélica: al empezar tu turno sobre tu red o junto a un nodo, +${CIRCUIT.geoShield} de escudo; la primera activación de red de cada turno, +${CIRCUIT.geoBonus}.`)}>Nodos ${ns.length}/${maxNodes(me)}${ns.length ? ` · el próximo caduca en ${next} t.` : ''} · Geometría ${geo ? 'lista' : 'usada'}${fort ? ` · Fortaleza +${fort}` : ''}</div>`);
  } else if (me.kind === 'arquitecto') { const n = marksOf(c, 'glyph', me.id).length; out.push(`<div class="sm res ${me.glyphBonus ? 'good' : ''}" ${tip('Geometría Bélica: al empezar tu turno sobre o junto a un glifo tuyo, ganas 4 de escudo y tu siguiente hechizo de daño hace +2.')}>🔷 Glifos ${n}/6${me.glyphBonus ? ` · +${me.glyphBonus} al próximo daño` : ''}</div>`); }
  return out.join('');
}

/**
 * Pistolero 2.0: el tambor (orden de disparo de izquierda a derecha, con símbolo y color por elemento), la siguiente
 * fusión (balas que consume y reacción) y la selección rápida de munición para Recarga, Paso de pólvora, las balas
 * iniciales y la bala que devuelve una fusión. Todo sale del motor (drumOf, drumCap, nextFusion).
 */
function echoPanel(c: CombatState, me: Unit, board: Board, myTurn: boolean): string {
  const echoes = c.over ? [] : echoesOf(me);
  const cap = echoCapacity(spellOf(me, 's2_presencia'));
  const selected = echoes.find((echo) => echo.id === board.shadowPicked);
  if (!selected) board.shadowPicked = undefined;
  const def = board.sel ? spellOf(me, board.sel) : undefined;
  const mode = def && canProgram(def) ? (selected ? 'Programar · sombra ' + (echoes.indexOf(selected) + 1) : 'Ataque directo') : '';
  const slots = Array.from({ length: cap }, (_, i) => {
    const echo = echoes[i];
    if (!echo) return '<span class="echo-slot echo-free" aria-label="Ranura libre">' + spellIcon(SPELLS.s2_presencia!, false) + '</span>';
    const name = echo.attack ? SPELLS[echo.attack.spell]?.name : echo.decoy ? 'Señuelo' : 'Vacía';
    const detail = echo.attack ? ` · ${echo.attack.damage.join('–')} daño base` : '';
    return `<button class="raw echo-slot ${echo.attack ? 'echo-ready' : ''} ${echo.turns === 1 ? 'echo-expiring' : ''}" data-act="echopick"
      data-id="${echo.id}" aria-pressed="${echo.id === selected?.id}" ${tip(`${esc(name ?? '')}${detail} · ${echo.turns} t.`)}>
      <span>${i + 1}</span>${spellIcon(SPELLS[echo.attack?.spell ?? 's2_presencia']!, false)}<small>${echo.turns} t.</small></button>`;
  }).join('');
  return `<section class="class-mechanic hud-frame echo-panel"><strong>Ecos de oscuridad <span>${echoes.length}/${cap}</span></strong>
    <div class="echo-slots">${slots}</div>
    <small class="echo-summary"><span>${echoes.filter((echo) => echo.attack).length} ataques preparados</span><span>Hora del ocaso · <b>${apCost(me, 's2_ocaso', c)} PA</b></span></small>
    ${mode && myTurn ? `<small class="echo-mode">${mode}</small>` : ''}</section>`;
}

function regionArt(id: string): string {
  return `${import.meta.env.BASE_URL}icons/barbaro2/${id}.png`;
}

function healthPreview(c: CombatState, me: Unit, board: Board, myTurn: boolean): string {
  const selected = myTurn && board.sel === 'b2_sacrificio' ? board.mutationPicked : undefined;
  const d = selected ? spellOf(me, 'b2_sacrificio') : undefined;
  const option = selected && d && !castProblem(c, me, d, me.pos, { region: selected }) ? mutationOption(me, d, selected) : null;
  const max = Math.max(1, me.maxHp);
  const remaining = Math.max(0, Math.min(me.hp, me.hp - (option?.cost ?? 0)));
  const percent = (v: number): number => Math.max(0, Math.min(100, v / max * 100));
  return `<div class="combat-health">${combatIcon('corazon')}<div class="hud-health"><em style="width:${percent(remaining)}%"></em>${option ? `<span class="mutation-loss" style="left:${percent(remaining)}%;width:${percent(me.hp) - percent(remaining)}%"></span>` : ''}<b>${me.hp} / ${me.maxHp} PV</b></div></div>
    ${option ? `<span class="mutation-after">Después · ${remaining}/${me.maxHp} PV</span>` : ''}`;
}

function metamorphPanel(c: CombatState, me: Unit, board: Board, myTurn: boolean): string {
  const def = spellOf(me, 'b2_sacrificio')!;
  const selecting = myTurn && !c.over && !c.deploy && board.sel === def.id;
  const avatar = isAvatar(me), count = mutationCount(me), ap = apCost(me, def.id, c);
  const thisTurn = sacrificedThisTurn(c, me), bonus = avatarDamagePct(me);
  // VS.HERO.01: el jugador ve antes de confirmar el coste completo y el beneficio exacto de cada parte
  const avatarText = `<b>Avatar del Abismo</b><br>Se despierta al sacrificar las cuatro partes, en uno o varios turnos, y dura hasta el final del combate.<br>· +${MUTATION_META.avatarAp} PA máximos.<br>· +${MUTATION_META.avatarStep}% de daño por cada 10% de vida máxima que te falta (ahora: +${bonus}%).<br>· Conservas los beneficios de las cuatro fracturas.`;
  const options = REGIONS.map((region) => {
    const effects = MUTATIONS[region];
    const { cost, level, reason } = mutationOption(me, def, region);
    const blocked = reason === 'Requiere dos partes sacrificadas';
    const disabled = castProblem(c, me, def, me.pos, { region });
    const details = level ? effects.upgrade : effects.hint;
    const state = level === 2 ? 'Nivel II' : level === 1 ? 'Fractura' : blocked ? 'Bloqueada' : 'Intacta';
    const image = `<img src="${regionArt(region)}" alt="">`;
    const total = !level && thisTurn === REGIONS.length - 1 && !me.metamorphosis?.fullSacrifice ? `<br><b>Sacrificio total:</b> recuperas ${MUTATION_META.fullSacrificeAp} PA.` : '';
    return {
      slot: `<span class="mutation-slot ${level ? 'is-mutated' : ''} ${level === 2 ? 'is-upgraded' : ''} ${blocked ? 'is-locked' : ''}"
        ${tip(`<b>${effects.form}</b> · ${effects.name}<br>${level ? 'Fractura activa hasta el final del combate.' : `Coste: ${ap} PA y ${cost} PV.`}<br>${effects.hint}${reason && !level ? '<br>' + reason : ''}`)}>${image}<span>${effects.name}</span><small>${state}</small></span>`,
      card: `<button type="button" class="mutation-card" data-act="mutationpick" data-id="${region}" aria-pressed="${board.mutationPicked === region}"
        ${disabled ? 'disabled' : ''} ${tip(`<b>${effects.name} · ${ap} PA y ${cost} PV</b><br>${details}${total}`)}>${image}<strong>${effects.name}</strong><b>${level && disabled ? 'Fractura activa' : `${ap} PA · ${cost} PV`}</b><small>${disabled ? (blocked ? 'Requiere 2 partes' : level ? 'Ya sacrificada' : disabled) : level ? 'Nivel II' : effects.short}</small></button>`,
      detail: `<b>${effects.name} · ${ap} PA y ${cost} PV:</b> ${details}${total.replace('<br>', ' ')}`,
    };
  });
  const selected = board.mutationPicked;
  const canConfirm = !!selected && !castProblem(c, me, def, me.pos, { region: selected });
  const picked = selected ? options[REGIONS.indexOf(selected)] : undefined;
  const summary = avatar
    ? `<img src="${regionArt('avatar')}" alt=""> Avatar · +${bonus}% de daño`
    : `${count}/4 partes sacrificadas${thisTurn ? ` · ${thisTurn} este turno` : ''}`;
  return `<section class="class-mechanic hud-frame mutation-panel ${avatar ? 'is-avatar' : ''}" aria-label="Metamorfosis abisal">
    ${selecting ? `<div class="mutation-picker"><div class="mutation-picker-head"><strong>Sacrificio</strong><span>${ap} PA · no acaba el turno</span></div>
      <div class="mutation-options">${options.map((x) => x.card).join('')}</div>
      <p class="mutation-detail">${picked ? picked.detail : 'Elige una parte para ver exactamente lo que obtienes.'}</p>
      <div class="mutation-actions"><button type="button" data-act="mutationcancel">Cancelar</button><button type="button" data-act="mutationconfirm" ${canConfirm ? '' : 'disabled'}>Confirmar sacrificio</button></div>
    </div>` : ''}
    <header><strong>Metamorfosis abisal</strong><span>${count}/4</span></header>
    <div class="mutation-slots">${options.map((x) => x.slot).join('')}</div>
    <small ${tip(avatarText)}>${summary}</small>
  </section>`;
}

function ammoLimit(me: Unit, id: string): number {
  if (id === 'p2_inicial') return 2;
  if (id === 'p2_recarga') return spellOf(me, id)?.pureAlchemy && !me.drumPure ? 3 : 2;
  if (id === 'p2_paso') return 1;
  if (id === 'p2_fusion' && me.evolutions?.includes('p2_imposible')) return 1;
  return 0;
}

function drumSelection(me: Unit, id: string): { ammo?: Bullet[]; slot?: number } {
  const ammo = ui.ammo.filter(isBullet).slice(0, ammoLimit(me, id));
  const slot = id === 'p2_recarga' && spellOf(me, id)?.tactical && ui.ammoSlot >= 0 && ui.ammoSlot < drumOf(me).length
    ? ui.ammoSlot : undefined;
  return { ...(ammo.length ? { ammo } : {}), ...(slot !== undefined ? { slot } : {}) };
}

function drumPanel(c: CombatState, me: Unit, board: Board, myTurn: boolean): string {
  const d = drumOf(me), defOf = (u: Unit, id: string) => (u.spells.some((x) => x.id === id) ? spellOf(u, id) : undefined);
  const cap = drumCap(me, { defOf }), nf = nextFusion(me, defOf(me, 'p2_fusion'));
  const slotMode = myTurn && board.sel === 'p2_recarga' && !!defOf(me, 'p2_recarga')?.tactical;
  const limit = board.sel ? ammoLimit(me, board.sel) : 0;
  const ammo = ui.ammo.filter(isBullet);
  const mark = (b: Bullet): string => `<i class="cartridge cartridge-${b}" title="${BULLET_INFO[b].name}"></i>`;
  const slots = Array.from({ length: cap }, (_, i) => {
    const b = d[i], angle = Math.PI * 2 * i / cap;
    const pos = `--x:${50 + Math.sin(angle) * 32}%;--y:${50 - Math.cos(angle) * 32}%`;
    const next = board.sel === 'p2_ultima' ? !!b
      : board.sel === 'p2_fusion' ? i < (nf?.bullets.length ?? 0) : i === 0 && !!b && board.sel !== 'p2_reaccion';
    const label = `${i + 1}. ${b ? BULLET_INFO[b].name : 'Vacía'}${next ? ' · próxima en salir' : ''}`;
    return `<button class="drum-slot ${next ? 'drum-next' : ''}" style="${pos}" type="button" data-act="ammoslot" data-loaded="${!!b}"
      data-id="${i}" aria-label="${label}" ${tip(label)} aria-pressed="${slotMode && ui.ammoSlot === i}"
      ${slotMode && b ? '' : 'disabled'}><span>${i + 1}</span>${b ? mark(b) : '<i class="cartridge-empty"></i>'}</button>`;
  }).join('');
  const picks = BULLETS.map((b) => `<button class="drum-ammo" type="button" data-act="ammo" data-id="${b}"
    data-limit="${limit || 3}" ${myTurn ? '' : 'disabled'}>${mark(b)}${BULLET_INFO[b].name}</button>`).join('');
  return `<section class="class-mechanic hud-frame drum-panel" aria-label="Tambor alquímico">
    <div class="drum-wheel" style="--drum-art:url(\'${import.meta.env.BASE_URL}icons/pistolero2/tambor.png\')" role="group" aria-label="Cámaras en orden de disparo">${slots}</div>
    <div class="drum-console">
      <header><strong>Tambor alquímico</strong><span>${d.length}/${cap}</span></header>
      <div class="drum-fusion" ${nf ? tip(esc(nf.text)) : ''}>${nf ? `Fusión · <b>${esc(nf.name)}</b>${me.drumWide ? ' · ampliada' : ''}` : 'Fusión · requiere 2 balas'}</div>
      <div class="drum-picks" role="group" aria-label="Elegir munición">${picks}</div>
      <div class="drum-queue"><span>${slotMode ? 'Elige una cámara para sustituir' : board.sel === 'p2_fusion' && limit ? 'Bala a recuperar' : limit ? 'Munición para esta habilidad' : 'Munición preparada'}</span>
        <span class="drum-queue-bullets">${ammo.slice(0, limit || 3).map(mark).join('') || '<span>Por defecto</span>'}</span>
        ${ammo.length || (slotMode && ui.ammoSlot >= 0) ? '<button class="drum-clear" type="button" data-act="ammoclear" aria-label="Borrar selección">×</button>' : ''}</div>
    </div>
  </section>`;
}

function combatIcon(id: string): string {
  const art: Record<string, string> = {
    corazon: 'hud_art_vida', runa_cian: 'hud_art_pa', botas: 'hud_art_pm', escudo: 'hud_art_escudo',
    hud_bolsa: 'hud_art_bolsa', hud_senal: 'hud_art_senal', libro_abierto: 'hud_art_libro',
    espada_runica: 'mapa_combat', calavera: 'mapa_boss',
  };
  return `<img class="combat-icon" src="${import.meta.env.BASE_URL}icons/${art[id] ?? id}.png" alt="">`;
}

/** Solo se muestran amenazas anunciadas en el estado compartido de la partida. */
function renderEnemyIntent(c: CombatState, me: Unit | undefined, heroIdx: Map<number, number>, cur: Unit | undefined): void {
  const panel = document.getElementById('enemy-intent')!;
  const enemies = c.units.filter((u) => u.hp > 0 && u.team !== (me?.team ?? 'hero'));
  const spell = (u: Unit): string | undefined => u.catacomb?.intent?.spell ?? u.forest?.intent?.spell ?? u.ash?.intent ?? u.abisal?.intent?.spell;
  const enemy = enemies.find((u) => u.id === inspectId) ?? enemies.find((u) => spell(u)) ?? enemies.find((u) => u.id === cur?.id) ?? enemies[0];
  const title = `<h2 class="hud-heading">${combatIcon('calavera')} Intención enemiga</h2>`;
  if (!enemy) { panel.innerHTML = title + '<p class="dim">No quedan enemigos activos.</p>'; return; }
  const id = spell(enemy);
  const def = id ? SPELLS[id] : undefined;
  const targetId = enemy.abisal?.intent?.target ?? enemy.forest?.intent?.target;
  const target = targetId === undefined ? undefined : getUnit(c, targetId);
  const cells = (c.marks ?? []).filter((m) => m.owner === enemy.id && (m.kind.endsWith('-intent') || m.kind === 'omen'));
  const damage = [...new Set(cells.flatMap((m) => m.dmg === undefined ? [] : [m.dmg]))];
  panel.innerHTML = `${title}<div class="intent-unit"><button class="hud-portrait" data-act="uinspect" data-id="${enemy.id}" aria-label="Ficha de ${esc(enemy.name)}"><img src="${unitThumb(enemy, heroIdx.get(enemy.id) ?? 0)}" alt=""></button>
    <div><strong>${esc(enemy.name)}</strong><p class="${def ? 'bad' : 'dim'}">${def ? esc(def.name) : 'Sin ataque anunciado'}</p>${target ? `<p>Objetivo · ${esc(target.name)}</p>` : ''}${damage.length ? `<p>Daño de la marca · ${damage.join(' / ')}</p>` : ''}</div></div>
    ${cells.length ? `<div class="intent-cells">${cells.slice(0, 8).map(() => '<i aria-hidden="true"></i>').join('')}<span>${cells.length} casillas marcadas</span></div>` : ''}`;
}

/** El panel reutiliza los contadores del motor, también para las clases clásicas. */
function resourceModule(c: CombatState, me: Unit): string {
  const details = resourceHtml(c, me);
  const astral = isAstralUnit(me);
  const circuit = isCircuitUnit(me);
  if (circuit || astral || me.kind === 'esferas' || me.kind === 'arquitecto') {
    const count = circuit ? nodesOf(c, me.id).length : astral ? orbsOfOwner(c, me.id).length
      : marksOf(c, me.kind === 'esferas' ? 'sphere' : 'glyph', me.id).length;
    const cap = circuit ? maxNodes(me) : astral ? maxOrbs(me) : me.kind === 'esferas' ? (me.traits?.includes('poder') ? 5 : 3) : 6;
    const label = circuit ? 'Nodos' : me.kind === 'arquitecto' ? 'Glifos' : 'Esferas';
    return `<section class="class-mechanic hud-frame combat-charges"><h2 class="hud-heading">${label}</h2>
      ${resourcePips(count, cap)}
      <b>${count} / ${cap} activos</b>${details}</section>`;
  }
  return details ? `<div class="combat-resource-details">${details}</div>` : '';
}
