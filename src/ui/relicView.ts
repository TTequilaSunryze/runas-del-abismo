/** Presentación exclusivamente de lectura del inventario y los contadores de reliquias. */
import { RELIC_CATALOG, type RelicDef } from '../core/relicCatalog';
import { relicCount } from '../core/combat/relicEffects';
import type { Unit } from '../core/state';
import { heroMaxHp, type HeroSave, type RunState } from '../game/run';
import { esc, tip, mine, ui } from './ctx';
import './relicView.css';
import { announceHudLayout } from './ornamental';

const rarity={common:'Común',rare:'Rara',legendary:'Legendaria'};
const asset=(path:string)=>import.meta.env.BASE_URL+path;
function currentUnit(run:RunState,h:HeroSave):Unit|undefined{return run.phase==='combat'?run.combat?.units.find(u=>u.owner===h.owner&&u.summoner===undefined):undefined;}
/** Los valores se leen del motor, nunca se crean ni se reinician desde la interfaz. */
function progress(r:RelicDef,h:HeroSave,run:RunState,u?:Unit):string[] {
  const b=u?.relicBattle, p=h.relicProgress, out:string[]=[];
  switch(r.id){
    case 'L02':{const k=u?.relicKills??p?.kills??0;out.push(`Eliminaciones acumuladas: ${k}.`,`Bonificación actual: +${2*k} de daño.`);break;}
    case 'L22':{const n=relicCount(h.relics);out.push(`Legendarias: ${n}.`,`Bonificación actual: +${n} PA, +${n} PM, +${10*n} vida máxima, +${2*n} daño directo.`);break;}
    case 'L19':out.push(`Bonificación actual: +${Math.floor((u?.maxHp??heroMaxHp(h))/10)} de daño.`);break;
    case 'R06':if(b)out.push(`Eliminaciones del combate: ${b.combatKills}.`,`Bonificación actual: +${b.combatKills} de daño.`);break;
    case 'R08':if(b)out.push(`Crítico acumulado: +${b.criticalCharge}%.`);break;
    case 'C11':if(b)out.push(`Oro acumulado: ${b.gold}/9.`);break;
    case 'R05':if(b)out.push(`Hechizos de daño: ${b.castNumber}.`);break;
    case 'R12':if(b)out.push(`Ataques directos: ${b.attacks}.`);break;
    case 'R29':if(b)out.push(`Hechizos lanzados: ${b.spells}.`);break;
    case 'R15':if(b)out.push(`Activaciones de reflejo en este turno: ${b.reflectStamp===run.combat?.relicTurnSerial?(b.reflectCount??0):0}/3.`);break;
    case 'L18':if(b)out.push(`Turnos propios normales: ${b.normalTurns}.`);break;
    case 'R25':if(b)out.push(`Casillas recorridas: ${b.walked}.`,b.moveBonus?'Activación utilizada este turno.':'Activación no utilizada este turno.');break;
    case 'C35':if(b)out.push(`Turno propio: ${b.turns}.`);break;
    case 'L20':if(b)out.push((b.turnSpells??0)>0?'Primer hechizo ya utilizado.':'Primer hechizo disponible.');break;
    case 'C06':if(b)out.push(b.nextDamage?'Bonificación preparada.':'Bonificación aún no preparada.');break;
    case 'C12':if(b)out.push(b.nextCrit?'Bonificación preparada.':'Bonificación aún no preparada.');break;
    case 'C47':case 'C48':case 'C49':case 'R39':{const used=r.id==='C47'?p?.runeExtraZone:r.id==='C48'?p?.spellExtraZone:r.id==='C49'?p?.runeRerollZone:p?.relicRerollZone;out.push(used===run.zone?'Usada en esta zona.':'No utilizada en esta zona.');break;}
  }
  if(b&&r.when?.includes('1 vez por combate'))out.push(b.combat.includes(r.id)?'Activación utilizada en este combate.':'Activación no utilizada en este combate.');
  if(b&&r.when?.includes('1 vez por turno')&&!['R25','R04','L04','L06'].includes(r.id))out.push(b.turn.includes(r.id)?'Activación utilizada este turno.':'Activación no utilizada este turno.');
  if(b&&(r.id==='R04'||r.id==='L04'))out.push(b.turnDamageSpells>0?'Primer hechizo de daño ya iniciado.':'Primer hechizo de daño aún disponible.');
  if(b&&r.id==='L06')out.push(b.turnAttacks>0?'Primer ataque del turno utilizado.':'Primer ataque del turno disponible.');
  return out;
}
function icon(r:RelicDef,h:HeroSave,run:RunState,u?:Unit):string {
  const detail=`<div class="relic-tip"><img src="${asset(r.art)}" alt=""><div><b>${esc(r.name)}</b><div class="relic-rarity ${r.rarity}">Reliquia ${rarity[r.rarity].toLowerCase()}</div></div><p>${esc(r.text)}</p>${r.when?`<p>${esc(r.when)}</p>`:''}${progress(r,h,run,u).map(s=>`<div class="good">${esc(s)}</div>`).join('')}</div>`;
  return `<button type="button" class="relic-icon ${r.rarity}" data-relic-id="${r.id}" aria-label="${esc(r.name)}, ${rarity[r.rarity]}" ${tip(detail)}><img src="${asset(r.art)}" alt=""></button>`;
}
function icons(h:HeroSave,run:RunState,u?:Unit):string{return h.relics.map(id=>RELIC_CATALOG[id]).filter((r):r is RelicDef=>!!r).map(r=>icon(r,h,run,u)).join('');}
/**
 * ART.GLOBAL.03 — inventario de reliquias en filas C06: icono original (pixel art), nombre, rareza, efecto,
 * condición y contadores leídos del motor. Cantidad variable, sin ranuras vacías ni límite de inventario.
 */
