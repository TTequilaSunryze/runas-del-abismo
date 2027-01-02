/**
 * ART.UI.09 — HUD gótico inmersivo del combate: componentes independientes sobre el escenario.
 *
 * Arriba a la izquierda: cartela con el nombre de la sala y la ronda, y bandeja de reliquias.
 * Arriba en el centro: orden de iniciativa horizontal y avisos contextuales.
 * Arriba a la derecha: medallones de control (ajustes, volumen, registro, grupo, mapa, ficha, ayuda, abandonar).
 * Abajo (combat.ts): héroe, hechizos con PA y PM, recurso de clase y botón de fin de turno.
 *
 * Este módulo sólo compone HTML a partir del estado: no cambia el combate ni repite reglas del motor.
 * El estado propio de la interfaz (qué ventana emergente está abierta) vive aquí y no se guarda.
 */
import { CLASSES } from '../core/classes/classes';
import { current, getUnit } from '../core/combat/engine';
import { STATUSES } from '../core/statuses';
import type { ClassId, CombatState, StatusKind, Unit } from '../core/state';
import { ZONES } from '../content/zones';
import { OMENS } from '../content/modes';
import { isTraining, type RunState } from '../game/run';
import { stageOf } from '../game/stages';
import { paceOf } from '../game/pace';
import { STATUS_NAME } from '../render/board';
import { esc, tip, ui } from './ctx';
import { statusGi } from './gameicons';
import { TRAIT_TEXT, traitText, unitThumb } from './inspect';
import { medal, ornamentalIcon, pixelMedalIcon } from './ornamental';
import { blessingBar, hpBar } from './panels';
import { frontVolume } from './frontArt';
import { relicGrid } from './relicView';
import './combatHud8.css';

const iconUrl = (id: string): string => `${import.meta.env.BASE_URL}icons/${id}.png`;

/** Ventana emergente abierta junto a los medallones (ajustes, ayuda o grupo), o ninguna. */
export type HudPop = '' | 'ajustes' | 'ayuda' | 'grupo';
export const hud8 = { pop: '' as HudPop, lab: false };

/** Abre o cierra una ventana emergente del HUD (o el panel del laboratorio). */
export function hudToggle(id: string): void {
  if (id === 'lab') hud8.lab = !hud8.lab;
  else hud8.pop = hud8.pop === id ? '' : (id as HudPop);
  ui.rerender();
}
if (typeof document !== 'undefined') document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && hud8.pop && ui.screen === 'combat') { hud8.pop = ''; ui.rerender(); }
});

/** Nombre de la sala para la cartela: el escenario ilustrado, el bioma del tablero o la zona. */
function sceneName(run: RunState, c: CombatState): string {
  return (c.stage ? stageOf(c.stage)?.name : undefined) ?? c.biome ?? ZONES[run.zone]?.name ?? 'Combate';
}

/** Cartela superior izquierda (bajo la banda): sala y ronda, con el tipo de encuentro; el resto, en el tooltip. */
export function plaque(run: RunState, c: CombatState): string {
  const kind = isTraining(run) ? 'Laboratorio' : run.arena ? 'Duelo' : run.kind === 'boss' ? 'Jefe' : run.kind === 'elite' ? 'Élite' : '';
  const where = run.arena ? `${esc(run.arena.nameA)} contra ${esc(run.arena.nameB)}` : `${esc(ZONES[run.zone]?.name ?? '')} · zona ${run.zone + 1} · sala ${run.step + 1}/${run.map.length}`;
  const detail = `<b>${esc(sceneName(run, c))}</b><div class="sm">${where}</div><div class="sm">Ronda ${c.round}${kind ? ` · ${kind}` : ''}</div>${run.exp && run.exp.id !== 'A' ? `<div class="sm">Experimento ${esc(run.exp.id)}</div>` : ''}`;
  // ART.UI.09.1: la cartela de «Las Catacumbas Olvidadas» del mapa (placa ornamental), con la ronda y el tipo dentro
  return `<div class="map-zone-cartela h8-cartela" ${tip(detail)}><h2><span class="h8-cartela-name">${esc(sceneName(run, c))}</span><span class="h8-cartela-round">Ronda ${c.round}${kind ? ` · <em class="${run.kind === 'boss' ? 'boss' : ''}">${kind}</em>` : ''}</span></h2></div>`;
}

