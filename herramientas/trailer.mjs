#!/usr/bin/env node
/*
 * EL TRÁILER (decisión 139): graba los planos del propio juego, fotograma a
 * fotograma, y los monta con la música en 45 segundos.
 *
 *   npm run trailer                      graba todos los planos y lo monta
 *   npm run trailer -- --fotos           3 fotos de cada plano, para mirarlos antes (rápido)
 *   npm run trailer -- --fotos --planos tokio --en 0,2,9   fotos en esos segundos (aunque pasen de lo que dura)
 *   npm run trailer -- --planos tokio,paris   solo esos (los demás, los ya grabados) y monta
 *   npm run trailer -- --montar          solo monta, con lo ya grabado
 *
 * Cómo: el reloj del navegador se para y avanza 1/60 s por fotograma, así sale
 * fluido aunque dibujar cada uno tarde más. Sube el escalador del ordenador
 * (`bots/cerebro.ts`), con las mismas reglas que un jugador, y la cámara se
 * coloca con `juego.rodar(…)`, que solo existe con `npm run dev`.
 *
 * Necesita la tarjeta gráfica y ffmpeg con libx264: en el PATH, o su ruta en la
 * variable FFMPEG. El plano de la carrera entra en una sala (Supabase: el .env).
 * Los planos quedan en capturas/trailer/ (no se sube) y el vídeo, en
 * public/trailer/trailer.mp4 (el del juego, 720p) y capturas/trailer/ (1080p, para mandar).
 */
import { execFile, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, promisify } from 'node:util';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const trabajo = resolve(raiz, 'capturas/trailer');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const FPS = 60;
const { values: op } = parseArgs({
  options: {
    fotos: { type: 'boolean', default: false },
    montar: { type: 'boolean', default: false },
    planos: { type: 'string', default: '' },
    en: { type: 'string', default: '' },
  },
});

/*
 * La música: «París y Londres», a 120 pulsos por minuto justos (un compás, 2 s), así que se puede cortar por
 * compases sin que se note. [desde qué segundo de la canción, cuántos segundos]: la calma, el golpe y el golpe fuerte.
 */
const MUSICA = { archivo: 'public/musica/paris-londres.mp3', trozos: [[9.03, 7], [16.03, 22], [60.03, 16]] };
/** Los sonidos del juego encima de la música (`npm run sonidos` los deja en capturas/sonidos): [nombre, segundo, volumen]. */
const SONIDOS = [['gota', 0.7, 0.7], ['gota', 2.1, 0.5], ['murcielago', 2.6, 0.4], ['rafaga', 7, 0.5], ['graznido', 8.2, 0.5], ['paracaidas', 12, 0.6], ['aullido', 23.9, 0.9], ['salida', 26, 0.6], ['portal', 29.1, 0.8]];

/*
 * Los planos, en orden. `dura` en segundos; `antes`: segundos que se juegan sin grabar. `preparar` y `camara` son
 * código de la página: tienen `juego` y la caja de herramientas `T` (abajo). En `camara`, t = segundos y u = de 0 a 1.
 */
