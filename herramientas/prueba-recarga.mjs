#!/usr/bin/env node
/*
 * Prueba de RECARGAR LA PÁGINA a mitad de la carrera (decisión 122), con dos
 * navegadores de verdad contra Supabase:
 *
 *   npm run prueba-recarga
 *
 * Antes, quien recargaba entraba como alguien nuevo: miraba la etapa en curso
 * y jugaba desde la siguiente, sin sus puntos. Ahora vuelve como el mismo.
 *
 * 1. Ana crea la sala, entra Beto y Ana empieza una «Rápida · España y
 *    París» con rivales del ordenador (Valencia, Madrid y París). Ana gana
 *    Valencia.
 * 2. En Madrid, Beto se mueve un poco y recarga la página: vuelve con el
 *    mismo id, juega Madrid (no mira), está donde estaba (no en la salida),
 *    con los mismos puntos que Ana, Ana sigue mandando y el enlace directo
 *    se rehace.
 * 3. Ana (la anfitriona) llega a la meta de Madrid y recarga: vuelve con el
 *    mismo id, NO vuelve a mandar (manda Beto), sigue llegada (con su tiempo)
 *    y, cuando llega Beto, los dos pasan a París con los mismos puntos.
 * 4. Una pestaña nueva del mismo navegador que Beto entra en la sala: NO es
 *    Beto (otro id). Abierta otra vez sin el código en la dirección (como
 *    quien entró desde el menú), vuelve sola a la sala como la misma. Al
 *    salir de la sala con el botón, la pestaña olvida quién era.
 *
 * Tarda ~4 minutos. Necesita el .env (Supabase).
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const codigo = Array.from({ length: 4 }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join('');
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
/** Ventana pequeña mientras se juega (SwiftShader va a tiempo real, decisión 074). */
const VENTANA_JUEGO = { width: 480, height: 300 };
let fallos = 0;

function comprobar(bien, texto) {
  console.log(`${bien ? '✔' : '✘'} ${texto}`);
  if (!bien) fallos++;
}

/** Lo que hace falta mirar de un jugador: su carrera, su red, dónde está y si ha llegado. */
const leer = (pagina) =>
  pagina
    .evaluate(() => {
      const j = window.juego;
      const c = j?.carrera ?? null;
      const r = j?.red ?? null;
      if (!c || !r) return null;
      const e = j.escalador;
      return { ...c, anfitrion: r.anfitrion, id: r.id, volvio: r.volvio, directos: r.enlaces.directos, miembros: r.miembros, x: e.x, y: e.y, z: e.z, llegada: j.llegada };
    })
    .catch(() => null); // recargando

/** Espera a que se cumpla `condicion` con lo que ve el jugador (o se acaba el plazo); devuelve lo último que vio. */
async function esperarA(pagina, condicion, plazo = 60000) {
  const fin = Date.now() + plazo;
  let v = null;
  while (Date.now() < fin) {
    v = await leer(pagina);
    if (v && condicion(v)) return v;
    await esperar(400);
  }
  return v;
}

const resumen = (v) => `${v?.fase} etapa ${v?.etapa} (${v?.pantalla}), puntos ${JSON.stringify(v?.puntos)}`;
const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