/** Botón del laboratorio (sólo en entrenamiento): abre su panel de herramientas bajo la cartela. */
export function labToggle(run: RunState): string {
  return isTraining(run) ? `<button type="button" class="h8-labbtn orn-btn orn-sm${hud8.lab ? ' is-active' : ''}" data-act="hudpop" data-id="lab" aria-expanded="${hud8.lab}">🧪 Laboratorio</button>` : '';
}

/**
 * Avisos contextuales bajo la iniciativa: de quién es el turno, reloj, colocación, objetivos y refuerzos, fin de la
 * regeneración y muerte súbita, ataques anunciados, presagios, modificadores y bendiciones, conexión. Sólo lo que aplica.
 */
export function notices(run: RunState, c: CombatState, goal: string): string {
  const s = ui.session!, cur = current(c);
  const myTurn = s.isMyTurn(), owners = new Set(c.units.filter((u) => u.team === 'hero' && u.owner && u.hp > 0).map((u) => u.owner));
  const omen = run.omen ? OMENS.find((o) => o.id === run.omen) : undefined;
  const turn = c.deploy ? 'Colocación' : c.over ? (c.over === 'win' ? '¡Victoria!' : 'Derrota') : myTurn ? 'Tu turno' : cur ? `Turno de ${esc(cur.name)}` : '';
  const out: string[] = [`<span class="h8-turn turn ${myTurn || c.deploy ? 'mine' : ''} ${c.over ? c.over : ''}">${turn}</span><span id="clock" class="h8-clock"></span>`];
  if (c.deploy) out.push(`<span class="h8-chip">Elige una casilla de inicio azul · listos ${c.deploy.ready.length}/${owners.size}</span>${s.isHost && c.deploy.ready.length ? '<button type="button" class="orn-btn orn-sm" data-act="readyall">Empezar ya</button>' : ''}`);
  if (goal) out.push(goal);
  if (c.round >= 30) out.push(`<span class="h8-chip bad" ${tip('Muerte súbita: el Abismo consume a todos al empezar su turno (5% de la vida máxima por cada ronda desde la 30).')}>☠ El Abismo consume</span>`);
  else if (c.round >= 26) out.push('<span class="h8-chip bad">☠ ronda 30: muerte súbita</span>');
  if (c.round >= 20) out.push(`<span class="h8-chip bad" ${tip('Desde la ronda 20 nadie se regenera ni recibe escudos automáticos, y los pilares dejan de curar.')}>⌛ Sin regeneración</span>`);
  else if (c.round >= 16) out.push('<span class="h8-chip dim">⌛ ronda 20: fin de regeneración</span>');
  if ((c.marks ?? []).some((m) => m.kind === 'omen')) out.push(`<span class="h8-chip bad" ${tip('El jefe ha marcado casillas en rojo: estallan al empezar su próximo turno. Salid de ellas (o cubríos tras un obstáculo si es una línea).')}>⚠ Ataque anunciado</span>`);
  if (omen) out.push(`<span class="h8-chip omen" ${tip(`<b>${omen.icon} ${esc(omen.name)}</b><div class="sm">${esc(omen.text)}</div>`)}>${omen.icon} ${esc(omen.name)}</span>`);
  if (!run.arena) out.push(blessingBar(run));
  if (ui.notice) out.push(`<span class="h8-chip bad">${esc(ui.notice)}</span>`);
  if (!s.t.connected()) out.push('<span class="h8-chip bad">⚠ Conexión perdida: reconectando…</span>');
  else if (!s.hostPresent()) out.push('<span class="h8-chip bad">Anfitrión desconectado: partida en pausa</span>');
  if (s.isHost && cur && !cur.ai && !myTurn && !c.over) out.push('<button type="button" class="orn-btn orn-sm" data-act="skip">Pasar su turno</button>');
  return out.join('');
}

/**
 * Orden de iniciativa horizontal: retrato de cada unidad viva, marco destacado para la que juega, aliados y enemigos
 * diferenciados (banda azul o roja y vida en su color), estados y marca «TÚ». Clic: ficha; al pasar: resalta en el tablero.
 */
