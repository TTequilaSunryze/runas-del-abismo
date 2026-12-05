/* Prueba focalizada de composición y cámara: juego real, 20+ semillas, tres tamaños. */
const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const url=process.env.RDA_MAP_URL||'http://127.0.0.1:5188/';
const out=process.argv[2]||'docs/evidencia/ART.UI.08.7.4';
fs.mkdirSync(out,{recursive:true});

async function prepare(page) {
  await page.goto(`${url}?local&p=map0874`);
  await page.waitForFunction(()=>document.getElementById('app')?.children.length);
  await page.evaluate(async()=>{
    const g=await import('/src/game/run.ts'), {ui}=await import('/src/ui/ctx.ts');
    const {Session}=await import('/src/game/session.ts'),{joinRoom}=await import('/src/net/transport.ts');
    const {relicOfferKey}=await import('/src/game/relicLoot.ts');
    const {composeMap}=await import('/src/ui/mapComposition.ts');
    function make(seed){return g.newRun(`ART0874-${seed}`,seed,[{owner:ui.myId,name:'Alaric',cls:'pistolero',routes:['base']}],{abyss:true});}
    window.visual0873={make,async open(seed){
      const run=make(seed), h=run.heroes[0];
      while(g.initialRelicPending(run).includes(h)){
        const o=h.relicOffers[0];const error=g.metaAction(run,h.owner,{a:'relic',op:'take',key:relicOfferKey(o,h.relicOffers.length),id:o.ids[0]});if(error)throw Error(error);
      }
      const original=JSON.stringify(run);
      const layout=composeMap(run.map.map(r=>r.length),run.links,run.mapSeed??run.seed0??0);
      const repeat=composeMap(run.map.map(r=>r.length),run.links,run.mapSeed??run.seed0??0);
      if(JSON.stringify(layout)!==JSON.stringify(repeat))throw Error('Composición no determinista');
      if(layout.crossings>layout.originalCrossings)throw Error('Cruces mayores que el orden original');
      ui.session?.leave();ui.session=new Session(await joinRoom(run.code,ui.myId,true),ui.myId,run.code,true,'visual');
      ui.session.onChange=()=>ui.rerender();ui.session.run=run;ui.rerender();window.visual0873.run=run;
      const edges=run.links.flatMap((rows,c)=>rows.flatMap((to,i)=>to.map(j=>`${c}:${i}-${c+1}:${j}`))).sort();
      return {seed,layoutSeed:run.mapSeed??run.seed0??0,nodes:run.map.flat().length,edges,available:g.availableNodes(run),original,layout,stageWidths:run.map.map(r=>r.length)};
    },branch(){
      // Snapshot de prueba en una bifurcación alcanzable de la misma expedición.
      // No se simulan recompensas ni se modifica el generador; solo se adelanta
      // localmente el progreso para inspeccionar el encuadre de múltiples accesos.
      const run=window.visual0873.run;
      let paths=run.map[0].map((_,i)=>[i]),best={path:paths[0],fork:0};
      for(const row of run.links){const next=[];for(const p of paths){const targets=row[p.at(-1)]||[];if(targets.length>best.fork)best={path:p,fork:targets.length};for(const j of targets)if(!next.some(path=>path.at(-1)===j))next.push([...p,j]);}paths=next;}
      run.trail=[...best.path];run.step=best.path.length;run.at=best.path.at(-1);ui.rerender();
      return {step:run.step,available:g.availableNodes(run),original:JSON.stringify(run)};
    }};
  });
}

