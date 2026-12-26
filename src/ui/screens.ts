// Pantallas fuera del combate: inicio, sala, mapa, tienda, evento y final.
import { REDESIGNS } from '../core/classes/redesign';
import { CLASSES, PLAYABLE, findRoute, CLASS_PASSIVE } from '../core/classes/classes';
import { SPELLS } from '../core/classes/spells';
import type { ClassId } from '../core/state';
import { activeEvent2, costAmount, costUnit, eventControls } from '../game/events2';
import { renderNarrativeEvent } from './narrativeEvent';
import { chainJournal } from '../game/narrativeChains';
import { eventDef, heroMaxHp, initialRunePending, initialRelicPending, type HeroSave, type RunState } from '../game/run';
import { canRooms, canTest, creatorOn, isCreatorAccount, maxAscOf, HALL_SIZE, achievementCount, listedAchievements, MASTERY_XP, ecosFor, masteryProgress, masteryText, meta, saveMeta, routeNeeds, settle } from '../game/meta';
import { currentAccount } from '../net/account';
import { friendsStatus } from '../net/social';
import type { Champion } from '../game/run';
import { ASCENSION, DAILY_MODS, MAX_MODS, OMENS, modConflict, modDef, modEcos } from '../content/modes';
import { ALLIES } from '../content/enemies';
import { readRoom, readSolo } from '../game/snapshot';
import { RELICS } from '../content/relics';
import { runeArchivePanel } from './runes';
import { championOf, dailyOf, dailyScore, gearless, lastZone, rewardHint } from '../game/run';
import { CLASS_STORY, ENDING_LOST, ENDING_WON, TUTORIAL, ZONE_STORY } from '../content/story';
import { esc, mine, tip, today, ui } from './ctx';
import { itemIcon, spellIcon, spellTip } from './icons';
import { gi, NODE_ART } from './gameicons';
import { advanceBar, blessingBar, blessingOptions, boonRow, evolutionRow, itemHtml, lootRow, mapSvg, modernRewardKind, pendingRows, shrineOptions, sidePanel, sideRail, stashRow, topBar, volumeControl } from './panels';
import { mountMapEnvironment } from './mapEnvironment';
import { ornButtonClass } from './ornamental';
import { merchantWindow } from './merchantview';
import { shopWindow } from './shopview';
import { runeOfferRow } from './runes';
import { CHEST_CURSE_CHANCE, HEAT, HEAT_HOT, HEAT_MAX, HEAT_OVERLOAD, HONE_COST, SCRAP_YIELD, curseOf, heatTier, recalibratePrice } from '../content/pacts';
import { REST_OPTIONS, restUpgrades, itemByRef, recalStats, restHeal, restText } from '../game/rooms';
import { altarScene, chestScene, forgeScene, restScene, shrineScene } from './scenes';
import { refugeScene } from './refuge';
import { settlementScreen } from './settlement';
import { STAT_NAME, retiredItemStat, type Item } from '../core/items/items';
import { MAX_SPELL_UPS, UPGRADES } from '../core/upgrades';
import { BOON_MODS } from '../core/boonmods';
import { archiveTotal, BESTIARY, CATEGORIES, CAT_NAME, DOCUMENTED_KILLS, GRIMOIRE, LEVEL_NAME, beastDef, completion, entriesOf } from '../game/archive';
import { activeContracts, refreshContracts, type Contract } from '../game/contracts';
import { SPELL_CATALOG } from '../content/spellCatalog';
import { kitWarnings } from '../content/spellCatalog';
import { CATALOG, SPELL_PRICE, kitFor, ownedSpells, CAT_NAME as SHOP_CAT, RARITY_NAME, archiveLook, currentLook, emblemOf, grantUnlocks, itemState, markSeen, owns, priceFor, reqMet, reqText, shopItem, unseenOwned, type ShopCat, type ShopItem } from '../game/shop';
import { auraDef, paletteDef } from '../render/palettes';
import { SPECIALS, SPECIAL_TYPE_NAME, evaluateSpecials, rewardName, specialRows } from '../game/specials';
import { frameDef, titleName } from '../game/cosmetics';
import { ATLAS_CATS, CHRONICLE_CATS, MAX_LV, MASTERED_AT, type AtlasCat, type ChronicleCat } from '../game/archiveData';
import { ATLAS, ATLAS_DONE_TEXT, ATLAS_NAME, ATLAS_STATE_NAME, CHRONICLES, CHRONICLE_NAME, CHRONICLE_STATE_NAME, atlasEntry, atlasProgress, chronicleEntry, chronicleProgress } from '../game/atlas';
import { BLESSINGS } from '../core/boonmods';
import { unitPortraitUrl } from '../render/sprites';
import { frontVolume, frontArt } from './frontArt';
import { roomRoster } from './lobbyArt';
import { setCombatBg, setMenuScene } from '../render/menubg';
import { branchDef, optionOpen, type BranchOption } from '../content/branching';
import { NODE_NAME, heroSpec, upCount, upgradeChoices, zoneOf } from '../game/run';

const RAR = ['ir0', 'ir1', 'ir2', 'ir3'];

/** Renueva los contratos si cambió el día o la semana y lo guarda en el momento. */
const ensureContracts = (m: ReturnType<typeof meta>): Contract[] => { if (refreshContracts(m)) saveMeta(); return activeContracts(m); };
/** Cabecera común del Archivo: colección global y navegación entre todas sus secciones (incluidos los Contratos). */
function archiveHeader(desc: string): string {
  const m = meta(), t = archiveTotal(), pend = contractsReady(m) + specialReady(m);
  const nav: Array<[typeof ui.arcCat, string]> = [
    ...CATEGORIES.map((c): [typeof ui.arcCat, string] => { const p = completion(c); return [c, `${CAT_NAME[c]} ${p.found}/${p.total}`]; }),
    ['atlas', '🗺️ Atlas'], ['chronicles', '📜 Crónicas'], ['contracts', `📋 Contratos${pend ? ` (${pend}!)` : ''}`],
  ];
  const al = archiveLook(m), deco = al.deco ? `<span class="arcdeco">${esc(al.deco)}</span>` : '';
  return `<div class="panel arc ${al.theme ? `arc-t-${al.theme}` : ''} ${al.card ? `arc-c-${al.card}` : ''}"><div class="row"><h3>${deco}📚 Archivo del Abismo${deco}</h3>${al.bg ? `<span class="arcbg">${sceneOf(al.bg)}</span>` : ''}<span class="grow"></span><b class="pill" ${tip('<b>Colección global</b><div class="sm">Bestiario, Grimorio, Reliquias, entradas del Atlas y Crónicas completadas.</div>')}>${t.pct}% · ${t.found}/${t.total}</b></div>
  <span class="mbar"><i style="width:${t.pct}%"></i><b>Colección global ${t.pct}%</b></span><div class="dim sm">${esc(desc)}</div>
  <div class="tabs">${nav.map(([c, n]) => `<button class="${ui.arcCat === c ? 'on' : ''}" data-act="arccat" data-id="${c}">${n}</button>`).join('')}</div>`;
}

const contractsReady = (m: ReturnType<typeof meta>): number => ensureContracts(m).filter((c) => c.completed && !c.claimed).length;
const leftText = (ms: number): string => { const h = Math.max(0, Math.floor(ms / 3_600_000)); return h >= 48 ? `${Math.floor(h / 24)} días` : h >= 1 ? `${h} h` : `${Math.max(1, Math.ceil(ms / 60_000))} min`; };

/** Contratos del Abismo: diarios y semanales, con avance y cobro de ecos. */
function contractsPanel(): string {
  const m = meta();
  ensureContracts(m);
  const b = m.contracts!, now = Date.now();
  const card = (c: Contract): string => {
    const pct = Math.round((c.progress / c.requiredCount) * 100);
    const btn = c.claimed ? '<span class="pill good sm">✔ Cobrado</span>' : c.completed ? `<button class="orn-btn pri" data-act="cclaim" data-id="${esc(c.id)}">Cobrar ${c.rewardEcos} ✨</button>` : `<span class="dim sm">${c.rewardEcos} ✨ al completarlo</span>`;
    return `<div class="lootcard ${c.claimed ? 'off' : c.completed ? 'r3' : ''}"><b>${esc(c.title)}</b><div class="sm">${esc(c.description)}</div><span class="mbar"><i style="width:${pct}%"></i><b>${c.progress}/${c.requiredCount}</b></span><div class="row">${btn}</div></div>`;
  };
  const section = (name: string, list: Contract[]): string => `<div class="row"><h3>${name}</h3><span class="grow"></span><span class="dim sm">Se renuevan en ${leftText((list[0]?.expiresAt ?? now) - now)} (UTC)</span></div><div class="cards c3">${list.map(card).join('')}</div>`;
  const views = ([['periodic', 'Diarios y semanales'], ['special', `Especiales ${specialRows(m).filter((r) => r.claimed).length}/${SPECIALS().length}`], ['cosmetic', '🎖️ Títulos y marcos']] as const)
    .map(([v, n]) => `<button class="orn-btn orn-sm mini ${ui.cview === v ? 'on' : ''}" data-act="cview" data-id="${v}">${n}${v === 'special' && specialReady(m) ? ` (${specialReady(m)}!)` : ''}</button>`).join('');
  const head = `${archiveHeader('Objetivos diarios, semanales y especiales. Avanzan solos mientras juegas.')}<div class="row"><b>📋 Contratos</b><span class="grow"></span>${views}<b class="pill">✨ ${m.ecos} ecos</b></div>`;
  if (ui.cview === 'special') return head + specialsView(m) + '</div>';
  if (ui.cview === 'cosmetic') return head + cosmeticView(m) + '</div>';
  return `${head}
  <div class="dim sm">Cambian cada día y cada semana (iguales para todos). Cobra sus ecos aquí; lo que no cobres antes de la renovación se pierde.</div>
  ${section('Diarios', b.daily)}${section('Semanales', b.weekly)}</div>`;
}

const specialReady = (m: ReturnType<typeof meta>): number => specialRows(m).filter((r) => r.completed && !r.claimed).length;

/** Vista previa de un elemento con los recursos existentes (sprites con su variante, auras, escenas, emojis, colores). */
function shopPreview(x: ShopItem, cls: ClassId): string {
  const c = (x.cls ?? cls) as ClassId;
  if (x.cat === 'spell') { const d = SPELLS[x.ref]; return d ? `<span class="spellprev">${spellIcon(d, false)}<small>${d.ap} PA</small></span>` : ''; }
  if (x.cat === 'skin') return `<img class="parch" width="56" height="56" src="${unitPortraitUrl(c, 'hero', 0, x.ref)}" alt="">`;
  if (x.cat === 'kit') return (x.includes ?? []).filter((i) => i.startsWith('skin_')).map((i) => `<img class="parch" width="44" height="44" src="${unitPortraitUrl(c, 'hero', 0, shopItem(i)!.ref)}" alt="">`).join('');
  if (x.cat === 'fx') { const a = auraDef(x.ref)!; return `<span class="fxprev" style="--c:${a.color};--g:${a.glow}"></span>`; }
  if (x.cat === 'frame') { const f = frameDef(x.ref)!; return `<span class="frprev" style="border-color:${f.color};box-shadow:0 0 8px ${f.color}88"></span>`; }
  if (x.cat === 'emblem' || x.cat === 'deco') return `<span class="emo big">${x.ref}</span>`;
  if (x.cat === 'title') return `<i class="good">${esc(titleName(x.ref))}</i>`;
  if (x.cat === 'theme') return `<span class="thprev arc-t-${x.ref}"><b>Aa</b></span>`;
  if (x.cat === 'card') return `<span class="lootcard cdprev arc-c-${x.ref}">Ficha</span>`;
  return `<span class="bgprev">${sceneOf(x.ref)}</span>`;
}
const sceneOf = (id: string): string => (id === 'altar' ? altarScene(true) : id === 'forja' ? forgeScene(30) : id === 'cofre' ? chestScene('loot') : id === 'descanso' ? restScene(0) : id === 'santuario' ? shrineScene(1) : '');

/** H2: nota de la categoría de habilidades: iniciales gratis, desbloqueadas y las que aún no existen. */
function spellShopNote(m: ReturnType<typeof meta>, cls: ClassId | ''): string {
  const one = (c: ClassId): string => {
    const k = SPELL_CATALOG[c];
    if (!k) return '';
    const own = ownedSpells(m, c).length - k.starters.length;
    return `<div class="sm"><b>${esc(CLASSES[c].name)}</b>: iniciales gratis ${k.starters.map((id) => SPELLS[id] ? spellIcon(SPELLS[id]!, false) : '').join('')} · alternativas ${own}/${k.alts.length}${k.missing ? ` <span class="dim">(${k.missing} más en camino)</span>` : ''}</div>`;
  };
  const list = cls && SPELL_CATALOG[cls] ? [cls] : PLAYABLE;
  return `<div class="panel note"><b>📜 Habilidades</b><div class="dim sm">Cada clase tiene 4 habilidades iniciales y 10 alternativas. Desbloquearlas es para siempre; equiparlas y cambiarlas no costará ecos (configurador de 4 ranuras, próximamente). Las que ya habías descubierto en el Grimorio y las de los kits por maestría del Arquero son gratis.</div>${list.map(one).join('')}</div>`;
}