export function initiative(c: CombatState, me: Unit | undefined, cur: Unit | undefined, heroIdx: Map<number, number>, inspectId: number | null): string {
  const mineTeam = me?.team ?? 'hero';
  return c.order.map((id) => getUnit(c, id)!).filter((u) => u && u.hp > 0).map((u) => {
    const tot = Math.max(u.maxHp, u.hp + u.shield), pct = Math.max(0, Math.min(100, (u.hp / tot) * 100)), spct = (u.shield / tot) * 100, ally = u.team === mineTeam;
    const sts = Object.entries(u.statuses).filter(([kind, v]) => kind !== 'hobble' && v) as Array<[StatusKind, { turns: number; stacks: number }]>;
    const detail = `<b>${esc(u.name)}</b><div class="sm">${ally ? 'Aliado' : 'Enemigo'} · ${u.hp}/${u.maxHp} PV${u.shield ? ` · escudo ${u.shield}` : ''} · iniciativa ${u.initiative}</div><div class="sm"><span class="lap">${u.ap} PA</span> · <span class="lmp">${u.mp} PM</span> · armadura ${Math.floor(u.armor)}</div>${sts.map(([k, v]) => `<div class="sm">${statusGi(k)} ${esc(STATUS_NAME[k] ?? k)}${v.stacks > 1 && STATUSES[k]?.stack === 'add' ? ` ×${v.stacks}` : ''} (${v.turns} t.)</div>`).join('')}${(u.traits ?? []).map((t) => TRAIT_TEXT[t] ? `<div class="sm dim">${esc(traitText(t, u))}</div>` : '').join('')}<div class="sm dim">Clic o Intro: ficha completa</div>`;
    return `<button type="button" role="listitem" class="tl h8-tl ${cur?.id === u.id ? 'on' : ''} ${ally ? 'ally' : 'foe'} ${u.id === me?.id ? 'isme' : ''} ${u.rank === 'elite' || u.ai === 'boss' ? 'big' : ''} ${inspectId === u.id ? 'insp' : ''}" data-act="uinspect" data-id="${u.id}" aria-label="Ficha de ${esc(u.name)}, ${ally ? 'aliado' : 'enemigo'}, iniciativa ${u.initiative}${cur?.id === u.id ? ', turno actual' : ''}" aria-pressed="${inspectId === u.id}" ${tip(detail)}>
      <img src="${unitThumb(u, heroIdx.get(u.id) ?? 0)}" alt=""><i class="tlhp"><b style="width:${pct}%"></b>${u.shield ? `<s style="left:${pct}%;width:${spct}%"></s>` : ''}</i>${sts.length ? `<span class="tlst">${sts.slice(0, 3).map(([k]) => statusGi(k)).join('')}</span>` : ''}${u.id === me?.id ? '<span class="tlme">TÚ</span>' : ''}${u.ai === 'boss' ? '<span class="h8-crown" aria-hidden="true">♛</span>' : ''}</button>`;
  }).join('');
}

/** Medallones superiores derechos. Los conmutadores del combate (barras, vista, fin automático) van en «Ajustes». */
export function sysControls(run: RunState): string {
  const s = ui.session, others = run.heroes.length > 1;
  const m = (act: string, id: string, icon: string, label: string, on = false, extra = ''): string =>
    medal(`data-act="${act}" ${id ? `data-id="${id}"` : ''} aria-label="${label}" ${on ? 'aria-pressed="true"' : ''} ${extra} ${tip(`<b>${label}</b>`)}`, icon, on ? 'on' : '');
  const leaveWarn = s?.isHost && s.t.kind === 'online' ? '¿Seguro? Termina para todos' : '¿Seguro? Pulsa otra vez';
  return [
    m('hudpop', 'ajustes', pixelMedalIcon(iconUrl('hud_art_ojo')), 'Ajustes del combate', hud8.pop === 'ajustes', 'aria-haspopup="dialog"'),
    frontVolume(),
    m('togglelog', '', ornamentalIcon('grimorio'), 'Registro de combate', ui.logOpen, 'id="logbtn"'),
    others ? m('hudpop', 'grupo', ornamentalIcon('grupo'), 'Compañeros', hud8.pop === 'grupo', 'aria-haspopup="dialog"') : '',
    !run.arena ? m('map', '', ornamentalIcon('mapa'), 'Mapa del acto (M)') : '',
    !run.arena ? m('stats', '', ornamentalIcon('ficha'), 'Ficha del personaje (S)') : '',
    m('hudpop', 'ayuda', ornamentalIcon('ayuda'), 'Ayuda del combate', hud8.pop === 'ayuda', 'aria-haspopup="dialog"'),
    ui.leaveArmed ? `<button type="button" data-act="leave" class="orn-btn orn-sm danger">${leaveWarn}</button>` : m('leave', '', ornamentalIcon('abandonar'), 'Abandonar la expedición'),
  ].join('');
}