const PLANOS = [
  {
    id: 'cueva', dura: 3.5, ruta: '?semilla=1&altura=28', antes: 1.2, sube: true, entra: 0.9,
    camara: `T.seguir({ alrededor: -0.5 + 0.35 * u, lejos: 6.2 - u, alto: 1, mira: 1 })`,
    texto: { abajo: 'Todo empieza en el fondo de una cueva', desde: 0.8 },
  },
  {
    id: 'grieta', dura: 3.5, ruta: '?semilla=1&altura=330', antes: 1, sube: true,
    camara: `T.seguir({ alrededor: 0.5 - 0.5 * u, lejos: 7, alto: -1.5 - 1.5 * u, mira: 1 + 3.5 * u })`,
    texto: { abajo: 'Y solo hay un camino…', desde: 0.5 },
  },
  {
    id: 'montana', dura: 3, ruta: '?semilla=1&altura=560', antes: 1, sube: true,
    camara: `T.seguir({ alrededor: 1.25 - 0.25 * u, lejos: 9 + 13 * T.suave(u), alto: 0.5 - 4 * T.suave(u), mira: 0.6 + 3.4 * u })`,
    texto: { centro: 'HACIA ARRIBA', desde: 0.1 },
  },
  { id: 'avioneta', dura: 2, ruta: '?semilla=1&altura=660', preparar: `juego.volar(6.1)`, antes: 0.1 },
  {
    id: 'valencia', dura: 2, ruta: '?semilla=1&valencia=1', preparar: `juego.irAlMirador(); const p = juego.escalador; juego.teletransportar(p.x - 6, p.y + 2, p.z - 45); p.paracaidas = 'abierto'; p.orientacion = Math.PI`, antes: 1.2, manos: 'paracaidas',
    camara: `T.seguir({ giro: Math.PI + 0.9 - 0.5 * u, lejos: 10, alto: 1.5, mira: 2.5 })`,
    texto: { lugar: 'Valencia' },
  },
  {
    id: 'paris', dura: 2, ruta: '?semilla=1&paris=1',
    camara: `T.vuela({ centro: [18000, 1030, 0], lejos: 250 - 40 * u, alto: 70 + 25 * u, giro: 2.55 + 0.5 * u, angular: 50 })`,
    texto: { lugar: 'París' },
  },
  {
    id: 'londres', dura: 2, ruta: '?semilla=1&londres=1&altura=1195', antes: 1, sube: true,
    camara: `T.seguir({ giro: Math.PI + 0.75 - 0.35 * u, lejos: 10 + 5 * u, alto: 5 + 2 * u, mira: 1 })`,
    texto: { lugar: 'Londres' },
  },
  {
    id: 'nuevayork', dura: 2, ruta: '?semilla=1&nuevayork=1',
    camara: `T.vuela({ centro: [30000, 1345, 0], lejos: 330 - 110 * u, alto: 110 - 20 * u, giro: 3.9 - 0.35 * u, angular: 55 })`,
    texto: { lugar: 'Nueva York' },
  },
  {
    id: 'solo', dura: 3, ruta: '?semilla=1&elcairo=1&altura=1605', antes: 0.6, sube: true,
    camara: `T.seguir({ giro: Math.PI - 0.9 + 0.4 * u, lejos: 7 + 4 * u, alto: 2.5 + 3 * u, mira: 1.2 })`,
    texto: { modo: 'JUEGA SOLO', debajo: 'Sube, resiste y bate tu récord' },
  },
  {
    id: 'expedicion', dura: 3, ruta: '?semilla=1&expedicion=5', preparar: `juego.teletransportar(18030, juego.escalador.y, -70); juego.escalador.orientacion = 0.3; juego.traerLobo()`, antes: 1, durante: { 0.9: `juego.aullar()` },
    camara: `T.alLobo({ giro: 2.75 + 0.35 * u, lejos: 5.8 - 0.8 * u, alto: 1.5, mira: 0.8 })`,
    texto: { modo: 'LA EXPEDICIÓN', debajo: 'Vive la historia con tu lobo, a solas o en grupo' },
  },
  {
    id: 'carrera', dura: 3, sala: 'rapida-1', antes: 0.25, sube: true,
    camara: `T.seguir({ giro: Math.PI + 0.75 - 0.35 * u, lejos: 9.5 + 3 * u, alto: 2.8, mira: -0.4 })`,
    texto: { modo: 'CARRERA', debajo: 'De 2 a 8 jugadores, todos a la vez' },
  },
  {
    id: 'portal', dura: 4, ruta: '?semilla=1&madrid=1&portal=1', preparar: `juego.abrirPortal()`,
    camara: `T.alPortal({ lejos: 15 - 13 * u * u * u, alto: 1.4 + 0.6 * u })`,
    texto: { abajo: '¿Hasta dónde llegarás?', desde: 0.6, hasta: 3.1 }, blanco: [3.3, 4],
  },
  {
    id: 'tokio', dura: 7.5, ruta: '?semilla=1&tokio=1', deBlanco: 0.6,
    camara: `T.vuela({ centro: [48000, 1760 + 25 * T.suave(u), 20], lejos: 110 + 145 * T.suave(u), alto: -30 + 125 * T.suave(u), giro: 4.15 - 0.95 * T.suave(u), angular: 55 })`,
  },
  {
    id: 'titulo', dura: 4.5, ruta: '?semilla=1&tokio=1&portal=1', preparar: `juego.teletransportar(48010, juego.escalador.y, 13.5); juego.escalador.orientacion = 0.5`, antes: 0.5,
    camara: `T.seguir({ giro: Math.PI + 0.5, lejos: 5 + 0.8 * u, alto: 2.4, mira: 2.2, angular: 55 })`,
    texto: { titulo: true, desde: 0.15 }, sale: 0.9,
  },
];

