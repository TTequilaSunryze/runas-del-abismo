import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Meta } from '../src/game/meta';

type Row = { name: string; updated_at: string; meta: Partial<Meta> };
const rows = new Map<string, Row>();
const store = new Map<string, string>();
let rejectInsert = false, full = false, fail = false, reads = 0, writes = 0;
let conflict: (() => void) | undefined;

vi.mock('../src/net/social', () => ({ goOnline: vi.fn(), goOffline: vi.fn() }));
vi.mock('../src/net/transport', () => ({ saveRun:async()=>!fail, supabase: () => ({
  auth: {
    getSession: async () => ({ data:{session:{user:{id:'ana'}}},error:fail?new Error('red'):null }),
    signInWithPassword: async ({ email }: {email:string}) => ({ data: { user: { id: email, user_metadata: { name: email } } } }),
    signOut: async () => ({ error: null }),
  },
  from: () => {
    let patch: Partial<Row> | undefined;
    const where: Record<string,string> = {};
    const query = {
      select: () => query,
      eq: (k:string, v:string) => { where[k]=v; return query; },
      update: (v:Partial<Row>) => { patch=structuredClone(v); return query; },
      insert: (v:Row & {user_id:string}) => {
        if (!rejectInsert) rows.set(v.user_id,structuredClone({...v,updated_at:new Date().toISOString()}));
        where.user_id=v.user_id;
        return query;
      },
      single: async () => rejectInsert ? {data:null,error:{message:'duplicado'}} : query.maybeSingle(),
      maybeSingle: async ():Promise<{data:Row|null;error:unknown}> => {
        if (fail) return {data:null,error:{message:'network'}};
        if (patch && conflict) { const other=conflict;conflict=undefined;other(); }
        const row=rows.get(where.user_id);
        if (!patch) reads++;
        if (patch && row) {
          if (where.updated_at && where.updated_at!==row.updated_at) return {data:null,error:null};
          writes++;
          Object.assign(row,patch);
        }
        return {data:structuredClone(row??null),error:null};
      },
      then: (done:(v:unknown)=>unknown) => query.maybeSingle().then(done),
    };
    return query;
  },
}) }));

const local = (id:string|null='ana'):Partial<Meta> => ({
  v:1,acct:id,ecos:300,t:5,achievements:['victoria'],mastery:{zorro:300},maxAsc:1,
  stats:{runs:5,wins:1,kills:22,bosses:2,bestZone:4},
});
const remote = (id='ana',t=8):Row => ({
  name:id,updated_at:'2026-01-01T00:00:00Z',
  meta:{v:1,acct:id,t,ecos:250,achievements:['rico'],mastery:{arquero:120},stats:{runs:3,wins:0,kills:30,bosses:0,bestZone:1}},
});
beforeEach(()=>{
  vi.resetModules(); vi.useFakeTimers(); store.clear(); rows.clear();
  rejectInsert=full=fail=false; reads=writes=0; conflict=undefined;
  vi.stubGlobal('localStorage',{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>{
    if(full) throw new Error('quota');
    store.set(k,v);
  },removeItem:(k:string)=>store.delete(k)});
});
afterEach(()=>{ vi.clearAllTimers(); vi.useRealTimers(); vi.unstubAllGlobals(); });
async function open(){
  const m=await import('../src/game/meta');
  const account=await import('../src/net/account');
  return {...m,...account};
}
for(const t of [3,5,8])it('403 · unión completa con fecha remota '+t,async()=>{
  store.set('rda_meta',JSON.stringify(local()));
  rows.set('ana',remote('ana',t));
  const {signIn,meta}=await open();
  expect(await signIn('ana','')).toBeNull();
  await vi.advanceTimersByTimeAsync(2000);
  for (const m of [meta(),rows.get('ana')!.meta]) {
    expect(m.achievements).toEqual(expect.arrayContaining(['rico','victoria']));
    expect(m.mastery).toEqual({zorro:300,arquero:120});
    expect(m.maxAsc).toBe(1);
    expect(m.stats).toMatchObject({runs:5,wins:1,kills:30,bosses:2,bestZone:4});
    expect(m.ecos).toBe(300);
  }
},15000);
it('411 · entrar con otra cuenta no hereda la anterior',async()=>{
  store.set('rda_meta',JSON.stringify(local()));
  rows.set('bea',remote('bea'));
  const {signIn,meta}=await open();
  expect(await signIn('bea','')).toBeNull();
  expect(meta().achievements).toEqual(['rico']);
  expect(meta().ecos).toBe(250);
  expect(meta().maxAsc).toBe(0);
});
it('412 · un perfil cortado queda recuperable antes de cualquier escritura',async()=>{
  const text='{"ecos":352,';
  store.set('rda_meta',text);
  const {saveMeta}=await open();
  saveMeta();
  expect([...store.values()]).toContain(text);
});

