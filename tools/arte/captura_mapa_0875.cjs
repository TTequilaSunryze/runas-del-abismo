/* ART.UI.08.7.5 — validación del despertar rúnico: motor real, partidas de prueba aisladas,
 * cámara y DOM reales. Uso: node tools/arte/captura_mapa_0875.cjs [salida] [--quick]
 * Requiere Vite en RDA_MAP_URL (por defecto http://127.0.0.1:5188/). */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const url=process.env.RDA_MAP_URL||'http://127.0.0.1:5188/';
const out=process.argv[2]&&!process.argv[2].startsWith('--')?process.argv[2]:'docs/evidencia/ART.UI.08.7.5';
const quick=process.argv.includes('--quick');
const seeds=quick?[22]:[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,22,33,42,45,47281];
const sizes=[[1920,1080],[1600,900],[1280,720]];
const TRACK_RATIO=1.10/(((225.12+159.72)/2)/225.12); // borde exterior / plataforma
const FILTERS={future:'brightness(0.05) saturate(0.7)',discarded:'brightness(0.05) saturate(0.12)',completed:'brightness(0.85)',available:'none'};
fs.mkdirSync(out,{recursive:true});

async function prepare(page){
  await page.goto(`${url}?local&p=mapseal`);await page.waitForFunction(()=>document.getElementById('app')?.children.length);
  await page.evaluate(async()=>{
    const g=await import('/src/game/run.ts'),{ui}=await import('/src/ui/ctx.ts');
    const {Session}=await import('/src/game/session.ts'),{joinRoom}=await import('/src/net/transport.ts'),{relicOfferKey}=await import('/src/game/relicLoot.ts');
    const show=async run=>{ui.session?.leave();ui.session=new Session(await joinRoom(run.code,ui.myId,true),ui.myId,run.code,true,'visual');ui.session.onChange=()=>ui.rerender();ui.session.run=run;ui.rerender();window.fixture.run=run;};
    window.fixture={ui,g,async open(seed,mode='start',kind){
      const run=g.newRun(`R1-${seed}`,seed,[{owner:ui.myId,name:'Alaric',cls:'pistolero',routes:['base']}],{abyss:true}),h=run.heroes[0];
      while(g.initialRelicPending(run).includes(h)){const o=h.relicOffers[0],err=g.metaAction(run,h.owner,{a:'relic',op:'take',key:relicOfferKey(o,h.relicOffers.length),id:o.ids[0]});if(err)throw Error(err);}
      if(mode==='branch'){let paths=run.map[0].map((_,i)=>[i]),best={path:paths[0],fork:0};for(const row of run.links){const next=[];for(const p of paths){const targets=row[p.at(-1)]||[];if(targets.length>best.fork)best={path:p,fork:targets.length};for(const j of targets)if(!next.some(path=>path.at(-1)===j))next.push([...p,j]);}paths=next;}run.trail=[...best.path];run.step=best.path.length;run.at=best.path.at(-1);}
      if(mode==='advanced'){const p=[g.availableNodes(run)[0]];while(p.length<run.map.length-2)p.push(run.links[p.length-1][p.at(-1)][0]);run.trail=p;run.step=p.length;run.at=p.at(-1);}
      // Sólo para las capturas individuales: tipo de sala forzado en la partida aislada.
      if(kind==='event-completed'){run.map[0][0]='event';run.trail=[0];run.step=1;run.at=0;}
      else if(kind){run.map[0][g.availableNodes(run)[0]]=kind;}
      await show(run);
      return {seed,layoutSeed:run.mapSeed??run.seed0??0,original:JSON.stringify(run),available:g.availableNodes(run),step:run.step};
    },
    /** Progresión emulada de la partida aislada: completa la primera sala disponible. */
    async advance(){const run=window.fixture.run,i=g.availableNodes(run)[0];run.trail=[...run.trail.slice(0,run.step),i];run.step+=1;run.at=i;ui.rerender();return {original:JSON.stringify(run),available:g.availableNodes(run),step:run.step};}};
  });
}
async function settle(page){
  await page.waitForFunction(()=>{const f=document.getElementById('fade');return !f||(!f.classList.contains('on')&&Number(getComputedStyle(f).opacity)<.01);});
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('.map-environment img')].map(i=>i.decode()));});
}
async function open(page,seed,mode='start',kind){
  const exp=await page.evaluate(([s,m,k])=>window.fixture.open(s,m,k),[seed,mode,kind]);
  await page.waitForFunction(s=>document.querySelector('.map-environment')?.dataset.layoutSeed===String(s),exp.layoutSeed);
  await settle(page);return exp;
}
async function read(page){return page.evaluate(()=>{
  const v=document.querySelector('.map-environment'),world=document.querySelector('.map-world'),vr=v.getBoundingClientRect();
  const nodes=[...v.querySelectorAll('.map-diorama')].map(n=>{
    const seals=[...v.querySelectorAll(`.map-nav-seal[data-nav-id="${n.dataset.mapIndex}"]`)],img=n.querySelector('.map-diorama-image');
    return {id:n.dataset.mapIndex,state:n.dataset.navState,action:n.dataset.act==='node',sealed:n.classList.contains('sealed'),successors:n.dataset.successors.split(' ').filter(Boolean),preview:n.classList.contains('nav-preview'),engaged:n.classList.contains('nav-engaged'),
      x:Number(n.dataset.surfaceX),y:Number(n.dataset.surfaceY),width:n.style.width,height:n.style.height,art:n.dataset.art,filter:getComputedStyle(img).filter,z:Number(n.style.zIndex),
      seals:seals.map(s=>({part:s.classList.contains('map-nav-seal-back')?'back':'front',z:Number(s.style.zIndex),rect:s.getBoundingClientRect().toJSON(),filter:getComputedStyle(s).filter,engaged:s.classList.contains('nav-engaged')})),
      sealRatio:Number(n.dataset.sealRx)/Number(n.dataset.platformRx),caption:n.querySelector('.map-state')?.textContent??'',name:n.querySelector('.map-diorama-name')?.textContent??''};
  });
  return {nodes,viewport:vr.toJSON(),legacy:v.querySelectorAll('svg,.map-bridge,.map-stone,.map-guide-path,img[src*="/bridges/"],img[src*="runic_lighting"],img[src*="selection_ring"]').length,layers:v.querySelectorAll('[data-layer]').length,zoom:Number(v.dataset.zoom),minZoom:Number(v.dataset.minZoom),pan:world.style.transform,run:JSON.stringify(window.fixture.run),navigationMs:Number(v.dataset.navigationMs),awakening:v.dataset.awakening,
    effects:v.querySelectorAll('.map-nav-effect').length,seals:v.querySelectorAll('.map-nav-seal').length,particles:v.querySelectorAll('.map-nav-effect:is([data-nav-state=future],[data-nav-state=discarded]) .map-nav-particle').length,focusRect:/rect|outline/.test(getComputedStyle(document.querySelector('.map-diorama')).outlineStyle)?1:0};
});}
function check(d,e){
  assert.equal(d.legacy,0,'sin caminos, puentes, losas ni sello anterior');assert.equal(d.layers,6);assert.equal(d.run,e.original,'RunState intacto');
  const r=JSON.parse(e.original),reach=r.map.map(()=>new Set());for(const i of e.available)reach[r.step]?.add(i);
  for(let c=r.step;c<r.links.length;c++)for(const i of reach[c])for(const j of r.links[c][i]||[])reach[c+1].add(j);
  assert.equal(d.nodes.length,r.map.flat().length);assert.equal(d.particles,0);
  for(const n of d.nodes){const [c,i]=n.id.split(':').map(Number);assert.equal(n.action,c===r.step&&e.available.includes(i));
    assert.equal(n.state,c<r.step&&r.trail[c]===i?'completed':n.action?'available':c>=r.step&&(reach[c].has(i)||n.sealed)?'future':'discarded');
    assert.deepEqual(n.successors,(r.links[c]?.[i]||[]).map(j=>`${c+1}:${j}`).filter(id=>!d.nodes.find(x=>x.id===id).sealed));
    assert(n.caption&&n.name,'rótulo');
    if(!n.preview&&!n.engaged)assert.equal(n.filter,FILTERS[n.state],`luminosidad ${n.state}`);
    if(n.state==='available'||n.state==='completed'){
      assert.equal(n.seals.length,2,'sello frontal y posterior');const back=n.seals.find(s=>s.part==='back'),front=n.seals.find(s=>s.part==='front');
      assert(back.z<n.z&&n.z<front.z,'orden posterior < diorama < frontal');assert(Math.abs(n.sealRatio-TRACK_RATIO)<.002,'diámetro 110 %');
    }else assert.equal(n.seals.length,0,'sin sello');
  }
}
async function overview(p){await p.getByRole('button',{name:'Ver recorrido completo'}).click();await p.waitForTimeout(80);await p.mouse.move(12,65);}
async function zoomTo(p,value){for(let i=0;i<16;i++){const {zoom,minZoom}=await read(p),target=Math.max(value,minZoom);if(Math.abs(zoom-target)<.0008)return;const b=await p.locator('.map-environment').boundingBox();await p.mouse.move(b.x+b.width*.5,b.y+b.height*.5);await p.mouse.wheel(0,-Math.log(target/zoom)/.0018);await p.waitForTimeout(25);}assert.fail('Zoom');}
async function panTo(p,point){for(let i=0;i<12;i++){const d=await p.evaluate(q=>{const v=document.querySelector('.map-environment'),r=v.getBoundingClientRect(),m=new DOMMatrix(getComputedStyle(document.querySelector('.map-world')).transform);return {dx:r.width*.5-(m.e+q.x*m.a),dy:r.height*.5-(m.f+q.y*m.d),x:r.left+r.width*.5,y:r.top+r.height*.5,w:r.width,h:r.height};},point);if(Math.hypot(d.dx,d.dy)<3)return;await p.mouse.move(d.x,d.y);await p.mouse.down();await p.mouse.move(d.x+Math.max(-d.w*.35,Math.min(d.w*.35,d.dx)),d.y+Math.max(-d.h*.35,Math.min(d.h*.35,d.dy)),{steps:5});await p.mouse.up();}}
async function preview(p,source){const d=await read(p);assert.deepEqual(d.nodes.filter(n=>n.engaged).map(n=>n.id),[source.id]);const expected=source.successors.filter(id=>d.nodes.find(n=>n.id===id).state==='future').sort();assert.deepEqual(d.nodes.filter(n=>n.preview).map(n=>n.id).sort(),expected);
  for(const n of d.nodes.filter(n=>n.preview)){assert(!n.action);assert.equal(n.seals.length,0);assert.equal(n.caption,'Posible después');assert.equal(n.filter,'brightness(0.5) saturate(0.85)');}
  const s=d.nodes.find(n=>n.engaged);assert.equal(s.filter,'brightness(1.15)');assert(s.seals.every(x=>x.engaged));return d;}