/** Tienda de ecos: categorías, filtros, vista previa, compra con confirmación, inventario, equipamiento y conjuntos. */
function shopPanel(): string {
  const m = meta();
  if (grantUnlocks(m).length) saveMeta();
  const cls = ((PLAYABLE as string[]).includes(ui.shopCls) ? ui.shopCls : ui.me.cls) as ClassId;
  const fresh = new Set(unseenOwned(m).map((x) => x.id));
  const cats = (Object.keys(SHOP_CAT) as ShopCat[]).map((c) => {
    const all = CATALOG().filter((x) => x.cat === c), n = all.filter((x) => owns(m, x.id)).length, nw = all.filter((x) => fresh.has(x.id)).length;
    return `<button class="${ui.shopCat === c ? 'on' : ''}" data-act="shopcat" data-id="${c}">${SHOP_CAT[c]} ${n}/${all.length}${nw ? ' <b class="newtag">NUEVO</b>' : ''}</button>`;
  }).join('');
  const rar = ([['', 'Todas'], ...Object.entries(RARITY_NAME)] as Array<[string, string]>).map(([k, n]) => `<button class="orn-btn orn-sm mini ${ui.shopRar === k ? 'on' : ''}" data-act="shoprar" data-id="${k}">${n}</button>`).join('');
  const clsF = ([['', 'Todas las clases'], ...PLAYABLE.map((c): [string, string] => [c, CLASSES[c].name])]).map(([k, n]) => `<button class="orn-btn orn-sm mini ${ui.shopCls === k ? 'on' : ''}" data-act="shopcls" data-id="${k}">${esc(n)}</button>`).join('');
  const list = CATALOG().filter((x) => x.cat === ui.shopCat && x.available && (!ui.shopRar || x.rarity === ui.shopRar) && (!ui.shopCls || !x.cls || x.cls === ui.shopCls) && (!ui.shopMine || owns(m, x.id)));
  const card = (x: ShopItem): string => {
    const st = itemState(m, x, cls), price = priceFor(m, x), poor = m.ecos < price;
    let act = '';
    if (st === 'equipped') act = `<span class="pill good sm">✔ Equipado</span> <button class="orn-btn orn-sm mini" data-act="shopun" data-id="${x.cat === 'skin' ? 'skin' : x.cat === 'title' ? 'title' : x.cat === 'frame' ? 'frame' : SLOT_OF_CAT[x.cat] ?? ''}">Quitar</button>`;
    else if (st === 'owned' && x.cat === 'spell') act = '<span class="pill good sm">✔ Desbloqueada</span> <span class="dim sm">Se equipa al preparar la expedición (configurador, próximamente).</span>';
    else if (st === 'owned') act = x.cat === 'kit' ? '<span class="pill good sm">✔ Completo</span>' : x.cat === 'skin' && x.cls && x.cls !== cls ? `<span class="dim sm">Adquirido · elige ${esc(CLASSES[x.cls].name)} para equiparlo</span>` : `<span class="pill sm">Adquirido</span> <button class="orn-btn orn-sm pri mini" data-act="shopeq" data-id="${x.id}">Equipar${x.cat === 'skin' ? ` en ${esc(CLASSES[cls].name)}` : ''}</button>`;
    else if (st === 'locked') act = `<span class="dim sm">🔒 ${esc(reqText(x.req!))}</span>`;
    else if (st === 'exclusive') act = `<span class="dim sm">🏅 Exclusivo: ${esc(reqText(x.req!))}</span>`;
    else if (ui.shopConfirm === x.id) act = `<span class="sm">¿Gastar <b>${price} ✨</b>?</span> <button class="orn-btn orn-sm pri mini" data-act="shopyes" data-id="${x.id}" ${poor ? 'disabled' : ''}>Confirmar</button> <button class="orn-btn orn-sm mini" data-act="shopno">Cancelar</button>${poor ? `<div class="bad sm">Te faltan ${price - m.ecos} ecos.</div>` : ''}`;
    else act = `<button class="${poor ? '' : 'pri'} mini" data-act="shopbuy" data-id="${x.id}">${poor ? `Te faltan ${price - m.ecos} ✨` : `Comprar · ${price} ✨`}</button>${x.cat === 'kit' && price !== x.price ? ` <span class="dim sm">(antes ${x.price})</span>` : ''}`;
    return `<div class="lootcard shopcard ${st === 'equipped' ? 'r3' : st === 'owned' ? 'r1' : st === 'locked' ? 'off' : ''}"><div class="row"><div class="cell big shopprev">${shopPreview(x, cls)}</div><div class="grow"><b>${esc(x.name)}</b>${fresh.has(x.id) ? ' <b class="newtag">NUEVO</b>' : ''}<div class="pill sm rar-${x.rarity}">${RARITY_NAME[x.rarity]}${x.cls ? ` · ${esc(CLASSES[x.cls].name)}` : ''}</div></div></div><div class="sm">${esc(x.desc)}</div>${x.req && x.price !== null ? `<div class="sm dim">Requisito: ${esc(reqText(x.req))}${reqMet(m, x.req) ? ' ✔' : ''}</div>` : ''}<div class="row" style="flex-wrap:wrap;gap:4px">${act}</div></div>`;
  };
  // conjuntos de la clase elegida (aspecto, aura y emblema)
  const lo = m.cosmetics?.loadouts?.[cls] ?? [], look = currentLook(m, cls);
  const lookCard = ['skin', 'kit', 'fx', 'emblem'].includes(ui.shopCat) ? `<div class="panel note"><div class="row"><img class="parch" width="48" height="48" src="${unitPortraitUrl(cls, 'hero', 0, look.skin)}" alt="">${look.aura ? `<span class="fxprev" style="--c:${auraDef(look.aura)!.color};--g:${auraDef(look.aura)!.glow}"></span>` : ''}<span class="emo">${look.emblem ?? ''}</span>
    <div class="grow"><b>Aspecto de ${esc(CLASSES[cls].name)}</b><div class="dim sm">${look.skin ? esc(paletteDef(look.skin)!.name) : 'Predeterminado'}${look.aura ? ` · ${esc(auraDef(look.aura)!.name)}` : ''}. Elige otra clase en el filtro para cambiar la suya.</div></div>
    <button class="orn-btn orn-sm mini" data-act="lsave">Guardar conjunto</button><button class="orn-btn orn-sm mini" data-act="lreset">Predeterminado</button></div>
    ${lo.length ? `<div class="row sm" style="flex-wrap:wrap;gap:4px">${lo.map((l, i) => `<span class="chip">${esc(l.name)} <button class="orn-btn orn-sm mini" data-act="lapply" data-id="${i}">Usar</button><button class="orn-btn orn-sm mini" data-act="ldel" data-id="${i}">✕</button></span>`).join('')}</div>` : ''}</div>` : '';
  const refund = m.perksRefundEcos && !m.refundSeen ? `<div class="panel note"><div class="row"><span class="emo">♻️</span><div class="grow"><b>Las Mejoras permanentes se han retirado.</b><div class="sm">Te hemos devuelto los <b>${m.perksRefundEcos} ecos</b> que gastaste en ellas. Ahora los ecos sirven para personalizar, nunca para ganar poder.</div></div><button class="orn-btn orn-sm mini" data-act="refundok">Entendido</button></div></div>` : '';
  // lo propio de esta categoría ya se ha visto
  setTimeout(() => { if (markSeen(m, list.filter((x) => owns(m, x.id)).map((x) => x.id))) saveMeta(); }, 0);
  return `${refund}<div class="panel"><div class="row"><h3>✨ Tienda de ecos</h3><span class="grow"></span><b class="pill">✨ ${m.ecos} ecos</b></div>
  <div class="dim sm">${ui.shopCat === 'spell' ? 'Desbloqueo permanente de habilidades alternativas: no dan estadísticas, solo amplían las que puedes equipar.' : 'Solo apariencia: los cosméticos no cambian el combate.'} Sin compras al azar ni ofertas por tiempo.</div>
  <div class="tabs">${cats}</div><div class="row sm" style="flex-wrap:wrap;gap:4px">${rar}<span class="grow"></span><button class="orn-btn orn-sm mini ${ui.shopMine ? 'on' : ''}" data-act="shopmine">🎒 Solo lo mío (inventario)</button></div>
  <div class="row sm" style="flex-wrap:wrap;gap:4px">${clsF}</div>
  ${ui.shopMsg ? `<div class="${/^Comprado/.test(ui.shopMsg) ? 'good' : 'bad'} sm">${esc(ui.shopMsg)}</div>` : ''}${lookCard}${ui.shopCat === 'spell' ? spellShopNote(m, ui.shopCls as ClassId) : ''}
  <div class="cards c3">${list.map(card).join('') || '<div class="dim sm">Nada con estos filtros.</div>'}</div></div>`;
}
const SLOT_OF_CAT: Partial<Record<ShopCat, string>> = { emblem: 'emblem', fx: 'aura', theme: 'theme', card: 'card', bg: 'bg', deco: 'deco' };

/** Contratos Especiales: permanentes, por tipo, con requisitos, avance y recompensa visual. */
function specialsView(m: ReturnType<typeof meta>): string {
  if (evaluateSpecials(m)) saveMeta();
  const rows = specialRows(m);
  return `<div class="dim sm">Desafíos permanentes. No caducan ni dan poder: cada uno desbloquea un título para tu nombre o un marco para tus héroes del Salón.</div>` +
    (Object.keys(SPECIAL_TYPE_NAME) as Array<keyof typeof SPECIAL_TYPE_NAME>).map((t) => `<h3>${SPECIAL_TYPE_NAME[t]}</h3><div class="cards c3">${rows.filter((r) => r.def.type === t).map((r) => {
      const btn = r.claimed ? '<span class="pill good sm">✔ Desbloqueado</span>' : r.completed ? `<button class="orn-btn pri" data-act="sclaim" data-id="${esc(r.def.id)}">Reclamar</button>` : '<span class="dim sm">🔒 Requisito pendiente</span>';
      const bar = r.def.requiredCount > 1 ? `<span class="mbar"><i style="width:${Math.round((r.progress / r.def.requiredCount) * 100)}%"></i><b>${r.progress}/${r.def.requiredCount}</b></span>` : '';
      return `<div class="lootcard ${r.claimed ? 'r3' : r.completed ? 'r1' : 'off'}"><b>${esc(r.def.title)}</b><div class="sm">${esc(r.def.description)}</div>${bar}<div class="sm dim">Recompensa: ${esc(rewardName(r.def.reward))}</div><div class="row">${btn}</div></div>`;
    }).join('')}</div>`).join('');
}

/** Títulos y marcos se equipan en la Tienda (un solo sitio para toda la personalización). */
function cosmeticView(m: ReturnType<typeof meta>): string {
  const c = m.cosmetics;
  return `<div class="dim sm">Tienes ${c?.titles.length ?? 0} títulos y ${c?.frames.length ?? 0} marcos. Se equipan, junto con el resto de tu apariencia, en la Tienda.</div>
  <div class="row"><button class="orn-btn pri" data-act="htab" data-id="tienda">Ir a la Tienda ✨</button></div>`;
}

/** Atlas (zonas, eventos, pactos, presagios) y Crónicas (historias, secretos, hitos): mismas fichas, estados propios. */
function archiveExtra(): string {
  const m = meta(), mbar = (v: number, max: number): string => `<span class="mbar"><i style="width:${Math.min(100, Math.round((v / Math.max(1, max)) * 100))}%"></i><b>${Math.min(v, max)}/${max}</b></span>`;
  const atlas = ui.arcCat === 'atlas';
  const subs = (atlas ? ATLAS_CATS : CHRONICLE_CATS) as readonly string[];
  const sub = subs.includes(ui.arcSub) ? ui.arcSub : subs[0]!;
  const subTabs = subs.map((c) => { const p = atlas ? atlasProgress(m, c as AtlasCat) : chronicleProgress(m, c as ChronicleCat); return `<button class="orn-btn orn-sm mini ${sub === c ? 'on' : ''}" data-act="arcsub" data-id="${c}">${(atlas ? ATLAS_NAME : CHRONICLE_NAME)[c as never]} ${p.found}/${p.total}</button>`; }).join('');
  const cards = atlas ? ATLAS[sub as AtlasCat].map((r) => {
    const e = atlasEntry(m, r.cat, r.id), open = ui.arcOpen === `${sub}:${r.id}`;
    const body = e ? `<div class="sm">${esc(r.text)}</div><div class="sm dim">${r.zone ? `Zona ${r.zone === 4 ? 'del Abismo' : r.zone} · ` : ''}encontrado ${e.encounters} vez/veces · completado ${e.completions} (${esc(ATLAS_DONE_TEXT[r.cat])}; ${MASTERED_AT} para dominarlo)</div>` : '<div class="sm">Aún no lo has encontrado.</div>';
    return `<div class="lootcard ${e ? (e.state === 'mastered' ? 'r3' : 'r1') : 'off'}" data-act="arcopen" data-id="${sub}:${r.id}"><div class="row"><div class="cell big"><span class="emo">${e ? r.icon : '❔'}</span></div><div class="grow"><b>${e ? esc(r.name) : '???'}</b><div class="pill sm">${e ? '' : '🔒 '}${e ? ATLAS_STATE_NAME[e.state] : 'Sin descubrir'}</div></div></div>${open || !e ? body : ''}</div>`;
  }) : CHRONICLES[sub as ChronicleCat].map((r) => {
    const e = chronicleEntry(m, r.cat, r.id), st = e?.state ?? 'locked', open = ui.arcOpen === `${sub}:${r.id}`;
    const shown = r.cat === 'milestones' || st !== 'locked', secretLocked = r.cat === 'secrets' && st === 'locked';
    const body = secretLocked ? `<div class="sm dim">${esc(r.hint ?? 'Un secreto por descubrir.')}</div>` : st === 'locked' ? '<div class="sm">Aún no la has descubierto.</div>' : `<div class="sm${r.cat === 'milestones' ? '' : ' lore-text'}">${esc(r.text)}</div>`;
    return `<div class="lootcard ${st === 'completed' ? 'r3' : st === 'discovered' ? 'r1' : 'off'}" data-act="arcopen" data-id="${sub}:${r.id}"><div class="row"><div class="grow"><b>${shown ? esc(r.name) : '???'}</b><div class="pill sm">${st === 'locked' ? '🔒 ' : ''}${CHRONICLE_STATE_NAME[st]}</div></div></div>${r.cat === 'milestones' || r.goal > 1 ? mbar(e?.progress ?? 0, r.goal) : ''}${open || st === 'locked' || r.cat !== 'stories' ? body : ''}</div>`;
  });
  return `${archiveHeader(atlas ? 'El mapa de lo que has encontrado: zonas, eventos, presagios y registros históricos.' : 'Historias que se desvelan al jugar, secretos de combate y hitos de tu colección.')}<div class="row sm">${subTabs}</div><div class="cards c3">${cards.join('')}</div></div>`;
}

