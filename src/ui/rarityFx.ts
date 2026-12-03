/** Efectos ornamentales de rareza sin reloj de juego ni bucles por carta. */
import type { Rarity2 } from '../core/runes2';
import './rarityFx.css';

let observer: IntersectionObserver | undefined;
const observed = new Set<HTMLElement>();

function watch(el: HTMLElement): void {
  if (!observer && typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const node = entry.target as HTMLElement;
        if (!node.isConnected) { observer!.unobserve(node); observed.delete(node); continue; }
        node.dataset.fxVisible = String(entry.isIntersecting);
      }
    });
  }
  // El DOM de la partida se repinta; no conservar cartas desconectadas.
  for (const old of observed) if (!old.isConnected) { observer?.unobserve(old); observed.delete(old); }
  if (observer) { observed.add(el); observer.observe(el); }
  else el.dataset.fxVisible = 'true';
}

if (typeof document !== 'undefined') {
  document.documentElement.toggleAttribute('data-fx-paused', document.hidden);
  document.addEventListener('visibilitychange', () => {
    document.documentElement.toggleAttribute('data-fx-paused', document.hidden);
  });
}

/** Capas técnicas de píxeles: ninguna ilustración se modifica. */
export function rarityFx(card: HTMLElement, art: HTMLElement, rarity: Rarity2 | 'evolution', reveal: boolean): void {
  card.dataset.fxRarity = rarity;
  if (reveal) card.dataset.fxReveal = 'true';
  if (rarity !== 'common') {
    const layer = document.createElement('span');
    layer.className = 'rarity-fx'; layer.setAttribute('aria-hidden', 'true');
    const ambient = document.createElement('i'); ambient.className = 'rarity-ambient'; layer.append(ambient);
    const aura = document.createElement('i'); aura.className = 'rarity-aura'; layer.append(aura);
    // Motas cuadradas y cruces escalonadas distribuidas por los márgenes del arte.
    const n = rarity === 'legendary' ? 18 : rarity === 'evolution' ? 14 : 9;
    for (let i = 0; i < n; i++) {
      const particle = document.createElement('i'); particle.className = 'rarity-pixel';
      const side = i % 2, band = Math.floor(i / 2);
      particle.style.setProperty('--x', `${side ? 79 + (band * 7) % 17 : 5 + (band * 7) % 17}%`);
      particle.style.setProperty('--y', `${22 + (i * 13) % 68}%`);
      particle.style.setProperty('--delay', `-${(i * .53).toFixed(2)}s`);
      particle.style.setProperty('--period', `${3.8 + (i % 4) * .6}s`);
      particle.style.setProperty('--size', rarity === 'legendary' && i % 7 === 0 ? '6px' : i % 3 === 0 ? '4px' : '2px');
      if (i % 3 === 1) particle.classList.add('rarity-alt');
      layer.append(particle);
    }
    art.prepend(layer);
    const ornaments = document.createElement('span');
    ornaments.className = 'rarity-ornaments'; ornaments.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 4; i++) ornaments.append(document.createElement('i'));
    card.append(ornaments);
  }
  watch(card);
}
