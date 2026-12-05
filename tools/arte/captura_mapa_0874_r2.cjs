/* Validación visual focalizada R2: motor real, sesiones aisladas, cámara real. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const url=process.env.RDA_MAP_URL||'http://127.0.0.1:5188/';
const out=process.argv[2]||'docs/evidencia/ART.UI.08.7.4.R2';
const seeds=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,22,33,42,45,47281];
fs.mkdirSync(out,{recursive:true});
async function prepare(page){
  await page.goto(`${url}?local&p=mapnav`);await page.waitForFunction(()=>document.getElementById('app')?.children.length);
  await page.evaluate(async()=>{
    const g=await import('/src/game/run.ts'),{ui}=await import('/src/ui/ctx.ts');
    const {Session}=await import('/src/game/session.ts'),{joinRoom}=await import('/src/net/transport.ts'),{relicOfferKey}=await import('/src/game/relicLoot.ts');
    window.fixture={ui,async open(seed,branch=false){
      const run=g.newRun(`R1-${seed}`,seed,[{owner:ui.myId,name:'Alaric',cls:'pistolero',routes:['base']}],{abyss:true}),h=run.heroes[0];
      while(g.initialRelicPending(run).includes(h)){const o=h.relicOffers[0],err=g.metaAction(run,h.owner,{a:'relic',op:'take',key:relicOfferKey(o,h.relicOffers.length),id:o.ids[0]});if(err)throw Error(err);}
      if(branch){let paths=run.map[0].map((_,i)=>[i]),best={path:paths[0],fork:0};for(const row of run.links){const next=[];for(const p of paths){const targets=row[p.at(-1)]||[];if(targets.length>best.fork)best={path:p,fork:targets.length};for(const j of targets)if(!next.some(path=>path.at(-1)===j))next.push([...p,j]);}paths=next;}run.trail=[...best.path];run.step=best.path.length;run.at=best.path.at(-1);}
      ui.session?.leave();ui.session=new Session(await joinRoom(run.code,ui.myId,true),ui.myId,run.code,true,'visual');ui.session.onChange=()=>ui.rerender();ui.session.run=run;ui.rerender();window.fixture.run=run;
      return {seed,layoutSeed:run.mapSeed??run.seed0??0,original:JSON.stringify(run),available:g.availableNodes(run),step:run.step};
    }};
  });
}
async function open(page,seed,branch=false){
  const exp=await page.evaluate(([s,b])=>window.fixture.open(s,b),[seed,branch]);
  await page.waitForFunction(s=>document.querySelector('.map-environment')?.dataset.layoutSeed===String(s),exp.layoutSeed);
  await page.waitForFunction(()=>{const f=document.getElementById('fade');return !f||(!f.classList.contains('on')&&Number(getComputedStyle(f).opacity)<.01);});
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('.map-environment img')].map(i=>i.decode()));});return exp;
}
async function read(page){return page.evaluate(()=>{
  const v=document.querySelector('.map-environment'),world=document.querySelector('.map-world');
  const nodes=[...v.querySelectorAll('.map-diorama')].map(n=>({id:n.dataset.mapIndex,state:n.dataset.navState,action:n.dataset.act==='node',sealed:n.classList.contains('sealed'),successors:n.dataset.successors.split(' ').filter(Boolean),preview:n.classList.contains('nav-preview'),engaged:n.classList.contains('nav-engaged'),x:Number(n.dataset.surfaceX),y:Number(n.dataset.surfaceY),width:n.style.width,height:n.style.height}));
  return {nodes,legacy:v.querySelectorAll('svg,.map-bridge,.map-stone,.map-guide-path,img[src*="/bridges/"]').length,layers:v.querySelectorAll('[data-layer]').length,zoom:Number(v.dataset.zoom),minZoom:Number(v.dataset.minZoom),pan:world.style.transform,run:JSON.stringify(window.fixture.run),navigationMs:Number(v.dataset.navigationMs),effects:v.querySelectorAll('.map-nav-effect').length,visibleEffects:[...v.querySelectorAll('.map-nav-effect')].filter(e=>getComputedStyle(e).visibility==='visible').length};
});}
function check(d,e){
  assert.equal(d.legacy,0);assert.equal(d.layers,6);assert.equal(d.run,e.original);
  const r=JSON.parse(e.original),reach=r.map.map(()=>new Set());for(const i of e.available)reach[r.step]?.add(i);
  for(let c=r.step;c<r.links.length;c++)for(const i of reach[c])for(const j of r.links[c][i]||[])reach[c+1].add(j);
  assert.equal(d.nodes.length,r.map.flat().length);
  for(const n of d.nodes){const [c,i]=n.id.split(':').map(Number);assert.equal(n.action,c===r.step&&e.available.includes(i));
    assert.equal(n.state,c<r.step&&r.trail[c]===i?'completed':n.action?'available':c>=r.step&&(reach[c].has(i)||n.sealed)?'future':'discarded');
    assert.deepEqual(n.successors,(r.links[c]?.[i]||[]).map(j=>`${c+1}:${j}`).filter(id=>!d.nodes.find(x=>x.id===id).sealed));
  }
}
async function overview(p){await p.getByRole('button',{name:'Ver recorrido completo'}).click();await p.waitForTimeout(80);await p.mouse.move(12,65);}
async function zoomTo(p,value){for(let i=0;i<16;i++){const {zoom,minZoom}=await read(p),target=Math.max(value,minZoom);if(Math.abs(zoom-target)<.0008)return;const b=await p.locator('.map-environment').boundingBox();await p.mouse.move(b.x+b.width*.5,b.y+b.height*.5);await p.mouse.wheel(0,-Math.log(target/zoom)/.0018);await p.waitForTimeout(25);}assert.fail('Zoom');}
async function panTo(p,point){for(let i=0;i<12;i++){const d=await p.evaluate(q=>{const v=document.querySelector('.map-environment'),r=v.getBoundingClientRect(),m=new DOMMatrix(getComputedStyle(document.querySelector('.map-world')).transform);return {dx:r.width*.5-(m.e+q.x*m.a),dy:r.height*.5-(m.f+q.y*m.d),x:r.left+r.width*.5,y:r.top+r.height*.5,w:r.width,h:r.height};},point);if(Math.hypot(d.dx,d.dy)<3)return;await p.mouse.move(d.x,d.y);await p.mouse.down();await p.mouse.move(d.x+Math.max(-d.w*.35,Math.min(d.w*.35,d.dx)),d.y+Math.max(-d.h*.35,Math.min(d.h*.35,d.dy)),{steps:5});await p.mouse.up();}}
async function preview(p,source){const d=await read(p);assert.deepEqual(d.nodes.filter(n=>n.engaged).map(n=>n.id),[source.id]);assert.deepEqual(d.nodes.filter(n=>n.preview).map(n=>n.id).sort(),source.successors.filter(id=>d.nodes.find(n=>n.id===id).state==='future').sort());assert(d.nodes.filter(n=>n.preview).every(n=>!n.action));}
const sig=d=>JSON.stringify(d.nodes.map(n=>[n.id,n.state,n.action,n.x,n.y,n.width,n.height]));
(async()=>{const browser=await chromium.launch({headless:true}),results=[],captures=[];try{
  for(const [width,height] of process.argv.includes('--coop-only')?[]:[[1920,1080],[1600,900],[1280,720]]){
    const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));await prepare(p);
    const shot=async label=>{await p.screenshot({path:path.join(out,`${label}_${width}x${height}.png`)});captures.push({width,height,label,...await read(p),run:undefined,nodes:undefined});};
    for(const seed of seeds){for(const branch of [false,true]){const e=await open(p,seed,branch),a=await read(p);check(a,e);if(seed===22&&!branch)await shot('inicio');await overview(p);const b=await read(p);check(b,e);assert.equal(sig(a),sig(b));assert.equal(b.zoom,b.minZoom);const vr=await p.locator('.map-environment').boundingBox();for(const n of await p.locator('.map-diorama').all()){const r=await n.boundingBox();assert(r.x>=vr.x-1&&r.y>=vr.y-1&&r.x+r.width<=vr.x+vr.width+1&&r.y+r.height<=vr.y+vr.height+1);}
      const source=b.nodes.filter(n=>n.action).sort((a,b)=>b.successors.length-a.successors.length)[0];if(source){const button=p.locator(`.map-diorama[data-map-index="${source.id}"]`);await button.hover();await preview(p,source);await p.mouse.move(12,65);assert.equal((await read(p)).nodes.filter(n=>n.preview).length,0);}
      results.push({seed,branch,width,height,nodes:a.nodes.length,edges:JSON.parse(e.original).links.flat(2).length,effects:a.effects,visibleEffects:a.visibleEffects,navigationMs:a.navigationMs,zoom:b.zoom});
    }}
    const e=await open(p,22,true),a=await read(p);await shot('bifurcacion');await overview(p);await shot('global');const r=JSON.parse(e.original),current=a.nodes.find(n=>n.id===`${e.step-1}:${r.trail[e.step-1]}`);const target={x:current.x+125,y:current.y-45};
    for(const z of [.24,.72,1,2]){await zoomTo(p,z);await panTo(p,target);await p.mouse.move(12,65);const d=await read(p);check(d,e);assert.equal(sig(d),sig(a));await shot(`zoom_${Math.round(z*100)}`);}
    await overview(p);const source=a.nodes.filter(n=>n.action).sort((a,b)=>b.successors.length-a.successors.length)[0];const button=p.locator(`.map-diorama[data-map-index="${source.id}"]`);await button.hover();await preview(p,source);await shot('hover_global');await p.mouse.move(12,65);await p.keyboard.press('Tab');await button.focus();await preview(p,source);await button.blur();await zoomTo(p,.72);await panTo(p,{x:source.x+180,y:source.y-45});await button.hover();await preview(p,source);await shot('hover');await p.mouse.move(12,65);
    assert.equal(await p.locator('.map-nav-particle').first().evaluate(x=>getComputedStyle(x).display),'none');
    assert.deepEqual(errors,[]);await p.close();console.log(`${width}x${height}: 48 escenarios y navegación correcta`);
  }
  const p=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:'no-preference'});await prepare(p);await open(p,22);const first=p.locator('.map-diorama[data-act=node]').first();assert.equal(await p.locator('.map-nav-runes').first().evaluate(e=>getComputedStyle(e).animationName),'map-nav-breathe');assert.equal(await p.locator('.map-nav-particle').first().evaluate(e=>getComputedStyle(e).animationName),'map-nav-particle');await p.locator('.map-help > summary').click();await p.locator('.map-route-consult > summary').click();assert.equal(await p.locator('.map-route-consult p').count(),1+await p.locator('.map-diorama[data-act=node]').count());await p.screenshot({path:path.join(out,'consulta_1920x1080.png')});await p.locator('.map-help > summary').click();await first.hover();await p.waitForTimeout(350);await p.screenshot({path:path.join(out,'pulso_1920x1080.png')});await first.evaluate(e=>{e.addEventListener('click',()=>{window.fixture.activationSeen=!!document.querySelector('.map-nav-effect.nav-activating');},{once:true});});await first.click();await p.waitForFunction(()=>window.fixture.run.phase!=='map');assert.equal(await p.evaluate(()=>window.fixture.activationSeen),true);await p.evaluate(async()=>{const {run,ui}=window.fixture;const g=await import('/src/game/run.ts');run.combat.over='win';g.finishFight(run);ui.rerender();});await p.locator('.map-diorama[data-nav-state=completed]').waitFor();assert.equal(await p.evaluate(()=>window.fixture.run.step),1);assert.equal(await p.locator('.map-diorama[data-act=node]').count(),0);await p.close();
  const context=await browser.newContext({viewport:{width:1280,height:720}}),host=await context.newPage(),guest=await context.newPage();
  for(const [page,id] of [[host,'hostR2'],[guest,'guestR2']]){
    await page.goto(`${url}?local&p=${id}`);await page.waitForFunction(()=>document.getElementById('app')?.children.length);
    await page.evaluate(async id=>{const {ui}=await import('/src/ui/ctx.ts'),{Session}=await import('/src/game/session.ts'),{joinRoom}=await import('/src/net/transport.ts');ui.session=new Session(await joinRoom('COOPR2',id,true),id,'COOPR2',id==='hostR2','visual');ui.session.onChange=()=>ui.rerender();ui.session.announce({name:id,cls:'pistolero',routes:['base'],host:id==='hostR2'});window.coop=ui;},id);
  }
  await host.waitForFunction(()=>window.coop.session.lobby().some(p=>p.id==='guestR2'));
  await host.evaluate(async()=>{const g=await import('/src/game/run.ts'),{relicOfferKey}=await import('/src/game/relicLoot.ts'),{RUNES2,placeProblem}=await import('/src/core/runes2.ts'),{offerKey2}=await import('/src/game/runes2Loot.ts');const run=g.newRun('COOPR2',47281,['hostR2','guestR2'].map(owner=>({owner,name:owner,cls:'pistolero',routes:['base']})),{abyss:true});for(const h of run.heroes){while(g.initialRelicPending(run).includes(h)){const o=h.relicOffers[0],err=g.metaAction(run,h.owner,{a:'relic',op:'take',key:relicOfferKey(o,h.relicOffers.length),id:o.ids[0]});if(err)throw Error(err);}while(g.initialRunePending(run).includes(h)){const o=h.runeOffers[0],idx=o.runes.findIndex(r=>g.runeSkills(h).some(sk=>!placeProblem(RUNES2[r],sk.def,h.cls,undefined))),spell=g.runeSkills(h).find(sk=>!placeProblem(RUNES2[o.runes[idx]],sk.def,h.cls,undefined)).id,err=g.metaAction(run,h.owner,{a:'rune',op:'apply',idx,spell,offer:offerKey2(o,h.runeOffers.length)});if(err)throw Error(err);}}window.coop.session.resume(run);});
  await guest.locator('.map-diorama[data-act=node]').first().click();await host.waitForFunction(()=>window.coop.session.run.mapVotes?.guestR2===0);assert.equal(await host.evaluate(()=>window.coop.session.run.phase),'map');await host.locator('.map-diorama[data-act=node]').first().click();await host.waitForFunction(()=>window.coop.session.run.phase==='combat');await guest.waitForFunction(()=>window.coop.session.run.phase==='combat');assert.equal(await host.evaluate(()=>window.coop.session.run.trail[0]),await guest.evaluate(()=>window.coop.session.run.trail[0]));await host.waitForFunction(async()=>{const {readSnapshot}=await import('/src/game/snapshot.ts');return readSnapshot()?.run?.phase==='combat';});await context.close();
  console.log('Cooperativo, guardado y progresión individual correctos');
  fs.writeFileSync(path.join(out,process.argv.includes('--coop-only')?'cooperativo.json':'mediciones.json'),JSON.stringify({results,captures,solo:true,reducedMotion:true,coop:true,snapshot:true},null,2));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
