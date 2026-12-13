#!/usr/bin/env node
/*
 * Prueba de SE CORTA LA CONEXIÓN a mitad de la carrera (decisión 119), con
 * dos navegadores de verdad contra Supabase:
 *
 *   npm run prueba-corte
 *
 * Supabase se reengancha solo, pero lo que pasa mientras tanto se pierde. Lo
 * que se vio antes de arreglarlo: quien volvía se quedaba en la etapa vieja
 * sin sus puntos, el enlace directo no se rehacía y, si era la anfitriona,
 * volvía a mandar con la carrera atrasada.
 *
 * 1. Ana crea la sala, entra Beto y Ana empieza una «Rápida · España y
 *    París» con rivales del ordenador (Valencia, Madrid y París).
 * 2. En Valencia, a Beto se le va la red: lo nota (`conectada` = false). Ana
 *    llega a la meta y la etapa se acaba sin él. Vuelve la red: Beto se pone
 *    al día (la misma etapa y los mismos puntos que Ana), Ana sigue de
 *    anfitriona y el enlace directo se rehace.
 * 3. En Madrid, a Ana (la anfitriona) se le va la red. Beto pasa a mandar,
 *    llega a la meta y acaba la etapa. Vuelve la red: Ana NO vuelve a mandar
 *    y se pone al día; la carrera sigue y los dos pasan a París.
 *
 * El corte es el «sin red» del navegador (Playwright). Tarda ~6 minutos:
 * Supabase da por ido a quien no responde a casi el minuto. Deja
 * capturas/corte-beto.png (Beto sin conexión). Necesita el .env (Supabase).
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
/** Ventana pequeña mientras se juega (SwiftShader va a tiempo real, decisión 074); grande para la captura. */
const VENTANA_JUEGO = { width: 480, height: 300 };
const VENTANA_CAPTURA = { width: 960, height: 600 };
let fallos = 0;

function comprobar(bien, texto) {
  console.log(`${bien ? '✔' : '✘'} ${texto}`);
  if (!bien) fallos++;
}

/** Lo que hace falta mirar de un jugador: su carrera y su red. */
const leer = (j) =>
  j.pagina.evaluate(() => {
    const c = window.juego?.carrera ?? null;
    const r = window.juego?.red ?? null;
    return c && r ? { ...c, anfitrion: r.anfitrion, conectada: r.conectada, directos: r.enlaces.directos, miembros: r.miembros } : null;
  });

/** Espera a que se cumpla `condicion` con lo que ve el jugador (o se acaba el plazo); devuelve lo último que vio. */
async function esperarA(j, condicion, plazo = 60000) {
  const fin = Date.now() + plazo;
  let v = null;
  while (Date.now() < fin) {
    v = await leer(j);
    if (v && condicion(v)) return v;
    await esperar(400);
  }
  return v;
}

const resumen = (v) => `${v?.fase} etapa ${v?.etapa} (${v?.pantalla}), puntos ${JSON.stringify(v?.puntos)}`;

