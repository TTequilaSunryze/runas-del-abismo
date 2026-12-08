import { boot } from './ui/app';

boot();

// MNT.01: la dirección artística usa recursos propios; el pie de portada solo muestra la versión.
document.getElementById('build')!.textContent = `versión ${typeof __BUILD__ === 'string' ? __BUILD__ : 'dev'}`;
