import { onSaveStatus, saved, saveIssues } from '../game/saveStatus';
import { saveMeta } from '../game/meta';
import { esc } from './ctx';
import './saveStatus.css';

/** Los avisos de persistencia también deben verse en portada, sin una Session activa. */
export function installSaveStatus(): void {
  const panel = document.createElement('aside');
  panel.className='save-status';
  panel.setAttribute('aria-live','polite');
  document.body.append(panel);
  onSaveStatus(()=>{
    const issues=saveIssues();
    panel.hidden=!issues.length;
    panel.innerHTML='<section class="panel orn-frame"><div class="orn-frame-body orn-scroll">'+issues.map(([id,text])=>`<div><p>${esc(text)}</p>
      ${id==='local'?'<button class="orn-btn pri orn-sm" data-retry>Reintentar</button>':''}
      <button class="orn-btn sec orn-sm" data-dismiss="${id}">Entendido</button></div>`).join('')+'</div></section>';
    panel.onclick=e=>{
      const button=(e.target as HTMLElement).closest('button');
      if (!button) return;
      if (button.hasAttribute('data-retry')) { saveMeta(); return; }
      for (const [id] of issues) if (button.dataset.dismiss===id) saved(id);
    };
  });
}
