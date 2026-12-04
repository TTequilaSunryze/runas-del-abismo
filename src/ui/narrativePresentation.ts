/** Estructura visual compartida por el juego y la galería de arte; sin estado de expedición. */
export const narrativeEscape = (s:unknown):string=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]!));
export const narrativeShell = '<section class="narrative-event" aria-labelledby="narrative-title"><canvas class="narrative-scene" aria-hidden="true"></canvas><header class="narrative-hud"></header><article class="narrative-panel"></article></section>';
export const narrativeHeading = (title:string)=>`<h1 id="narrative-title">${narrativeEscape(title)}</h1><div class="narrative-divider" aria-hidden="true"></div>`;
export const narrativeCopy = (copy:string)=>`<p class="narrative-copy">${narrativeEscape(copy)}</p>`;
export const narrativeOption = (label:string,attributes:string)=>`<button class="narrative-option" ${attributes}>${narrativeEscape(label)}</button>`;
