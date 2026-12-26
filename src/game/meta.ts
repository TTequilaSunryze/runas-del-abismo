// Progresión entre partidas: ecos (para la tienda de cosméticos), maestría, logros, ascensión y Archivo.
// Se guarda en el navegador de cada jugador.
import { saved, warnSave } from './saveStatus';
import { CLASSES } from '../core/classes/classes';
import { MAX_ASC, modEcos } from '../content/modes';
import type { ClassId } from '../core/state';
import { ACT_ROOMS } from './map';
import { mapProfileOf } from './pace';
import type { Champion, HeroSave, RunState } from './run';
import { mergeArchive, normalizeArchive, type Archive } from './archiveData';
import { mergeContracts, normalizeContracts, type ContractBook } from './contractsData';
import { cleanRoom, mergeRooms, type RoomDef } from './salas';
import { mergeCosmetics, normalizeCosmetics, spentTotal, type Cosmetics } from './cosmetics';
export type { Cosmetics } from './cosmetics';
export type { Contract, ContractBook, ContractPeriod, ContractTarget, SpecialRecord, SpecialType } from './contractsData';
export type { Archive, AtlasEntryRecord, ChronicleEntryRecord, AtlasCat, AtlasState, ChronicleCat, ChronicleState } from './archiveData';

export interface Meta {
  v: 1;
  ecos: number;
  /** heredado: niveles de las antiguas Mejoras permanentes (ya retiradas). Se reembolsan al cargar y queda vacío. */
  perks?: Record<string, number>;
  /** niveles de Mejoras ya reembolsados (para no devolverlos dos veces, también al fusionar dispositivos) */
  perksRefunded?: Record<string, number>;
  /** ecos devueltos por las Mejoras retiradas (para avisar al jugador) y si ya vio el aviso */
  perksRefundEcos?: number;
  refundSeen?: boolean;
  /** reservado */
  unlocked: string[];
  /** ascensión más alta disponible */
  maxAsc: number;
  achievements: string[];
  stats: { runs: number; wins: number; kills: number; bosses: number; bestZone: number };
  seenTutorial: boolean;
  combats: number;
  /** partidas ya cobradas (para no cobrar dos veces) */
  claimed: string[];
  /** experiencia de maestría por clase */
  mastery: Record<string, number>;
  /** Salón de héroes y el equipo de duelo (ids del salón) */
  hall: Champion[];
  team: string[];
  /** última modificación (ms) y cuenta a la que está ligado */
  t: number;
  acct: string | null;
  /** Distingue a dos invitados separados por un cambio de cuenta. */
  guestId?: string;
  /** Ingresos con origen conocido. El saldo anterior se conserva como base histórica. */
  credits?: Record<string,number>;
  /** Aportes de finales nuevos. Los totales anteriores sólo admiten máximos. */
  results?: Record<string, { cls:string; xp:number; wins:number; kills:number; bosses:number }>;
  teamAt?: number;
  /** Revisión de pertenencia por amigo o campeón. Impar indica baja, par indica alta. */
  membership?: Record<string,number>;
  /** nombres de cuenta de mis amigos */
  friends: string[];
  /** Archivo del Abismo (bestiario, grimorio, reliquias). Opcional: las Meta anteriores no lo tienen. */
  archive?: Archive;
  /** expedientes del Archivo ya investigados (Romi) */
  research?: string[];
  /** lo que cada habitante vio la última vez que hablasteis (para reaccionar a lo ocurrido desde entonces) */
  npcSeen?: Record<string, NpcSeen>;
  /** Contratos del Abismo (diarios y semanales). Opcional: las Meta anteriores no lo tienen. */
  contracts?: ContractBook;
  /** títulos y marcos desbloqueados y equipados (solo visuales). Opcional. */
  cosmetics?: Cosmetics;
  /** H3: habilidades equipadas por clase (4 ids). Opcional; se valida al usarla (si no vale, las iniciales). */
  kits?: Record<string, string[]>;
  /** Modo creador activado (solo surte efecto en las cuentas de creador). No borra ni cambia el progreso real. */
  creator?: boolean;
  /** salas creadas por el creador (y las que borró, para que no vuelvan al fusionar dispositivos) */
  rooms?: RoomDef[];
  roomsGone?: string[];
  /** clave para subir las salas para todos (solo en el progreso privado del creador) */
  roomsKey?: string;
  /** testers elegidos por el creador (solo en su progreso privado; a todos llega solo una huella de cada email) */
  testers?: Tester[];
}
/** Recuerdo de un habitante: cifras del jugador la última vez que habló con él. */
export interface NpcSeen { runs: number; wins: number; bosses: number; bestZone: number }
/** Cuenta de tester: prueba con todo desbloqueado y el laboratorio; `rooms` = también puede crear salas (sin publicarlas). */
export interface Tester { email: string; rooms: boolean }