export function relicList(h:HeroSave,run:RunState,u=currentUnit(run,h)):string {
  const owned=h.relics.map(id=>RELIC_CATALOG[id]).filter((r):r is RelicDef=>!!r);
  if(!owned.length)return '<div class="orn-empty orn-meta">Todavía no tienes reliquias. Las conseguirás en tesoros, élites, jefes y acontecimientos.</div>';
  return `<ul class="relic-list" aria-label="Reliquias de ${esc(h.name)}">${owned.map(r=>{const counters=progress(r,h,run,u);
    return `<li class="relic-entry orn-row" data-relic-id="${r.id}"><img class="relic-entry-art" src="${asset(r.art)}" alt=""><div class="relic-entry-copy"><b class="relic-entry-name">${esc(r.name)}</b><span class="relic-rarity ${r.rarity}">${rarity[r.rarity]}</span><p class="relic-entry-text">${esc(r.text)}</p>${r.when?`<p class="relic-entry-when">${esc(r.when)}</p>`:''}${counters.map(c=>`<p class="relic-entry-count">${esc(c)}</p>`).join('')}</div></li>`;}).join('')}</ul>`;
}
export function relicGrid(h:HeroSave,run:RunState,u=currentUnit(run,h)):string {
  const items=icons(h,run,u);return items?`<div class="relic-grid" aria-label="Reliquias de ${esc(h.name)}" data-relic-owner="${esc(h.owner)}">${items}</div>`:'<div class="dim sm">Todavía no tiene reliquias.</div>';
}
const scrollMemory=new Map<string,number>();
let observer:ResizeObserver|undefined;
/** Altura de la fila de reliquias para las capas que se colocan debajo (avisos, cartela y cámara del mapa). */
function setRowHeight(px:number):void {
  const prev=ui.root.style.getPropertyValue('--relic-row-h');
  ui.root.style.setProperty('--relic-row-h',`${px}px`);
  if(prev!==`${px}px`)announceHudLayout();
}
export function mountRelicBar(run:RunState):void {
  observer?.disconnect();
  ui.root.querySelectorAll('.relic-bar').forEach(el=>el.remove());
  const h=mine(run);
  // ART.GLOBAL.02: sin reliquias la fila desaparece por completo y no reserva espacio.
  if(run.arena||!h||h.relicV!==1||!h.relics.some(id=>RELIC_CATALOG[id])){setRowHeight(0);return;}
  const parent=ui.root.querySelector('.rs-header')??ui.root.querySelector('.narrative-hud')??ui.root.querySelector('.combat-notices')??ui.root.querySelector(':scope > .bar');if(!parent){setRowHeight(0);return;}
  const location=ui.root.querySelector<HTMLElement>(':scope > .bar .zone, .combat-location');if(location)location.title=location.textContent?.trim()??'';
  const wrapper=document.createElement('div');wrapper.className='relic-bar';wrapper.setAttribute('aria-label','Reliquias personales');
  // ART.UI.09.1: en el combate, la misma fila con la rareza, los contadores y el estado de activación (relicTray)
  wrapper.innerHTML=`<button type="button" class="relic-arrow" aria-label="Reliquias anteriores" hidden>‹</button><div class="relic-strip">${run.phase==='combat'?relicTray(run):icons(h,run,currentUnit(run,h))}</div><button type="button" class="relic-arrow" aria-label="Más reliquias" hidden>›</button>`;
  const row=parent.parentElement===ui.root&&parent.classList.contains('bar');
  if(parent.classList.contains('combat-notices')){
    const messages=document.createElement('div');messages.className='relic-notices-copy';messages.tabIndex=0;messages.setAttribute('aria-label','Avisos del combate; desplázate para leer el texto completo');messages.append(...parent.childNodes);parent.append(messages,wrapper);
  }else if(row){
    // Fila horizontal propia, inmediatamente debajo de la banda superior: sin bandeja ni casillas vacías.
    wrapper.classList.add('relic-row');wrapper.setAttribute('role','region');
    const after=parent.nextElementSibling?.classList.contains('orn-notices')?parent.nextElementSibling:parent;
    after.after(wrapper);
  }else {const grow=parent.querySelector(':scope > .grow');if(grow)parent.insertBefore(wrapper,grow);else parent.append(wrapper);}
  const strip=wrapper.querySelector<HTMLElement>('.relic-strip')!,left=wrapper.querySelector<HTMLButtonElement>('.relic-arrow')!,right=wrapper.querySelectorAll<HTMLButtonElement>('.relic-arrow')[1]!;
  const key=`${run.code}:${h.owner}`;
  function update(){const over=strip.scrollWidth>strip.clientWidth+1;left.hidden=right.hidden=!over;left.disabled=strip.scrollLeft<1;right.disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-1;setRowHeight(row?wrapper.offsetHeight:0);}
  strip.scrollLeft=scrollMemory.get(key)??0;strip.addEventListener('scroll',()=>{scrollMemory.set(key,strip.scrollLeft);update();},{passive:true});
  wrapper.addEventListener('wheel',e=>{if(strip.scrollWidth<=strip.clientWidth+1)return;e.preventDefault();e.stopPropagation();strip.scrollLeft+=e.deltaX||e.deltaY;},{passive:false});
  left.onclick=()=>strip.scrollBy({left:-Math.max(32,strip.clientWidth*.8)});right.onclick=()=>strip.scrollBy({left:Math.max(32,strip.clientWidth*.8)});
  observer=new ResizeObserver(update);observer.observe(wrapper);update();
}