async function tipAnchored(p,id){const r=await p.evaluate(id=>{const t=document.getElementById('tip'),b=document.querySelector(`.map-diorama[data-map-index="${id}"]`);const tr=t.getBoundingClientRect(),br=b.getBoundingClientRect();return {shown:getComputedStyle(t).display!=='none',html:t.innerHTML,dx:Math.abs((tr.left+tr.right)/2-(br.left+br.right)/2),clamped:tr.left<=7||tr.right>=innerWidth-7,above:tr.bottom<=br.top+1,below:tr.top>=br.bottom-1,clampedY:tr.top<=5||tr.bottom>=innerHeight-5};},id);
  assert(r.shown,'tooltip visible');assert(r.html.includes('Después:'),'destinos en el tooltip');assert(r.clamped||r.dx<2,'tooltip centrado sobre el diorama');assert(r.above||r.below||r.clampedY,'tooltip junto al diorama');return r;}
const sig=d=>JSON.stringify(d.nodes.map(n=>[n.id,n.state,n.action,n.x,n.y,n.width,n.height]));
async function nodeClip(p,id,pad=26){return p.evaluate(([id,pad])=>{const v=document.querySelector('.map-environment').getBoundingClientRect(),b=document.querySelector(`.map-diorama[data-map-index="${id}"]`),rects=[b.getBoundingClientRect(),b.querySelector('.map-diorama-caption').getBoundingClientRect(),...[...document.querySelectorAll(`.map-nav-seal[data-nav-id="${id}"]`)].map(s=>s.getBoundingClientRect())];
  const x=Math.max(v.left,Math.min(...rects.map(r=>r.left))-pad),y=Math.max(v.top,Math.min(...rects.map(r=>r.top))-pad),r=Math.min(v.right,Math.max(...rects.map(r=>r.right))+pad),bt=Math.min(v.bottom,Math.max(...rects.map(r=>r.bottom))+pad);return {x,y,width:r-x,height:bt-y};},[id,pad]);}