// ---------- modo creador ----------
/** Cuentas de creador (email de la cuenta, en minúsculas). */
export const CREATOR_EMAILS = ['rodrigoamericarp@gmail.com'];
let creatorAccount = false;
let accountEmail = '';
/** Testers: huella (SHA-256 del email) → puede crear salas. La lista llega de la red (ver net/testers). */
let testerList: Record<string, boolean> = {};
let tester: null | { rooms: boolean } = null;
const roleListeners: Array<() => void> = [];
/** Avisa cuando cambia el papel de la cuenta (para repintar la portada). */
export function onRoleChange(fn: () => void): void { roleListeners.push(fn); }
/** Huella de un email (minúsculas, sin espacios). */
export async function emailHash(email: string): Promise<string> {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`rda:${email.trim().toLowerCase()}`));
  return Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
}
async function recheckTester(): Promise<void> {
  const before = JSON.stringify(tester);
  tester = null;
  if (accountEmail && !creatorAccount) { const h = await emailHash(accountEmail); if (h in testerList) tester = { rooms: !!testerList[h] }; }
  if (JSON.stringify(tester) !== before) for (const fn of roleListeners) fn();
}
/** La cuenta avisa de quién ha entrado (o null al salir). */
export function setCreatorAccount(email: string | null | undefined): void { accountEmail = (email ?? '').trim().toLowerCase(); creatorAccount = !!accountEmail && CREATOR_EMAILS.includes(accountEmail); void recheckTester(); }
/** Llega la lista de testers publicada por el creador. */
export function setTesterList(list: Record<string, boolean>): void { testerList = { ...list }; void recheckTester(); }
/** ¿La cuenta conectada es de creador? */
export const isCreatorAccount = (): boolean => creatorAccount;
/** ¿Es una cuenta de tester? */
export const isTester = (): boolean => !!tester;
/** Puede usar el modo «todo desbloqueado» y el laboratorio (creador o tester). */
export const canTest = (): boolean => creatorAccount || !!tester;
/** Puede crear salas (creador, o tester con permiso; los testers no las publican). */
export const canRooms = (): boolean => creatorAccount || !!tester?.rooms;
/** ¿Está activo el modo creador? (cuenta de creador o tester, y opción marcada) */
export const creatorOn = (m: Partial<Pick<Meta, 'creator'>> = meta()): boolean => canTest() && !!m.creator;
/** Ascensión máxima disponible (todas con el modo creador). */
export const maxAscOf = (m: Meta = meta()): number => (creatorOn(m) ? MAX_ASC : m.maxAsc);

const KEY = 'rda_meta';

/** Precios que tenían las Mejoras permanentes retiradas (para devolver exactamente lo gastado). */
export const LEGACY_PERKS: Record<string, { max: number; cost: (lvl: number) => number }> = {
  vit: { max: 5, cost: (l) => 30 + l * 25 }, gold: { max: 4, cost: (l) => 25 + l * 20 }, loot: { max: 1, cost: () => 120 }, aid: { max: 3, cost: (l) => 40 + l * 30 },
};
const lvlOf = (x: unknown, max: number): number => (Number.isFinite(Number(x)) ? Math.max(0, Math.min(max, Math.floor(Number(x)))) : 0);
/**
 * Devuelve los ecos gastados en Mejoras que aún no se habían devuelto y deja `perks` vacío. Idempotente: `perksRefunded`
 * recuerda los niveles ya devueltos, así que volver a cargar o fusionar con otro dispositivo no devuelve dos veces.
 */
export function refundPerks(m: Meta): number {
  let got = 0;
  const done = (m.perksRefunded ??= {});
  for (const [id, def] of Object.entries(LEGACY_PERKS)) {
    const lvl = lvlOf(m.perks?.[id], def.max), had = lvlOf(done[id], def.max);
    for (let l = had; l < lvl; l++) got += def.cost(l);
    if (lvl > had) done[id] = lvl;
  }
  if (got) { m.ecos += got; m.perksRefundEcos = (m.perksRefundEcos ?? 0) + got; }
  delete m.perks;
  return got;
}
const fresh = (): Meta => ({ v: 1, ecos: 0, unlocked: [], maxAsc: 0, achievements: [], stats: { runs: 0, wins: 0, kills: 0, bosses: 0, bestZone: 0 }, seenTutorial: false, combats: 0, claimed: [], mastery: {}, hall: [], team: [], t: 0, acct: null, friends: [], archive: normalizeArchive(undefined), contracts: normalizeContracts(undefined), cosmetics: normalizeCosmetics(undefined) });

let cache: Meta | null = null;
let observed: string | null | undefined;
let onSave: (() => void) | null = null;
let onExternal: () => void = () => {};
const detached = (id: string) => KEY + ':account:' + id;
const record = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const numeric = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0;

