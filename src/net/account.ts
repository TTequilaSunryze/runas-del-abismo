// Cuenta opcional (email y contraseña): guarda el progreso en la nube para no perderlo al cambiar de dispositivo.
import { bindProfile, cloudMeta, detachProfile, meta, myTeam, setCreatorAccount, setSaveHook, type Meta } from '../game/meta';
import { saved, warnSave } from '../game/saveStatus';
import { goOffline, goOnline } from './social';
import { supabase } from './transport';

export interface Account {
  id: string;
  email: string;
  name: string;
}

let account: Account | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
export const currentAccount = (): Account | null => account;

const NAME_RE = /^[A-Za-z0-9_ñÑáéíóúÁÉÍÓÚ-]{3,14}$/;
const errText = (m: string): string =>
  /Invalid login/i.test(m) ? 'Email o contraseña incorrectos.'
  : /already registered|already been registered/i.test(m) ? 'Ya existe una cuenta con ese email.'
  : /not confirmed/i.test(m) ? 'Falta confirmar el email: abre el enlace que te enviamos.'
  : /at least 6|Password should/i.test(m) ? 'La contraseña debe tener al menos 6 caracteres.'
  : /rate limit|too many/i.test(m) ? 'Demasiados intentos. Espera unos minutos.'
  : /valid email|invalid format/i.test(m) ? 'Ese email no es válido.'
  : /duplicate|profiles_name_key/i.test(m) ? 'Ese nombre de cuenta ya está cogido.'
  : /fetch|network/i.test(m) ? 'Sin conexión con el servidor.'
  : m;

const fields = 'name, meta, updated_at';
const pending = 'No se pudo sincronizar la cuenta. El progreso local sigue disponible. Reintentaremos al recuperar la conexión.';
let generation = 0;
let sending: Promise<void> | null = null;
let dirty = false;
let retryRestore = false;
let retryDelay = 3000;

function schedule(ms = 1500): void {
  if (!account) return;
  dirty = true;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { timer = null; void push(); }, ms);
}
function stopSync(): void {
  generation++;
  retryRestore = false;
  setSaveHook(null);
  if (timer) clearTimeout(timer);
  timer = null;
  dirty = false;
  sending = null;
}
function prepare(id: string, value: unknown, activate = true): Meta | null {
  try {
    return bindProfile(id, cloudMeta(value,id), value, activate);
  } catch {
    warnSave('cloud','El perfil remoto es ilegible o pertenece a otra cuenta. Se ha detenido la sincronización.');
    return null;
  }
}

/** Comparación optimista mediante la columna existente. Cero filas afectadas indica conflicto. */
async function upload(id: string, epoch: number): Promise<boolean> {
  const valid = () => generation===epoch && account?.id===id && meta().acct===id;
  for (let attempt=0; attempt<3 && valid(); attempt++) {
    const { data: row,error } = await supabase().from('profiles').select(fields).eq('user_id',id).maybeSingle();
    if (!valid()) return true;
    if (error || !row || !Number.isFinite(Date.parse(row.updated_at))) return false;
    const merged = prepare(id,row.meta);
    if (!merged) return false;
    // Un cambio local mientras viaja la petición tendrá su propio envío.
    const updated_at = new Date(Math.max(Date.now(),Date.parse(row.updated_at)+1)).toISOString();
    const update = { meta: structuredClone(merged),team: myTeam(merged),updated_at };
    const result = await supabase().from('profiles').update(update).eq('user_id',id)
      .eq('updated_at',row.updated_at).select('updated_at').maybeSingle();
    if (result.error) return false;
    if (result.data) return true;
  }
  return false;
}

async function push(): Promise<void> {
  if (sending) return sending;
  if (!account || !dirty) return;
  const {id} = account, epoch = generation;
  sending = (async () => {
    while (dirty && epoch===generation) {
      dirty = false;
      const ok = await upload(id,epoch).catch(()=>false);
      if (epoch!==generation) return;
      if (!ok) {
        warnSave('cloud',pending);
        schedule(retryDelay);
        retryDelay = Math.min(60000,retryDelay*2);
        return;
      }
      saved('cloud');
      retryDelay = 3000;
    }
  })();
  try { await sending; }
  finally { if (epoch===generation) sending = null; }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online',()=>{
    if (account) schedule(0);
    else if (retryRestore) void restoreAccount();
  });
  window.addEventListener('focus',()=>{ if (account) schedule(); });
}

