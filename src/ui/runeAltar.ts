/** ART.RUN.02: altar ornamental. Los destinos y motivos proceden de runeRewardChoice. */
import { RUNES2, skillRuneIds } from '../core/runes2';
import { spellTip } from './icons';
import { spellIconUrl } from './spellicons';
import { rune2Tip } from './runes2';
import type { RuneTarget } from './runeMasterCard';
import './runeAltar.css';

const asset = (path: string) => import.meta.env.BASE_URL + path;
function node<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, value?:string):HTMLElementTagNameMap[K]{const n=document.createElement(tag);n.className=cls;if(value!==undefined)n.textContent=value;return n;}

export function runeAltar(targets: readonly RuneTarget[], selected: string, key: string): HTMLElement {
  const list=node('section','rune-altar-targets');list.setAttribute('aria-label','Hechizos de destino');
  for(const target of targets){
    const item=node('article','rune-altar-target');const on=target.id===selected&&!target.problem;
    item.dataset.state=target.problem?'blocked':on?'selected':'compatible';
    const button=node('button','rune-altar-medallion');button.type='button';button.dataset.act='r2target';button.dataset.id=target.id;button.dataset.offer=key;
    button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-disabled',String(!!target.problem));button.setAttribute('aria-label',`${target.def.name}: ${target.problem??(on?'Seleccionado':'Compatible')}`);button.dataset.tip=spellTip(target.def);
    const icon=node('img','rune-altar-spell');icon.src=spellIconUrl(target.def);icon.alt='';button.append(icon);
    const name=node('h3','rune-altar-name',target.def.name),status=node('p','rune-altar-status',target.problem??(on?'Seleccionado':'Compatible'));
    const runes=node('div','rune-altar-runes');const defs=skillRuneIds(target.slots).flatMap(id=>RUNES2[id]?[RUNES2[id]!]:[]);
    runes.setAttribute('aria-label',`${defs.length} runas engarzadas`);
    for(const rune of defs){const img=node('img','rune-altar-rune');img.src=asset(`icons/runes2/${rune.id}.png`);img.alt=rune.name;img.tabIndex=0;img.dataset.tip=rune2Tip(rune);runes.append(img);}
    item.append(button,name,status,runes);list.append(item);
  }
  return list;
}
