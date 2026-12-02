import { isMuted, musicVolume } from '../audio/sfx';

export const frontArt = `${import.meta.env.BASE_URL}ui/`;

/** Control compartido entre la cabecera y el panel de sonido de la portada. */
export function frontVolume(): string {
  const muted = isMuted();
  return `<span class="vol pixel-volume">
    <button class="raw" data-act="mute" aria-label="Silenciar sonido" aria-pressed="${muted}">${muted ? 'Silencio' : 'Sonido'}</button>
    <input type="range" data-volume min="0" max="100" value="${Math.round(musicVolume() * 100)}" aria-label="Volumen de la música" ${muted ? 'disabled' : ''}>
  </span>`;
}