/** Archivo del Abismo: Bestiario, Grimorio y Reliquias con filtros, progreso y fichas (lo no descubierto sale bloqueado). */
function archivePanel(): string {
  if (ui.arcCat === 'contracts') return contractsPanel();
  if (ui.arcCat === 'atlas' || ui.arcCat === 'chronicles') return archiveExtra();
  if (ui.arcCat === 'runes' || ui.arcCat === 'synergies' || ui.arcCat === 'relics') return runeArchivePanel(archiveHeader('El Grimorio rúnico: las runas y sinergias que descubres se recuerdan para siempre, aunque las runas equipadas se pierdan al acabar cada expedición.'));
  const cat = ui.arcCat;
  const f2: Array<[string, string]> = cat === 'bestiary' ? [['', 'Todas las zonas'], ['z1', 'Zona 1'], ['z2', 'Zona 2'], ['z3', 'Zona 3'], ['z4', 'Abismo']]
    : cat === 'grimoire' ? [['', 'Todas las clases'], ...PLAYABLE.map((c): [string, string] => [c, CLASSES[c].name]), ['blessing', 'Solo bendiciones']]
    : [['', 'Todas'], ['rare', 'Raras'], ['common', 'Comunes']];
  const pass2 = (id: string): boolean => {
    const f = ui.arcF2;
    if (!f || !f2.some(([k]) => k === f)) return true;
    if (cat === 'bestiary') return `z${BESTIARY.find((b) => b.id === id)?.zone}` === f;
    if (cat === 'grimoire') { const g = GRIMOIRE.find((x) => x.id === id); return f === 'blessing' ? g?.kind === 'blessing' : g?.cls === f; }
    return f === 'rare' ? !!RELICS[id]?.rare : !RELICS[id]?.rare;
  };
  const subFilters = f2.map(([k, n]) => `<button class="orn-btn orn-sm mini ${(ui.arcF2 || '') === k || (!f2.some(([x]) => x === ui.arcF2) && !k) ? 'on' : ''}" data-act="arcf2" data-id="${k}">${esc(n)}</button>`).join('');
  const rows = entriesOf(cat).filter((r) => (ui.arcFilter === 'all' || (ui.arcFilter === 'found') === (r.lv > 0)) && pass2(r.id));
  const filters = ([['all', 'Todo'], ['found', 'Descubierto'], ['missing', 'Sin descubrir']] as const).map(([f, n]) => `<button class="orn-btn orn-sm mini ${ui.arcFilter === f ? 'on' : ''}" data-act="arcfilter" data-id="${f}">${n}</button>`).join('');
  const cur = completion(cat);
  const card = (r: { id: string; lv: number; seen: number; n: number }): string => {
    const open = ui.arcOpen === `${cat}:${r.id}`, lvName = LEVEL_NAME[cat][r.lv] ?? '', on = r.lv > 0;
    let icon = '<span class="emo">❔</span>', name = '???', text = 'Aún no la has encontrado.', extra = '';
    if (cat === 'bestiary') {
      const b = beastDef(r.id)!, z = BESTIARY.find((x) => x.id === r.id)!.zone;
      if (on) { icon = `<img class="parch" width="44" height="44" src="${unitPortraitUrl(r.id === 'arquero' ? 'arquero_oseo' : r.id, 'enemy')}" alt="">`; name = b.name; text = r.lv >= 2 ? `${b.ai === 'boss' ? 'Jefe' : b.ai === 'pillar' ? 'Pilar' : b.ai === 'ranged' ? 'A distancia' : 'Cuerpo a cuerpo'} · ${b.hp} de vida base · ${b.ap} PA · ${b.mp} PM.` : 'Lo has visto en combate. Derrota a uno para estudiarlo.'; }
      else text = 'Aún no lo has visto en combate.';
      extra = `<div class="sm dim">Zona ${z === 4 ? 'del Abismo' : z}${on ? ` · visto en ${r.seen} combate(s) · derrotado ${r.n} vez/veces${r.lv < 3 ? ` (${DOCUMENTED_KILLS} para documentarlo)` : ''}` : ''}</div>`;
    } else if (cat === 'grimoire') {
      const g = GRIMOIRE.find((x) => x.id === r.id)!, sp = SPELLS[r.id], bl = BLESSINGS[r.id];
      if (on) { icon = g.kind === 'spell' && sp ? spellIcon(sp) : `<span class="emo">${bl?.icon ?? '✨'}</span>`; name = sp?.name ?? bl?.name ?? r.id; text = sp?.text ?? bl?.text ?? ''; }
      else text = g.kind === 'blessing' ? 'Una bendición de clase todavía por descubrir.' : 'Un hechizo todavía por descubrir.';
      extra = `<div class="sm dim">${g.kind === 'blessing' ? 'Bendición' : 'Hechizo'} · ${CLASSES[g.cls].name}</div>`;
    } else {
      const rl = RELICS[r.id]!;
      if (on) { icon = `<span class="emo">${rl.icon}</span>`; name = rl.name; text = rl.text; } else text = 'Una reliquia todavía por encontrar.';
      extra = rl.rare && on ? '<div class="sm dim">Rara</div>' : '';
    }
    return `<div class="lootcard ${on ? (r.lv >= (cat === 'bestiary' ? 3 : MAX_LV[cat]) ? 'r3' : 'r1') : 'off'}" data-act="arcopen" data-id="${cat}:${r.id}"><div class="row"><div class="cell big">${icon}</div><div class="grow"><b>${esc(name)}</b><div class="pill sm">${on ? '' : '🔒 '}${esc(lvName)}</div></div></div>${open || !on ? `<div class="sm">${esc(text)}</div>${extra}` : ''}</div>`;
  };
  return `${archiveHeader('Lo que descubres en tus partidas se guarda aquí para siempre.')}<div class="row sm"><span class="dim">${CAT_NAME[cat]}: ${cur.pct}% (${cur.found}/${cur.total})</span><span class="grow"></span>${filters}</div>
  <div class="row sm" style="flex-wrap:wrap;gap:4px">${subFilters}</div>
  <div class="cards c3">${rows.map(card).join('') || '<div class="dim sm">Nada con este filtro.</div>'}</div></div>`;
}

/** Centro narrativo del asentamiento. Reutiliza las pantallas funcionales existentes; no crea sistemas paralelos. */
function settlementPanel(): string {
  const m = meta();
  const total = archiveTotal();
  return `
    <div class="panel note storybox">
      <div class="dim sm">EL ÚLTIMO REFUGIO</div>
      <h2>Un lugar al borde de lo imposible</h2>
      <p>El asentamiento no fue fundado. Se fue levantando alrededor de la entrada, con lo que trajeron quienes bajaron y con lo que pudieron recuperar quienes regresaron.</p>
      <p>Las defensas se refuerzan cada vez que alguien vuelve. Nadie llama seguro a este lugar. Simplemente, todavía sigue en pie.</p>
      <div class="row"><span class="pill">Expediciones: ${m.stats.runs}</span><span class="pill">Victorias: ${m.stats.wins}</span><span class="pill">Archivo: ${total.pct}%</span></div>
    </div>
    ${refugeScene()}
    <div class="panel refuge-links">
      <h3>Entre una expedición y la siguiente</h3>
      <div class="cards c2">
        <div><b>⚒️ La Forja</b><p class="sm dim">Los herreros trabajan con materiales recuperados. Sus servicios se encuentran en las salas de expedición.</p></div>
        <div><b>🕯️ El Santuario</b><p class="sm dim">Un lugar de recogimiento levantado junto a la entrada. En las expediciones, los santuarios ofrecen mejoras para tus hechizos.</p></div>
      </div>
      <div class="row"><button data-act="htab" data-id="salon">Visitar el Salón de héroes</button><button data-act="htab" data-id="jugar">Preparar una expedición</button></div>
    </div>`;
}


/** Diálogo breve de cada habitante; la acción final reutiliza las pantallas ya existentes. */
export function residentModal(id: string): string {
  const residents: Record<string, { name: string; role: string; line: string; detail: string; action: string; label: string }> = {
    irena: { name: 'Irena', role: 'Tabernera', line: '«La primera ronda es para los que vuelven. La segunda, para los que todavía no saben si se van a quedar.»', detail: 'Irena deja un vaso limpio sobre la barra. No pregunta qué viste ahí abajo. Espera a que decidas si querés contarlo.', action: 'jugar', label: 'Preparar una expedición' },
    sava: { name: 'Romi', role: 'Archivera', line: '«No escribas “ocurrió”. Escribe “alguien asegura que ocurrió”.»', detail: 'Romi mantiene una mano sobre el registro abierto. Antes de aceptar un hallazgo, quiere saber quién lo encontró y qué parte vio con sus propios ojos.', action: 'archivo', label: 'Consultar el Archivo' },
    darel: { name: 'Darel', role: 'Vigía', line: '«Puedo contar los que salen. Los que vuelven… a veces tengo que aprender a reconocerlos.»', detail: 'Darel revisa las correas de tu equipo. Al terminar, vuelve a mirar la entrada. No te desea suerte; parece considerarlo una promesa demasiado grande.', action: 'jugar', label: 'Preparar la salida' },
  };
  const r = residents[id];
  if (!r) return '';
  return `<div class="modal resident-modal"><div class="resident-backdrop" data-act="residentclose"></div><div class="panel resident-dialog" role="dialog" aria-modal="true" aria-labelledby="resident-title" data-stop-close="true">
    <div class="dim sm">${r.role.toUpperCase()}</div><h2 id="resident-title">${r.name}</h2><p>${r.detail}</p><blockquote>${r.line}</blockquote>
    <div class="row"><button data-act="residentclose">Volver</button><span class="grow"></span><button class="orn-btn pri" data-act="htab" data-id="${r.action}">${r.label}</button></div>
  </div></div>`;
}

export function metaPanel(): string {
  const m = meta();
  if (ui.homeTab === 'refugio') return settlementPanel();
  if (ui.homeTab === 'logros') {
    return `<div class="panel"><div class="row"><h3>Logros</h3><span class="grow"></span><span class="dim sm">${achievementCount(m)}</span></div>
    <div class="dim sm">Partidas: ${m.stats.runs} · Victorias: ${m.stats.wins} · Bajas: ${m.stats.kills} · Jefes: ${m.stats.bosses} · Ascensión máxima: ${m.maxAsc}</div>
    <div class="cards c2">${listedAchievements(m).map((a) => { const on = m.achievements.includes(a.id);
      return `<div class="lootcard ${on ? 'r3' : 'off'}"><b>${on ? '🏆' : '🔒'} ${esc(a.name)}</b><div class="sm">${esc(a.text)}</div><div class="sm dim">${[a.ecos ? `+${a.ecos} ✨` : ''].filter(Boolean).join(' · ') || ' '}</div></div>`; }).join('')}</div></div>`;
  }
  if (ui.homeTab === 'archivo') return archivePanel();
  if (ui.homeTab === 'tienda') return shopPanel();
  if (ui.homeTab === 'clases') {
    return `<div class="panel"><h3>Maestría de clase</h3><div class="dim sm">Jugar con una clase le da experiencia de maestría (más cuanto más lejos llegues y más alta sea la ascensión). Cada nivel abre rutas y ventajas de esa clase.</div>
    <div class="cards c2">${PLAYABLE.map((id) => { const c = CLASSES[id], { lv } = masteryProgress(id);
      return `<div class="lootcard ${lv >= 5 ? 'r3' : lv ? 'r1' : ''}"><div class="row"><b>${c.name}</b><span class="grow"></span><b class="pill">Maestría ${lv}/5</b></div>
      ${masteryBar(id)}
      ${c.routes.length > 1 ? `<div class="sm">${c.routes.map((r) => { const need = routeNeeds(id, r.id); return `<span class="${lv >= need ? 'good' : 'dim'}">${lv >= need ? '✔' : '🔒'} ${esc(r.name)}${lv < need ? ` (maestría ${need})` : ''}</span>`; }).join(' · ')}</div>` : ''}
      <div class="sm">${[0, 1, 2, 3, 4].map((i) => `<div class="${lv > i ? 'good' : 'dim'}">${lv > i ? '✔' : '○'} ${i + 1}. ${esc(masteryText(id, i))}</div>`).join('')}</div></div>`; }).join('')}</div></div>`;
  }
  if (ui.homeTab === 'salon') {
    const team = m.team;
    return `<div class="panel"><div class="row"><h3>Salón de héroes</h3><span class="grow"></span><span class="dim sm">${m.hall.length}/${HALL_SIZE} · equipo ${team.length}/3</span></div>
    <div class="dim sm">Al terminar una partida puedes guardar aquí a tu héroe, con su equipo y mejoras. Elige 3 para tu equipo de duelo. Tu mejor héroe puede aparecer como <b>Némesis</b> (un élite) en las partidas que juegues con otros.</div>
    ${ui.hallMsg ? `<div class="pill sm">${esc(ui.hallMsg)}</div>` : ''}
    ${m.hall.length ? `<div class="cards c2">${m.hall.map((c) => champCard(c, team.includes(c.id))).join('')}</div>` : '<div class="dim">Aún no has guardado ningún héroe. Termina una partida y pulsa “Guardar en el Salón”.</div>'}</div>
    <div class="panel"><h3>🏟️ Duelos 3 contra 3</h3><div class="dim sm">En los duelos todos tienen más vida para que duren: cuenta la clase, el kit, el equipo, las runas y las mejoras. No dan ecos.</div>
      <div class="cards c3">
        <div class="lootcard"><b>Contra el equipo de un amigo</b><div class="sm dim">Su equipo lo lleva la IA: no hace falta que esté conectado. Necesita tener cuenta y equipo guardado.</div><input id="foe" maxlength="14" placeholder="Nombre de su cuenta"><button class="orn-btn pri" data-act="duelai" ${team.length && !ui.busy ? '' : 'disabled'}>Buscar y combatir</button></div>
        <div class="lootcard"><b>Entrenamiento</b><div class="sm dim">Contra una copia de tu propio equipo, llevada por la IA.</div><button data-act="duelmirror" ${team.length ? '' : 'disabled'}>Entrenar</button></div>
        <div class="lootcard"><b>En vivo</b><div class="sm dim">Entra en una sala con tu amigo: el anfitrión verá el botón “Retar a duelo” junto a quien tenga equipo. Cada uno mueve a sus 3 héroes.</div></div>
      </div></div>`;
  }
  if (ui.homeTab === 'amigos') {
    if (!currentAccount()) return `<div class="panel"><h3>Amigos</h3><p class="dim">Para tener amigos e invitarles a tus partidas necesitas una cuenta. <button class="orn-btn orn-sm mini" data-act="htab" data-id="cuenta">Crear cuenta o entrar</button></p></div>`;
    const list = friendsStatus();
    return `<div class="panel"><h3>👥 Amigos</h3><div class="dim sm">Añade a tus amigos por su nombre de cuenta. Cuando estés en una sala podrás invitarles con un clic (solo les llega si ellos también te tienen añadido). Tu nombre: <b>${esc(currentAccount()!.name)}</b></div>
    <div class="row"><input id="friend" maxlength="14" placeholder="Nombre de cuenta"><button class="orn-btn pri" data-act="addfriend">Añadir</button></div>${ui.friendMsg ? `<div class="pill sm">${esc(ui.friendMsg)}</div>` : ''}
    ${list.length ? list.map((f) => `<div class="row"><span class="dot ${f.online ? 'on' : ''}"></span><b>${esc(f.name)}</b><span class="dim sm">${f.online ? (f.room ? `en la sala ${esc(f.room)}` : 'en línea') : 'desconectado'}</span><span class="grow"></span>${f.online && f.room ? `<button class="orn-btn orn-sm mini pri" data-act="joinfriend" data-id="${esc(f.room)}">Unirme</button>` : ''}<button class="orn-btn orn-sm mini" data-act="delfriend" data-id="${esc(f.name)}">Quitar</button></div>`).join('') : '<div class="dim">Todavía no tienes amigos añadidos.</div>'}</div>`;
  }
  if (ui.homeTab === 'cuenta') return accountPanel();
  if (ui.homeTab === 'diario') {
    const day = today(), d = dailyOf(day);
    const rows = Array.isArray(ui.board2) ? ui.board2 : [];
    return `<div class="panel"><h3>Reto diario · ${day}</h3><div class="dim sm">Misma semilla para todo el mundo, ascensión 3 y dos modificadores. Para jugarlo, créalo en una sala marcando “Reto diario”.</div>
    <div class="cards c2">${d.mods.map((id) => { const mod = DAILY_MODS.find((x) => x.id === id)!; return `<div class="lootcard r2"><b>${esc(mod.name)}</b><div class="sm">${esc(mod.text)}</div></div>`; }).join('')}</div>
    <div class="lbl">Clasificación de hoy</div>
    ${ui.board2 === 'cargando' ? '<div class="dim">Cargando…</div>' : ui.board2 === 'error' ? '<div class="bad sm">No se pudo cargar la clasificación.</div>' : rows.length ? `<div class="rank">${rows.map((r, i) => `<div class="row"><b>${i + 1}.</b><span class="grow">${esc(r.names)} <span class="dim sm">(${r.players}J)</span></span><span class="${r.won ? 'good' : 'dim'} sm">${r.won ? 'Victoria' : `Zona ${r.zone}`}</span><b class="pill">${r.score}</b></div>`).join('')}</div>` : '<div class="dim sm">Nadie ha jugado todavía hoy. ¡Sé el primero!</div>'}</div>`;
  }
  return '';
}

