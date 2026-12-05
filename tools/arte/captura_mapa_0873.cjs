/* Prueba focalizada de composición y cámara: juego real, 20+ semillas, tres tamaños. */
const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const url=process.env.RDA_MAP_URL||'http://127.0.0.1:5188/';
const out=process.argv[2]||'docs/evidencia/ART.UI.08.7.3';
fs.mkdirSync(out,{recursive:true});

async function prepare(page) {
  await page.goto(`${url}?local&p=map0873`);
  await page.waitForFunction(()=>document.getElementById('app')?.children.length);
  await page.evaluate(async()=>{
    const g=await import('/src/game/run.ts'), {ui}=await import('/src/ui/ctx.ts');
    const {Session}=await import('/src/game/session.ts'),{joinRoom}=await import('/src/net/transport.ts');
    const {relicOfferKey}=await import('/src/game/relicLoot.ts');
    const {composeMap}=await import('/src/ui/mapComposition.ts');
    function make(seed){return g.newRun(`ART0873-${seed}`,seed,[{owner:ui.myId,name:'Alaric',cls:'pistolero',routes:['base']}],{abyss:true});}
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
      nodes:[...viewport.querySelectorAll('.map-diorama')].map(e=>({id:e.dataset.mapIndex,art:e.dataset.art,x:Number(e.dataset.surfaceX),y:Number(e.dataset.surfaceY),scale:Number(e.dataset.artScale),action:e.dataset.act==='node',body:rect(e),caption:rect(e.querySelector('.map-diorama-caption')),name:rect(e.querySelector('.map-diorama-name')),state:rect(e.querySelector('.map-state'))})),
      edges:[...viewport.querySelectorAll('.map-bridge')].map(e=>e.dataset.edge).sort(),run:JSON.stringify(window.visual0873.run),pan:document.querySelector('.map-world').style.transform};
  });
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
        const initial=await read(page);checkGeometry(initial,expected);assert(initial.zoom>=.65&&initial.zoom<=.75,`zoom inicial ${initial.zoom}`);
        if(seed===47281||seed===complex[0]||seed===complex[1])await page.screenshot({path:path.join(out,`inicio_${seed}_${width}x${height}.png`)});
        await page.getByRole('button',{name:'Ver recorrido completo'}).click();await page.waitForTimeout(35);
        const overview=await read(page);assert.equal(overview.zoom,overview.minZoom);checkGeometry(overview,expected,true);
        if(seed===47281||seed===complex[0]||seed===complex[1])await page.screenshot({path:path.join(out,`recorrido_${seed}_${width}x${height}.png`)});
        await page.getByRole('button',{name:'Centrar en posición actual'}).click();await page.waitForTimeout(35);
        assert.equal((await read(page)).zoom,initial.zoom);
        results.push({seed,width,height,nodes:expected.nodes,edges:expected.edges.length,widths:expected.stageWidths,crossings:expected.layout.crossings,originalCrossings:expected.layout.originalCrossings,initialZoom:initial.zoom,minZoom:overview.zoom});
        if(seed===complex[0]||seed===complex[1]){
          const branch=await page.evaluate(()=>window.visual0873.branch());
          await page.waitForFunction(step=>document.querySelector('.map-current-ring')&&[...document.querySelectorAll('.map-diorama[data-act="node"]')].some(n=>n.dataset.mapIndex.startsWith(`${step}:`)),branch.step);
          await waitVisible(page);await page.waitForTimeout(60);
          const focused=await read(page);checkGeometry(focused,{...expected,...branch});
          await page.screenshot({path:path.join(out,`bifurcacion_${seed}_${width}x${height}.png`)});
          results.at(-1).branch={step:branch.step,accesses:branch.available.length,zoom:focused.zoom};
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
