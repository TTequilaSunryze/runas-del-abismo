// node docs/evidencia/RDA_1_0_06/resumir.cjs antes final antesIA finalIA grupos
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const groups=process.argv.slice(2);
const csv=['muestra,bot,clases,partidas,z1,z2,z3,z4,prior_gana,prior_intentos,planidera_gana,planidera_intentos,errores,semillas_victoria'];
for (const label of groups) {
  const dir=path.join(os.tmpdir(),'rda106-'+label);
  const agg=[];
  function report(name, rows) {
    const fights=rows.flatMap(r=>r.fights.filter(t=>t.kind==='boss'));
    const wins=rows.filter(r=>r.end==='won');
    const cleared=[0,1,2,3].map(z=>fights.filter(t=>t.zone===z && t.over==='win').length);
    if(wins.length!==cleared[3]) throw Error('Discrepancia entre Z4 y el cierre de la expedición');
    const z1=['prior','planidera'].flatMap(b=>{
      const f=fights.filter(t=>t.boss===b);
      return [f.filter(t=>t.over==='win').length,f.length];
    });
    const errors=rows.filter(r=>r.err || !['won','lost'].includes(r.end)).length;
    csv.push([label,rows[0].mode,name,rows.length,...cleared,...z1,errors,name==='total'?'':wins.map(r=>r.seed).join(' ')].join(','));
  }
  for(const file of fs.readdirSync(dir).filter(f=>f.endsWith('.jsonl')).sort()) {
    const rows=fs.readFileSync(path.join(dir,file),'utf8').trim().split('\n').map(r=>JSON.parse(r));
    if(rows.some((r,i)=>r.seed!==rows[0].seed+i || r.assists || r.asc!==0 || r.policy!=='media')) throw Error('Serie incorrecta '+file);
    if(agg.length && (agg[0].seed!==rows[0].seed || agg.at(-1).seed!==rows.at(-1).seed)) throw Error('Muestra incompleta '+file);
    report(file.slice(0,-6),rows);agg.push(...rows);
  }
  report('total',agg);
  console.log(csv.at(-1));
}
fs.writeFileSync(path.join(__dirname,'resultados.csv'),csv.join('\n')+'\n');