/** Dentro de la página, antes que el juego: el reloj que se puede parar y un azar siempre igual. */
function ponerReloj() {
  const pedir = window.requestAnimationFrame.bind(window);
  const ahora = performance.now.bind(performance);
  let parado = false;
  let t = 0;
  let cola = [];
  performance.now = () => (parado ? t : ahora());
  window.requestAnimationFrame = (f) => (parado ? cola.push(f) : pedir((ts) => (parado ? cola.push(f) : f(ts))));
  let a = 20261220;
  Math.random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  window.reloj = {
    parar() {
      t = ahora();
      parado = true;
    },
    avanzar(ms) {
      t += ms;
      const c = cola;
      cola = [];
      for (const f of c) f(t);
    },
  };
}

/** Dentro de la página, con el juego ya en marcha: la caja de herramientas de la cámara, las manos y los textos. */
async function ponerRodaje(plano) {
  const { crearCerebro } = await import('/src/bots/cerebro.ts');
  const { PORTAL, ALTURA_PASARELA } = await import('/src/reglas/puerta.ts');
  const { aMundoMadrid } = await import('/src/reglas/madrid.ts');
  const juego = window.juego;
  const T = (window.T = {
    t: 0,
    foco: null,
    suave: (u) => u * u * (3 - 2 * u),
    /** Detrás del escalador, sin copiar sus tirones. `alrededor`: girada desde donde la pone el juego; `giro`: exacta (0 = en +z). */
    seguir({ alrededor = 0, giro, lejos, alto, mira, angular = 60 }, punto) {
      const p = punto ?? T.pintado;
      T.foco ??= { ...p };
      const k = 1 - Math.exp(-T.dt * 5);
      for (const e of ['x', 'y', 'z']) T.foco[e] += (p[e] - T.foco[e]) * k;
      T.giroJuego ??= Math.atan2(T.camara.position.x - p.x, T.camara.position.z - p.z);
      const g = giro ?? T.giroJuego + alrededor;
      T.poner([T.foco.x + Math.sin(g) * lejos, T.foco.y + alto, T.foco.z + Math.cos(g) * lejos], [T.foco.x, T.foco.y + mira, T.foco.z], angular);
    },
    alLobo(o) {
      const l = juego.lobo;
      T.seguir(o, { x: l.x, y: l.y, z: l.z });
    },
    /** Volando alrededor de un sitio. */
    vuela({ centro: [x, y, z], lejos, alto, giro, angular }) {
      T.poner([x + Math.sin(giro) * lejos, y + alto, z + Math.cos(giro) * lejos], [x, y, z], angular);
    },
    alPortal({ lejos, alto }) {
      const p = aMundoMadrid(PORTAL.x, PORTAL.z);
      const q = aMundoMadrid(PORTAL.x, PORTAL.z - lejos);
      T.poner([q.x, ALTURA_PASARELA + alto, q.z], [p.x, ALTURA_PASARELA + 2.4, p.z], 60);
    },
    poner(donde, mira, angular) {
      const c = T.camara;
      c.far = 3000;
      c.fov = angular;
      c.position.set(...donde);
      c.lookAt(...mira);
      c.updateProjectionMatrix();
    },
  });
  const { pantallas, suelo, limite } = juego.sitio;
  let cerebro = null;
  const colocar = plano.camara ? new Function('T', 'juego', 'e', 't', 'u', plano.camara) : null;
  juego.rodar({
    camara: colocar
      ? (camara, foco, dt) => {
          Object.assign(T, { camara, pintado: { x: foco.x, y: foco.y, z: foco.z }, dt });
          colocar(T, juego, juego.escalador, T.t, Math.min(Math.max(T.t / plano.dura, 0), 1));
        }
      : undefined,
    manos(e, paso) {
      if (plano.manos === 'paracaidas') return { moverX: 0, moverY: 1, saltar: false, giroCamara: 0 };
      if (!plano.sube) return { moverX: 0, moverY: 0, saltar: false, giroCamara: 0 };
      if (!cerebro) {
        // La pantalla donde está ahora (la más alta de las que empiezan por debajo de él).
        const p = pantallas.filter((q) => q.base <= e.y + 1).at(-1);
        cerebro = crearCerebro((x, apoyo) => p.objetivo(x, apoyo));
      }
      return cerebro.pensar(e, paso, suelo, limite);
    },
  });

  // Los textos, encima de todo, y la tapa (negro o blanco) de las entradas y salidas.
  const estilo = document.createElement('style');
  estilo.textContent = `
    body > *:not(#lienzo):not(#rotulos) { display: none !important; }
    #rotulos { position: fixed; inset: 0; z-index: 9999; color: #fff; font-family: system-ui, 'Segoe UI', sans-serif; text-align: center; pointer-events: none; }
    #rotulos .velo { position: absolute; inset: 0; opacity: 0; }
    #rotulos .sombra { position: absolute; inset: 0; background: linear-gradient(transparent 55%, rgb(0 0 0 / .6)); }
    #rotulos .sombra.titulo { top: 0; background: radial-gradient(ellipse at 50% 18%, rgb(40 10 40 / .42), transparent 55%); }
    #rotulos .caja { position: absolute; left: 0; right: 0; opacity: 0; text-shadow: 0 2px 18px rgb(0 0 0 / .75), 0 1px 4px rgb(0 0 0 / .7); }
    #rotulos .caja.abajo { bottom: 12%; font-size: 4.6vh; font-weight: 600; letter-spacing: .02em; }
    #rotulos .centro { bottom: 9%; font-size: 15vh; font-weight: 900; letter-spacing: .05em; }
    #rotulos .caja.lugar { bottom: 9%; left: 6%; text-align: left; font-size: 7vh; font-weight: 800; letter-spacing: .03em; }
    #rotulos .caja.modo { bottom: 10%; }
    #rotulos .modo b { display: block; font-size: 11vh; font-weight: 900; letter-spacing: .04em; color: #f5c518; line-height: 1.1; }
    #rotulos .modo span { font-size: 4.2vh; font-weight: 600; }
    #rotulos .caja.titulo { top: 7%; }
    #rotulos .titulo b { display: block; font-size: 17vh; font-weight: 900; line-height: 1.1; }
    #rotulos .titulo b i { font-style: normal; color: #f5c518; }
    #rotulos .titulo span { font-size: 6vh; font-weight: 700; }`;
  document.head.append(estilo);
  const raiz = document.createElement('div');
  raiz.id = 'rotulos';
  const x = plano.texto ?? {};
  const clase = ['abajo', 'centro', 'lugar', 'modo', 'titulo'].find((k) => x[k]);
  const dentro = clase === 'titulo' ? '<b>Vía al Cielo <i>3D</i></b><span>¿Subes?</span>' : clase === 'modo' ? `<b>${x.modo}</b><span>${x.debajo}</span>` : (x[clase] ?? '');
  raiz.innerHTML = `${clase && clase !== 'centro' ? `<div class="sombra ${clase}"></div>` : ''}<div class="caja ${clase ?? ''}">${dentro}</div><div class="velo"></div>`;
  document.body.append(raiz);
  const caja = raiz.querySelector('.caja');
  const velo = raiz.querySelector('.velo');
  const entre = (v) => Math.min(Math.max(v, 0), 1);
  T.rotular = (t) => {
    const desde = x.desde ?? 0.1;
    const a = entre((t - desde) / 0.3) * (x.hasta ? entre((x.hasta - t) / 0.3) : 1);
    caja.style.opacity = a;
    if (clase === 'centro' || clase === 'titulo') caja.style.transform = `scale(${1.12 - 0.12 * T.suave(entre((t - desde) / 0.5)) + 0.01 * t})`;
    else caja.style.transform = `translateY(${(1 - T.suave(a)) * 1.6}vh)`;
    let tapa = 0;
    let color = '#000';
    if (plano.entra) tapa = Math.max(tapa, 1 - t / plano.entra);
    if (plano.sale) tapa = Math.max(tapa, (t - (plano.dura - plano.sale)) / (plano.sale - 0.1));
    if (plano.deBlanco && t < plano.deBlanco) [tapa, color] = [1 - t / plano.deBlanco, '#fff'];
    if (plano.blanco && t > plano.blanco[0]) [tapa, color] = [(t - plano.blanco[0]) / (plano.blanco[1] - plano.blanco[0] - 0.1), '#fff'];
    velo.style.background = color;
    velo.style.opacity = entre(tapa);
  };
}

