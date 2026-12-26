import { saved, warnSave } from './saveStatus';
import type { RunState } from './run';
import { saveRun } from '../net/transport';
import { confirmFinal, isClosed, keepFinal, pendingFinal, readHost } from './snapshot';
import { terminal } from './cooperation';

// Una cola por código, incluso al volver al menú y crear una Session nueva.
interface Write { state: RunState; secret: string; failed: () => void }
const queues = new Map<string, { busy: boolean; next?: Write }>();

export function persistRoom(state: RunState, secret: string, failed: () => void): void {
  const code = state.code;
  const queue = queues.get(code) ?? { busy: false };
  const pending = pendingFinal(code);
  if (pending && pending.coop?.id !== state.coop?.id) return;
  if (terminal(state)) {
    if (!pending && isClosed(state.coop?.id)) return;
    keepFinal(state);
  } else if (pending || isClosed(state.coop?.id)) return;
  queue.next = { state: structuredClone(state), secret, failed };
  queues.set(code, queue);
  if (!queue.busy) void flushCloud(code, queue);
}

async function flushCloud(code: string, queue: { busy: boolean; next?: Write }): Promise<void> {
  queue.busy = true;
  try {
    while (queue.next) {
      const { state, secret, failed } = queue.next;
      queue.next = undefined;
      const ok = await saveRun(code, secret, state).catch(() => false);
      if (!ok) {
        warnSave('room','No se pudo guardar la sala en la nube. Comprueba la conexión. Volveremos a intentarlo.');
        failed();
      } else {
        saved('room');
        if (terminal(state)) confirmFinal(state, secret);
      }
    }
  } finally { queues.delete(code); }
}

/** La clave sólo se lee del registro privado existente, nunca de un mensaje. */
export function retryFinal(): void {
  const host = readHost();
  if (!host || queues.has(host.code)) return;
  const state = pendingFinal(host.code);
  if (state) persistRoom(state, host.secret, () => { /* sigue pendiente en disco */ });
}
