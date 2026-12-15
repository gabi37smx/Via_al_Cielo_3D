#!/usr/bin/env node
/*
 * Prueba de lo INSTALABLE (decisión 120), con el juego ya compilado:
 *
 *   npm run build && npm run prueba-instalable
 *   npm run exe && npm run prueba-instalable -- --exe     (el .exe de verdad)
 *
 * 1. La APP DEL NAVEGADOR: sirve dist/ como lo haría titan y, con Chromium,
 *    mira que el manifiesto y sus iconos estén, que el trabajador (sw.js) se
 *    ponga en marcha y guarde el juego (y la música de la cueva al sonar) y
 *    que, SIN RED, el juego vuelva a abrir y se pueda jugar solo.
 * 2. El PROGRAMA DE WINDOWS (Electron): se abre su ventana con el juego en
 *    app://via-al-cielo/, se leen los modelos y la música, se guarda en el
 *    navegador, no se sale de dist/ y se puede jugar solo. Con --exe, el
 *    programa empaquetado (instalables/win-unpacked) en vez de `electron .`.
 *
 * 3. EN RED (si se compiló con el .env): el programa y un navegador entran en
 *    la misma sala y se ven los dos (Supabase también desde app://).
 *
 * Deja capturas/instalable-sin-red.png y capturas/escritorio.png. Abre una
 * ventana de verdad unos segundos (la del programa de Windows).
 */
import { existsSync } from 'node:fs';
import { mkdir, readdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { _electron as electron, chromium } from 'playwright';
import { preview } from 'vite';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const conExe = process.argv.includes('--exe');
let fallos = 0;
function comprobar(bien, texto) {
  console.log(`${bien ? '✔' : '✘'} ${texto}`);
  if (!bien) fallos++;
}
if (!existsSync(join(raiz, 'dist', 'sw.js'))) {
  console.error('Falta dist/ (o es de antes de la decisión 120): npm run build');
  process.exit(1);
}
await mkdir(join(raiz, 'capturas'), { recursive: true });

/** Errores de la página, menos los de la red cuando se quita a propósito (y los avisos del dibujo por software). */
function apuntarErrores(p, errores) {
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => {
    const t = m.text();
    if (m.type() === 'error' && !/GL Driver|net::ERR_INTERNET_DISCONNECTED|Failed to fetch|ERR_NAME_NOT_RESOLVED|WebSocket/.test(t)) errores.push(`${t} (${m.location().url})`);
  });
}

