// Ventana del mercader: cabecera con la bolsa del grupo, expositor de cartas y pie de acciones.
//
// Rework de la tienda. Tres reglas que ordenan todo lo de aquí:
//  1. La ventana es modular: `shopWindow` solo compone cabecera + expositor + pie, y cada carta se arma por separado.
//  2. Cada carta tiene siempre la misma anatomía (cabecera · cuerpo · pie), sea objeto, consumible o poción, para que
//     el ojo siempre encuentre el precio y el botón en el mismo sitio.
//  3. Expediciones con equipamiento (anteriores a la Fase 2.0): equipo y consumibles; el mercader no vende runas.
//     Fase 2.0 (todas las nuevas): sin equipo; vende runas, una mejora de habilidad por jugador y los consumibles.
import { POTION_HEAL, POTION_PRICE, gearless, heroMaxHp,priceOf, type HeroSave, type RunState, type ShopSlot } from '../game/run';
import { relicPrice } from '../game/relicLoot';
import { RUNES } from '../core/runes';
import { runeStone, runeTip } from './runes';
import { RARITY2_CSS, RARITY2_NAME, RUNES2, SLOT_NAME2 } from '../core/runes2';
import { runeSkills, runes2 } from '../game/run';
import { fitsSkills } from '../game/runes2Loot';
import { rune2Stone } from './runes2';
import { CONSUMABLES, MAX_CONSUMABLE } from '../content/boons';
import { SPELLS } from '../core/classes/spells';
import { RARITY_NAME, SLOT_NAME, STAT_NAME, itemPassive, statShown, type Item, type Rarity, type StatKey } from '../core/items/items';
import { esc, mine, tip } from './ctx';
import { itemIcon } from './icons';
import { iconUrl } from './gameicons';
import { advanceBar } from './panels';

/** Clase de rareza de cada carta (0 común … 3 legendaria). Fija el color del marco y de la filigrana. */
const RAR_CLASS = ['wr0', 'wr1', 'wr2', 'wr3'] as const;
/** Rareza en castellano, para que la carta no mezcle idiomas. */
const RAR_ES = ['Común', 'Poco común', 'Raro', 'Legendario'] as const;

/** Icono de la categoría del objeto, por ranura. Da la lectura rápida de «qué es esto» antes de leer el nombre. */
const SLOT_ICON: Record<string, string> = {
  arma: '⚔️', casco: '🪖', peto: '🛡️', capa: '🧥', botas: '🥾', guantes: '🧤', anillo: '💍', amuleto: '📿',
};

/** Frases del mercader en la cabecera. Se elige una estable por visita (no parpadea entre repintados). */
const MERCHANT_LINES = [
  'Oro primero. Las preguntas, después.',
  'Todo lo que veis salió de alguien que ya no lo necesita.',
  'Bajo aquí porque arriba ya no queda nada que vender.',
  'No vendo runas. Esas se ganan con sangre, no con oro.',
  'Mirad despacio. El Abismo no devuelve el cambio.',
];

/** Fase 2.0: frases del mercader cuando vende runas (sin la de «no vendo runas»). */
const MERCHANT_LINES_RUNES = [
  'Oro primero. Las preguntas, después.',
  'Estas runas salieron de alguien que ya no las necesita.',
  'Bajo aquí porque arriba ya no queda nada que vender.',
  'Una runa bien engarzada vale más que cualquier armadura.',
  'Mirad despacio. El Abismo no devuelve el cambio.',
];
/** Una frase fija por visita: depende de la zona y la sala, así no cambia en cada repintado. */
const merchantLine = (run: RunState): string => { const l = gearless(run) ? MERCHANT_LINES_RUNES : MERCHANT_LINES; return l[(run.zone * 7 + run.step) % l.length]!; };