/** La invitación a fusionar sólo alcanza al invitado sin titular y a la misma cuenta. */
async function attach(user: { id: string; email?: string | null; user_metadata?: Record<string, unknown> }): Promise<string | null> {
  stopSync();
  const epoch = generation, db = supabase();
  const { data: row,error } = await db.from('profiles').select(fields).eq('user_id',user.id).maybeSingle();
  if (epoch!==generation) return 'La sesión ha cambiado.';
  if (error) { warnSave('cloud',pending); return errText(error.message); }
  const name = row?.name ?? String(user.user_metadata?.name ?? '').trim();
  if (!row && !NAME_RE.test(name)) return 'Nombre de cuenta no válido (3 a 14 letras o números, sin espacios).';
  const next = prepare(user.id,row?.meta,!!row);
  if (!next) return 'No se pudo unir el progreso de forma segura. Revisa el almacenamiento y vuelve a entrar.';
  if (!row) {
    const ins = await db.from('profiles').insert({ user_id:user.id,name,meta:structuredClone(next),team:myTeam(next) }).select(fields).single();
    if (epoch!==generation) return 'La sesión ha cambiado.';
    if (ins.error || !ins.data) {
      warnSave('cloud','No se pudo crear el perfil en la nube. El progreso se conserva localmente.');
      return errText(ins.error?.message ?? 'No se pudo guardar el perfil.');
    }
    // El invitado sigue activo si la creación falla. Recoger también lo jugado durante la petición.
    if (!prepare(user.id,ins.data.meta)) return 'Perfil creado. Vuelve a entrar para completar la sincronización.';
  }
  account = { id: user.id, email: user.email ?? '', name };
  setCreatorAccount(account.email);
  goOnline(account.name);
  setSaveHook(schedule);
  schedule();
  return null;
}

/** Al arrancar no se renueva un perfil ajeno como si fuera de invitado. */
export async function restoreAccount(): Promise<void> {
  const epoch = generation;
  try {
    const { data, error } = await supabase().auth.getSession();
    if (epoch!==generation) return;
    if (error) throw error;
    retryRestore = false;
    if (data.session?.user) {
      const problem = await attach(data.session.user);
      if (generation === epoch + 1 && problem) retryRestore = true;
    } else {
      if (meta().acct) detachProfile();
      saved('cloud');
    }
  } catch {
    if (!account && (generation === epoch || generation === epoch + 1)) {
      retryRestore = true;
      warnSave('cloud',pending);
    }
  }
}

export async function signUp(email: string, password: string, name: string): Promise<string | null> {
  name = name.trim();
  if (!NAME_RE.test(name)) return 'El nombre de cuenta debe tener de 3 a 14 letras o números, sin espacios.';
  try {
    const { data, error } = await supabase().auth.signUp({ email: email.trim(), password, options: { data: { name }, emailRedirectTo: location.origin + location.pathname } });
    if (error) return errText(error.message);
    if (!data.session || !data.user) return 'Cuenta creada. Abre el enlace de confirmación que te hemos enviado por email y después pulsa Entrar.';
    return await attach(data.user);
  } catch (e) {
    return errText((e as Error).message);
  }
}

export async function signIn(email: string, password: string): Promise<string | null> {
  try {
    const { data, error } = await supabase().auth.signInWithPassword({ email: email.trim(), password });
    if (error || !data.user) return errText(error?.message ?? 'No se pudo entrar.');
    return await attach(data.user);
  } catch (e) {
    return errText((e as Error).message);
  }
}

export async function signOut(): Promise<string | null> {
  if (timer) clearTimeout(timer);
  await push();
  if (!detachProfile()) return 'No se pudo conservar una copia local. Libera espacio antes de salir.';
  stopSync();
  account = null;
  setCreatorAccount(null);
  goOffline();
  try {
    const result = await supabase().auth.signOut();
    if (result.error) return 'No se pudo confirmar la salida en el servidor.';
  } catch { return 'No se pudo confirmar la salida en el servidor.'; }
  return null;
}

/** Equipo de duelo de otro jugador, por su nombre de cuenta. */
export async function fetchTeam(name: string): Promise<{ name: string; team: unknown[] } | null> {
  try {
    const { data, error } = await supabase().rpc('get_team', { p_name: name.trim() });
    const d = data as { name: string; team: unknown[] } | null;
    return error || !d || !Array.isArray(d.team) ? null : d;
  } catch {
    return null;
  }
}
