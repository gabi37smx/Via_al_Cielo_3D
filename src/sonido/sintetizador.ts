/*
 * CÓMO suena cada sonido (sesión 7, decisión 037). Todo se fabrica con Web
 * Audio en el momento: osciladores (tonos) y ruido filtrado (golpes, roces,
 * soplidos). No hay archivos que descargar ni que acreditar, igual que las
 * texturas pintadas en canvas (decisión 014).
 *
 * `tocar` sirve para un AudioContext (el juego) y para un OfflineAudioContext
 * (herramientas/sonidos.mjs, que los graba en WAV para oírlos y medirlos).
 */
import type { Sonido } from './sucesos.ts';

type Contexto = BaseAudioContext;

/* ---------- Piezas ---------- */

/** Un segundo de ruido blanco por contexto (se reutiliza). */
const ruidos = new WeakMap<Contexto, AudioBuffer>();
function ruidoBlanco(ctx: Contexto): AudioBuffer {
  let b = ruidos.get(ctx);
  if (!b) {
    b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = b.getChannelData(0);
    // Ruido con semilla fija: el mismo en todas las partidas (y en las pruebas).
    let s = 12345;
    for (let i = 0; i < d.length; i++) {
      s = (s * 1103515245 + 12345) >>> 0;
      d[i] = (s / 0xffffffff) * 2 - 1;
    }
    ruidos.set(ctx, b);
  }
  return b;
}

/** Envolvente: sube en `ataque` s hasta `vol` y se apaga del todo a los `dur` s. */
function envolvente(ctx: Contexto, destino: AudioNode, t0: number, dur: number, vol: number, ataque = 0.005): GainNode {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + ataque);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  g.connect(destino);
  return g;
}

interface OpcionesTono {
  forma?: OscillatorType;
  desde: number;
  hasta?: number;
  t0: number;
  dur: number;
  vol: number;
  ataque?: number;
}

/** Un tono que va de `desde` a `hasta` Hz. */
function tono(ctx: Contexto, destino: AudioNode, o: OpcionesTono) {
  const osc = ctx.createOscillator();
  osc.type = o.forma ?? 'sine';
  osc.frequency.setValueAtTime(o.desde, o.t0);
  if (o.hasta !== undefined && o.hasta !== o.desde) osc.frequency.exponentialRampToValueAtTime(o.hasta, o.t0 + o.dur);
  osc.connect(envolvente(ctx, destino, o.t0, o.dur, o.vol, o.ataque));
  osc.start(o.t0);
  osc.stop(o.t0 + o.dur + 0.02);
}

interface OpcionesSoplo {
  filtro: BiquadFilterType;
  desde: number;
  hasta?: number;
  q?: number;
  t0: number;
  dur: number;
  vol: number;
  ataque?: number;
}

/** Ruido filtrado: golpes (graves), roces y soplidos (medios), siseos (agudos). */
function soplo(ctx: Contexto, destino: AudioNode, o: OpcionesSoplo) {
  const fuente = ctx.createBufferSource();
  fuente.buffer = ruidoBlanco(ctx);
  fuente.loop = true;
  const filtro = ctx.createBiquadFilter();
  filtro.type = o.filtro;
  filtro.Q.value = o.q ?? 1;
  filtro.frequency.setValueAtTime(o.desde, o.t0);
  if (o.hasta !== undefined && o.hasta !== o.desde) filtro.frequency.exponentialRampToValueAtTime(o.hasta, o.t0 + o.dur);
  fuente.connect(filtro).connect(envolvente(ctx, destino, o.t0, o.dur, o.vol, o.ataque));
  fuente.start(o.t0, Math.random() * 0.5);
  fuente.stop(o.t0 + o.dur + 0.02);
}

/** Notas en fila (`separacion` s entre una y otra); la última dura `final` s. */
function melodia(ctx: Contexto, destino: AudioNode, t0: number, notas: number[], separacion: number, final: number, vol: number, forma: OscillatorType = 'triangle') {
  notas.forEach((f, i) => {
    const ultima = i === notas.length - 1;
    tono(ctx, destino, { forma, desde: f, t0: t0 + i * separacion, dur: ultima ? final : separacion * 1.6, vol, ataque: 0.01 });
  });
}

/**
 * El BRAMIDO de un camello (decisión 079): una garganta grave (un diente de
 * sierra que sube un poco y cae) que GORGOTEA (la fuerza tiembla deprisa,
 * unas 22 veces por segundo, como el agua en la garganta), por una boca que
 * pasa de la «o» a la «a» y a la «o», con aliento ronco. Dura algo más de un
 * segundo y se apaga despacio.
 */
function bramido(ctx: Contexto, destino: AudioNode, t0: number, f0: number, fuerza: number) {
  const dur = 1.15;
  const cuerda = ctx.createOscillator();
  cuerda.type = 'sawtooth';
  cuerda.frequency.setValueAtTime(f0 * 0.9, t0);
  cuerda.frequency.linearRampToValueAtTime(f0 * 1.15, t0 + 0.3);
  cuerda.frequency.exponentialRampToValueAtTime(f0 * 0.75, t0 + dur);
  // El gorgoteo: la fuerza sube y baja deprisa.
  const gorgoteo = ctx.createOscillator();
  gorgoteo.frequency.value = 22;
  const cuanto = ctx.createGain();
  cuanto.gain.value = 0.45;
  const temblor = ctx.createGain();
  temblor.gain.value = 0.55;
  gorgoteo.connect(cuanto).connect(temblor.gain);
  const vol = 0.55 * fuerza;
  const salida = ctx.createGain();
  salida.gain.setValueAtTime(0, t0);
  salida.gain.linearRampToValueAtTime(vol, t0 + 0.12);
  salida.gain.setValueAtTime(vol, t0 + 0.6);
  salida.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  temblor.connect(salida).connect(destino);
  const formantes: [number, number, number, number, number][] = [
    // [o, a, o, Q, volumen]
    [450, 750, 420, 6, 1],
    [800, 1150, 750, 8, 0.5],
  ];
  for (const [o, a, o2, q, v] of formantes) {
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(o, t0);
    f.frequency.exponentialRampToValueAtTime(a, t0 + 0.35);
    f.frequency.exponentialRampToValueAtTime(o2, t0 + dur);
    const g = ctx.createGain();
    g.gain.value = v;
    cuerda.connect(f).connect(g).connect(temblor);
  }
  const grave = ctx.createBiquadFilter();
  grave.type = 'lowpass';
  grave.frequency.value = 500;
  const g = ctx.createGain();
  g.gain.value = 0.35;
  cuerda.connect(grave).connect(g).connect(temblor);
  // El aliento ronco por encima.
  soplo(ctx, destino, { filtro: 'bandpass', desde: 700, hasta: 500, q: 1.2, t0, dur, vol: 0.06 * fuerza, ataque: 0.1 });
  cuerda.start(t0);
  gorgoteo.start(t0);
  cuerda.stop(t0 + dur + 0.03);
  gorgoteo.stop(t0 + dur + 0.03);
}

/**
 * Un MAULLIDO (decisión 078), sintetizado como la voz del «¡au!»: la cuerda es
 * un diente de sierra con el tono del gato (`f0`, agudo) que empieza bajo,
 * sube en la «a» y cae al final (la curva del «miau»), con un temblor; la
 * boca, dos formantes que pasan de la «i» (cerrada) a la «a» (abierta) y a la
 * «u» (redondeada). Empieza suave y nasal (la «m») y se apaga en la «u».
 */