/** Admite campos ausentes en partidas anteriores, pero nunca sustituye una versión desconocida. */
function decode(value: unknown): Meta {
  if (!record(value) || value.v !== 1 || !numeric(value.ecos) ||
      (value.acct != null && typeof value.acct !== 'string')) throw new Error('Perfil ilegible');
  if (value.results !== undefined && (!record(value.results) || Object.values(value.results).some(r=>
    !record(r) || typeof r.cls!=='string' || ![r.xp,r.wins,r.kills,r.bosses].every(numeric)))) throw new Error('Final ilegible');
  for (const k of ['maxAsc','combats','t','teamAt']) if (k in value && !numeric(value[k])) throw new Error('Contador ilegible');
  for (const k of ['stats','mastery','credits','membership']) {
    const field = value[k];
    if (field !== undefined && (!record(field) || !Object.values(field).every(numeric))) throw new Error('Progreso ilegible');
  }
  for (const k of ['achievements','research','unlocked','claimed','friends','team','roomsGone']) {
    const field = value[k];
    if (field !== undefined && (!Array.isArray(field) || field.some(x => typeof x !== 'string'))) throw new Error('Lista ilegible');
  }
  for (const k of ['cosmetics','archive','contracts','npcSeen','kits','perks','perksRefunded']) {
    if (value[k] !== undefined && !record(value[k])) throw new Error('Colección ilegible');
  }
  for (const k of ['hall','rooms','testers']) {
    const field = value[k];
    if (field !== undefined && (!Array.isArray(field) || field.some(x => !record(x)))) throw new Error('Colección ilegible');
  }
  const m = value as unknown as Meta, base = fresh();
  const result = { ...base, ...m, stats: { ...base.stats, ...m.stats }, archive: normalizeArchive(m.archive),
    contracts: normalizeContracts(m.contracts), cosmetics: normalizeCosmetics(m.cosmetics) };
  if (!m.mastery && result.stats.runs > 0) {
    for (const c of Object.keys(CLASSES)) result.mastery[c] = result.achievements.includes(`clase_${c}`) ? MASTERY_XP[1]! : MASTERY_XP[0]!;
  }
  refundPerks(result);
  return result;
}

function backup(key: string, raw: string): void {
  if (localStorage.getItem(key) === raw) return;
  localStorage.setItem(key,raw);
  if (localStorage.getItem(key) !== raw) throw new Error('Copia no verificada');
}
function storageFailure(): void {
  warnSave('local','No se pudo guardar el progreso. Libera espacio o habilita el almacenamiento y reintenta antes de cerrar.');
}
function preserveBroken(raw: string): void {
  backup(KEY + ':recovery:' + Date.now() + '-' + crypto.randomUUID(), raw);
  warnSave('corrupt','El perfil local era ilegible. Se ha conservado una copia de recuperación en este navegador.');
}

export function meta(): Meta {
  if (cache) return cache;
  cache = fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw !== null) {
      try { cache = decode(JSON.parse(raw)); }
      catch { preserveBroken(raw); }
    }
    observed = raw;
  } catch { storageFailure(); }
  return cache;
}
export function setSaveHook(fn: (() => void) | null): void { onSave = fn; }
export function onOtherTab(fn: () => void): void { onExternal = fn; }

/** Antes de escribir se comprueba la copia compartida, incluso si el evento storage sigue en cola. */
function readChanges(): boolean {
  const m = meta();
  const raw = localStorage.getItem(KEY);
  if (observed === raw) return true;
  if (raw !== null) {
    let other: Meta;
    try { other = decode(JSON.parse(raw)); }
    catch { preserveBroken(raw); observed = raw; return true; }
    if (other.acct !== m.acct || (!m.acct && other.guestId !== m.guestId)) {
      if (m.acct) {
        const key = detached(m.acct);
        const archived = localStorage.getItem(key);
        const older = archived === null ? null : decode(JSON.parse(archived));
        if (older && older.acct !== m.acct) throw new Error('Perfil distinto');
        backup(key, JSON.stringify(older ? mergeMeta(m,older) : m));
      }
      warnSave('profile','La cuenta cambió en otra pestaña. Esta pestaña no sobrescribirá ese perfil. Vuelve a abrir el juego.');
      return false;
    }
    const combined = mergeMeta(other,m);
    Object.assign(m, combined);
  }
  observed = raw;
  return true;
}

function writeActive(m: Meta): void {
  const raw = JSON.stringify(m);
  if (raw !== observed) localStorage.setItem(KEY,raw);
  observed = raw;
  cache = m;
  saved('local');
}

export function saveMeta(touch = true): boolean {
  const m = meta();
  if (touch) m.t = Date.now();
  try {
    if (!readChanges()) return false;
    writeActive(m);
  } catch { storageFailure(); return false; }
  if (touch) onSave?.();
  return true;
}

if (typeof window !== 'undefined') window.addEventListener('storage', e => {
  if (e.key !== KEY || !cache) return;
  try {
    if (!readChanges()) return;
    // Un guardado simultáneo pudo llegar después del nuestro. Reparar sólo si falta información.
    const raw = JSON.stringify(cache);
    if (observed !== raw) {
      writeActive(cache);
      onSave?.();
    }
    onExternal();
  } catch { storageFailure(); }
});