/**
 * ART.UI.09 — indicador breve de una reliquia en la bandeja del HUD de combate: contador o carga leídos del motor
 * (eliminaciones, oro, hechizos…) y estado de activación cuando la reliquia tiene un uso por turno o por combate.
 * Nunca escribe estado: el detalle completo sigue en el tooltip (`progress`).
 */
function relicBadge(r:RelicDef,h:HeroSave,u?:Unit):{count?:string;state?:'ready'|'used'} {
  const b=u?.relicBattle,p=h.relicProgress;
  const count:Record<string,number|string|undefined>={L02:u?.relicKills??p?.kills,R06:b?.combatKills,C11:b?`${b.gold}/9`:undefined,R05:b?.castNumber,R12:b?.attacks,R29:b?.spells,L18:b?.normalTurns,R25:b?.walked,C35:b?.turns,R08:b?.criticalCharge?`${b.criticalCharge}%`:undefined};
  const out:{count?:string;state?:'ready'|'used'}={};
  const n=count[r.id];if(n!==undefined&&n!==0&&n!=='')out.count=String(n);
  if(!b)return out;
  if(r.id==='C06')out.state=b.nextDamage?'ready':undefined;
  else if(r.id==='C12')out.state=b.nextCrit?'ready':undefined;
  else if(r.when?.includes('1 vez por combate'))out.state=b.combat.includes(r.id)?'used':'ready';
  else if(r.when?.includes('1 vez por turno')&&!['R25','R04','L04','L06'].includes(r.id))out.state=b.turn.includes(r.id)?'used':'ready';
  return out;
}
/** Bandeja de reliquias del HUD de combate: un marco por reliquia (rareza), contador y estado de activación. */
export function relicTray(run:RunState):string {
  const h=mine(run);
  if(run.arena||!h)return '';
  const u=currentUnit(run,h);
  return h.relics.map(id=>RELIC_CATALOG[id]).filter((r):r is RelicDef=>!!r).map(r=>{
    const k=relicBadge(r,h,u);
    return icon(r,h,run,u).replace('class="relic-icon ',`class="relic-icon h8-relic ${k.state?`is-${k.state}`:''} `).replace('</button>',`${k.count?`<b class="h8-relic-count">${esc(k.count)}</b>`:''}${k.state==='used'?'<i class="h8-relic-used" aria-hidden="true"></i>':''}</button>`);
  }).join('');
}
