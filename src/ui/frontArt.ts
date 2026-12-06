import { isMuted, musicVolume } from '../audio/sfx';
import { tip } from './ctx';
import { medal, ornamentalIcon } from './ornamental';

export const frontArt = `${import.meta.env.BASE_URL}ui/`;

/**
 * Control de volumen único (ART.GLOBAL.02): portada, ajustes, banda superior, asentamiento y combate.
 * Medallón B02 con los iconos B07 de sonido y silencio, y deslizador con la pista y el tirador B05.
 * Conserva las acciones `mute` y `data-volume`, su valor y sus preferencias.
 */
export function frontVolume(): string {
  const muted = isMuted();
  const label = muted ? 'Activar el sonido' : 'Silenciar el sonido';
  return `<span class="vol pixel-volume orn-volume">
    ${medal(`data-act="mute" aria-label="${label}" aria-pressed="${muted}" ${tip(`<b>${muted ? 'Sonido silenciado' : 'Sonido activo'}</b><div class="sm">${label}</div>`)}`, ornamentalIcon(muted ? 'silencio' : 'sonido'), 'orn-mute')}
    <span class="orn-vol-track"><input type="range" data-volume min="0" max="100" value="${Math.round(musicVolume() * 100)}" aria-label="Volumen de la música" ${muted ? 'disabled' : ''}></span>
  </span>`;
}