/** Importación explícita de una copia local. */
export function replaceMeta(m: Meta): void {
  const next = decode(m);
  cache = next;
  try { writeActive(next); } catch { storageFailure(); }
}

export function cloudMeta(value: unknown, id: string): Meta {
  if (value == null || (record(value) && !Object.keys(value).length)) return { ...fresh(), acct:id };
  const remote = decode(value);
  if (remote.acct != null && remote.acct !== id) throw new Error('El perfil remoto pertenece a otra cuenta.');
  return remote;
}

// Los tres guardados de navegador anteriores a 1.0.04 siguen en su ubicación.
// El primer titular los conserva. Las demás cuentas tienen espacios independientes.
const originalOwner = 'rda_original_profile';
function reserveOriginal(id:string): void {
  if (!localStorage.getItem(originalOwner)) backup(originalOwner,id);
}
export function profileSlot(key:string):string {
  const first=localStorage.getItem(originalOwner);
  if (!first) return key;
  const id=meta().acct;
  return first===id ? key : key+':'+(id ?? 'guest');
}

/** Sólo se publica una fusión si las copias anteriores quedaron a salvo. */
export function bindProfile(id: string, cloud: Meta, original: unknown, activate = true): Meta | null {
  try {
    if (!readChanges()) return null;
    const m = meta();
    const previous = JSON.stringify(m);
    backup(KEY + ':before:' + (m.acct ?? 'guest'),previous);
    if (m.acct && m.acct !== id) backup(detached(m.acct),previous);
    if (original != null) backup(KEY + ':remote:' + id,JSON.stringify(original));
    let local = m;
    if (m.acct !== id) {
      const raw = localStorage.getItem(detached(id));
      const personal = raw === null ? fresh() : decode(JSON.parse(raw));
      if (personal.acct && personal.acct !== id) throw new Error('Perfil distinto');
      local = m.acct ? personal : mergeMeta(m,personal);
    }
    const next = mergeMeta(local,cloud);
    if (localStorage.getItem(KEY)!==observed) throw new Error('El perfil cambió durante la copia');
    next.acct = id;
    delete next.guestId;
    if (activate) {
      reserveOriginal(m.acct ?? id);
      writeActive(next);
    }
    saved('backup');
    return next;
  } catch {
    warnSave('backup','No se pudo respaldar el progreso. Se detuvo la sincronización para conservar los originales.');
    return null;
  }
}

/** Cerrar sesión archiva la cuenta. El siguiente invitado no recibe sus datos. */
export function detachProfile(): boolean {
  try {
    if (!readChanges()) return false;
    const m = meta();
    if (!m.acct) return true;
    reserveOriginal(m.acct);
    backup(detached(m.acct),JSON.stringify(m));
    if (localStorage.getItem(KEY)!==observed) throw new Error('El perfil cambió durante la copia');
    writeActive({ ...fresh(), guestId: crypto.randomUUID() });
    return true;
  } catch { storageFailure(); return false; }
}

const uniq = <T,>(a: T[]): T[] => [...new Set(a)];
type Wallet = Pick<Meta,'ecos'|'cosmetics'|'credits'|'achievements'|'claimed'|'contracts'>;

/** Una compra o un ingreso identificado cuentan una vez. No se suman saldos históricos sin procedencia. */
export function mergedEcos(a: Pick<Wallet,'ecos'|'cosmetics'> & Partial<Wallet>, b: Partial<Wallet>): number {
  const credits = { ...a.credits, ...b.credits };
  const total = (m: Partial<Wallet>) => {
    let gross = (m.ecos ?? 0) + spentTotal(m.cosmetics);
    if (!m.credits) return gross;
    for (const [key,amount] of Object.entries(credits)) {
      if (Object.hasOwn(m.credits,key)) continue;
      if (key.startsWith('achievement/') && m.achievements?.includes(key.slice(12))) continue;
      if (key.startsWith('run/') && m.claimed?.includes(key.slice(4))) continue;
      if (key.startsWith('contract/') && m.contracts?.paid.includes(key.slice(9))) continue;
      gross += amount;
    }
    return gross;
  };
  return Math.max(0, Math.max(total(a),total(b)) - spentTotal(mergeCosmetics(a.cosmetics,b.cosmetics)));
}
function mergeSeen(a: Record<string, NpcSeen> = {}, b: Record<string, NpcSeen> = {}): Record<string, NpcSeen> {
  const out: Record<string, NpcSeen> = { ...a };
  for (const [k, v] of Object.entries(b)) { const o = out[k]; out[k] = o ? { runs: Math.max(o.runs, v.runs), wins: Math.max(o.wins, v.wins), bosses: Math.max(o.bosses, v.bosses), bestZone: Math.max(o.bestZone, v.bestZone) } : v; }
  return out;
}
// Una baja gana frente a una copia anterior. Un alta explícita posterior puede revertirla.
export function setMembership(m: Meta, key: string, active: boolean): void {
  const versions = m.membership ??= {};
  const revision = versions[key] ?? 0;
  if ((revision % 2 === 0) !== active) versions[key] = revision + 1;
}

