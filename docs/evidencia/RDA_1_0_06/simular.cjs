// Desde la raíz del proyecto: node docs/evidencia/RDA_1_0_06/simular.cjs antes greedy 30
// Usa los dos guiones de la auditoría sin cambiar sus decisiones. Procesos aislados por héroe.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const {spawn} = require('node:child_process');
const [label, mode='greedy', count='30', from='1000', choice=''] = process.argv.slice(2);
if (!label || !/^[a-z0-9_-]+$/i.test(label) || !['greedy','champ','fuerte'].includes(mode)) throw Error('Se requiere una etiqueta y una política');
const temp = fs.mkdtempSync(path.join(os.tmpdir(),'rda106-'));
const input = path.join(__dirname,'../RDA_1_0_01/scripts');
const driver=mode==='fuerte'?'fuerte':'sim';
for(const f of ['bot',driver]){
  let code = fs.readFileSync(path.join(input,f+'.ts.txt'),'utf8').replaceAll('/home/user/runas-del-abismo/',process.cwd().replaceAll('\\','/')+'/');
  // Solo omitir variantes idénticas. P. ej. la región solo se lee en Sacrificio.
  if(f==='bot' && !process.env.RDA_EXHAUSTIVO) code=code
    .replace("if (id.startsWith('b2_'))", "if (SPELLS[id]?.special==='b2sacrifice')")
    .replace("if (id.startsWith('p2_'))", "if (['p2init','p2reload','p2fusion','p2step'].includes(SPELLS[id]?.special??''))")
    .replace("if (id.startsWith('z2_'))", "if (['z2_transmutacion','z2_espejo','z2_maldicion','z2_eclipse'].includes(id))");
  fs.writeFileSync(path.join(temp,f+'.ts'),code);
}
const file = path.join(temp,'sim.cjs');
require('esbuild').buildSync({entryPoints:[path.join(temp,driver+'.ts')],outfile:file,bundle:true,platform:'node',format:'cjs',define:{'import.meta.env':'{}'}});
const all=['zorro','esferas','acechador','carcelero','barbaro','arquitecto','pistolero','arquero'];
const out = path.join(os.tmpdir(),'rda106-'+label);
fs.mkdirSync(out,{recursive:true});
console.log(out);
const jobs=choice?choice.split(','):['barbaro','pistolero','zorro',...all.filter(x=>!['barbaro','pistolero','zorro'].includes(x))];
async function worker() {
  while(jobs.length){
    const hero=jobs.shift();
    if (!hero.split('+').every(x=>all.includes(x))) throw Error('Clase desconocida');
    const dest=path.join(out,hero+'.jsonl');
    fs.writeFileSync(dest,'');
    await new Promise((ok,fail)=>{
      const args=mode==='fuerte' ? [hero,from,count,'12',dest,'300000'] : [mode,hero,from,count,'media','0',dest];
      const child=spawn(process.execPath,[file,...args],{stdio:'inherit',windowsHide:true});
      child.on('exit',code=>code===0?ok():fail(Error('Salida '+code)));
    });
    const data=fs.readFileSync(dest,'utf8').trim().split('\n').map(x=>JSON.parse(x));
    console.log(hero, data.length, 'pasan Z1-Z4', [0,1,2,3].map(z=>data.filter(x=>x.fights.some(f=>f.zone===z&&f.kind==='boss'&&f.over==='win')).length), 'victorias',data.filter(x=>x.end==='won').length,'errores',data.filter(x=>x.err).length, data.find(x=>x.err)?.err.slice(0,100)??'');
  }
}
Promise.all(Array.from({length:Math.min(6,jobs.length)},worker)).catch(e=>{console.error(e);process.exitCode=1;});
