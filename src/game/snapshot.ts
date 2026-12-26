import { profileSlot } from './meta';
// Copia local de la partida en curso para poder volver tras cerrar el juego, una desconexión o una recarga.
import { ownsSolo, releaseSolo } from './soloLock';
import { saved, warnSave } from './saveStatus';
import { loadable, type RunState } from './run';

/**
 * Expedición en solitario: se conserva hasta que el jugador la termina, la abandona o la sustituye. Las versiones
 * anteriores guardaban aquí también la última sala en línea; se distinguen por `local`.
 */
const SOLO = 'rda_snap';
/** Última sala en línea. Va aparte para que jugar en grupo nunca pise la expedición en solitario. */
const ROOM = 'rda_room';
/** Cuánto tiempo se puede volver a una sala en línea interrumpida. No afecta a las expediciones en solitario. */
export const ROOM_TTL = 30 * 60 * 1000;

export interface Snapshot {
  code: string;
  host: boolean;
  /** partida en solitario (sin sala en línea) */
  local: boolean;
  /** estado completo (solo el anfitrión, que es quien lleva la partida) */
  run?: RunState;
  expedition?: string;
  owner?: string;
  at: number;
}

/** Lo que hay guardado en solitario: nada, una expedición que se puede continuar o una que no se puede abrir. */
export type SoloSave = { state: 'none' } | { state: 'ok'; snap: Snapshot & { run: RunState } } | { state: 'broken' };

let last = 0;
let pending: Omit<Snapshot, 'at'> | null = null;
let failed = false;
let onFail: () => void = () => {};

/** Avisa la primera vez que el navegador no deja guardar (almacenamiento lleno o bloqueado). */
export function onSnapshotFail(cb: () => void): void { onFail = cb; }

/** Guarda la partida (como mucho una vez por segundo). */
export function saveSnapshot(s: Omit<Snapshot, 'at'>, immediate = false): void {
  if (s.local && !ownsSolo()) return;
  if (pending && (pending.local !== s.local || pending.code !== s.code)) flush();
  pending = s;
  const now = Date.now();
  if (!immediate && now - last < 1000) { setTimeout(flush, 1000); return; }
  flush();
}

function flush(): void {
  if (!pending || (pending.local && !ownsSolo())) return;
  last = Date.now();
  // setItem sustituye el valor entero o falla sin tocarlo: si no cabe, la copia anterior sigue ahí
  try { localStorage.setItem(profileSlot(pending.local ? SOLO : ROOM), JSON.stringify({ ...pending, at: last })); failed = false; saved('snapshot'); }
  catch { if (!failed) { failed = true; onFail(); } }
  pending = null;
}

// lo último que se jugó antes de cerrar la pestaña también se guarda
export function closeSolo(): void {
  if (pending?.local) flush();
  releaseSolo();
}
if (typeof window !== 'undefined') addEventListener('pagehide', () => { flush(); releaseSolo(); });

const raw = (key: string): string | null => { try { return localStorage.getItem(profileSlot(key)); } catch {
  warnSave('snapshot','No se puede leer el guardado del navegador. Revisa los permisos antes de jugar.');
  return null;
} };
const parse = (text: string | null): Partial<Snapshot> | null => {
  try { const v: unknown = JSON.parse(text ?? 'null'); return v && typeof v === 'object' ? v : null; } catch { return null; }
};

/** Borra la copia en solitario o la de la sala en línea; nunca las dos a la vez. */
export function clearSnapshot(local: boolean): void {
  if (local && !ownsSolo()) return;
  if (pending?.local === local) pending = null;
  try {
    if (local) localStorage.removeItem(profileSlot(SOLO));
    else {
      localStorage.removeItem(profileSlot(ROOM));
      if (parse(raw(SOLO))?.local === false) localStorage.removeItem(profileSlot(SOLO)); // sala de una versión anterior
    }
  } catch { onFail(); }
}

