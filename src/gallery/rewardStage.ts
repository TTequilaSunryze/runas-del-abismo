/** Propuesta aislada: datos de catálogo y estados de muestra, nunca una expedición guardada. */
import { rewardStage } from '../ui/rewardStage';
import { masterCard, type MasterCardData, type CardState } from '../ui/masterCard';
import { spellMasterData } from '../ui/spellMasterCard';
import { runeMasterCard } from '../ui/runeMasterCard';
import { SPELLS } from '../core/classes/spells';
import { tuned } from '../core/upgrades';
import { REDESIGNS } from '../core/classes/redesign';
import { RUNES2 } from '../core/runes2';
import { EVOLUTIONS, EVOLUTIONS_PER_RUN } from '../core/evolutions';
import { RELIC_EVENTS, RELICS } from '../content/relics';
import { EMOJI_ICON, iconUrl } from '../ui/gameicons';
import './rewardStageGallery.css';

const asset = (path: string) => import.meta.env.BASE_URL + path;
const root = document.querySelector<HTMLElement>('#reward-gallery')!;
const nav = document.createElement('nav'); nav.className = 'rs-gallery-nav'; nav.setAttribute('aria-label','Escenarios de revisión');
const canvas = document.createElement('div'); canvas.className = 'rs-gallery-canvas'; root.append(nav, canvas);
const compact = () => window.innerHeight <= 780;
const skills = REDESIGNS.pistolero!.start.map(id => ({ id, def: SPELLS[id]!, cls: 'pistolero' }));

const cases = [
  { id:'hechizos', label:'Hechizos (3)', title:'Recompensa de hechizos', subtitle:'Victoria · Pistolero Arcano · Aprende o mejora', count:3 },
  { id:'hechizo1', label:'Hechizo (1)', title:'Recompensa de hechizos', subtitle:'Victoria · Una opción elegible', count:1 },
  { id:'hechizo2', label:'Hechizos (2)', title:'Recompensa de hechizos', subtitle:'Victoria · Dos opciones elegibles', count:2 },
  { id:'largos', label:'Textos largos', title:'Recompensa de hechizos', subtitle:'Prueba de presión de catálogo · No es una oferta real', count:3 },
  { id:'runas', label:'Runas (3)', title:'Recompensa rúnica', subtitle:'Élite · Engarza una de las runas', count:3 },
  { id:'evoluciones', label:'Evoluciones (2)', title:'Evolución del Arquero', subtitle:'Recompensa de jefe · 1 de 2 evoluciones adquiridas', count:2 },
  { id:'reliquia', label:'Reliquia (1)', title:'Reliquia personal', subtitle:'Vista histórica de una recompensa individual', count:1 },
  { id:'voto', label:'Votación (3)', title:'El relicario del Prior', subtitle:'Reliquia colectiva · El grupo vota una de tres opciones', count:3 },
  { id:'botin', label:'Botín (0)', title:'Victoria', subtitle:'Combate · Recompensas automáticas', count:0 },
  { id:'espera', label:'Cooperativo', title:'Recompensas elegidas', subtitle:'Victoria · Esperando al grupo', count:0 },
] as const;
type Scenario = typeof cases[number];
let current: Scenario = cases[0];

