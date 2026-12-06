/** Adaptador común de ART.UI.08.3. La compatibilidad es exclusivamente la del motor. */
import { SPELLS, type SpellDef } from '../core/classes/spells';
import { REDESIGNS } from '../core/classes/redesign';
import { CLASSES } from '../core/classes/classes';
import type { ClassId } from '../core/state';
import { CATEGORY_NAME, RARITY2_NAME, SLOT_NAME2, TAG_NAME, placeProblem, runeRuleProblem, type Rune2Def } from '../core/runes2';
import { masterCard, type CardState } from './masterCard';
import { spellIconUrl } from './spellicons';
import { rarityFx } from './rarityFx';
import './runeMasterCard.css';

const catalog = Object.values(REDESIGNS).flatMap(c => [...c.start, ...c.learnable].map(id => ({ id, cls: c.cls, def: SPELLS[id]! })));
type RuneSkill = { id: string; def: SpellDef; cls: string; slots?: readonly string[] };
export interface RuneCardContext { skills?: readonly RuneSkill[]; state?: CardState; reveal?: boolean }
/** Hechizo de destino de una runa y el motivo por el que no puede recibirla (null = disponible). */
export type RuneTarget = RuneSkill & { problem: string | null; available: boolean };

/**
 * Destinos de una runa con la validación del motor (placeProblem: repetidos, etiquetas tras las transformaciones,
 * choques y runas anuladas). Por defecto, solo los hechizos de su clase y habilidad; con `all`, todos.
 */
export function runeCompatibility(r: Rune2Def, skills: readonly RuneSkill[], all = false): RuneTarget[] {
  return skills.filter(s => all || !runeRuleProblem(r, s.def, s.cls)).map(s => {
    const problem = placeProblem(r, s.def, s.cls, s.slots);
    return { ...s, problem, available: !problem };
  });
}

function node<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, value?: string): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag); el.className = cls;
  if (value !== undefined) el.textContent = value;
  return el;
}

/** ART.RUN.01: datos de runa sobre el mismo perfil ornamental, sin duplicar la carta. */
export function runeOrnamentalCard(r:Rune2Def,ctx:RuneCardContext={},onSelect?:(id:string)=>void,label?:string){
  const functional=runeCompatibility(r,ctx.skills??catalog,!!ctx.skills),available=functional.filter(s=>!s.problem);
  const single=available.length===1?available[0]:undefined;
  const conditions=[`${SLOT_NAME2[r.slot]} · ${CATEGORY_NAME[r.category]}`,
    ...(r.requires?.length?['Necesita habilidad '+r.requires.map(t=>TAG_NAME[t]).join(' y ')]:[]),
    ...(r.requiresAny?.length?['Necesita habilidad '+r.requiresAny.map(t=>TAG_NAME[t]).join(' o ')]:[]),
    ...(r.excludes?.length?['No admite habilidad '+r.excludes.map(t=>TAG_NAME[t]).join(' o ')]:[]),
  ];
  if(r.category==='exclusive'&&!single){
    const known=runeCompatibility(r,catalog);
    if(known.length)conditions.push('Exclusiva de '+known.map(s=>`${s.def.name} (${CLASSES[s.cls as ClassId]?.name??s.cls})`).join(' · '));
  }
  if(ctx.skills&&single){const count=single.slots?.length??0;conditions.push(`${single.def.name} · ${count} ${count===1?'runa engarzada':'runas engarzadas'}`);}
  else if(ctx.skills&&available.length>1)conditions.push(`${available.length} hechizos compatibles`);
  const state=ctx.state??(ctx.skills&&!available.length?'locked':'normal');
  const actionLabel=ctx.skills?(available.length?'Elegir hechizo':'No disponible'):'Elegir runa';
  const result=masterCard({id:r.id,name:r.name,category:label?`${label} · ${RARITY2_NAME[r.rarity]}`:RARITY2_NAME[r.rarity],variant:`rune-${r.rarity}`,presentation:'ornamental',rarity:r.rarity,art:import.meta.env.BASE_URL+`icons/runes2/${r.id}.png`,artNative:128,description:r.text,conditions,actionLabel,stateReason:ctx.skills&&!available.length?'Sin destino':undefined,overflowHint:'Desplaza ↓'},state,onSelect);
  result.element.dataset.runePresentation='ornamental';if(!onSelect)result.element.dataset.readonly='true';return result;
}