export function mergeMeta(a: Meta, b: Partial<Meta>): Meta {
  const f = fresh();
  const maxRec = (x: Record<string, number | undefined> = {}, y: Record<string, number | undefined> = {}): Record<string, number> =>
    Object.fromEntries(uniq([...Object.keys(x), ...Object.keys(y)]).map((k) => [k, Math.max(Number(x[k]) || 0, Number(y[k]) || 0)]));
  const membership = maxRec(a.membership,b.membership);
  const active = (key: string) => (membership[key] ?? 0) % 2 === 0;
  const hall = [...(a.hall ?? [])];
  for (const c of b.hall ?? []) if (!hall.some((x) => x.id === c.id)) hall.push(c);
  const heroes = hall.filter(h => active('hero/'+h.id)).slice(-HALL_SIZE);
  const preferred = (a.teamAt ?? 0) !== (b.teamAt ?? 0)
    ? ((a.teamAt ?? 0) > (b.teamAt ?? 0) ? a : b) : a.team?.length ? a : b;
  const stats = maxRec(a.stats,b.stats) as Meta['stats'];
  const mastery = maxRec(a.mastery,b.mastery);
  // Se añaden al total de cada lado sólo los resultados que todavía no había contado.
  // El máximo de los dos totales ampliados conserva la base histórica común.
  const results = { ...a.results, ...b.results };
  for (const side of [a,b]) {
    const totals = { ...f.stats, ...side.stats }, xp = { ...side.mastery };
    for (const [key,res] of Object.entries(results)) {
      if (Object.hasOwn(side.results ?? {},key) || side.claimed?.includes(key)) continue;
      totals.runs++;
      totals.wins+=res.wins;
      totals.kills+=res.kills;
      totals.bosses+=res.bosses;
      xp[res.cls]=(xp[res.cls]??0)+res.xp;
    }
    for (const k of ['runs','wins','kills','bosses'] as const) stats[k]=Math.max(stats[k],totals[k]);
    for (const [cls,n] of Object.entries(xp)) mastery[cls]=Math.max(mastery[cls]??0,n);
  }
  return {
    ...f, v: 1, ecos: mergedEcos(a, b), credits: maxRec(a.credits,b.credits),
    membership, guestId: a.guestId, creator: a.creator ?? b.creator,
     perks: maxRec(a.perks, b.perks), perksRefunded: maxRec(a.perksRefunded, b.perksRefunded), perksRefundEcos: Math.max(a.perksRefundEcos ?? 0, b.perksRefundEcos ?? 0), refundSeen: !!(a.refundSeen || b.refundSeen), unlocked: uniq([...a.unlocked, ...(b.unlocked ?? [])]),
    maxAsc: Math.max(a.maxAsc, b.maxAsc ?? 0), achievements: uniq([...a.achievements, ...(b.achievements ?? [])]),
    stats, results, teamAt:Math.max(a.teamAt??0,b.teamAt??0), seenTutorial: a.seenTutorial || !!b.seenTutorial, combats: Math.max(a.combats, b.combats ?? 0),
    claimed: claims(uniq([...a.claimed, ...(b.claimed ?? [])]),40), mastery, hall: heroes,
    team: (preferred.team ?? a.team ?? []).filter(id=>heroes.some(h=>h.id===id)).slice(0,3),
    t: Math.max(a.t ?? 0,b.t ?? 0), acct: a.acct,
    friends: uniq([...(a.friends ?? []), ...(b.friends ?? [])]).filter(n=>active('friend/'+n.toLowerCase())).slice(0, 30),
    archive: mergeArchive(a.archive, b.archive),
    research: uniq([...(a.research ?? []), ...(b.research ?? [])]),
    npcSeen: mergeSeen(a.npcSeen, b.npcSeen),
    contracts: mergeContracts(a.contracts, b.contracts),
    cosmetics: mergeCosmetics(a.cosmetics, b.cosmetics),
    // H3: la configuración de este dispositivo manda; de la otra, solo las clases que aquí no se han tocado
    kits: { ...cleanKits(b.kits), ...cleanKits(a.kits) },
    ...(a.roomsKey || b.roomsKey ? { roomsKey: a.roomsKey ?? b.roomsKey } : {}),
    ...(a.testers || b.testers ? { testers: (a.t ?? 0) >= (b.t ?? 0) ? a.testers ?? b.testers : b.testers ?? a.testers } : {}),
    roomsGone: uniq([...(a.roomsGone ?? []), ...(b.roomsGone ?? [])]).slice(-200),
    rooms: mergeRooms(a.rooms, b.rooms, uniq([...(a.roomsGone ?? []), ...(b.roomsGone ?? [])])),
  };
}
/** H3: configuraciones guardadas con forma correcta (4 textos por clase); la validez se comprueba al usarlas. */
export function cleanKits(x: unknown): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (!x || typeof x !== 'object') return out;
  for (const [k, v] of Object.entries(x as Record<string, unknown>)) if (CLASSES[k as ClassId] && Array.isArray(v) && v.length === 4) out[k] = v.map(String).slice(0, 4);
  return out;
}

