import { CLASSES } from '../core/classes/classes';
import type { Session } from '../game/session';
import { unitPortraitUrl } from '../render/sprites';
import { esc } from './ctx';

export function roomRoster(s: Session): string {
  const players = s.lobby();
  const status = !s.t.connected() ? 'Conexión perdida · Reconectando…' : !s.hostPresent() ? 'Anfitrión desconectado' : '';
  return `<section class="panel room-roster" aria-label="Jugadores de la sala">
    <header class="room-heading"><span>Sala <b class="room-code">${esc(s.code)}</b></span><span>${players.length}/4 jugadores</span></header>
    ${status ? `<p class="room-warning" role="status">${status}</p>` : ''}
    <ul>${players.map((p, i) => `<li class="room-player ${i > 3 ? 'room-reserve' : ''}">
      <span class="room-portrait"><img src="${unitPortraitUrl(p.cls, 'hero', 0, p.look.skin)}" width="32" height="32" alt=""></span>
      <div><b>${esc(p.name)}${p.id === s.myId ? ' <small>(tú)</small>' : ''}</b>
        <small>${esc(CLASSES[p.cls].name)}</small>
        <small class="${p.host || p.ready ? 'room-ready' : ''}">${p.host ? 'Anfitrión' : p.ready ? 'Preparado' : 'En espera'}</small></div>
    </li>`).join('')}</ul>
  </section>`;
}
