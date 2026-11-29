// Fase 1.1: panel de telemetría (creador y testers autorizados). Ventana pequeña sobre la pantalla actual:
// no cambia ninguna otra interfaz. El creador ve el resumen, exporta todo y elige el experimento de equilibrio;
// un tester solo exporta su propia perspectiva local (sin controles de equilibrio).
import { canTest, isCreatorAccount } from '../game/meta';
import { isTraining } from '../game/run';
import { EXPERIMENTS, experimentOf, summarize, type ExperimentId } from '../game/telemetry';
import { combatRecords, exportText, flushTelemetry, perspectiveRecords, selectExperiment, selectPace, selectedExperiment, selectedPace, setLabExperiment } from '../game/telemetryStore';
import { paceOf, type Pace } from '../game/pace';
import { esc, ui } from './ctx';

const ID = 'telemodal';
let msg = '';

/** Abre (o repinta) el panel. */
export function openTelemetry(): void {
  if (!canTest()) return;
  flushTelemetry();
  let box = document.getElementById(ID);
  if (!box) {
    document.body.insertAdjacentHTML('beforeend', `<div id="${ID}" class="modal"></div>`);
    box = document.getElementById(ID)!;
    box.addEventListener('click', onClick);
  }
  box.innerHTML = paint();
}

export function closeTelemetry(): void { document.getElementById(ID)?.remove(); msg = ''; }

function paint(): string {
  const boss = isCreatorAccount(), run = ui.session?.run ?? null, lab = isTraining(run), cur = experimentOf(run);
  const persp = perspectiveRecords();
  const expRow = (act: string, on: ExperimentId): string => (Object.keys(EXPERIMENTS) as ExperimentId[])
    .map((id) => `<button class="mini ${id === on ? 'on' : ''}" data-tel="${act}" data-id="${id}">${esc(EXPERIMENTS[id].label)}</button>`).join('');
  const next = selectedPace();
  const paceBtn = (k: keyof Pace, label: string, p: Pace): string => `<button class="mini ${p[k] ? 'on' : ''}" data-tel="pace" data-id="${k}">${p[k] ? '✔ ' : ''}${esc(label)}</button>`;
  const curPace = paceOf(run);
  const creator = boss ? (() => {
    const combats = combatRecords(), sum = summarize(combats);
    const rows = sum.map((x) => `<tr><td>${x.exp}</td><td>${x.combats}</td><td>${x.wins}/${x.losses}/${x.abandons}</td><td>${x.roundsAvg ?? '—'}</td><td>${x.apLeftAvg ?? '—'}</td><td>${x.usableAvg ?? '—'}</td><td>${x.noImpactPct ?? '—'}%</td></tr>`).join('');
    return `<div class="lbl">🧪 Experimento de vida enemiga (flatHp)</div>
      <p class="dim sm">Para la próxima expedición que crees como anfitrión o en solitario. Queda fijo toda la expedición (también al reanudarla). No se publica ni cambia el equilibrio de nadie. Al recargar el juego vuelve a A.</p>
      <div class="labrow">${expRow('next', selectedExperiment())}</div>
      <div class="lbl">⏩ Ritmo (Fase 1.2, independiente de la vida enemiga)</div>
      <p class="dim sm">También para la próxima expedición como anfitrión o en solitario; nunca en el reto diario ni en duelos. Al recargar el juego se apagan.</p>
      <div class="labrow">${paceBtn('map', '🗺️ Mapa compacto (9 salas)', next)}${paceBtn('tempo', '⏱️ Tiempos ágiles', next)}</div>
      ${lab ? `<div class="lbl">Laboratorio (cambia los combates que cargues desde ahora)</div><div class="labrow">${expRow('lab', cur?.id ?? 'A')}</div>` : ''}
      ${run && !lab ? `<p class="sm">Expedición actual: <b>${cur ? esc(EXPERIMENTS[cur.id].label) : 'vida oficial (A)'}</b>${curPace.map ? ' · <b>mapa compacto</b>' : ''}${curPace.tempo ? ' · <b>tiempos ágiles</b>' : ''}</p>` : ''}
      <div class="lbl">📊 Combates registrados (${combats.length}) · perspectivas (${persp.length})</div>
      ${rows ? `<table class="sm" style="width:100%;text-align:center"><tr><th>Exp.</th><th>Combates</th><th>V/D/Abandono</th><th>Rondas</th><th>PA sobrantes</th><th>Habilidades utilizables</th><th>Turnos sin efecto</th></tr>${rows}</table>` : '<p class="dim sm">Aún no hay combates terminados.</p>'}
      <div class="labrow"><button class="pri" data-tel="export" data-id="json:all">⬇ JSON (todo)</button><button data-tel="export" data-id="csv:all">⬇ CSV (todo)</button></div>`;
  })() : '';
  return `<div class="panel orn wide"><h3>📊 Telemetría de combate</h3>
    <p class="dim sm">Se registra solo en este dispositivo y sin datos personales (puestos P1–P4 y clase). ${boss ? 'Como anfitrión se guarda el combate completo; cada jugador guarda su perspectiva.' : 'Puedes exportar tu perspectiva y enviársela al creador.'}</p>
    ${creator}
    <div class="lbl">Mi perspectiva (${persp.length} combates)</div>
    <div class="labrow"><button data-tel="export" data-id="json:own">⬇ JSON (mi perspectiva)</button><button data-tel="export" data-id="csv:own">⬇ CSV (mi perspectiva)</button></div>
    ${msg ? `<div class="sm good">${esc(msg)}</div>` : ''}
    <div class="row center"><button data-tel="close">Cerrar</button></div></div>`;
}

function download(name: string, text: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function onClick(ev: MouseEvent): void {
  const el = (ev.target as HTMLElement).closest<HTMLElement>('[data-tel]');
  if (!el) { if (ev.target === document.getElementById(ID)) closeTelemetry(); return; }
  const act = el.dataset.tel, id = el.dataset.id ?? '';
  if (act === 'close') return closeTelemetry();
  if (act === 'next' && isCreatorAccount()) msg = `Próxima expedición: ${EXPERIMENTS[selectExperiment(id)].label}`;
  if (act === 'pace' && isCreatorAccount() && (id === 'map' || id === 'tempo')) { const p = selectPace(id, !selectedPace()[id]); msg = `Próxima expedición: ${p.map ? 'mapa compacto' : 'mapa oficial'} · ${p.tempo ? 'tiempos ágiles' : 'tiempos oficiales'}`; }
  if (act === 'lab' && setLabExperiment(ui.session?.run ?? null, id, { creator: isCreatorAccount() })) msg = `Laboratorio: ${EXPERIMENTS[id as ExperimentId].label}. Pulsa «Repetir» o carga un combate para aplicarlo.`;
  if (act === 'export') {
    const [fmt, scope] = id.split(':') as ['json' | 'csv', 'all' | 'own'];
    if (scope === 'all' && !isCreatorAccount()) return;
    try {
      const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
      download(`rda-telemetria-${scope === 'all' ? 'completa' : 'perspectiva'}-${stamp}.${fmt}`, exportText(fmt, scope), fmt === 'json' ? 'application/json' : 'text/csv');
      msg = 'Exportado.';
    } catch { msg = 'No se pudo exportar.'; }
  }
  openTelemetry();
}
