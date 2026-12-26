#!/usr/bin/env node
/*
 * Prueba de red con DOS navegadores de verdad (Chromium sin pantalla) contra
 * Supabase:
 *
 *   npm run prueba-red
 *
 * 1. Ana crea la sala y Beto entra con el mismo código.
 * 2. Los dos se ven en la lista, con la misma semilla y Ana de anfitriona.
 * 3. Beto corre: Ana tiene que verle cerca de donde está de verdad.
 * 4. Carrera por etapas (decisión 048): Ana la empieza con rivales del
 *    ordenador. En CADA etapa (la cueva, la grieta, la montaña y Valencia)
 *    los dos cuentan 3-2-1 y salen; Beto y luego Ana llegan a la meta (se les
 *    pone encima para no subir 220 m); en la primera, Beto coge además una
 *    estrella de cima, mira a los demás (C) y le llega una reacción de Ana; los dos ven las mismas llegadas, la anfitriona acaba
 *    la etapa y los dos suman los mismos puntos. Al cerrar cada bloque (tras
 *    la montaña, tras París, tras Roma, tras Río, tras Machu Picchu, tras China y tras México), +2 para Beto. Después de la
 *    montaña sale la avioneta para los dos, después de Valencia el tren,
 *    después de Madrid el Portal a París, después de París el Portal a
 *    Londres, después de Londres el Portal a Nueva York, después de Nueva
 *    York el Portal a Roma después de Roma el Portal a El Cairo y después de El Cairo el Portal a Tokio y después de Tokio el Portal a Río y
 *    después de Río el Portal a Sídney, después de Sídney el Portal a Marrakech, después de Marrakech el Portal a Machu Picchu , después de Machu Picchu el Portal a Rusia , después de Rusia el Portal a Grecia, después de Grecia el Portal a China, después de China el Portal a la India y después de la India el Portal a México. Son 20 etapas (la última, la pirámide de Kukulcán, en México). Al final, Beto gana con 135.
 * 5. Ana se va: Beto se queda solo y pasa a ser el anfitrión.
 *
 * Los estados van por un ENLACE DIRECTO entre los dos navegadores (WebRTC,
 * decisión 107): en el paso 2 se mira que se abra. Opciones:
 *   -- --reserva   sin enlaces directos (?red=supabase): todo por Supabase, como antes
 *   -- --corta     solo los pasos 1-3 (~1 minuto): para probar la conexión
 *
 * Deja capturas/red-ana.png, capturas/red-beto.png y
 * capturas/red-espectador.png (Beto mirando a Ana, con su reacción) y
 * capturas/red-carrera.png (el podio). Necesita los datos de
 * Supabase en .env o en variables de entorno VITE_SUPABASE_URL y
 * VITE_SUPABASE_CLAVE.
 */