/** Fase 2.0: carta de una runa a la venta. La compra un solo jugador y le llega como oferta de runa (la engarza al elegirla). */
function runeCard(sl: ShopSlot, idx: number, h: HeroSave | undefined): string {
  // Sistema Rúnico 2.0: runa de habilidad (solo se puede comprar si encaja en alguna de tus habilidades)
  const r2 = RUNES2[sl.rune!];
  if (r2) {
    const fits = !!h && runes2(h) && fitsSkills(h, runeSkills(h), r2);
    const st2: BuyState = { sold: sl.sold, can: !sl.sold && fits && h!.gold >= relicPrice(h,sl.price), reason: !h ? 'Espectador' : !fits ? 'No encaja' : 'Sin oro' };
    return `<article class="wcard ${RAR_CLASS[Math.min(3, Math.max(0, RARITY2_CSS[r2.rarity] - 1))]} ${sl.sold ? 'is-sold' : ''}">
    <header class="wcard-head"><span class="wcat" ${tip('<b>Runa de habilidad</b><div class="sm">Al comprarla eliges en qué habilidad engarzarla. Cada runa la compra un solo jugador.</div>')}>✧</span><h4 class="wname">${esc(r2.name)}</h4></header>
    <div class="wcard-art"><span class="wart-in">${rune2Stone(r2.id, 'tabindex="-1"', true)}</span></div>
    <div class="wrar">${esc(RARITY2_NAME[r2.rarity])} · ${esc(SLOT_NAME2[r2.slot])}</div>
    <ul class="wcard-stats"><li class="wstat wstat-wide">${esc(r2.text)}</li></ul>
    ${cardFoot(relicPrice(h,sl.price), idx, h, st2)}
    ${sl.sold ? '<div class="wseal">Agotado</div>' : ''}
  </article>`;
  }
  const r = RUNES[sl.rune!];
  if (!r) return '';
  const owned = !!h && ((h.runes ?? []).includes(r.id) || (h.runeBag ?? []).includes(r.id)) && !r.stackable;
  const st: BuyState = { sold: sl.sold, can: !sl.sold && !!h && h.gold >= relicPrice(h,sl.price) && !owned, reason: !h ? 'Espectador' : owned ? 'Ya la tienes' : 'Sin oro' };
  return `<article class="wcard ${RAR_CLASS[Math.min(3, Math.max(0, r.rarity - 1))]} ${sl.sold ? 'is-sold' : ''}">
    <header class="wcard-head">
      <span class="wcat" ${tip('<b>Runa</b><div class="sm">Transforma tus habilidades. Al comprarla la eliges y la engarzas como cualquier otra runa. Cada runa la compra un solo jugador.</div>')}>✧</span>
      <h4 class="wname">${esc(r.name)}</h4>
    </header>
    <div class="wcard-art" ${tip(runeTip(r))}><span class="wart-in">${runeStone(r.id, 'tabindex="-1"', true)}</span></div>
    <div class="wrar">Runa</div>
    <ul class="wcard-stats"><li class="wstat wstat-wide">${esc(r.text)}</li></ul>
    ${cardFoot(relicPrice(h,sl.price), idx, h, st)}
    ${sl.sold ? '<div class="wseal">Agotado</div>' : ''}
  </article>`;
}

/** Fase 2.0: carta de la mejora de habilidad: cada jugador la compra una vez por visita y elige entre dos mejoras. */
function upgradeCard(sl: ShopSlot, idx: number, h: HeroSave | undefined): string {
  const done = !!h && !!sl.boughtBy?.includes(h.owner), pending = !!h?.bossOffer;
  const st: BuyState = { sold: false, can: !!h && !done && !pending && h.gold >= relicPrice(h,sl.price), reason: !h ? 'Espectador' : done ? 'Ya la compraste' : pending ? 'Tienes una elección pendiente' : 'Sin oro' };
  return `<article class="wcard wr2 is-consum">
    <header class="wcard-head">
      <span class="wcat" ${tip('<b>Mejora de habilidad</b><div class="sm">Eliges entre dos mejoras para tus habilidades equipadas. Dura toda la expedición. Una por jugador en cada visita.</div>')}>✨</span>
      <h4 class="wname">Mejora de habilidad</h4>
    </header>
    <div class="wcard-art"><img class="wshop-icon" src="${iconUrl('pergamino')}" alt=""></div>
    <div class="wrar">Servicio · una por jugador</div>
    <ul class="wcard-stats"><li class="wstat wstat-wide">Elige entre dos mejoras para tus habilidades equipadas.</li></ul>
    ${cardFoot(relicPrice(h,sl.price), idx, h, st)}
  </article>`;
}

