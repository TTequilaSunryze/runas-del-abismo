/** Adaptador de la Cámara de recompensas al RunState. Sólo presentación; las acciones siguen delegadas a app.ts. */
import { rewardStage } from './rewardStage';
import { masterCard } from './masterCard';
import { advanceBar, itemHtml, modernRewardKind, swapPanel } from './panels';
import { runeOfferRow2, runeRewardChoice, rewardSkills } from './runes2';
import { runeOrnamentalCard } from './runeMasterCard';
import { runeAltar } from './runeAltar';
import { EVOLUTIONS_PER_RUN } from '../core/evolutions';
import { CLASSES } from '../core/classes/classes';
import { RELIC_EVENTS } from '../content/relics';
import { RELIC_CATALOG } from '../core/relicCatalog';
import { relicOfferKey } from '../game/relicLoot';
import { offerKey2 } from '../game/runes2Loot';
import { eventDef, initialRunePending, pendingOf, type RunState } from '../game/run';
import { mine, ui } from './ctx';
import { iconUrl } from './gameicons';
import { sfx } from '../audio/sfx';
import type { Session } from '../game/session';

/** Sólo bloqueo visual transitorio; el motor conserva su clave de oferta y validación. */
const pendingRelicSelection=new WeakMap<Session,{key:string,id:string}>();

const asset = (path: string) => import.meta.env.BASE_URL + path;
function node<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, value?: string): HTMLElementTagNameMap[K] {
  const el=document.createElement(tag); el.className=cls;
  if(value!==undefined) el.textContent=value;
  return el;
}
function markup(html: string): HTMLElement { const el=node('div','rs-existing'); el.innerHTML=html; return el; }
function control(label: string, act: string, primary=false, id?: string): HTMLButtonElement {
  const b=node('button',`rs-button${primary?' rs-primary':''}`,label); b.type='button'; b.dataset.act=act;
  if(id!==undefined)b.dataset.id=id;
  return b;
}
function bindCard(data: Parameters<typeof masterCard>[0], act: string, id: string, state: Parameters<typeof masterCard>[1]='normal') {
  const card=masterCard(data,state,()=>{}).element;
  const button=card.querySelector<HTMLButtonElement>('.mc-action')!;
  button.dataset.act=act; button.dataset.id=id;
  if(state==='locked'||state==='unavailable')button.disabled=true;
  if(act==='vote'&&state==='selected'){button.textContent='Voto emitido';button.setAttribute('aria-label',`Voto emitido: ${data.name}`);}
  return card;
}
function empty(title: string, text: string, icon: string) {
  const el=node('section','rs-empty'); const image=node('img',''); image.src=iconUrl(icon); image.alt='';
  el.append(image,node('h2','',title),node('p','',text)); return el;
}
function showDetails(title:string,sheet:HTMLElement,closeLabel:string,ornamental=false) {
  const focus=document.activeElement;
  // ART.GLOBAL.03: el resumen del combate usa el marco maestro C05, el botón C02 y el desplazamiento C07.
  const dialog=node('dialog',`mc-detail-dialog${ornamental?' orn-report-dialog orn-frame':''}`); dialog.setAttribute('aria-label',title);
  if(ornamental)sheet.classList.add('orn-scroll');
  const close=node('button',`mc-inspect${ornamental?' orn-btn':''}`,closeLabel); close.type='button'; close.onclick=()=>dialog.close();
  dialog.append(sheet,close); dialog.addEventListener('close',()=>{dialog.remove();if(focus instanceof HTMLElement && focus.isConnected)focus.focus();},{once:true});
  dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});
  document.body.append(dialog);dialog.showModal();close.focus();
}
function storyDetails(title:string,text:string) {
  const sheet=node('section','mc-detail-sheet');sheet.append(node('h2','mc-detail-title',title),node('p','mc-story-text',text));
  showDetails(title,sheet,'Cerrar relato');
}
/** Fila C06 del resumen: etiqueta y valor (mismos datos que el informe del motor, sin recalcular nada). */
function reportRow(label:string,value:string,cls=''):HTMLElement {
  const row=node('li',`orn-row orn-report-row${cls?` ${cls}`:''}`); row.append(node('span','orn-report-label',label),node('b','orn-report-value',value)); return row;
}
function reportDetails(run:RunState) {
  const r=run.report; if(!r)return;
  const h=mine(run);
  const sheet=node('section','mc-detail-sheet orn-report-sheet'); sheet.append(node('h2','mc-detail-title',r.title??'Resumen del combate'));
  if(r.outro) sheet.append(node('p','mc-story-text',r.outro));
  const stats=node('ul','orn-report-list');
  stats.append(reportRow('Rondas',String(r.turns)),reportRow('Oro del combate',`${r.gold} para cada héroe`));
  sheet.append(stats);
  const ownLoot=r.loot.filter(l=>!h||l.owner===h.owner), ownItems=r.items.filter(i=>!h||i.owner===h.owner);
  if(ownLoot.length||ownItems.length){
    sheet.append(node('h3','orn-report-heading','Botín'));
    const loot=node('ul','orn-report-list');
    for(const entry of ownLoot) loot.append(reportRow(entry.name,entry.text));
    for(const entry of ownItems) { const li=node('li','orn-row orn-report-row orn-report-item'); li.innerHTML=itemHtml(entry.item,true); loot.append(li); }
    sheet.append(loot);
  }
  sheet.append(node('h3','orn-report-heading',`Daño del grupo · ${r.damage.reduce((sum,hero)=>sum+hero.dmg,0)}`));
  const damage=node('ul','orn-report-list');
  for(const hero of r.damage)damage.append(reportRow(hero.name,`${hero.dmg} de daño`));
  sheet.append(damage);
  showDetails('Resumen del combate',sheet,'Cerrar resumen',true);
}