// ---------- salas creadas (solo cuentas de creador) ----------
export const myRooms = (): RoomDef[] => (meta().rooms ?? []).map(cleanRoom).filter((r): r is RoomDef => !!r);
/** Guarda (o actualiza) una sala y la sube a la nube con el resto del progreso. */
export function putRoom(r: RoomDef): void {
  const m = meta(), c = cleanRoom({ ...r, t: Date.now() });
  if (!c) return;
  m.rooms = [...(m.rooms ?? []).filter((x) => x.id !== c.id), c];
  saveMeta();
}
export function dropRoom(id: string): void {
  const m = meta();
  m.rooms = (m.rooms ?? []).filter((x) => x.id !== id);
  m.roomsGone = [...(m.roomsGone ?? []), id].slice(-200);
  saveMeta();
}

// ---------- maestría de clase ----------
/** Experiencia necesaria para cada nivel de maestría (1 a 5). */
export const MASTERY_XP = [40, 110, 220, 380, 600];
export const MASTERY_TEXT = ['Desbloquea un 2.º kit inicial', 'Desbloquea un 3.er kit inicial', 'Desbloquea un 4.º kit inicial', 'Desbloquea un 5.º kit inicial', 'Maestro: dominas la clase por completo'];
/** Oro inicial extra por cada nivel de maestría que no abre un kit nuevo. */
export const MASTERY_GOLD = 25;
/** Lo que da el nivel `i + 1` de maestría de una clase. */
export function masteryText(cls: ClassId, i: number): string {
  if (i >= 4) return MASTERY_TEXT[4]!;
  const r = CLASSES[cls].routes[i + 1];
  // H3: los kits por maestría ya no se eligen en la sala: sus habilidades del catálogo se regalan en la tienda
  return r ? `Regala habilidades del kit ${r.name} en la tienda` : `Empiezas cada partida con +${MASTERY_GOLD} de oro`;
}
/** Progreso de maestría de una clase: nivel, experiencia y lo que falta para el siguiente. */
export function masteryProgress(cls: string): { lv: number; xp: number; prev: number; next: number | undefined; pct: number } {
  const xp = meta().mastery[cls] ?? 0, lv = masteryLevel(xp), next = MASTERY_XP[lv], prev = lv ? MASTERY_XP[lv - 1]! : 0;
  return { lv, xp, prev, next, pct: next ? Math.round(((xp - prev) / (next - prev)) * 100) : 100 };
}
export const masteryLevel = (xp: number): number => MASTERY_XP.filter((n) => xp >= n).length;
export const masteryOf = (cls: string): number => (creatorOn() ? 5 : masteryLevel(meta().mastery[cls] ?? 0));
/** Rutas que se pueden elegir con ese nivel de maestría: al principio la 1.ª y la 3.ª (no opuestas). */
/** Kits iniciales que se pueden elegir: el Clásico siempre; uno más por cada nivel de maestría (hasta el 4). */
export function openRoutes(cls: ClassId, level = masteryOf(cls)): string[] {
  return CLASSES[cls].routes.filter((_r, i) => i <= level).map((r) => r.id);
}
export const routeNeeds = (cls: ClassId, route: string): number => Math.max(0, CLASSES[cls].routes.findIndex((r) => r.id === route));
/** Las zonas tenían 11 salas (10 + jefe) y ahora tienen 8: cada sala vale 11/8 para que una zona completa dé los mismos
 * ecos y la misma experiencia de maestría que antes. */
export const ROOM_SCALE = 11 / (ACT_ROOMS + 1);
export function roomsCleared(run: RunState): number {
  // Los guardados anteriores conservan la contabilidad con la que empezaron.
  const perZone = (run.pactless ? mapProfileOf(run).rooms : ACT_ROOMS) + 1;
  const first = perZone + (!run.pactless && !run.arena ? 1 : 0);
  const before = run.zone <= 0 ? 0 : first + (run.zone - 1) * perZone;
  const here = Math.max(0, Math.min(run.step, run.map.length || run.step));
  return before + here;
}

export function masteryXpFor(run: RunState): number {
  const rooms = roomsCleared(run) * ROOM_SCALE, bosses = run.flags.filter((f) => f.startsWith('boss_')).length;
  return Math.round((rooms * 5 + bosses * 25 + (run.phase === 'won' ? 50 : 0)) * (1 + 0.2 * run.asc));
}

