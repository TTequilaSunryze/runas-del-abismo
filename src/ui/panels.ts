// Piezas comunes: barra superior, celdas de objeto con icono, ficha lateral (equipo, hechizos, grupo) y botín.
import { HEAT_HOT, HEAT_OVERLOAD, curseOf, heatTier, pactOf } from '../content/pacts';
import { modDef } from '../content/modes';
import { FEATURES, schoolOf } from '../core/tuning';
import { CLASS_PASSIVE, CLASSES, findRoute } from '../core/classes/classes';
import { SPELLS, type SpellDef } from '../core/classes/spells';
import { BAG_SIZE, PRICE, RARITY_NAME, SLOTS, SLOT_NAME, STAT_NAME, itemPassive, statDiff, statShown, statsText, type Item, type Slot, type StatKey } from '../core/items/items';
import { PATRONS, patronBonus, patronOf } from '../content/boons';
import { BLESSINGS, BOON_MODS } from '../core/boonmods';
import { MAX_SPELL_UPS, UPGRADES, tuned } from '../core/upgrades';
import { SOULS_PER_ARMOR, SOUL_ARMOR, spellOf } from '../core/combat/engine';
import { runeOfferRow, runeStone, runesTab } from './runes';
import { spellbook2 } from './runes2';
import { consequences, secretOpen } from '../content/branching';
import { NODE_HINT, NODE_NAME, availableNodes, eventDef, gearless, heroMaxHp, heroSpec, initialRunePending, isTraining, pendingOf, replaceRunes, revealedMapKind, runes2, statBreakdown, upCount, zoneOf, type BossOption, type HeroSave, type RunState } from '../game/run';
import { expeditionNodeId } from '../game/expeditionMap';
import { EVOLUTIONS } from '../core/evolutions';
import { evolutionMasterCard, reconcileEvolution } from './evolutionMasterCard';
import { RUNES2, resolveSkillTrace, skillRuneIds } from '../core/runes2';
import { learnedOf, redesignOf, skillsFull } from '../core/classes/redesign';
import { esc, mine, tip, ui } from './ctx';
import { itemIcon, spellIcon, spellTip } from './icons';
import { NODE_ART, iconUrl } from './gameicons';
import { rangeText, spellRows, spellSummary } from './spellicons';
import { masterCard } from './masterCard';
import { RELIC_CATALOG } from '../core/relicCatalog';
import { relicGrid, relicList } from './relicView';
import { spellMasterData } from './spellMasterCard';
import { spellRewardData } from './spellRewardData';
import { frontVolume } from './frontArt';
import { medal, ornButtonClass, ornamentalIcon, ornamentalInlineIcon, ornamentalSeparator, type OrnamentalIcon } from './ornamental';
import { sfx } from '../audio/sfx';
import type { Session } from '../game/session';
import { zoneMapArt } from './mapZones';

const RAR = ['ir0', 'ir1', 'ir2', 'ir3'];

/** Botón de silencio y barra de volumen de la música: el mismo control pixel del menú en todas las pantallas. */
export function volumeControl(): string {
  return frontVolume();
}

/** Medallones B02 de la banda superior fuera del combate (en el combate, combatHud8.sysControls). */
export function sysButtons(): string {
  const s = ui.session;
  const warn = s?.isHost && s.t.kind === 'online' ? '¿Seguro? Termina para todos' : '¿Seguro? Pulsa otra vez';
  // ART.GLOBAL.02.3: medallones B02 con los iconos ornamentales B11 (mapa, ficha, abandonar).
  const control = (act: string, icon: OrnamentalIcon, label: string) => medal(`data-act="${act}" aria-label="${label}" ${tip(`<b>${label}</b>`)}`, ornamentalIcon(icon));
  const run = s?.run;
  // En la pantalla de mapa con escenario, el propio escenario es el mapa: no se superpone el tablero histórico.
  const sceneMap = !!run && run.phase === 'map' && !!zoneMapArt(run.zone);
  return `${run && !run.arena && !initialRunePending(run).some(h=>!run.coop||h.owner===ui.myId) && !sceneMap ? control('map', 'mapa', 'Mapa del acto (M)') : ''}${run && !run.arena ? control('stats', 'ficha', 'Ficha del personaje (S)') : ''}${frontVolume()}${ui.leaveArmed ? `<button type="button" data-act="leave" class="${ornButtonClass('danger', 'sm')} orn-armed">${warn}</button>` : control('leave', 'abandonar', 'Abandonar la expedición')}`;
}

/**
 * B04: barra de vida y escudo (marco independiente; los rellenos se recortan por ancho dentro del hueco interior).
 * `after`: vida que quedaría tras un coste previsto (p. ej. el sacrificio del Bárbaro); el tramo que se perdería se marca.
 */
export function hpBar(hp: number, max: number, shield = 0, after?: number): string {
  const total = Math.max(max, hp + shield);
  const life = Math.max(0, Math.min(100, (hp / total) * 100));
  const rest = after === undefined ? life : Math.max(0, Math.min(life, (after / total) * 100));
  return `<span class="orn-hp" role="img" aria-label="Vida ${hp} de ${max}${shield ? `, escudo ${shield}` : ''}${after !== undefined ? `, después ${after}` : ''}"><span class="orn-hp-slot"><i class="orn-hp-life" style="width:${life}%"></i>${after !== undefined && rest < life ? `<i class="orn-hp-loss" style="left:${rest}%;width:${life - rest}%"></i>` : ''}${shield ? `<i class="orn-hp-shield" style="left:${life}%;width:${Math.min(100 - life, (shield / total) * 100)}%"></i>` : ''}</span><b>${after !== undefined && after !== hp ? `${after}/${max} <span class="miss">(antes ${hp})</span>` : `${hp}/${max}`}${shield ? ` <span class="shv">+${shield}</span>` : ''}${after === undefined && max - hp > 0 ? ` <span class="miss">(−${max - hp})</span>` : ''}</b></span>`;
}

/** Escofinas de Eco (siempre a la vista). */
export const escofinas = (h: HeroSave): string => `<span class="orn-count esc" ${tip('<b>Escofinas de Eco</b><div class="sm">Se consiguen desguazando objetos en la Forja, meditando en el descanso o con el Pacto de los Ecos. En la Forja, 3 Escofinas = una mejora de hechizo a elegir.</div>')}><img src="${iconUrl('escofinas')}" alt="">${h.escofinas ?? 0}</span>`;

/** Oro del héroe local, con el icono aprobado. */
const goldCount = (h: HeroSave): string => `<span class="orn-count gold" ${tip('<b>Oro</b>')} aria-label="Oro: ${h.gold}"><img src="${iconUrl('oro')}" alt="">${h.gold}</span>`;

/**
 * B01: banda superior global, la misma en el mapa, las salas y el combate (ART.UI.09.1). En el combate el llamador
 * pasa la vida del héroe local en el combate (`life`) y los medallones del combate (`system`); los avisos del combate
 * van bajo la iniciativa, así que la banda no añade los suyos.
 */
export function topBar(run: RunState, combat?: { life: string; system: string }): string {
  const h = mine(run);
  const online = ui.session!.t.kind === 'online';
  if (run.arena && !combat) return `<div class="bar orn-band"><div class="orn-group orn-place"><span class="zone">Duelo: ${esc(run.arena.nameA)} contra ${esc(run.arena.nameB)}</span></div><span class="grow"></span><div class="orn-group orn-system">${sysButtons()}</div></div>`;
  const merchant = run.phase === 'shop' && !!run.merchant;
  // ART.GLOBAL.02: el identificador sólo hace falta para unirse a una partida en línea.
  const place = run.arena ? `<div class="orn-group orn-place"><span class="zone">${isTraining(run) ? 'Laboratorio de combate' : `Duelo: ${esc(run.arena.nameA)} contra ${esc(run.arena.nameB)}`}</span></div>` : `<div class="orn-group orn-place">${online ? `<b class="code-s" ${tip('<b>Código de la expedición</b><div class="sm">Compártelo para que otros jugadores se unan.</div>')}>${esc(run.code)}</b>` : ''}<span class="zone">Zona ${run.zone + 1} · ${esc(zoneOf(run).name)}</span></div>`;
  const wealth = h ? `<div class="orn-group orn-wealth">${merchant ? '' : goldCount(h)}${escofinas(h)}</div>` : '';
  const life = combat ? `<div class="orn-group orn-life">${combat.life}</div>` : h ? `<div class="orn-group orn-life">${hpBar(h.hp, heroMaxHp(h))}</div>` : '<div class="orn-group orn-life"><span class="dim">Espectador</span></div>';
  return `<div class="bar orn-band${combat ? ' orn-band-combat' : ''}">${place}${ornamentalSeparator}${wealth}${wealth ? ornamentalSeparator : ''}${life}<span class="grow"></span><div class="orn-group orn-system">${combat ? combat.system : sysButtons()}</div></div>${combat ? '' : noticeStack()}`;
}