async function abrirPlano(navegador, url, plano) {
  const contexto = await navegador.newContext({ locale: 'es-ES', viewport: op.fotos ? { width: 960, height: 540 } : { width: 1920, height: 1080 } });
  await contexto.addInitScript(ponerReloj);
  const pagina = await contexto.newPage();
  pagina.on('pageerror', (e) => console.log(`[${plano.id}] ${e.message}`));
  const codigo = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 24)]).join('');
  const ruta = plano.sala ? `?sala=${codigo}&nombre=Vega` : plano.ruta;
  await pagina.goto(new URL(`${ruta}&calidad=alta&aspecto=escaladora`, url).href);
  await pagina.waitForSelector('body[data-listo]', { timeout: 90000 });
  if (plano.sala) {
    await pagina.waitForTimeout(3000);
    await pagina.evaluate((tipo) => window.juego.empezarCarrera(true, tipo), plano.sala);
    await pagina.waitForFunction(() => window.juego.carrera?.fase === 'enCurso', null, { timeout: 60000 });
  } else await pagina.waitForTimeout(600); // que acaben de llegar el modelo y las texturas
  await pagina.evaluate(() => window.reloj.parar());
  await pagina.evaluate(ponerRodaje, plano);
  if (plano.preparar) await pagina.evaluate(plano.preparar);
  await pagina.evaluate((s) => {
    // Lo de antes, sin grabar: se juega a un fotograma por paso.
    for (let i = Math.round(s * 60); i > 0; i--) {
      window.T.t = -i / 60;
      window.reloj.avanzar(1000 / 60);
    }
  }, Math.max(plano.antes ?? 0, 0.1));
  return { contexto, pagina };
}

