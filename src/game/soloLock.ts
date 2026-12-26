import { saved, warnSave } from './saveStatus';

// El bloqueo vive mientras la pestaña juega. No modifica la edad del guardado.
const key = 'rda_snap:writer';
const margin = 18000;
let unlock: (() => void) | undefined;
let owner = '';
let requesting = false;
let guarded = false;

function conflict(): false {
  warnSave('solo','La expedición está abierta en otra pestaña. Vuelve al menú allí antes de continuar aquí.');
  return false;
}
function lease(): { id:string; until:number } | null {
  const value = localStorage.getItem(key);
  return value ? JSON.parse(value) : null;
}
function renew(): void {
  localStorage.setItem(key,JSON.stringify({id:owner,until:Date.now()+margin}));
}

/** En navegadores sin Web Locks, verificar también la marca antes de cada escritura. */
export function ownsSolo(): boolean {
  if (!guarded) return true;
  try {
    if (unlock && (!owner || lease()?.id===owner)) return true;
  } catch { /* se bloquea por precaución */ }
  return conflict();
}

export async function acquireSolo(): Promise<boolean> {
  if (requesting || unlock) return false;
  requesting = guarded = true;
  try {
    if (typeof navigator !== 'undefined' && navigator.locks) {
      return await new Promise<boolean>((resolve,reject) => {
        void navigator.locks.request(key,{ifAvailable:true},lock=>{
          if (!lock) { resolve(conflict()); return; }
          saved('solo');
          return new Promise<void>(done=>{ unlock=done; resolve(true); });
        }).catch(reject);
      });
    }
    const active = lease();
    if (active && active.until>Date.now()) return conflict();
    owner = crypto.randomUUID();
    renew();
    await new Promise(resolve=>setTimeout(resolve,80));
    if (lease()?.id!==owner) return conflict();
    const interval = setInterval(()=>{
      try { if (ownsSolo()) renew(); } catch { conflict(); }
    },margin/3);
    unlock = ()=>{
      clearInterval(interval);
      if (lease()?.id===owner) localStorage.removeItem(key);
    };
    saved('solo');
    return true;
  } catch {
    warnSave('solo','No se pudo reservar el guardado. Comprueba los permisos del navegador.');
    return false;
  } finally { requesting=false; }
}
export function releaseSolo(): void {
  try { unlock?.(); } catch { /* la marca de reserva caduca por sí sola */ }
  unlock=undefined;
  owner='';
}
