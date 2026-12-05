/* Comparación runtime ART.UI.08.7.4.R1. Usa la cámara auténtica y partidas aisladas. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const url=process.env.RDA_MAP_URL||'http://127.0.0.1:5188/';
const mode=process.argv[2]||'after';
const out=process.argv[3]||'docs/evidencia/ART.UI.08.7.4.R1';
const seeds=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,22,33,42,45,47281];
fs.mkdirSync(out,{recursive:true});

async function prepare(page){
  await page.goto(`${url}?local&p=maplod`);await page.waitForFunction(()=>document.getElementById('app')?.children.length);
  await page.evaluate(async()=>{
    const g=await import('/src/game/run.ts'),{ui}=await import('/src/ui/ctx.ts');
    const {Session}=await import('/src/game/session.ts'),{joinRoom}=await import('/src/net/transport.ts'),{relicOfferKey}=await import('/src/game/relicLoot.ts');
    window.fixture={async open(seed,branch=false){
      const run=g.newRun(`R1-${seed}`,seed,[{owner:ui.myId,name:'Alaric',cls:'pistolero',routes:['base']}],{abyss:true}),h=run.heroes[0];
      while(g.initialRelicPending(run).includes(h)){const o=h.relicOffers[0],err=g.metaAction(run,h.owner,{a:'relic',op:'take',key:relicOfferKey(o,h.relicOffers.length),id:o.ids[0]});if(err)throw Error(err);}
      if(branch){let paths=run.map[0].map((_,i)=>[i]),best={path:paths[0],fork:0};for(const row of run.links){const next=[];for(const p of paths){const targets=row[p.at(-1)]||[];if(targets.length>best.fork)best={path:p,fork:targets.length};for(const j of targets)if(!next.some(path=>path.at(-1)===j))next.push([...p,j]);}paths=next;}run.trail=[...best.path];run.step=best.path.length;run.at=best.path.at(-1);}
      ui.session?.leave();ui.session=new Session(await joinRoom(run.code,ui.myId,true),ui.myId,run.code,true,'visual');ui.session.onChange=()=>ui.rerender();ui.session.run=run;ui.rerender();window.fixture.run=run;
      return {seed,layoutSeed:run.mapSeed??run.seed0??0,edges:run.links.flatMap((rows,c)=>rows.flatMap((to,i)=>to.map(j=>`${c}:${i}-${c+1}:${j}`))).sort(),nodes:run.map.flat().length,available:g.availableNodes(run),original:JSON.stringify(run),step:run.step};
    }};
  });
}
async function open(page,seed,branch=false){
  const exp=await page.evaluate(([s,b])=>window.fixture.open(s,b),[seed,branch]);
  await page.waitForFunction(([s,b])=>document.querySelector('.map-environment')?.dataset.layoutSeed===String(s)&&(!b||document.querySelector('.map-current-ring')),[exp.layoutSeed,branch]);
  await page.waitForFunction(()=>{const f=document.getElementById('fade');return !f||(!f.classList.contains('on')&&Number(getComputedStyle(f).opacity)<.01);});
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('.map-environment img')].map(i=>i.decode()));});return exp;
}
async function read(page){return page.evaluate(()=>{
  const v=document.querySelector('.map-environment'),world=document.querySelector('.map-world'),vr=v.getBoundingClientRect();
  const visible=e=>{const s=getComputedStyle(e);return s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)>.025;};
  const inView=e=>{const r=e.getBoundingClientRect();return r.right>vr.left&&r.left<vr.right&&r.bottom>vr.top&&r.top<vr.bottom;};
  const tiles=[...v.querySelectorAll('.map-stone')],paths=[...v.querySelectorAll('.map-guide-path')],ring=v.querySelector('.map-current-ring');
  const nodes=[...v.querySelectorAll('.map-diorama')].map(n=>({id:n.dataset.mapIndex,x:Number(n.dataset.surfaceX),y:Number(n.dataset.surfaceY),action:n.dataset.act==='node',width:n.style.width,height:n.style.height}));
  const edges=[...v.querySelectorAll('.map-bridge')].map(e=>({id:e.dataset.edge,state:e.dataset.state,tiles:[...e.querySelectorAll('.map-stone')].filter(visible).length,guide:e.querySelector('.map-guide-path')?.getAttribute('d')??null}));
  // Coteja el centro de las guías con las cajas efectivas de arte y texto.
  // La tolerancia de un píxel excluye contactos de borde sin invasión visual.
  const matrix=new DOMMatrix(getComputedStyle(world).transform),scale=matrix.a;
  const boxes=[...v.querySelectorAll('.map-diorama,.map-diorama-caption')].map(e=>{const r=e.getBoundingClientRect();return {left:(r.left+1-vr.left-matrix.e)/scale,right:(r.right-1-vr.left-matrix.e)/scale,top:(r.top+1-vr.top-matrix.f)/scale,bottom:(r.bottom-1-vr.top-matrix.f)/scale};});
  let guideViolations=0;
  function crosses(a,b,r){let lo=0,hi=1;for(const [x,d,min,max] of [[a[0],b[0]-a[0],r.left,r.right],[a[1],b[1]-a[1],r.top,r.bottom]]){if(Math.abs(d)<1e-8){if(x<min||x>max)return false;continue;}const t0=(min-x)/d,t1=(max-x)/d;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));if(hi<=lo)return false;}return hi>lo;}
  for(const p of paths.filter(visible)){let last;for(const match of p.getAttribute('d').matchAll(/([ML])(-?[\d.]+)\s+(-?[\d.]+)/g)){const point=[Number(match[2]),Number(match[3])];if(match[1]==='L'&&last&&boxes.some(b=>crosses(last,point,b)))guideViolations++;last=point;}}
  return {zoom:Number(v.dataset.zoom),minZoom:Number(v.dataset.minZoom),visibleStones:tiles.filter(visible).length,viewportStones:tiles.filter(e=>visible(e)&&inView(e)).length,totalStones:tiles.length,guides:paths.filter(visible).length,guideViolations,routeCount:edges.length,edges,nodes,plan:tiles.map(e=>[e.parentElement.dataset.edge??e.parentElement.dataset.gate,e.dataset.centerX,e.dataset.centerY,e.dataset.variant,e.style.width,e.style.height]),run:JSON.stringify(window.fixture.run),pan:world.style.transform,connectionMs:Number(v.dataset.connectionMs),lodPlanMs:Number(v.dataset.lodPlanMs??0),lodMs:Number(v.dataset.lodMs??0),lodUpdates:Number(v.dataset.lodUpdates??0),guideCrossings:Number(v.dataset.guideCrossings??0),weights:[1,2,3].map(i=>Number(v.style.getPropertyValue(`--map-lod-a${i}`))),ring:ring?{width:parseFloat(ring.style.width),opacity:Number(getComputedStyle(ring).opacity),filter:getComputedStyle(ring).filter}:null};
});}
async function zoomTo(page,value){
  for(let i=0;i<16;i++){
    const {zoom,minZoom}=await read(page),target=Math.max(value,minZoom);if(Math.abs(zoom-target)<.0008)return;
    const box=await page.locator('.map-environment').boundingBox();await page.mouse.move(box.x+box.width*.50,box.y+box.height*.50);await page.mouse.wheel(0,-Math.log(target/zoom)/.0018);await page.waitForTimeout(20);
  }
  assert.fail('No se pudo llegar al zoom solicitado');
}
async function panTo(page,point){
  for(let i=0;i<12;i++){
    const d=await page.evaluate(p=>{const v=document.querySelector('.map-environment'),r=v.getBoundingClientRect(),m=new DOMMatrix(getComputedStyle(document.querySelector('.map-world')).transform);return {dx:r.width*.5-(m.e+p.x*m.a),dy:r.height*.5-(m.f+p.y*m.d),x:r.left+r.width*.5,y:r.top+r.height*.5,w:r.width,h:r.height};},point);
    if(Math.hypot(d.dx,d.dy)<3)return;
    const dx=Math.max(-d.w*.35,Math.min(d.w*.35,d.dx)),dy=Math.max(-d.h*.35,Math.min(d.h*.35,d.dy));
    await page.mouse.move(d.x,d.y);await page.mouse.down();await page.mouse.move(d.x+dx,d.y+dy,{steps:5});await page.mouse.up();
  }
}
const identity=d=>JSON.stringify([d.plan,d.nodes.map(n=>[n.id,n.x,n.y,n.width,n.height]),d.edges.map(e=>[e.id,e.state])]);
function check(d,e){assert.equal(d.routeCount,e.edges.length);assert.equal(d.nodes.length,e.nodes);assert.deepEqual(d.edges.map(x=>x.id).sort(),e.edges);assert.deepEqual(d.nodes.filter(n=>n.action).map(n=>Number(n.id.split(':')[1])).sort(),[...e.available].sort());assert.equal(d.run,e.original);assert.equal(d.guideViolations,0,`guía atraviesa arte/rótulo semilla ${e.seed} zoom ${d.zoom}`);}

(async()=>{const browser=await chromium.launch({headless:true}),results=[],comparisons=[];try{
  for(const [width,height] of [[1920,1080],[1600,900],[1280,720]]){
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));await prepare(page);
    const e=await open(page,22,true);let base=await read(page);check(base,e);assert.deepEqual([...new Set(base.edges.map(x=>x.state))].sort(),['available','blocked','discarded','walked']);const current=base.nodes.find(n=>n.id===`${e.step-1}:${JSON.parse(e.original).trail[e.step-1]}`);const target={x:current.x+125,y:current.y-45};
    await page.getByRole('button',{name:'Ver recorrido completo'}).click();await page.waitForTimeout(80);await page.mouse.move(12,65);let d=await read(page);check(d,e);await page.screenshot({path:path.join(out,`${mode}_global_${width}x${height}.png`)});comparisons.push({width,height,level:'global',...d,plan:undefined,nodes:undefined,edges:undefined,run:undefined});
    for(const z of [.24,.72,1,2]){
      await zoomTo(page,z);const beforeDrag=await read(page);await panTo(page,target);await page.mouse.move(12,65);await page.waitForTimeout(80);d=await read(page);check(d,e);assert.equal(identity(d),identity(base));assert.equal(d.lodUpdates??0,beforeDrag.lodUpdates??0);
      await page.screenshot({path:path.join(out,`${mode}_${Math.round(z*100)}_${width}x${height}.png`)});
      comparisons.push({width,height,level:Math.round(z*100),...d,plan:undefined,nodes:undefined,edges:undefined,run:undefined});
    }
    if(mode==='after'){
      await zoomTo(page,.24);const dest=page.locator('.map-diorama[data-act="node"]').first();await dest.focus();assert.equal(await page.locator('.map-bridge.map-connection-focus[data-state="available"]').count(),1);assert.equal(await page.locator('.map-bridge.map-connection-focus .map-guide-path').count(),1);check(await read(page),e);await dest.blur();
    }
    if(mode==='after')for(const seed of seeds){
      const exp=await open(page,seed);const a=await read(page);check(a,exp);const sig=identity(a);
      await page.getByRole('button',{name:'Ver recorrido completo'}).click();await page.waitForTimeout(45);const far=await read(page);check(far,exp);assert.equal(identity(far),sig);assert(far.visibleStones<far.totalStones*.46,`LOD global insuficiente ${seed}: ${far.visibleStones}/${far.totalStones}`);assert.equal(far.guides,far.routeCount);assert(far.edges.every(x=>x.guide&&x.guide.length>0),'arista sin guía');
      await zoomTo(page,.72);const mid=await read(page);check(mid,exp);assert.equal(identity(mid),sig);assert(mid.visibleStones>far.visibleStones&&mid.visibleStones<mid.totalStones*.8);
      await zoomTo(page,1);const near=await read(page);check(near,exp);assert.equal(identity(near),sig);assert(near.visibleStones>=mid.visibleStones);
      await zoomTo(page,2);const detail=await read(page);check(detail,exp);assert.equal(identity(detail),sig);assert.equal(detail.visibleStones,detail.totalStones);assert.equal(detail.guides,0);
      results.push({seed,width,height,far:{zoom:far.zoom,stones:far.visibleStones,guides:far.guides},mid:{zoom:mid.zoom,stones:mid.visibleStones},near:{zoom:near.zoom,stones:near.visibleStones},detail:{zoom:detail.zoom,stones:detail.visibleStones},total:detail.totalStones,connectionMs:detail.connectionMs,lodPlanMs:detail.lodPlanMs,lodMs:detail.lodMs,guideCrossings:detail.guideCrossings,guideViolations:far.guideViolations+mid.guideViolations+near.guideViolations});
    }
    assert.deepEqual(errors,[]);await page.close();console.log(`${mode} ${width}x${height}: correcto`);
  }
  let transition=null;
  if(mode==='after'){
    const p=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1,reducedMotion:'no-preference'});await prepare(p);const exp=await open(p,22,true);
    const samples=[];for(const z of [.24,.40,.48,.56,.72,.90,1,1.42,2]){await zoomTo(p,z);await p.waitForTimeout(230);const d=await read(p);check(d,exp);samples.push({zoom:d.zoom,weights:d.weights,stones:d.visibleStones,guides:d.guides});}
    assert(samples[1].weights[0]>0&&samples[1].weights[0]<samples[2].weights[0]&&samples[2].weights[0]<samples[3].weights[0]);assert(samples[5].weights[1]>0&&samples[5].weights[1]<1);assert(samples[7].weights[2]>0&&samples[7].weights[2]<1);assert.equal(samples.at(-1).guides,0);
    transition=samples;await p.close();
  }
  fs.writeFileSync(path.join(out,`${mode}_mediciones.json`),JSON.stringify({comparisons,results,transition},null,2));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