function collision(a,b){return Math.min(a.right,b.right)-Math.max(a.left,b.left)>.8 && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.8;}
async function read(page) {
  return page.evaluate(()=>{
    const rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
    const viewport=document.querySelector('.map-environment');
    return {zoom:Number(viewport.dataset.zoom),minZoom:Number(viewport.dataset.minZoom),view:rect(viewport),fixedTitle:rect(document.querySelector('.map-fixed-title')),fixedBottom:rect(document.querySelector('.map-camera-bar')),
      nodes:[...viewport.querySelectorAll('.map-diorama')].map(e=>({id:e.dataset.mapIndex,art:e.dataset.art,x:Number(e.dataset.surfaceX),y:Number(e.dataset.surfaceY),scale:Number(e.dataset.artScale),action:e.dataset.act==='node',body:rect(e),caption:rect(e.querySelector('.map-diorama-caption')),name:rect(e.querySelector('.map-diorama-name')),nameText:e.querySelector('.map-diorama-name').textContent,state:rect(e.querySelector('.map-state'))})),
      edges:[...viewport.querySelectorAll('.map-bridge')].map(e=>e.dataset.edge).sort(),run:JSON.stringify(window.visual0873.run),pan:document.querySelector('.map-world').style.transform,
      routes:[...viewport.querySelectorAll('.map-bridge')].map(e=>({id:e.dataset.edge,state:e.dataset.state,start:e.dataset.start,end:e.dataset.end,gaps:Number(e.dataset.gaps),length:Number(e.dataset.length),distances:[...e.querySelectorAll('.map-stone')].map(s=>Number(s.dataset.distance))})),
      gates:[...viewport.querySelectorAll('.map-bridge-gateway')].map(e=>({id:e.dataset.gate,edges:e.dataset.edges.split(' ')})),
      connectionMs:Number(viewport.dataset.connectionMs),stones:[...viewport.querySelectorAll('.map-stone')].map(s=>({owner:s.parentElement.dataset.edge??s.parentElement.dataset.gate,variant:s.dataset.variant,x:Number(s.dataset.centerX),y:Number(s.dataset.centerY),distance:Number(s.dataset.distance),body:rect(s),transform:s.style.transform,src:s.querySelector('.map-stone-art').src,light:s.querySelector('.map-stone-light')?Number(getComputedStyle(s.querySelector('.map-stone-light')).opacity):0,state:[...s.classList].find(c=>c.startsWith('state-'))?.slice(6),underpass:s.dataset.underpass==='true',quiet:s.parentElement.classList.contains('map-connection-quiet')}))};
  });
}

const signature=data=>JSON.stringify(data.stones.map(s=>[s.owner,s.variant,s.x,s.y,s.distance]));
function connectionChecks(data,expected){
  assert.equal(data.routes.length,expected.edges.length);assert(!data.stones.some(s=>s.transform||!s.src.includes('floating_stone_01')&&!/floating_stone_0[2-6]\.png/.test(s.src)));
  const gates=new Map(data.gates.map(g=>[g.id,g.edges]));
  let maxGap=0,maxWorldGap=0,empty=0;const stateCounts={},variants={};
  for(const route of data.routes){
    assert(gates.get(route.start)?.includes(route.id)&&gates.get(route.end)?.includes(route.id));
    assert(route.length>0);if(!route.distances.length){empty++;assert(route.length<2.3,`conexión sin losas internas ${route.id}`);}
    const ds=[0,...route.distances,route.length];for(let i=1;i<ds.length;i++)maxGap=Math.max(maxGap,ds[i]-ds[i-1]);
    const chain=[data.stones.find(s=>s.owner===route.start),...data.stones.filter(s=>s.owner===route.id),data.stones.find(s=>s.owner===route.end)];
    for(let i=1;i<chain.length;i++)maxWorldGap=Math.max(maxWorldGap,Math.hypot(chain[i].x-chain[i-1].x,chain[i].y-chain[i-1].y));
    stateCounts[route.state]=(stateCounts[route.state]||0)+1;
  }
  for(const g of data.gates)for(const e of g.edges){const r=data.routes.find(r=>r.id===e);assert(r&&(r.start===g.id||r.end===g.id));}
  for(const [i,s] of data.stones.entries()){
    variants[s.variant]=(variants[s.variant]||0)+1;
    for(const n of data.nodes){assert(!collision(s.body,n.body),`seed ${expected.seed}: losa ${s.owner} atraviesa nodo ${n.id}`);assert(!collision(s.body,n.caption),`seed ${expected.seed}: losa ${s.owner} invade rótulo ${n.id}`);}
    for(const t of data.stones.slice(i+1))if(collision(s.body,t.body)){
      const u=s.underpass?s:t,area=Math.max(0,Math.min(s.body.right,t.body.right)-Math.max(s.body.left,t.body.left))*Math.max(0,Math.min(s.body.bottom,t.body.bottom)-Math.max(s.body.top,t.body.top));
      assert(s.underpass!==t.underpass&&s.owner!==t.owner&&area<u.body.width*u.body.height*.5,`seed ${expected.seed}: losas solapadas ${s.owner}, ${t.owner}`);
    }
    if(s.variant!=='06'||s.state==='blocked'||s.state==='discarded')assert.equal(s.light,0);
    if(s.variant==='06'&&s.state==='available')assert(s.quiet?s.light>.1:s.light>.5);
    if(s.variant==='06'&&s.state==='walked')assert(s.light>0&&s.light<.5);
  }
  assert(variants['01']>Math.max(...Object.entries(variants).filter(([id])=>id!=='01').map(([,count])=>count)),'la losa principal no predomina');
  return {stones:data.stones.length,gates:data.gates.length,gaps:data.routes.reduce((sum,r)=>sum+r.gaps,0),maxGap,maxWorldGap,empty,underpasses:data.stones.filter(s=>s.underpass).length,connectionMs:data.connectionMs,states:stateCounts,variants};
}