/** B08: avisos transitorios y de conexión fuera de la banda, con los mismos textos y condiciones. */
function noticeStack(): string {
  const s = ui.session!;
  const items = [
    ui.notice ? `<div class="orn-notice">${esc(ui.notice)}</div>` : '',
    !s.t.connected() ? '<div class="orn-notice alert">Conexión perdida: reconectando…</div>' : !s.hostPresent() ? '<div class="orn-notice alert">Anfitrión desconectado</div>' : '',
  ].join('');
  return items ? `<div class="orn-notices" role="status" aria-live="polite">${items}</div>` : '';
}

/** Qué cambia si me pongo `it` en lugar de lo que llevo en esa ranura. */
export function diffHtml(it: Item, h: HeroSave): string {
  const old = h.equip[it.slot];
  if (old === it) return '';
  if (!old) return '<div class="good sm">Ranura libre: todo es mejora</div>';
  const d = statDiff(it.stats, old.stats);
  const keys = (Object.keys(d) as StatKey[]).filter(statShown);
  if (!keys.length) return '<div class="dim sm">Igual que lo que llevas</div>';
  return `<div class="sm"><span class="dim">Frente a ${esc(old.name)}:</span><br>${keys.map((k) => `<span class="${d[k]! > 0 ? 'good' : 'bad'}">${d[k]! > 0 ? '+' : ''}${d[k]} ${STAT_NAME[k]}</span>`).join('<br>')}</div>`;
}

export function itemHtml(it: Item, withIcon = false): string {
  const passive = itemPassive(it);
  const aff = it.affixes?.length
    ? it.affixes.filter((x) => statShown(x.stat)).map((x) => `<div class="sm affix"><span class="dim">${x.kind === 'prefix' ? 'Prefijo' : 'Sufijo'} · ${esc(x.name)}:</span> <span class="good">+${x.value} ${STAT_NAME[x.stat]}</span></div>`).join('')
    : `<div class="sm">${statsText(it.stats).split(' · ').join('<br>')}</div>`;
  return `<div class="row">${withIcon ? `<span class="cell ${RAR[it.rarity]}" style="width:44px;height:44px">${itemIcon(it)}</span>` : ''}<div><b class="${RAR[it.rarity]}">${esc(it.name)}</b><div class="dim sm">${SLOT_NAME[it.slot]} · <span class="${RAR[it.rarity]}">${RARITY_NAME[it.rarity]}</span></div></div></div>${aff}${passive ? `<div class="sm ir3">★ ${esc(passive.text)}</div>` : ''}${it.lore ? `<i class="dim sm lore-text">${esc(it.lore)}</i>` : ''}`;
}

/** Casilla con el icono del objeto; al pasar el ratón muestra sus datos y la comparación. */
export function cell(it: Item | undefined, attrs: string, h?: HeroSave, slot?: Slot, sel = false): string {
  const t = it ? itemHtml(it, true) + (h ? diffHtml(it, h) : '') : slot ? `<span class="dim">${SLOT_NAME[slot]}: vacío</span>` : '';
  return `<button class="cell ${it ? RAR[it.rarity] : 'empty'} ${sel ? 'sel' : ''}" ${attrs} ${t ? tip(t) : ''}>${itemIcon(it, slot)}</button>`;
}

function statsLine(h: HeroSave): string {
  const u = heroSpec(h);
  const res = !FEATURES.resistances ? '' : (Object.entries(u.resist) as Array<[string, number]>).filter(([, v]) => v).map(([k, v]) => `${{ fire: 'fuego', ice: 'hielo', poison: 'veneno', shadow: 'sombra', holy: 'sagrado' }[k]} ${v}%`).join(', ');
  return `<div class="stats sm orn-row"><span>❤️ ${u.maxHp}</span><span>🛡️ ${u.armor}</span><span ${tip(schoolOf(h.cls) === 'magic' ? 'Clase mágica: suma su Daño mágico y su Daño (físico y mágico) a cada golpe' : 'Clase física: suma su Daño físico y su Daño (físico y mágico) a cada golpe')}>⚔️ +${u.power + ((schoolOf(h.cls) === 'magic' ? u.powerMagic : u.powerPhys) ?? 0)} ${schoolOf(h.cls) === 'magic' ? 'mág.' : 'fís.'}</span><span>🎯 ${u.crit}%</span><span class="pill">PA ${u.maxAp}</span><span class="blu">PM ${u.maxMp}</span><span>⏱️ ${u.initiative}</span></div>${res ? `<div class="sm dim">Resistencias: ${res}</div>` : ''}`;
}

function gearTab(run: RunState, h: HeroSave, selling: boolean): string {
  const others = run.heroes.filter((o) => o !== h);
  const [kind, key] = ui.selItem.split(':');
  const bagIdx = kind === 'bag' ? Number(key) : -1;
  const selIt = kind === 'bag' ? h.bag[bagIdx] : kind === 'slot' ? h.equip[key as Slot] : undefined;
  if (!selIt) ui.selItem = '';
  return `${statsLine(h)}
  <div class="dropzone" data-drop="equip"><div class="lbl">Equipado <span class="dim sm dzhint">· suelta aquí para equipar</span></div>
  <div class="cells">${SLOTS.map((sl) => `<div class="slotbox" data-eslot="${sl}">${cell(h.equip[sl], `data-act="selitem" data-id="slot:${sl}"${h.equip[sl] ? ` data-drag="slot:${sl}"` : ''}`, undefined, sl, ui.selItem === `slot:${sl}`)}<small>${SLOT_NAME[sl]}</small></div>`).join('')}</div></div>
  <div class="dropzone" data-drop="bag"><div class="lbl">Mochila <span class="dim">${h.bag.length}/${BAG_SIZE}</span> <span class="dim sm dzhint">· suelta aquí para quitar</span></div>
  <div class="cells">${Array.from({ length: BAG_SIZE }, (_, i) => cell(h.bag[i], h.bag[i] ? `data-act="selitem" data-id="bag:${i}" data-drag="bag:${i}" data-dslot="${h.bag[i]!.slot}"` : 'disabled', h, undefined, bagIdx === i)).join('')}</div></div>
  ${selIt ? `<div class="detail orn-row"><div class="row"><div class="cell ${RAR[selIt.rarity]} big">${itemIcon(selIt)}</div><div>${itemHtml(selIt)}</div></div>${kind === 'bag' ? diffHtml(selIt, h) : ''}
    <div class="acts">${kind === 'bag'
      ? `<button class="pri ${ornButtonClass('pri', 'sm')}" data-act="equip" data-id="${bagIdx}">Equipar</button>${others.map((o) => `<button class="${ornButtonClass('sec', 'sm')}" data-act="give" data-id="${bagIdx}" data-to="${esc(o.owner)}">Dar a ${esc(o.name)}</button>`).join('')}${selling ? `<button class="${ornButtonClass('sec', 'sm')}" data-act="sell" data-id="${bagIdx}">Vender +${Math.floor(PRICE[selIt.rarity] / 2)} 💰</button>` : ''}<button class="${ornButtonClass('danger', 'sm')}" data-act="drop" data-id="${bagIdx}">Tirar</button>`
      : `<button class="${ornButtonClass('sec', 'sm')}" data-act="unequip" data-id="${key}">Quitar (a la mochila)</button>`}</div></div>`
    : '<div class="dim sm hint">Pasa el ratón por un objeto para ver sus datos. Arrástralo entre la mochila y el equipo para ponértelo o quitártelo, o haz clic para ver más opciones (dárselo a un compañero, venderlo en la tienda…).</div>'}`;
}

function spellsTab(h: HeroSave): string {
  // Sistema Rúnico 2.0: runas por hechizo, sin el antiguo límite global de 4 espacios.
  if (runes2(h)) return spellbook2(h);
  const unit = heroSpec(h);
  const all = unit.spells.filter((sp) => sp.charges === undefined);
  const runes = h.runes ?? [];
  return `<div class="lbl">Runas <span class="dim">${runes.length}/4</span> <button class="orn-btn orn-sm mini" data-act="tab" data-id="runas">Gestionar ✧</button></div>
  <div class="runeslots small">${runes.map((id) => runeStone(id, 'data-act="tab" data-id="runas"')).join('') || '<span class="dim sm">Sin runas</span>'}</div>
  <div class="lbl">Tus hechizos <span class="dim sm">(con runas aplicadas)</span></div>
  <div class="spells">${all.map((sp) => { const d = spellOf(unit, sp.id) ?? tuned(SPELLS[sp.id]!, { ups: h.ups[sp.id] }); const ups = (h.ups[sp.id] ?? []).map((u) => UPGRADES[u]?.icon ?? '').join('');
    return `<div class="srow orn-row" ${tip(spellTip(d))}>${spellIcon(d)}<span class="grow">${esc(d.name)} ${ups}</span><span class="dim sm">${d.ap} PA</span></div>`; }).join('')}</div>`;
}
/** Inventario pasivo personal: no hay ranuras ni acciones de intercambio. */
function relicsTab(h:HeroSave,run:RunState):string {
  return `<div class="lbl">Reliquias personales · ${h.relics.filter(id=>RELIC_CATALOG[id]).length}</div><div class="sm dim">Activas durante esta expedición.</div>${h.relicExhausted?.length?'<div class="sm dim">Alguna rareza se ha agotado; sin recompensa alternativa.</div>':''}${relicList(h,run)}`;
}

