#!/usr/bin/env node
/*
 * Prueba del JUEGO EN EL MÓVIL (decisión 069), como en un iPhone 13 tumbado:
 *
 *   npm run prueba-movil
 *
 * 1. Con Chromium haciéndose pasar por el iPhone (pantalla táctil, toques de
 *    verdad): salen los controles; el JOYSTICK hacia arriba anda; el botón
 *    SALTAR salta; arrastrar el dedo gira la CÁMARA; y la escena va ligera
 *    (texturas por debajo de 80 MB: el iPhone tiene unos 224 MB para lienzos).
 * 2. Con WebKit (el motor de Safari, el de todos los navegadores del iPhone):
 *    arranca sin errores y salen los controles.
 *
 * Deja capturas/movil-chromium.png y capturas/movil-webkit.png. WebKit se
 * instala una vez con `npx playwright install webkit`.
 */
import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, devices, webkit } from 'playwright';
import { createServer } from 'vite';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
let fallos = 0;
function comprobar(bien, texto) {
  console.log(`${bien ? '✔' : '✘'} ${texto}`);
  if (!bien) fallos++;
}

const servidor = await createServer({ root: raiz, logLevel: 'error', server: { port: 0 } });
await servidor.listen();
const url = servidor.resolvedUrls.local[0];
await mkdir(resolve(raiz, 'capturas'), { recursive: true });

/** Abre el juego como un iPhone 13 tumbado; devuelve la página y sus errores. */
async function abrir(motor, ruta, args = {}) {
  const nav = await motor.launch(args);
  const ctx = await nav.newContext({ ...devices['iPhone 13 landscape'] });
  const p = await ctx.newPage();
  const errores = [];
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => m.type() === 'error' && !m.text().includes('GL Driver') && errores.push(m.text()));
  const t0 = Date.now();
  await p.goto(url + ruta);
  await p.waitForSelector('body[data-listo]', { timeout: 120000 });
  return { nav, ctx, p, errores, segundos: (Date.now() - t0) / 1000 };
}

try {
  // 1 · Chromium como iPhone, con toques de verdad (CDP).
  const c = await abrir(chromium, '?semilla=1&londres=1', { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  comprobar(await c.p.evaluate(() => !document.querySelector('#tactil').hidden), `Chromium (iPhone): arranca en ${c.segundos.toFixed(1)} s y salen los controles táctiles`);
  const cdp = await c.ctx.newCDPSession(c.p);
  const toque = (type, puntos) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: puntos });
  await esperar(1500);
  const base = await c.p.locator('.tactil-joystick').boundingBox();
  const cx = base.x + base.width / 2;
  const cy = base.y + base.height / 2;
  const z0 = await c.p.evaluate(() => juego.escalador.z);
  await toque('touchStart', [{ x: cx, y: cy, id: 1 }]);
  for (let k = 1; k <= 5; k++) await toque('touchMove', [{ x: cx, y: cy - k * 12, id: 1 }]);
  await esperar(2000);
  await toque('touchEnd', []);
  const z1 = await c.p.evaluate(() => juego.escalador.z);
  comprobar(z1 - z0 > 4, `El joystick hacia arriba anda hacia delante (${(z1 - z0).toFixed(1)} m en 2 s)`);
  await esperar(800);
  const s = await c.p.locator('.tactil-saltar').boundingBox();
  const y0 = await c.p.evaluate(() => juego.escalador.y);
  await toque('touchStart', [{ x: s.x + s.width / 2, y: s.y + s.height / 2, id: 2 }]);
  await toque('touchEnd', []);
  await esperar(250);
  const y1 = await c.p.evaluate(() => juego.escalador.y);
  comprobar(y1 - y0 > 1, `El botón de saltar salta (${(y1 - y0).toFixed(2)} m)`);
  await esperar(1200);
  const g0 = await c.p.evaluate(() => juego.escalador.orientacion);
  const zA = await c.p.evaluate(() => juego.escalador.z);
  const xA = await c.p.evaluate(() => juego.escalador.x);
  // Arrastrar el dedo por el medio gira la cámara: luego, el joystick hacia arriba anda hacia otro lado.
  await toque('touchStart', [{ x: 420, y: 150, id: 3 }]);
  for (let k = 1; k <= 8; k++) await toque('touchMove', [{ x: 420 - k * 25, y: 150, id: 3 }]);
  await toque('touchEnd', []);
  await esperar(500);
  await toque('touchStart', [{ x: cx, y: cy, id: 4 }]);
  for (let k = 1; k <= 5; k++) await toque('touchMove', [{ x: cx, y: cy - k * 12, id: 4 }]);
  await esperar(1200);
  await toque('touchEnd', []);
  const dx = (await c.p.evaluate(() => juego.escalador.x)) - xA;
  const dz = (await c.p.evaluate(() => juego.escalador.z)) - zA;
  comprobar(Math.abs(dx) > 1, `Arrastrar el dedo gira la cámara: luego anda hacia otro lado (${dx.toFixed(1)} m de lado, ${dz.toFixed(1)} de frente; giro inicial ${g0.toFixed(2)})`);
  const memoria = await c.p.evaluate(() => juego.memoria());
  comprobar(memoria.texturas < 80, `Texturas ligeras en el móvil: ${memoria.texturas} MB (en el ordenador, unos 150)`);
  await c.p.screenshot({ path: resolve(raiz, 'capturas/movil-chromium.png') });
  comprobar(c.errores.length === 0, `Sin errores en la consola${c.errores.length ? `: ${c.errores.slice(0, 3).join(' | ')}` : ''}`);
  await c.nav.close();

  // 2 · WebKit (Safari).
  const w = await abrir(webkit, '?semilla=1&londres=1');
  comprobar(await w.p.evaluate(() => !document.querySelector('#tactil').hidden), `WebKit (Safari, iPhone): arranca en ${w.segundos.toFixed(1)} s y salen los controles táctiles`);
  await esperar(1500);
  await w.p.screenshot({ path: resolve(raiz, 'capturas/movil-webkit.png') });
  comprobar(w.errores.length === 0, `WebKit: sin errores en la consola${w.errores.length ? `: ${w.errores.slice(0, 3).join(' | ')}` : ''}`);
  await w.nav.close();
} catch (e) {
  console.log(`✘ Error: ${e.message}`);
  fallos++;
} finally {
  await servidor.close();
}
console.log(fallos === 0 ? 'Todo bien' : `${fallos} fallo(s)`);
process.exit(fallos === 0 ? 0 : 1);