// 1 · La app del navegador
const servidor = await preview({ root: raiz, logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } });
const url = servidor.resolvedUrls.local[0].replace('127.0.0.1', 'localhost'); // localhost cuenta como https
const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const ctx = await nav.newContext({ locale: 'es-ES', viewport: { width: 960, height: 600 } });
  const p = await ctx.newPage();
  const errores = [];
  apuntarErrores(p, errores);
  await p.goto(url);
  await p.waitForSelector('#menu:not([hidden]) .menu-solo', { timeout: 60000 });

  const manifiesto = await p.evaluate(async () => {
    const enlace = document.querySelector('link[rel=manifest]');
    const m = await (await fetch(enlace.href)).json();
    const iconos = await Promise.all(m.icons.map(async (i) => [i.sizes, i.purpose, (await fetch(new URL(i.src, enlace.href))).status]));
    return { nombre: m.name, iconos };
  });
  const tamanos = manifiesto.iconos.filter(([, , s]) => s === 200).map(([t, pr]) => `${t}${pr === 'maskable' ? ' (maskable)' : ''}`);
  comprobar(tamanos.includes('192x192') && tamanos.includes('512x512') && tamanos.includes('512x512 (maskable)'), `manifiesto «${manifiesto.nombre}» con sus iconos: ${tamanos.join(', ')}`);

  const guardado = await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
    // Espera a que acabe de guardar (install) y se active.
    for (let i = 0; i < 100 && !navigator.serviceWorker.controller; i++) await new Promise((r) => setTimeout(r, 100));
    const nombres = await caches.keys();
    const c = await caches.open(nombres.find((n) => n.startsWith('via-al-cielo-3d-')));
    return { nombres, archivos: (await c.keys()).map((r) => new URL(r.url).pathname) };
  });
  comprobar(
    guardado.nombres.length === 1 && guardado.archivos.some((a) => a.endsWith('.glb')) && guardado.archivos.some((a) => /assets\/index-.*\.js$/.test(a)),
    `el trabajador guarda el juego (${guardado.archivos.length} archivos en ${guardado.nombres[0]})`,
  );
  comprobar(!guardado.archivos.some((a) => a.includes('/musica/')), 'la música no se guarda de golpe (cada canción, al sonar)');

  // Lo que mira Chrome para ofrecer «Instalar» (el botón del menú sale cuando lo ofrece).
  const cdp = await ctx.newCDPSession(p);
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
  comprobar(installabilityErrors.length === 0, `Chrome lo da por instalable${installabilityErrors.length ? `: ${installabilityErrors.map((e) => e.errorId).join(', ')}` : ''}`);

  // Jugando con red, la música que suena se guarda (la de la cueva).
  await p.click('.menu-solo');
  await p.waitForSelector('body[data-listo]', { timeout: 120000 });
  const musicaGuardada = await p.evaluate(async () => {
    for (let i = 0; i < 60; i++) {
      if (await caches.match('musica/cuevas.mp3', { ignoreVary: true })) return true;
      await new Promise((r) => setTimeout(r, 500));
    }
    return false;
  });
  comprobar(musicaGuardada, 'la música de la cueva se guarda la primera vez que suena');

  await ctx.setOffline(true);
  const t0 = Date.now();
  await p.reload();
  await p.waitForSelector('#menu:not([hidden]) .menu-solo', { timeout: 60000 });
  await p.click('.menu-solo');
  await p.waitForSelector('body[data-listo]', { timeout: 120000 });
  comprobar(true, `SIN RED, el juego vuelve a abrir y se juega solo (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  await p.screenshot({ path: join(raiz, 'capturas', 'instalable-sin-red.png') });
  comprobar(errores.length === 0, `sin errores en la consola${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
  await ctx.close();
} catch (e) {
  await nav.close();
  throw e;
}

// 2 · El programa de Windows
let opciones = { args: ['.'], cwd: raiz };
if (conExe) {
  const carpeta = join(raiz, 'instalables', 'win-unpacked');
  const exe = existsSync(carpeta) && (await readdir(carpeta)).find((f) => f.endsWith('.exe'));
  if (!exe) {
    console.error('Falta instalables/win-unpacked: npm run exe');
    process.exit(1);
  }
  opciones = { executablePath: join(carpeta, exe), args: [] };
}
const programa = await electron.launch(opciones);
try {
  const v = await programa.firstWindow();
  const errores = [];
  apuntarErrores(v, errores);
  await v.waitForSelector('#menu:not([hidden]) .menu-solo', { timeout: 60000 });
  comprobar(v.url().startsWith('app://via-al-cielo/'), `${conExe ? 'el .exe' : 'Electron'} abre el juego en su ventana (${v.url()})`);
  comprobar(await v.locator('.menu-instalar').isHidden(), 'en el programa no sale «Instalar» (ya lo está)');
  const lecturas = await v.evaluate(async () => {
    const estado = async (ruta) => (await fetch(ruta).catch(() => ({ status: 'error' }))).status;
    localStorage.setItem('via-al-cielo-3d:prueba', 'si');
    return {
      modelo: await estado('./modelos/escaladora.glb'),
      musica: await estado('./musica/cuevas.mp3'),
      fuera: await estado('/../package.json'),
      noExiste: await estado('./nada.txt'),
      guarda: localStorage.getItem('via-al-cielo-3d:prueba'),
      seguro: isSecureContext,
    };
  });
  comprobar(lecturas.modelo === 200 && lecturas.musica === 200, `lee los modelos (${lecturas.modelo}) y la música (${lecturas.musica})`);
  comprobar(lecturas.fuera === 404 && lecturas.noExiste === 404, `no sale de dist/ (${lecturas.fuera}) y lo que no existe da 404 (${lecturas.noExiste})`);
  errores.length = 0; // los dos 404 de arriba son a propósito
  comprobar(lecturas.guarda === 'si' && lecturas.seguro, 'guarda en el navegador (cartera, progreso) y cuenta como sitio seguro (WebRTC)');
  const conRed = !(await v.locator('.menu-crear').isDisabled());
  await v.click('.menu-solo');
  await v.waitForSelector('body[data-listo]', { timeout: 120000 });
  await v.waitForTimeout(1500);
  await v.screenshot({ path: join(raiz, 'capturas', 'escritorio.png') });
  comprobar(true, 'se juega solo');
  comprobar(errores.length === 0, `sin errores en la consola${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);

  // 3 · En red: el programa y un navegador (con el juego servido como en titan) en la misma sala.
  if (!conRed) console.log('– sin .env al compilar: la carrera está apagada y no se prueba la sala');
  else {
    const { generarCodigo } = await import('../src/red/protocolo.ts');
    const codigo = generarCodigo();
    const web = await (await nav.newContext({ locale: 'es-ES', viewport: { width: 640, height: 400 } })).newPage();
    await v.goto(`app://via-al-cielo/index.html?sala=${codigo}&nombre=Exe`);
    await web.goto(`${url}?sala=${codigo}&nombre=Web`);
    const seVen = async (pagina) =>
      pagina
        .waitForFunction(() => /Exe/.test(document.querySelector('#sala')?.textContent ?? '') && /Web/.test(document.querySelector('#sala')?.textContent ?? ''), null, { timeout: 90000 })
        .then(() => true, () => false);
    const [enExe, enWeb] = await Promise.all([seVen(v), seVen(web)]);
    comprobar(enExe && enWeb, `sala ${codigo}: el programa y el navegador se ven los dos (programa: ${enExe ? 'sí' : 'no'}, navegador: ${enWeb ? 'sí' : 'no'})`);
  }
} finally {
  await programa.close();
  await nav.close();
  await new Promise((r) => servidor.httpServer.close(r));
}

console.log(fallos ? `\n${fallos} comprobaciones fallidas` : '\nTodo bien');
process.exit(fallos ? 1 : 0);
