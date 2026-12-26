#!/usr/bin/env node
/*
 * Graba cada sonido del juego en un WAV para oírlo suelto y comprobar que
 * ninguno sale mudo ni saturado (la IA no puede oír: así lo mide).
 *
 *   npm run sonidos
 *
 * Abre Chromium sin pantalla, toca cada sonido con el MISMO código del juego
 * (src/sonido/sintetizador.ts) en un OfflineAudioContext y deja
 * capturas/sonidos/<nombre>.wav (+ ambiente.wav, 6 s del fondo de la cueva, y
 * motor.wav, 6 s del motor de la avioneta: arranca, despega, aterriza y se para).
 * Enseña una tabla con la duración, el pico y el volumen medio (RMS).
 * Falla si alguno no suena (pico < 0,02) o se satura (pico > 1).
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const carpeta = resolve(raiz, 'capturas/sonidos');
const servidor = await createServer({ root: raiz, logLevel: 'error', server: { port: 0 } });
let navegador;
let fallos = 0;

/** WAV de 16 bits, un canal. */
function wav(muestras, frecuencia) {
  const datos = Buffer.alloc(44 + muestras.length * 2);
  datos.write('RIFF', 0);
  datos.writeUInt32LE(36 + muestras.length * 2, 4);
  datos.write('WAVEfmt ', 8);
  datos.writeUInt32LE(16, 16);
  datos.writeUInt16LE(1, 20);
  datos.writeUInt16LE(1, 22);
  datos.writeUInt32LE(frecuencia, 24);
  datos.writeUInt32LE(frecuencia * 2, 28);
  datos.writeUInt16LE(2, 32);
  datos.writeUInt16LE(16, 34);
  datos.write('data', 36);
  datos.writeUInt32LE(muestras.length * 2, 40);
  muestras.forEach((m, i) => datos.writeInt16LE(Math.round(Math.max(-1, Math.min(1, m)) * 32767), 44 + i * 2));
  return datos;
}