const servidor = await createServer({ root: raiz, logLevel: 'error', server: { port: 0 } });
let navegador;
try {
  await servidor.listen();
  const url = servidor.resolvedUrls?.local[0];
  navegador = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  async function jugador(nombre) {
    const contexto = await navegador.newContext({ locale: 'es-ES', viewport: VENTANA_JUEGO });
    const pagina = await contexto.newPage();
    pagina.on('pageerror', (e) => console.log(`[${nombre} excepción] ${e.message}`));
    await pagina.goto(new URL(`?sala=${codigo}&nombre=${nombre}`, url).href);
    await pagina.waitForSelector('body[data-listo]', { timeout: 60000 });
    return { nombre, contexto, pagina };
  }

  console.log(`Sala de prueba: ${codigo}`);
  const ana = await jugador('Ana');
  await esperar(2000);
  const beto = await jugador('Beto');
  await esperarA(ana, (v) => v.miembros.length === 2, 20000);
  await ana.pagina.evaluate(() => window.juego.empezarCarrera(true, 'rapida-1'));
  const valencia = await esperarA(beto, (v) => v.fase === 'enCurso' && v.etapa === 0 && v.tiempo > 4, 60000);
  comprobar(valencia?.pantalla === 'Valencia', `Empieza la carrera: Beto va por ${valencia?.pantalla}`);

  // 2 · A Beto se le va la red en Valencia.
  console.log('— A Beto se le va la red (en Valencia) —');
  await beto.contexto.setOffline(true);
  const sinRed = await esperarA(beto, (v) => v.conectada === false, 20000);
  comprobar(sinRed?.conectada === false, 'Beto nota que no tiene conexión');
  await mkdir(resolve(raiz, 'capturas'), { recursive: true });
  await beto.pagina.setViewportSize(VENTANA_CAPTURA);
  await esperar(700);
  await beto.pagina.screenshot({ path: resolve(raiz, 'capturas/corte-beto.png') });
  await beto.pagina.setViewportSize(VENTANA_JUEGO);
  await ana.pagina.evaluate(() => window.juego.irAMeta(0));
  const acabada = await esperarA(ana, (v) => v.etapa > 0 || v.fase === 'entreEtapas', 120000);
  comprobar(acabada?.fase === 'entreEtapas' || acabada?.etapa > 0, `Sin Beto, la etapa se acaba para Ana: ${resumen(acabada)}`);
  await beto.contexto.setOffline(false);
  console.log('— Vuelve la red de Beto —');
  const vuelta = await esperarA(beto, (v) => v.conectada === true, 30000);
  comprobar(vuelta?.conectada === true, 'Beto nota que vuelve a tener conexión');
  const alDia = await esperarA(beto, (v) => v.etapa > 0 || v.fase === 'entreEtapas', 20000);
  const anaAhora = await leer(ana);
  comprobar(alDia?.etapa === anaAhora?.etapa && alDia?.fase === anaAhora?.fase, `Beto se pone al día sin esperar a la etapa siguiente: Beto ${resumen(alDia)} · Ana ${resumen(anaAhora)}`);
  comprobar(JSON.stringify(alDia?.puntos) === JSON.stringify(anaAhora?.puntos), 'Beto tiene los mismos puntos que Ana');
  comprobar(anaAhora?.anfitrion === 'Ana' && alDia?.anfitrion === 'Ana', `Ana sigue de anfitriona (Ana ve ${anaAhora?.anfitrion}, Beto ve ${alDia?.anfitrion})`);
  const directo = await esperarA(beto, (v) => v.directos === 1, 30000);
  comprobar(directo?.directos === 1, 'El enlace directo entre los dos se rehace');

  // 3 · En Madrid, a Ana (la anfitriona) se le va la red.
  const madrid = await esperarA(beto, (v) => v.fase === 'enCurso' && v.etapa === 1 && v.tiempo > 4, 120000);
  const madridAna = await esperarA(ana, (v) => v.fase === 'enCurso' && v.etapa === 1, 20000);
  comprobar(madrid?.pantalla === 'Madrid' && madridAna?.pantalla === 'Madrid', `Los dos pasan a Madrid (${madridAna?.pantalla} / ${madrid?.pantalla})`);
  console.log('— A Ana, la anfitriona, se le va la red (en Madrid) —');
  await ana.contexto.setOffline(true);
  const anaSinRed = await esperarA(ana, (v) => v.conectada === false, 20000);
  comprobar(anaSinRed?.conectada === false, 'Ana nota que no tiene conexión');
  await beto.pagina.evaluate(() => window.juego.irAMeta(1));
  const mandaBeto = await esperarA(beto, (v) => v.anfitrion === 'Beto', 120000);
  comprobar(mandaBeto?.anfitrion === 'Beto', 'Sin Ana, Beto pasa a ser el anfitrión');
  const acabaBeto = await esperarA(beto, (v) => v.etapa > 1 || v.fase === 'entreEtapas', 60000);
  comprobar(acabaBeto?.fase === 'entreEtapas' || acabaBeto?.etapa > 1, `Beto acaba la etapa de Madrid: ${resumen(acabaBeto)}`);
  await ana.contexto.setOffline(false);
  console.log('— Vuelve la red de Ana —');
  const anaVuelve = await esperarA(ana, (v) => v.conectada === true, 30000);
  comprobar(anaVuelve?.conectada === true, 'Ana nota que vuelve a tener conexión');
  const anaAlDia = await esperarA(ana, (v) => v.etapa > 1 || v.fase === 'entreEtapas', 20000);
  const betoAhora = await leer(beto);
  comprobar(anaAlDia?.etapa === betoAhora?.etapa && anaAlDia?.fase === betoAhora?.fase, `Ana se pone al día: Ana ${resumen(anaAlDia)} · Beto ${resumen(betoAhora)}`);
  comprobar(JSON.stringify(anaAlDia?.puntos) === JSON.stringify(betoAhora?.puntos), 'Ana tiene los mismos puntos que Beto');
  await esperar(3000);
  const quienAna = await leer(ana);
  const quienBeto = await leer(beto);
  comprobar(quienAna?.anfitrion === 'Beto' && quienBeto?.anfitrion === 'Beto', `Ana no vuelve a mandar: el anfitrión sigue siendo Beto (Ana ve ${quienAna?.anfitrion}, Beto ve ${quienBeto?.anfitrion})`);
  const paris = await esperarA(ana, (v) => v.fase === 'enCurso' && v.etapa === 2, 120000);
  const parisBeto = await esperarA(beto, (v) => v.fase === 'enCurso' && v.etapa === 2, 20000);
  comprobar(paris?.pantalla === 'París' && parisBeto?.pantalla === 'París', `La carrera sigue: los dos pasan a París (${paris?.pantalla} / ${parisBeto?.pantalla})`);
  comprobar(paris?.participantes.includes('Ana') && paris?.participantes.includes('Beto'), `Y los dos la juegan: ${paris?.participantes.join(', ')}`);
} catch (e) {
  console.log(`✘ Error: ${e.message}`);
  fallos++;
} finally {
  await navegador?.close();
  await servidor.close();
}
console.log(fallos === 0 ? 'Todo bien' : `${fallos} fallo(s)`);
process.exit(fallos === 0 ? 0 : 1);
