import { EVOLUTIONS, evolutionsOf } from '../core/evolutions';
import { CLASSES } from '../core/classes/classes';
import type { ClassId } from '../core/state';
import { evolutionMasterCard } from '../ui/evolutionMasterCard';
import './evolutionCards.css';

const root = document.querySelector<HTMLElement>('.evo-gallery')!;
const heroes = [...new Set(Object.values(EVOLUTIONS).map(e=>e.cls))];
let cls = heroes[0]!, count = 3;
let selection: ReturnType<typeof evolutionMasterCard>[] = [];
const nav = document.createElement('nav'); nav.setAttribute('aria-label','Héroes'); root.append(nav);
const header = document.createElement('header'); header.innerHTML='<h1>Despertar del poder</h1><p></p>'; root.append(header);
const grid = document.createElement('div'); grid.className='evolutionchoices'; root.append(grid);
const controls = document.createElement('aside'); root.append(controls);
function render() {
  header.querySelector('p')!.textContent=`Elige una evolución para tu ${CLASSES[cls as ClassId].name}.`;
  grid.dataset.evolutionCount=String(count);
  grid.replaceChildren();
  selection=[];
  for (const e of evolutionsOf(cls).slice(0,count)) {
    const view=evolutionMasterCard(e,'normal',true,()=>view.setState('acquired'));
    selection.push(view);
    grid.append(view.element);
  }
  for (const el of nav.querySelectorAll<HTMLButtonElement>('button')) el.setAttribute('aria-pressed',String(el.dataset.cls===cls));
}
for (const id of heroes) {
  const b=document.createElement('button'); b.dataset.cls=id; b.textContent=CLASSES[id as ClassId].name.split(' ')[0]!;
  b.title=CLASSES[id as ClassId].name;
  b.onclick=()=>{cls=id;count=3;render();}; nav.append(b);
}
for (const [label,action] of [['Revelar de nuevo',()=>render()],['Tres opciones',()=>{count=3;render();}],['Dos opciones',()=>{count=2;render();}],['Una opción (muestra)',()=>{count=1;render();}],['Mostrar selección',()=>{selection[0]?.setState('selected');}]] as const) {
  const b=document.createElement('button'); b.textContent=label;b.onclick=action;controls.append(b);
}
render();