/** Contenido de la ventana emergente abierta (ajustes, ayuda o compañeros). */
export function popover(run: RunState, c: CombatState, heroIdx: Map<number, number>): string {
  const s = ui.session!;
  if (hud8.pop === 'ajustes') {
    const row = (act: string, label: string, on: boolean, hint: string): string =>
      `<button type="button" class="orn-row h8-toggle ${on ? 'on' : ''}" data-act="${act}" aria-pressed="${on}"><b>${label}</b><span>${hint}</span><em>${on ? 'Sí' : 'No'}</em></button>`;
    return `<h2>Ajustes del combate</h2>
      ${row('bars', 'Barras de vida', ui.hpBars, 'Sobre cada personaje (V)')}
      ${paceOf(run).tempo ? row('autoend', 'Fin de turno automático', !!s.autoEnd, 'Al gastar PA y PM')  : ''}
      <p class="dim">El volumen está en el medallón del altavoz.</p>`;
  }
  if (hud8.pop === 'ayuda') {
    const k = (key: string, what: string): string => `<li><kbd>${key}</kbd><span>${what}</span></li>`;
    return `<h2>Ayuda del combate</h2><ul class="h8-keys">
      ${k('1–9', 'Elegir hechizo')}${k('Clic', 'Mover o lanzar sobre la casilla')}${k('Esc', 'Cancelar o cerrar')}${k('E', 'Fin de turno')}${k('G', 'Señalar casilla al grupo')}
      ${k('V', 'Barras de vida')}${k('M', 'Mapa del acto')}${k('S', 'Ficha del personaje')}${k('F3', 'Diagnóstico del escenario')}</ul>
      <p class="dim">Pasa el ratón sobre cualquier retrato, hechizo, reliquia o estado para ver su descripción. Clic en un retrato: ficha completa.</p>
      <button type="button" class="orn-btn orn-sm" data-act="tuto">Ver el tutorial</button>`;
  }
  if (hud8.pop === 'grupo') {
    const rows = run.heroes.map((h) => {
      const u = c.units.find((x) => x.owner === h.owner && x.summoner === undefined && x.team === 'hero');
      const sts = u ? (Object.entries(u.statuses).filter(([kind, v]) => kind !== 'hobble' && v) as Array<[StatusKind, unknown]>) : [];
      return `<div class="orn-row h8-mate ${h.owner === s.myId ? 'is-me' : ''}">${u ? `<button type="button" class="h8-mate-port" data-act="uinspect" data-id="${u.id}" aria-label="Ficha de ${esc(h.name)}"><img src="${unitThumb(u, heroIdx.get(u.id) ?? 0)}" alt=""></button>` : ''}
        <div><b>${esc(h.name)}</b> <span class="dim">${esc(CLASSES[h.cls as ClassId]?.name ?? '')}</span>
        ${u ? `${hpBar(Math.max(0, u.hp), u.maxHp, u.shield)}<div class="sm"><span class="lap">${u.ap} PA</span> · <span class="lmp">${u.mp} PM</span>${sts.length ? ` · ${sts.map(([k2]) => statusGi(k2)).join('')}` : ''}${u.hp <= 0 ? ' · <span class="bad">caído</span>' : ''}</div>` : '<div class="sm dim">Sin héroe en este combate</div>'}
        <details><summary class="sm">Reliquias</summary>${relicGrid(h, run, u)}</details></div></div>`;
    }).join('');
    return `<h2>Compañeros</h2><div class="h8-mates">${rows}</div>`;
  }
  return '';
}