function showSummary() {
  const dialog = document.createElement('dialog'); dialog.className = 'mc-detail-dialog';
  const copy = document.createElement('div'); copy.className = 'mc-detail-sheet';
  const title = document.createElement('h2'); title.textContent = 'Resumen del combate';
  const p = document.createElement('p'); p.textContent = 'Muestra ilustrativa: oro y consumibles ya recibidos. 5 rondas, 126 de daño. Ninguna acción concede botín aquí.';
  copy.append(title,p);
  const close = document.createElement('button'); close.className = 'mc-inspect'; close.textContent = 'Cerrar resumen'; close.onclick = () => dialog.close();
  dialog.append(copy,close); dialog.addEventListener('close',()=>dialog.remove(),{once:true}); document.body.append(dialog); dialog.showModal(); close.focus();
}
function render(s: Scenario) {
  current = s;
  for (const tab of nav.querySelectorAll('button')) tab.setAttribute('aria-pressed',String(tab.dataset.scenario===s.id));
  const cards: {element:HTMLElement;setState:(state:CardState)=>void}[] = [];
  let selected = -1;
  const select = (index: number, name: string) => {
    selected = selected === index ? -1 : index;
    cards.forEach((card,i)=>card.setState(i===selected?'selected':'normal'));
    stage.setStatus(selected < 0 ? 'Elige una opción. Muestra sin efectos.' : `${name} · ${s.id==='voto'?'Voto registrado (muestra)':'Elección registrada (muestra)'}`);
  };
  const append = (data: MasterCardData) => {
    const index = cards.length;
    cards.push(masterCard(data, 'normal', ()=>select(index,data.name)));
  };
  if (s.id==='hechizos'||s.id==='hechizo1'||s.id==='hechizo2'||s.id==='largos') {
    const ids=s.id==='largos'?Object.values(REDESIGNS).flatMap(c=>[...c.start,...c.learnable]).sort((a,b)=>SPELLS[b]!.text.length-SPELLS[a]!.text.length).slice(0,3):['p2_paso','p2_ultima','p2_fusion'].slice(0,s.count);
    for (const id of ids) {
      const upgrade = id==='p2_fusion';
      const def = upgrade ? tuned(SPELLS[id]!, {ups:['efi']}) : SPELLS[id]!;
      append(spellMasterData(def,{role:upgrade?'Mejora':'Avanzado',upgrades:upgrade?1:0,density:compact()?'compact':undefined,actionLabel:upgrade?'Mejorar':'Aprender',notes:upgrade?['Eficiente · PA 3 → 2']:undefined}));
    }
  } else if(s.id==='runas') {
    for(const id of ['r2_p_perforante','r2_p_residual','r2_p_pura']) {
      const r=RUNES2[id]!; const index=cards.length;
      cards.push(runeMasterCard(r,{skills,state:'normal',reveal:false},()=>select(index,r.name)));
    }
  } else if(s.id==='evoluciones') {
    for(const id of ['r2_geometria','r2_horizonte_evo']) {
      const e=EVOLUTIONS[id]!;
      append({id,name:e.name,variant:'evolution',category:'Evolución · Arquero',art:asset(`ui/evoluciones/${id}.png`),artNative:96,description:e.text,detail:`No ocupa engarces · 1/${EVOLUTIONS_PER_RUN} adquiridas`,actionLabel:'Evolucionar'});
    }
  } else if(s.id==='reliquia') {
    const r=RELICS.reloj!;
    append({id:r.id,name:r.name,variant:'relic',category:'Reliquia personal',art:iconUrl(EMOJI_ICON[r.icon]!),artNative:64,description:r.text,actionLabel:'Elegir'});
  } else if(s.id==='voto') {
    const event=RELIC_EVENTS[0]!;
    // Los motivos no tienen arte aprobado individual: pictogramas de las estadísticas, no ilustraciones inventadas.
    for(const [index,o] of event.options.entries()) append({id:`${event.id}:${index}`,name:o.label,variant:'relic',category:'Reliquia de grupo',art:iconUrl(['corazon','espada','reloj'][index]!),artNative:64,description:o.hint,detail:'Votación colectiva · afecta a todo el grupo',actionLabel:'Votar'});
  }
  let display: HTMLElement[] = cards.map(c=>c.element);
  if (!cards.length) {
    const empty=document.createElement('section'); empty.className='rs-empty';
    const img=document.createElement('img'); img.src=iconUrl(s.id==='espera'?'grupo':'oro'); img.alt='';
    const h=document.createElement('h2'); h.textContent=s.id==='espera'?'Tu recompensa está resuelta':'Botín recibido';
    const p=document.createElement('p'); p.textContent=s.id==='espera'?'Tú: listo · Aliado: eligiendo una runa. El anfitrión podrá continuar al resolverse las elecciones.':'El oro y el consumible están en tu inventario. No es necesario reclamarlos.';
    empty.append(img,h,p); display=[empty];
  }
  const summary = s.id==='evoluciones'||s.id==='reliquia'||s.id==='voto' ? [] : [
    {label:'Oro',value:'+48',icon:iconUrl('oro')}, {label:'Poción',value:'+1',icon:iconUrl('c_vida')}, {label:'Rondas',value:'5',icon:iconUrl('reloj')},
  ];
  const stage = rewardStage({title:s.title,subtitle:s.subtitle,summary,cards:display,inspect:summary.length?showSummary:undefined,
    status:s.count?`${s.count} ${s.count===1?'opción disponible':'opciones disponibles'} · Muestra sin efectos`:'Sin elecciones personales pendientes',
    action:s.id==='botin'?{label:'Continuar',onPress:()=>render(cases.find(c=>c.id==='espera')!)}:s.id==='runas'?{label:'Rechazar · muestra',onPress:()=>stage.setStatus('Rechazo simulado · ninguna recompensa real cambia.')}:undefined,
  });
  canvas.replaceChildren(stage.element);
}
for(const s of cases) {
  const b=document.createElement('button'); b.type='button'; b.className='rs-gallery-tab'; b.dataset.scenario=s.id; b.textContent=s.label; b.onclick=()=>render(s); nav.append(b);
}
const initial=cases.find(s=>s.id===new URLSearchParams(location.search).get('vista'))??cases[0]; render(initial);
window.addEventListener('resize',()=>render(current));