// ---------- Salón de héroes ----------
export const HALL_SIZE = 12;
export function saveChampion(c: Champion): void {
  const m = meta();
  setMembership(m,'hero/'+c.id,true);
  m.teamAt=Date.now();
  m.hall = [...m.hall.filter((x) => x.id !== c.id), c].slice(-HALL_SIZE);
  if (m.team.length < 3 && !m.team.includes(c.id)) m.team.push(c.id);
  m.team = m.team.filter((id) => m.hall.some((x) => x.id === id));
  saveMeta();
}
export function removeChampion(id: string): void {
  const m = meta();
  m.teamAt=Date.now();
  setMembership(m,'hero/'+id,false);
  m.hall = m.hall.filter((x) => x.id !== id);
  m.team = m.team.filter((x) => x !== id);
  saveMeta();
}
export function toggleTeam(id: string): void {
  const m = meta();
  m.teamAt=Date.now();
  if (m.team.includes(id)) m.team = m.team.filter((x) => x !== id);
  else if (m.team.length < 3 && m.hall.some((x) => x.id === id)) m.team.push(id);
  saveMeta();
}
export const myTeam = (m: Meta = meta()): Champion[] => m.team.map((id) => m.hall.find((c) => c.id === id)).filter((c): c is Champion => !!c);
/** El héroe más fuerte del salón: el que puede volver como némesis. */
export const myNemesis = (): Champion | null => meta().hall.slice().sort((a, b) => b.level + b.asc * 2 + Number(b.won) * 5 - (a.level + a.asc * 2 + Number(a.won) * 5))[0] ?? null;


export interface AchievementDef {
  id: string;
  name: string;
  text: string;
  ecos?: number;
  check: (run: RunState, h: HeroSave, m: Meta) => boolean;
}

const won = (r: RunState): boolean => r.phase === 'won';
const classWin = (cls: ClassId): AchievementDef => ({
  id: `clase_${cls}`, name: `Maestría: ${CLASSES[cls].name}`, text: `Gana una partida con ${CLASSES[cls].name}.`, ecos: 50,
  check: (r, h) => won(r) && h.cls === cls,
});

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'jefe1', name: 'Silencio en el osario', text: 'Vence al Prior Hueco.', check: (r) => r.flags.includes('boss_0') },
  { id: 'jefe2', name: 'Raíz arrancada', text: 'Vence a la Madre Raíz.', check: (r) => r.flags.includes('boss_1') },
  { id: 'victoria', name: 'Fin del abismo', text: 'Gana una partida completa.', ecos: 60, check: won },
  { id: 'impecable', name: 'Impecable', text: 'Vence a un jefe sin que caiga nadie.', ecos: 50, check: (r) => r.flags.some((f) => f.startsWith('flawless_')) },
  { id: 'leyenda', name: 'Reliquia legendaria', text: 'Termina una partida con un objeto legendario equipado.', ecos: 40, check: (_r, h) => Object.values(h.equip).some((i) => i.rarity === 3) },
  { id: 'rico', name: 'Avaricia', text: 'Llega a tener 300 de oro.', ecos: 30, check: (_r, h) => h.stats.maxGold >= 300 },
  { id: 'carnicero', name: 'Carnicero', text: 'Acumula 150 bajas entre todas tus partidas.', ecos: 60, check: (_r, _h, m) => m.stats.kills >= 150 },
  { id: 'intacto', name: 'Intocable', text: 'Gana una partida sin caer ni una vez.', ecos: 100, check: (r, h) => won(r) && h.stats.falls === 0 },
  { id: 'cuatro', name: 'Hermandad', text: 'Gana una partida con 4 jugadores.', ecos: 80, check: (r) => won(r) && r.heroes.length === 4 },
  { id: 'asc3', name: 'Ascendido', text: 'Gana en ascensión 3 o más.', ecos: 120, check: (r) => won(r) && r.asc >= 3 },
  { id: 'asc10', name: 'Señor del abismo', text: 'Gana en ascensión 10.', ecos: 300, check: (r) => won(r) && r.asc >= 10 },
  { id: 'diario', name: 'Constancia', text: 'Supera la zona 1 en un reto diario.', ecos: 40, check: (r) => !!r.daily && (r.zone >= 1 || won(r)) },
  { id: 'abismo', name: 'Cerrar el Abismo', text: 'Gana una partida que incluya la zona 4.', ecos: 150, check: (r) => r.flags.includes('abyss_won') },
  { id: 'reliquias5', name: 'Coleccionista', text: 'Termina una partida con 5 reliquias o más.', ecos: 40, check: (_r, h) => (h.relics?.length ?? 0) >= 5 },
  { id: 'mutado', name: 'Por gusto', text: 'Gana una partida con 3 modificadores elegidos.', ecos: 100, check: (r) => won(r) && !r.daily && r.mods.length >= 3 },
  { id: 'nemesis', name: 'Cara a cara', text: 'Vence a un Némesis: un héroe del Salón convertido en élite.', ecos: 50, check: (r) => r.flags.includes('nemesis') },
  { id: 'maestro', name: 'Maestro de clase', text: 'Alcanza la maestría 5 con una clase.', ecos: 150, check: (_r, _h, m) => Object.values(m.mastery).some((xp) => masteryLevel(xp) >= 5) },
  classWin('guerrero'), classWin('mago'), classWin('clerigo'), classWin('picaro'), classWin('arquero'), classWin('zorro'), classWin('esferas'), classWin('carcelero'), classWin('acechador'), classWin('barbaro'), classWin('arquitecto'), classWin('pistolero'),
];

