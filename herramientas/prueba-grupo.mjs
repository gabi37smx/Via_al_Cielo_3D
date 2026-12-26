#!/usr/bin/env node
/*
 * Prueba de LA EXPEDICIÓN EN GRUPO (decisión 135), con tres navegadores de
 * verdad contra Supabase:
 *
 *   npm run prueba-grupo
 *
 * 1. Ana crea la sala en Valencia y entra Beto: la misma torre, la misma
 *    ciudad, y no es una carrera.
 * 2. El lobo va con Ana y Beto lo ve a su lado. Beto pulsa L: va con él.
 *    Beto le compra un hueso (decisión 137): ha comido para los dos.
 * 3. Ana encuentra la pieza: Beto también la tiene.
 * 4. Ana se queda sin vida: vuelve ella sola al principio; Beto, donde estaba.
 * 5. Ana sube al tren: espera. Beto sube: los dos a Madrid.
 * 6. Ana abre el Portal: también se le abre a Beto.
 * 7. Entra Carla, tarde: en Madrid y con la pieza.
 * 8. Beto recarga la página: vuelve a donde estaba.
 * 9. Ana y Carla cruzan el Portal y, sin Beto, no se va nadie. A Beto se le
 *    corta la conexión: cuando la sala lo da por ido, las dos pasan a París; al
 *    volver, va detrás.
 * 10. El progreso se guarda en cada navegador, aparte del de en solitario.
 *
 * Deja capturas/grupo-*.png. Necesita el .env (Supabase).
 */