function accountPanel(front = false): string {
  const a = currentAccount();
  return `<div class="panel${front ? ' orn-frame' : ''}">${front ? '' : '<h3>Cuenta</h3>'}${ui.acctMsg ? `<div class="pill sm" role="status" tabindex="-1">${esc(ui.acctMsg)}</div>` : ''}
  ${a ? `<p>Has entrado como <b>${esc(a.name)}</b> <span class="dim sm">(${esc(a.email)})</span>.</p><div class="dim sm">Tu progreso (ecos, mejoras, maestrías, logros y Salón) se guarda en la cuenta y te sigue a cualquier dispositivo. Tus amigos pueden retar a tu equipo buscando “${esc(a.name)}”.</div><p><button class="${front ? ornButtonClass('sec') : ''}" data-act="logout" ${ui.busy ? 'disabled' : ''}>Cerrar sesión</button></p>`
    : `<div class="dim sm">Opcional. Sin cuenta, tu progreso vive solo en este navegador. Al entrar, se une el progreso de invitado con el de tu cuenta. Cada cuenta conserva sus propios logros y Ecos.</div>
    <div class="form"><label>Email <input id="acemail" type="email" autocomplete="email" value="${esc(ui.acEmail)}"></label><label>Contraseña <input id="acpass" type="password" autocomplete="current-password" minlength="6"></label>
    <label>Nombre de cuenta <span class="dim sm">(solo al crearla; así te encuentran tus amigos)</span> <input id="acname" maxlength="14" value="${esc(ui.acName || ui.me.name.replace(/[^A-Za-z0-9_ñÑáéíóúÁÉÍÓÚ-]/g, ''))}"></label></div>
    <div class="row"><button class="pri${front ? ` ${ornButtonClass('pri')}` : ''}" data-act="login" ${ui.busy ? 'disabled' : ''}>Entrar</button><button class="${front ? ornButtonClass('sec') : ''}" data-act="signup" ${ui.busy ? 'disabled' : ''}>Crear cuenta</button></div>`}</div>`;
}

/** Ficha de un héroe guardado. */
export function champCard(c: Champion, inTeam: boolean, actions = true): string {
  const ups = Object.values(c.ups).reduce((a, l) => a + l.length, 0);
  const fr = frameDef(c.frame);
  return `<div class="lootcard ${c.won ? 'r3' : 'r1'}"${fr ? ` style="border-color:${fr.color};box-shadow:0 0 8px ${fr.color}66"` : ''}><div class="row"><b>${c.emblem ? `${c.emblem} ` : ''}${esc(c.name)}</b>${c.title ? `<i class="sm good">${esc(titleName(c.title))}</i>` : ''}<span class="dim sm">${CLASSES[c.cls].name}</span><span class="grow"></span>${c.won ? '<span>🏆</span>' : ''}${c.asc ? `<span class="pill sm">A${c.asc}</span>` : ''}</div>
  <div class="sm dim">${c.routes.map((r) => esc(findRoute(c.cls, r)?.name ?? r)).join(' + ')}</div>
  <div class="cells tiny">${Object.values(c.equip).map((it) => `<span class="cell ${RAR[it.rarity]}" ${tip(itemHtml(it, true))}>${itemIcon(it)}</span>`).join('')}</div>
  <div class="sm dim">✨ ${ups} mejoras</div>
  ${actions ? `<div class="row"><button class="orn-btn orn-sm mini ${inTeam ? 'pri' : ''}" data-act="champteam" data-id="${esc(c.id)}">${inTeam ? '✔ En el equipo' : 'Añadir al equipo'}</button><span class="grow"></span><button class="orn-btn orn-sm mini" data-act="champdel" data-id="${esc(c.id)}">Borrar</button></div>` : ''}</div>`;
}

interface SavedGame { act: string; text: string; solo: boolean }
const place = (run: { zone: number; step: number }): string => `zona ${run.zone + 1}, sala ${run.step + 1}`;
/** Partidas que se pueden continuar: la expedición en solitario y la última sala en línea. */
function savedGames(): { main: SavedGame; room?: SavedGame } | null {
  const solo = readSolo(), snap = readRoom();
  const room = snap ? { act: 'reconnect', text: `Sala ${snap.code}${snap.run ? ` · ${place(snap.run)}` : ''}`, solo: false } : undefined;
  if (solo.state === 'ok') return { main: { act: 'soloresume', text: `Expedición en solitario · ${place(solo.snap.run)}`, solo: true }, room };
  if (solo.state === 'broken') return { main: { act: 'savebroken', text: 'La expedición guardada no se puede abrir', solo: true }, room };
  if (room) return { main: room };
  return null;
}

/** Aviso antes de sustituir la expedición en solitario, o explicación de por qué no se puede abrir. */
function saveDialogHtml(): string {
  const d = ui.saveDialog;
  if (!d) return '';
  const back = `<button class="${ornButtonClass('sec')}" data-act="saveback">Volver</button>`;
  const fresh = (next: string): string => `<button class="${ornButtonClass('danger')}" data-act="${next}" data-confirmed>Comenzar nueva expedición</button>`;
  const [title, text, actions] = d.kind === 'replace'
    ? ['Expedición en curso', '<p>Ya tienes una expedición sin terminar.</p><p>Si comienzas una nueva expedición, perderás el progreso de la expedición actual.</p><p>¿Deseas continuar?</p>',
      `${back}<button class="${ornButtonClass('pri')}" data-act="soloresume">Continuar expedición</button>${fresh(d.next)}`]
    : ['Expedición guardada', `<p>Hay una expedición guardada en este navegador, pero está dañada o es de una versión que ya no se puede abrir.</p><p>No se ha borrado, y tus Ecos, mejoras y logros no se ven afectados.</p>${d.next ? '<p>Si comienzas una nueva expedición, la sustituirá.</p>' : '<p>Puedes volver al menú o descartarla con «Abandonar partida».</p>'}`,
      `${back}${d.next ? fresh(d.next) : ''}`];
  return `<div class="modal front-art" role="alertdialog" aria-modal="true" aria-labelledby="save-dialog-title" aria-describedby="save-dialog-text"><div class="panel orn-frame orn-dialog save-dialog"><h2 id="save-dialog-title">${title}</h2><div id="save-dialog-text">${text}</div>
  <div class="row">${actions}</div></div></div>`;
}

/** Perfil arriba a la izquierda: abre la cuenta. */
function frontProfile(refined: boolean): string {
  const m = meta(), acct = currentAccount(), title = m.cosmetics?.title ? titleName(m.cosmetics.title) : '';
  const emblemId = m.cosmetics?.eq?.emblem;
  const emblem = refined && emblemId ? shopItem(emblemId)?.name : emblemOf(m);
  const portrait = `<img src="${unitPortraitUrl(ui.me.cls, 'hero', 0, currentLook(m, ui.me.cls).skin)}" alt="">`;
  return `<button class="raw fprofile${refined ? ' orn-row' : ''}" data-act="front" data-id="account">${refined ? `<span class="fportrait">${portrait}</span>` : portrait}<span><b>${emblem && !refined ? `${emblem} ` : ''}${esc(acct?.name ?? ui.me.name)}${refined && emblem ? ` · ${esc(emblem)}` : ''}</b><small>${title ? esc(title) : acct ? 'Haz clic para cambiar de cuenta' : 'Sin cuenta · haz clic para entrar'}</small></span></button>`;
}

const backBtn = (to = 'menu', refined = false): string => refined
  ? `<button class="fback ${ornButtonClass('sec')}" data-act="front" data-id="${to}" aria-label="Volver">← Volver</button>`
  : `<button class="raw fback" data-act="front" data-id="${to}" aria-label="Volver">↩</button>`;

/** Portada: menú principal estilo Slay the Spire II sobre la cueva rúnica; el resto de pantallas, con el fondo oscurecido. */
export function homeScreen(msg: string): void {
  // dentro de una sala, los paneles (tienda, archivo…) se abren en el Asentamiento
  if (ui.session && ui.screen === 'lobby') { ui.refreshLobby(); return; }
  setMenuScene('home');
  setCombatBg(null);
  document.body.classList.toggle('menu-dim', ui.front !== 'menu');
  const m = meta(), acct = currentAccount(), games = savedGames(), saved = games?.main;
  const refined = ui.front === 'menu' || ui.front === 'settings' || ui.front === 'account' || ui.front === 'play' || ui.front === 'multi';
  const active = document.activeElement?.closest<HTMLElement>('.front-art [data-act]');
  const focusKey = active?.dataset.act;
  const previous = active?.closest('.front')?.getAttribute('data-front');
  const focusRegion = active?.closest('.fvol') ? '.fvol ' : '.fpanel ';
  let body = '';
  if (ui.front === 'menu') {
    body = `<div class="fstack"><h1 class="flogo"><img src="${frontArt}art-ui-02-1/logotipo.png" width="368" height="178" alt="Runas del Abismo"></h1>
    <nav class="fmenu" aria-label="Menú principal">
      ${saved ? `<button class="fitem ${ornButtonClass('pri', 'lg')}" data-act="${saved.act}" ${tip(esc(saved.text))}>Continuar</button>` : ''}
      ${games?.room ? `<button class="fitem ${ornButtonClass('sec', 'lg')}" data-act="${games.room.act}" ${tip(esc(games.room.text))}>Volver a la sala</button>` : ''}
      <button class="fitem ${ornButtonClass(saved ? 'sec' : 'pri', 'lg')}" data-act="front" data-id="play">Jugar</button>
      ${saved ? `<button class="fitem ${ornButtonClass('danger', 'lg')}" data-act="abandon" data-id="${saved.solo ? 'solo' : 'sala'}" ${ui.abandonArmed ? 'data-confirming' : ''}>${ui.abandonArmed ? '¿Seguro? Pulsa otra vez' : 'Abandonar partida'}</button>` : ''}
      <button class="fitem ${ornButtonClass('sec', 'lg')}" data-act="front" data-id="multi">Multijugador</button>
      <button class="fitem ${ornButtonClass('sec', 'lg')}" data-act="front" data-id="settings">Ajustes</button>
      <button class="fitem ${ornButtonClass('sec', 'lg')}" data-act="front" data-id="account">${acct ? 'Salir o cambiar cuenta' : 'Cuenta'}</button>
    </nav></div>`;
  } else if (ui.front === 'play') {
    const d = dailyOf(today());
    body = `<div class="fhead">${backBtn('menu', true)}<h2>Elegir expedición</h2></div>
    <div class="fcards playportals">
      <button class="raw fcard orn-frame" data-act="abyssgo"><span class="portalart expedition" aria-hidden="true"></span><span class="fkick">EXPEDICIÓN</span><b>Adentrarse en el Abismo</b>
        <p>Prepara a tu héroe y desciende hasta los guardianes del Abismo.</p>
        <small>${maxAscOf() > 0 ? `Ascensión desbloqueada: ${maxAscOf()}` : 'Gana una expedición para desbloquear la ascensión'}</small><span class="portalcta ${ornButtonClass('pri')}">Iniciar expedición</span></button>
      <button class="raw fcard daily orn-frame" data-act="dailygo"><span class="portalart challenge" aria-hidden="true"></span><span class="fkick">RETO DEL DÍA · ${today()}</span><b>Reto del día</b>
        <p>Semilla compartida · Ascensión 3. Compite en la clasificación diaria.</p>
        <small>${d.mods.map((id) => esc(DAILY_MODS.find((x) => x.id === id)?.name ?? id)).join(' · ')}</small><span class="portalcta ${ornButtonClass('sec')}">Aceptar desafío</span></button>
    </div>`;
  } else if (ui.front === 'multi') {
    const fr = currentAccount() ? friendsStatus().filter((f) => f.online && f.room) : [];
    body = `<div class="fhead">${backBtn('menu', true)}<h2>Multijugador</h2></div>
    <div class="fpanel multi-panel">
      <div class="panel form multi-name orn-frame"><label for="name">Tu nombre</label><input id="name" maxlength="14" value="${esc(ui.me.name)}"></div>
      <p class="panel orn-notice">Si falta el anfitrión, la partida se pausa hasta que vuelva. Nadie puede sustituirlo.</p>
      <div class="multi-actions">
        <section class="panel orn-frame"><h3>Crear sala</h3><p class="dim">Serás el anfitrión. Comparte el código de 4 letras.</p><button class="${ornButtonClass('pri')}" data-act="create">Crear sala</button></section>
        <section class="panel orn-frame"><h3>Unirse a una sala</h3><label for="code">Código del anfitrión</label><div class="row"><input id="code" maxlength="4" placeholder="ABCD" class="codein"><button class="${ornButtonClass('pri')}" data-act="join">Unirse</button></div></section>
      </div>
      ${fr.length ? `<div class="panel orn-frame"><h3>Amigos jugando</h3>${fr.map((f) => `<div class="row orn-row"><b>${esc(f.name)}</b><span class="dim sm">sala ${esc(f.room)}</span><span class="grow"></span><button class="mini ${ornButtonClass('pri', 'sm')}" data-act="joinfriend" data-id="${esc(f.room)}">Unirme</button></div>`).join('')}</div>` : ''}
    </div>`;
  } else if (ui.front === 'settings') {
    body = `<div class="fhead">${backBtn('menu', true)}<h2>Ajustes</h2></div>
    <div class="fpanel">
      <div class="panel orn-frame"><h3>Sonido</h3><div class="row">${frontVolume()}<span class="dim sm">Música y efectos</span></div></div>
      <div class="panel orn-frame"><h3>Ayuda</h3><div class="row"><button class="${ornButtonClass('sec')}" data-act="tuto">Ver el tutorial otra vez</button></div></div>
      ${creatorBox(m)}
    </div>`;
  } else {
    body = `<div class="fhead">${backBtn('menu', true)}<h2>${acct ? 'Salir o cambiar cuenta' : 'Cuenta'}</h2></div>
    <div class="fpanel">${accountPanel(true)}${acct ? '<div class="panel orn-frame dim sm">Para cambiar de cuenta, cierra la sesión y entra con otra. Si aparece un aviso de guardado, resuélvelo antes de cerrar la pestaña.</div>' : ''}</div>`;
  }
  const tutorial = tutorialHtml(refined), dialog = tutorial ? '' : saveDialogHtml();
  ui.root.innerHTML = `<div data-front="${ui.front}" class="front front-${ui.front}${refined ? ' front-art' : ''}" ${(refined && tutorial) || dialog ? 'inert' : ''}>${frontProfile(refined)}<div class="fvol">${refined ? frontVolume() : volumeControl()}</div>
    ${msg ? `<p class="bad fmsg" role="status">${esc(msg)}</p>` : ''}${body}</div>${tutorial}${dialog}`;
  if (dialog) { ui.root.querySelector<HTMLElement>('.save-dialog .pri, .save-dialog [data-act="saveback"]')?.focus(); return; }
  if (refined && tutorial) {
    ui.root.querySelector<HTMLElement>('.modal [data-act="tutonext"]')?.focus();
    return;
  }
  if (focusKey === 'front' && previous !== ui.front) {
    if (refined && ui.front !== 'menu') ui.root.querySelector<HTMLElement>('.front-art .fback')?.focus();
    if (ui.front === 'menu' && previous && ['account', 'settings', 'play', 'multi'].includes(previous)) {
      ui.root.querySelector<HTMLElement>(`.fmenu [data-id="${previous}"]`)?.focus();
    }
  }
  if (active?.closest('.modal') && !tutorial) ui.root.querySelector<HTMLElement>('[data-act="tuto"]')?.focus();
  if (['login', 'signup', 'logout'].includes(focusKey ?? '')) ui.root.querySelector<HTMLElement>('.front-account .fpanel [role="status"]')?.focus();
  // El render sustituye el DOM al pulsar estos controles. Devuelve el foco al control resultante.
  if (focusKey === 'mute') ui.root.querySelector<HTMLElement>(`.front-art ${focusRegion}[data-act="mute"]`)?.focus();
  if (focusKey === 'abandon') (ui.root.querySelector<HTMLElement>('.front-menu [data-act="abandon"]')
    ?? ui.root.querySelector<HTMLElement>('.front-menu [data-id="play"]'))?.focus();
}

