#!/usr/bin/env node
/*
 * Prueba de red con OCHO navegadores a la vez (decisión 108) contra Supabase:
 *
 *   npm run prueba-ocho
 *   npm run prueba-ocho -- --reserva    (sin enlaces directos: todo por Supabase)
 *
 * 1. Entran 8 en la misma sala, uno tras otro.
 * 2. Todos ven a los 8, con la misma semilla y el mismo anfitrión.
 * 3. Cada uno tiene enlace directo (WebRTC, decisión 107) con los otros 7:
 *    28 enlaces en total. Con --reserva, ninguno.
 * 4. El primero corre y los otros 7 le ven donde está de verdad.
 * 5. Un noveno intenta entrar: la sala está llena.
 *
 * Las páginas van en una ventana diminuta (SwiftShader dibuja con el
 * procesador y son 8 a la vez). Tarda ~2-3 minutos. Necesita el .env.
 * Mientras corre no se toca el repositorio (Vite recargaría las páginas).
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const reserva = process.argv.includes('--reserva');
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const codigo = Array.from({ length: 4 }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join('');
const NOMBRES = ['Ana', 'Beto', 'Carla', 'Dani', 'Eva', 'Fran', 'Gala', 'Hugo'];
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
let fallos = 0;

function comprobar(bien, texto) {
  console.log(`${bien ? '✔' : '✘'} ${texto}`);
  if (!bien) fallos++;
}

/** Espera hasta que `condicion(red)` se cumpla en la página (o se acabe el plazo). */
async function esperarRed(pagina, condicion, plazo = 30000) {
  const fin = Date.now() + plazo;
  let red = null;
  while (Date.now() < fin) {
    red = await pagina.evaluate(() => window.juego?.red ?? null);
    if (red && condicion(red)) return red;
    await esperar(500);
  }
  return red;
}

const servidor = await createServer({ root: raiz, logLevel: 'error', server: { port: 0 } });
let navegador;
try {
  await servidor.listen();
  const url = servidor.resolvedUrls?.local[0];
  navegador = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

  async function entrar(nombre) {
    const contexto = await navegador.newContext({ locale: 'es-ES', viewport: { width: 320, height: 200 } });
    const pagina = await contexto.newPage();
    pagina.on('pageerror', (e) => console.log(`[${nombre} excepción] ${e.message}`));
    pagina.on('console', (m) => {
      if (m.type() === 'error' && !m.text().includes('GL Driver')) console.log(`[${nombre} error] ${m.text()}`);
    });
    await pagina.goto(new URL(`?sala=${codigo}&nombre=${nombre}&calidad=baja${reserva ? '&red=supabase' : ''}`, url).href);
    return { nombre, contexto, pagina };
  }

  console.log(`Sala de prueba: ${codigo}${reserva ? ' (--reserva: sin enlaces directos)' : ''}`);
  // 1 · Entran los 8, uno tras otro (el primero espera a que Vite lo prepare todo).
  const jugadores = [];
  for (const nombre of NOMBRES) {
    const j = await entrar(nombre);
    await j.pagina.waitForSelector('body[data-listo]', { timeout: 90000 });
    jugadores.push(j);
  }

  // 2 · Todos ven a los 8, con la misma semilla y anfitrión.
  const redes = await Promise.all(jugadores.map((j) => esperarRed(j.pagina, (r) => r.miembros.length === 8)));
  comprobar(
    redes.every((r) => r?.miembros.length === 8),
    `Todos ven a los 8: ${redes.map((r, i) => `${NOMBRES[i]} ${r?.miembros.length}`).join(', ')}`,
  );
  comprobar(new Set(redes.map((r) => r?.semilla)).size === 1, `Misma torre para los 8 (semilla ${redes[0]?.semilla})`);
  comprobar(redes.every((r) => r?.anfitrion === 'Ana'), 'Ana es la anfitriona para los 8');

  // 3 · Los enlaces directos: 7 cada uno (28 en total); con --reserva, 0.
  const directos = reserva ? 0 : 7;
  const t0 = Date.now();
  const enlaces = await Promise.all(jugadores.map((j) => esperarRed(j.pagina, (r) => r.enlaces?.directos === directos, 45000)));
  const abiertos = enlaces.map((r) => r?.enlaces?.directos ?? 0);
  comprobar(
    abiertos.every((n) => n === directos),
    `${reserva ? 'Sin enlaces directos' : `Enlaces directos abiertos: ${abiertos.reduce((a, b) => a + b, 0) / 2} de 28`} (${abiertos.join(' ')}) en ${((Date.now() - t0) / 1000).toFixed(1)} s`,
  );

  // 4 · Ana corre y los otros 7 la ven donde está.
  const ana = jugadores[0];
  await ana.pagina.keyboard.down('KeyA');
  await esperar(1500);
  await ana.pagina.keyboard.up('KeyA');
  await esperar(reserva ? 3000 : 1500); // que pare y llegue el último estado (por reserva, 1 por segundo)
  const real = await ana.pagina.evaluate(() => ({ x: juego.escalador.x, y: juego.escalador.y, z: juego.escalador.z }));
  const distancias = [];
  for (const j of jugadores.slice(1)) {
    const r = await esperarRed(j.pagina, (x) => x.rivales.some((v) => v.nombre === 'Ana' && v.visible));
    const vista = r?.rivales.find((v) => v.nombre === 'Ana');
    distancias.push(vista ? Math.hypot(vista.x - real.x, vista.y - real.y, vista.z - real.z) : Infinity);
  }
  comprobar(distancias.every((d) => d < 0.5), `Los otros 7 ven a Ana donde está de verdad (a ${distancias.map((d) => d.toFixed(2)).join(', ')} m)`);

  // 5 · El noveno no cabe.
  const noveno = await entrar('Iris');
  await noveno.pagina.waitForSelector('body[data-listo], #menu:not([hidden])', { timeout: 60000 }).catch(() => {});
  const texto = await noveno.pagina
    .waitForFunction(() => document.body.innerText.includes('llena'), null, { timeout: 30000 })
    .then(() => true)
    .catch(() => false);
  comprobar(texto, 'Un noveno no puede entrar: la sala está llena');
  await noveno.contexto.close();
} catch (e) {
  console.error(`La prueba se ha roto: ${e instanceof Error ? e.message : e}`);
  fallos++;
} finally {
  await navegador?.close();
  await servidor.close();
}
console.log(fallos ? `\n${fallos} comprobación(es) fallida(s)` : '\nOcho OK');
process.exitCode = fallos ? 1 : 0;
