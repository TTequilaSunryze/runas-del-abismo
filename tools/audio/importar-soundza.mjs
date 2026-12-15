// AUDIO.DEMO.01: descarga de Soundza solo los sonidos aprobados (`elegidos` de seleccion.json) y actualiza el manifiesto.
//   SOUNDZA_API_KEY=... node tools/audio/importar-soundza.mjs
// Se puede repetir: lo ya descargado no se vuelve a pedir. No borra archivos.
import { access, readFile, writeFile } from 'node:fs/promises';

const API = 'https://api.soundza.com/v1';
const OUT = new URL('../../public/sounds/', import.meta.url);
const MANIFEST = new URL('manifest.json', OUT);
const EXT = /^(wav|mp3|ogg|flac|m4a)$/;

const readJson = async (url) => JSON.parse(await readFile(url, 'utf8'));
const exists = (url) => access(url).then(() => true, () => false);

const picks = await readJson(new URL('seleccion.json', import.meta.url));
const manifest = await readJson(MANIFEST);
if (!Object.values(picks).some((p) => p.elegidos.length)) {
  console.log('No hay sonidos elegidos en tools/audio/seleccion.json.');
  process.exit(0);
}
const key = process.env.SOUNDZA_API_KEY;
if (!key) { console.error('Falta SOUNDZA_API_KEY (gratis en https://soundza.com/developers/keys).'); process.exit(1); }
const headers = { Authorization: `Bearer ${key}` };

async function get(url) {
  // la clave solo viaja a la API de Soundza
  if (new URL(url).origin !== new URL(API).origin) throw new Error(`Dirección inesperada: ${url}`);
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res;
}

let failed = 0;
for (const [slot, { elegidos }] of Object.entries(picks)) {
  const def = manifest.slots[slot];
  if (!def) { console.error(`Slot desconocido: ${slot}`); failed++; continue; }
  const files = [];
  for (const id of elegidos) {
    const old = def.files.find((f) => f.soundzaId === id);
    if (old && await exists(new URL(old.file, OUT))) { files.push(old); continue; }
    try {
      const body = await (await get(`${API}/sounds/${encodeURIComponent(id)}`)).json();
      const sound = body.sound ?? body;
      const ext = String(sound.file_extension ?? 'wav').replace(/^\./, '').toLowerCase();
      if (!EXT.test(ext)) throw new Error(`Formato no admitido: ${ext}`);
      if (!sound.download_url) throw new Error('La ficha no trae enlace de descarga');
      const res = await get(sound.download_url);
      const type = res.headers.get('content-type') ?? '';
      if (/json|html/.test(type)) throw new Error(`La descarga no es audio (${type})`);
      const file = `${slot}_${id.replace(/[^a-z0-9]/gi, '').slice(-8)}.${ext}`;
      await writeFile(new URL(file, OUT), Buffer.from(await res.arrayBuffer()));
      files.push({ file, syncMs: sound.sync_ms ?? 0, soundzaId: id, title: sound.title ?? '', url: sound.url ?? '',
        license: 'https://soundza.com/license', ai: sound.ai_content ?? null });
      console.log(`${slot}: ${sound.title} -> ${file}`);
    } catch (e) {
      failed++;
      if (old) files.push(old);
      console.error(`${slot} (${id}): ${e.message}`);
    }
  }
  def.files = files;
}
await writeFile(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
process.exitCode = failed ? 1 : 0;