function maullido(ctx: Contexto, destino: AudioNode, t0: number, f0: number, dur: number, fuerza: number) {
  const cuerda = ctx.createOscillator();
  cuerda.type = 'sawtooth';
  cuerda.frequency.setValueAtTime(f0 * 0.82, t0);
  cuerda.frequency.linearRampToValueAtTime(f0 * 1.28, t0 + dur * 0.35);
  cuerda.frequency.linearRampToValueAtTime(f0 * 1.18, t0 + dur * 0.55);
  cuerda.frequency.exponentialRampToValueAtTime(f0 * 0.7, t0 + dur);
  const temblor = ctx.createOscillator();
  temblor.frequency.value = 9;
  const cuanto = ctx.createGain();
  cuanto.gain.value = f0 * 0.02;
  temblor.connect(cuanto).connect(cuerda.frequency);
  // La fuerza: sube despacio (la «m»), se mantiene en la «a» y se apaga en la «u».
  // (Con 0,5: así suena tan fuerte como los demás animales; `npm run sonidos` lo mide.)
  const vol = 0.5 * fuerza;
  const salida = ctx.createGain();
  salida.gain.setValueAtTime(0, t0);
  salida.gain.linearRampToValueAtTime(0.35 * vol, t0 + dur * 0.12);
  salida.gain.linearRampToValueAtTime(vol, t0 + dur * 0.35);
  salida.gain.linearRampToValueAtTime(0.8 * vol, t0 + dur * 0.7);
  salida.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  salida.connect(destino);
  const formantes: [number, number, number, number, number][] = [
    // [i, a, u, Q, volumen]: los de un gato, más agudos que los de una persona (la boca es pequeña).
    [700, 1500, 800, 7, 0.8],
    [2600, 2200, 1500, 9, 0.45],
  ];
  for (const [i, a, u, q, vol] of formantes) {
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(i, t0);
    f.frequency.exponentialRampToValueAtTime(a, t0 + dur * 0.35);
    f.frequency.setValueAtTime(a, t0 + dur * 0.5);
    f.frequency.exponentialRampToValueAtTime(u, t0 + dur);
    const g = ctx.createGain();
    g.gain.value = vol;
    cuerda.connect(f).connect(g).connect(salida);
  }
  // Un poco del tono sin filtrar, por debajo (el cuerpo de la voz).
  const cuerpo = ctx.createBiquadFilter();
  cuerpo.type = 'lowpass';
  cuerpo.frequency.value = 1200;
  const g = ctx.createGain();
  g.gain.value = 0.12;
  cuerda.connect(cuerpo).connect(g).connect(salida);
  cuerda.start(t0);
  temblor.start(t0);
  cuerda.stop(t0 + dur + 0.03);
  temblor.stop(t0 + dur + 0.03);
}

/**
 * Una voz que dice «¡au!» (sin grabaciones: sintetizada). La cuerda vocal es
 * un diente de sierra con el tono de la voz (`f0`), que sube un poco y cae
 * (queja); la boca, tres filtros (formantes) que pasan de los de la «a»
 * (800 y 1200 Hz) a los de la «u» (350 y 700 Hz), y un poco de aliento.
 */
function vozAu(ctx: Contexto, destino: AudioNode, t0: number, f0: number) {
  const dur = 0.42;
  const cuerda = ctx.createOscillator();
  cuerda.type = 'sawtooth';
  cuerda.frequency.setValueAtTime(f0 * 1.05, t0);
  cuerda.frequency.linearRampToValueAtTime(f0 * 1.22, t0 + 0.07);
  cuerda.frequency.exponentialRampToValueAtTime(f0 * 0.78, t0 + dur);
  // Un temblor pequeño (la voz no es una máquina).
  const temblor = ctx.createOscillator();
  temblor.frequency.value = 7;
  const cuanto = ctx.createGain();
  cuanto.gain.value = f0 * 0.025;
  temblor.connect(cuanto).connect(cuerda.frequency);
  const salida = envolvente(ctx, destino, t0, dur, 0.9, 0.015);
  const formantes: [number, number, number, number][] = [
    // [desde (a), hasta (u), Q, volumen]
    [800, 350, 9, 1],
    [1200, 700, 11, 0.6],
    [2600, 2300, 14, 0.2],
  ];
  for (const [a, u, q, vol] of formantes) {
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(a, t0);
    f.frequency.setValueAtTime(a, t0 + 0.08);
    f.frequency.exponentialRampToValueAtTime(u, t0 + 0.26);
    const g = ctx.createGain();
    g.gain.value = vol;
    cuerda.connect(f).connect(g).connect(salida);
  }
  soplo(ctx, destino, { filtro: 'bandpass', desde: 1400, hasta: 600, q: 1.5, t0, dur: 0.2, vol: 0.05, ataque: 0.01 });
  cuerda.start(t0);
  temblor.start(t0);
  cuerda.stop(t0 + dur + 0.03);
  temblor.stop(t0 + dur + 0.03);
}

/**
 * Un rugido (el oso): la garganta es un diente de sierra grave que sube y
 * baja, con un temblor rápido de amplitud (la carraspera); encima, ruido por
 * dos formantes de boca abierta («aaargh») y el aliento.
 */
function rugido(ctx: Contexto, destino: AudioNode, t0: number, f0: number, fuerza: number) {
  const dur = 1.15;
  const salida = envolvente(ctx, destino, t0, dur, 0.36 * fuerza, 0.12);
  // La carraspera: el volumen tiembla 28 veces por segundo.
  const carraspera = ctx.createGain();
  carraspera.gain.value = 0.6;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 28;
  const cuanto = ctx.createGain();
  cuanto.gain.value = 0.4;
  lfo.connect(cuanto).connect(carraspera.gain);
  carraspera.connect(salida);
  const garganta = ctx.createOscillator();
  garganta.type = 'sawtooth';
  garganta.frequency.setValueAtTime(f0 * 0.8, t0);
  garganta.frequency.linearRampToValueAtTime(f0 * 1.25, t0 + 0.35);
  garganta.frequency.exponentialRampToValueAtTime(f0 * 0.7, t0 + dur);
  const boca = ctx.createBiquadFilter();
  boca.type = 'lowpass';
  boca.frequency.value = 900;
  garganta.connect(boca).connect(carraspera);
  for (const [f, q, vol] of [
    [650, 3, 0.24],
    [1100, 4, 0.13],
  ] as const) {
    soplo(ctx, destino, { filtro: 'bandpass', desde: f * 0.85, hasta: f, q, t0, dur: dur * 0.9, vol: vol * fuerza, ataque: 0.15 });
  }
  garganta.start(t0);
  lfo.start(t0);
  garganta.stop(t0 + dur + 0.05);
  lfo.stop(t0 + dur + 0.05);
}

/**
 * El AULLIDO del lobo compañero (decisiones 094 y 118). Gabi: «hace tipo
 * uuuuooo, le faltaría un AAuuuuuuu, como hacen los lobos». Un lobo de verdad
 * abre con una «A» grave y sube de golpe de tono; luego cierra la boca en una
 * «U» larga que se sostiene (subiendo un poco y temblando cada vez más) y al
 * final cae despacio, apagándose. Aquí:
 * - la voz es rica en armónicos (diente de sierra) y pasa por dos FORMANTES,
 *   los filtros de la boca, que van de los de la «A» (abierta: 800 y 1250 Hz)
 *   a los de la «U» (cerrada: 380 y 800 Hz); debajo, la fundamental limpia;
 * - el tono: grave al empezar, sube rápido (el «AA»), se sostiene poco (el
 *   «uu») y cae al final;
 * - casi sin temblor (Gabi: «al vibrar parece un fantasma asustando, no un
 *   lobo»): solo una ondulación lenta y pequeña, y más voz de garganta que
 *   tono limpio (el tono limpio es lo que sonaba a fantasma);
 * - el volumen: sube con la «A», se mantiene y baja mientras cae el tono;
 * - y el aliento, un soplo suave por debajo.
 */