export function tutorialHtml(refined = false): string {
  if (meta().seenTutorial || ui.tutorial < 0) return '';
  const st = TUTORIAL[ui.tutorial];
  if (!st) return '';
  return `<div class="modal${refined ? ' front-art' : ''}" role="dialog" aria-modal="true" aria-labelledby="front-tutorial-title"><div class="panel${refined ? ' orn-frame orn-dialog' : ''}"><div class="dim sm">Tutorial ${ui.tutorial + 1}/${TUTORIAL.length}</div><h2 id="front-tutorial-title">${esc(st.title)}</h2><p>${esc(st.text)}</p>
  <div class="row"><button class="mini${refined ? ` ${ornButtonClass('sec', 'sm')}` : ''}" data-act="tutoskip">Saltar</button><span class="grow"></span><button class="pri${refined ? ` ${ornButtonClass('pri')}` : ''}" data-act="tutonext">${ui.tutorial + 1 >= TUTORIAL.length ? '¡A jugar!' : 'Siguiente →'}</button></div></div></div>`;
}

/** Barra de maestría: nivel, experiencia y cuánto falta para el siguiente nivel. */
function masteryBar(cls: ClassId): string {
  const p = masteryProgress(cls);
  return `<span class="mbar orn-mbar" ${tip(p.next ? `<b>Maestría ${p.lv}/5</b><div class="sm">${p.xp}/${p.next} de experiencia: faltan ${p.next - p.xp} para el nivel ${p.lv + 1}.</div><div class="sm good">Nivel ${p.lv + 1}: ${esc(masteryText(cls, p.lv))}</div>` : '<b>Maestría máxima</b>')}><i style="width:${p.pct}%;--pct:${p.pct}"></i><b>Maestría ${p.lv}/5${p.next ? ` · ${p.pct}%` : ''}</b></span><span class="dim sm mnext">${p.next ? `Faltan ${p.next - p.xp} exp para el nivel ${p.lv + 1}` : 'Maestría máxima'}</span>`;
}

/** Ficha emergente de un modificador: efecto, riesgo, ecos e incompatibilidades. */
function modTip(id: string, why: string | null): string {
  const m = modDef(id)!, ex = DAILY_MODS.filter((o) => m.excl?.includes(o.id) || o.excl?.includes(id));
  return `<b>${esc(m.name)}</b><div class="sm">${esc(m.text)}</div><div class="sm dim">Riesgo ${['', 'leve', 'medio', 'alto'][m.tier ?? 2]} · +${Math.round(modEcos(id) * 100)}% de ecos</div>${ex.length ? `<div class="sm dim">No se combina con: ${ex.map((o) => esc(o.name)).join(', ')}</div>` : ''}${why ? `<div class="sm bad">${esc(why)}</div>` : ''}`;
}
/** Resumen de los modificadores activos (lo ven todos los jugadores de la sala). */
function modsSummary(list: readonly string[], host: boolean): string {
  if (!list.length) return host ? '<div class="dim sm">Sin modificadores: expedición normal.</div>' : '';
  const bonus = Math.round(list.reduce((n, id) => n + modEcos(id), 0) * 100);
  return `<div class="modsum"><b>Activos:</b> ${list.map((id) => `<span class="chip r2" ${tip(modTip(id, null))}>${esc(modDef(id)?.name ?? id)}</span>`).join(' ')} <span class="good">+${bonus}% de ecos</span>${host ? ` <button class="mini ${ornButtonClass('danger', 'sm')}" data-act="modsclear">Quitar todos</button>` : ''}</div>`;
}

/**
 * Arte de selección de cada clase jugable (rutas relativas a public/):
 * - ilustración 16:9 a pantalla completa: heroes/<clase>.jpg
 * - retrato vertical 3:4 dentro del marco común: heroes/<clase>_retrato.jpg
 * Una clase sin arte (las retiradas) vuelve al sprite del juego.
 */
const HERO_ART: Partial<Record<ClassId, string>> = Object.fromEntries(PLAYABLE.map((c) => [c, `heroes/${c}.jpg`]));
const HERO_PORTRAIT: Partial<Record<ClassId, string>> = Object.fromEntries(PLAYABLE.map((c) => [c, `heroes/${c}_retrato.jpg`]));
const artUrl = (path: string): string => `${import.meta.env.BASE_URL}${path}`;
/** Precarga una sola vez las ilustraciones para que el cambio de héroe no parpadee. */
let heroArtPreloaded = false;
function preloadHeroArt(): void {
  if (heroArtPreloaded || typeof Image === 'undefined') return;
  heroArtPreloaded = true;
  for (const path of [...Object.values(HERO_PORTRAIT), ...Object.values(HERO_ART)]) if (path) new Image().src = artUrl(path);
}
/**
 * Estado del marco de cada retrato. Hoy ninguna clase jugable tiene condición de desbloqueo,
 * así que siempre es ''; el marco ya admite 'locked' (bloqueada) y 'new' (recién desbloqueada).
 */
function heroTileState(_id: ClassId): '' | 'locked' | 'new' {
  return '';
}

/** Sala y acciones sociales durante la selección de héroe. */
function lobbyPlayers(): string {
  const s = ui.session!;
  const friends = currentAccount() && s.t.kind === 'online' ? friendsStatus().filter((f) => f.online && f.room !== s.code) : [];
  return `<div class="lplayers">
    ${s.t.kind === 'local' ? '<div class="lroom">Un jugador</div>' : roomRoster(s)}
    ${friends.length ? `<div class="row">${friends.map((f) => `<button class="orn-btn orn-sm mini" data-act="invite" data-id="${esc(f.name)}">Invitar a ${esc(f.name)}</button>`).join('')}</div>` : ''}
    ${ui.notice ? `<div class="bad sm">${esc(ui.notice)}</div>` : ''}
  </div>`;
}

/** Dificultad: el anfitrión la elige; el resto la ve. */
function difficultyCard(): string {
  const s = ui.session!, players = s.lobby();
  if (!s.isHost) {
    const hp = players.find((p) => p.host);
    return hp ? `<div class="hsel-diff orn-row"><b>${hp.daily ? 'Reto del día' : `Ascensión ${hp.asc}`}</b><span class="sm">${hp.daily ? 'Semilla compartida' : hp.mods.length ? `${hp.mods.length} modificador(es)` : 'Expedición normal'}</span></div>` : '';
  }
  const asc = ui.daily ? 3 : ui.asc;
  return `<div class="hsel-diff orn-row">
    <span class="hsel-asc" aria-hidden="true">${asc}</span>
    <div class="grow"><b>${ui.daily ? `Reto del día · ${today()}` : asc ? `Ascensión ${asc}` : 'Expedición normal'}</b>
      <div class="sm">${ui.daily ? dailyOf(today()).mods.map((id) => esc(DAILY_MODS.find((x) => x.id === id)!.name)).join(' + ') : esc(ASCENSION[asc] ?? '')}${!ui.daily && maxAscOf() < 1 ? '<span class="hsel-requirement">Bloqueada · Gana una partida para desbloquear la ascensión 1.</span>' : ''}</div></div>
    ${ui.daily ? '' : `<button class="mini hsel-step ${ornButtonClass('sec', 'sm')}" aria-label="Bajar ascensión" data-act="ascdown" ${asc <= 0 ? 'disabled' : ''}>−</button><button class="mini hsel-step ${ornButtonClass('sec', 'sm')}" aria-label="Subir ascensión" data-act="ascup" ${asc >= maxAscOf() ? 'disabled' : ''}>+</button><button class="mini ${ornButtonClass('sec')}" data-act="overlay" data-id="mods">Modificadores${ui.mods.length ? ` (${ui.mods.length})` : ''}</button>`}
    ${s.t.kind === 'online' ? `<label class="sm"><input type="checkbox" data-act="dailytoggle" ${ui.daily ? 'checked' : ''}> Reto del día</label>` : ''}
  </div>`;
}

/** Capa con el fondo oscurecido: habilidades del héroe o modificadores. */
function lobbyOverlay(): string {
  if (ui.overlay === 'kit') return `<div class="fover"><div class="fover-box orn-frame"><div class="orn-frame-body orn-scroll"><div class="row"><h2>Habilidades · ${esc(CLASSES[ui.me.cls].name)}</h2><span class="grow"></span><button class="${ornButtonClass('pri')}" data-act="overlay" data-id="">Listo</button></div>${kitPanel(ui.me.cls)}</div></div></div>`;
  if (ui.overlay === 'mods') return `<div class="fover"><div class="fover-box orn-frame"><div class="orn-frame-body orn-scroll"><div class="row"><h2>Modificadores de expedición</h2><span class="grow"></span><button class="${ornButtonClass('pri')}" data-act="overlay" data-id="">Listo</button></div>
    <div class="dim sm">Opcionales, hasta ${MAX_MODS}. Más riesgo, más ecos.</div>
    <div class="chips">${DAILY_MODS.map((m) => { const on = ui.mods.includes(m.id), why = on ? null : ui.mods.length >= MAX_MODS ? `Ya tienes ${MAX_MODS} activos` : modConflict(m.id, ui.mods);
      return `<button class="chip modchip orn-row t${m.tier ?? 2} ${on ? 'r2 sel' : ''}" data-act="mod" data-id="${m.id}" aria-pressed="${on}" ${why ? 'disabled' : ''} ${tip(modTip(m.id, why))}>${esc(m.name)}${on ? ' · Activo' : ''} <span class="risk">${'●'.repeat(m.tier ?? 2)}</span></button>`; }).join('')}</div>
    ${modsSummary(ui.mods, true)}</div></div></div>`;
  return '';
}