async function waitVisible(page){
  await page.waitForFunction(()=>{const fade=document.getElementById('fade');return !fade||(!fade.classList.contains('on')&&Number(getComputedStyle(fade).opacity)<.01);});
}

function checkGeometry(data,expected,overview=false) {
  assert.equal(data.nodes.length,expected.nodes);assert.deepEqual(data.edges,expected.edges);
  assert.deepEqual(data.nodes.filter(n=>n.action).map(n=>Number(n.id.split(':')[1])).sort(),[...expected.available].sort());
  assert.equal(data.run,expected.original);
  const stages=new Map();
  for(const n of data.nodes){ const [c,i]=n.id.split(':').map(Number);assert.deepEqual([n.x,n.y],[expected.layout.positions[c][i].x,expected.layout.positions[c][i].y]); const row=stages.get(c)||[];row.push(n);stages.set(c,row); }
  for(let c=1;c<stages.size;c++)assert(Math.min(...stages.get(c).map(n=>n.x))>Math.max(...stages.get(c-1).map(n=>n.x)));
  for(const [i,a] of data.nodes.entries())for(const b of data.nodes.slice(i+1)){
    for(const ra of [a.body,a.caption])for(const rb of [b.body,b.caption])assert(!collision(ra,rb),`seed ${expected.seed} zoom ${data.zoom}: ${a.id} solapa ${b.id} (${ra===a.body?'arte':'texto'}/${rb===b.body?'arte':'texto'})`);
  }
  for(const n of data.nodes){assert(n.name.height>=12,`rótulo <12px ${n.id}`);assert(n.state.height>=10,`estado <10px ${n.id}`);}
  const boss=data.nodes.find(n=>n.art==='dioramas/boss');assert(boss.scale>1.16&&boss.scale<1.20);
  if(overview)for(const n of data.nodes){for(const r of [n.body,n.caption])assert(r.left>=data.view.left-1&&r.top>=data.view.top-1&&r.right<=data.view.right+1&&r.bottom<=data.view.bottom+1,`fuera de vista ${expected.seed}: ${n.id}`);}
  else for(const n of data.nodes.filter(n=>n.action)){assert(n.body.left>=data.view.left&&n.body.right<=data.view.right&&n.body.top>=data.view.top&&n.caption.bottom<=data.view.bottom);assert(!collision(n.body,data.fixedTitle)&&!collision(n.body,data.fixedBottom)&&!collision(n.caption,data.fixedBottom),'interfaz cubre acceso');}
}

