/** Revisión aislada: las muestras no son recompensas y no escriben ningún guardado. */
import { RUNE2_LIST, RUNES2, type Rune2Def } from '../core/runes2';
import { REDESIGNS } from '../core/classes/redesign';
import { SPELLS } from '../core/classes/spells';
import { runeMasterCard, type RuneCardContext } from '../ui/runeMasterCard';
import './runeCards.css';

const root = document.querySelector<HTMLElement>('#rune-gallery')!;
root.innerHTML = '<header><p>RUNAS DEL ABISMO · ARCHIVO ARTÍSTICO · ART.UI.08.3</p><h1>Recompensa rúnica</h1><p>Comparación visual y catálogo de las 90 runas originales</p></header><nav aria-label="Vistas"></nav><p class="rg-note" role="status"></p><section class="rg-grid"></section>';
const nav=root.querySelector('nav')!, grid=root.querySelector<HTMLElement>('.rg-grid')!, note=root.querySelector<HTMLElement>('.rg-note')!;
const concept = ['r2_p_perforante','r2_p_tactica','r2_p_trifusion'].map(id=>RUNES2[id]!);
const skills = [...REDESIGNS.pistolero!.start,...REDESIGNS.pistolero!.learnable].map(id=>({id,def:SPELLS[id]!,cls:'pistolero'}));
type Sample = { rune:Rune2Def; ctx?:RuneCardContext };
const samples = (rs: Rune2Def[]): Sample[] => rs.map(rune=>({rune}));
const tabs = [
  {id:'rareza',label:'Tres rarezas',note:'Referencia conceptual · las tres rarezas son una comparación, no una oferta generada.',items:concept.map(rune=>({rune,ctx:{skills}}))},
  {id:'catalogo',label:'Las 90 runas',note:'Catálogo íntegro por ID. Los efectos de cartas fuera de pantalla se pausan.',items:samples(RUNE2_LIST)},
  {id:'exclusivas',label:'Exclusivas',note:'Las ocho clases, sus habilidades e iconos originales.',items:samples(RUNE2_LIST.filter(r=>r.category==='exclusive'))},
  {id:'universales',label:'Universales y especializadas',note:'Requisitos funcionales del catálogo, sin inferir compatibilidad por nombres.',items:samples(RUNE2_LIST.filter(r=>r.category!=='exclusive'))},
  {id:'largas',label:'Textos largos',note:'Descripciones extensas íntegras.',items:samples([...RUNE2_LIST].sort((a,b)=>b.text.length-a.text.length).slice(0,6))},
  {id:'estados',label:'Estados y ranuras',note:'Normal, seleccionado, incompatibilidad, ranura ocupada y ya engarzada. Las muestras solo alteran la vista.',items:[
    {rune:concept[0]!,ctx:{skills}},
    {rune:concept[1]!,ctx:{skills,state:'selected' as const}},
    {rune:concept[2]!,ctx:{skills:skills.filter(s=>s.id!=='p2_fusion')}},
    {rune:concept[1]!,ctx:{skills:skills.map(s=>s.id==='p2_recarga'?{...s,slots:{tf:'r2_p_pura'}}:s)}},
    {rune:concept[1]!,ctx:{skills:skills.map(s=>s.id==='p2_recarga'?{...s,slots:{tf:'r2_p_tactica'}}:s)}},
  ]},
];
let active=tabs[0]!;
function show(tab:typeof tabs[number]) {
  active=tab; grid.replaceChildren(); note.textContent=tab.note;
  for(const btn of nav.querySelectorAll<HTMLButtonElement>('button[data-tab]')) btn.setAttribute('aria-pressed',String(btn.dataset.tab===tab.id));
  for(const {rune,ctx} of tab.items) {
    let selected=ctx?.state==='selected';
    const view=runeMasterCard(rune,{...ctx,reveal:tab.id==='rareza'||tab.id==='estados'},()=>{
      selected=!selected; view.setState(selected?'selected':'normal');
    });
    grid.append(view.element);
  }
}
for(const tab of tabs) {
  const btn=document.createElement('button'); btn.dataset.tab=tab.id; btn.textContent=tab.label; btn.addEventListener('click',()=>show(tab)); nav.append(btn);
}
const restart=document.createElement('button'); restart.textContent='Repetir revelación'; restart.addEventListener('click',()=>show(active)); nav.append(restart);
show(active);