async function grabar(navegador, url, plano) {
  const { contexto, pagina } = await abrirPlano(navegador, url, plano);
  const fotos = new Set(op.en ? op.en.split(',').map((s) => Math.round(Number(s) * FPS)) : [0.2, 0.55, 0.9].map((u) => Math.round(u * plano.dura * FPS)));
  const total = op.fotos ? Math.max(...fotos) + 1 : Math.round(plano.dura * FPS);
  const video = op.fotos
    ? null
    : spawn(FFMPEG, ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-pix_fmt', 'yuv420p', resolve(trabajo, `${plano.id}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
  const inicio = Date.now();
  for (let i = 0; i < total; i++) {
    const durante = Object.entries(plano.durante ?? {}).find(([s]) => Math.round(Number(s) * FPS) === i)?.[1];
    await pagina.evaluate(
      ([t, ms, codigo]) => {
        window.T.t = t;
        if (codigo) (0, eval)(codigo);
        window.reloj.avanzar(ms);
        window.T.rotular(t);
      },
      [i / FPS, 1000 / FPS, durante ?? null],
    );
    if (!video && !fotos.has(i)) continue;
    const foto = await pagina.screenshot({ type: 'jpeg', quality: 96, ...(video ? {} : { path: resolve(trabajo, 'fotos', `${String(PLANOS.indexOf(plano)).padStart(2, '0')}-${plano.id}-${op.en ? `en${(i / FPS).toFixed(1).padStart(4, '0')}` : [...fotos].indexOf(i)}.jpg`) }) });
    if (video && !video.stdin.write(foto)) await new Promise((r) => video.stdin.once('drain', r));
  }
  if (video) {
    video.stdin.end();
    const codigo = await new Promise((r) => video.once('close', r));
    if (codigo !== 0) throw new Error(`ffmpeg ha fallado con el plano ${plano.id}`);
  }
  await contexto.close();
  console.log(`${plano.id}: ${total} fotogramas en ${Math.round((Date.now() - inicio) / 1000)} s`);
}

async function montar() {
  const faltan = PLANOS.filter((p) => !existsSync(resolve(trabajo, `${p.id}.mp4`)));
  if (faltan.length > 0) throw new Error(`Faltan planos por grabar: ${faltan.map((p) => p.id).join(', ')}`);
  const dura = PLANOS.reduce((s, p) => s + p.dura, 0);
  const sonidos = SONIDOS.filter(([n]) => existsSync(resolve(raiz, `capturas/sonidos/${n}.wav`)));
  if (sonidos.length < SONIDOS.length) console.log('Faltan sonidos: pasa antes `npm run sonidos`.');
  const entradas = [...PLANOS.flatMap((p) => ['-i', resolve(trabajo, `${p.id}.mp4`)]), '-i', resolve(raiz, MUSICA.archivo), ...sonidos.flatMap(([n]) => ['-i', resolve(raiz, `capturas/sonidos/${n}.wav`)])];
  const m = PLANOS.length;
  const n = MUSICA.trozos.length;
  const filtro = [
    `${PLANOS.map((_, i) => `[${i}:v]`).join('')}concat=n=${m}:v=1:a=0,scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p[v]`,
    `[${m}:a]aresample=48000,aformat=channel_layouts=stereo,asplit=${n}${MUSICA.trozos.map((_, i) => `[m${i}]`).join('')}`,
    // 5 ms de entrada y salida en cada trozo: sin chasquidos en los cortes.
    ...MUSICA.trozos.map(([desde, s], i) => `[m${i}]atrim=${desde}:${desde + s},asetpts=PTS-STARTPTS,afade=t=in:d=${i === 0 ? 0.8 : 0.005},afade=t=out:st=${s - 0.005}:d=0.005[c${i}]`),
    `${MUSICA.trozos.map((_, i) => `[c${i}]`).join('')}concat=n=${n}:v=0:a=1,afade=t=out:st=${dura - 1.6}:d=1.6[musica]`,
    ...sonidos.map(([, s, vol], i) => `[${m + 1 + i}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${vol},adelay=${Math.round(s * 1000)}:all=1[s${i}]`),
    `[musica]${sonidos.map((_, i) => `[s${i}]`).join('')}amix=inputs=${1 + sonidos.length}:normalize=0:duration=first,alimiter=limit=0.89:level=0,apad,atrim=0:${dura}[a]`,
  ].join(';');
  const grande = resolve(trabajo, 'trailer-1080p.mp4');
  const pequeno = resolve(raiz, 'public/trailer/trailer.mp4');
  const portada = resolve(raiz, 'public/trailer/portada.jpg');
  await mkdir(dirname(pequeno), { recursive: true });
  const ff = (args) => promisify(execFile)(FFMPEG, ['-y', '-v', 'error', ...args]);
  // El color, como lo esperan los móviles y la tele (las capturas vienen con el de las fotos).
  const salida = ['-pix_fmt', 'yuv420p', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart'];
  await ff([...entradas, '-filter_complex', filtro, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-c:a', 'aac', '-b:a', '192k', ...salida, grande]);
  await ff(['-i', grande, '-vf', 'scale=1280:720:flags=lanczos', '-r', '30', '-c:v', 'libx264', '-preset', 'slower', '-crf', '24', '-c:a', 'aac', '-b:a', '128k', ...salida, pequeno]);
  await ff(['-ss', String(dura - 2.2), '-i', grande, '-frames:v', '1', '-vf', 'scale=1280:720', '-q:v', '4', portada]);
  console.log(`Montado: ${dura} s\n  ${grande}\n  ${pequeno}`);
}

if (!op.montar) {
  await mkdir(resolve(trabajo, 'fotos'), { recursive: true });
  const pedidos = op.planos ? op.planos.split(',') : PLANOS.map((p) => p.id);
  const servidor = await createServer({ root: raiz, logLevel: 'error', server: { port: 0, hmr: false } });
  let navegador;
  try {
    await servidor.listen();
    navegador = await chromium.launch({ channel: 'chromium', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
    for (const p of PLANOS.filter((q) => pedidos.includes(q.id))) await grabar(navegador, servidor.resolvedUrls.local[0], p);
  } finally {
    await navegador?.close();
    await servidor.close();
  }
}
if (!op.fotos) await montar();
