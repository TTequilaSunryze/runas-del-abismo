import { pendingOf } from '../game/run';
import { decision, terminal } from '../game/cooperation';
import { esc, ui } from './ctx';
import './coop.css';

let armed = '', expanded = false, previous = '', current = ui.session, folded = false;
const button = (op: string, label: string, id = '') =>
  `<button class="orn-btn orn-sm ${op === 'confirm' ? 'danger' : 'sec'}" data-coop="${op}" data-id="${esc(id)}">${label}</button>`;

/** Capa independiente para no desmontar una escena ni un selector cada segundo. */
export function showCoop(): void {
  const s = ui.session, r = s?.run;
  let box = document.getElementById('coop-status');
  if (s !== current) { current = s; armed = ''; expanded = false; folded = false; previous = ''; }
  if (document.getElementById('introvid') || !s || s.t.kind !== 'online' || r?.arena || (r && terminal(r) && !s.issue)) { box?.remove(); return; }
  let html = '', modal = false;
  const menu = '<button class="orn-btn sec" data-act="home">Volver al menú</button>';
  const waits = s.waits();
  const target = waits.find(w => w.scope === armed);
  if (s.issue) { html = `<h3>${esc(s.issue)}</h3>${menu}`; modal = true; }
  else if (s.paused()) {
    html = `<h3>Expedición en pausa</h3><p>${s.isHost ? 'Conexión perdida. El grupo espera a que vuelvas.' : 'Esperando al anfitrión original. No hay relevo. La partida se reanudará al recuperar la conexión.'}</p><p>Puedes esperar aquí o volver desde Continuar.</p>${menu}`;
    modal = true;
  } else if (target) {
    html = `<h3>¿Expulsar a ${esc(target.name)}?</h3><p>Perderá el control de su héroe hasta el final de esta expedición. Conserva lo ya ganado. Para aplazar solo esta decisión, cancela y usa «Continuar sin esperar».</p>${button('cancel', 'Cancelar')} ${button('confirm', 'Expulsar', target.id)}`;
    modal = true;
  } else if (r && s.returned && !s.isHost) {
    const h = r.heroes.find(x => x.owner === s.myId);
    if (h) {
      const due = pendingOf(r, h), next = decision(r, h);
      if (next && !due.length) due.push(next.reason);
      html = `<h3>De vuelta al grupo · ${esc(h.name)}</h3><p>Zona ${r.zone + 1} · Sala ${r.step + 1}</p>
        <p>En tu inventario · ${h.gold} de oro · ${h.escofinas ?? 0} escofinas · ${h.relics.length} reliquias</p>
        <p>${due.length ? 'Pendiente de elegir · ' + esc(due.join(', ')) : 'Sin elecciones pendientes.'}</p>${button('ok', 'Volver al juego')}`;
      modal = true;
    }
  } else if (waits.length) {
    const rows = folded ? [] : waits.filter(w => expanded || (w.reason && r?.phase !== 'combat'));
    html = button('toggle', expanded ? 'Ocultar grupo' : 'Grupo · ' + (waits.length + 1)) +
      (!expanded && rows.length ? ' ' + button('hide', 'Minimizar') : '') + rows.map(w =>
        `<div class="coop-row"><b>${esc(w.name)}</b> · ${esc(w.reason || 'listo')}${w.left ? ` · ${w.left} s` : ''}
      ${w.left === 0 ? button('skip', 'Continuar sin esperar', w.id) : ''} ${expanded ? button('kick', 'Expulsar', w.id) : ''}</div>`).join('');
  }
  if (!html) { box?.remove(); return; }
  if (!box) { box = document.createElement('aside'); box.id = 'coop-status'; document.body.append(box); previous = ''; }
  if (html === previous) return;
  previous = html;
  box.className = modal ? 'coop-modal' : 'coop-dock';
  box.innerHTML = `<section class="panel orn-frame" role="${modal ? 'dialog' : 'status'}">${html}</section>`;
  box.onclick = e => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-coop]');
    if (!el) return;
    const player = waits.find(w => w.id === el.dataset.id);
    switch (el.dataset.coop) {
      case 'ok': s.returned = false; break;
      case 'toggle': expanded = !expanded; folded = !expanded; break;
      case 'hide': folded = true; break;
      case 'kick': armed = player?.scope ?? ''; break;
      case 'cancel': armed = ''; break;
      case 'confirm': if (target) s.expel(target.id, armed); armed = ''; break;
      case 'skip': if (player?.token) s.continueWithout(player.id, player.token); break;
    }
    showCoop();
  };
}