it('403 · una actualización entre lectura y escritura obliga a releer', async()=>{
  const {signIn,saveMeta,meta}=await open();
  rows.set('ana',remote());
  await signIn('ana','');
  meta().mastery.zorro=500;
  saveMeta();
  conflict=()=>{
    const r=rows.get('ana')!;
    r.updated_at='2026-03-01T00:00:00Z';
    r.meta.achievements!.push('otro');
    r.meta.mastery!.zorro=210;
  };
  await vi.advanceTimersByTimeAsync(2000);
  expect(reads).toBe(3);
  expect(writes).toBe(1);
  expect(rows.get('ana')!.meta.mastery).toMatchObject({zorro:500,arquero:120});
  expect(meta().achievements).toContain('otro');
});
it('403 · dos dispositivos independientes desconectados, sincronización en ambas direcciones',async()=>{
  rows.set('ana',remote());
  const a=await open();
  await a.signIn('ana','');
  const firstDevice=new Map(store);
  vi.resetModules(); store.clear();
  const b=await open();
  await b.signIn('ana','');
  const switchTo=(device:Map<string,string>)=>{store.clear();for(const [k,v] of device)store.set(k,v);};
  b.meta().achievements.push('b'); b.meta().mastery.guerrero=65;
  b.meta().stats.wins=4; b.meta().maxAsc=2; b.saveMeta();
  await b.signOut();
  const secondDevice=new Map(store);
  switchTo(firstDevice);
  a.meta().achievements.push('a'); a.meta().mastery.zorro=320;
  a.meta().stats.kills=55; a.saveMeta();
  await a.signOut();
  switchTo(secondDevice);
  await b.signIn('ana','');
  expect(b.meta().achievements.sort()).toEqual(['a','b','rico']);
  expect(b.meta().mastery).toMatchObject({zorro:320,guerrero:65,arquero:120});
  expect(b.meta().stats).toMatchObject({kills:55,wins:4});
  expect(b.meta().maxAsc).toBe(2);
});
it('403 · el ingreso común y las compras repetidas se contabilizan una vez',async()=>{
  const {meta,mergeMeta}=await open();
  const a=structuredClone(meta()),b=structuredClone(a);
  a.credits={'contract/comun':10,'run/uno':35};
  b.credits={'contract/comun':10,'run/dos':55};
  a.ecos=145;b.ecos=165;
  const ab=mergeMeta(a,b),ba=mergeMeta(b,a);
  expect(ab.ecos).toBe(200);
  expect(ba.ecos).toBe(200);
  expect(mergeMeta(ab,ba).ecos).toBe(200);
  expect(mergeMeta(ab,a).ecos).toBe(200);
});
it('403 · dos cachés cambian antes de recibir storage',async()=>{
  store.set('rda_meta',JSON.stringify(local(null)));
  const a=await open();
  a.meta().achievements.push('a');
  vi.resetModules();
  const b=await open();
  b.meta().achievements.push('b');
  a.saveMeta(); b.saveMeta(); a.saveMeta();
  expect(a.meta().achievements.sort()).toEqual(['a','b','victoria']);
  expect(JSON.parse(store.get('rda_meta')!).achievements.sort()).toEqual(['a','b','victoria']);
});
it('411 · invitado, alta de A, salida sin red, B, regreso a A y recarga',async()=>{
  const api=await open();
  api.meta().achievements.push('invitado');
  api.meta().ecos=117;
  api.saveMeta();
  expect(await api.signIn('ana','')).toBeNull();
  api.meta().mastery.zorro=520; api.saveMeta();
  fail=true;
  expect(await api.signOut()).toBeNull();
  expect(api.meta().achievements).toEqual([]);
  fail=false;
  expect(await api.signIn('bea','')).toBeNull();
  expect(api.meta().ecos).toBe(0);
  expect(api.meta().mastery).toEqual({});
  api.meta().achievements.push('solo-bea');api.saveMeta();
  await api.signOut();
  vi.resetModules();
  const back=await open();
  await back.signIn('ana','');
  expect(back.meta().mastery.zorro).toBe(520);
  expect(back.meta().achievements).toEqual(['invitado']);
  expect(back.meta().ecos).toBe(117);
  expect(rows.get('bea')!.meta.achievements).toEqual(['solo-bea']);
});
it('411 · la pestaña anterior no puede escribir en la cuenta nueva',async()=>{
  const a=await open();
  await a.signIn('ana','');
  vi.resetModules();
  const b=await open();
  await b.signIn('bea','');
  const before=store.get('rda_meta');
  a.meta().ecos=1000;
  expect(a.saveMeta()).toBe(false);
  await vi.advanceTimersByTimeAsync(1600);
  expect(JSON.parse(store.get('rda_meta')!).ecos).toBe(0);
  expect(JSON.parse(before!).acct).toBe('bea');
  expect(rows.get('bea')!.meta.ecos).toBe(0);
});
it('412 · sin espacio para respaldo no se toca el original ni se escribe en la nube',async()=>{
  const text=JSON.stringify(local());
  store.set('rda_meta',text); rows.set('ana',remote());
  const {signIn}=await open();
  const {saveIssues}=await import('../src/game/saveStatus');
  full=true;
  expect(await signIn('ana','')).not.toBeNull();
  expect(store.get('rda_meta')).toBe(text);
  expect(writes).toBe(0);
  expect(saveIssues().some(([k])=>k==='backup')).toBe(true);
});
it.each(['{','null','{"v":99,"ecos":900}','{"v":1,"ecos":3,"mastery":"mal"}'])('412 · preserva el original ilegible %s incluso sin cuota',async text=>{
  store.set('rda_meta',text);
  const {saveMeta}=await open();
  full=true; expect(saveMeta()).toBe(false);
  expect(store.get('rda_meta')).toBe(text);
  full=false; expect(saveMeta()).toBe(true);
  expect([...store.entries()].some(([k,v])=>k.startsWith('rda_meta:recovery:')&&v===text)).toBe(true);
  const {saveIssues}=await import('../src/game/saveStatus');
  expect(saveIssues().map(([k])=>k)).toEqual(['corrupt']);
});
it('412 · fallo de nube visible y reintento sin perder las modificaciones posteriores',async()=>{
  const {signIn,meta,saveMeta}=await open();
  const {saveIssues}=await import('../src/game/saveStatus');
  rows.set('ana',remote());
  await signIn('ana','');
  meta().ecos=400;saveMeta();
  fail=true;await vi.advanceTimersByTimeAsync(1800);
  expect(saveIssues().map(([id])=>id)).toContain('cloud');
  expect(rows.get('ana')!.meta.ecos).toBe(250);
  meta().maxAsc=4;saveMeta();fail=false;
  await vi.advanceTimersByTimeAsync(4000);
  expect(saveIssues()).toEqual([]);
  expect(rows.get('ana')!.meta).toMatchObject({ecos:400,maxAsc:4});
});
it('412 · el perfil remoto incompatible se deja intacto',async()=>{
  const api=await open();
  const row=remote();row.meta.v=4 as 1;
  rows.set('ana',row);
  expect(await api.signIn('ana','')).not.toBeNull();
  expect(rows.get('ana')!.meta.v).toBe(4);
  expect(writes).toBe(0);
});
it('412 · el rechazo del guardado de sala se notifica y se retira al confirmar',async()=>{
  const {persistRoom}=await import('../src/game/roomSave');
  const {saveIssues}=await import('../src/game/saveStatus');
  const {newRun}=await import('../src/game/run');
  const r=newRun('TEST',496,[{name:'a',owner:'a',cls:'zorro',routes:['base']}]);
  const rejected=vi.fn();
  fail=true;
  persistRoom(r,'',rejected); await vi.advanceTimersByTimeAsync(1);
  expect(rejected).toHaveBeenCalledOnce();
  expect(saveIssues().map(([k])=>k)).toContain('room');
  fail=false;persistRoom(r,'',rejected);await vi.advanceTimersByTimeAsync(1);
  expect(saveIssues()).toEqual([]);
});
it('420 · la segunda pestaña no sustituye ni borra una partida abierta',async()=>{
  let held=false;
  vi.stubGlobal('navigator',{locks:{request:async(_k:string,_o:unknown,fn:(lock:unknown)=>Promise<void>)=>{
    if (held) return fn(null);
    held=true; await fn({}); held=false;
  }}});
  const first=await import('../src/game/soloLock');
  expect(await first.acquireSolo()).toBe(true);
  store.set('rda_snap','original');
  vi.resetModules();
  const second=await import('../src/game/soloLock');
  const {saveSnapshot,clearSnapshot}=await import('../src/game/snapshot');
  expect(await second.acquireSolo()).toBe(false);
  saveSnapshot({code:'OTRA',local:true,host:true},true);clearSnapshot(true);
  expect(store.get('rda_snap')).toBe('original');
  first.releaseSolo(); await Promise.resolve();
  expect(await second.acquireSolo()).toBe(true);
  second.releaseSolo();
});

