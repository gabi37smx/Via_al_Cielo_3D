#!/usr/bin/env node
/*
 * Prueba de ENTRAR CON LA CARRERA EN MARCHA (decisión 067), con dos
 * navegadores de verdad contra Supabase:
 *
 *   npm run prueba-tarde
 *
 * Lo que le pasó a Gabi con su hija: si uno entraba en la sala después de que
 * el otro empezara, aparecía en la cueva y se quedaba ahí, sin poder salir.
 *
 * 1. Ana crea la sala y empieza una «Rápida · España y París» con rivales del
 *    ordenador (Valencia, Madrid y París).
 * 2. Ya en marcha la primera etapa (Valencia), entra Beto.
 * 3. Beto tiene que ver la carrera en curso en su pantalla (Valencia, no la
 *    cueva), mirando (no juega esta etapa), con los mismos corredores, y la
 *    cámara siguiendo a Ana.
 * 4. Ana llega a la meta y la etapa se acaba para los dos; en la siguiente
 *    (Madrid), Beto ya juega.
 *
 * Y (decisión 123): Beto no ve ni un momento la sala de espera de la cueva
 * («Conectando…» sigue delante hasta que está en Valencia), y ve a los demás
 * medio transparentes, salvo a quien sigue con la cámara. Y la lista de la
 * sala cuenta a los que corren (8/8, no 9/8) y marca con 👁 a Beto mientras
 * mira (decisión 124).
 *
 * Deja capturas/tarde-beto.png. Necesita el .env (Supabase).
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
/**
 * La ventana, pequeña mientras se juega: SwiftShader dibuja con el procesador
 * y con 960 × 600 iba a ~7 fotogramas por segundo, así que el juego avanzaba
 * a poco más de la mitad del tiempo real (el bucle recupera como mucho 5
 * pasos por fotograma) y la carrera de 8 etapas tardaba ~20 minutos. Con
 * 480 × 300 va a ~17: a tiempo real. Para las capturas se agranda un momento.
 */
const VENTANA_JUEGO = { width: 480, height: 300 };
const VENTANA_CAPTURA = { width: 960, height: 600 };
async function capturar(pagina, ruta) {
  await pagina.setViewportSize(VENTANA_CAPTURA);
  await esperar(700); // que la imagen tome el tamaño nuevo y se pinte
  await pagina.screenshot({ path: ruta });
  await pagina.setViewportSize(VENTANA_JUEGO);
}
let fallos = 0;

function comprobar(bien, texto) {
  console.log(`${bien ? '✔' : '✘'} ${texto}`);
  if (!bien) fallos++;
}

async function esperarCarrera(pagina, condicion, plazo = 60000) {
  const fin = Date.now() + plazo;
  let c = null;
  while (Date.now() < fin) {
    c = await pagina.evaluate(() => window.juego?.carrera ?? null);
    if (c && condicion(c)) return c;
    await esperar(300);
  }
  return c;
}