export function runeMasterCard(r: Rune2Def, ctx: RuneCardContext = {}, onSelect?: (id: string) => void) {
  // Sin héroe (catálogo), solo cuenta lo compatible sin otras runas; con héroe, también los destinos bloqueados.
  const functional = ctx.skills ? runeCompatibility(r, ctx.skills) : runeCompatibility(r, catalog).filter(s => s.available);
  const exclusive = r.category === 'exclusive';
  const known = exclusive ? runeCompatibility(r, catalog).filter(s => s.available) : functional;
  const destinations = ctx.skills ? functional : known;
  const available = destinations.filter(s => !s.problem);
  const single = available.length === 1 ? available[0] : undefined;
  // Elegir la runa siempre abre la lista de hechizos en la misma pantalla; el engarce se confirma allí.
  const actionLabel = !ctx.skills ? 'Seleccionar' : available.length ? 'Elegir hechizo' : 'No disponible';
  const requirements = [
    ...(r.requires?.length ? ['Necesita habilidad ' + r.requires.map(t => TAG_NAME[t]).join(' y ')] : []),
    ...(r.requiresAny?.length ? ['Necesita habilidad ' + r.requiresAny.map(t => TAG_NAME[t]).join(' o ')] : []),
    ...(r.excludes?.length ? ['No admite habilidad ' + r.excludes.map(t => TAG_NAME[t]).join(' o ')] : []),
  ];
  const state = ctx.state ?? (ctx.skills && !available.length ? 'locked' : 'normal');
  const base = masterCard({
    id:r.id, name:r.name, category:RARITY2_NAME[r.rarity], variant:`rune-${r.rarity}`,
    art:import.meta.env.BASE_URL+`icons/runes2/${r.id}.png`, artNative:256, description:r.text,
    actionLabel,
  }, state, onSelect);
  const card = base.element;
  card.dataset.runePresentation = 'true';
  // Conservar exactamente el texto del catálogo: sólo se acentúan las cifras.
  const description = card.querySelector<HTMLElement>('.mc-description')!;
  description.replaceChildren();
  for (const fragment of r.text.split(/([+−-]?\d+(?:[.,]\d+)?%?)/g)) {
    description.append(/^([+−-]?\d+(?:[.,]\d+)?%?)$/.test(fragment) ? node('strong','mc-rune-value',fragment) : document.createTextNode(fragment));
  }
  const art = card.querySelector<HTMLElement>('.mc-art')!;
  const slot = node('p','mc-rune-slot',SLOT_NAME2[r.slot]);
  card.querySelector('.mc-primary')!.append(slot);
  const compat = node('section','mc-rune-compat');
  compat.append(node('p','mc-rune-compat-label',exclusive ? 'EXCLUSIVA DE' : CATEGORY_NAME[r.category].toUpperCase()+' · COMPATIBILIDAD'));
  if (requirements.length) compat.append(node('p','mc-rune-requirements',requirements.join(' · ')));
  if (exclusive || single) {
    for (const sk of exclusive ? known : [single!]) {
      const item = node('div','mc-rune-destination');
      const img = node('img','mc-rune-spell'); img.src = spellIconUrl(sk.def); img.alt = '';
      item.append(img,node('strong','mc-rune-spell-name',sk.def.name),node('small','mc-rune-class',CLASSES[sk.cls as ClassId]?.name ?? sk.cls));
      compat.append(item);
    }
  } else if (ctx.skills) {
    const list = node('div','mc-rune-targets');
    for (const sk of functional) {
      const item = node('span','mc-rune-target');
      const img = node('img','mc-rune-spell'); img.src=spellIconUrl(sk.def); img.alt='';
      item.title = sk.def.name+' · '+(sk.problem ?? 'Disponible');
      item.append(img,node('small','mc-rune-target-name',sk.def.name),node('small','mc-rune-target-status',sk.problem?'No disponible':'Disponible'));
      list.append(item);
    }
    if (functional.length) compat.append(list);
  } else {
    compat.append(node('p','mc-rune-count',`${known.length} habilidades compatibles del catálogo`));
  }
  if (ctx.skills && (exclusive || single) && destinations.length) {
    const sk = single ?? destinations[0]!;
    compat.append(node('p','mc-rune-count',sk.problem ?? 'Disponible'));
  }
  if (ctx.skills && !functional.length) compat.append(node('p','mc-rune-count','Sin habilidades compatibles'));
  card.querySelector('.mc-equipment')!.append(compat);
  if (ctx.skills) {
    const copy=card.querySelector<HTMLElement>('.mc-copy')!;
    copy.tabIndex=0; copy.setAttribute('role','region'); copy.setAttribute('aria-label',`Efecto completo de ${r.name}`);
    copy.addEventListener('keydown',e=>{
      if(copy.scrollHeight<=copy.clientHeight)return;
      const positions:Record<string,number>={Home:0,End:copy.scrollHeight,PageUp:copy.scrollTop-copy.clientHeight,PageDown:copy.scrollTop+copy.clientHeight,ArrowUp:copy.scrollTop-24,ArrowDown:copy.scrollTop+24};
      if(positions[e.key]===undefined)return;
      e.preventDefault(); e.stopPropagation(); copy.scrollTop=positions[e.key]!;
    });
  }
  function setState(next: CardState) {
    base.setState(next);
    const status = card.querySelector<HTMLElement>('.mc-state')!;
    status.hidden = (next === 'normal' || next === 'locked') && !!onSelect;
    const button = card.querySelector<HTMLButtonElement>('.mc-action');
    if (button && next === 'selected') button.textContent = 'Seleccionada';
  }
  setState(state);
  rarityFx(card,art,r.rarity,!!ctx.reveal);
  return { element:card, setState };
}