const servidor = await createServer({ root: raiz, logLevel: 'error', server: { port: 0 } });
let navegador;
try {
  await servidor.listen();
  const url = servidor.resolvedUrls?.local[0];
  navegador = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const direccion = (nombre) => new URL(`?sala=${codigo}&nombre=${nombre}`, url).href;
  async function abrir(contexto, nombre) {
    const pagina = await contexto.newPage();
    pagina.on('pageerror', (e) => console.log(`[${nombre} excepción] ${e.message}`));
    await pagina.goto(direccion(nombre));
    await pagina.waitForSelector('body[data-listo]', { timeout: 60000 });
    return pagina;
  }
  async function recargar(pagina) {
    await pagina.reload();
    await pagina.waitForSelector('body[data-listo]', { timeout: 60000 });
  }

  console.log(`Sala de prueba: ${codigo}`);
  const contextoAna = await navegador.newContext({ locale: 'es-ES', viewport: VENTANA_JUEGO });
  const contextoBeto = await navegador.newContext({ locale: 'es-ES', viewport: VENTANA_JUEGO });
  const ana = await abrir(contextoAna, 'Ana');
  await esperar(2000);
  const beto = await abrir(contextoBeto, 'Beto');
  await esperarA(ana, (v) => v.miembros.length === 2, 20000);
  await ana.evaluate(() => window.juego.empezarCarrera(true, 'rapida-1'));

  // 1 · Ana gana Valencia.
  const valencia = await esperarA(beto, (v) => v.fase === 'enCurso' && v.etapa === 0 && v.tiempo > 3, 60000);
  comprobar(valencia?.pantalla === 'Valencia', `Empieza la carrera: Beto va por ${valencia?.pantalla}`);
  await ana.evaluate(() => window.juego.irAMeta(0));

  // 2 · En Madrid, Beto se mueve y recarga la página.
  const madrid = await esperarA(beto, (v) => v.fase === 'enCurso' && v.etapa === 1 && v.tiempo > 3, 180000);
  comprobar(madrid?.pantalla === 'Madrid', `Pasan a Madrid: ${resumen(madrid)}`);
  const idBeto = madrid?.id;
  const salida = await leer(beto);
  await beto.evaluate(() => {
    const e = window.juego.escalador;
    window.juego.teletransportar(e.x + 1.5, e.y + 0.3, e.z);
  });
  await esperar(2500); // se cae al suelo y el navegador apunta dónde está (cada segundo)
  const antes = await leer(beto);
  const anaAntes = await leer(ana);
  console.log('— Beto recarga la página (en Madrid) —');
  await recargar(beto);
  const betoVuelve = await esperarA(beto, (v) => v.fase === 'enCurso' && v.etapa === 1, 30000);
  comprobar(betoVuelve?.volvio === true && betoVuelve?.id === idBeto, `Beto vuelve con el mismo id (${idBeto?.slice(0, 8)} → ${betoVuelve?.id?.slice(0, 8)})`);
  comprobar(betoVuelve?.participantes.includes('Beto'), `Beto juega Madrid (no la mira): ${betoVuelve?.participantes.join(', ')}`);
  comprobar(
    betoVuelve && antes && salida && distancia(betoVuelve, antes) < 1 && distancia(betoVuelve, salida) > 1,
    `Beto está donde estaba, no en la salida (a ${betoVuelve && antes ? distancia(betoVuelve, antes).toFixed(2) : '?'} m de donde estaba y a ${betoVuelve && salida ? distancia(betoVuelve, salida).toFixed(2) : '?'} m de la salida)`,
  );
  comprobar(JSON.stringify(betoVuelve?.puntos) === JSON.stringify(anaAntes?.puntos), `Beto tiene los mismos puntos que Ana: ${JSON.stringify(betoVuelve?.puntos)} · ${JSON.stringify(anaAntes?.puntos)}`);
  comprobar((betoVuelve?.puntos?.Ana ?? 0) > 0, 'Y Ana conserva los de Valencia');
  await esperar(2000);
  const tras = await leer(ana);
  comprobar(tras?.anfitrion === 'Ana' && betoVuelve?.anfitrion === 'Ana', `Ana sigue de anfitriona (Ana ve ${tras?.anfitrion}, Beto ve ${betoVuelve?.anfitrion})`);
  comprobar(tras?.miembros.length === 2, `En la sala siguen siendo dos: ${tras?.miembros.join(', ')}`);
  const directo = await esperarA(beto, (v) => v.directos === 1, 30000);
  comprobar(directo?.directos === 1, 'El enlace directo entre los dos se rehace');

  // 3 · Ana, la anfitriona, llega a la meta de Madrid y recarga.
  await ana.evaluate(() => window.juego.irAMeta(0));
  const anaLlega = await esperarA(ana, (v) => v.llegada !== null, 30000);
  await esperarA(beto, (v) => v.llegadas.some((l) => l.nombre === 'Ana'), 20000);
  const idAna = anaLlega?.id;
  console.log('— Ana, la anfitriona, llega a la meta y recarga la página —');
  await recargar(ana);
  // Con SwiftShader recargar tarda ~40 s y la etapa se cierra a los 30 s de la primera llegada (de los de verdad, decisión
  // 154): puede volver con ella ya acabada. Su tiempo se mira en las llegadas de la etapa, que valen en los dos casos.
  const suTiempo = (v) => v?.llegadas?.find((l) => l.nombre === 'Ana')?.tiempo ?? null;
  const anaVuelve = await esperarA(ana, (v) => (v.fase === 'enCurso' || v.fase === 'entreEtapas') && v.etapa === 1 && suTiempo(v) !== null, 30000);
  comprobar(anaVuelve?.volvio === true && anaVuelve?.id === idAna, `Ana vuelve con el mismo id (${idAna?.slice(0, 8)} → ${anaVuelve?.id?.slice(0, 8)})`);
  comprobar(suTiempo(anaVuelve) !== null && Math.abs(suTiempo(anaVuelve) - anaLlega.llegada) < 0.01, `Ana sigue llegada, con su tiempo (${anaLlega?.llegada?.toFixed(2)} → ${suTiempo(anaVuelve)?.toFixed(2)} s)`);
  await esperar(2000);
  const quienAna = await leer(ana);
  const quienBeto = await leer(beto);
  comprobar(quienAna?.anfitrion === 'Beto' && quienBeto?.anfitrion === 'Beto', `Ana no vuelve a mandar: manda Beto (Ana ve ${quienAna?.anfitrion}, Beto ve ${quienBeto?.anfitrion})`);
  await beto.evaluate(() => window.juego.irAMeta(1));
  const paris = await esperarA(ana, (v) => v.fase === 'enCurso' && v.etapa === 2, 120000);
  const parisBeto = await esperarA(beto, (v) => v.fase === 'enCurso' && v.etapa === 2, 20000);
  comprobar(paris?.pantalla === 'París' && parisBeto?.pantalla === 'París', `La carrera sigue: los dos pasan a París (${paris?.pantalla} / ${parisBeto?.pantalla})`);
  comprobar(paris?.participantes.includes('Ana') && paris?.participantes.includes('Beto'), `Y los dos la juegan: ${paris?.participantes.join(', ')}`);
  comprobar(JSON.stringify(paris?.puntos) === JSON.stringify(parisBeto?.puntos), `Con los mismos puntos: ${JSON.stringify(paris?.puntos)} · ${JSON.stringify(parisBeto?.puntos)}`);

  // 4 · Otra pestaña del navegador de Beto no es Beto; al salir de la sala, se olvida.
  console.log('— Otra pestaña del navegador de Beto entra en la sala —');
  const otra = await abrir(contextoBeto, 'Beto');
  const vistaOtra = await esperarA(otra, (v) => v.miembros.length === 3, 30000);
  comprobar(vistaOtra?.id && vistaOtra.id !== idBeto && vistaOtra.volvio === false, `La otra pestaña entra con otro id (${vistaOtra?.id?.slice(0, 8)}; Beto es ${idBeto?.slice(0, 8)})`);
  // Sin el código en la dirección (se entró desde el menú) también se vuelve: sola, sin pasar por el menú.
  await otra.goto(url);
  await otra.waitForSelector('body[data-listo]', { timeout: 60000 });
  const sinCodigo = await esperarA(otra, (v) => v.miembros.length === 3, 30000);
  comprobar(sinCodigo?.id === vistaOtra?.id && sinCodigo?.volvio === true, `Recargando sin el código en la dirección, vuelve sola a la sala ${codigo} como la misma (${sinCodigo?.id?.slice(0, 8)})`);
  otra.on('dialog', (d) => void d.accept());
  await otra.click('.carrera-salir');
  await otra.waitForURL((u) => !u.search.includes('sala='), { timeout: 20000 });
  const olvidada = await otra.evaluate(() => sessionStorage.getItem('via-al-cielo-3d:vuelta'));
  comprobar(olvidada === null, 'Al salir de la sala con el botón, la pestaña olvida quién era');
  const betoSigue = await leer(beto);
  comprobar(betoSigue?.id === idBeto, 'Y Beto sigue siendo Beto');
} catch (e) {
  console.log(`✘ Error: ${e.message}`);
  fallos++;
} finally {
  await navegador?.close();
  await servidor.close();
}
console.log(fallos === 0 ? 'Todo bien' : `${fallos} fallo(s)`);
process.exit(fallos === 0 ? 0 : 1);