/**
 * Tooltip de un afijo: qué es un prefijo o un sufijo y qué aporta este en concreto.
 * Mantiene la carta limpia (solo la viñeta) y deja el detalle para el cursor.
 */
function affixTip(kind: 'prefix' | 'suffix', name: string, stat: StatKey, value: number): string {
  const what = kind === 'prefix'
    ? 'Un <b>prefijo</b> va delante del nombre y lo gana el objeto al forjarse.'
    : 'Un <b>sufijo</b> va detrás del nombre («de…») y lo gana el objeto al forjarse.';
  return tip(`<b>${esc(name)}</b><div class="sm">${what}</div><div class="sm good">Te da +${value} ${STAT_NAME[stat]} mientras lo lleves equipado.</div>`);
}

/** Viñetas de estadística de un objeto: primero sus afijos, si los tiene; si no, sus estadísticas base. */
function statBullets(it: Item): string {
  const aff = (it.affixes ?? []).filter((x) => statShown(x.stat));
  if (aff.length) {
    return aff.map((x) => `<li class="wstat" ${affixTip(x.kind, x.name, x.stat, x.value)}><span class="wstat-n">${esc(x.name)}</span><b class="good">+${x.value} ${esc(STAT_NAME[x.stat])}</b></li>`).join('');
  }
  const keys = (Object.keys(it.stats) as StatKey[]).filter(statShown).filter((k) => it.stats[k]);
  if (!keys.length) return '<li class="wstat dim">Sin estadísticas</li>';
  return keys.map((k) => `<li class="wstat"><span class="wstat-n">${esc(STAT_NAME[k])}</span><b class="good">${it.stats[k]! > 0 ? '+' : ''}${it.stats[k]}</b></li>`).join('');
}

/** Comparación con lo que ya lleva puesto el héroe, en una línea por estadística que cambia. */
function compareBullets(it: Item, h: HeroSave): string {
  const old = h.equip[it.slot];
  if (!old) return '<div class="wcompare free">Ranura libre: todo es mejora</div>';
  const keys = (Object.keys({ ...it.stats, ...old.stats }) as StatKey[]).filter(statShown);
  const diff = keys.map((k) => [k, (it.stats[k] ?? 0) - (old.stats[k] ?? 0)] as const).filter(([, d]) => d !== 0);
  if (!diff.length) return `<div class="wcompare same">Igual que tu ${esc(old.name)}</div>`;
  return `<div class="wcompare" ${tip(`<b>Frente a lo que llevas</b><div class="sm">${esc(old.name)} (${SLOT_NAME[it.slot]})</div>`)}>${diff.map(([k, d]) => `<span class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲' : '▼'}${Math.abs(d)} ${esc(STAT_NAME[k])}</span>`).join('')}</div>`;
}

/** Estado de compra de una carta: decide el color del precio, el texto del botón y si la carta se apaga. */
type BuyState = { can: boolean; sold: boolean; reason: string };

/** Pie de una carta: precio (dorado si llega, rojo si falta) y botón de compra. */
function cardFoot(price: number, idx: number, h: HeroSave | undefined, st: BuyState, label = 'Comprar'): string {
  const short = h ? price - h.gold : price;
  const poor = !st.sold && short > 0;
  return `<div class="wcard-foot">
    <span class="wprice ${st.sold ? 'is-sold' : poor ? 'is-poor' : 'is-ok'}" ${poor ? tip(`Te faltan <b>${short}</b> de oro.`) : ''}>
      <i class="wcoin">◉</i><b>${price}</b>${poor ? `<em class="wshort">−${short}</em>` : ''}
    </span>
    <button class="wbuy ${st.can ? 'pri' : ''}" data-act="buy" data-id="${idx}" ${st.can ? '' : 'disabled'}>${esc(st.sold ? 'Agotado' : st.can ? label : st.reason)}</button>
  </div>`;
}