/** La expedición en solitario, sin límite de tiempo. Leerla no cambia lo guardado, aunque no se pueda abrir. */
export function readSolo(): SoloSave {
  const text = raw(SOLO);
  if (text === null) return { state: 'none' };
  const s = parse(text);
  if (s?.local === false) return { state: 'none' };
  if (typeof s?.code !== 'string' || !loadable(s.run ?? null)) return { state: 'broken' };
  if (s.run!.phase === 'won' || s.run!.phase === 'lost') return { state: 'none' }; // ya terminó
  return { state: 'ok', snap: { code: s.code, host: true, local: true, run: s.run as RunState, at: Number(s.at) || 0 } };
}

/** La sala en línea interrumpida, si es de hace menos de 30 minutos. */
export function readRoom(): Snapshot | null {
  const old = parse(raw(SOLO));
  const s = parse(raw(ROOM)) ?? (old?.local === false ? old : null);
  if (!s || typeof s.code !== 'string' || typeof s.at !== 'number' || Date.now() - s.at > ROOM_TTL) return null;
  if (pendingFinal(s.code)?.coop?.id && pendingFinal(s.code)?.coop?.id===s.run?.coop?.id) return null;
  if (s.run?.phase==='lost'||s.run?.phase==='won'||isClosed(s.expedition ?? s.run?.coop?.id)) return null;
  return s as Snapshot;
}

/** Sala que este navegador aloja en la nube (la clave permite seguir guardándola). */
export function readHost(): { code: string; secret: string } | null {
  const h = parse(raw('rda_host')) as { code?: unknown; secret?: unknown } | null;
  return typeof h?.code === 'string' && typeof h.secret === 'string' ? { code: h.code, secret: h.secret } : null;
}

export function isClosed(id?:string): boolean {
  return !!id && raw('rda_closed/'+id)!==null;
}

/** Cierre local por identidad. Una respuesta tardía nunca borra la sesión siguiente. */
export function forgetRoom(code:string,id?:string,closed=false):void {
  const matches=(s:Partial<Snapshot>|null)=>s?.code===code && (s.expedition??s.run?.coop?.id)===id;
  if (pending && !pending.local && matches(pending)) pending=null;
  try {
    if (closed && id) localStorage.setItem(profileSlot('rda_closed/'+id),'1');
    if (matches(parse(raw(ROOM)))) localStorage.removeItem(profileSlot(ROOM));
    const old=parse(raw(SOLO));
    if (old?.local===false && matches(old)) localStorage.removeItem(profileSlot(SOLO));
  } catch { onFail(); }
}

export function pendingFinal(code:string):RunState|undefined {
  const r=parse(raw('rda_final/'+code))?.run;
  if (r?.code===code && r.coop && (r.phase==='won'||r.phase==='lost')) return r;
}
export function keepFinal(run:RunState):void {
  try { localStorage.setItem(profileSlot('rda_final/'+run.code),JSON.stringify({run})); }
  // Si el final no cabe, conservar el último punto recuperable hasta que la nube lo confirme.
  catch { onFail(); return; }
  forgetRoom(run.code,run.coop?.id,true);
}
export function confirmFinal(run:RunState,secret:string):void {
  const h=readHost();
  const final = pendingFinal(run.code);
  if (!final && run.coop?.id) {
    // La confirmación puede llegar aunque no hubiera cuota para guardar el final local.
    const room = parse(raw(ROOM));
    if (room?.code === run.code && (room.expedition ?? room.run?.coop?.id) === run.coop.id) {
      forgetRoom(run.code,run.coop.id,true);
    }
    return;
  }
  if (final?.coop?.id!==run.coop?.id) return;
  try {
    localStorage.removeItem(profileSlot('rda_final/'+run.code));
    if (h?.code===run.code && h.secret===secret) localStorage.removeItem(profileSlot('rda_host'));
  } catch { onFail(); }
}