(async()=>{const browser=await chromium.launch({headless:true}),results=[],captures=[],report={};try{
  // 1) Matriz de semillas × resoluciones (movimiento reducido: estados finales sin animación).
  for(const [width,height] of sizes){
    const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));await prepare(p);
    const shot=async(label,clip)=>{await p.screenshot({path:path.join(out,`${label}_${width}x${height}.png`),clip});const d=await read(p);captures.push({width,height,label,zoom:d.zoom,minZoom:d.minZoom,seals:d.seals,effects:d.effects});};
    for(const seed of seeds)for(const mode of ['start','branch','advanced']){
      const e=await open(p,seed,mode),a=await read(p);check(a,e);if(seed===22&&mode==='start')await shot('inicio');if(seed===22&&mode==='advanced')await shot('expedicion_avanzada');
      await overview(p);const b=await read(p);check(b,e);assert.equal(sig(a),sig(b));assert.equal(b.zoom,b.minZoom);
      const vr=b.viewport;for(const n of b.nodes)for(const s of n.seals)assert(s.rect.left>=vr.left-1&&s.rect.top>=vr.top-1&&s.rect.right<=vr.right+1&&s.rect.bottom<=vr.bottom+1,`sello ${n.id} recortado al zoom mínimo`);
      const sealPx=b.nodes.filter(n=>n.state==='available').map(n=>Math.max(...n.seals.map(s=>s.rect.width)));
      const source=b.nodes.filter(n=>n.action).sort((x,y)=>y.successors.length-x.successors.length)[0];let tip;
      if(source){const button=p.locator(`.map-diorama[data-map-index="${source.id}"]`);await button.hover();await preview(p,source);tip=await tipAnchored(p,source.id);await p.mouse.move(12,65);const after=await read(p);assert.equal(after.nodes.filter(n=>n.preview||n.engaged).length,0);check(after,e);}
      results.push({seed,mode,width,height,nodes:a.nodes.length,edges:JSON.parse(e.original).links.flat(2).length,step:e.step,available:e.available.length,seals:a.seals,effects:a.effects,navigationMs:a.navigationMs,minZoom:b.zoom,minSealWidthPx:sealPx.length?Math.min(...sealPx):null,tipCentered:tip?tip.dx<2:null});
    }
    let e=await open(p,22,'branch'),a=await read(p);await shot('bifurcacion');await overview(p);await shot('recorrido_completo');
    const current=a.nodes.find(n=>n.state==='completed'&&n.id.startsWith(`${e.step-1}:`)),target={x:current.x+125,y:current.y-45};
    for(const z of [0,.72,1,2]){await zoomTo(p,z);if(z)await panTo(p,target);else await overview(p);await p.mouse.move(12,65);const d=await read(p);check(d,e);assert.equal(sig(d),sig(a));await shot(z?`zoom_${Math.round(z*100)}`:'zoom_minimo');}
    await overview(p);const source=a.nodes.filter(n=>n.action).sort((x,y)=>y.successors.length-x.successors.length)[0],button=p.locator(`.map-diorama[data-map-index="${source.id}"]`);
    await button.hover();await preview(p,source);await tipAnchored(p,source.id);await shot('hover_global');await p.mouse.move(12,65);
    // Teclado: Tab hasta la sala y foco visible con vista previa y anuncio.
    await p.locator('.map-environment').focus();let reached=false;for(let i=0;i<60&&!reached;i++){await p.keyboard.press('Tab');reached=await p.evaluate(id=>document.activeElement?.dataset?.mapIndex===id,source.id);}
    assert(reached,'sala alcanzable con Tab');await preview(p,source);assert(/disponible/.test(await p.locator('.map-nav-announcement').textContent()));await p.keyboard.press('Shift+Tab');
    await zoomTo(p,1);await panTo(p,{x:source.x+160,y:source.y-40});await button.hover();await preview(p,source);await shot('hover');await p.mouse.move(12,65);
    assert.equal(await p.locator('.map-nav-particle').first().evaluate(x=>getComputedStyle(x).display),'none');
    assert.equal(await p.locator('.map-nav-seal').first().evaluate(x=>getComputedStyle(x).animationName),'none');
    assert.deepEqual(errors,[]);await p.close();console.log(`${width}x${height}: ${seeds.length*3} escenarios correctos`);
  }
  // 2) Diez dioramas aprobados con el sello integrado (100 %, 1920×1080).
  {const p=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:'reduce'});await prepare(p);const types=[];
    for(const [label,kind] of [['combate','combat'],['elite','elite'],['forja','forge'],['santuario','shrine'],['tesoro','treasure'],['mercader','shop'],['descanso','rest'],['acontecimiento','event-completed'],['jefe','boss'],['desconocido','event']]){
      const e=await open(p,22,'start',kind),d=await read(p);check(d,e);const n=kind==='event-completed'?d.nodes.find(x=>x.id==='0:0'):d.nodes.find(x=>x.id===`0:${e.available[0]}`);
      await zoomTo(p,1);await panTo(p,{x:n.x,y:n.y+40});await p.mouse.move(12,65);const clip=await nodeClip(p,n.id);await p.screenshot({path:path.join(out,`diorama_${label}.png`),clip});
      const r=(await read(p)).nodes.find(x=>x.id===n.id),seal=r.seals.find(s=>s.part==='front').rect,img=await p.locator(`.map-diorama[data-map-index="${n.id}"]`).boundingBox();
      types.push({label,art:r.art,state:r.state,sealWidthPx:Math.round(seal.width),spriteWidthPx:Math.round(img.width),sealToSprite:+(seal.width/img.width).toFixed(3)});
    }
    report.dioramas=types;await p.close();console.log('Diez dioramas capturados');}
  // 3) Movimiento normal: despertar, pulso, partículas, activación y rendimiento.
  {const p=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:'no-preference'}),errors=[];p.on('pageerror',e=>errors.push(e.message));await prepare(p);
    let e=await open(p,22,'start');let d=await read(p);assert.equal(d.awakening,`0:${e.available[0]}`,'la primera sala despierta al iniciar');
    const fr=await p.evaluate(()=>new Promise(res=>{const t=[];let last=performance.now();const f=now=>{t.push(now-last);last=now;if(t.length<70)requestAnimationFrame(f);else res(t);};requestAnimationFrame(f);}));
    await p.waitForTimeout(900);d=await read(p);
    assert.equal(await p.locator('.map-nav-seal[data-nav-state=available]').first().evaluate(x=>getComputedStyle(x).animationName),'map-seal-breathe');
    assert.equal(await p.locator('.map-nav-particle').first().evaluate(x=>getComputedStyle(x).animationName),'map-nav-particle');
    // Futura → disponible: despiertan exactamente las nuevas salas accesibles.
    const adv=await p.evaluate(()=>window.fixture.advance());await p.waitForFunction(step=>document.querySelector('.map-environment')?.dataset.awakening?.startsWith(`${step}:`),adv.step);d=await read(p);
    assert.deepEqual(d.awakening.split(' ').sort(),adv.available.map(i=>`${adv.step}:${i}`).sort());
    const id=d.awakening.split(' ')[0],anim=await p.locator(`.map-nav-seal[data-nav-id="${id}"]`).first().evaluate(x=>getComputedStyle(x).animationName);assert.equal(anim,'map-awaken-seal');
    // No bloquea: se puede elegir durante el despertar y el motor avanza inmediatamente.
    await p.locator(`.map-diorama[data-map-index="${id}"]`).click();await p.waitForFunction(()=>window.fixture.run.phase!=='map');
    report.motion={awakenMs:820,frameMeanMs:+(fr.reduce((a,b)=>a+b,0)/fr.length).toFixed(2),frameP95Ms:+[...fr].sort((a,b)=>a-b)[Math.floor(fr.length*.95)].toFixed(2),frames:fr.length,clickDuringAwakening:true};
    // Selección auténtica: combate, retorno, completada y bloqueo por recompensa.
    e=await open(p,22,'start');await p.waitForTimeout(900);const first=p.locator('.map-diorama[data-act=node]').first();await first.evaluate(x=>x.addEventListener('click',()=>{window.fixture.activationSeen=!!document.querySelector('.map-nav-seal.nav-activating');},{once:true}));await first.click();await p.waitForFunction(()=>window.fixture.run.phase!=='map');assert.equal(await p.evaluate(()=>window.fixture.activationSeen),true);
    await p.evaluate(async()=>{const {run,ui,g}=window.fixture;run.combat.over='win';g.finishFight(run);ui.rerender();});await p.locator('.map-diorama[data-nav-state=completed]').waitFor();assert.equal(await p.evaluate(()=>window.fixture.run.step),1);assert.equal(await p.locator('.map-diorama[data-act=node]').count(),0);
    assert.equal(await p.locator('.map-diorama[data-nav-state=completed]').count(),1);assert.equal(await p.locator('.map-nav-seal[data-nav-state=completed]').count(),2);
    assert.deepEqual(errors,[]);await p.close();console.log('Despertar, activación y progresión correctos');}
  // 4) Grabación breve del despertar (1280×720, movimiento normal).
  {const ctx=await browser.newContext({viewport:{width:1280,height:720},reducedMotion:'no-preference',recordVideo:{dir:path.join(out,'video_tmp'),size:{width:1280,height:720}}}),p=await ctx.newPage();await prepare(p);
    await p.evaluate(()=>{document.getElementById('fade')?.classList.remove('on');});await open(p,22,'start');await p.waitForTimeout(1500);
    const s=p.locator('.map-diorama[data-act=node]').first();await s.hover();await p.waitForTimeout(900);await p.mouse.move(12,65);await p.waitForTimeout(500);
    for(let k=0;k<2;k++){await p.evaluate(()=>window.fixture.advance());await p.waitForTimeout(1600);}
    await p.getByRole('button',{name:'Ver recorrido completo'}).click();await p.waitForTimeout(700);await p.evaluate(()=>window.fixture.advance());await p.waitForTimeout(1600);
    const video=p.video();await ctx.close();fs.renameSync(await video.path(),path.join(out,'despertar_1280x720.webm'));fs.rmSync(path.join(out,'video_tmp'),{recursive:true,force:true});console.log('Grabación del despertar');}
  // 5) Cooperativo local: voto del invitado, decisión del anfitrión, sincronización e instantánea.
  {const context=await browser.newContext({viewport:{width:1280,height:720}}),host=await context.newPage(),guest=await context.newPage();
  for(const [page,id] of [[host,'host875'],[guest,'guest875']]){
    await page.goto(`${url}?local&p=${id}`);await page.waitForFunction(()=>document.getElementById('app')?.children.length);
    await page.evaluate(async id=>{const {ui}=await import('/src/ui/ctx.ts'),{Session}=await import('/src/game/session.ts'),{joinRoom}=await import('/src/net/transport.ts');ui.session=new Session(await joinRoom('COOP875',id,true),id,'COOP875',id==='host875','visual');ui.session.onChange=()=>ui.rerender();ui.session.announce({name:id,cls:'pistolero',routes:['base'],host:id==='host875'});window.coop=ui;},id);
  }
  await host.waitForFunction(()=>window.coop.session.lobby().some(p=>p.id==='guest875'));
  await host.evaluate(async()=>{const g=await import('/src/game/run.ts'),{relicOfferKey}=await import('/src/game/relicLoot.ts'),{RUNES2,placeProblem}=await import('/src/core/runes2.ts'),{offerKey2}=await import('/src/game/runes2Loot.ts');const run=g.newRun('COOP875',47281,['host875','guest875'].map(owner=>({owner,name:owner,cls:'pistolero',routes:['base']})),{abyss:true});for(const h of run.heroes){while(g.initialRelicPending(run).includes(h)){const o=h.relicOffers[0],err=g.metaAction(run,h.owner,{a:'relic',op:'take',key:relicOfferKey(o,h.relicOffers.length),id:o.ids[0]});if(err)throw Error(err);}while(g.initialRunePending(run).includes(h)){const o=h.runeOffers[0],idx=o.runes.findIndex(r=>g.runeSkills(h).some(sk=>!placeProblem(RUNES2[r],sk.def,h.cls,undefined))),spell=g.runeSkills(h).find(sk=>!placeProblem(RUNES2[o.runes[idx]],sk.def,h.cls,undefined)).id,err=g.metaAction(run,h.owner,{a:'rune',op:'apply',idx,spell,offer:offerKey2(o,h.runeOffers.length)});if(err)throw Error(err);}}window.coop.session.resume(run);});
  await guest.locator('.map-diorama[data-act=node]').first().click();await host.waitForFunction(()=>window.coop.session.run.mapVotes?.guest875===0);assert.equal(await host.evaluate(()=>window.coop.session.run.phase),'map');
  assert.equal(await guest.locator('.map-nav-seal').count()>0,true);await host.locator('.map-diorama[data-act=node]').first().click();await host.waitForFunction(()=>window.coop.session.run.phase==='combat');await guest.waitForFunction(()=>window.coop.session.run.phase==='combat');
  assert.equal(await host.evaluate(()=>window.coop.session.run.trail[0]),await guest.evaluate(()=>window.coop.session.run.trail[0]));await host.waitForFunction(async()=>{const {readSnapshot}=await import('/src/game/snapshot.ts');return readSnapshot()?.run?.phase==='combat';});await context.close();
  report.coop=true;console.log('Cooperativo, guardado y progresión correctos');}
  const nav=results.map(r=>r.navigationMs),seal=results.map(r=>r.minSealWidthPx).filter(x=>x!==null);
  report.summary={scenarios:results.length,seeds:seeds.length,navigationMsMean:+(nav.reduce((a,b)=>a+b,0)/nav.length).toFixed(3),navigationMsMax:Math.max(...nav),minSealWidthPxAtMinZoom:Math.min(...seal),sealsPerMap:[Math.min(...results.map(r=>r.seals)),Math.max(...results.map(r=>r.seals))]};
  fs.writeFileSync(path.join(out,'mediciones.json'),JSON.stringify({report,results,captures},null,2));console.log(JSON.stringify(report.summary));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