try {
  await servidor.listen();
  const url = servidor.resolvedUrls?.local[0];
  if (!url) throw new Error('Vite no ha dado una dirección local');
  navegador = await chromium.launch();
  const pagina = await navegador.newPage();
  pagina.on('pageerror', (e) => {
    fallos++;
    console.log(`[navegador excepción] ${e.message}`);
  });
  await pagina.goto(new URL('?', url).href);

  const grabaciones = await pagina.evaluate(async () => {
    const { tocar, crearAmbienteCueva, crearMotor, DURACION } = await import('/src/sonido/sintetizador.ts');
    const { SONIDOS } = await import('/src/sonido/sucesos.ts');
    const { ESTILOS, componer } = await import('/src/sonido/musica.ts');
    const { programarCancion } = await import('/src/sonido/instrumentos.ts');
    const { CONFIG } = await import('/src/config.ts');
    const frecuencia = 44100;
    const grabar = async (segundos, poner) => {
      const ctx = new OfflineAudioContext(1, Math.ceil(frecuencia * segundos), frecuencia);
      poner(ctx);
      // Float32Array: ocupa la mitad que una lista de números (con una canción por ciudad, la página se quedaba sin memoria).
      return (await ctx.startRendering()).getChannelData(0).slice();
    };
    const salida = [];
    for (const s of SONIDOS) {
      salida.push({ nombre: s, duracion: DURACION[s], muestras: await grabar(DURACION[s], (ctx) => tocar(ctx, ctx.destination, s, 0, 1, 0.5)) });
    }
    salida.push({ nombre: 'ambiente', duracion: 6, muestras: await grabar(6, (ctx) => crearAmbienteCueva(ctx, ctx.destination)) });
    // El motor de la avioneta: arranca, a tope (despegue), aterrizaje y se para.
    salida.push({
      nombre: 'motor',
      duracion: 6,
      muestras: await grabar(6, (ctx) => {
        const m = crearMotor(ctx, ctx.destination);
        m.potencia(0.35, 0);
        m.potencia(1, 1.2);
        m.potencia(0.55, 3.5);
        m.potencia(0.12, 4.6);
        m.parar(5.2);
      }),
    });
    // La música de cada escena (decisión 057): sus primeros 14 s, con el volumen de la música del juego.
    for (const e of ESTILOS) {
      salida.push({
        nombre: `musica-${e}`,
        duracion: 14,
        muestras: await grabar(14, (ctx) => {
          const volumen = ctx.createGain();
          volumen.gain.value = CONFIG.sonido.musica;
          volumen.connect(ctx.destination);
          programarCancion(ctx, volumen, componer(e, 1), 0, 0, 14);
        }),
      });
    }
    // La música de Gabi (decisión 058): cada archivo se descarga y se decodifica como en el juego.
    const { ARCHIVO_MUSICA } = await import('/src/sonido/musica.ts');
    const archivos = [];
    for (const a of new Set(Object.values(ARCHIVO_MUSICA).filter(Boolean))) {
      try {
        const r = await fetch(`/${a}`);
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const b = await new OfflineAudioContext(1, 1, frecuencia).decodeAudioData(await r.arrayBuffer());
        const d = b.getChannelData(0);
        let pico = 0;
        let suma = 0;
        for (let i = 0; i < d.length; i += 7) {
          pico = Math.max(pico, Math.abs(d[i]));
          suma += d[i] * d[i];
        }
        archivos.push({ archivo: a, segundos: Math.round(b.duration), pico: pico.toFixed(2), rms: Math.sqrt(suma / (d.length / 7)).toFixed(3), problema: b.duration < 30 ? 'MUY CORTO' : '' });
      } catch (e) {
        archivos.push({ archivo: a, segundos: 0, pico: '-', rms: '-', problema: `NO CARGA (${e instanceof Error ? e.message : e})` });
      }
    }
    // Las muestras se quedan en la página y se piden de una en una: todas juntas (una canción por ciudad) ya no caben de una vez.
    window.__muestras = salida.map((g) => g.muestras);
    return { frecuencia, salida: salida.map(({ nombre, duracion }) => ({ nombre, duracion })), archivos };
  });

  await mkdir(carpeta, { recursive: true });
  const filas = [];
  for (const [i, datos] of grabaciones.salida.entries()) {
    const g = { ...datos, muestras: await pagina.evaluate((k) => Array.from(window.__muestras[k]), i) };
    const pico = g.muestras.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
    const rms = Math.sqrt(g.muestras.reduce((m, x) => m + x * x, 0) / g.muestras.length);
    // ¿Se apaga antes de acabar la grabación? (si no, el sonido se corta)
    const cola = g.muestras.slice(-Math.floor(grabaciones.frecuencia * 0.02));
    const picoCola = cola.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
    const problema = pico < 0.02 ? 'NO SUENA' : pico > 1 ? 'SATURA' : !['ambiente'].includes(g.nombre) && !g.nombre.startsWith('musica-') && picoCola > 0.01 ? 'SE CORTA' : '';
    if (problema) fallos++;
    filas.push({ sonido: g.nombre, 's': g.duracion, pico: pico.toFixed(2), rms: rms.toFixed(3), problema });
    await writeFile(resolve(carpeta, `${g.nombre}.wav`), wav(g.muestras, grabaciones.frecuencia));
  }
  console.table(filas);
  console.log(`WAV en ${carpeta}`);
  console.log('La música de Gabi (public/musica):');
  console.table(grabaciones.archivos);
  fallos += grabaciones.archivos.filter((a) => a.problema).length;
} catch (e) {
  console.error(`No se pudieron grabar los sonidos: ${e instanceof Error ? e.message : e}`);
  process.exitCode = 1;
} finally {
  await navegador?.close();
  await servidor.close();
}
if (fallos > 0) {
  console.log(`Ojo: ${fallos} problema(s).`);
  process.exitCode = 1;
}