/** Carta de un objeto de equipo: cabecera con categoría, ilustración, viñetas de estadística y pie con el precio. */
function itemCard(sl: ShopSlot, idx: number, h: HeroSave | undefined): string {
  const it = sl.item!;
  const passive = itemPassive(it);
  const r = it.rarity as Rarity;
  const st: BuyState = {
    sold: sl.sold,
    can: !sl.sold && !!h && h.gold >= relicPrice(h,sl.price),
    reason: !h ? 'Espectador' : h.gold < relicPrice(h,sl.price) ? 'Sin oro' : 'Comprar',
  };
  return `<article class="wcard ${RAR_CLASS[r]} ${sl.sold ? 'is-sold' : ''}">
    <header class="wcard-head">
      <span class="wcat" ${tip(`<b>${esc(SLOT_NAME[it.slot])}</b><div class="sm">Equipo: ocupa esa ranura de tu héroe.</div>`)}>${SLOT_ICON[it.slot] ?? '🎒'}</span>
      <h4 class="wname">${esc(it.name)}</h4>
    </header>
    <div class="wcard-art"><span class="wart-in">${itemIcon(it)}</span></div>
    <div class="wrar">${esc(RAR_ES[r])} · ${esc(SLOT_NAME[it.slot])}</div>
    <ul class="wcard-stats">${statBullets(it)}</ul>
    ${passive ? `<div class="wpassive" ${tip('<b>Pasiva</b><div class="sm">Actúa sola mientras lleves el objeto equipado: no gasta PA ni turno.</div>')}>★ ${esc(passive.text)}</div>` : ''}
    ${h ? compareBullets(it, h) : ''}
    ${cardFoot(relicPrice(h,sl.price), idx, h, st)}
    ${sl.sold ? '<div class="wseal">Agotado</div>' : ''}
  </article>`;
}

/** Carta de un consumible: no se agota (cada jugador compra los suyos), pero sí tiene tope de inventario. */
function consumableCard(sl: ShopSlot, idx: number, h: HeroSave | undefined): string {
  const cs = CONSUMABLES[sl.consumable!]!;
  const d = SPELLS[sl.consumable!]!;
  const have = h?.bag2[sl.consumable!] ?? 0;
  const full = have >= MAX_CONSUMABLE;
  const st: BuyState = {
    sold: false,
    can: !!h && h.gold >= relicPrice(h,sl.price) && !full,
    reason: !h ? 'Espectador' : full ? 'Llevas el máximo' : 'Sin oro',
  };
  return `<article class="wcard wr1 is-consum">
    <header class="wcard-head">
      <span class="wcat" ${tip('<b>Consumible</b><div class="sm">Se usa en combate y se gasta. Cada jugador compra los suyos: no se agotan en la tienda.</div>')}>🧪</span>
      <h4 class="wname">${esc(cs.name)}</h4>
    </header>
    <div class="wcard-art"><img class="wshop-icon" src="${iconUrl(d.id)}" alt=""></div>
    <div class="wrar">Consumible · llevas <b class="${full ? 'bad' : ''}">${have}/${MAX_CONSUMABLE}</b></div>
    <ul class="wcard-stats"><li class="wstat wstat-wide">${esc(d.text)}</li></ul>
    ${cardFoot(relicPrice(h,sl.price), idx, h, st)}
  </article>`;
}

/** Carta fija de la poción: no es una ranura del catálogo, se bebe en el acto. */
function potionCard(run:RunState,h: HeroSave | undefined): string {
  const max = h ? heroMaxHp(h) : 0;
  const full = !!h && h.hp >= max;
  const price=relicPrice(h,priceOf(run,POTION_PRICE));
  const poor = !!h && h.gold < price;
  const can = !!h && !full && !poor;
  const short = h ? price - h.gold : price;
  return `<article class="wcard wr0 is-potion">
    <header class="wcard-head">
      <span class="wcat" ${tip('<b>Servicio del mercader</b><div class="sm">Se bebe aquí mismo: no ocupa sitio en la mochila.</div>')}>🍷</span>
      <h4 class="wname">Poción de vida</h4>
    </header>
    <div class="wcard-art"><img class="wshop-icon" src="${iconUrl('pocion')}" alt=""></div>
    <div class="wrar">Servicio · se bebe al instante</div>
    <ul class="wcard-stats"><li class="wstat"><span class="wstat-n">Cura</span><b class="good">${Math.round(POTION_HEAL * 100)}% de tu vida máxima</b></li>${h ? `<li class="wstat"><span class="wstat-n">Ahora</span><b class="${full ? 'good' : 'bad'}">${h.hp}/${max}</b></li>` : ''}</ul>
    <div class="wcard-foot">
      <span class="wprice ${poor ? 'is-poor' : 'is-ok'}" ${poor ? tip(`Te faltan <b>${short}</b> de oro.`) : ''}><i class="wcoin">◉</i><b>${price}</b>${poor ? `<em class="wshort">−${short}</em>` : ''}</span>
      <button class="wbuy ${can ? 'pri' : ''}" data-act="potion" ${can ? '' : 'disabled'}>${full ? 'Vida al máximo' : poor ? 'Sin oro' : 'Beber'}</button>
    </div>
  </article>`;
}