it('403 · dos finales de la misma clase suman experiencia y bajas una sola vez', async()=>{
  const {meta,mergeMeta,settle,replaceMeta}=await open();
  const {newRun}=await import('../src/game/run');
  const base=structuredClone(meta());
  base.mastery.zorro=110;
  base.stats.runs=3;
  function branch(code:string){
    replaceMeta(structuredClone(base));
    const r=newRun(code,496,[{name:'a',owner:'a',cls:'zorro',routes:['base']}]);
    r.phase='lost';
    r.step=4;
    r.heroes[0].stats.kills=3;
    expect(settle(r,'a')).not.toBeNull();
    return structuredClone(meta());
  }
  const a=branch('AAAA'), b=branch('BBBB');
  const xp=a.mastery.zorro+b.mastery.zorro-110;
  expect(xp).toBeGreaterThan(a.mastery.zorro);
  for (const merged of [mergeMeta(a,b),mergeMeta(b,a),mergeMeta(mergeMeta(a,b),a)]) {
    expect(merged.stats).toMatchObject({runs:5,kills:6});
    expect(merged.mastery.zorro).toBe(xp);
    expect(merged.ecos).toBe(Object.values(merged.credits!).reduce((x,y)=>x+y,0));
  }
});
it('403 · quitar y volver a añadir no se deshace por una copia antigua',async()=>{
  const {meta,mergeMeta,setMembership}=await open();
  const a=structuredClone(meta());
  a.friends=['Juan'];
  const b=structuredClone(a);
  setMembership(b,'friend/juan',false);
  b.friends=[];
  expect(mergeMeta(a,b).friends).toEqual([]);
  setMembership(a,'friend/juan',false);
  setMembership(a,'friend/juan',true);
  expect(mergeMeta(b,a).friends).toEqual(['Juan']);
});
it('411 · separa expediciones por cuenta y conserva la antigua en su ubicación',async()=>{
  const {signIn,signOut}=await open();
  const {saveSnapshot,readSolo}=await import('../src/game/snapshot');
  const {newRun}=await import('../src/game/run');
  function play(code:string){
    const run=newRun(code,496,[{name:'a',owner:'a',cls:'zorro',routes:['base']}]);
    saveSnapshot({code,local:true,host:true,run},true);
  }
  play('AAAA');
  const original=store.get('rda_snap');
  expect(await signIn('ana','')).toBeNull();
  expect(readSolo()).toMatchObject({state:'ok',snap:{code:'AAAA'}});
  await signOut();
  expect(readSolo().state).toBe('none');
  expect(await signIn('bea','')).toBeNull();
  expect(readSolo().state).toBe('none');
  play('BBBB');
  await signOut();
  expect(await signIn('ana','')).toBeNull();
  expect(readSolo()).toMatchObject({state:'ok',snap:{code:'AAAA'}});
  expect(store.get('rda_snap')).toBe(original);
  await signOut();
  await signIn('bea','');
  expect(readSolo()).toMatchObject({state:'ok',snap:{code:'BBBB'}});
});
it('411 · una creación rechazada conserva el perfil de invitado sin titular',async()=>{
  const {signIn,meta,saveMeta}=await open();
  meta().ecos=123;
  saveMeta();
  const before=store.get('rda_meta');
  rejectInsert=true;
  expect(await signIn('ana','')).toBeTruthy();
  expect(store.get('rda_meta')).toBe(before);
  expect(store.has('rda_original_profile')).toBe(false);
  expect(meta().acct).toBeNull();
});
it('412 · un arranque sin red vuelve a sincronizar al reconectar',async()=>{
  const events=new EventTarget();
  vi.stubGlobal('window',events);
  const api=await open();
  rows.set('ana',remote());
  fail=true;
  await api.restoreAccount();
  expect(api.currentAccount()).toBeNull();
  fail=false;
  events.dispatchEvent(new Event('online'));
  await vi.advanceTimersByTimeAsync(2000);
  expect(api.currentAccount()?.id).toBe('ana');
  expect(api.meta().achievements).toContain('rico');
});
it('412 · si el final no cabe se conserva la sala hasta la confirmación remota',async()=>{
  const {newRun}=await import('../src/game/run');
  const {identify}=await import('../src/game/cooperation');
  const {keepFinal,confirmFinal,onSnapshotFail}=await import('../src/game/snapshot');
  const run=newRun('TEST',496,[{name:'a',owner:'a',cls:'zorro',routes:['base']}]);
  identify(run,'a','partida');
  const text=JSON.stringify({code:run.code,expedition:run.coop!.id,local:false,at:Date.now()});
  store.set('rda_room',text);
  const warning=vi.fn();
  onSnapshotFail(warning);
  run.phase='lost';
  full=true;
  keepFinal(run);
  expect(store.get('rda_room')).toBe(text);
  expect(warning).toHaveBeenCalledOnce();
  full=false;
  confirmFinal(run,'');
  expect(store.has('rda_room')).toBe(false);
});