/** Indicador de almas del Carcelero (cuentan en toda la partida). */
export function soulsHtml(h: HeroSave): string {
  if (h.cls !== 'carcelero') return '';
  const n = h.souls ?? 0;
  return `<div class="sm souls" ${tip(`Cosecha de almas: cada ${SOULS_PER_ARMOR} almas de la partida, +0,5 de armadura permanente.`)}>💀 ${n} almas · +${Math.floor(n / SOULS_PER_ARMOR) * SOUL_ARMOR} armadura · próxima en ${SOULS_PER_ARMOR - (n % SOULS_PER_ARMOR)}</div>`;
}

function groupTab(run: RunState): string {
  return run.heroes.map((h, i) => `<div class="member orn-row"><div class="row"><b class="p${i % 4}">${esc(h.name)}</b><span class="dim sm">${CLASSES[h.cls].name}</span><span class="grow"></span><span class="pill sm">💰 ${h.gold}</span>${escofinas(h)}</div>${soulsHtml(h)}
    <div class="dim sm">${h.routes.map((r) => findRoute(h.cls, r)?.name).join(' + ')}</div>${hpBar(h.hp, heroMaxHp(h))}
    <div class="runeslots tiny">${(h.runes ?? []).map((id) => runeStone(id, 'tabindex="-1"')).join('')}</div>
    ${h.relicV===1?`<div class="lbl">Reliquias</div>${relicGrid(h,run)}`:''}
    ${gearless(run) ? '' : `<div class="cells tiny">${SLOTS.map((sl) => cell(h.equip[sl], 'disabled', undefined, sl)).join('')}</div>`}</div>`).join('');
}

/** Ficha lateral con pestañas. */
export function sidePanel(run: RunState, selling = false): string {
  const h = mine(run);
  // Fase 2.0: sin equipamiento no hay pestaña de equipo (la ficha abre en hechizos)
  const tabs = ([['equipo', `${ornamentalInlineIcon('mochila')}<span class="orn-tab-label">Equipo</span>`], ['hechizos', `${ornamentalInlineIcon('grimorio')}<span class="orn-tab-label">Hechizos</span>`], ['runas', `${ornamentalInlineIcon('runas')}<span class="orn-tab-label">Runas</span>`], ['reliquias','<span class="orn-tab-label">Reliquias</span>'], ['grupo', `${ornamentalInlineIcon('grupo')}<span class="orn-tab-label">Grupo</span>`]] as Array<[typeof ui.tab, string]>).filter(([id]) => (id !== 'equipo' || !gearless(run))&&(id!=='reliquias'||h?.relicV===1));
  const tab = h ? (ui.tab === 'equipo' && gearless(run) ? 'hechizos' : ui.tab) : 'grupo';
  return `<aside class="side orn-frame"><div class="side-head"><span class="orn-kicker">${h ? `Ficha de ${esc(h.name)}` : 'Expedición'}</span><button class="sideclose ${ornButtonClass('sec', 'sm')}" data-act="side" aria-label="Cerrar la ficha">Cerrar</button></div><div class="tabs orn-tabs${tabs.length > 4 ? ' orn-tabs-many' : ''}" role="tablist">${tabs.map(([id, name]) => `<button class="orn-tab ${tab === id ? 'on' : ''}" role="tab" aria-selected="${tab === id}" data-act="tab" data-id="${id}" ${h || id === 'grupo' ? '' : 'disabled'}>${name}</button>`).join('')}</div>
  <div class="tabbody orn-scroll" role="tabpanel">${tab === 'grupo' || !h ? groupTab(run) : tab === 'hechizos' ? spellsTab(h) : tab === 'runas' ? runesTab(h, run.phase !== 'combat') : tab==='reliquias'?relicsTab(h,run):gearTab(run, h, selling)}</div></aside>`;
}

/** Medallones del borde derecho: abren el equipo, los hechizos, las runas o el grupo por encima del juego. */
export function sideRail(run: RunState): string {
  const h = mine(run);
  const items = ([['equipo', ornamentalIcon('mochila'), 'Equipo y mochila'], ['hechizos', ornamentalIcon('grimorio'), 'Hechizos'], ['runas', ornamentalIcon('runas'), 'Runas: espacios, sinergias y habilidades modificadas'], ['grupo', ornamentalIcon('grupo'), 'Grupo']] as Array<[typeof ui.tab, string, string]>).filter(([id]) => id !== 'equipo' || !gearless(run));
  return `<nav class="siderail orn-rail">${items.map(([id, icon, name]) => medal(`data-act="sidetab" data-id="${id}" ${h || id === 'grupo' ? '' : 'disabled'} ${tip(`<b>${name}</b>`)} aria-label="${name}" aria-pressed="${ui.sideOpen && (h ? ui.tab : 'grupo') === id}"`, icon, ui.sideOpen && (h ? ui.tab : 'grupo') === id ? 'on' : '')).join('')}</nav>`;
}

/** Carta del piloto de recompensas tras el combate. */
function spellRewardCard(d: SpellDef, i: number, upgrade?: { name: string; text: string; now: SpellDef; level: number }): string {
  const name = esc(d.name), action = upgrade ? 'Mejorar' : 'Aprender';
  const stats = (spell: SpellDef) => `<div class="spellreward-stats">
    <span class="spellreward-pa">${spell.ap} PA</span>
    <span class="spellreward-range">${esc(rangeText(spell))}</span>
    ${spell.perTurn ? `<span>${spell.perTurn} por turno</span>` : ''}
    ${spell.cd ? `<span>Espera ${spell.cd + 1}</span>` : ''}
  </div>`;
  return `<article class="spellreward-card${upgrade ? ' is-upgrade' : ''}" ${tip(spellTip(d))}>
    <header class="spellreward-heading">
      ${spellIcon(d, false)}
      <div><p class="spellreward-type">${upgrade ? 'Mejora de hechizo' : 'Hechizo nuevo'}</p><h4>${name}</h4></div>
    </header>
    <div class="spellreward-divider" aria-hidden="true"></div>
    ${upgrade ? `
      <div class="spellreward-copy"><strong>${esc(upgrade.name)}</strong><p>${esc(upgrade.text)}</p></div>
      <dl class="spellreward-compare">
        <div><dt>Antes · Nv. ${upgrade.level}</dt><dd>${stats(upgrade.now)}<p>${esc(spellSummary(upgrade.now))}</p></dd></div>
        <div><dt>Después · Nv. ${upgrade.level + 1}/${MAX_SPELL_UPS + 1}</dt><dd>${stats(d)}<p>${esc(spellSummary(d))}</p></dd></div>
      </dl>` : `<div class="spellreward-copy"><p>${esc(d.text)}</p>${stats(d)}</div>`}
    <button class="spellreward-button" data-act="bossreward" data-id="${i}" aria-label="${action} ${name}">${action}</button>
  </article>`;
}