/**
 * Logros que se muestran: se ocultan los de clases que no se pueden jugar (CLASSES[x].hidden), salvo que el jugador
 * ya los tenga. En ACHIEVEMENTS siguen existiendo (y en meta.achievements los ya ganados): solo cambia la lista visible.
 */
export function listedAchievements(m: Pick<Meta, 'achievements'> = meta()): AchievementDef[] {
  return ACHIEVEMENTS.filter((a) => {
    const cls = a.id.startsWith('clase_') ? CLASSES[a.id.slice(6) as ClassId] : undefined;
    return !cls?.hidden || m.achievements.includes(a.id);
  });
}
export const achievementCount = (m: Pick<Meta, 'achievements'> = meta()): string => `${listedAchievements(m).filter((a) => m.achievements.includes(a.id)).length}/${listedAchievements(m).length}`;

/** Ecos que gana un jugador al terminar: por salas, jefes y victoria, más por ascensión. */
export function ecosFor(run: RunState): number {
  const rooms = roomsCleared(run) * ROOM_SCALE;
  const bosses = run.flags.filter((f) => f.startsWith('boss_')).length;
  const base = rooms * 4 + bosses * 25 + (won(run) ? 60 : 0);
  return Math.round((base + (run.flags.includes('abyss_won') ? 80 : 0) + (run.abyss ? Math.max(0, run.zone - 2) * 30 : 0)) * (1 + 0.2 * run.asc) * (run.daily ? 1.3 : 1 + run.mods.reduce((n, id) => n + modEcos(id), 0)));
}

export interface Settlement {
  ecos: number;
  achievements: AchievementDef[];
  /** ascensión recién desbloqueada */
  asc: number | null;
  /** maestría de la clase jugada: experiencia ganada y nivel antes y después */
  mastery: { cls: ClassId; xp: number; before: number; after: number; total: number };
}

// Los recibos cooperativos no caducan al completar otras 30 expediciones.
function claims(keys: string[], limit: number): string[] {
  return [...keys.filter(k=>k.startsWith('coop/')), ...keys.filter(k=>!k.startsWith('coop/')).slice(-limit)];
}

const settled = new Map<string, Settlement>();

/** Reparte las recompensas de una partida terminada. Solo una vez por partida. */
export function settle(run: RunState, myId: string): Settlement | null {
  const h = run.heroes.find((x) => x.owner === myId);
  if (!h || run.arena || (run.phase !== 'won' && run.phase !== 'lost')) return null;
  if (run.coop?.abandoned || run.coop?.excluded.includes(myId)) return null;
  const historical = `${run.code}:${run.zone}:${run.step}:${run.fight}:${run.heroes.map((x) => x.stats.dmg).join('.')}`;
  const m = meta();
  const key = run.coop ? `coop/${run.coop.id}/${myId}` : historical;
  if (run.coop?.id.startsWith('legacy-') && m.claimed.includes(historical)) {
    if (!m.claimed.includes(key)) { m.claimed.push(key); saveMeta(); }
    return null;
  }
  const cacheKey = JSON.stringify([m.acct,m.guestId,key]);
  if (settled.has(cacheKey)) return settled.get(cacheKey)!;
  if (m.claimed.includes(key) || Object.hasOwn(m.credits ?? {}, 'run/'+key)) return null;
  const xp = masteryXpFor(run), had = m.mastery[h.cls] ?? 0;
  m.mastery[h.cls] = had + xp;
  const res: Settlement = { ecos: ecosFor(run), achievements: [], asc: null, mastery: { cls: h.cls, xp, before: masteryLevel(had), after: masteryLevel(had + xp), total: had + xp } };
  (m.credits ??= {})['run/'+key] = res.ecos;
  m.ecos += res.ecos;
  m.stats.runs++;
  if (won(run)) m.stats.wins++;
  m.stats.kills += h.stats.kills;
  const bosses = run.flags.filter((f) => f.startsWith('boss_')).length;
  m.stats.bosses += bosses;
  (m.results ??= {})[key] = { cls:h.cls, xp, wins:won(run)?1:0, kills:h.stats.kills, bosses };
  m.stats.bestZone = Math.max(m.stats.bestZone, won(run) ? (run.abyss ? 5 : 4) : run.zone + 1);
  if (won(run) && !run.daily && run.asc >= m.maxAsc && m.maxAsc < MAX_ASC) { m.maxAsc = run.asc + 1; res.asc = m.maxAsc; }
  for (const a of ACHIEVEMENTS) {
    if (m.achievements.includes(a.id) || !a.check(run, h, m)) continue;
    m.achievements.push(a.id);
    if (a.ecos) { m.credits['achievement/'+a.id] = a.ecos; m.ecos += a.ecos; }
    res.achievements.push(a);
  }
  m.claimed = claims([...m.claimed, key],31);
  saveMeta();
  settled.set(cacheKey, res);
  return res;
}