/** Los símbolos de las estadísticas son los pictogramas existentes, no ilustraciones de las reliquias. */
const RELIC_ICONS: Record<string,readonly string[]>={reliquia_0:['corazon','espada','reloj'],reliquia_1:['escudo','espada','badge_pa'],reliquia_2:['fuego','reloj','corazon']};

export function mountRewardChamber(run:RunState):void {
  if(run.arena||run.phase==='combat'||run.phase==='lost'||ui.got)return;
  const h=mine(run);
  const postCombat=run.phase==='map'&&!!run.report&&run.report.stamp===run.stamp;
  const report=postCombat?run.report:null;
  const kind=run.phase==='won'?undefined:modernRewardKind(run);
  const relic=run.phase==='event'&&!run.event?.result?RELIC_EVENTS.find(e=>e.id===run.event?.id):undefined;
  const ownLoot=report?.loot.filter(l=>!h||l.owner===h.owner)??[];
  const consumables=ownLoot.filter(l=>l.text==='Consumible de combate').length;
  const summary=report?[{label:'Oro',value:`+${report.gold}`,icon:iconUrl('oro')}, consumables?{label:'Consumibles',value:`+${consumables}`,icon:iconUrl('c_vida')}:{label:'Hallazgos',value:String(ownLoot.length+report.items.filter(i=>!h||i.owner===h.owner).length),icon:iconUrl('mochila')},{label:'Rondas',value:String(report.turns),icon:iconUrl('reloj')}]:[];
  let title='',subtitle='',status='';
  let cards:HTMLElement[]=[], footerControls:HTMLElement[]=[];
  const pending=h?pendingOf(run,h):[];
  const ownStash=!!h&&(run.stash??[]).some(it=>!it.owner||it.owner===h.owner);
  const groupStatus=()=>run.heroes.filter(x=>x.owner!==h?.owner).map(x=>`${x.name}: ${pendingOf(run,x).length?'eligiendo':'elección resuelta'}`).join(' · ');
  const origin=run.room?.kind==='shrine'?'Santuario':run.room?.kind==='blessing'?'Sala de recompensas':run.phase==='event'?(eventDef(run)?.title??'Acontecimiento'):postCombat?report?.kind==='boss'?'Jefe':report?.kind==='elite'?'Élite':'Victoria':'Expedición';
  if(kind==='relic'&&h){
    const o=h.relicOffers![0]!,key=relicOfferKey(o,h.relicOffers!.length);
    title='Reliquia personal';subtitle=({start:'Inicio de expedición',elite:'Recompensa de élite',boss:'Recompensa de jefe',event:'Acontecimiento',chest:'Tesoro'} as const)[o.source];
    const session=ui.session;
    const stored=session&&pendingRelicSelection.get(session);
    if(session&&stored&&stored.key!==key)pendingRelicSelection.delete(session);
    const active=stored?.key===key?stored:undefined;
    const views:ReturnType<typeof masterCard>[]=[];
    cards=o.ids.flatMap(id=>{
      const r=RELIC_CATALOG[id];if(!r)return [];
      const alreadyOwned=h.relics.includes(id);
      const disconnected=!ui.session?.t.connected()||!ui.session.hostPresent();
      const state=alreadyOwned?'acquired':active?active.id===id?'selected':'unavailable':disconnected?'unavailable':'normal';
      const view=masterCard({id:r.id,name:r.name,variant:'relic',presentation:'ornamental',rarity:r.rarity,category:{common:'Común',rare:'Rara',legendary:'Legendaria'}[r.rarity],art:asset(r.art),artNative:64,description:r.text,...(r.when?{conditions:[r.when]}:{}),actionLabel:'Elegir',stateReason:alreadyOwned?'Ya posees esta reliquia':disconnected?'Esperando al anfitrión':undefined},state,chosen=>{
        if(!session||ui.session!==session||pendingRelicSelection.has(session)||!session.t.connected()||!session.hostPresent())return;
        const selection={key,id:chosen};pendingRelicSelection.set(session,selection);sfx.click();view.setState('selected');
        for(const other of views)if(other!==view&&other.element.dataset.state==='normal')other.setState('unavailable');
        for(const b of footerControls)if(b instanceof HTMLButtonElement)b.disabled=true;
        const submit=()=>{
          // Un redibujado cooperativo no debe cancelar una elección válida. La autoridad sigue en Session/relicAction.
          const current=session.run&&mine(session.run),offer=current?.relicOffers?.[0];
          if(ui.session!==session||!offer||relicOfferKey(offer,current!.relicOffers!.length)!==key){if(pendingRelicSelection.get(session)===selection)pendingRelicSelection.delete(session);return;}
          session.act({a:'relic',op:'take',key,id:chosen});
          // Una respuesta remota perdida permite reintentar la misma clave, nunca duplicar una obtención.
          window.setTimeout(()=>{if(pendingRelicSelection.get(session)!==selection)return;pendingRelicSelection.delete(session);if(view.element.isConnected){for(const item of views)if(item.element.dataset.state==='selected'||item.element.dataset.state==='unavailable')item.setState('normal');for(const b of footerControls)if(b instanceof HTMLButtonElement)b.disabled=false;}else if(ui.session===session)ui.rerender();},2200);
        };
        if(matchMedia('(prefers-reduced-motion: reduce)').matches)submit();else window.setTimeout(submit,280);
      });
      views.push(view);view.element.dataset.relicRarity=r.rarity;return [view.element];
    });
    if(h.relics.includes('R39')&&h.relicProgress?.relicRerollZone!==run.zone){const b=control('Renovar oferta','relicreroll',false,key);b.disabled=!!active;footerControls.push(b);}
    status=groupStatus()||'La reliquia te acompañará durante toda la expedición.';
    if(o.exhausted.length)status+=' Catálogo de rareza agotado: no se ha sustituido esa opción.';
  }else if(kind==='rune'&&h){
    const source=markup(runeOfferRow2(run,false));
    const section=source.querySelector<HTMLElement>('.r2artoffer'); if(!section)return;
    title=section.querySelector('h2')?.textContent??'Recompensa rúnica'; subtitle=section.querySelector('header p')?.textContent??origin;
    const choices=section.querySelector<HTMLElement>('.r2choices');
    const footer=section.querySelector('footer');
    if(footer)for(const button of footer.querySelectorAll<HTMLButtonElement>('button')){button.classList.add('rs-button');footerControls.push(button);}
    if(choices)cards=Array.from(choices.children) as HTMLElement[];
    else {
      const choice=runeRewardChoice(run,ui.r2pick);
      const targets=section.querySelector<HTMLElement>('.r2compact-targets');
      if(choice&&targets){cards=[runeOrnamentalCard(choice.rune,{skills:rewardSkills(h)}).element,runeAltar(choice.targets,ui.r2target,choice.key)];}
      else {section.querySelector('header')?.remove();footer?.remove();cards=[section];}
    }
    if(choices&&h.relicV===1&&h.relics.includes('C49')&&h.runeOffers![0]!.src!=='shop'&&h.relicProgress?.runeRerollZone!==run.zone)footerControls.push(control('Renovar oferta','runereroll',false,offerKey2(h.runeOffers![0]!,h.runeOffers!.length)));
    status=status||groupStatus()||'Elige 1 runa y su habilidad. Se aplica al confirmar.';
  }else if(kind==='spell'&&h){
    title=h.bossOffer!.every(o=>o.kind==='up')?'Mejora de hechizo':h.bossOffer!.every(o=>o.kind==='spell')?'Adquisición de hechizos':'Recompensas de hechizos';subtitle=`${origin} · ${CLASSES[h.cls].name}`;
    const swap=ui.swapPick>=0?swapPanel(h):'';
    if(swap){
      title='Sustituir habilidad';const panel=markup(swap);const cancel=panel.querySelector<HTMLButtonElement>('[data-act=swapcancel]');
      if(cancel){cancel.classList.add('rs-button');footerControls.push(cancel);}
      cards=[panel];status='Revisa qué mejoras y runas se pierden antes de confirmar.';
    }
    else{
      cards=h.bossOffer!.map((_,i)=>{const el=node('div','');el.dataset.masterSpellOption=String(i);return el;});
      status=groupStatus()||`Elige 1 de ${h.bossOffer!.length}.`;
    }
  }else if(kind==='evolution'&&h){
    title=`Evolución de ${CLASSES[h.cls].name}`;subtitle=`${origin} · ${(h.evolutions??[]).length}/${EVOLUTIONS_PER_RUN} adquiridas`;
    cards=h.evoOffer!.map((_,i)=>{const el=node('div','');el.dataset.masterEvolutionOption=String(i);return el;});
    status=groupStatus()||'Elige 1 evolución. Dura toda la expedición y no ocupa engarces.';
  }else if(relic){
    title=relic.title;subtitle='Reliquia del grupo · Votad 1 de 3';
    const votes=run.event!.votes;
    cards=relic.options.map((o,i)=>{
      const voters=run.heroes.filter(x=>votes[x.owner]===i).map(x=>x.name);
      const icon=RELIC_ICONS[relic.id]?.[i]??'vitrina';
      return bindCard({id:`${relic.id}:${i}`,name:o.label,variant:'relic',category:'Reliquia de grupo',art:icon==='badge_pa'?asset('ui/recompensas-hechizos/badge-pa.png'):iconUrl(icon),artNative:64,description:o.hint,detail:`${voters.length?voters.join(', '):'Sin votos'} · Afecta a todo el grupo`,actionLabel:'Votar'},'vote',String(i),!h?'unavailable':votes[h.owner]===i?'selected':'normal');
    });
    status='Decide la mayoría; en empate decide el anfitrión.';
    if(ui.session?.isHost){const b=control('Cerrar votación','resolve');b.disabled=!Object.keys(votes).length;footerControls.push(b);}
  }else if(report&&ui.reportClosed!==report.stamp){
    title='Victoria';subtitle=`${origin} · Recompensas automáticas`;
    const card=empty('Botín recibido','El oro y los objetos automáticos ya se han concedido. Las elecciones pendientes se resuelven por separado.','oro');card.classList.add('orn-frame');cards=[card];
    const go=control('Continuar','report',true);go.classList.add('orn-btn','pri');
    status='Todos los hallazgos, en el resumen.';footerControls=[go];
  }else if(!ownStash&&!pending.length&&!initialRunePending(run).some(x=>!run.coop||x.owner===ui.myId)&&(run.phase==='room'&&(run.room?.kind==='shrine'||run.room?.kind==='blessing')||run.phase==='map'&&run.zoneClear)){
    // La espera conserva el control original: sólo el anfitrión avanza cuando corresponde.
    title='Recompensas elegidas';subtitle=origin;status=groupStatus()||'Sin elecciones personales pendientes';
    cards=[empty('Tu recompensa está resuelta','El grupo puede continuar cuando termine las elecciones.','grupo')];
    const label=run.zoneClear?`Descender a la Zona ${run.zone+2} →`:run.room?.kind==='blessing'?`Adentrarse en la Zona ${run.zone+1} →`:'Continuar →';
    footerControls=[markup(advanceBar(run,label))];
  }else return;
  if(kind&&report)ui.reportClosed=report.stamp; // sólo presentación; elimina el paso redundante de informe previo.
  const story=relic?.text??(run.phase==='event'?eventDef(run)?.text:run.phase==='room'?ui.root.querySelector('.stage-text')?.textContent:undefined);
  const ornamental=(kind==='relic'||kind==='rune'||kind==='spell')&&!!h;
  const {element}=rewardStage({title,subtitle,summary,cards,status,footerControls,...(ornamental?{presentation:'ornamental',ornamentalBackground:kind==='spell'?'spell':kind==='rune'?'rune':'relic',instruction:kind==='rune'?(title==='Elegir hechizo'?'Elige el hechizo destinatario':'Elige una runa'):kind==='spell'?'Elige una carta · Clic derecho o I para consultar':'Elige una reliquia',offerIdentity:JSON.stringify([run.code,h?.owner,kind,kind==='spell'?h?.bossOffer:kind==='rune'?h?.runeOffers?.[0]:h?.relicOffers?.[0]])} as const:{}),inspect:report?()=>reportDetails(run):story?()=>storyDetails(relic?.title??origin,story):undefined,inspectLabel:report?'Ver resumen':story?'Ver relato':undefined});
  // ART.GLOBAL.03: sólo el resumen de victoria adopta C01/C02/C05; las cámaras aprobadas no cambian.
  const summaryOnly=!kind&&!relic&&!!report&&ui.reportClosed!==report.stamp&&title==='Victoria';
  if(summaryOnly){element.classList.add('rs-combat-summary','orn-frame');element.querySelector<HTMLButtonElement>('.rs-summary .rs-button')?.classList.add('orn-btn','orn-sm');}
  const overlay=node('div',`modal rs-modal${ornamental?' ornamental-modal':''}${summaryOnly?' rs-summary-modal':''}`);overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label',title);
  if(kind==='spell'){const character=control('Ver personaje','stats');character.classList.add('rs-character');element.querySelector('.rs-header')?.append(character);}
  overlay.append(element);ui.root.append(overlay);
  // El fondo no debe aceptar acciones por teclado mientras se elige una recompensa.
  for(const child of ui.root.children)if(child!==overlay && child instanceof HTMLElement)child.inert=true;
}