/** Carta de una opción de la recompensa del jefe. */
function bossCard(h: HeroSave, o: BossOption, i: number, pilot: boolean): string {
  const n = i + 1;
  if (o.kind === 'gold') return `<div class="lootcard rewardskill r1"><div class="row"><span class="emo big">💰</span><div><b>Oro</b><div class="pill sm">Opción ${n}</div></div></div><div class="sm">Recibes ${o.amount} de oro.</div><button class="orn-btn pri" data-act="bossreward" data-id="${i}">Elegir</button></div>`;
  if (o.kind === 'heal') return `<div class="lootcard rewardskill r1"><div class="row"><span class="emo big">❤️</span><div><b>Curación</b><div class="pill sm">Opción ${n}</div></div></div><div class="sm">Recuperas el 50% de tu vida máxima.</div><button class="orn-btn pri" data-act="bossreward" data-id="${i}">Elegir</button></div>`;
  if (pilot && redesignOf(h)) return `<div data-master-spell-option="${i}"></div>`;
  if (o.kind === 'spell') {
    const d = SPELLS[o.id]!;
    if (pilot) return spellRewardCard(d, i);
    return `<div class="lootcard rewardskill r3" ${tip(spellTip(d))}><div class="rewardart">${spellIcon(d)}</div><div class="row"><div><b>${esc(d.name)}</b><div class="pill sm">Opción ${n} · Hechizo nuevo de ${esc(CLASSES[h.cls].name)}</div></div></div><div class="sm">${esc(d.text)}</div><div class="dim sm">${d.ap} PA · ${rangeText(d)}${d.perTurn ? ` · ${d.perTurn} por turno` : ''}${d.cd ? ` · espera ${d.cd + 1}` : ''}</div><button class="orn-btn pri" data-act="bossreward" data-id="${i}">Aprender</button></div>`;
  }
  const d = SPELLS[o.spell]!, g = UPGRADES[o.up], m = BOON_MODS[o.up];
  const have = [...h.boons.filter((b) => BOON_MODS[b]?.target === o.spell), ...(h.ups[o.spell] ?? [])];
  const now = tuned(d, { ups: have }), next = tuned(d, { ups: [...have, o.up] });
  const lvl = upCount(h, o.spell);
  if (pilot) return spellRewardCard(next, i, { name: (g ?? m)?.name ?? o.up, text: (g ?? m)?.text ?? '', now, level: lvl + 1 });
  return `<div class="lootcard rewardskill r2"><div class="rewardart">${spellIcon(next)}</div><div class="row"><div><b>${esc(d.name)}</b><div class="pill sm">Opción ${n} · Mejora: ${g?.icon ?? '✨'} ${esc((g ?? m)?.name ?? o.up)}</div></div></div><div class="sm">${esc((g ?? m)?.text ?? '')}</div><div class="dim sm">Ahora: ${now.ap} PA · ${esc(spellSummary(now))}</div><div class="good sm">Después: ${next.ap} PA · ${esc(spellSummary(next))}</div><div class="dim sm">Nivel del hechizo: ${lvl + 1} → ${lvl + 2} de ${MAX_SPELL_UPS + 1}</div><button class="orn-btn pri" data-act="bossreward" data-id="${i}">Elegir</button></div>`;
}

const pendingSpellSelection=new WeakMap<Session,{key:string,index:number}>();
/** Monta las cartas aprobadas conservando la acción del anfitrión y la sustitución de habilidad. */
export function mountSpellRewards(run: RunState): void {
  const h = mine(run);
  if (!h?.bossOffer) return;
  const session=ui.session,key=JSON.stringify([run.code,h.owner,h.bossOffer]);
  const stored=session&&pendingSpellSelection.get(session);if(session&&stored&&stored.key!==key)pendingSpellSelection.delete(session);
  const pending=stored?.key===key?stored:undefined;
  const views:ReturnType<typeof masterCard>[]=[];
  for (const placeholder of ui.root.querySelectorAll<HTMLElement>('[data-master-spell-option]')) {
    const i = Number(placeholder.dataset.masterSpellOption), o = h.bossOffer[i];
    if (!o) continue;
    if(placeholder.closest('.ornamental-stage')){
      const state=pending?(pending.index===i?'selected':'unavailable'):!session?.hostPresent()||!session.t.connected()?'unavailable':'normal';
      const card=masterCard(spellRewardData(h,o,i),state,()=>{
        if(!session||ui.session!==session||pendingSpellSelection.has(session)||!session.hostPresent()||!session.t.connected())return;
        const selection={key,index:i};pendingSpellSelection.set(session,selection);sfx.click();card.setState('selected');for(const v of views)if(v!==card)v.setState('unavailable');
        const submit=()=>{const current=session.run&&mine(session.run);if(ui.session!==session||!current?.bossOffer||JSON.stringify([session.run!.code,current.owner,current.bossOffer])!==key){pendingSpellSelection.delete(session);return;}
          if(o.kind==='spell'&&(skillsFull(current)||o.swap)){pendingSpellSelection.delete(session);ui.swapPick=i;ui.rerender();return;}
          session.act({a:'bossreward',idx:i});window.setTimeout(()=>{if(pendingSpellSelection.get(session)===selection){pendingSpellSelection.delete(session);if(ui.session===session)ui.rerender();}},2200);
        };if(matchMedia('(prefers-reduced-motion: reduce)').matches)submit();else window.setTimeout(submit,280);
      });
      views.push(card);const button=card.element.querySelector<HTMLButtonElement>('.orc-select')!;button.dataset.spellPick=String(i);
      placeholder.replaceWith(card.element);continue;
    }
    if (o.kind === 'gold' || o.kind === 'heal') {
      const gold = o.kind === 'gold';
      const card = masterCard({id:`fallback-${i}`,variant:'spell',name:gold?'Oro':'Curación',category:'Recompensa alternativa',art:iconUrl(gold?'oro':'curacion'),artNative:128,description:gold?`Recibes ${o.amount} de oro.`:'Recuperas el 50% de tu vida máxima.',density:window.innerHeight<=780?'compact':undefined,actionLabel:'Elegir'},'normal',()=>{});
      card.element.classList.add('rs-fallback');
      const button=card.element.querySelector<HTMLButtonElement>('.mc-action')!;
      button.dataset.act='bossreward'; button.dataset.id=String(i); placeholder.replaceWith(card.element); continue;
    }
    const d = SPELLS[o.kind === 'spell' ? o.id : o.spell]!;
    const have = [...h.boons.filter(b => BOON_MODS[b]?.target === d.id), ...(h.ups[d.id] ?? [])];
    const sockets = skillRuneIds(h.skillRunes?.[d.id]);
    const before = resolveSkillTrace(tuned(d, { ups: have }), sockets, h.cls, h.evolutions ?? []).spell;
    const resolved = resolveSkillTrace(o.kind === 'up' ? tuned(d, { ups: [...have, o.up] }) : d, sockets, h.cls, h.evolutions ?? []);
    const notes: string[] = [];
    if (o.kind === 'up') {
      const upgrade = UPGRADES[o.up] ?? BOON_MODS[o.up];
      const old = new Map(spellRows(before));
      const changes = spellRows(resolved.spell).filter(([key, value]) => old.has(key) && old.get(key) !== value)
        .map(([key, value]) => `${key} ${old.get(key)} → ${value}`);
      notes.push(`${upgrade?.name ?? o.up}: ${changes.length ? changes.join(' · ') : upgrade?.text ?? ''}`);
    }
    for (const trace of resolved.traces) if (trace.changes.length) notes.push(`${trace.name}: ${trace.changes.join(' · ')}`);
    const data = spellMasterData(resolved.spell, {
      role: o.kind === 'up' ? 'Mejora' : 'Avanzado', upgrades: o.kind === 'up' ? upCount(h, d.id) + 1 : 0,
      sockets, notes, descriptionLabel: o.kind === 'up' || resolved.traces.length ? 'Descripción base' : undefined,
      density: placeholder.closest('.reward-chamber') && window.innerHeight>780 ? undefined : 'compact', actionLabel: o.kind === 'up' ? 'Mejorar' : 'Aprender',
    });
    const card = masterCard(data, 'normal', () => {});
    const button = card.element.querySelector<HTMLButtonElement>('.mc-action')!;
    button.dataset.act = 'bossreward'; button.dataset.id = String(i);
    placeholder.replaceWith(card.element);
  }
}

/**
 * Opciones del Santuario con el estilo común de las salas (barra con extremos en punta, una encima de otra):
 * icono del hechizo, nombre de la mejora y lo que cambia (verde) frente a lo que tienes ahora.
 */
export function shrineOptions(h: HeroSave): string {
  if (ui.swapPick >= 0 && swapPanel(h)) return swapPanel(h);
  const opt = (i: number, icon: string, title: string, lines: string, foot: string, tipHtml = ''): string =>
    `<button class="raw evcard" data-act="bossreward" data-id="${i}" ${tipHtml ? tip(tipHtml) : ''}><b><span class="evico">${icon}</span>${title}</b><ul>${lines}</ul>${foot ? `<span class="votes">${foot}</span>` : ''}</button>`;
  return `<div class="evopts">${(h.bossOffer ?? []).map((o, i) => {
    if (o.kind === 'gold') return opt(i, '💰', 'Oro', `<li class="up">Recibes ${o.amount} de oro</li>`, '');
    if (o.kind === 'heal') return opt(i, '❤️', 'Curación', '<li class="up">Recuperas el 50% de tu vida máxima</li>', '');
    if (o.kind === 'spell') {
      const d = SPELLS[o.id]!;
      return opt(i, spellIcon(d, false), `${esc(d.name)} <small>· hechizo nuevo</small>`, `<li class="up">${esc(d.text)}</li><li class="dim">${d.ap} PA · ${rangeText(d)}${d.cd ? ` · espera ${d.cd + 1}` : ''}</li>`, '', spellTip(d));
    }
    const d = SPELLS[o.spell]!, g = UPGRADES[o.up], m = BOON_MODS[o.up];
    const have = [...h.boons.filter((b) => BOON_MODS[b]?.target === o.spell), ...(h.ups[o.spell] ?? [])];
    const now = tuned(d, { ups: have }), next = tuned(d, { ups: [...have, o.up] });
    const lvl = upCount(h, o.spell);
    return opt(i, spellIcon(next, false), `${esc(d.name)} <small>· ${g?.icon ?? '✨'} ${esc((g ?? m)?.name ?? o.up)}</small>`,
      `<li class="up">${esc((g ?? m)?.text ?? '')}</li><li class="up">Después: ${next.ap} PA · ${esc(spellSummary(next))}</li><li class="dim">Ahora: ${now.ap} PA · ${esc(spellSummary(now))}</li>`,
      `Nivel del hechizo ${lvl + 1} → ${lvl + 2} de ${MAX_SPELL_UPS + 1}`);
  }).join('')}</div>`;
}