import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const codigo = Array.from({ length: 4 }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join('');
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
// Pequeña mientras se juega: con SwiftShader va a tiempo real (decisión 074).
const VENTANA_JUEGO = { width: 480, height: 300 };
const VENTANA_CAPTURA = { width: 960, height: 600 };
async function capturar(pagina, nombre) {
  await pagina.setViewportSize(VENTANA_CAPTURA);
  await esperar(900);
  await pagina.screenshot({ path: resolve(raiz, `capturas/grupo-${nombre}.png`) });
  await pagina.setViewportSize(VENTANA_JUEGO);
}
let fallos = 0;
function comprobar(bien, texto) {
  console.log(`${bien ? '✔' : '✘'} ${texto}`);
  if (!bien) fallos++;
}
/** Lo que se ve desde una página: su Expedición, el grupo y dónde está. */
const ver = (p) =>
  p.evaluate(() => {
    const j = window.juego;
    const e = j?.escalador;
    return e && j.expedicion ? { capitulo: j.expedicion.capitulo, piezas: j.expedicion.piezas, semilla: j.expedicion.semilla, x: e.x, y: e.y, z: e.z, vida: j.partida.vida, portal: j.portal, grupo: j.grupo, carrera: j.carrera, lobo: j.lobo, miembros: j.red?.miembros ?? [], conectada: j.red?.conectada } : null;
  });
async function hasta(p, condicion, plazo = 30000) {
  const fin = Date.now() + plazo;
  let v = null;
  while (Date.now() < fin) {
    v = await ver(p);
    if (v && condicion(v)) return v;
    await esperar(250);
  }
  return v;
}
const lejos = (a, b) => (a && b ? Math.hypot(a.x - b.x, a.z - b.z) : Infinity);

const servidor = await createServer({ root: raiz, logLevel: 'error', server: { port: 0 } });
let navegador;
try {
  await servidor.listen();
  const url = servidor.resolvedUrls?.local[0];
  await mkdir(resolve(raiz, 'capturas'), { recursive: true });
  navegador = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  async function jugador(nombre, mas = '') {
    const contexto = await navegador.newContext({ locale: 'es-ES', viewport: VENTANA_JUEGO });
    const pagina = await contexto.newPage();
    pagina.on('pageerror', (e) => {
      console.log(`✘ [${nombre} excepción] ${e.message}`);
      fallos++;
    });
    await pagina.goto(new URL(`?sala=${codigo}&nombre=${nombre}&calidad=baja${mas}`, url).href);
    await pagina.waitForSelector('body[data-listo]', { timeout: 60000 });
    return pagina;
  }

  console.log(`Sala de prueba: ${codigo}`);
  const ana = await jugador('Ana', '&expedicion=3&semilla=7');
  const beto = await jugador('Beto');
  const dosA = await hasta(ana, (v) => v.grupo?.otros.length === 1);
  const dosB = await hasta(beto, (v) => v.grupo?.otros.length === 1);
  comprobar(dosA?.capitulo === 3 && dosB?.capitulo === 3 && dosA.semilla === 7 && dosB.semilla === 7, `Los dos en Valencia y en la misma torre (capítulos ${dosA?.capitulo} y ${dosB?.capitulo}, torre ${dosB?.semilla})`);
  comprobar(lejos(dosA, dosB) > 1 && lejos(dosA, dosB) < 4, `Salen uno al lado del otro (a ${lejos(dosA, dosB).toFixed(1)} m)`);
  comprobar(dosA?.carrera === null && dosB?.carrera === null, 'La sala no es de carreras para ninguno');
  comprobar(await beto.evaluate(() => document.querySelector('#menu').hidden), 'Beto ya no tiene delante «Conectando…»');
  await capturar(beto, 'llegada');

  // 2 · El lobo
  const loboA = await hasta(beto, (v) => v.grupo.loboVisto !== null && lejos(v.grupo.loboVisto, dosA) < 6);
  comprobar(loboA?.grupo.loboCon === 'Ana' && lejos(loboA.grupo.loboVisto, await ver(ana)) < 6, `El lobo va con Ana y Beto lo ve a su lado (a ${lejos(loboA?.grupo.loboVisto, await ver(ana)).toFixed(1)} m de ella)`);
  await beto.evaluate(() => {
    const e = window.juego.escalador;
    window.juego.teletransportar(e.x + 12, e.y + 0.2, e.z);
  });
  await beto.keyboard.press('KeyL');
  const dondeBeto = await ver(beto);
  const loboB = await hasta(ana, (v) => v.grupo.loboCon === 'Beto' && lejos(v.grupo.loboVisto, dondeBeto) < 6);
  comprobar(loboB?.grupo.loboCon === 'Beto' && lejos(loboB.grupo.loboVisto, dondeBeto) < 6, `Beto pulsa L y el lobo va con él; Ana lo ve allí (a ${lejos(loboB?.grupo.loboVisto, dondeBeto).toFixed(1)} m de Beto)`);
  // Lo que Beto le compra al lobo (decisión 138), Ana se lo ve puesto.
  const monedasBeto = await beto.evaluate(() => {
    window.juego.darMonedas(80);
    window.juego.comprar('lobo-bufanda');
    return window.juego.monedas.cartera;
  });
  const vestido = await hasta(ana, (v) => v.grupo.prendaLobo === 'lobo-bufanda');
  comprobar(monedasBeto === 0 && vestido?.grupo.prendaLobo === 'lobo-bufanda', `Beto le compra una bufanda al lobo y Ana se la ve puesta (${vestido?.grupo.prendaLobo})`);
  await capturar(ana, 'lobo');

  // El hueso: Ana, sin el lobo al lado, no puede dárselo; Beto sí, y vale para los dos.
  const comer = (p) =>
    p.evaluate(async () => {
      window.juego.darMonedas(30);
      window.juego.irAlVendedor();
      await new Promise((r) => setTimeout(r, 1200));
      window.juego.darDeComerAlLobo();
      return { comido: window.juego.poderesLobo.comido, cartera: window.juego.monedas.cartera };
    });
  const huesoA = await comer(ana);
  comprobar(!huesoA.comido && huesoA.cartera === 30, `Ana no puede darle el hueso: el lobo está con Beto (no gasta: ${huesoA.cartera})`);
  const huesoB = await comer(beto);
  await esperar(4000);
  const [podA, podB] = [await ana.evaluate(() => window.juego.poderesLobo), await beto.evaluate(() => window.juego.poderesLobo)];
  comprobar(huesoB.cartera === 20 && podB.comido && podA.comido, `Beto se lo da (le quedan ${huesoB.cartera} monedas) y ha comido para los dos`);
  comprobar(podB.quedanRescates === 1 && podA.quedanRescates === 0, `Rescata a quien va con él (Beto ${podB.quedanRescates}, Ana ${podA.quedanRescates})`);

  // 3 · La pieza
  await ana.evaluate(() => {
    const p = window.juego.expedicion.pieza;
    window.juego.teletransportar(p.x, p.y, p.z);
  });
  const piezaA = await hasta(ana, (v) => v.piezas.includes(3));
  const piezaB = await hasta(beto, (v) => v.piezas.includes(3));
  comprobar(piezaA?.piezas.join() === '3' && piezaB?.piezas.join() === '3', `Ana encuentra la pieza y la tienen los dos (${piezaA?.piezas} / ${piezaB?.piezas})`);
  comprobar((await beto.evaluate(() => window.juego.expedicion.pieza)) === null, 'Y a Beto ya no le sale escondida');

  // 4 · Ana, sin vida (una caída de 97 m con la vida al mínimo)
  const antesA = await ver(ana);
  const antesB = await ver(beto);
  await ana.evaluate(() => {
    const e = window.juego.escalador;
    window.juego.danar(99);
    window.juego.teletransportar(e.x, e.y + 97, e.z);
  });
  const sinVida = await hasta(ana, (v) => v.vida === 0, 40000);
  const vuelta = await hasta(ana, (v) => v.vida === 100, 20000);
  const sigueB = await ver(beto);
  comprobar(sinVida?.vida === 0 && vuelta?.vida === 100 && vuelta.capitulo === 3 && lejos(vuelta, dosA) < 3, `Ana se queda sin vida y vuelve al principio de Valencia (a ${lejos(vuelta, dosA).toFixed(1)} m de la salida; estaba a ${lejos(antesA, dosA).toFixed(0)})`);
  comprobar(lejos(sigueB, antesB) < 1 && sigueB.vida === antesB.vida, 'Beto sigue donde estaba');

  // 5 · El tren, cuando están los dos
  await ana.evaluate(() => window.juego.irAlTren());
  const espera = await hasta(ana, (v) => v.grupo.listo === 3);
  await hasta(beto, (v) => v.grupo.otros[0].listo === 3);
  await esperar(2500);
  const quieta = await ver(ana);
  comprobar(espera?.grupo.listo === 3 && quieta.capitulo === 3 && quieta.grupo.faltan.join() === 'Beto', `Ana sube al tren y espera a ${quieta.grupo.faltan}`);
  comprobar((await beto.evaluate(() => document.querySelector('#sala').textContent)).includes('✔'), `La lista de Beto marca a Ana: «${await beto.evaluate(() => document.querySelector('#sala').innerText.replace(/\n/g, ' '))}»`);
  await capturar(ana, 'espera');
  await beto.evaluate(() => window.juego.irAlTren());
  const madridA = await hasta(ana, (v) => v.capitulo === 4, 60000);
  const madridB = await hasta(beto, (v) => v.capitulo === 4, 60000);
  comprobar(madridA?.capitulo === 4 && madridB?.capitulo === 4, `Sube Beto y van los dos a Madrid (${madridA?.capitulo} / ${madridB?.capitulo})`);

  comprobar(lejos(madridA, madridB) > 1 && lejos(madridA, madridB) < 4, `Y llegan uno al lado del otro (a ${lejos(madridA, madridB).toFixed(1)} m)`);
  await capturar(beto, 'madrid');

  // 6 · El Portal
  await ana.evaluate(() => {
    window.juego.cogerLlaves();
    window.juego.irAlPortal();
  });
  await ana.evaluate(() => window.juego.entrarEnElPortal());
  const abreA = await hasta(ana, (v) => v.portal >= 0);
  const abreB = await hasta(beto, (v) => v.portal >= 0);
  comprobar(abreA?.portal >= 0 && abreB?.portal >= 0, 'Ana abre el Portal con sus 3 fragmentos y también se le abre a Beto');

  // 7 · Carla, tarde
  const carla = await jugador('Carla');
  const tarde = await hasta(carla, (v) => v.grupo?.otros.length === 2);
  comprobar(tarde?.capitulo === 4 && tarde.piezas.join() === '3' && tarde.semilla === 7, `Carla entra tarde: en Madrid (capítulo ${tarde?.capitulo}) y con la pieza (${tarde?.piezas})`);

  // 8 · Beto recarga
  await beto.evaluate(() => {
    const e = window.juego.escalador;
    window.juego.teletransportar(e.x + 8, e.y + 0.2, e.z);
  });
  await esperar(3000);
  const antes = await ver(beto);
  await beto.reload();
  await beto.waitForSelector('body[data-listo]', { timeout: 60000 });
  const recargado = await hasta(beto, (v) => v.grupo?.otros.length === 2);
  comprobar(recargado?.capitulo === 4 && lejos(recargado, antes) < 3 && recargado.piezas.join() === '3', `Beto recarga la página y vuelve a donde estaba (a ${lejos(recargado, antes).toFixed(1)} m) con la pieza`);
  comprobar((await ver(ana)).miembros.length === 3, `En la sala siguen siendo tres: ${(await ver(ana)).miembros.join(', ')}`);

  // 9 · Salir sin Beto
  for (const p of [ana, carla]) {
    await hasta(p, (v) => v.portal > 6, 40000);
    await p.evaluate(() => {
      const e = window.juego.escalador;
      window.juego.teletransportar(e.x + 12, e.y + 0.5, e.z);
    });
    await esperar(600);
    await p.evaluate(() => window.juego.entrarEnElPortal());
    await hasta(p, (v) => v.grupo.listo === 4);
  }
  await esperar(3000);
  const sinBeto = [await ver(ana), await ver(carla)];
  comprobar(sinBeto.every((v) => v.capitulo === 4 && v.grupo.listo === 4 && v.grupo.faltan.join() === 'Beto'), `Ana y Carla cruzan el Portal y esperan a Beto (${sinBeto.map((v) => `${v.capitulo}/${v.grupo.listo}/${v.grupo.faltan}`).join(' · ')})`);
  // Cuándo sabe Carla que ya se puede viajar, cuándo empieza su escena y cuándo llega (la escena, sin tarjeta gráfica, va a cámara lenta).
  await carla.evaluate(() => {
    const t0 = performance.now();
    window.tiempos = {};
    setInterval(() => {
      const { viajePortal, grupo } = window.juego;
      const apuntar = (que) => (window.tiempos[que] ??= Math.round((performance.now() - t0) / 1000));
      if (grupo.otros.every((o) => o.nombre !== 'Beto')) apuntar('seFueBeto');
      if (grupo.otros.some((o) => o.nombre === 'Ana' && o.capitulo === 5)) apuntar('anaEnParis');
      if (!window.juego.red?.conectada) apuntar('carlaSinConexion');
      if (viajePortal === 'viajando') apuntar('sale');
      if (viajePortal === 'paris') apuntar('llega');
    }, 200);
  });
  // Cuántas veces empieza la escena del Portal (una vez se repetía al llegar).
  await ana.evaluate(() => {
    window.viajes = 0;
    let antes = window.juego.viajePortal;
    setInterval(() => {
      const ahora = window.juego.viajePortal;
      if (ahora === 'viajando' && antes !== 'viajando') window.viajes++;
      antes = ahora;
    }, 10);
  });
  await beto.context().setOffline(true);
  const parisA = await hasta(ana, (v) => v.capitulo === 5, 120000);
  const parisC = await hasta(carla, (v) => v.capitulo === 5, 120000);
  comprobar(parisA?.capitulo === 5 && parisC?.capitulo === 5, `A Beto se le va la conexión, la sala no le espera y las dos pasan a París (${parisA?.capitulo} / ${parisC?.capitulo}; Ana, ${parisA?.conectada ? 'con' : 'sin'} conexión)`);
  console.log(`  (segundos de Carla desde el corte: ${JSON.stringify(await carla.evaluate(() => window.tiempos))})`);
  comprobar(lejos(parisA, parisC) > 1 && lejos(parisA, parisC) < 4, `En la rampa del Portal, en fila (a ${lejos(parisA, parisC).toFixed(1)} m)`);
  // Con tres navegadores sin tarjeta gráfica, a Ana a veces también se le corta un momento: se espera a que vuelva (decisión 155).
  const [loboTrasA, loboTrasC] = [await hasta(ana, (v) => v.conectada && v.grupo.loboCon === 'Ana', 60000), await hasta(carla, (v) => v.conectada && v.grupo.loboCon === 'Ana', 60000)];
  comprobar(loboTrasA?.grupo.loboCon === 'Ana' && loboTrasC?.grupo.loboCon === 'Ana', `El lobo, que iba con Beto, vuelve con Ana (Ana ve ${loboTrasA?.grupo.loboCon}, Carla ve ${loboTrasC?.grupo.loboCon}; en la sala: ${loboTrasC?.miembros.join(', ')})`);
  await esperar(4000);
  const viajes = await ana.evaluate(() => ({ n: window.viajes, estado: window.juego.viajePortal }));
  comprobar(viajes.estado === 'paris' && viajes.n === 1, `El viaje por el Portal se hace una sola vez (${viajes.n}, ${viajes.estado})`);
  await beto.context().setOffline(false);
  const parisB = await hasta(beto, (v) => v.capitulo === 5 && v.grupo.otros.length === 2, 90000);
  comprobar(parisB?.capitulo === 5, `Beto vuelve y va detrás, a París (capítulo ${parisB?.capitulo})`);
  comprobar(new Set([await ver(ana), await ver(beto), await ver(carla)].map((v) => v.grupo.loboCon)).size === 1, 'Los tres dicen que el lobo va con el mismo');
  await capturar(carla, 'paris');

  // 10 · Lo guardado
  const guardado = await carla.evaluate(() => ({ grupos: JSON.parse(localStorage.getItem('via-al-cielo-3d:expediciones-en-grupo')), sola: localStorage.getItem('via-al-cielo-3d:expedicion') }));
  const g = guardado.grupos?.[0];
  comprobar(g?.semilla === 7 && g.alcanzada === 5 && g.piezas.join() === '3' && g.con.includes('Ana') && guardado.sola === null, `Guardado aparte en el navegador de Carla: París, pieza ${g?.piezas}, con ${g?.con}`);
} catch (e) {
  console.log(`✘ Error: ${e.stack}`);
  fallos++;
} finally {
  await navegador?.close();
  await servidor.close();
}
console.log(fallos === 0 ? 'Todo bien' : `${fallos} fallo(s)`);
process.exit(fallos === 0 ? 0 : 1);