/** Cabecera: retrato del mercader, su frase y la bolsa del grupo. */
function shopHeader(run: RunState, h: HeroSave | undefined): string {
  const base = import.meta.env.BASE_URL;
  const purse = run.heroes.map((x) => `<span class="wpurse-h ${x === h ? 'is-me' : ''}"><b>${esc(x.name)}</b><i class="wcoin">◉</i>${x.gold}</span>`).join('');
  return `<header class="shophead">
    <img class="wkeeper" src="${base}npc/mercader_retrato.jpg" alt="" width="72" height="72">
    <div class="wkeeper-say">
      <b class="wkeeper-name">El Mercader del Abismo</b>
      <p>«${esc(merchantLine(run))}»</p>
    </div>
    <div class="wpurse" ${tip(`<b>Bolsa del grupo</b><div class="sm">Cada héroe gasta su propio oro. ${gearless(run) ? 'Cada runa solo puede comprarla uno.' : 'Un objeto de equipo solo puede comprarlo uno.'}</div>`)}>
      <span class="wpurse-lbl">Bolsa</span>${purse}
    </div>
  </header>`;
}

/**
 * Ventana completa de la tienda: cabecera, expositor de cartas y pie de acciones.
 * Devuelve HTML; quien la pinta es `shopScreen` en screens.ts (que le pone el marco del juego).
 */
export function shopWindow(run: RunState): string {
  const h = mine(run);
  const slots = run.shop ?? [];
  // Cada tipo de carta en su propia tirada: así el expositor queda ordenado (equipo primero, consumibles después).
  const gear = slots.map((sl, i) => (sl.item ? itemCard(sl, i, h) : sl.rune ? runeCard(sl, i, h) : '')).filter(Boolean).join('');
  const consum = slots.map((sl, i) => (sl.upgrade ? upgradeCard(sl, i, h) : sl.consumable ? consumableCard(sl, i, h) : '')).filter(Boolean).join('');
  const shelf = (sl: ShopSlot): boolean => !!(sl.item || sl.rune);
  const left = slots.filter((sl) => shelf(sl) && !sl.sold).length;
  const noGear = gearless(run);
  // El fondo va por variable CSS porque la base de Vite es relativa (GitHub Pages bajo subruta).
  const bg = `--wbg:url('${import.meta.env.BASE_URL}bg/mercader.jpg')`;
  return `<section class="shopwin" style="${bg}">
    ${shopHeader(run, h)}
    <div class="shopbody">
      <div class="wshelf-lbl">${noGear ? 'Runas' : 'Expositor'} <span class="dim">· ${left} de ${slots.filter(shelf).length} ${noGear ? 'runas' : 'piezas'} sin vender</span></div>
      <div class="wshelf">${gear}</div>
      <div class="wshelf-lbl">Suministros <span class="dim">· no se agotan</span></div>
      <div class="wshelf">${consum}${potionCard(run,h)}</div>
    </div>
    <footer class="shopfoot">
      <span class="dim sm">${noGear ? 'Cada runa la compra un solo jugador; la mejora de habilidad, uno cada jugador. Lo que compres para elegir aparece aquí debajo.' : 'Cada pieza de equipo la compra un solo jugador. Para vender, elige un objeto de tu mochila (te dan un tercio de su precio).'}</span>
      ${advanceBar(run, 'Salir de la tienda →')}
    </footer>
  </section>`;
}

export { RARITY_NAME };