/**
 * Fase 4.0: con el máximo de habilidades, aprender una nueva obliga a sustituir una aprendida. Se elige cuál (con aviso de
 * qué runas se trasladan y cuáles se pierden, calculado por replaceRunes) o se cancela: nada cambia hasta confirmar.
 */
export function swapPanel(h: HeroSave): string {
  const o = h.bossOffer?.[ui.swapPick];
  if (!o || o.kind !== 'spell' || (!skillsFull(h) && !o.swap)) return '';
  const nu = SPELLS[o.id]!, max = redesignOf(h)!.maxSkills;
  const rows = learnedOf(h).map((id) => {
    const d = SPELLS[id]!, r = replaceRunes(h, id, o.id);
    const runes = [...r.kept.map((x) => `<li class="up">Se traslada: ${esc(RUNES2[x]?.name ?? x)}</li>`), ...r.lost.map((x) => `<li class="down">Se pierde: ${esc(RUNES2[x]?.name ?? x)} (no encaja en ${esc(nu.name)})</li>`)].join('');
    const ups = h.ups[id]?.length ? `<li class="down">Se pierden sus ${h.ups[id]!.length} mejoras</li>` : '';
    return `<button class="raw evcard" data-act="swapgo" data-id="${esc(id)}"><b><span class="evico">${spellIcon(d, false)}</span>Sustituir ${esc(d.name)}</b><ul>${runes || '<li class="dim">No lleva runas</li>'}${ups}</ul></button>`;
  }).join('');
  return `<div class="panel loot boon"><div class="row"><h3>Tienes ${max} habilidades: ¿cuál sustituye ${esc(nu.name)}?</h3><span class="grow"></span><button data-act="swapcancel">Cancelar</button></div>
  <div class="dim sm">Las habilidades básicas no se sustituyen. Las runas compatibles pasan a la habilidad nueva; las demás se pierden.</div><div class="evopts">${rows}</div></div>`;
}

/** Evolución pendiente tras el jefe de una zona. */
export function evolutionRow(run: RunState): string {
  const h = mine(run);
  if (!h?.evoOffer?.length) return '';
  return `<section class="panel loot boon evolutionreward" data-evolution-offer><header><h3>Despertar del poder</h3><p>Elige una evolución para tu ${esc(CLASSES[h.cls].name)}.</p></header>
    <div class="evolutionchoices" data-evolution-count="${h.evoOffer.length}">${h.evoOffer.map((_,i)=>`<div data-master-evolution-option="${i}"></div>`).join('')}</div></section>`;
}

let lastEvolutionOffer = '';
export function mountEvolutionRewards(run: RunState): void {
  reconcileEvolution(run,ui.session);
  const h = mine(run);
  const key = h?.evoOffer?.length ? `${run.code}:${h.owner}:${h.evoOffer.join(',')}` : '';
  const reveal = key !== lastEvolutionOffer;
  lastEvolutionOffer = key;
  document.querySelectorAll<HTMLElement>('[data-master-evolution-option]').forEach(slot => {
    const index = Number(slot.dataset.masterEvolutionOption);
    const id = h?.evoOffer?.[index];
    if (!id || !EVOLUTIONS[id]) return;
    const {element} = evolutionMasterCard(EVOLUTIONS[id]!, 'normal', reveal);
    const action = element.querySelector<HTMLElement>('.mc-action')!;
    action.dataset.act='evolve'; action.dataset.id=String(index);
    slot.replaceWith(element);
  });
}

/** Recompensa del jefe pendiente: mejora, mejora y hechizo nuevo. */
export function bossRow(run: RunState, modal = false): string {
  const h = mine(run);
  if (!h?.bossOffer) return '';
  if (ui.swapPick >= 0 && swapPanel(h)) return swapPanel(h);
  // H4: el Santuario y la recompensa de jefe sin bendiciones disponibles ofrecen mejoras de hechizo
  const shrine = run.room?.kind === 'shrine', spells = h.bossOffer.some((o) => o.kind === 'spell');
  const pilot = modal && !shrine && h.bossOffer.some((o) => o.kind === 'spell' || o.kind === 'up');
  return `<div class="panel loot boon${pilot ? ' spellreward-panel' : ''}"><div class="row"><h3>${pilot ? 'Recompensa de hechizos' : shrine ? '✨ Santuario: mejora un hechizo' : spells ? '👑 Recompensa: elige una' : '🔧 Mejora de hechizo: elige una'}</h3><span class="grow"></span></div>
  <div class="dim sm">${pilot && spells && h.bossOffer.some((o) => o.kind === 'up') ? `Aprende o mejora un hechizo de ${esc(CLASSES[h.cls].name)}.` : spells ? `Hechizos nuevos de ${esc(CLASSES[h.cls].name)}.` : 'Mejora para una de tus habilidades equipadas: dura toda la expedición.'}</div>
  <div class="cards c${Math.min(4, h.bossOffer.length)}${pilot ? ' spellreward-grid' : ''}">${h.bossOffer.map((o, i) => bossCard(h, o, i, pilot)).join('')}</div></div>`;
}

/**
 * Opciones de una bendición pendiente con el estilo de las elecciones de sala (barras con extremos en punta, una encima de
 * otra, como el Descanso): icono, nombre, qué hace y qué cambia. Se usan en la Sala de recompensas y en los eventos.
 */
export function blessingOptions(h: HeroSave): string {
  if (!h.boonOffer) return '';
  const counts = patronBonus(h.boons).counts;
  const opt = (i: number, icon: string, title: string, lines: string, foot = '', tipHtml = ''): string =>
    `<button class="raw evcard blesscard" data-act="boon" data-id="${i}" ${tipHtml ? tip(tipHtml) : ''}><b><span class="evico">${icon}</span>${title}</b><ul>${lines}</ul>${foot ? `<span class="votes">${foot}</span>` : ''}</button>`;
  return `<div class="evopts">${h.boonOffer.spells.map((id, i) => {
    const pp = patronOf(id), n = pp ? (counts[pp.id] ?? 0) + 1 : 0;
    const set = pp && n >= 2 && !pp.noSet ? `Con esta: ${n} de ${esc(pp.name)} → ${esc(n >= 3 ? pp.threeText : pp.twoText)}` : '';
    const bl = BLESSINGS[id];
    if (bl) return opt(i, bl.icon, `${esc(bl.name)} <small>· bendición de clase</small>`, `<li class="up">${esc(bl.text)}</li>`, set);
    const mod = BOON_MODS[id];
    if (mod) {
      const base = SPELLS[mod.target]!, have = [...h.boons.filter((b) => BOON_MODS[b]?.target === mod.target), ...(h.ups[mod.target] ?? [])];
      const now = tuned(base, { ups: have }), next = tuned(base, { ups: [id, ...have] });
      return opt(i, spellIcon(next, false), `${esc(mod.name)} <small>· mejora de ${esc(base.name)}</small>`, `<li class="up">${esc(mod.text)}</li><li class="up">Después: ${next.ap} PA · ${esc(spellSummary(next))}</li><li class="dim">Ahora: ${now.ap} PA · ${esc(spellSummary(now))}</li>`, set, spellTip(next));
    }
    const d = SPELLS[id]!;
    return opt(i, spellIcon(d, false), `${esc(d.name)} <small>· hechizo nuevo de ${esc(CLASSES[h.cls].name)}</small>`, `<li class="up">${esc(d.text)}</li><li class="dim">${d.ap} PA · ${rangeText(d)}${d.perTurn ? ` · ${d.perTurn} por turno` : ''}${d.cd ? ` · espera ${d.cd + 1}` : ''}</li>`, set, spellTip(d));
  }).join('')}</div>`;
}

/** Bendición pendiente (fuera de la Sala de recompensas, p. ej. tras un evento): las mismas opciones de sala. */
export function boonRow(run: RunState): string {
  const h = mine(run);
  if (!h?.boonOffer) return '';
  const p = PATRONS[h.boonOffer.patron]!;
  const nBless = h.boons.filter((b) => BLESSINGS[b] || BOON_MODS[b]).length;
  return `<div class="panel loot boon blessrow"><div class="row"><h3>🌟 Bendición de ${esc(CLASSES[h.cls].name)}: elige una</h3><span class="grow"></span><span class="dim sm">Bendiciones: ${nBless}</span></div>
  <div class="dim sm">Modifican tus mecánicas de clase o tus habilidades equipadas y duran toda la expedición.${p.noSet ? '' : ` Con 2 de ${esc(p.name)}: ${esc(p.twoText)} · con 3: ${esc(p.threeText)}.`}</div>
  ${blessingOptions(h)}</div>`;
}

