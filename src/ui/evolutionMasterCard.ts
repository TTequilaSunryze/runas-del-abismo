/** Presentación ceremonial: usa el catálogo y el arte ya utilizados por el juego. */
import type { EvolutionDef } from '../core/evolutions';
import type { RunState } from '../game/run';
import type { Session } from '../game/session';
import { masterCard, type CardState } from './masterCard';
import { rarityFx } from './rarityFx';
import './evolutionMasterCard.css';

export const EVOLUTION_ART: Record<string, string> = {
  a2_nucleo:'icons/arquitecto2/sobrecarga', a2_viviente:'icons/arquitecto2/bastion', a2_imposible:'icons/arquitecto2/prisma',
  t2_colisionadora:'icons/tejedora2/colapso', t2_gravitacional:'icons/tejedora2/singularidad', t2_orbital:'icons/tejedora2/orbita',
  k2_segunda:'icons/carcelero2/vital', k2_puertas:'icons/carcelero2/protectora', k2_rey:'icons/carcelero2/juicio',
  r2_horizonte_evo:'ui/evoluciones/r2_horizonte_evo', r2_geometria:'ui/evoluciones/r2_geometria', r2_cazador:'ui/evoluciones/r2_cazador',
  z2_resonante:'icons/zorro2/transmutacion', z2_contagio:'icons/zorro2/maldicion', z2_eclipse_evo:'icons/zorro2/eclipse',
  b2_hambre:'icons/barbaro2/mandibula', b2_cazador:'icons/barbaro2/embestida', b2_titan:'icons/barbaro2/torso',
  s2_muerte:'icons/acechador2/sentencia', s2_ejercito:'icons/acechador2/errante', s2_eclipse:'icons/acechador2/ocaso',
  p2_polvora:'icons/pistolero2/fusion', p2_fantasma:'icons/pistolero2/fantasma', p2_imposible:'icons/pistolero2/tambor',
};
export function evolutionMasterCard(e: EvolutionDef, state: CardState = 'normal', reveal = true, onSelect: () => void = () => {}) {
  const view = masterCard({id:e.id,variant:'evolution',name:e.name,category:'Evolución',
    art:`${import.meta.env.BASE_URL}${EVOLUTION_ART[e.id]}.png`,artNative:192,
    description:e.text,detail:'Toda la expedición',actionLabel:'Evolucionar'},state,onSelect);
  view.element.dataset.evolutionPresentation='true';
  rarityFx(view.element,view.element.querySelector<HTMLElement>('.mc-art')!,'evolution',reveal);
  const setState = (next: CardState) => {
    view.setState(next);
    view.element.querySelector<HTMLElement>('.mc-state')!.hidden = next === 'normal';
    view.element.toggleAttribute('data-fx-acquire',next === 'acquired');
  };
  setState(state);
  return {...view,setState};
}

// La confirmación visual solo aparece tras observar la elección en el estado del anfitrión.
let pending: {session: Session; id: string; clone: HTMLElement; rect: DOMRect} | undefined;
export function requestEvolution(session: Session | null, index: number, button: HTMLElement): void {
  if (!session?.run || pending?.session === session) return;
  const hero = session.run.heroes.find(h=>h.owner===session.myId);
  const id = hero?.evoOffer?.[index];
  const card = button.closest<HTMLElement>('.master-card');
  if (!id || !card) return;
  const request = {session,id,clone:card.cloneNode(true) as HTMLElement,rect:card.getBoundingClientRect()};
  pending = request;
  session.act({a:'evolve',idx:index});
  setTimeout(()=>{if(pending===request) pending=undefined;},1800);
}
export function reconcileEvolution(run: RunState, session: Session | null): void {
  if (!pending || pending.session!==session) return;
  if (!run.heroes.find(h=>h.owner===session?.myId)?.evolutions?.includes(pending.id)) return;
  const {clone,rect}=pending; pending=undefined;
  clone.dataset.fxAcquire='true'; clone.dataset.state='acquired'; clone.dataset.fxVisible='true';
  clone.classList.add('evolution-acquired-fx'); clone.setAttribute('aria-hidden','true'); clone.inert=true;
  const status=clone.querySelector<HTMLElement>('.mc-state')!; status.hidden=false; status.textContent='Adquirida';
  clone.querySelector<HTMLElement>('.mc-action')!.textContent='Adquirida';
  Object.assign(clone.style,{left:`${rect.left}px`,top:`${rect.top}px`,width:`${rect.width}px`,height:`${rect.height}px`,minHeight:`${rect.height}px`,maxHeight:`${rect.height}px`});
  document.body.append(clone);
  setTimeout(()=>clone.remove(),matchMedia('(prefers-reduced-motion: reduce)').matches?150:700);
}