const servidor = await createServer({ root: raiz, logLevel: 'error', server: { port: 0 } });
let navegador;
try {
  await servidor.listen();
  const url = servidor.resolvedUrls?.local[0];
  navegador = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  async function jugador(nombre, alArrancar) {
    const contexto = await navegador.newContext({ locale: 'es-ES', viewport: VENTANA_JUEGO });
    if (alArrancar) await contexto.addInitScript(alArrancar);
    const pagina = await contexto.newPage();
    pagina.on('pageerror', (e) => console.log(`[${nombre} excepción] ${e.message}`));
    await pagina.goto(new URL(`?sala=${codigo}&nombre=${nombre}`, url).href);
    await pagina.waitForSelector('body[data-listo]', { timeout: 60000 });
    return { contexto, pagina };
  }

  console.log(`Sala de prueba: ${codigo}`);
  const ana = await jugador('Ana');
  await esperar(2500);
  await ana.pagina.evaluate(() => window.juego.empezarCarrera(true, 'rapida-1'));
  const enValencia = await esperarCarrera(ana.pagina, (c) => c.fase === 'enCurso' && c.etapa === 0 && c.tiempo > 4, 90000);
  comprobar(enValencia?.pantalla === 'Valencia', `Ana empieza la carrera y va por Valencia (${enValencia?.pantalla}, ${enValencia?.tiempo?.toFixed(1)} s)`);

  // 2 · Entra Beto, con la carrera en marcha. Desde que arranca su página, cada fotograma: ¿se ve la sala de
  //     espera de la cueva, sin «Conectando…» delante? (decisión 123)
  const beto = await jugador('Beto', () => {
    window.vistoEnEspera = false;
    const mirar = () => {
      const c = window.juego?.carrera;
      if (c?.fase === 'esperando' && document.querySelector('#menu')?.hidden === true) window.vistoEnEspera = true;
      if (c?.fase !== 'enCurso') requestAnimationFrame(mirar);
    };
    requestAnimationFrame(mirar);
  });
  await esperarCarrera(beto.pagina, (c) => c.fase === 'enCurso', 30000);
  const vistoEnEspera = await beto.pagina.evaluate(() => window.vistoEnEspera);
  comprobar(!vistoEnEspera, 'Beto no ve la sala de espera de la cueva al entrar («Conectando…» delante hasta estar en Valencia)');
  const vista = await esperarCarrera(beto.pagina, (c) => c.fase === 'enCurso' && c.ronda > 0, 30000);
  comprobar(vista?.fase === 'enCurso' && vista?.pantalla === 'Valencia', `Beto, al entrar, ve la carrera en curso en Valencia (no la sala de espera de la cueva): ${vista?.fase}, ${vista?.pantalla}`);
  comprobar(vista?.participantes.join() === enValencia?.participantes.join(), `Los mismos corredores para los dos: ${vista?.participantes.join(', ')}`);
  comprobar(Math.abs((vista?.tiempo ?? 0) - ((await ana.pagina.evaluate(() => window.juego.carrera.tiempo)) ?? 0)) < 8, `Beto va al mismo tiempo de la etapa que Ana (${vista?.tiempo?.toFixed(1)} s)`);
  const dondeBeto = await beto.pagina.evaluate(() => ({ x: window.juego.escalador.x, mirando: window.juego.carrera.mirando }));
  comprobar(dondeBeto.x > 5000 && dondeBeto.x < 7000, `Beto está en Valencia (x = ${dondeBeto.x.toFixed(0)}), no en la cueva`);
  comprobar(dondeBeto.mirando === 'Ana', `La cámara de Beto sigue a Ana: ${dondeBeto.mirando}`);
  await esperar(500);
  const opacasMirando = await beto.pagina.evaluate(() => window.juego.red.opacidades);
  const delOrdenadorMirando = Object.entries(opacasMirando).filter(([n]) => n !== 'Ana');
  comprobar(opacasMirando.Ana === 1 && delOrdenadorMirando.length > 0 && delOrdenadorMirando.every(([, o]) => o < 1), `Beto ve entera a Ana, a la que sigue, y medio transparentes a los demás: ${JSON.stringify(opacasMirando)}`);
  const listaDe = (p) =>
    p.evaluate(() => ({
      titulo: document.querySelector('#sala .sala-titulo')?.textContent ?? '',
      filas: [...document.querySelectorAll('#sala .sala-fila span')].map((x) => x.textContent ?? ''),
    }));
  const listaMirando = await listaDe(beto.pagina);
  comprobar(listaMirando.titulo.endsWith('8/8') && listaMirando.filas.some((f) => f.startsWith('Beto') && f.includes('👁')) && listaMirando.filas.filter((f) => f.includes('👁')).length === 1, `La lista de Beto cuenta a los 8 que corren y le marca a él mirando: «${listaMirando.titulo}», ${listaMirando.filas.join(', ')}`);
  await esperar(1500);
  await mkdir(resolve(raiz, 'capturas'), { recursive: true });
  await capturar(beto.pagina, resolve(raiz, 'capturas/tarde-beto.png'));

  // 3 · Ana llega; la etapa se acaba para los dos y, en Madrid, Beto ya juega.
  await esperarCarrera(ana.pagina, (c) => c.tiempo > 17, 60000);
  await ana.pagina.evaluate(() => window.juego.irAMeta(0));
  const madridAna = await esperarCarrera(ana.pagina, (c) => c.fase === 'enCurso' && c.etapa === 1, 180000);
  const madridBeto = await esperarCarrera(beto.pagina, (c) => c.fase === 'enCurso' && c.etapa === 1, 60000);
  comprobar(madridAna?.pantalla === 'Madrid' && madridBeto?.pantalla === 'Madrid', `Los dos pasan a Madrid (${madridAna?.pantalla} / ${madridBeto?.pantalla})`);
  comprobar(madridBeto?.participantes.includes('Beto') && madridAna?.participantes.includes('Beto'), `En Madrid Beto ya juega: ${madridAna?.participantes.join(', ')}`);
  const listaJugando = await listaDe(beto.pagina);
  comprobar(listaJugando.titulo.endsWith('8/8') && listaJugando.filas.length === 8 && !listaJugando.filas.some((f) => f.includes('👁')), `En Madrid, la lista: «${listaJugando.titulo}», ${listaJugando.filas.join(', ')}`);
  const opacasJugando = await beto.pagina.evaluate(() => window.juego.red.opacidades);
  comprobar(Object.values(opacasJugando).length > 1 && Object.values(opacasJugando).every((o) => o < 1), `Jugando, Beto ve medio transparentes a todos los demás (también a Ana): ${JSON.stringify(opacasJugando)}`);
  comprobar(JSON.stringify(madridAna?.puntos) === JSON.stringify(madridBeto?.puntos), `Los dos ven los mismos puntos: ${JSON.stringify(madridBeto?.puntos)}`);
} catch (e) {
  console.log(`✘ Error: ${e.message}`);
  fallos++;
} finally {
  await navegador?.close();
  await servidor.close();
}
console.log(fallos === 0 ? 'Todo bien' : `${fallos} fallo(s)`);
process.exit(fallos === 0 ? 0 : 1);