/** Todo lo que el jugador tiene pendiente de elegir. */
export function modernRewardKind(run: RunState): 'rune' | 'evolution' | 'spell' | 'relic' | undefined {
  const h=mine(run);
  if(h?.relicOffers?.length)return 'relic';
  if (h?.runeOffers?.length) return h.runeOffers[0]?.sys===2?'rune':undefined;
  if (h?.boonOffer) return undefined;
  if (h?.evoOffer?.length) return 'evolution';
  if (h?.bossOffer) return 'spell';
  return undefined;
}
export const pendingRows = (run: RunState): string => {
  // La cámara común monta las ofertas actuales después del render. Los formatos históricos y el alijo conservan su ruta.
  if (modernRewardKind(run)) return '';
  const postCombat = run.phase === 'map' && !!run.report && run.report.stamp===run.stamp && !run.arena;
  if (postCombat && ui.reportClosed !== run.report!.stamp) return '';
  const rune = runeOfferRow(run, !postCombat);
  if (!postCombat) return `${rune}${boonRow(run)}${evolutionRow(run)}${bossRow(run)}${stashRow(run)}${lootRow(run)}`;
  const next = rune || boonRow(run) || evolutionRow(run) || bossRow(run, true) || stashRow(run) || lootRow(run);
  return next ? `<div class="modal rewardstage"><div class="rewardstage-inner">${next}</div></div>` : '';
};

/** Control para cambiar de sala: el anfitrión espera a que todos estén listos; los demás pulsan «Listo». */
export function advanceBar(run: RunState, label: string, act = 'leavenode'): string {
  const s = ui.session!;
  const h = mine(run);
  const wait = s.waiting();
  const others = run.heroes.filter((x) => x.owner !== s.myId && (!run.coop || !s.isHost || wait.includes(x) || run.ready[x.owner]===run.stamp));
  const status = others.length ? `<span class="sm">${others.map((x) => { const p = pendingOf(run, x); const ok = !p.length && run.ready[x.owner] === run.stamp; return `<span class="${ok ? 'good' : 'dim'}" ${tip(p.length ? `Le falta elegir: ${p.join(', ')}` : ok ? 'Listo' : 'Aún no ha pulsado Listo')}>${ok ? '✔' : '⏳'} ${esc(x.name)}</span>`; }).join(' ')}</span>` : '';
  if (s.isHost) {
    // si a nadie le queda nada por elegir (solo falta que pulsen «Listo»), el anfitrión puede seguir igualmente
    const onlyReady = wait.length > 0 && wait.every((x) => !pendingOf(run, x).length);
    const who = wait.map((x) => `${esc(x.name)}${pendingOf(run, x).length ? ` (eligiendo ${pendingOf(run, x).join(', ')})` : ' (debe pulsar «Estoy listo»)'}`).join(', ');
    return `<div class="row advance">${status}<span class="grow"></span>${wait.length ? `<span class="sm">⏳ Esperando a ${who}</span>` : ''}${onlyReady ? '<button data-act="forceready">Seguir sin esperar</button>' : ''}${act ? `<button class="orn-btn pri" data-act="${act}" ${wait.length ? 'disabled' : ''}>${label}</button>` : ''}</div>`;
  }
  const pend = h ? pendingOf(run, h) : [];
  const ready = !!h && run.ready[h.owner] === run.stamp;
  return `<div class="row advance ${ready || pend.length ? '' : 'callout'}">${status}<span class="grow"></span>${h ? `<button class="${ready ? '' : 'pri'}" data-act="ready" ${pend.length ? 'disabled' : ''} ${pend.length ? tip(`Antes elige: ${pend.join(', ')}`) : ''}>${ready ? '✔ Listo (deshacer)' : pend.length ? `Elige tu ${pend[0]}` : 'Estoy listo'}</button>` : ''}<span class="dim sm">${ready ? 'Esperando al anfitrión…' : 'Pulsa «Estoy listo» para que el anfitrión pueda seguir'}</span></div>`;
}

/** Botín pendiente: tarjetas grandes con icono, datos y comparación. */
/** Botín propio que no cabía: equiparlo, guardarlo o venderlo. */
export function stashRow(run: RunState): string {
  const h = mine(run);
  const list = (run.stash ?? []).map((it, i) => ({ it, i })).filter(({ it }) => !it.owner || it.owner === h?.owner);
  if (!list.length || !h) return '';
  return `<div class="panel loot"><div class="row"><h3>🧰 Tu botín sin guardar (${list.length})</h3><span class="grow"></span><span class="dim sm">Mochila ${h.bag.length}/${BAG_SIZE}</span></div>
  <div class="dim sm">No te cabía en la mochila. Es solo tuyo: equípalo, guárdalo (haz sitio antes) o véndelo al 50%.</div>
  <div class="stash">${list.map(({ it, i }) => `<div class="stashitem"><span class="cell ${RAR[it.rarity]}" ${tip(itemHtml(it, true) + diffHtml(it, h))}>${itemIcon(it)}</span><div class="sm"><b class="${RAR[it.rarity]}">${esc(it.name)}</b><div class="dim">${SLOT_NAME[it.slot]}</div></div>
    <span class="grow"></span><button class="orn-btn orn-sm mini" data-act="stash" data-id="${i}" data-op="equip">Equipar</button><button class="orn-btn orn-sm mini" data-act="stash" data-id="${i}" data-op="bag">Mochila</button><button class="orn-btn orn-sm mini" data-act="stash" data-id="${i}" data-op="split">Vender · ${Math.floor(PRICE[it.rarity] / 2)} 💰</button></div>`).join('')}</div></div>`;
}

export function lootRow(run: RunState): string {
  const h = mine(run);
  const offer = h ? run.offers[ui.myId] : undefined;
  if (!offer || !h) return '';
  return `<div class="panel loot"><div class="row"><h3>🎁 Botín: elige uno</h3><span class="grow"></span><button class="orn-btn orn-sm mini" data-act="pick" data-id="-1">No quiero ninguno</button></div>
  <div class="cards">${offer.map((it, i) => `<div class="lootcard ${RAR[it.rarity]}"><div class="row"><div class="cell ${RAR[it.rarity]} big">${itemIcon(it)}</div><div>${itemHtml(it)}</div></div>${diffHtml(it, h)}<button class="orn-btn pri" data-act="pick" data-id="${i}">Quedármelo</button></div>`).join('')}</div>
  <div class="dim sm">Si la ranura está ocupada, va a tu mochila y decides después.</div></div>`;
}

