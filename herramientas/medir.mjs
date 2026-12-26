#!/usr/bin/env node
/*
 * Mide lo que cuesta DIBUJAR cada pantalla (punto 5 del plan de pulido,
 * calidad gráfica, decisión 106): abre el juego en Chromium sin ventana en las
 * 10 pantallas y apunta las llamadas de dibujo, los triángulos y los
 * milisegundos que tarda cada fotograma.
 *
 *   npm run medir
 *   node herramientas/medir.mjs [--calidad baja|media|alta] [--solo paris] [--partes] [--ancho 1280] [--alto 720]
 *
 * `--partes` enseña también lo que cuesta cada parte de lo que se ve (las 10
 * con más triángulos, y aparte lo de su sombra: juego.costePorParte()).
 *
 * Los milisegundos salen de SwiftShader (WebGL por software, sin tarjeta
 * gráfica): no son los de un PC de verdad, pero sirven para COMPARAR antes y
 * después de un cambio, o una calidad con otra. Las llamadas y los
 * triángulos sí son los mismos que en cualquier PC.
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const { values: op } = parseArgs({
  options: {
    calidad: { type: 'string', default: '' },
    solo: { type: 'string', default: '' },
    partes: { type: 'boolean', default: false },
    ancho: { type: 'string', default: '1280' },
    alto: { type: 'string', default: '720' },
  },
});

/** Cada pantalla y cómo se llega a ella con la dirección del juego. */
const PANTALLAS = [
  ['cueva', 'altura=100'],
  ['grieta', 'altura=330'],
  ['montaña', 'altura=560'],
  ['valencia', 'valencia=1'],
  ['madrid', 'madrid=1'],
  ['paris', 'paris=1'],
  ['londres', 'londres=1'],
  ['nuevayork', 'nuevayork=1'],
  ['roma', 'roma=1'],
  ['elcairo', 'elcairo=1'],
  ['tokio', 'tokio=1'],
  ['rio', 'rio=1'],
  ['sidney', 'sidney=1'],
  ['marrakech', 'marrakech=1'],
  ['machupicchu', 'machupicchu=1'],
  ['rusia', 'rusia=1'],
  ['grecia', 'grecia=1'],
  ['china', 'china=1'],
  ['india', 'india=1'],
  ['mexico', 'mexico=1'],
].filter(([nombre]) => !op.solo || nombre === op.solo);

/** Los fotogramas de 3 s en la página: cuánto tarda cada uno de media (ms). */
const msPorFotograma = () =>
  new Promise((listo) => {
    let n = 0;
    const t0 = performance.now();
    const paso = () => {
      n++;
      if (performance.now() - t0 < 3000) requestAnimationFrame(paso);
      else listo((performance.now() - t0) / n);
    };
    requestAnimationFrame(paso);
  });

const servidor = await createServer({ root: raiz, logLevel: 'error', server: { port: 0 } });
let navegador;
try {
  await servidor.listen();
  const url = servidor.resolvedUrls?.local[0];
  if (!url) throw new Error('Vite no ha dado una dirección local');
  navegador = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const filas = [];
  for (const [nombre, ruta] of PANTALLAS) {
    try {
      const pagina = await navegador.newPage({ locale: 'es-ES', viewport: { width: Number(op.ancho), height: Number(op.alto) } });
      pagina.on('pageerror', (e) => console.log(`[${nombre}] excepción: ${e.message}`));
      const calidad = op.calidad ? `&calidad=${op.calidad}` : '';
      // La primera vez Vite prepara los módulos: puede tardar.
      await pagina.goto(new URL(`?semilla=1&panel=1&${ruta}${calidad}`, url).href, { timeout: 90000 });
      await pagina.waitForSelector('body[data-listo]', { timeout: 30000 });
      await pagina.waitForTimeout(1500);
      const ms = await pagina.evaluate(msPorFotograma);
      const texto = (await pagina.textContent('#panel')) ?? '';
      const llamadas = Number(/llamadas\s+(\d+)/.exec(texto)?.[1] ?? NaN);
      const triangulos = Number((/triángulos\s+([\d.]+)/.exec(texto)?.[1] ?? 'NaN').replaceAll('.', ''));
      const nivel = /calidad\s+(.+)/.exec(texto)?.[1]?.trim() ?? '';
      filas.push({ pantalla: nombre, calidad: nivel, llamadas, triangulos, 'ms/fotograma': Math.round(ms) });
      if (op.partes) {
        const coste = await pagina.evaluate(() => window.juego.costePorParte());
        console.log(`\n${nombre}: ${coste.total.calls} llamadas, ${coste.total.triangles} triángulos`);
        console.table(coste.partes.slice(0, 10));
      }
      await pagina.close();
    } catch (e) {
      console.log(`[${nombre}] no se pudo medir: ${e instanceof Error ? e.message.split('\n')[0] : e}`);
      process.exitCode = 1;
    }
  }
  console.log(`\nCalidad pedida: ${op.calidad || '(la guardada o auto)'} · ${op.ancho}×${op.alto} · SwiftShader (ms solo para comparar)`);
  console.table(filas);
} catch (e) {
  console.error(`No se pudo medir: ${e instanceof Error ? e.message : e}`);
  process.exitCode = 1;
} finally {
  await navegador?.close();
  await servidor.close();
}
