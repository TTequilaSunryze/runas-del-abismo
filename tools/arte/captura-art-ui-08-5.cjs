const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const out=process.env.ART085_EVIDENCE||'docs/evidencia/ART.UI.08.5.C';
fs.mkdirSync(out,{recursive:true});
const url='http://127.0.0.1:5185/art-ui-08-5.html';
const cases=['hechizos','hechizo1','hechizo2','largos','runas','evoluciones','reliquia','voto','botin','espera'];
(async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    for(const [width,height] of [[1280,720],[1920,1080]]){
      const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
      const errors=[]; page.on('pageerror',e=>errors.push(String(e)));
      const measurements={};
      for(const scenario of cases){
        await page.goto(`${url}?vista=${scenario}`);
        await page.locator('.reward-chamber').waitFor();
        await page.evaluate(async()=>{ await document.fonts.ready; await Promise.all([...document.images].map(i=>i.decode())); });
        const geom=()=>page.locator('.master-card').evaluateAll(cards=>cards.map(c=>{
          const r=c.getBoundingClientRect(); const box=(e)=>{const a=e.getBoundingClientRect();return [a.x-r.x,a.y-r.y,a.width,a.height]};
          return {id:c.dataset.cardId,card:[r.width,r.height],areas:['.mc-heading','.mc-art','.mc-primary','.mc-body','.mc-footer','.mc-action'].map(s=>box(c.querySelector(s)))};
        }));
        const before=await geom();
        if(scenario==='hechizo1'||scenario==='hechizo2'||scenario==='largos') assert.deepEqual(before[0].card,measurements.hechizos[0].card,scenario+' igual tamaño con diferente cantidad');
        for(const x of before) { assert.deepEqual(x.card,before[0].card,scenario+' dimensiones'); assert.deepEqual(x.areas,before[0].areas,scenario+' estructura'); }
        assert(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1 && document.documentElement.scrollWidth<=innerWidth+1),scenario+' sin scroll global');
        assert(await page.locator('.rs-choices').evaluate(area=>{const r=area.getBoundingClientRect();return [...area.querySelectorAll('.master-card')].every(c=>{const b=c.getBoundingClientRect();return b.top>=r.top-1&&b.bottom<=r.bottom+1&&b.left>=r.left-1&&b.right<=r.right+1;});}),scenario+' cartas dentro de la zona');
        for(const b of await page.locator('.mc-action').all()) {const r=await b.boundingBox(); assert(r && r.y+r.height<=height && r.y>=0,scenario+' botón visible');}
        await page.screenshot({path:`${out}/${scenario}-${width}.png`});
        if(before.length){
          await page.locator('.master-card').first().hover(); assert.deepEqual(await geom(),before,scenario+' geometría tras hover');
          await page.locator('.mc-action').first().focus(); await page.keyboard.press('Enter');
          assert.deepEqual(await geom(),before,scenario+' geometría tras selección');
          await page.locator('.mc-inspect').first().click(); await page.locator('.mc-detail-dialog[open]').waitFor();
          if(scenario==='largos') await page.screenshot({path:`${out}/consulta-${width}.png`});
          await page.locator('.mc-detail-dialog .mc-inspect').click();
          assert.deepEqual(await geom(),before,scenario+' geometría tras consulta');
        }
        measurements[scenario]=before;
      }
      assert.deepEqual(errors,[]);
      assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
      await page.emulateMedia({reducedMotion:'no-preference'}); await page.goto(`${url}?vista=runas`);
      await page.locator('.master-card').first().waitFor();
      const rect=()=>page.locator('.master-card').evaluateAll(cs=>cs.map(c=>{const b=c.getBoundingClientRect();return [b.x,b.y,b.width,b.height]}));
      const initial=await rect(); await page.waitForTimeout(1000); assert.deepEqual(await rect(),initial,'la animación de rareza no mueve las cartas');
      fs.writeFileSync(`${out}/mediciones-${width}.json`,JSON.stringify(measurements,null,2));
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