function aullido(ctx: Contexto, destino: AudioNode, t0: number, f0: number, fuerza: number) {
  const dur = 2.2;
  const A = 0.38; // lo que dura la «A» hasta cerrarse en «U» (s)
  const salida = ctx.createGain();
  const vol = 0.42 * fuerza;
  salida.gain.setValueAtTime(0.0001, t0);
  salida.gain.linearRampToValueAtTime(vol * 0.7, t0 + 0.12);
  salida.gain.linearRampToValueAtTime(vol, t0 + A + 0.1);
  salida.gain.linearRampToValueAtTime(vol * 0.9, t0 + 1.05);
  // La caída se oye: baja de tono aún sonando y se apaga en el último cuarto de segundo.
  salida.gain.linearRampToValueAtTime(vol * 0.35, t0 + 1.95);
  salida.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  salida.connect(destino);

  // Una ondulación lenta y pequeña (3 veces por segundo, un 0,7 % del tono), no un temblor.
  const vibrato = ctx.createOscillator();
  vibrato.frequency.value = 3;
  const cuanto = ctx.createGain();
  cuanto.gain.setValueAtTime(0, t0);
  cuanto.gain.linearRampToValueAtTime(f0 * 0.007, t0 + 1);
  vibrato.connect(cuanto);
  const tonoDe = (o: OscillatorNode, mult: number) => {
    o.frequency.setValueAtTime(f0 * 0.6 * mult, t0);
    o.frequency.exponentialRampToValueAtTime(f0 * mult, t0 + A); // el «AA»: sube de golpe
    o.frequency.linearRampToValueAtTime(f0 * 1.05 * mult, t0 + 1.05); // el «uu»: algo más arriba, corto
    o.frequency.exponentialRampToValueAtTime(f0 * 0.62 * mult, t0 + dur); // y cae
    cuanto.connect(o.frequency);
  };

  // La garganta (diente de sierra) por la boca: dos formantes que van de la «A» a la «U».
  const garganta = ctx.createOscillator();
  garganta.type = 'sawtooth';
  tonoDe(garganta, 1);
  for (const [a, u, q, v] of [
    [800, 400, 4, 0.8],
    [1250, 820, 6, 0.4],
  ] as const) {
    const boca = ctx.createBiquadFilter();
    boca.type = 'bandpass';
    boca.Q.value = q;
    boca.frequency.setValueAtTime(a, t0);
    boca.frequency.setValueAtTime(a, t0 + 0.08);
    boca.frequency.exponentialRampToValueAtTime(u, t0 + A + 0.15);
    const g = ctx.createGain();
    g.gain.value = v;
    garganta.connect(boca).connect(g).connect(salida);
  }
  // La fundamental, limpia: le da cuerpo a la «U».
  const voz = ctx.createOscillator();
  voz.type = 'sine';
  tonoDe(voz, 1);
  const gVoz = ctx.createGain();
  gVoz.gain.setValueAtTime(0.12, t0);
  gVoz.gain.linearRampToValueAtTime(0.3, t0 + A + 0.2);
  voz.connect(gVoz).connect(salida);

  // El aliento, por debajo (más al abrir la boca).
  soplo(ctx, destino, { filtro: 'bandpass', desde: 1000, hasta: 600, q: 2, t0, dur: dur * 0.85, vol: 0.035 * fuerza, ataque: 0.1 });
  for (const o of [garganta, voz, vibrato]) {
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
}

/** Campanita: un tono con un armónico «inarmónico» (como un cristal). */
function campana(ctx: Contexto, destino: AudioNode, f: number, t0: number, dur: number, vol: number) {
  tono(ctx, destino, { desde: f, t0, dur, vol, ataque: 0.002 });
  tono(ctx, destino, { desde: f * 2.76, t0, dur: dur * 0.5, vol: vol * 0.35, ataque: 0.002 });
}

/* ---------- Notas (Hz) ---------- */
const DO5 = 523.25, MI5 = 659.25, SOL5 = 783.99, DO6 = 1046.5, MI6 = 1318.5, SOL6 = 1568;
const SOL4 = 392, FA4 = 349.23, MIb4 = 311.13, DO4 = 261.63;

/** Lo que dura cada sonido (s), con margen: para grabarlos y para no cortarlos. */
export const DURACION: Record<Sonido, number> = {
  salto: 0.2,
  dobleSalto: 0.3,
  aterrizaje: 0.2,
  paso: 0.08,
  agarre: 0.12,
  trepar: 0.4,
  fragmento: 0.75,
  moneda: 0.45,
  cofre: 1.3,
  cuerda: 0.5,
  piolet: 0.22,
  vidaExtra: 0.6,
  golpe: 0.3,
  caida: 0.45,
  derrota: 1.3,
  record: 1.5,
  reaparecer: 0.6,
  tramo: 1.4,
  cuenta: 0.25,
  salida: 0.6,
  meta: 1,
  victoria: 1.6,
  finCarrera: 0.8,
  gota: 0.35,
  crampones: 0.45,
  pasoNieve: 0.12,
  graznido: 0.55,
  rafaga: 2.7,
  puerta: 0.35,
  ruedas: 0.6,
  paracaidas: 1.1,
  tren: 2.7,
  estrella: 0.7,
  portal: 3.1,
  oso: 1.3,
  murcielago: 0.4,
  gallo: 1.1,
  cuervo: 0.75,
  rata: 0.5,
  gato: 1.3,
  camello: 1.3,
  canguro: 0.85,
  mono: 0.8,
  llama: 1.05,
  escupitajo: 0.4,
  zorro: 0.75,
  brinco: 0.45,
  buho: 0.95,
  picado: 0.6,
  panda: 0.6,
  rueda: 1.1,
  dragon: 1.5,
  pavo: 0.9,
  cobra: 1.5,
  racha: 3.2,
  jaguar: 1.1,
  alebrije: 1.5,
  grulla: 1.05,
  tucan: 0.8,
  aullido: 2.4,
  ladrido: 0.45,
  roer: 1.5,
  crujido: 0.7,
  derrumbe: 1.1,
  bestia: 1.3,
  au: 0.55,
};

/**
 * Toca `sonido` en `t0` (tiempo del contexto) hacia `destino`. `fuerza` (0-1)
 * cambia el volumen de los que dependen de algo (aterrizajes, pasos) y
 * `variacion` (0-1) cambia un poco el tono, para que los pasos y las gotas no
 * suenen siempre igual.
 */
export function tocar(ctx: Contexto, destino: AudioNode, sonido: Sonido, t0: number, fuerza = 1, variacion = 0.5, voz = 1) {
  const v = 0.9 + variacion * 0.2; // ±10 % de tono
  switch (sonido) {
    case 'salto':
      tono(ctx, destino, { forma: 'triangle', desde: 260 * v, hasta: 520 * v, t0, dur: 0.14, vol: 0.18 });
      soplo(ctx, destino, { filtro: 'bandpass', desde: 800, hasta: 2000, t0, dur: 0.12, vol: 0.1 });
      break;
    case 'dobleSalto':
      tono(ctx, destino, { forma: 'triangle', desde: 420 * v, hasta: 900 * v, t0, dur: 0.16, vol: 0.15 });
      soplo(ctx, destino, { filtro: 'bandpass', desde: 1500, hasta: 4500, q: 0.8, t0, dur: 0.26, vol: 0.14, ataque: 0.04 });
      break;
    case 'aterrizaje':
      soplo(ctx, destino, { filtro: 'lowpass', desde: 500, hasta: 120, t0, dur: 0.14, vol: 0.45 * fuerza });
      tono(ctx, destino, { desde: 120 * v, hasta: 50, t0, dur: 0.12, vol: 0.4 * fuerza });
      break;
    case 'paso':
      // Grava bajo la bota: un chasquido corto, cada uno un poco distinto.
      soplo(ctx, destino, { filtro: 'bandpass', desde: 1700 * v, q: 1.8, t0, dur: 0.05, vol: 0.18 * (0.5 + fuerza * 0.5) });
      soplo(ctx, destino, { filtro: 'lowpass', desde: 350, t0, dur: 0.04, vol: 0.12 * (0.5 + fuerza * 0.5) });
      break;
    case 'agarre':
      // Palmada de las manos contra la roca.
      soplo(ctx, destino, { filtro: 'bandpass', desde: 1200, q: 1.5, t0, dur: 0.07, vol: 0.4 });
      soplo(ctx, destino, { filtro: 'lowpass', desde: 300, t0, dur: 0.06, vol: 0.25 });
      break;
    case 'trepar':
      // Roce de la ropa y las botas subiendo.
      soplo(ctx, destino, { filtro: 'bandpass', desde: 600, hasta: 1500, q: 1, t0, dur: 0.35, vol: 0.14, ataque: 0.06 });
      break;
    case 'fragmento':
      campana(ctx, destino, SOL6, t0, 0.6, 0.14);
      campana(ctx, destino, DO6 * 2, t0 + 0.08, 0.65, 0.12);
      break;
    case 'moneda':
      // El «cling» de una moneda (decisión 109): dos campanitas agudas muy seguidas, más flojo que un fragmento.
      campana(ctx, destino, MI6 * v, t0, 0.25, 0.08);
      campana(ctx, destino, MI6 * 1.5 * v, t0 + 0.06, 0.35, 0.08);
      break;
    case 'cofre':
      // Un cofre (decisión 142): una cascada de monedas, cada una de una altura, y un acorde que sube al final.
      for (let i = 0; i < 11; i++) campana(ctx, destino, MI6 * [1, 1.5, 1.2, 1.8, 1.35][i % 5]! * v, t0 + i * 0.05 + (i % 3) * 0.012, 0.3, 0.06);
      melodia(ctx, destino, t0 + 0.3, [DO5, MI5, SOL5, DO6], 0.07, 0.4, 0.11);
      break;
    case 'cuerda':
      // La cuerda al tensarse (decisión 143): el silbido al correr, el tirón seco y el mosquetón.
      soplo(ctx, destino, { filtro: 'bandpass', desde: 900, hasta: 2600, q: 2, t0, dur: 0.14, vol: 0.22, ataque: 0.04 });
      soplo(ctx, destino, { filtro: 'lowpass', desde: 420, hasta: 120, t0: t0 + 0.12, dur: 0.16, vol: 0.5 });
      campana(ctx, destino, 2350 * v, t0 + 0.13, 0.16, 0.06);
      campana(ctx, destino, 3100 * v, t0 + 0.2, 0.12, 0.04);
      break;
    case 'piolet':
      // El piolet al clavarse: el «toc» en la roca y el acero, que canta un poco.
      soplo(ctx, destino, { filtro: 'bandpass', desde: 1500 * v, q: 2.5, t0, dur: 0.04, vol: 0.3 * fuerza });
      soplo(ctx, destino, { filtro: 'lowpass', desde: 380, t0, dur: 0.05, vol: 0.25 * fuerza });
      campana(ctx, destino, 2900 * v, t0, 0.14, 0.035 * fuerza);
      break;
    case 'vidaExtra':
      melodia(ctx, destino, t0, [DO5, MI5, SOL5, DO6], 0.08, 0.3, 0.13);
      break;
    case 'golpe': {
      // Chillido del murciélago (con temblor) y el golpe.
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(2400, t0);
      osc.frequency.exponentialRampToValueAtTime(1100, t0 + 0.16);
      const temblor = ctx.createOscillator();
      temblor.frequency.value = 38;
      const cuanto = ctx.createGain();
      cuanto.gain.value = 180;
      temblor.connect(cuanto).connect(osc.frequency);
      const filtro = ctx.createBiquadFilter();
      filtro.type = 'bandpass';
      filtro.frequency.value = 2000;
      filtro.Q.value = 2;
      osc.connect(filtro).connect(envolvente(ctx, destino, t0, 0.18, 0.22));
      osc.start(t0);
      temblor.start(t0);
      osc.stop(t0 + 0.2);
      temblor.stop(t0 + 0.2);
      soplo(ctx, destino, { filtro: 'lowpass', desde: 700, hasta: 150, t0, dur: 0.12, vol: 0.4 });
      tono(ctx, destino, { forma: 'square', desde: 180, hasta: 90, t0, dur: 0.12, vol: 0.08 });
      break;
    }
    case 'caida':
      tono(ctx, destino, { desde: 150, hasta: 42, t0, dur: 0.35, vol: 0.55 * fuerza });
      soplo(ctx, destino, { filtro: 'lowpass', desde: 600, hasta: 90, t0, dur: 0.3, vol: 0.55 * fuerza });
      break;
    case 'derrota':
      melodia(ctx, destino, t0, [SOL4, FA4, MIb4, DO4], 0.2, 0.7, 0.16);
      break;
    case 'record':
      melodia(ctx, destino, t0, [DO5, MI5, SOL5], 0.11, 0.2, 0.13);
      for (const f of [DO6, MI6, SOL6]) tono(ctx, destino, { forma: 'triangle', desde: f, t0: t0 + 0.33, dur: 1.1, vol: 0.09, ataque: 0.01 });
      break;
    case 'reaparecer':
      tono(ctx, destino, { desde: 400, hasta: 1600, t0, dur: 0.5, vol: 0.12, ataque: 0.1 });
      soplo(ctx, destino, { filtro: 'highpass', desde: 3000, t0, dur: 0.5, vol: 0.06, ataque: 0.15 });
      break;
    case 'tramo':
      // Tramo nuevo: arpegio que sube y una campanita al final (se abre el paisaje).
      melodia(ctx, destino, t0, [SOL4, DO5, MI5, SOL5], 0.1, 0.9, 0.12);
      campana(ctx, destino, DO6 * 2, t0 + 0.32, 1, 0.07);
      soplo(ctx, destino, { filtro: 'highpass', desde: 2500, t0, dur: 0.9, vol: 0.05, ataque: 0.3 });
      break;
    case 'cuenta':
      tono(ctx, destino, { desde: 660, t0, dur: 0.2, vol: 0.25 });
      break;
    case 'salida':
      tono(ctx, destino, { desde: 1320, t0, dur: 0.55, vol: 0.25 });
      tono(ctx, destino, { forma: 'square', desde: 660, t0, dur: 0.4, vol: 0.04 });
      break;
    case 'meta':
      melodia(ctx, destino, t0, [DO5, MI5, SOL5, DO6], 0.12, 0.6, 0.14);
      melodia(ctx, destino, t0, [DO5 / 2, MI5 / 2, SOL5 / 2, DO5], 0.12, 0.6, 0.03, 'square');
      break;
    case 'victoria':
      melodia(ctx, destino, t0, [SOL5, SOL5, SOL5], 0.12, 0.12, 0.13);
      for (const f of [DO6, MI6, SOL6]) tono(ctx, destino, { forma: 'triangle', desde: f, t0: t0 + 0.4, dur: 1.15, vol: 0.09, ataque: 0.01 });
      tono(ctx, destino, { forma: 'square', desde: DO5 / 2, t0: t0 + 0.4, dur: 1.1, vol: 0.03 });
      break;
    case 'finCarrera':
      melodia(ctx, destino, t0, [MI5, SOL5], 0.18, 0.55, 0.13);
      break;
    case 'crampones':
      // Los crampones al engancharse a la bota: dos clics metálicos y un tintineo.
      soplo(ctx, destino, { filtro: 'bandpass', desde: 3200, q: 4, t0, dur: 0.04, vol: 0.35 });
      tono(ctx, destino, { forma: 'square', desde: 2100 * v, t0, dur: 0.05, vol: 0.05, ataque: 0.001 });
      soplo(ctx, destino, { filtro: 'bandpass', desde: 3600, q: 4, t0: t0 + 0.12, dur: 0.04, vol: 0.35 });
      tono(ctx, destino, { forma: 'square', desde: 2300 * v, t0: t0 + 0.12, dur: 0.05, vol: 0.05, ataque: 0.001 });
      campana(ctx, destino, 2600 * v, t0 + 0.14, 0.28, 0.05);
      break;
    case 'pasoNieve':
      // Nieve que cruje bajo la bota y el pinchito de los crampones.
      soplo(ctx, destino, { filtro: 'bandpass', desde: 900 * v, hasta: 500 * v, q: 0.9, t0, dur: 0.1, vol: 0.2 * (0.5 + fuerza * 0.5), ataque: 0.01 });
      soplo(ctx, destino, { filtro: 'highpass', desde: 5000, t0, dur: 0.025, vol: 0.06 * (0.5 + fuerza * 0.5) });
      break;
    case 'graznido':
      // El chillido del águila: agudo, rasposo y bajando, con un eco más corto.
      tono(ctx, destino, { forma: 'sawtooth', desde: 2700 * v, hasta: 1500 * v, t0, dur: 0.32, vol: 0.05 * fuerza, ataque: 0.02 });
      tono(ctx, destino, { forma: 'triangle', desde: 2750 * v, hasta: 1600 * v, t0, dur: 0.32, vol: 0.08 * fuerza, ataque: 0.02 });
      tono(ctx, destino, { forma: 'triangle', desde: 2500 * v, hasta: 1700 * v, t0: t0 + 0.36, dur: 0.15, vol: 0.04 * fuerza, ataque: 0.01 });
      break;
    case 'rafaga':
      // Una ráfaga de viento: un soplido que crece, silba un poco y se va.
      soplo(ctx, destino, { filtro: 'bandpass', desde: 350, hasta: 900, q: 0.8, t0, dur: 2.5, vol: 0.32, ataque: 0.9 });
      soplo(ctx, destino, { filtro: 'bandpass', desde: 1800, hasta: 2600, q: 6, t0: t0 + 0.3, dur: 2, vol: 0.07, ataque: 0.7 });
      break;
    case 'puerta':
      // La puerta de la avioneta al cerrarse: un golpe hueco de chapa y el pestillo.
      soplo(ctx, destino, { filtro: 'lowpass', desde: 900, hasta: 160, t0, dur: 0.16, vol: 0.5 });
      tono(ctx, destino, { forma: 'triangle', desde: 190 * v, hasta: 120 * v, t0, dur: 0.14, vol: 0.25 });
      soplo(ctx, destino, { filtro: 'bandpass', desde: 3200, q: 4, t0: t0 + 0.13, dur: 0.05, vol: 0.18 });
      tono(ctx, destino, { forma: 'square', desde: 2100 * v, t0: t0 + 0.13, dur: 0.04, vol: 0.03, ataque: 0.001 });
      break;
    case 'ruedas':
      // Las ruedas al tocar la pista: un chirrido corto de goma y el golpe del tren.
      soplo(ctx, destino, { filtro: 'bandpass', desde: 2400, hasta: 1500, q: 7, t0, dur: 0.45, vol: 0.2, ataque: 0.01 });
      tono(ctx, destino, { forma: 'sawtooth', desde: 1150 * v, hasta: 800 * v, t0, dur: 0.35, vol: 0.025, ataque: 0.01 });
      soplo(ctx, destino, { filtro: 'lowpass', desde: 400, hasta: 90, t0, dur: 0.22, vol: 0.4 });
      break;
    case 'paracaidas':
      // El paracaídas al abrirse: la tela que sale con un siseo, el golpe de aire al llenarse y el aleteo.
      soplo(ctx, destino, { filtro: 'highpass', desde: 2500, hasta: 1200, t0, dur: 0.3, vol: 0.12, ataque: 0.05 });
      soplo(ctx, destino, { filtro: 'lowpass', desde: 700, hasta: 120, t0: t0 + 0.28, dur: 0.35, vol: 0.55, ataque: 0.008 });
      tono(ctx, destino, { forma: 'triangle', desde: 95 * v, hasta: 60 * v, t0: t0 + 0.28, dur: 0.25, vol: 0.2, ataque: 0.005 });
      for (let i = 0; i < 4; i++) soplo(ctx, destino, { filtro: 'bandpass', desde: 600, hasta: 400, q: 1.5, t0: t0 + 0.6 + i * 0.11, dur: 0.08, vol: 0.09 * (1 - i * 0.2), ataque: 0.005 });
      break;
    case 'tren':
      // El tren al salir o al llegar: la bocina (dos notas a la vez), el rumor de las ruedas y el traqueteo de las juntas.
      for (const f of [311 * v, 370 * v]) tono(ctx, destino, { forma: 'sawtooth', desde: f, t0, dur: 0.85, vol: 0.06, ataque: 0.04 });
      tono(ctx, destino, { forma: 'triangle', desde: 155 * v, t0, dur: 0.85, vol: 0.12, ataque: 0.04 });
      soplo(ctx, destino, { filtro: 'lowpass', desde: 260, hasta: 160, t0: t0 + 0.3, dur: 2.3, vol: 0.32, ataque: 0.6 });
      for (let i = 0; i < 4; i++) {
        const t = t0 + 0.9 + i * 0.42;
        for (const d of [0, 0.11]) soplo(ctx, destino, { filtro: 'bandpass', desde: 900, hasta: 500, q: 2, t0: t + d, dur: 0.05, vol: 0.16 * (1 - i * 0.15), ataque: 0.002 });
      }
      break;
    case 'portal':
      // El Portal al abrirse (decisión 050, diseño propio): el zumbido de motor del diafragma que
      // sube mientras las láminas se recogen (con sus chasquidos) y, a los 1,6 s, el golpe de la
      // energía: un soplido grave que crece y se va, con un retumbo debajo.
      tono(ctx, destino, { forma: 'sawtooth', desde: 70 * v, hasta: 140 * v, t0, dur: 1.6, vol: 0.05, ataque: 0.3 });
      soplo(ctx, destino, { filtro: 'bandpass', desde: 500, hasta: 1100, q: 3, t0, dur: 1.6, vol: 0.12, ataque: 0.4 });
      for (let i = 0; i < 6; i++) soplo(ctx, destino, { filtro: 'bandpass', desde: 2600, q: 5, t0: t0 + 0.15 + i * 0.24, dur: 0.04, vol: 0.14, ataque: 0.002 });
      soplo(ctx, destino, { filtro: 'lowpass', desde: 250, hasta: 2400, t0: t0 + 1.6, dur: 1.4, vol: 0.5, ataque: 0.12 });
      tono(ctx, destino, { forma: 'triangle', desde: 80 * v, hasta: 38 * v, t0: t0 + 1.6, dur: 1.2, vol: 0.3, ataque: 0.03 });
      break;
    case 'au':
      // «¡Au!» (decisión 057): una voz sin palabras, de dibujos animados, que pasa de «a» a «u».
      vozAu(ctx, destino, t0, 230 * v * voz);
      break;
    case 'oso':
      // El RUGIDO de un oso (decisiones 053 y 057): una garganta grave y rasposa que crece y se apaga.
      rugido(ctx, destino, t0, 95 * v, fuerza);
      break;
    case 'gallo': {
      // El «¡qui-qui-ri-quí!» de un gallo (decisión 059): tres sílabas cortas que suben y la última, larga y temblona.
      const notas: [number, number, number][] = [
        [880, 0, 0.1],
        [1040, 0.13, 0.1],
        [1240, 0.26, 0.12],
        [1480, 0.42, 0.55],
      ];
      for (const [f, d, dur] of notas) {
        const larga = dur > 0.3;
        tono(ctx, destino, { forma: 'sawtooth', desde: f * v, hasta: f * v * (larga ? 0.88 : 1.04), t0: t0 + d, dur, vol: 0.13 * fuerza, ataque: 0.01 });
        tono(ctx, destino, { forma: 'square', desde: f * v * 0.5, hasta: f * v * (larga ? 0.43 : 0.52), t0: t0 + d, dur, vol: 0.065 * fuerza, ataque: 0.01 });
      }
      soplo(ctx, destino, { filtro: 'bandpass', desde: 2400, hasta: 1800, q: 3, t0: t0 + 0.42, dur: 0.55, vol: 0.09 * fuerza, ataque: 0.03 });
      break;
    }
    case 'cuervo':
      // El «¡cra, cra!» de un cuervo (decisión 065): dos graznidos roncos y cortos, con la garganta áspera.
      for (const [d, f] of [[0, 560], [0.3, 500]] as const) {
        tono(ctx, destino, { forma: 'sawtooth', desde: f * v, hasta: f * v * 0.78, t0: t0 + d, dur: 0.22, vol: 0.12 * fuerza, ataque: 0.012 });
        tono(ctx, destino, { forma: 'square', desde: f * v * 0.5, hasta: f * v * 0.38, t0: t0 + d, dur: 0.22, vol: 0.07 * fuerza, ataque: 0.012 });
        soplo(ctx, destino, { filtro: 'bandpass', desde: 1400, hasta: 900, q: 2, t0: t0 + d, dur: 0.24, vol: 0.12 * fuerza, ataque: 0.01 });
      }
      break;
    case 'camello':
      // El bramido de un camello (decisión 079): grave, ronco y gorgoteante.
      bramido(ctx, destino, t0, 105 * v, fuerza);
      break;
    case 'mono':
      // Un macaco (decisión 144): tres chillidos que suben («¡uh, uh, AH!») y un chasquido de dientes al final.
      for (const [d, desde, hasta, dur, vol] of [[0, 520, 700, 0.11, 0.2], [0.16, 600, 860, 0.11, 0.24], [0.33, 900, 1750, 0.2, 0.3]] as const) {
        tono(ctx, destino, { forma: 'sawtooth', desde: desde * v, hasta: hasta * v, t0: t0 + d, dur, vol: vol * 0.5 * fuerza, ataque: 0.015 });
        tono(ctx, destino, { forma: 'triangle', desde: desde * v, hasta: hasta * v, t0: t0 + d, dur, vol: vol * fuerza, ataque: 0.015 });
        soplo(ctx, destino, { filtro: 'bandpass', desde: desde * 2.4 * v, hasta: hasta * 2.4 * v, q: 2.5, t0: t0 + d, dur, vol: 0.2 * fuerza, ataque: 0.01 });
      }
      for (const d of [0.58, 0.65]) soplo(ctx, destino, { filtro: 'highpass', desde: 3200, hasta: 2400, q: 0.8, t0: t0 + d, dur: 0.04, vol: 0.22 * fuerza, ataque: 0.002 });
      break;
    case 'llama':
      // Una llama (decisión 145): el zumbido nasal con la boca cerrada («mmmh», que sube y baja) y un balido corto y tembloroso.
      tono(ctx, destino, { forma: 'sawtooth', desde: 190 * v, hasta: 240 * v, t0, dur: 0.3, vol: 0.09 * fuerza, ataque: 0.06 });
      tono(ctx, destino, { forma: 'sawtooth', desde: 240 * v, hasta: 200 * v, t0: t0 + 0.3, dur: 0.25, vol: 0.09 * fuerza, ataque: 0.02 });
      tono(ctx, destino, { forma: 'triangle', desde: 190 * v, hasta: 200 * v, t0, dur: 0.55, vol: 0.22 * fuerza, ataque: 0.06 });
      for (let i = 0; i < 4; i++) {
        const d = 0.62 + i * 0.09;
        tono(ctx, destino, { forma: 'sawtooth', desde: (420 - i * 25) * v, hasta: (380 - i * 25) * v, t0: t0 + d, dur: 0.09, vol: 0.1 * fuerza, ataque: 0.01 });
        tono(ctx, destino, { forma: 'triangle', desde: (420 - i * 25) * v, hasta: (380 - i * 25) * v, t0: t0 + d, dur: 0.09, vol: 0.2 * fuerza, ataque: 0.01 });
      }
      soplo(ctx, destino, { filtro: 'bandpass', desde: 1100 * v, hasta: 900 * v, q: 3, t0: t0 + 0.62, dur: 0.36, vol: 0.12 * fuerza, ataque: 0.02 });
      break;
    case 'zorro':
      // Un zorro (decisión 146): tres ladridos cortos y roncos que suben («¡kek, kek, KEK!»), con su soplo de garganta.
      for (const [d, f, vol] of [[0, 820, 0.18], [0.2, 900, 0.22], [0.42, 1050, 0.28]] as const) {
        tono(ctx, destino, { forma: 'sawtooth', desde: f * v, hasta: f * 0.62 * v, t0: t0 + d, dur: 0.12, vol: vol * 0.5 * fuerza, ataque: 0.008 });
        tono(ctx, destino, { forma: 'square', desde: f * 0.5 * v, hasta: f * 0.33 * v, t0: t0 + d, dur: 0.1, vol: vol * 0.3 * fuerza, ataque: 0.008 });
        soplo(ctx, destino, { filtro: 'bandpass', desde: 2200 * v, hasta: 1400 * v, q: 2, t0: t0 + d, dur: 0.1, vol: 0.22 * fuerza, ataque: 0.005 });
      }
      break;
    case 'brinco':
      // El salto del zorro (decisión 146): el roce de las patas en la nieve y el silbido del aire al volar.
      soplo(ctx, destino, { filtro: 'lowpass', desde: 900, hasta: 500, q: 0.7, t0, dur: 0.08, vol: 0.35 * fuerza, ataque: 0.004 });
      soplo(ctx, destino, { filtro: 'bandpass', desde: 700, hasta: 2600, q: 1.2, t0: t0 + 0.06, dur: 0.34, vol: 0.3 * fuerza, ataque: 0.08 });
      break;
    case 'pavo':
      // El grito del pavo real (decisión 152): un «¡mi-áu!» nasal que sube y cae, dos veces, y el temblor de las plumas al abrirse.
      for (const [d, f] of [[0, 1], [0.42, 0.85]] as const) {
        tono(ctx, destino, { forma: 'sawtooth', desde: 620 * v, hasta: 1050 * v, t0: t0 + d, dur: 0.14, vol: 0.12 * f * fuerza, ataque: 0.03 });
        tono(ctx, destino, { forma: 'sawtooth', desde: 1050 * v, hasta: 560 * v, t0: t0 + d + 0.12, dur: 0.24, vol: 0.13 * f * fuerza, ataque: 0.01 });
      }
      for (let k = 0; k < 7; k++) soplo(ctx, destino, { filtro: 'highpass', desde: 3600, q: 0.8, t0: t0 + 0.1 + k * 0.09, dur: 0.06, vol: 0.09 * fuerza, ataque: 0.008 });
      break;
    case 'cobra':
      // La cobra gigante (decisión 152): el siseo largo que crece y se corta, y un golpe grave al abrir la capucha.
      tono(ctx, destino, { forma: 'sine', desde: 118 * v, hasta: 58 * v, t0, dur: 0.4, vol: 0.4 * fuerza, ataque: 0.01 });
      soplo(ctx, destino, { filtro: 'highpass', desde: 2600 * v, hasta: 4800 * v, q: 0.9, t0: t0 + 0.1, dur: 1.35, vol: 0.42 * fuerza, ataque: 0.5 });
      soplo(ctx, destino, { filtro: 'bandpass', desde: 900 * v, hasta: 1500 * v, q: 1.4, t0: t0 + 0.1, dur: 1.1, vol: 0.2 * fuerza, ataque: 0.35 });
      break;
    case 'jaguar':
      // El jaguar (decisión 153): su «sierra», un gruñido ronco y grave a golpes de aire, hacia dentro y hacia fuera.
      for (const [d, f] of [[0, 1], [0.26, 0.8], [0.5, 1], [0.74, 0.7]] as const) {
        tono(ctx, destino, { forma: 'sawtooth', desde: 96 * v * f, hasta: 62 * v, t0: t0 + d, dur: 0.2, vol: 0.3 * f * fuerza, ataque: 0.03 });
        soplo(ctx, destino, { filtro: 'bandpass', desde: 420 * v, hasta: 240 * v, q: 1.6, t0: t0 + d, dur: 0.2, vol: 0.34 * f * fuerza, ataque: 0.03 });
      }
      break;
    case 'alebrije':
      // El alebrije gigante (decisión 153): un rugido con canto de pájaro encima (es varios animales a la vez) y el aletazo.
      tono(ctx, destino, { forma: 'sawtooth', desde: 150 * v, hasta: 74 * v, t0, dur: 0.95, vol: 0.32 * fuerza, ataque: 0.06 });
      soplo(ctx, destino, { filtro: 'bandpass', desde: 700 * v, hasta: 300 * v, q: 1.1, t0, dur: 0.95, vol: 0.34 * fuerza, ataque: 0.08 });
      for (const [d, a, b] of [[0.1, 900, 1500], [0.36, 1500, 1100], [0.62, 1050, 620]] as const) tono(ctx, destino, { forma: 'triangle', desde: a * v, hasta: b * v, t0: t0 + d, dur: 0.24, vol: 0.13 * fuerza, ataque: 0.03 });
      for (const d of [0.7, 1.02]) soplo(ctx, destino, { filtro: 'lowpass', desde: 700, hasta: 180, q: 0.7, t0: t0 + d, dur: 0.26, vol: 0.4 * fuerza, ataque: 0.05 });
      break;
    case 'racha':
      // Una racha de viento en la ciudad (decisión 152): un segundo de silbido que sube (el aviso) y, luego, el soplido que empuja.
      soplo(ctx, destino, { filtro: 'bandpass', desde: 1200, hasta: 2700, q: 7, t0, dur: 1.15, vol: 0.2 * fuerza, ataque: 0.5 });
      for (const d of [0.2, 0.45, 0.68, 0.86]) soplo(ctx, destino, { filtro: 'bandpass', desde: 1500, hasta: 900, q: 1.4, t0: t0 + d, dur: 0.07, vol: 0.13 * fuerza, ataque: 0.01 });
      soplo(ctx, destino, { filtro: 'bandpass', desde: 420, hasta: 950, q: 0.7, t0: t0 + 0.95, dur: 2.2, vol: 0.42 * fuerza, ataque: 0.35 });
      break;
    case 'panda':
      // Un panda (decisión 151): el bambú que cruje entre los dientes, tres veces, y un gruñidito nasal.
      for (const d of [0, 0.13, 0.27]) soplo(ctx, destino, { filtro: 'bandpass', desde: 2600 * v, hasta: 1500 * v, q: 3, t0: t0 + d, dur: 0.06, vol: 0.3 * fuerza, ataque: 0.003 });
      tono(ctx, destino, { forma: 'sawtooth', desde: 210 * v, hasta: 165 * v, t0: t0 + 0.34, dur: 0.22, vol: 0.14 * fuerza, ataque: 0.03 });
      break;
    case 'rueda':
      // Un panda que rueda (decisión 151): el retumbar de algo gordo por el suelo de piedra, a golpes, que se va apagando.
      for (let k = 0; k < 6; k++) {
        tono(ctx, destino, { forma: 'sine', desde: (105 - k * 5) * v, hasta: 62 * v, t0: t0 + k * 0.165, dur: 0.15, vol: (0.42 - k * 0.05) * fuerza, ataque: 0.01 });
        soplo(ctx, destino, { filtro: 'lowpass', desde: 520, hasta: 260, q: 0.7, t0: t0 + k * 0.165, dur: 0.14, vol: (0.36 - k * 0.045) * fuerza, ataque: 0.02 });
      }
      break;
    case 'dragon':
      // El dragón (decisión 151): un rugido hondo que sube y baja, con su aire, y un gong detrás.
      tono(ctx, destino, { forma: 'sawtooth', desde: 82 * v, hasta: 132 * v, t0, dur: 0.5, vol: 0.26 * fuerza, ataque: 0.12 });
      tono(ctx, destino, { forma: 'sawtooth', desde: 132 * v, hasta: 66 * v, t0: t0 + 0.45, dur: 0.75, vol: 0.26 * fuerza, ataque: 0.04 });
      soplo(ctx, destino, { filtro: 'bandpass', desde: 420 * v, hasta: 900 * v, q: 0.9, t0, dur: 1.1, vol: 0.34 * fuerza, ataque: 0.2 });
      for (const [q, vol] of [[1, 0.16], [2.4, 0.07], [3.9, 0.04]] as const) tono(ctx, destino, { forma: 'sine', desde: 146 * q, hasta: 143 * q, t0: t0 + 0.08, dur: 1.35, vol: vol * fuerza, ataque: 0.01 });
      break;
    case 'buho':
      // Un búho (decisión 150): «uh… uhú», hondo y redondo, con su aire: una nota corta y otra larga que baja.
      for (const [d, dur, f, hasta] of [[0, 0.16, 392, 380], [0.3, 0.14, 392, 384], [0.46, 0.42, 410, 330]] as const) {
        tono(ctx, destino, { forma: 'sine', desde: f * v, hasta: hasta * v, t0: t0 + d, dur, vol: 0.42 * fuerza, ataque: 0.04 });
        tono(ctx, destino, { forma: 'triangle', desde: f * v, hasta: hasta * v, t0: t0 + d, dur, vol: 0.12 * fuerza, ataque: 0.05 });
        soplo(ctx, destino, { filtro: 'bandpass', desde: 620 * v, hasta: 480 * v, q: 2, t0: t0 + d, dur, vol: 0.07 * fuerza, ataque: 0.04 });
      }
      break;
    case 'picado':
      // El picado de un búho (decisión 150): casi no se oye, solo el aire en las plumas, cada vez más cerca.
      soplo(ctx, destino, { filtro: 'bandpass', desde: 420, hasta: 1500, q: 0.8, t0, dur: 0.55, vol: 0.34 * fuerza, ataque: 0.4 });
      break;
    case 'escupitajo':
      // El escupitajo de la llama (decisión 145): un «¡ptú!» (los labios y el soplo) y, al rato, el «chof» al caer.
      tono(ctx, destino, { forma: 'square', desde: 180 * v, hasta: 90 * v, t0, dur: 0.03, vol: 0.2 * fuerza, ataque: 0.002 });
      soplo(ctx, destino, { filtro: 'highpass', desde: 2600 * v, hasta: 1500 * v, q: 0.9, t0: t0 + 0.02, dur: 0.12, vol: 0.4 * fuerza, ataque: 0.004 });
      soplo(ctx, destino, { filtro: 'bandpass', desde: 900 * v, hasta: 260 * v, q: 1.4, t0: t0 + 0.24, dur: 0.13, vol: 0.35 * fuerza, ataque: 0.005 });
      break;
    case 'canguro':
      // Un canguro (decisión 140): el golpe sordo de las patas contra el suelo, dos veces, y un «¡chj, chj!» ronco, como una tos seca.
      for (const d of [0, 0.16]) {
        tono(ctx, destino, { forma: 'sine', desde: 120 * v, hasta: 48, t0: t0 + d, dur: 0.13, vol: 0.38 * fuerza, ataque: 0.004 });
        soplo(ctx, destino, { filtro: 'lowpass', desde: 420, hasta: 140, q: 0.8, t0: t0 + d, dur: 0.09, vol: 0.3 * fuerza, ataque: 0.004 });
      }
      for (const d of [0.34, 0.54]) {
        soplo(ctx, destino, { filtro: 'bandpass', desde: 1500 * v, hasta: 760 * v, q: 1.6, t0: t0 + d, dur: 0.15, vol: 0.42 * fuerza, ataque: 0.012 });
        tono(ctx, destino, { forma: 'sawtooth', desde: 170 * v, hasta: 110 * v, t0: t0 + d, dur: 0.12, vol: 0.09 * fuerza, ataque: 0.01 });
      }
      break;
    case 'tucan':
      // El «¡crroc, crroc, crroc!» de un tucán (decisión 130): como una rana, tres golpes secos y huecos, con el chasquido del pico delante.
      for (const [i, f] of [430, 470, 400].entries()) {
        const t = t0 + i * 0.22;
        soplo(ctx, destino, { filtro: 'bandpass', desde: 2600, hasta: 1800, q: 4, t0: t, dur: 0.03, vol: 0.22 * fuerza, ataque: 0.002 });
        for (let k = 0; k < 4; k++) {
          const alto = f * v * (1 - k * 0.05);
          tono(ctx, destino, { forma: 'square', desde: alto, hasta: alto * 0.8, t0: t + 0.02 + k * 0.032, dur: 0.04, vol: 0.07 * fuerza, ataque: 0.004 });
          tono(ctx, destino, { forma: 'triangle', desde: alto * 1.5, hasta: alto * 1.2, t0: t + 0.02 + k * 0.032, dur: 0.04, vol: 0.1 * fuerza, ataque: 0.004 });
        }
      }
      break;
    case 'grulla':
      // El «¡krruuu, krruu!» de una grulla (decisión 128): un trompeteo alto y hueco que redobla (golpes de garganta muy seguidos), dos veces.
      for (const [d, f, golpes] of [[0, 640, 10], [0.56, 580, 8]] as const) {
        for (let k = 0; k < golpes; k++) {
          const t = t0 + d + k * 0.045;
          const alto = f * v * (1 + 0.14 * Math.sin((k / (golpes - 1)) * Math.PI));
          tono(ctx, destino, { forma: 'sawtooth', desde: alto, hasta: alto * 0.94, t0: t, dur: 0.06, vol: 0.085 * fuerza, ataque: 0.008 });
          tono(ctx, destino, { forma: 'triangle', desde: alto * 2, hasta: alto * 1.9, t0: t, dur: 0.06, vol: 0.06 * fuerza, ataque: 0.008 });
        }
        soplo(ctx, destino, { filtro: 'bandpass', desde: 1500, hasta: 1200, q: 3, t0: t0 + d, dur: golpes * 0.045, vol: 0.06 * fuerza, ataque: 0.02 });
      }
      break;
    case 'aullido':
      // El lobo compañero huele un fragmento (decisión 094): «auuuuuu».
      aullido(ctx, destino, t0, 520 * v, fuerza);
      break;
    case 'ladrido':
      // El lobo compañero llega a tu lado (decisión 094): «¡guau, guau!», dos ladridos cortos y roncos.
      for (const d of [0, 0.22]) {
        tono(ctx, destino, { forma: 'sawtooth', desde: 420 * v, hasta: 260 * v, t0: t0 + d, dur: 0.13, vol: 0.12 * fuerza, ataque: 0.006 });
        tono(ctx, destino, { forma: 'triangle', desde: 210 * v, hasta: 140 * v, t0: t0 + d, dur: 0.13, vol: 0.14 * fuerza, ataque: 0.006 });
        soplo(ctx, destino, { filtro: 'bandpass', desde: 1200, hasta: 700, q: 2, t0: t0 + d, dur: 0.12, vol: 0.14 * fuerza, ataque: 0.004 });
      }
      break;
    case 'crujido':
      // Un bloque que se agrieta al pisarlo (decisión 141): chasquidos secos de piedra, cada vez más seguidos, y un temblor grave.
      for (const [i, d] of [0, 0.15, 0.27, 0.37, 0.45, 0.51].entries()) soplo(ctx, destino, { filtro: 'bandpass', desde: 1500 + (i % 3) * 420, hasta: 600, q: 2.2, t0: t0 + d, dur: 0.06, vol: (0.95 + i * 0.1) * fuerza, ataque: 0.002 });
      soplo(ctx, destino, { filtro: 'lowpass', desde: 220, hasta: 130, q: 1, t0, dur: 0.62, vol: 0.8 * fuerza, ataque: 0.08 });
      break;
    case 'derrumbe':
      // El bloque que se cae (decisión 141): el golpe hondo al soltarse y los trozos, rodando hacia abajo.
      tono(ctx, destino, { forma: 'sine', desde: 110 * v, hasta: 42, t0, dur: 0.32, vol: 0.34 * fuerza, ataque: 0.004 });
      soplo(ctx, destino, { filtro: 'lowpass', desde: 900, hasta: 140, q: 0.8, t0, dur: 0.8, vol: 0.5 * fuerza, ataque: 0.01 });
      for (const [i, d] of [0.14, 0.3, 0.43, 0.62, 0.8].entries()) soplo(ctx, destino, { filtro: 'bandpass', desde: 900 - i * 110, hasta: 320, q: 1.6, t0: t0 + d, dur: 0.1, vol: (0.36 - i * 0.05) * fuerza, ataque: 0.003 });
      break;
    case 'bestia':
      // El animal grande (decisión 141): un rugido muy grave que crece y tiembla, con su soplido.
      for (const f of [62, 93]) tono(ctx, destino, { forma: 'sawtooth', desde: f * v, hasta: f * v * 0.72, t0, dur: 1.1, vol: 0.24 * fuerza, ataque: 0.18 });
      for (let k = 0; k < 9; k++) soplo(ctx, destino, { filtro: 'bandpass', desde: 420 - k * 18, hasta: 260, q: 1.4, t0: t0 + 0.08 + k * 0.105, dur: 0.1, vol: (0.4 + 0.36 * Math.sin((k / 8) * Math.PI)) * fuerza, ataque: 0.02 });
      break;
    case 'roer':
      // El lobo se come el hueso (decisión 137): «ñac, ñac», mordiscos secos con su crujido.
      for (const [i, d] of [0, 0.24, 0.46, 0.74, 0.96, 1.2].entries()) {
        soplo(ctx, destino, { filtro: 'bandpass', desde: 2100 + (i % 3) * 350, hasta: 900, q: 1.5, t0: t0 + d, dur: 0.07, vol: 0.5 * fuerza, ataque: 0.002 });
        tono(ctx, destino, { forma: 'triangle', desde: (190 + (i % 2) * 40) * v, hasta: 90 * v, t0: t0 + d, dur: 0.08, vol: 0.22 * fuerza, ataque: 0.003 });
      }
      break;
    case 'gato':
      // «¡Miau, miau!» (decisión 078): dos maullidos, el segundo algo más grave y más largo.
      maullido(ctx, destino, t0, 560 * v, 0.5, fuerza);
      maullido(ctx, destino, t0 + 0.62, 500 * v, 0.6, fuerza);
      break;
    case 'rata':
      // El «¡ñiic, ñiic!» de una rata (decisión 073): dos chillidos agudos y nasales que suben y caen, con un roce.
      for (const [d, f] of [[0, 2300], [0.2, 2600]] as const) {
        tono(ctx, destino, { forma: 'square', desde: f * v * 0.9, hasta: f * v * 1.15, t0: t0 + d, dur: 0.06, vol: 0.11 * fuerza, ataque: 0.004 });
        tono(ctx, destino, { forma: 'triangle', desde: f * v * 1.15, hasta: f * v * 0.85, t0: t0 + d + 0.06, dur: 0.09, vol: 0.18 * fuerza, ataque: 0.004 });
      }
      soplo(ctx, destino, { filtro: 'bandpass', desde: 3200, hasta: 2600, q: 4, t0, dur: 0.4, vol: 0.06 * fuerza, ataque: 0.01 });
      break;
    case 'murcielago':
      // El chillido de un murciélago (o un rat penat, decisión 057): tres chirridos agudos y rápidos que bajan.
      for (let i = 0; i < 3; i++) {
        const f = (6200 - i * 600) * v;
        tono(ctx, destino, { forma: 'triangle', desde: f, hasta: f * 0.72, t0: t0 + i * 0.075, dur: 0.05, vol: 0.18 * fuerza, ataque: 0.003 });
      }
      soplo(ctx, destino, { filtro: 'highpass', desde: 5000, t0, dur: 0.22, vol: 0.05 * fuerza, ataque: 0.01 });
      break;
    case 'estrella':
      // Una estrella de cima: un arpegio de campanitas que sube, con un brillo agudo.
      [MI6, SOL6, DO6 * 2].forEach((f, i) => campana(ctx, destino, f * v, t0 + i * 0.07, 0.45, 0.09));
      soplo(ctx, destino, { filtro: 'highpass', desde: 6000, t0, dur: 0.25, vol: 0.04, ataque: 0.01 });
      break;
    case 'gota': {
      // Gota de agua en la cueva y su eco.
      const f = 1500 * v;
      tono(ctx, destino, { desde: f, hasta: f / 3, t0, dur: 0.07, vol: 0.12 * fuerza, ataque: 0.001 });
      tono(ctx, destino, { desde: f, hasta: f / 3, t0: t0 + 0.17, dur: 0.07, vol: 0.035 * fuerza, ataque: 0.001 });
      break;
    }
  }
}

/**
 * El motor de la avioneta (idea I9): un zumbido grave (dos dientes de sierra
 * casi iguales que «baten») con el golpeteo de la helice y un soplido de aire.
 * `potencia` (0-1) sube el tono, el volumen y el golpeteo; con 0 se calla.
 */
export function crearMotor(ctx: Contexto, destino: AudioNode): { potencia(p: number, t: number): void; parar(t: number): void } {
  const salida = ctx.createGain();
  salida.gain.value = 0;
  salida.connect(destino);
  const filtro = ctx.createBiquadFilter();
  filtro.type = 'lowpass';
  filtro.frequency.value = 500;
  filtro.Q.value = 0.7;
  // El golpeteo de la helice: el volumen sube y baja deprisa (dos palas por vuelta).
  const golpe = ctx.createGain();
  golpe.gain.value = 0.7;
  const helice = ctx.createOscillator();
  helice.type = 'sine';
  helice.frequency.value = 18;
  const cuanto = ctx.createGain();
  cuanto.gain.value = 0.3;
  helice.connect(cuanto).connect(golpe.gain);
  filtro.connect(golpe).connect(salida);
  const a = ctx.createOscillator();
  const b = ctx.createOscillator();
  a.type = b.type = 'sawtooth';
  a.frequency.value = 70;
  b.frequency.value = 71.3;
  const mezcla = ctx.createGain();
  mezcla.gain.value = 0.22;
  a.connect(mezcla);
  b.connect(mezcla);
  mezcla.connect(filtro);
  // El aire que mueve la helice.
  const aire = ctx.createBufferSource();
  aire.buffer = ruidoBlanco(ctx);
  aire.loop = true;
  const filtroAire = ctx.createBiquadFilter();
  filtroAire.type = 'bandpass';
  filtroAire.frequency.value = 700;
  filtroAire.Q.value = 0.6;
  const volAire = ctx.createGain();
  volAire.gain.value = 0.05;
  aire.connect(filtroAire).connect(volAire).connect(golpe);
  const fuentes = [a, b, helice, aire];
  for (const f of fuentes) f.start();
  return {
    potencia(p, t) {
      const x = Math.min(Math.max(p, 0), 1);
      a.frequency.setTargetAtTime(62 + 70 * x, t, 0.25);
      b.frequency.setTargetAtTime(63.1 + 71 * x, t, 0.25);
      helice.frequency.setTargetAtTime(12 + 34 * x, t, 0.25);
      filtro.frequency.setTargetAtTime(380 + 900 * x, t, 0.25);
      volAire.gain.setTargetAtTime(0.03 + 0.12 * x, t, 0.25);
      salida.gain.setTargetAtTime(x > 0 ? 0.25 + 0.45 * x : 0, t, 0.2);
    },
    parar(t) {
      salida.gain.setTargetAtTime(0, t, 0.08);
      for (const f of fuentes) f.stop(t + 0.6);
    },
  };
}

/**
 * Fondo de la cueva: un rumor grave que «respira» (ruido marrón filtrado).
 * Devuelve cómo pararlo y su filtro: en la grieta se abre (suena más aire).
 */
export function crearAmbienteCueva(ctx: Contexto, destino: AudioNode): { parar(): void; filtro: BiquadFilterNode } {
  const segundos = 4;
  const b = ctx.createBuffer(1, ctx.sampleRate * segundos, ctx.sampleRate);
  const d = b.getChannelData(0);
  const blanco = ruidoBlanco(ctx).getChannelData(0);
  let ultimo = 0;
  for (let i = 0; i < d.length; i++) {
    // Ruido marrón: cada muestra se acerca un poco a la anterior (más grave).
    ultimo = (ultimo + 0.02 * blanco[i % blanco.length]!) / 1.02;
    d[i] = ultimo * 3.5;
  }
  // Que el final empalme sin chasquido: los últimos 0,2 s se funden con los
  // primeros, y la vuelta salta justo a donde acaba esa fusión (loopStart).
  const cruce = Math.floor(ctx.sampleRate * 0.2);
  for (let i = 0; i < cruce; i++) {
    const a = i / cruce;
    d[d.length - cruce + i] = d[d.length - cruce + i]! * (1 - a) + d[i]! * a;
  }
  const fuente = ctx.createBufferSource();
  fuente.buffer = b;
  fuente.loop = true;
  fuente.loopStart = cruce / ctx.sampleRate;
  fuente.loopEnd = segundos;
  const filtro = ctx.createBiquadFilter();
  filtro.type = 'lowpass';
  filtro.frequency.value = 220;
  const volumen = ctx.createGain();
  volumen.gain.value = 0.5;
  // Respiración lenta: el volumen sube y baja cada ~14 s.
  const respiro = ctx.createOscillator();
  respiro.frequency.value = 0.07;
  const cuanto = ctx.createGain();
  cuanto.gain.value = 0.18;
  respiro.connect(cuanto).connect(volumen.gain);
  fuente.connect(filtro).connect(volumen).connect(destino);
  fuente.start();
  respiro.start();
  return {
    parar() {
      fuente.stop();
      respiro.stop();
    },
    filtro,
  };
}