/** Selección de héroe: retratos pequeños abajo; al elegir, todo el fondo pasa a ser de ese héroe. */
function heroSelectScreen(): void {
  const s = ui.session!, me = ui.me, cls = CLASSES[me.cls], m = meta();
  const art = HERO_ART[me.cls];
  const redesign = REDESIGNS[me.cls];
  const kit = redesign?.start ?? kitFor(m, me.cls);
  const passive = redesign?.passive ?? CLASS_PASSIVE[me.cls];
  const players = s.lobby();
  preloadHeroArt();
  const active = ui.root.querySelector<HTMLElement>('.hsel :focus');
  const stats = [
    ['Vida', 'corazon', `${cls.hp}/${cls.hp}`], ['Armadura', 'armadura', cls.armor],
    ['Poder', 'espada', cls.power], ['Crítico', 'estallido', `${cls.crit}%`],
    ['PA', 'runa_azul', cls.ap], ['PM', 'botas', cls.mp], ['Iniciativa', 'reloj', cls.initiative],
  ] as const;
  const inert = ui.overlay ? 'inert' : '';
  ui.root.innerHTML = `<div class="hsel front-art">
    <div class="hsel-bg ${art ? 'has-art' : ''}">${art ? `<img class="hsel-art" src="${artUrl(art)}" alt="">` : `<span class="hsel-sprite" style="background-image:url(${unitPortraitUrl(me.cls, 'hero', 0, currentLook(m, me.cls).skin)})"></span>`}</div>
    <header class="hsel-header" ${inert}>
      <button class="fback ${ornButtonClass('sec')}" data-act="home" aria-label="Volver al menú">← Volver</button>
      ${lobbyPlayers()}
    </header>
    <section class="hsel-card orn-frame" aria-labelledby="hsel-name" ${inert}><div class="orn-frame-body orn-scroll">
      <h1 id="hsel-name">${esc(cls.name)}</h1>${cls.epithet ? `<p class="hsel-epithet">${esc(cls.epithet)}</p>` : ''}
      <dl class="hsel-stats">${stats.map(([label, icon, value]) => `<div class="orn-row"><dt><img src="${artUrl(`icons/${icon}.png`)}" alt="">${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
      <p>${esc(CLASS_STORY[me.cls] ?? 'Un superviviente que ha aprendido a desafiar al Abismo.')}</p>
      ${passive ? `<div class="hsel-passive"><b>Pasiva · ${esc(passive.name)}</b><span>${esc(passive.text)}</span></div>` : ''}
      <div class="hsel-kit">${kit.map((id) => {
        const spell = SPELLS[id];
        return spell ? `<span class="hsel-spell orn-row" data-spell="${esc(id)}" tabindex="0" ${tip(spellTip(spell))}>${spellIcon(spell, false)}<span>${esc(spell.name)}</span></span>` : '';
      }).join('')}
        ${redesign ? '' : `<button class="mini ${ornButtonClass('sec', 'sm')}" data-act="overlay" data-id="kit">Cambiar habilidades</button>`}</div>
      ${masteryBar(me.cls)}
    </div></section>
    <div class="hsel-footer" ${inert}>
      <div class="hsel-roster" role="group" aria-label="Héroes">${PLAYABLE.map((id) => {
        const mates = players.filter((p) => p.id !== ui.myId && p.cls === id);
        const name = CLASSES[id].name, state = heroTileState(id), por = HERO_PORTRAIT[id], on = id === me.cls;
        return `<button class="raw hsel-tile orn-row ${on ? 'on' : ''} ${state}" data-act="cls" data-id="${id}" ${state === 'locked' ? 'disabled' : ''} aria-pressed="${on}" aria-label="${esc(name)}${state === 'locked' ? ' · Bloqueado' : ''}"><img src="${por ? artUrl(por) : unitPortraitUrl(id, 'hero', 0)}" alt="" draggable="false"><b class="hframe-name">${esc(name)}</b>${state === 'locked' ? '<em class="hsel-locked">Bloqueado</em>' : state === 'new' ? '<em class="hframe-new">Nuevo</em>' : ''}${mates.length ? `<i>${mates.length}</i>` : ''}</button>`;
      }).join('')}</div>
      <div class="hsel-controls">${difficultyCard()}<button class="${ornButtonClass('pri', 'lg')}" data-act="herook">Confirmar héroe</button></div>
    </div>
    ${lobbyOverlay()}
  </div>`;
  // El render renueva el DOM tras una selección o al cambiar la dificultad.
  const buttons = [...ui.root.querySelectorAll<HTMLButtonElement>('.hsel button[data-act]')];
  const replacement = buttons.find((b) => !b.disabled && b.dataset.act === active?.dataset.act && b.dataset.id === active?.dataset.id);
  if (active?.dataset.spell) {
    const spell = [...ui.root.querySelectorAll<HTMLElement>('.hsel-spell')].find((el) => el.dataset.spell === active.dataset.spell);
    spell?.focus({ preventScroll: true });
  } else if (ui.overlay && !active?.closest('.fover')) buttons.find((b) => b.dataset.act === 'overlay' && b.dataset.id === '')?.focus();
  else if (!ui.overlay && active?.closest('.fover')) {
    const trigger = active.closest('.fover')?.querySelector('.modchip') ? 'mods' : 'kit';
    buttons.find((b) => b.dataset.act === 'overlay' && b.dataset.id === trigger)?.focus();
  } else if (active) (replacement ?? buttons.find((b) => b.dataset.act === 'herook'))?.focus({ preventScroll: true });
  else if (!ui.overlay) ui.root.querySelector<HTMLElement>('.hsel-tile.on')?.focus({ preventScroll: true });
}

export function lobbyScreen(): void {
  if (ui.lobbyStage === 'settlement') settlementScreen();
  else heroSelectScreen();
}

/** Panel de creador (solo cuentas de creador): todo desbloqueado con un clic y sala de pruebas. */
function creatorBox(m: ReturnType<typeof meta>): string {
  if (!canTest()) return '';
  const on = creatorOn(m), boss = isCreatorAccount();
  return `<div class="panel orn playbox creatorbox"><h3>${boss ? 'Creador' : 'Tester'}</h3>
    ${boss ? '' : '<p class="dim sm">El creador te ha dado acceso de pruebas. Lo que hagas aquí no cuenta para tu progreso.</p>'}
    <label class="row center sm"><input type="checkbox" data-act="creator" ${on ? 'checked' : ''}> Todo desbloqueado</label>
    <p class="dim sm">${on ? 'Activo: tienda, habilidades, ascensiones, El Abismo y maestría 5. Tu progreso real no cambia.' : 'Desactivado: ves tu progreso real.'}</p>
    <div class="lbl">Laboratorio</div><p class="dim sm">Todas las habilidades de la clase. Invoca enemigos y jefes, carga tus salas, controla a la IA y usa trucos.</p>
    <div class="row center" style="flex-wrap:wrap;gap:4px">${PLAYABLE.map((c) => `<button class="orn-btn orn-sm mini" data-act="trainstart" data-id="${c}">${esc(CLASSES[c].name)}</button>`).join('')}</div>
    <div class="lbl">Telemetría</div><p class="dim sm">${boss ? 'Ritmo y equilibrio de los combates; experimentos de vida enemiga (A/B/C) y exportación.' : 'Exporta tu perspectiva de los combates para enviársela al creador.'}</p>
    <div class="row center"><button class="orn-btn orn-sm mini" data-act="telemetry">Telemetría</button></div>
    ${canRooms() ? `<div class="lbl">Salas</div><p class="dim sm">${boss ? 'Crea salas: forma, calderos y terreno, enemigos con sus ajustes, oleadas, casillas de inicio y objetivo.' : 'Crea y prueba salas. No puedes publicarlas: expórtalas y pásaselas al creador.'}</p>
    <div class="row center"><button class="orn-btn pri" data-act="editor">Editor de salas</button></div>` : ''}
    ${boss ? `<div class="lbl">Equilibrio</div><p class="dim sm">Sube o baja cualquier estadística de las clases, cada número de cada habilidad y de cada enemigo, para todos.</p>
    <div class="row center"><button class="orn-btn pri" data-act="balance">Equilibrio</button></div>
    ${testersBox(m)}` : ''}</div>`;
}

/** Creador: cuentas de tester (email de su cuenta) y si pueden crear salas. */
function testersBox(m: ReturnType<typeof meta>): string {
  const list = m.testers ?? [];
  return `<div class="lbl">👥 Testers (${list.length})</div>
    <p class="dim sm">Tienen todo desbloqueado y el laboratorio para probar tus personajes. Con «Salas» también pueden crearlas, pero no publicarlas.</p>
    <div class="testers">${list.map((x, i) => `<div class="row sm" style="gap:6px"><span class="grow">${esc(x.email)}</span><label><input type="checkbox" data-act="testerrooms" data-id="${i}" ${x.rooms ? 'checked' : ''}> Salas</label><button class="orn-btn orn-sm mini danger" data-act="testerdel" data-id="${i}">✕</button></div>`).join('') || '<div class="dim sm">Aún no hay testers.</div>'}</div>
    <div class="row" style="gap:4px;margin-top:4px"><input id="testermail" type="email" placeholder="email de su cuenta" class="grow"><label class="sm"><input type="checkbox" id="testerroomsnew"> Salas</label><button class="orn-btn orn-sm mini" data-act="testeradd">Añadir</button></div>
    ${ui.testerMsg ? `<div class="sm ${ui.testerMsg.startsWith('✔') ? 'good' : 'bad'}">${esc(ui.testerMsg)}</div>` : ''}`;
}

/** H3: configurador de las 4 habilidades equipadas (gratis; queda fijo durante la expedición). */
function kitPanel(c: ClassId): string {
  const m = meta(), cat = SPELL_CATALOG[c];
  if (!cat) return '';
  const kit = kitFor(m, c), owned = ownedSpells(m, c), warn = kitWarnings(kit);
  const slot = Math.max(0, Math.min(3, ui.kitSlot));
  const slots = kit.map((id, i) => { const d = SPELLS[id]!; const w = warn.find((x) => x.id === id);
    return `<button class="kslot ${i === slot ? 'on' : ''} ${w ? 'warn' : ''}" data-act="kitslot" data-id="${i}" ${tip(spellTip(d, w ? `<div class="sm bad">⚠ ${esc(w.text)}</div>` : ''))}><kbd>${i + 1}</kbd>${spellIcon(d)}<small>${esc(d.name)}</small>${w ? '<i class="kwarn">⚠</i>' : ''}</button>`; }).join('');
  const pick = (id: string): string => { const d = SPELLS[id]; if (!d) return ''; const have = owned.includes(id), on = kit.includes(id);
    return `<button class="kpick ${on ? 'on' : ''} ${have ? '' : 'locked'}" ${have ? `data-act="kitpick" data-id="${id}"` : 'disabled'} ${tip(spellTip(d, have ? (on ? '<div class="sm good">Equipada</div>' : `<div class="sm">Clic: ponla en la ranura ${slot + 1}</div>`) : `<div class="sm bad">🔒 Desbloquéala en la Tienda › Habilidades (${SPELL_PRICE} ✨)</div>`))}>${spellIcon(d)}<small>${have ? '' : '🔒 '}${esc(d.name)}</small></button>`; };
  return `<div class="lbl">Tus habilidades <span class="dim">· 4 ranuras · elige una ranura y luego la habilidad. Cambiarlas es gratis; quedan fijas durante la expedición.</span><span class="grow"></span><button class="orn-btn orn-sm mini" data-act="kitreset">Iniciales</button></div>
    <div class="panel kitcfg"><div class="kslots">${slots}</div>
    ${warn.length ? `<div class="sm bad">⚠ ${warn.map((w) => `${esc(SPELLS[w.id]!.name)}: ${esc(w.text.toLowerCase())}`).join(' · ')}</div>` : ''}
    <div class="sm dim">Iniciales</div><div class="kpicks">${cat.starters.map(pick).join('')}</div>
    <div class="sm dim">Alternativas (${owned.length - cat.starters.length}/${cat.alts.length} desbloqueadas${cat.missing ? ` · ${cat.missing} más en camino` : ''})</div><div class="kpicks">${cat.alts.map(pick).join('')}</div></div>`;
}

function frame(run: RunState, main: string, selling = false): void {
  ui.root.innerHTML = `${topBar(run)}<div class="cols ${ui.sideOpen ? 'sideopen' : ''}"><section class="main">${main}</section>${sidePanel(run, selling)}${sideRail(run)}</div>`;
}

export function mapScreen(): void {
  const s = ui.session!, run = s.run!;
  const opening = [...new Set([...initialRelicPending(run),...initialRunePending(run)])].filter(h=>!run.coop || h.owner===s.myId);
  if (opening.length) {
    const offer = opening.some((h) => h.owner === ui.myId) && !modernRewardKind(run) ? runeOfferRow(run) : '';
    ui.root.innerHTML = `${topBar(run)}<div class="cols"><section class="main">${offer ||
      `<div class="panel note">Faltan las recompensas iniciales de ${opening.map((h) => esc(h.name)).join(', ')}.</div>`}</section></div>`;
    return;
  }
  const pending = Object.keys(run.offers).length;
  const story = run.step === 0 ? ZONE_STORY[run.zone] : '';
  const echoes=chainJournal(run,ui.myId);
  const journal=echoes.length?`<details class="chain-journal"><summary>Ecos de las Catacumbas · ${echoes.length}</summary><div class="chain-entries">${echoes.map(e=>`<article><h3>${esc(e.title)}</h3><span class="chain-status">${e.status==='active'?'Descubierta':e.status==='completed'?'Completada':'Perdida'}</span><p class="lore-text">${esc(e.text)}</p></article>`).join('')}</div></details>`:'';
  frame(run, `${story || run.note ? `<div class="panel note map-story">${story ? `<i>${esc(story)}</i>` : ''}${story && run.note ? '<br>' : ''}${run.note ? esc(run.note) : ''}</div>` : ''}
  ${run.allies.length ? `<div class="panel sm">🤝 Os acompañan: ${run.allies.map((a) => `<b>${esc(ALLIES[a]?.name ?? a)}</b>`).join(', ')} <span class="dim">(hasta el final de la zona)</span></div>` : ''}
  ${run.nextOmen ? `<div class="panel sm">Próximo combate: ${OMENS.find((o) => o.id === run.nextOmen)?.icon} <b>${esc(OMENS.find((o) => o.id === run.nextOmen)?.name ?? '')}</b></div>` : ''}
  ${blessingBar(run)}
  ${run.zoneClear ? `<div class="panel note zoneclear"><h3>👑 Zona ${run.zone + 1} superada</h3><div class="sm">Elegid primero la runa del jefe. Al descender, podréis elegir vuestra recompensa del jefe.</div>${advanceBar(run, `Descender a la Zona ${run.zone + 2} →`)}</div>` : ''}
  <div class="map-instruction"><span class="map-zone-progress">Zona ${run.zone + 1} de ${lastZone(run) + 1}</span><span class="map-instruction-sep" aria-hidden="true"> · </span><span class="map-instruction-text">${run.heroes.length > 1 ? 'Votad la siguiente sala. Gana la mayoría; si hay empate, decide el anfitrión.' : 'Elige la siguiente sala.'}</span></div>
  ${journal}
  ${mapSvg(run, true)}
  ${run.heroes.length > 1 ? voteRow(run) : ''}
  ${s.isHost && pending ? `<div class="dim sm">${pending} jugador${pending > 1 ? 'es' : ''} aún eligiendo botín: los caminos se desbloquean cuando todos estén listos.</div>` : ''}
  ${pendingRows(run)}`);
  const mapHost = ui.root.querySelector<HTMLElement>('.cols > .main');
  if (mapHost) mountMapEnvironment(run, mapHost);
}

/** Quién ha votado qué camino (con su color) y botón del anfitrión para decidir ya. */
function voteRow(run: RunState): string {
  const s = ui.session!;
  const PCLS = ['p0', 'p1', 'p2', 'p3'];
  const row = run.map[run.step] ?? [];
  const chips = run.heroes.map((h, k) => { const v = run.mapVotes?.[h.owner]; return `<span class="pill sm ${PCLS[k % 4]}">${esc(h.name)}: ${v === undefined || !row[v] ? '<span class="dim">pensando…</span>' : `${gi(NODE_ART[row[v]!])} ${esc(NODE_NAME[row[v]!].replace(/^\S+\s/, ''))}`}</span>`; }).join(' ');
  const any = Object.keys(run.mapVotes ?? {}).length > 0;
  return `<div class="row advance votes map-vote-row"><b>Votos</b> ${chips}<span class="grow"></span>${s.isHost ? `<button class="orn-btn pri" data-act="mapgo" ${any ? '' : 'disabled'}>Ir ya a la más votada</button>` : ''}</div>`;
}

export function shopScreen(): void {
  const s = ui.session!, run = s.run!;
  // La ventana vive en ui/shopview.ts: cabecera del mercader, expositor de cartas y pie de acciones.
  frame(run, `${run.merchant ? merchantWindow(run) : shopWindow(run)}${pendingRows(run)}`, !run.merchant);
}

/** Ilustración del evento: icono y color de luz según de qué trate. */
function eventArt(key: string): { i: string; c: string } {
  const k = key.toLowerCase();
  const table: Array<[RegExp, string, string]> = [
    [/fuente|manantial|agua|lago|pozo/, '⛲', '#5fb4ff'], [/fuego|brasa|llama|volc|ceniza|forja|horno|lava/, '🔥', '#ff7a3a'], [/altar|santuario|vela|oraci|templo/, '🕯️', '#ffd27a'],
    [/espejo|reflej/, '🪞', '#b9a6ff'], [/hongo|seta|espora|semilla|raíz|bosque|árbol|roble/, '🍄', '#7fd36a'], [/cofre|tesoro|oro|mercader|comerci/, '💰', '#ffcc4d'],
    [/espíritu|fantasma|alma|eco|susurro/, '👻', '#9fe0ff'], [/libro|pergamino|runa|oráculo|biblioteca/, '📜', '#e8c27a'], [/sangre|pacto|demonio|maldi/, '🩸', '#ff4a5a'],
    [/prision|jaula|cadena|preso/, '⛓️', '#c0c0c0'], [/lobo|bestia|criatura|nido/, '🐺', '#d0a070'], [/estatua|ídolo|reliquia/, '🗿', '#d8c8a0'],
  ];
  for (const [re, i, c] of table) if (re.test(k)) return { i, c };
  return { i: '🔮', c: '#c58aff' };
}

/** Pista de una opción partida en ganancias (verde) y riesgos (rojo). */
function outcomeList(hint: string): string {
  const parts = hint.replace(/^Todos:\s*/i, '').replace(/^Cada uno:\s*/i, '').split(/,?\s+pero\s+|\.\s+|;\s+|,\s+(?=(?:pierde|pierden|cuesta|te cuesta|recibe|reciben|-|−))/i).map((x) => x.trim().replace(/\.$/, '')).filter(Boolean);
  const risky = /pierde|pierden|pierdes|cuesta|−\d|-\d|menos|daño a|maldi|veneno a|riesgo|puede salir mal|nada/i;
  return `<ul>${parts.map((p) => `<li class="${risky.test(p) ? 'down' : 'up'}">${esc(p[0]!.toUpperCase() + p.slice(1))}</li>`).join('')}</ul>`;
}

const EVENT_MODES = { individual: 'Individual', protagonist: 'Protagonista', group: 'Grupal', mixed: 'Mixto' } as const;

function event2Panel(run: RunState, active: NonNullable<ReturnType<typeof activeEvent2>>): string {
  const { event, state, def } = active;
  const hero = mine(run);
  const titleOf = (id?: string) => def.options.find((o) => o.id === id)?.label ?? '';
  const nameOf = (owner: string) => run.heroes.find((h) => h.owner === owner)?.name ?? owner;
  const recipient = def.mode === 'individual' ? 'Cada héroe recibe el efecto de su propia decisión.' :
    def.mode === 'protagonist' ? (state.protagonist ? `${esc(nameOf(state.protagonist))} decide y recibe el efecto.` : 'Sin protagonista disponible.') :
    def.mode === 'group' ? 'El resultado es para el grupo.' : 'El resultado es común. Cada participante confirma su propio coste.';
  const voting = def.mode === 'group' || def.mode === 'mixed';
  const controls = eventControls(run, ui.myId);
  const cards = controls.map((o) => {
    const cost = o.cost && (o.cost.life === undefined ? `${o.cost.gold ?? 1} de ${costUnit(o.cost)}` :
      hero ? `${costAmount(hero, o.cost)} de vida` : `${Math.round(o.cost.life * 100)}% de vida actual`);
    return `<button class="raw evcard ${o.selected ? 'on' : ''} ${o.reason ? 'locked' : ''}"
      data-act="event2" data-instance="${esc(state.instance)}" data-op="${o.op}" data-id="${esc(o.id)}" ${o.reason ? 'disabled' : ''}>
      <b>${esc(o.label)}</b>${outcomeList(o.hint)}
      <span class="sm">${cost ? `${o.op === 'vote' ? 'Aporte voluntario' : 'Coste personal'} · ${cost}` : 'Sin coste'}</span>
      ${o.reason ? `<span class="dim sm">${esc(o.reason)}</span>` : ''}
    </button>`;
  }).join('');
  const ledger = state.participants.filter((p) => def.mode !== 'protagonist' || p.owner === state.protagonist).map((p) => {
    const selected = def.options.find((o) => o.id === (p.choice ?? state.winner));
    const cost = selected && ('contribution' in selected ? selected.contribution?.cost : 'cost' in selected ? selected.cost : undefined);
    const status = p.choice ? `${titleOf(p.choice)}. ${p.result ?? ''}` :
      selected && 'contribution' in selected && selected.contribution ? (p.contribution === 'pay' ? 'Aportó' : p.contribution === 'pass' ? 'Declinó' : event.result ? 'Sin aporte' : 'Aporte pendiente') :
      p.vote ? `Votó por ${titleOf(p.vote)}` : event.result ? 'Sin decisión' : 'Pendiente';
    return `<li><b>${esc(nameOf(p.owner))}</b> · ${esc(status)}${p.paid !== undefined ? ` (−${p.paid} de ${costUnit(cost)})` : ''}</li>`;
  }).join('');
  return `<div class="evhint dim sm"><b>${EVENT_MODES[def.mode]}</b> · ${recipient}
    ${voting && !state.winner && !event.result ? '<br>Gana la mayoría. En empate cuenta el voto del anfitrión si está empatado. Si no, gana la primera opción empatada.' : ''}
    ${def.mode === 'protagonist' && !event.result ? '<br>Si el protagonista se desconecta, le sucede el siguiente héroe presente.' : ''}
    </div>
    ${state.winner && !event.result ? `<p class="evresult">Decisión del grupo · ${esc(titleOf(state.winner))}. Hace falta al menos un aporte.</p>` : ''}
    ${cards ? `<div class="evopts">${cards}</div>` : ''}
    ${ledger ? `<ul class="sm" aria-label="Participación">${ledger}</ul>` : ''}
    ${event.result ? `<div class="evresult"><b>${esc(event.result)}</b></div>${advanceBar(run, 'Continuar →')}` :
      ui.session!.isHost && !run.coop ? `<div class="row"><button data-act="resolve">${state.winner ? 'Cerrar aportes' : voting ? 'Cerrar votación' : 'Cerrar decisiones pendientes'}</button></div>` : ''}
  `;
}

export function eventScreen(): void {
  const s = ui.session!, run = s.run!, ev = run.event!;
  if(renderNarrativeEvent(run))return;
  const def = eventDef(run)!;
  const active = activeEvent2(run);
  const voters = (i: number): string => run.heroes.filter((h) => ev.votes[h.owner] === i).map((h) => esc(h.name)).join(', ');
  const canVote = !!mine(run) && !ev.result;
  const art = eventArt(def.id + ' ' + def.title);
  const sp = def.special;
  const br = branchDef(def.id);
  const who = def.npc;
  frame(run, `<div class="stage evwin ${sp ? `evspecial ev-${sp}` : ''} ${who ? `npcev npc-${who.id}` : ''}">
  ${sp ? `<div class="evbadge">${sp === 'raro' ? '✦ Encuentro poco frecuente' : '✦ Evento especial'}</div>` : ''}${br?.requires ? '<div class="evbadge chain">↪ Consecuencia de una decisión anterior</div>' : br?.starter ? '<div class="evbadge chain">⑂ Decisión con consecuencias más adelante</div>' : ''}
  ${who ? '' : `<div class="evart" style="--evc:${art.c}"><span>${art.i}</span></div>`}
  <h2 class="stage-title">${esc(def.title)}</h2>
  <p class="stage-text">${esc(def.text)}</p>
  ${who && !ev.result ? npcSay(who.id, who.name, who.lines) : ''}
  ${active ? event2Panel(run, active) : ev.result ? `<div class="evresult"><b>${esc(ev.result)}</b></div>${advanceBar(run, 'Continuar →')}` : `
  <div class="dim sm evhint">Evento de grupo: decide la mayoría y afecta a todos. En empate decide el anfitrión.</div>
  <div class="evopts">${def.options.map((o, i) => { const open = optionOpen(run, o), need = (o as BranchOption).need; return `<button class="raw evcard ${ev.votes[ui.myId] === i ? 'on' : ''} ${open ? '' : 'locked'}" data-act="vote" data-id="${i}" ${canVote && open ? '' : 'disabled'}><b>${open ? '' : '🔒 '}${esc(o.label)}</b>${outcomeList(rewardHint(run, o.hint))}${need && (!open || br) ? `<span class="sm ${open ? 'good' : 'dim'}">${open ? '⑂ Disponible por una decisión anterior' : esc(need)}</span>` : ''}${run.heroes.length > 1 ? `<span class="votes">${voters(i) ? `🗳️ ${voters(i)}` : 'Sin votos'}</span>` : ''}</button>`; }).join('')}</div>
  <div class="row">${s.isHost && !run.coop ? `<button data-act="resolve" ${Object.keys(ev.votes).length ? '' : 'disabled'}>Cerrar la votación ya</button>` : '<span class="dim sm">Votad todos para continuar.</span>'}</div>`}
  </div>${who ? stageNpc(who.id, ev.result ? 'work' : 'talk') : ''}${pendingRows(run)}`);
}

export function endScreen(): void {
  const s = ui.session!, run = s.run!;
  ui.tab = 'grupo';
  if (run.arena) {
    const iWon = (run.phase === 'won') === (run.arena.a === ui.myId);
    const playing = run.arena.a === ui.myId || run.arena.b === ui.myId;
    ui.root.innerHTML = `${topBar(run)}<div class="home"><h1>${playing ? (iWon ? '¡VICTORIA!' : 'DERROTA') : 'FIN DEL DUELO'}</h1><p>${esc(run.note)}</p>
    <div class="row">${s.t.kind === 'local' ? '' : s.isHost ? '<button class="orn-btn pri" data-act="again">Volver a la sala</button>' : '<span class="dim sm">Esperando al anfitrión…</span>'}<button data-act="home">Volver al inicio</button></div></div>`;
    return;
  }
  const won = run.phase === 'won';
  const myHero = mine(run);
  const saved = !!myHero && meta().hall.some((c) => c.id === championOf(run, myHero).id);
  const res = settle(run, ui.myId);
  const total = run.heroes.reduce((a, h) => a + h.stats.dmg, 0) || 1;
  const m = meta();
  const score = run.daily ? dailyScore(run) : 0;
  frame(run, `<div class="home"><h1>${won ? '¡VICTORIA!' : 'HABÉIS CAÍDO'}</h1>
  <p>${won ? esc(ENDING_WON) : `${esc(ENDING_LOST)} <span class="dim">(Zona ${run.zone + 1}, sala ${run.step + 1}.)</span>`}</p>
  ${run.daily ? `<p class="pill">Reto diario ${esc(run.daily)}: ${score} puntos</p>` : run.asc ? `<p class="dim">Ascensión ${run.asc}</p>` : ''}
  <div class="panel"><div class="row"><h3>Tu recompensa</h3><span class="grow"></span><b class="pill">+${res?.ecos ?? ecosFor(run)} ✨ ecos</b><span class="dim sm">(tienes ${m.ecos})</span></div>
    ${res?.asc ? `<div class="good">🔓 Ascensión ${res.asc} desbloqueada: la próxima partida puede ser más difícil y dar más ecos.</div>` : ''}
    ${res?.achievements.length ? res.achievements.map((a) => `<div class="lootcard r3"><b>🏆 ${esc(a.name)}</b> <span class="sm">${esc(a.text)}</span><div class="sm good">${[a.ecos ? `+${a.ecos} ✨` : ''].filter(Boolean).join(' · ')}</div></div>`).join('') : ''}
    ${res ? `<div class="row sm"><b>🎓 Maestría de ${CLASSES[res.mastery.cls].name}</b><span class="good">+${res.mastery.xp} exp</span><span class="grow"></span><span class="pill">Nivel ${res.mastery.after}/5</span></div>${res.mastery.after > res.mastery.before ? Array.from({ length: res.mastery.after - res.mastery.before }, (_, k) => res.mastery.before + k).map((i) => `<div class="good">🔓 ${esc(masteryText(res.mastery.cls, i))}</div>`).join('') : `<div class="dim sm">${MASTERY_XP[res.mastery.after] ? `Faltan ${MASTERY_XP[res.mastery.after]! - res.mastery.total} de experiencia para el nivel ${res.mastery.after + 1}: ${esc(masteryText(res.mastery.cls, res.mastery.after))}` : 'Maestría máxima.'}</div>`}${masteryBar(res.mastery.cls)}` : ''}
    <div class="dim sm">Gasta tus ecos en la <b>Tienda</b> (pantalla de inicio): aspectos, efectos, títulos y personalización. Nunca dan poder en combate.</div></div>
  ${ui.runFinds.code === run.code && ui.runFinds.list.length ? `<div class="panel"><div class="row"><h3>📚 Descubierto en esta expedición</h3><span class="grow"></span><span class="dim sm">Consúltalo en el Archivo (pantalla de inicio)</span></div><div class="row" style="flex-wrap:wrap;gap:6px">${ui.runFinds.list.slice(0, 40).map((n) => `<span class="chip">${n.icon} ${esc(n.text)}</span>`).join('')}${ui.runFinds.list.length > 40 ? `<span class="dim sm">y ${ui.runFinds.list.length - 40} más</span>` : ''}</div></div>` : ''}
  <div class="panel"><h3>Resumen del grupo</h3>${run.heroes.map((h, i) => `<div class="row sm"><b class="p${i % 4}">${esc(h.name)}</b><span class="dim">${CLASSES[h.cls].name}</span><span class="grow"></span><span>⚔️ ${h.stats.dmg} (${Math.round((h.stats.dmg / total) * 100)}%)</span><span>☠️ ${h.stats.kills}</span><span>✚ ${h.stats.heal}</span><span class="${h.stats.falls ? 'bad' : 'good'}">💀 ${h.stats.falls}</span></div>`).join('')}</div>
  ${myHero ? `<div class="panel"><div class="row"><div><b>🏟️ Salón de héroes</b><div class="dim sm">Guarda a ${esc(myHero.name)} tal como está para tus duelos 3 contra 3 y para que vuelva como Némesis.</div></div><span class="grow"></span><button data-act="champsave" ${saved ? 'disabled' : ''}>${saved ? '✔ Guardado' : 'Guardar en el Salón'}</button></div></div>` : ''}
  <div class="row">${s.isHost ? '<button class="orn-btn pri" data-act="again">⚔️ Jugar otra partida</button>' : '<span class="dim sm">Esperando al anfitrión para otra partida…</span>'}<button data-act="home">Volver al inicio</button></div></div>`);
}

// ---------------------------------------------------------------------------
// Salas especiales de la expedición
// ---------------------------------------------------------------------------
/**
 * Sala como escenario: el fondo ilustrado (o la escena dibujada, si la sala no tiene ilustración propia) manda; título y texto
 * van sin recuadro, legibles por la sombra, y debajo las tarjetas de decisión.
 */
function roomWin(scene: string, title: string, text: string, inner: string, cls = ''): string {
  return `<div class="stage roomwin ${cls}">${scene ? `<div class="evart scenebox">${scene}</div>` : ''}<h2 class="stage-title">${title}</h2>${text ? `<p class="stage-text">${text}</p>` : ''}${inner}</div>`;
}

/** Figura animada de un personaje de pie sobre el fondo (tiras de 4 fotogramas en npc/). */
export function stageNpc(id: string, anim: string, cls = ''): string {
  return `<div class="stage-npc ${cls}" style="--spr:url(${import.meta.env.BASE_URL}npc/${id}_${anim}.png)" aria-hidden="true"></div>`;
}

/** Lo que dice un personaje al llegar: retrato y líneas, sin recuadro. */
function npcSay(id: string, name: string, lines: string[]): string {
  return `<div class="npcsay"><img src="${import.meta.env.BASE_URL}npc/${id}_retrato.jpg" alt=""><div><b>${esc(name)}</b>${lines.map((l) => `<p>«${esc(l)}»</p>`).join('')}</div></div>`;
}

/** Lo pendiente que una sala no muestra por sí misma (runa, botín sin guardar, botín a elegir). */
function roomExtras(run: RunState): string {
  return `${modernRewardKind(run)==='rune'?'':runeOfferRow(run, true)}${stashRow(run)}${lootRow(run)}`;
}

export function roomScreen(): void {
  const s = ui.session!, run = s.run!, r = run.room!;
  const h = mine(run);
  if (r.kind === 'altar') {
    frame(run, roomWin('', 'Entrada histórica', '', advanceBar(run, 'Ir al mapa →'), 'restwin') + pendingRows(run));
    return;
  }
  if (r.kind === 'chest') {
    const curse = r.cursed ? curseOf(r.cursed) : undefined;
    const scene = chestScene(!r.opened ? 'closed' : curse ? 'cursed' : 'loot');
    const inner = !r.opened
      ? `<div class="dim sm evhint">Un solo cofre para todo el grupo: botín para cada uno… o una maldición para todos (${Math.round(CHEST_CURSE_CHANCE * 100)}%).</div><div class="row center"><button class="orn-btn pri big" data-act="openchest" ${h ? '' : 'disabled'}>🗝️ Abrir el cofre</button></div>`
      : curse
        ? `<div class="cursebox"><div class="curseicon">${curse.icon}</div><div><b class="bad">Maldición: ${esc(curse.name)}</b><div>${esc(curse.text)}</div>${(r.lines ?? []).map((l) => `<div class="sm bad">${esc(l)}</div>`).join('')}</div></div>${advanceBar(run, 'Seguir adelante →')}`
        : `<div class="lootbox"><b class="good">¡Botín!</b><ul>${(r.lines ?? []).map((l) => `<li class="up">${esc(l)}</li>`).join('')}</ul><div class="dim sm">Cada objeto es tuyo: va a tu equipo o mochila (si no cabe, aparece abajo para que decidas).</div></div>${advanceBar(run, 'Seguir adelante →')}`;
    frame(run, roomWin(scene, r.opened ? (curse ? 'El cofre estaba maldito' : 'El cofre se abre') : 'Un cofre en la penumbra',
      r.opened ? '' : 'Entre el polvo, un cofre con herrajes de hierro. La cerradura cede al primer toque… demasiado fácil.', inner, 'chestwin') + pendingRows(run));
    return;
  }
  if (r.kind === 'shrine') {
    // H4: el Santuario ofrece una mejora de hechizo (bossOffer); se mantiene la bendición por si quedara alguna pendiente
    // también cuenta la runa del santuario (antes no se mostraba y el botón «Continuar» quedaba bloqueado para siempre)
    const waiting = (x: HeroSave): boolean => !!(x.boonOffer || x.bossOffer || x.runeOffers?.length);
    const status = run.heroes.map((x) => `<span class="pill sm ${waiting(x) ? 'dim' : 'good'}">${waiting(x) ? '⏳' : '✔'} ${esc(x.name)}</span>`).join(' ');
    const inner = `${modernRewardKind(run) ? '<div class="evresult">Elige tu recompensa.</div>' : h && waiting(h) ? `${boonRow(run)}${h.bossOffer ? `<div class="dim sm evhint">Elige una mejora: dura toda la expedición.</div>${shrineOptions(h)}` : ''}` : `<div class="evresult"><b>${h ? 'Las runas del arco se apagan: tu hechizo ya lleva su marca.' : 'Estás mirando el santuario.'}</b></div>`}
      ${run.heroes.length > 1 ? `<div class="row">${status}</div>` : ''}${advanceBar(run, 'Continuar →')}`;
    frame(run, roomWin('', 'El Santuario', 'Las runas del arco despiertan a vuestro paso y la reja se entreabre. Lo que aguarda al otro lado afila tu poder: elige una mejora para uno de tus hechizos.', inner, 'shrinewin') + roomExtras(run));
    return;
  }
  if (r.kind === 'blessing') {
    // Sala de recompensas: la recompensa del jefe vencido, al empezar la zona nueva. Cada uno elige su bendición
    const waiting = (x: HeroSave): boolean => !!(x.boonOffer || x.bossOffer || x.evoOffer?.length);
    const status = run.heroes.map((x) => `<span class="pill sm ${waiting(x) ? 'dim' : 'good'}">${waiting(x) ? '⏳' : '✔'} ${esc(x.name)}</span>`).join(' ');
    const chosen = h ? h.boons.filter((b) => BLESSINGS[b]).slice(-1)[0] : undefined;
    const inner = `${modernRewardKind(run) ? '<div class="evresult">Elige tu recompensa.</div>' : h?.evoOffer?.length ? evolutionRow(run) : h?.boonOffer ? `<div class="dim sm evhint">Elige una de las tres: dura toda la expedición.</div>${blessingOptions(h)}`
      : h?.bossOffer ? `<div class="dim sm evhint">Elige 1 recompensa.</div>${shrineOptions(h)}`
      : `<div class="evresult"><b>${h ? (chosen ? `${BLESSINGS[chosen]!.icon} ${esc(BLESSINGS[chosen]!.name)} ya forma parte de tu expedición.` : 'Ya has elegido tu recompensa.') : 'Estás mirando la Sala de recompensas.'}</b></div>`}
      ${run.heroes.length > 1 ? `<div class="row">${status}</div>` : ''}${advanceBar(run, `Adentrarse en la Zona ${run.zone + 1} →`)}`;
    frame(run, roomWin('', 'La Sala de recompensas', `El guardián de la zona anterior ha caído. Cada héroe elige su recompensa antes de adentrarse en ${esc(zoneOf(run).name)}.`, inner, 'restwin blesswin') + roomExtras(run));
    return;
  }
  if (r.kind === 'rest') {
    const mine2 = h ? r.picks[h.owner] : undefined;
    const who = (i: number): string => run.heroes.filter((x) => r.picks[x.owner] === i).map((x) => esc(x.name)).join(', ');
    const heal = h ? Math.ceil(heroMaxHp(h) * restHeal(run, h)) : 0;
    const upgrades=run.mapV===1&&h?restUpgrades(h):[];
    const upgradeSpells=[...new Set(upgrades.map(x=>x.spell))],spSel=upgradeSpells.includes(ui.forgeSpell)?ui.forgeSpell:'';
    const upgradeCard=run.mapV===1?`<div class="evcard ${mine2===2?'on':''}"><b>Mejorar hechizo</b><div class="sm">Elige una mejora de una habilidad propia.</div>${mine2===undefined&&h?`<div class="affrow">${upgradeSpells.map(sp=>`<button class="orn-btn orn-sm mini ${sp===spSel?'on':''}" data-act="fspell" data-id="${esc(sp)}">${esc(SPELLS[sp]!.name)}</button>`).join('')||'<span class="sm dim">No hay mejoras disponibles.</span>'}</div><div class="affrow">${upgrades.filter(x=>x.spell===spSel).map(x=>`<button class="orn-btn orn-sm mini pri" data-act="restupgrade" data-id="${esc(x.up)}" data-spell="${esc(x.spell)}" ${tip(esc(UPGRADES[x.up]?.text??BOON_MODS[x.up]?.text??''))}>${esc(UPGRADES[x.up]?.name??BOON_MODS[x.up]?.name??x.up)}</button>`).join('')}</div>`:''}${who(2)?`<span class="votes">${who(2)}</span>`:''}</div>`:'';
    const inner = `<div class="evopts">${REST_OPTIONS.map((o, i) => `<button class="raw evcard ${mine2 === i ? 'on' : ''}" data-act="restpick" data-id="${i}" ${h && mine2 === undefined ? '' : 'disabled'}><b>${o.icon} ${esc(o.name)}</b><ul><li class="${o.id === 'rest' && !heal ? 'down' : 'up'}">${o.id === 'rest' ? (heal ? `Recuperas ${heal} de vida (${h ? `${h.hp}/${heroMaxHp(h)}` : ''})` : 'El pacto no te deja curarte') : esc(o.text)}</li></ul>${run.heroes.length > 1 && who(i) ? `<span class="votes">✔ ${who(i)}</span>` : ''}</button>`).join('')}${upgradeCard}</div>
      ${r.lines.length ? `<div class="panel note">${r.lines.map((l) => `<div class="sm good">${esc(l)}</div>`).join('')}</div>` : ''}
      <div class="row roomtools"><button data-act="side" class="mobonly">🎒 Revisar inventario</button><button data-act="stats">📊 Ver ficha</button></div>
      ${advanceBar(run, 'Continuar →')}`;
    frame(run, roomWin('', 'Descanso', esc(restText(r.zone)), inner, 'restwin') + pendingRows(run));
    return;
  }
  // forja
  const tier = heatTier(r.heat);
  const pct = Math.round((r.heat / HEAT_MAX) * 100);
  const heat = `<div class="heat ${tier.id}"><div class="row"><b>🌡️ Calor del Crisol: ${r.heat}</b><span class="grow"></span><span class="pill heattier">${esc(tier.name)}</span></div>
    <div class="heatbar"><i style="width:${pct}%"></i><s style="left:${(HEAT_HOT / HEAT_MAX) * 100}%" title="Ardiente"></s><s style="left:${(HEAT_OVERLOAD / HEAT_MAX) * 100}%" title="Sobrecarga"></s></div>
    <div class="sm">${esc(tier.text)}</div><div class="dim sm">Recalibrar +${HEAT.recalibrate} · Desguazar +${HEAT.scrap} · Templar +${HEAT.hone}. El calor se reparte entre todo el grupo.</div></div>`;
  let tools = '<div class="dim">Estás mirando la forja.</div>';
  if (h) {
    const refs: Array<[string, Item]> = [...(Object.entries(h.equip) as Array<[string, Item]>).map(([k, it]): [string, Item] => [`e:${k}`, it]), ...h.bag.map((it, i): [string, Item] => [`b:${i}`, it])];
    const sel = itemByRef(h, ui.forgeRef);
    const price = recalibratePrice(h.forgeUses ?? 0);
    const recal = `<div class="forgecol"><h3>⚒️ Recalibrar</h3><div class="dim sm">Cambia un prefijo o sufijo por una estadística de tu clase. ${price} 💰 (sube con cada uso).</div>
      <div class="forgeitems">${refs.map(([ref, it]) => `<button class="cell ${RAR[it.rarity]} ${ui.forgeRef === ref ? 'on' : ''}" data-act="fsel" data-id="${ref}" ${tip(itemHtml(it, true))}>${itemIcon(it)}</button>`).join('') || '<span class="dim sm">No llevas objetos.</span>'}</div>
      ${sel ? `<div class="sm"><b class="${RAR[sel.rarity]}">${esc(sel.name)}</b></div><div class="affrow">${(sel.affixes ?? []).map((a, i) => `<button class="orn-btn orn-sm mini ${ui.forgeAffix === i ? 'on' : ''}" data-act="faff" data-id="${i}">${a.kind === 'prefix' ? 'Prefijo' : 'Sufijo'}: ${retiredItemStat(a.stat) ? 'Afijo retirado' : '+' + a.value + ' ' + esc(STAT_NAME[a.stat])}</button>`).join('')}</div>
        ${ui.forgeAffix >= 0 && sel.affixes?.[ui.forgeAffix] ? `<div class="sm dim">Cambiar a:</div><div class="affrow">${recalStats(h, sel).filter((k) => k !== sel.affixes![ui.forgeAffix]!.stat).map((k) => `<button class="orn-btn orn-sm mini pri" data-act="frecal" data-id="${k}" ${h.gold < price ? 'disabled' : ''}>${esc(STAT_NAME[k])}</button>`).join('')}</div>` : ''}` : '<div class="dim sm">Elige un objeto.</div>'}</div>`;
    const scrap = `<div class="forgecol"><h3>🔨 Desguace de Ecos</h3><div class="dim sm">Rompe un objeto de la mochila y extrae Escofinas de Eco: Common 1, Uncommon 2, Rare 3, Legendary 5.</div>
      <div class="forgeitems">${h.bag.map((it, i) => `<button class="cell ${RAR[it.rarity]}" data-act="fscrap" data-id="${i}" ${tip(`${itemHtml(it, true)}<div class="sm good">Desguazar: +${SCRAP_YIELD[it.rarity]} Escofina(s)</div>`)}>${itemIcon(it)}<span class="qty">+${SCRAP_YIELD[it.rarity]}</span></button>`).join('') || '<span class="dim sm">Tu mochila está vacía (lo equipado no se puede desguazar).</span>'}</div></div>`;
    const spells = heroSpec(h).spells.filter((sp) => sp.charges === undefined).map((sp) => sp.id);
    const spSel = spells.includes(ui.forgeSpell) ? ui.forgeSpell : '';
    const hone = `<div class="forgecol"><h3>🔔 Templar hechizo</h3><div class="dim sm">Con ${HONE_COST} Escofinas eliges tú la mejora exacta de un hechizo (máx. ${MAX_SPELL_UPS} por hechizo). Tienes <b class="gold">${h.escofinas ?? 0}</b>.</div>
      <div class="forgeitems">${spells.map((id) => `<button class="cell ${spSel === id ? 'on' : ''} ${upgradeChoices(h, id).length ? '' : 'off'}" data-act="fspell" data-id="${id}" ${tip(spellTip(SPELLS[id]!))}>${spellIcon(SPELLS[id]!, false)}</button>`).join('')}</div>
      ${spSel ? `<div class="sm"><b>${esc(SPELLS[spSel]!.name)}</b> <span class="dim">(${upCount(h, spSel)}/${MAX_SPELL_UPS} mejoras)</span></div><div class="affrow">${upgradeChoices(h, spSel).map((up) => `<button class="orn-btn orn-sm mini pri" data-act="fhone" data-id="${up}" ${(h.escofinas ?? 0) < HONE_COST ? 'disabled' : ''} ${tip(esc(UPGRADES[up]!.text))}>${UPGRADES[up]!.icon} ${esc(UPGRADES[up]!.name)}</button>`).join('') || '<span class="dim sm">Este hechizo ya no admite más mejoras.</span>'}</div>` : '<div class="dim sm">Elige un hechizo.</div>'}</div>`;
    // Fase 2.0: sin equipamiento solo queda templar habilidades (recalibrar y desguazar trabajan sobre objetos)
    tools = gearless(run) ? `<div class="forgegrid">${hone}</div>` : `<div class="forgegrid">${recal}${scrap}${hone}</div>`;
  }
  const inner = `${heat}${tools}${r.log.length ? `<div class="panel note forgelog">${r.log.slice(-6).map((l) => `<div class="sm">🔥 ${esc(l)}</div>`).join('')}</div>` : ''}${advanceBar(run, 'Salir de la forja →')}`;
  frame(run, roomWin('', 'La Forja del Abismo', 'Kael ha levantado su fragua sobre una grieta que respira fuego. Os deja usar el yunque y el crisol, pero cada golpe aviva la grieta… y lo que espera en la siguiente sala lo sentirá.', inner, `forgewin ${tier.id}`) + stageNpc('kael', r.heat ? 'work' : 'idle', `heat-${tier.id}`) + pendingRows(run));
}