/** Ficha del personaje: estadísticas base + todo lo que las modifica, habilidades, reliquias y bendiciones. */
export function statsModal(run: RunState): string {
  const me = mine(run);
  const h = run.heroes.find((x) => x.owner === ui.statsOf) ?? me ?? run.heroes[0];
  if (!h) return '';
  const tabs = `<div class="tabs stabs orn-tabs">${run.heroes.map((x, i) => `<button class="orn-tab ${ui.statsOf !== '*' && x === h ? 'on' : ''}" data-act="statsof" data-id="${esc(x.owner)}"><span class="p${i % 4}">${esc(x.name)}</span>${x === me ? ' (tú)' : ''}</button>`).join('')}${run.heroes.length > 1 ? `<button class="orn-tab ${ui.statsOf === '*' ? 'on' : ''}" data-act="statsof" data-id="*">${ornamentalInlineIcon('grupo')} Comparar grupo</button>` : ''}</div>`;
  const passive = (x: HeroSave): string => { const p = redesignOf(x)?.passive ?? CLASS_PASSIVE[x.cls]; return p ? `<div class="passive"><b>${p.icon} Pasiva: ${esc(p.name)}</b><div class="sm">${esc(p.text)}</div></div>` : ''; };
  if (ui.statsOf === '*') {
    const all = run.heroes.map((x) => ({ x, rows: statBreakdown(x) }));
    const keys = all[0]!.rows.map((r) => r.key);
    return `<div class="modal" id="statsmodal"><div class="panel wide orn-frame"><div class="orn-frame-body orn-scroll">
    <div class="row"><h2>Comparar grupo</h2><span class="grow"></span><button class="mini ${ornButtonClass('sec', 'sm')}" data-act="stats">Cerrar</button></div>${tabs}
    <table class="stattab cmp"><tr><th>Estadística</th>${all.map(({ x }, i) => `<th class="p${i % 4}">${esc(x.name)}<div class="dim sm">${esc(CLASSES[x.cls].name)}</div></th>`).join('')}</tr>
    ${keys.map((k) => { const vals = all.map(({ x, rows }) => { const r = rows.find((y) => y.key === k)!; return { r, x }; }); const best = Math.max(...vals.map((v) => v.r.total)); return `<tr><td>${esc(vals[0]!.r.name)}</td>${vals.map(({ r, x }) => `<td class="${r.total === best && vals.length > 1 ? 'good' : ''}"><b>${k === 'hp' ? `${x.hp}/${r.total}` : r.total}</b></td>`).join('')}</tr>`; }).join('')}
    <tr><td>Oro · Escofinas</td>${all.map(({ x }) => `<td>💰 ${x.gold} · 🔔 ${x.escofinas ?? 0}</td>`).join('')}</tr>
    </table>
    <div class="cards c${Math.min(4, run.heroes.length)}">${all.map(({ x }) => `<div class="panel">${passive(x)}<div class="lbl">Bendiciones</div>${x.boons.filter((b) => BLESSINGS[b]).map((b) => `<div class="sm good" ${tip(esc(BLESSINGS[b]!.text))}>${BLESSINGS[b]!.icon} ${esc(BLESSINGS[b]!.name)}</div>`).join('') || '<div class="dim sm">Ninguna</div>'}<div class="lbl">Habilidades</div><div class="chips">${heroSpec(x).spells.filter((sp) => sp.charges === undefined).map((sp) => { const d = tuned(SPELLS[sp.id]!, sp); return `<span class="chip" ${tip(spellTip(d))}>${spellIcon(d, false)}</span>`; }).join('')}</div></div>`).join('')}</div>
    </div></div></div>`;
  }
  const rows = statBreakdown(h);
  const spec = heroSpec(h);
  const pat = patronBonus(h.boons);
  return `<div class="modal" id="statsmodal"><div class="panel wide orn-frame"><div class="orn-frame-body orn-scroll">
  <div class="row"><h2>${esc(h.name)}</h2><span class="dim">${esc(CLASSES[h.cls].name)} · ${esc(findRoute(h.cls, h.routes[0] ?? '')?.name ?? '')}</span><span class="grow"></span><button class="mini ${ornButtonClass('sec', 'sm')}" data-act="stats">Cerrar</button></div>${tabs}${passive(h)}
  <table class="stattab"><tr><th>Estadística</th><th>Base</th><th>Modificadores</th><th>Total</th></tr>
  ${rows.map((r) => `<tr><td>${esc(r.name)}</td><td class="dim">${r.base}</td><td class="sm">${r.parts.map(([n, v]) => `<span class="${v > 0 ? 'good' : 'bad'}">${v > 0 ? '+' : ''}${v} ${esc(n)}</span>`).join(' · ') || '<span class="dim">—</span>'}</td><td><b>${r.key === 'hp' ? `${h.hp}/${r.total}` : r.total}</b></td></tr>`).join('')}
  </table>
  ${h.relicV===1?`<div class="lbl">Reliquias de ${esc(h.name)}</div>${relicGrid(h,run)}`:''}
  <div class="cards c2">
    <div><div class="lbl">Habilidades</div><div class="chips">${spec.spells.filter((x) => x.charges === undefined).map((sp) => { const d = tuned(SPELLS[sp.id]!, sp); return `<span class="chip" ${tip(spellTip(d))}>${spellIcon(d)} ${esc(d.name)}</span>`; }).join('')}</div>
    ${Object.values(h.bag2).some((n) => n > 0) ? `<div class="lbl">Consumibles</div><div class="chips">${Object.entries(h.bag2).filter(([, n]) => n > 0).map(([id, n]) => `<span class="chip" ${tip(spellTip(SPELLS[id]!))}>${spellIcon(SPELLS[id]!, false)} ${esc(SPELLS[id]!.name)} x${n}</span>`).join('')}</div>` : ''}</div>
    <div>${h.runes?.length ? `<div class="lbl">Runas</div><div class="runeslots small">${h.runes.map((id) => runeStone(id, 'tabindex="-1"')).join('')}</div>` : ''}
    ${h.boons.some((b) => BLESSINGS[b]) ? `<div class="lbl">Bendiciones de clase</div>${h.boons.filter((b) => BLESSINGS[b]).map((b) => `<div class="sm good" ${tip(esc(BLESSINGS[b]!.text))}>${BLESSINGS[b]!.icon} ${esc(BLESSINGS[b]!.name)}</div>`).join('')}` : ''}
    ${Object.keys(pat.counts).some((id) => !PATRONS[id]!.noSet) ? `<div class="lbl">Bendiciones</div>${Object.entries(pat.counts).filter(([id]) => !PATRONS[id]!.noSet).map(([id, n]) => { const p = PATRONS[id]!; return `<div class="sm ${n >= 2 ? 'good' : 'dim'}">${p.icon} ${esc(p.name)} ${n}/3 · ${n >= 3 ? esc(p.threeText) : n >= 2 ? esc(p.twoText) : `con 2: ${esc(p.twoText)}`}</div>`; }).join('')}` : ''}
    ${h.boons.some((b) => BOON_MODS[b]) ? `<div class="lbl">Hechizos mejorados</div>${h.boons.filter((b) => BOON_MODS[b]).map((b) => `<div class="sm" ${tip(esc(BOON_MODS[b]!.text))}>✨ ${esc(BOON_MODS[b]!.name)} <span class="dim">(${esc(SPELLS[BOON_MODS[b]!.target]!.name)})</span></div>`).join('')}` : ''}
    ${(spec.traits ?? []).filter((t) => !Object.values(BLESSINGS).some((b) => b.trait === t)).length ? `<div class="lbl">Efectos especiales</div>${(spec.traits ?? []).filter((t) => !Object.values(BLESSINGS).some((b) => b.trait === t)).map((t) => `<div class="sm">${esc(TRAIT_LABEL[t] ?? t)}</div>`).join('')}` : ''}</div>
  </div></div></div></div>`;
}
const TRAIT_LABEL: Record<string, string> = { venom: 'Tus venenos aplican 1 carga más', ignite: 'Todo tu daño quema', execute: 'Tus críticos hacen el doble', mender: 'Curas y escudos +30%', guard: 'Empiezas cada turno con escudo', thorns: 'Devuelves el 30% del daño cuerpo a cuerpo', regen: 'Te regeneras cada turno', enrage: '+40% de daño con poca vida' };