import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const reserva = process.argv.includes('--reserva');
const corta = process.argv.includes('--corta');
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const codigo = Array.from({ length: 4 }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join('');
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
/**
 * La ventana, pequeña mientras se juega: SwiftShader dibuja con el procesador
 * y con 960 × 600 iba a ~7 fotogramas por segundo, así que el juego avanzaba
 * a poco más de la mitad del tiempo real (el bucle recupera como mucho 5
 * pasos por fotograma) y la carrera de 8 etapas (ahora son 12) tardaba ~20 minutos. Con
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
/** Para acabar antes con --corta. */
class Corta extends Error {}

function comprobar(bien, texto) {
  console.log(`${bien ? '✔' : '✘'} ${texto}`);
  if (!bien) fallos++;
}

/** Espera hasta que `condicion(red)` se cumpla en la página (o se acabe el plazo). */
async function esperarRed(pagina, condicion, plazo = 15000) {
  const fin = Date.now() + plazo;
  let red = null;
  while (Date.now() < fin) {
    red = await pagina.evaluate(() => window.juego?.red ?? null);
    if (red && condicion(red)) return red;
    await esperar(300);
  }
  return red;
}

/** Espera hasta que `condicion(carrera)` se cumpla en la página (o se acabe el plazo). */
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

  async function jugador(nombre, aspecto, cartera = null) {
    const contexto = await navegador.newContext({ locale: 'es-ES', viewport: VENTANA_JUEGO });
    // Lo comprado en la tienda (decisión 109), ya guardado en el navegador antes de entrar.
    if (cartera) await contexto.addInitScript((c) => localStorage.setItem('via-al-cielo-3d:cartera', c), JSON.stringify(cartera));
    const pagina = await contexto.newPage();
    pagina.on('pageerror', (e) => console.log(`[${nombre} excepción] ${e.message}`));
    pagina.on('console', (m) => {
      if (m.type() === 'error' && !m.text().includes('GL Driver')) console.log(`[${nombre} error] ${m.text()}`);
    });
    await pagina.goto(new URL(`?sala=${codigo}&nombre=${nombre}&aspecto=${aspecto}${reserva ? '&red=supabase' : ''}`, url).href);
    return { contexto, pagina };
  }

  console.log(`Sala de prueba: ${codigo}`);
  // Ana sube con la escaladora y Beto con el escalador: cada uno tiene que ver al otro como se eligió.
  // Ana entra ya vestida de la tienda (camiseta roja y mochila verde; y, decisión 138, gorro de lana y capa).
  const ana = await jugador('Ana', 'escaladora', { monedas: 5, compradas: ['ropa-rojo', 'mochila-verde', 'gorro-lana', 'cuello-capa'], puesto: { ropa: 'ropa-rojo', mochila: 'mochila-verde', gorro: 'gorro-lana', cuello: 'cuello-capa' } });
  // 60 s: con dos navegadores sin tarjeta gráfica (SwiftShader) y Vite preparando todo la primera vez, a veces pasaba de 30.
  await ana.pagina.waitForSelector('body[data-listo]', { timeout: 60000 });
  const beto = await jugador('Beto', 'escalador');
  await beto.pagina.waitForSelector('body[data-listo]', { timeout: 60000 });

  // 2 · Se ven los dos.
  const redAna = await esperarRed(ana.pagina, (r) => r.miembros.length === 2);
  const redBeto = await esperarRed(beto.pagina, (r) => r.miembros.length === 2);
  comprobar(redAna?.miembros.join() === 'Ana,Beto', `Ana ve a los dos: ${redAna?.miembros.join(', ')}`);
  comprobar(redBeto?.miembros.join() === 'Ana,Beto', `Beto ve a los dos: ${redBeto?.miembros.join(', ')}`);
  comprobar(redAna?.semilla === redBeto?.semilla, `Misma torre (semilla ${redAna?.semilla} y ${redBeto?.semilla})`);
  comprobar(redAna?.anfitrion === 'Ana' && redBeto?.anfitrion === 'Ana', 'Ana es la anfitriona para los dos');
  comprobar(redBeto?.rivales[0]?.aspecto === 'escaladora', `Beto ve a Ana como escaladora (${redBeto?.rivales[0]?.aspecto})`);
  comprobar(redAna?.rivales[0]?.aspecto === 'escalador', `Ana ve a Beto como escalador (${redAna?.rivales[0]?.aspecto})`);
  // Lo de la tienda (decisión 109): Beto ve a Ana vestida y, si Beto se cambia en la partida, Ana lo ve.
  const vestida = JSON.stringify(redBeto?.rivales[0]?.look);
  comprobar(vestida === JSON.stringify({ ropa: 'ropa-rojo', gorro: 'gorro-lana', cuello: 'cuello-capa', mochila: 'mochila-verde' }), `Beto ve a Ana con lo de la tienda (${vestida})`);
  await beto.pagina.evaluate(() => {
    window.juego.darMonedas(100);
    window.juego.comprar('cabeza-verde');
  });
  const cambiado = await esperarRed(ana.pagina, (r) => r.rivales[0]?.look?.cabeza === 'cabeza-verde');
  comprobar(cambiado?.rivales[0]?.look?.cabeza === 'cabeza-verde', `Ana ve que Beto se ha puesto el casco verde (${JSON.stringify(cambiado?.rivales[0]?.look)})`);
  // El enlace directo (decisión 107): abierto en los dos; con --reserva, ninguno.
  const directos = reserva ? 0 : 1;
  const enlaceAna = await esperarRed(ana.pagina, (r) => r.enlaces?.directos === directos);
  const enlaceBeto = await esperarRed(beto.pagina, (r) => r.enlaces?.directos === directos);
  comprobar(
    enlaceAna?.enlaces?.directos === directos && enlaceBeto?.enlaces?.directos === directos,
    reserva ? 'Sin enlace directo (--reserva): todo por Supabase' : `Enlace directo abierto entre los dos (Ana ${JSON.stringify(enlaceAna?.enlaces)}, Beto ${JSON.stringify(enlaceBeto?.enlaces)})`,
  );

  // 3 · Beto corre y Ana le ve donde está.
  await beto.pagina.keyboard.down('KeyA');
  await esperar(1500);
  await beto.pagina.keyboard.up('KeyA');
  await esperar(1200); // que paren y llegue el último estado
  const real = await beto.pagina.evaluate(() => ({ x: juego.escalador.x, y: juego.escalador.y, z: juego.escalador.z }));
  const visto = (await esperarRed(ana.pagina, (r) => r.rivales[0]?.visible))?.rivales[0];
  const distancia = visto ? Math.hypot(visto.x - real.x, visto.y - real.y, visto.z - real.z) : Infinity;
  comprobar(visto?.visible === true, 'Ana ve el escalador de Beto');
  comprobar(distancia < 0.5, `Ana ve a Beto donde está de verdad (a ${distancia.toFixed(2)} m)`);

  await mkdir(resolve(raiz, 'capturas'), { recursive: true });
  await capturar(ana.pagina, resolve(raiz, 'capturas/red-ana.png'));
  await capturar(beto.pagina, resolve(raiz, 'capturas/red-beto.png'));
  if (corta) throw new Corta();

  // 4 · La carrera, por etapas.
  await ana.pagina.evaluate(() => window.juego.empezarCarrera(true, 'maraton'));
  const leer = (pagina) => pagina.evaluate(() => window.juego.carrera);
  let etapas = 1;
  for (let etapa = 0; etapa < etapas; etapa++) {
    const enCurso = (c) => c.fase === 'enCurso' && c.etapa === etapa;
    const salidaAna = await esperarCarrera(ana.pagina, enCurso, 180000);
    const salidaBeto = await esperarCarrera(beto.pagina, enCurso, 180000);
    etapas = salidaAna?.etapas ?? 0;
    comprobar(enCurso(salidaAna ?? {}) && enCurso(salidaBeto ?? {}), `Etapa ${etapa + 1} (${salidaBeto?.pantalla}): los dos cuentan 3-2-1 y salen`);
    if (etapa === 0) {
      comprobar(etapas === 20, `La Maratón tiene las 20 pantallas que se escalan: ${etapas}`);
      comprobar(
        salidaBeto?.participantes.join() === 'Ana,Beto,Roca,Grieta,Pico,Cumbre,Sílex,Brisa',
        `Los mismos corredores en los dos (2 personas + 6 del ordenador: 8, decisión 108): ${salidaBeto?.participantes.join(', ')}`,
      );
    }
    // Una meta en menos de 220 m / 14 m/s ≈ 16 s se rechaza (sería trampa): se espera a pasar de 17 s.
    await esperarCarrera(beto.pagina, (c) => c.tiempo > 17, 180000);
    await beto.pagina.evaluate(() => window.juego.irAMeta(-1.5));
    const llegaBeto = await esperarCarrera(ana.pagina, (c) => c.llegadas.some((l) => l.nombre === 'Beto'));
    const haLlegado = llegaBeto?.llegadas.some((l) => l.nombre === 'Beto');
    comprobar(haLlegado, `Etapa ${etapa + 1}: Ana se entera de que Beto ha llegado`);
    if (!haLlegado) {
      // Falla de vez en cuando (1 de cada 3 pasadas, en la etapa 1): cómo está Beto, para encontrar la causa (decisión 074).
      const estado = await beto.pagina.evaluate(() => {
        const e = window.juego.escalador;
        const c = window.juego.carrera;
        return { x: e.x.toFixed(2), y: e.y.toFixed(2), z: e.z.toFixed(2), enSuelo: e.enSuelo, postura: e.postura, fase: c?.fase, etapa: c?.etapa, tiempo: c?.tiempo?.toFixed(1), llegadasDeBeto: c?.llegadas };
      });
      console.log(`  Beto, sin llegar: ${JSON.stringify(estado)}`);
    }
    if (etapa === 0) {
      await beto.pagina.evaluate(() => window.juego.irAEstrella(0));
      const estrella = await esperarCarrera(ana.pagina, (c) => c.estrellas?.Beto === 1, 30000);
      comprobar(estrella?.estrellas?.Beto === 1, 'Beto coge una estrella de cima y Ana se entera');
      // Ya en la meta, Beto mira a los demás (C) y Ana le manda una reacción (3: 😱).
      await beto.pagina.keyboard.press('c');
      const mira = await esperarCarrera(beto.pagina, (c) => c.mirando !== null, 15000);
      comprobar(mira?.mirando === 'Ana', `Beto, en la meta, mira a los demás con C: ${mira?.mirando}`);
      await ana.pagina.keyboard.press('3');
      const reaccion = await esperarCarrera(beto.pagina, (c) => c.reaccion !== null, 15000);
      await esperar(1500);
      await capturar(beto.pagina, resolve(raiz, 'capturas/red-espectador.png'));
      comprobar(reaccion?.reaccion?.de === 'Ana' && reaccion?.reaccion?.cual === 2, `A Beto le llega la reacción de Ana: ${JSON.stringify(reaccion?.reaccion)}`);
    }
    await esperarCarrera(ana.pagina, (c) => c.tiempo > 19, 60000);
    await ana.pagina.evaluate(() => window.juego.irAMeta(1.5));
    const ultima = etapa === etapas - 1;
    const acabada = (c) => (ultima ? c.fase === 'terminada' : c.fase === 'entreEtapas' && c.etapa === etapa);
    const finAna = await esperarCarrera(ana.pagina, acabada);
    const finBeto = await esperarCarrera(beto.pagina, acabada);
    comprobar(acabada(finAna ?? {}) && acabada(finBeto ?? {}), `Etapa ${etapa + 1}: al llegar las dos personas, la anfitriona la da por acabada`);
    const puntos = (c) => `Beto ${c?.puntos?.Beto}, Ana ${c?.puntos?.Ana}`;
    // Beto: 6 por etapa, +1 por la estrella y +2 por cada bloque cerrado (tras la montaña, tras París, tras Roma, tras Río, tras Machu Picchu, tras China y tras México).
    const esperado = `Beto ${[7, 13, 21, 27, 33, 41, 47, 53, 61, 67, 73, 81, 87, 93, 101, 107, 113, 121, 127, 135][etapa]}, Ana ${4 * (etapa + 1)}`;
    comprobar(puntos(finAna) === esperado && puntos(finBeto) === esperado, `Etapa ${etapa + 1}: los dos suman lo mismo (${puntos(finAna)} / ${puntos(finBeto)})`);
    if (puntos(finAna) !== esperado) console.log(`  Llegadas: ${JSON.stringify(finAna?.llegadas)}`); // quién ganó y con qué tiempo (decisión 154)
    if (ultima) {
      await esperar(500);
      await capturar(beto.pagina, resolve(raiz, 'capturas/red-carrera.png'));
    } else if (['Aire libre', 'Valencia', 'Madrid', 'París', 'Londres', 'Nueva York', 'Roma', 'El Cairo', 'Tokio', 'Río', 'Sídney'].includes(salidaBeto?.pantalla)) {
      // De la montaña a Valencia en avioneta, de Valencia a Madrid en tren, y de Madrid a París, de París a Londres, de Londres a
      // Nueva York de Nueva York a Roma y de Roma a El Cairo por los Portales: la escena sale en los dos.
      const cual = { 'Aire libre': 'avioneta', Valencia: 'tren', Madrid: 'portal', París: 'portalLondres', Londres: 'portalNuevaYork', 'Nueva York': 'portalRoma', Roma: 'portalElCairo', 'El Cairo': 'portalTokio', Tokio: 'portalRio', Río: 'portalSidney', Sídney: 'portalMarrakech', Marrakech: 'portalMachuPicchu', 'Machu Picchu': 'portalRusia', Rusia: 'portalGrecia', Grecia: 'portalChina', China: 'portalIndia', India: 'portalMexico' }[salidaBeto.pantalla];
      const viaja = async (pagina) => {
        const fin = Date.now() + 60000;
        while (Date.now() < fin) {
          const estado = await pagina.evaluate(
            (c) =>
              c === 'avioneta' ? window.juego.viaje : c === 'tren' ? window.juego.tren : c === 'portal' ? window.juego.viajePortal : c === 'portalLondres' ? window.juego.viajeLondres : c === 'portalNuevaYork' ? window.juego.viajeNuevaYork : c === 'portalRoma' ? window.juego.viajeRoma : c === 'portalElCairo' ? window.juego.viajeElCairo : c === 'portalTokio' ? window.juego.viajeTokio : c === 'portalRio' ? window.juego.viajeRio : c === 'portalSidney' ? window.juego.viajeSidney : c === 'portalMarrakech' ? window.juego.viajeMarrakech : c === 'portalMachuPicchu' ? window.juego.viajeMachuPicchu : c === 'portalRusia' ? window.juego.viajeRusia : c === 'portalGrecia' ? window.juego.viajeGrecia : c === 'portalChina' ? window.juego.viajeChina : c === 'portalIndia' ? window.juego.viajeIndia : window.juego.viajeMexico,
            cual,
          );
          if (estado === (cual === 'avioneta' ? 'volando' : 'viajando')) return true;
          await esperar(300);
        }
        return false;
      };
      const [vA, vB] = await Promise.all([viaja(ana.pagina), viaja(beto.pagina)]);
      const textos = {
        avioneta: 'Después de la montaña, la avioneta sale para los dos',
        tren: 'Después de Valencia, el tren a Madrid sale para los dos',
        portal: 'Después de Madrid, el viaje por el Portal a París sale para los dos',
        portalLondres: 'Después de París, el viaje por el Portal a Londres sale para los dos',
        portalNuevaYork: 'Después de Londres, el viaje por el Portal a Nueva York sale para los dos',
        portalRoma: 'Después de Nueva York, el viaje por el Portal a Roma sale para los dos',
        portalElCairo: 'Después de Roma, el viaje por el Portal a El Cairo sale para los dos',
        portalTokio: 'Después de El Cairo, el viaje por el Portal a Tokio sale para los dos',
        portalRio: 'Después de Tokio, el viaje por el Portal a Río sale para los dos',
        portalSidney: 'Después de Río, el viaje por el Portal a Sídney sale para los dos',
        portalMarrakech: 'Después de Sídney, el viaje por el Portal a Marrakech sale para los dos',
        portalMachuPicchu: 'Después de Marrakech, el viaje por el Portal a Machu Picchu sale para los dos',
        portalRusia: 'Después de Machu Picchu, el viaje por el Portal a Rusia sale para los dos',
        portalGrecia: 'Después de Rusia, el viaje por el Portal a Grecia sale para los dos',
        portalChina: 'Después de Grecia, el viaje por el Portal a China sale para los dos',
        portalIndia: 'Después de China, el viaje por el Portal a la India sale para los dos',
        portalMexico: 'Después de la India, el viaje por el Portal a México sale para los dos',
      };
      comprobar(vA && vB, textos[cual]);
    }
  }
  const clasificacion = await leer(beto.pagina);
  comprobar(clasificacion?.fase === 'terminada' && clasificacion?.puntos?.Beto === 135, `Beto gana la carrera con ${clasificacion?.puntos?.Beto} puntos`);

  // 5 · Ana se va: Beto hereda la sala.
  await ana.contexto.close();
  const final = await esperarRed(beto.pagina, (r) => r.miembros.length === 1, 30000);
  comprobar(final?.miembros.join() === 'Beto', `Al irse Ana, en la sala queda: ${final?.miembros.join(', ')}`);
  comprobar(final?.anfitrion === 'Beto', `El nuevo anfitrión es ${final?.anfitrion}`);
} catch (e) {
  if (e instanceof Corta) console.log('(--corta: hasta aquí)');
  else console.error(`La prueba se ha roto: ${e instanceof Error ? e.message : e}`);
  if (!(e instanceof Corta)) fallos++;
} finally {
  await navegador?.close();
  await servidor.close();
}
console.log(fallos ? `\n${fallos} comprobación(es) fallida(s)` : '\nRed OK: capturas en capturas/red-ana.png y capturas/red-beto.png');
process.exitCode = fallos ? 1 : 0;