(async()=>{
  const browser=await chromium.launch({headless:true});const results=[];
  try{
    const seedPage=await browser.newPage({viewport:{width:1280,height:720}});await prepare(seedPage);
    const samples=await seedPage.evaluate(()=>Array.from({length:48},(_,i)=>i+1).map(seed=>{const r=window.visual0873.make(seed);return {seed,nodes:r.map.flat().length,edges:r.links.flat(2).length,forks:r.links.flat().filter(x=>x.length>1).length,width:Math.max(...r.map.map(x=>x.length))};}));
    const complex=[...samples].sort((a,b)=>b.forks-a.forks||b.edges-a.edges||a.seed-b.seed).slice(0,5).map(x=>x.seed);
    const seeds=[...new Set([...complex,...samples.slice(0,19).map(x=>x.seed),47281])];
    await seedPage.close();console.log('Semillas',seeds,'Complejas',complex);
    for(const [width,height] of [[1920,1080],[1600,900],[1280,720]]){
      const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));await prepare(page);
      for(const seed of seeds){
        const expected=await page.evaluate(seed=>window.visual0873.open(seed),seed);
        await page.waitForFunction(s=>document.querySelector('.map-environment')?.dataset.layoutSeed===String(s),expected.layoutSeed);
        await waitVisible(page);
        await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('.map-environment img')].map(i=>i.decode()));});
        const initial=await read(page);checkGeometry(initial,expected);const metrics=connectionChecks(initial,expected);assert(initial.zoom>=.65&&initial.zoom<=.75,`zoom inicial ${initial.zoom}`);
        if(seed===47281||seed===complex[0]||seed===complex[1])await page.screenshot({path:path.join(out,`inicio_${seed}_${width}x${height}.png`)});
        await page.getByRole('button',{name:'Ver recorrido completo'}).click();await page.waitForTimeout(35);
        const overview=await read(page);assert.equal(overview.zoom,overview.minZoom);checkGeometry(overview,expected,true);connectionChecks(overview,expected);assert.equal(signature(overview),signature(initial));
        if(seed===47281||seed===complex[0]||seed===complex[1])await page.screenshot({path:path.join(out,`recorrido_${seed}_${width}x${height}.png`)});
        await page.getByRole('button',{name:'Centrar en posición actual'}).click();await page.waitForTimeout(35);
        assert.equal((await read(page)).zoom,initial.zoom);
        results.push({seed,width,height,nodes:expected.nodes,edges:expected.edges.length,widths:expected.stageWidths,crossings:expected.layout.crossings,originalCrossings:expected.layout.originalCrossings,initialZoom:initial.zoom,minZoom:overview.zoom,connections:metrics});
        if(seed===47281){
          const reopened=await page.evaluate(seed=>window.visual0873.open(seed),seed);await waitVisible(page);
          const regenerated=await read(page);checkGeometry(regenerated,reopened);connectionChecks(regenerated,reopened);assert.equal(signature(regenerated),signature(initial));
          results.at(-1).reopenedStable=true;
        }
        if(seed===complex[0]||seed===complex[1]){
          const branch=await page.evaluate(()=>window.visual0873.branch());
          await page.waitForFunction(step=>document.querySelector('.map-current-ring')&&[...document.querySelectorAll('.map-diorama[data-act="node"]')].some(n=>n.dataset.mapIndex.startsWith(`${step}:`)),branch.step);
          await waitVisible(page);await page.waitForTimeout(60);
          const focused=await read(page);checkGeometry(focused,{...expected,...branch});const branchMetrics=connectionChecks(focused,{...expected,...branch});if(focused.nodes.every((n,i)=>n.nameText===initial.nodes[i].nameText))assert.equal(signature(focused),signature(initial));
          assert(branchMetrics.states.available>0&&branchMetrics.states.walked>0&&branchMetrics.states.discarded>0&&branchMetrics.states.blocked>0);
          await page.screenshot({path:path.join(out,`bifurcacion_${seed}_${width}x${height}.png`)});
          const destination=page.locator('.map-diorama[data-act="node"]').first();await destination.focus();
          assert.equal(await page.locator('.map-bridge.map-connection-focus[data-state="available"]').count(),1);
          if(seed===complex[0])await page.screenshot({path:path.join(out,`ruta_destacada_${width}x${height}.png`)});
          await destination.blur();
          results.at(-1).branch={step:branch.step,accesses:branch.available.length,zoom:focused.zoom,connections:branchMetrics};
          // Primer plano de una arista disponible en zoom 200% mediante la cámara real.
          const active=page.locator('.map-bridge[data-state="available"] .map-stone').first();
          if(await active.count()){
            let b=await active.boundingBox();for(let i=0;i<11;i++){await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.wheel(0,-500);await page.waitForTimeout(20);b=await active.boundingBox();}
            assert.equal((await read(page)).zoom,2);const mid={x:width/2,y:height/2};
            await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(mid.x,mid.y,{steps:10});await page.mouse.up();await page.mouse.move(12,70);await page.waitForTimeout(120);
            const detail=await read(page);assert.equal(signature(detail),signature(focused));connectionChecks(detail,{...expected,...branch});
            await page.screenshot({path:path.join(out,`detalle_${seed}_${width}x${height}.png`)});
          }
        }
      }
      // Encuadre del jefe por interacción normal de cámara, sin alterar la partida.
      await page.getByRole('button',{name:'Ver recorrido completo'}).click();await page.waitForTimeout(340);
      const boss=page.locator('.map-diorama[data-art="dioramas/boss"]');let b=await boss.boundingBox();
      for(let i=0;i<4;i++){await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.wheel(0,-500);await page.waitForTimeout(70);b=await boss.boundingBox();}
      const mid={x:width/2,y:height/2};await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(mid.x,mid.y,{steps:10});await page.mouse.up();await page.waitForTimeout(60);
      await page.mouse.move(12,70);await page.waitForTimeout(120);
      await page.screenshot({path:path.join(out,`jefe_${width}x${height}.png`)});
      assert.deepEqual(errors,[]);await page.close();console.log(`${width}x${height}: ${seeds.length} semillas correctas`);
    }
    fs.writeFileSync(path.join(out,'validacion.json'),JSON.stringify({seeds,complex,samples,results},null,2));
    console.log('Validación completa',results.length);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