/** Mapa de lectura izquierda → derecha; la geometría y los estados proceden del grafo de la expedición. */
export function mapSvg(run: RunState, pick = false): string {
  // de izquierda (inicio) a derecha (jefe)
  const L = run.map.length, colW = 78, H = 300, W = L * colW;
  const pos = (l: number, i: number): [number, number] => [colW / 2 + l * colW, 10 + ((i + 0.5) / run.map[l]!.length) * (H - 40)];
  const avail = run.phase === 'map' ? availableNodes(run) : [];
  const here = (l: number, i: number): boolean => run.trail[l] === i && l < run.step;
  const current = (l: number, i: number): boolean => run.phase !== 'map' && l === run.step && run.trail[l] === i;
  const me = mine(run);
  const pending = me ? pendingOf(run, me) : [];
  const canPick = pick && !!me && !pending.length;
  const PCOL = ['#e8607a', '#5a9cf0', '#5fcf70', '#e8bd40'];
  const votesAt = (i: number): Array<{ name: string; col: string; mine: boolean }> => run.heroes.map((h, k) => ({ h, k })).filter(({ h }) => run.mapVotes?.[h.owner] === i).map(({ h, k }) => ({ name: h.name, col: PCOL[k % 4]!, mine: h.owner === ui.myId }));
  const lines = run.links.map((rows, l) => rows.map((to, i) => to.map((j) => {
    const [x1, y1] = pos(l, i), [x2, y2] = pos(l + 1, j);
    const walked = run.trail[l] === i && (here(l + 1, j) || current(l + 1, j));
    const next = run.trail[l] === i && l + 1 === run.step && avail.includes(j);
    const toSealed = run.map[l + 1]![j] === 'vault' && !secretOpen(run);
    const cls = walked ? 'walked' : next ? 'next' : toSealed ? 'sealed' : 'future';
    return `<line class="route-under" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><line class="route ${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  }).join('')).join('')).join('');
  const nodes = run.map.map((row, l) => row.map((k, i) => {
    const [x, y] = pos(l, i);
    const can = l === run.step && avail.includes(i);
    // G4: pasaje secreto sellado
    const sealed = k === 'vault' && !here(l, i) && !current(l, i) && !secretOpen(run);
    const vs = can ? votesAt(i) : [];
    const selected = vs.some((v) => v.mine);
    const state = current(l, i) ? 'current' : here(l, i) ? 'visited' : selected ? 'selected' : can ? 'available' : sealed ? 'sealed' : 'future';
    const status = MAP_STATES[state];
    const visibleKind=revealedMapKind(run,l,i);
    const unknownVisited=run.mapV===1&&k==='event'&&(here(l,i)||current(l,i));
    const art=run.mapV===1&&k==='event'&&!unknownVisited?'desconocido':NODE_ART[visibleKind];
    const revealed = current(l, i) && k === 'event' && run.phase === 'event' && !run.event?.interlude ? eventDef(run)?.title : undefined;
    const name = revealed ? `Evento: ${revealed}` : unknownVisited&&visibleKind==='event' ? 'Acontecimiento' : NODE_NAME[visibleKind].replace(/^\S+\s/, '');
    const action = pick && can && canPick ? `data-act="node" data-id="${i}"` : '';
    const voteMarks = vs.map((v) => `<span style="color:${v.col}">${esc(v.name.charAt(0).toUpperCase())}</span>`).join('');
    const hint=run.mapV===1&&k==='event'&&!unknownVisited?'Su contenido se revela al entrar.':NODE_HINT[visibleKind];
    const tipHtml = `<b>${esc(name)}</b><div class="sm">${status} · Sala ${l + 1}</div>${!revealed&&!(unknownVisited&&visibleKind==='event') ? `<div class="sm">${esc(hint ?? '')}</div>` : ''}${sealed ? '<div class="sm bad">Sellado: aún no podéis entrar.</div>' : ''}${can && pick && pending.length ? `<div class="sm bad">Antes elige: ${esc(pending.join(', '))}</div>` : ''}${vs.length ? `<div class="sm">Quieren ir: ${vs.map((v) => `<b style="color:${v.col}">${esc(v.name)}</b>`).join(', ')}</div>` : ''}`;
    return `<button type="button" class="map-room ${state}" data-node-id="${expeditionNodeId(run.zone,l,i)}" data-kind="${visibleKind}" style="left:${x / W * 100}%;top:${y / H * 100}%" ${action} ${action ? `aria-pressed="${selected}"` : 'aria-disabled="true"'} ${current(l, i) ? 'aria-current="location"' : ''} aria-label="Sala ${l + 1}: ${esc(name)}, ${status}" ${tip(tipHtml)}><img src="${iconUrl(art)}" alt=""/><span class="map-state">${status}</span>${vs.length ? `<span class="map-voters">${voteMarks}</span>` : ''}</button>`;
  }).join('')).join('');
  const stages = run.map.map((_, l) => `<span>${l + 1}</span>`).join('');
  return `<section class="expedition-map zone-${run.zone}"><header class="map-heading"><h2>${esc(zoneOf(run).name)}</h2><span>Entrada · Sala ${Math.min(run.step + 1, L)} de ${L} · Jefe</span></header><div class="map-scroll"><div class="map-stages" style="--rooms:${L}">${stages}</div><div class="map-board" style="--rooms:${L}"><svg aria-hidden="true" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${lines}</svg>${nodes}</div></div>${mapLegend(run)}</section>`;
}

const MAP_STATES = { current: 'Actual', visited: 'Visitado', selected: 'Votado', available: 'Acceso', sealed: 'Sellado', future: 'Sin paso' } as const;
/** Solo los tipos presentes en el acto, incluidos los históricos de partidas antiguas. */
const mapLegend = (run: RunState): string => `<footer class="map-legend">${[...new Set(run.map.flat())].map((k) => `<span><img src="${iconUrl(run.mapV===1&&k==='event'?'desconocido':NODE_ART[k])}" alt=""/>${k === 'event' ? (run.mapV===1?'Sala desconocida':'Evento desconocido') : esc(NODE_NAME[k].replace(/^\S+\s/, ''))}</span>`).join('')}</footer>`;

/** Mapa del acto como cartel (para consultarlo desde cualquier pantalla). */
export function mapModal(run: RunState): string {
  const L = run.map.length;
  return `<div class="modal" id="mapmodal"><div class="panel wide map-modal-art orn-frame">
  <div class="row orn-modal-head"><h2>Mapa de expedición · Zona ${run.zone + 1}</h2><span class="dim sm">Sala ${Math.min(run.step + 1, L)} de ${L}</span><span class="grow"></span><button type="button" class="${ornButtonClass('sec', 'sm')}" data-act="map">Cerrar</button></div>
  ${mapSvg(run)}
  <div class="dim sm">Consulta el tipo y el estado de cada sala. Los eventos desconocidos se revelan al entrar.</div></div></div>`;
}

export { mapLegend };

/** Iconos de las bendiciones activas de cada héroe (esquina superior izquierda). */
/** Pacto, calor de la forja y maldiciones activas: chips siempre visibles. */
export function runChips(run: RunState): string {
  const out: string[] = [];
  const p = pactOf(run.pact);
  if (run.mods.length) out.push(`<span class="pill chip mods" ${tip(`<b>⚠ Modificadores de la expedición</b>${run.mods.map((id) => { const m = modDef(id); return m ? `<div class="sm"><b>${esc(m.name)}</b>: ${esc(m.text)}</div>` : ''; }).join('')}`)}>⚠ ${run.mods.length === 1 ? esc(modDef(run.mods[0]!)?.name ?? run.mods[0]!) : `${run.mods.length} modificadores`}</span>`);
  if (p) out.push(`<span class="pill chip pact" ${tip(`<b>${p.icon} ${esc(p.name)}</b><div class="sm good">▲ ${esc(p.boon)}</div><div class="sm bad">▼ ${esc(p.bane)}</div>`)}>${p.icon} ${esc(p.name.replace('Pacto ', ''))}</span>`);
  if (run.overload) { const t = heatTier(run.overload === 'overload' ? HEAT_OVERLOAD : HEAT_HOT); out.push(`<span class="pill chip heatchip ${run.overload}" ${tip(`<b>🔥 ${esc(t.name)}</b><div class="sm">${esc(t.text)}</div>`)}>🔥 ${esc(t.name)}</span>`); }
  // G4: consecuencias activas de decisiones anteriores
  const cons = consequences(run);
  if (cons.length) out.push(`<span class="pill chip conseq" ${tip(`<b>⑂ Consecuencias de vuestras decisiones</b>${cons.map((c) => `<div class="sm ${c.tone === 'good' ? 'good' : c.tone === 'bad' ? 'bad' : ''}">${c.icon} <b>${esc(c.name)}</b>: ${esc(c.text)}</div>`).join('')}`)}>⑂ ${cons.length === 1 ? `${cons[0]!.icon} ${esc(cons[0]!.name)}` : `${cons.length} consecuencias`}</span>`);
  for (const x of run.hexes ?? []) { const c = curseOf(x.id); if (c) out.push(`<span class="pill chip curse" ${tip(`<b>${c.icon} ${esc(c.name)}</b><div class="sm">${esc(c.text)}</div><div class="sm dim">Quedan ${x.fights} combate(s)</div>`)}>${c.icon} ${esc(c.name)} · ${x.fights}</span>`); }
  return out.length ? `<span class="runchips">${out.join('')}</span>` : '';
}

export function blessingBar(run: RunState): string {
  const chips = runChips(run);
  const rows = run.heroes.map((h, i) => {
    const bl = h.boons.filter((b) => BLESSINGS[b]).map((b) => BLESSINGS[b]!);
    if (!bl.length) return '';
    return `<span class="bless p${i % 4}"><span class="sm">${esc(h.name)}</span>${bl.map((b) => `<span class="bicon" ${tip(`<b>${b.icon} ${esc(b.name)}</b><div class="sm">${esc(b.text)}</div>`)}>${b.icon}</span>`).join('')}</span>`;
  }).join('');
  return rows || chips ? `<div class="blessbar">${chips}${rows}</div>` : '';
}

/** Cartel central «Has obtenido…» con el objeto o el hechizo recibido. */
export function gotModal(g: { title: string; html: string }): string {
  return `<div class="modal got" id="gotmodal"><div class="panel frame gotcard"><div class="gotglow"></div><h2 class="vtitle">${esc(g.title)}</h2><div class="gotbody">${g.html}</div>
  <div class="row"><span class="grow"></span><button class="orn-btn pri" data-act="gotok">Aceptar</button></div></div></div>`;
}

/** Contenido del cartel para una recompensa de jefe. */
export function gotFromBoss(o: BossOption): { title: string; html: string } {
  if (o.kind === 'spell') { const d = SPELLS[o.id]!; return { title: '¡Hechizo aprendido!', html: `<div class="row">${spellIcon(d)}<div><b>${esc(d.name)}</b><div class="sm">${esc(d.text)}</div></div></div>` }; }
  if (o.kind === 'up') { const d = SPELLS[o.spell]!, g = UPGRADES[o.up] ?? BOON_MODS[o.up]; return { title: '¡Hechizo mejorado!', html: `<div class="row">${spellIcon(d)}<div><b>${esc(d.name)}</b><div class="sm">${esc(g?.name ?? '')}: ${esc(g?.text ?? '')}</div></div></div>` }; }
  if (o.kind === 'gold') return { title: '¡Has obtenido!', html: `<p class="big">💰 ${o.amount} de oro</p>` };
  return { title: '¡Te has curado!', html: '<p class="big">❤️ Recuperas el 50% de tu vida.</p>' };
}
