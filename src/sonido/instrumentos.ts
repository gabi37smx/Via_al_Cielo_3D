/*
 * Los INSTRUMENTOS de la música (decisión 057): todos sintetizados con Web
 * Audio en el momento, como los efectos (sin archivos que descargar ni que
 * acreditar). Cada uno, una receta corta de osciladores, filtros y
 * envolventes que recuerda al de verdad:
 *
 * - marimba: un seno y su armónico agudo que se apagan rápido (madera).
 * - arpa / guitarra / pulso: cuerda pulsada (diente de sierra con un filtro
 *   que se cierra deprisa); la guitarra, más brillante y rasgada.
 * - flauta: seno con vibrato y un soplo de aire.
 * - dolçaina: lengüeta doble, nasal (cuadrada por un filtro estrecho) con vibrato.
 * - organillo: tubos (cuadrada y su octava) con un temblor rápido.
 * - acordeón: dos lengüetas un poco desafinadas entre sí (el «musette»).
 * - bajo: triángulo con ataque suave.
 * - tabal: el tambor valenciano (golpe grave y la piel).
 * - la batería (más actual): bombo, caja, palmas y charles; el bajo
 *   sintetizado (con el filtro que se abre y se cierra) y el «pluck»
 *   (una cuerda sintética corta, para los acordes a contratiempo).
 *
 * `programarCancion` pone en el AudioContext las notas de una ventana de
 * tiempo (la canción vuelve a empezar al acabar): sirve para el juego (poco
 * a poco, un trozo por delante) y para grabarla entera (herramientas/sonidos.mjs).
 */
import { duracionCancion, frecuencia, type Cancion, type Instrumento } from './musica.ts';

type Contexto = BaseAudioContext;

/** Una envolvente: sube en `ataque`, se queda en `sostener` (fracción) y se apaga al acabar la nota, con `cola`. */
function envolvente(ctx: Contexto, destino: AudioNode, t0: number, dur: number, vol: number, ataque: number, cola: number, sostener = 1): GainNode {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + ataque);
  g.gain.setTargetAtTime(vol * sostener, t0 + ataque, Math.max(dur * 0.3, 0.01));
  g.gain.setTargetAtTime(0.0001, t0 + dur, cola / 4);
  g.connect(destino);
  return g;
}

function oscilador(ctx: Contexto, tipo: OscillatorType, f: number, t0: number, fin: number, destino: AudioNode, desafinar = 0): OscillatorNode {
  const o = ctx.createOscillator();
  o.type = tipo;
  o.frequency.value = f;
  o.detune.value = desafinar;
  o.connect(destino);
  o.start(t0);
  o.stop(fin);
  return o;
}

/** Un vibrato (o un temblor) en la frecuencia de `o`: `velocidad` Hz y `cents` de profundidad. */
function vibrato(ctx: Contexto, o: OscillatorNode, t0: number, fin: number, velocidad: number, cents: number, retraso = 0) {
  const lfo = ctx.createOscillator();
  lfo.frequency.value = velocidad;
  const cuanto = ctx.createGain();
  cuanto.gain.setValueAtTime(0, t0);
  cuanto.gain.linearRampToValueAtTime(cents, t0 + retraso + 0.05);
  lfo.connect(cuanto).connect(o.detune);
  lfo.start(t0);
  lfo.stop(fin);
}

/** Un ruido corto filtrado (el aire de la flauta, la piel del tabal). */
const ruidos = new WeakMap<Contexto, AudioBuffer>();
function ruido(ctx: Contexto, destino: AudioNode, tipo: BiquadFilterType, f: number, q: number, t0: number, dur: number, vol: number) {
  let b = ruidos.get(ctx);
  if (!b) {
    b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = b.getChannelData(0);
    let s = 54321;
    for (let i = 0; i < d.length; i++) {
      s = (s * 1103515245 + 12345) >>> 0;
      d[i] = (s / 0xffffffff) * 2 - 1;
    }
    ruidos.set(ctx, b);
  }
  const fuente = ctx.createBufferSource();
  fuente.buffer = b;
  fuente.loop = true;
  const filtro = ctx.createBiquadFilter();
  filtro.type = tipo;
  filtro.frequency.value = f;
  filtro.Q.value = q;
  fuente.connect(filtro).connect(envolvente(ctx, destino, t0, dur, vol, 0.004, dur));
  fuente.start(t0);
  fuente.stop(t0 + dur * 2 + 0.05);
}

/** Toca una nota de `instrumento` (MIDI `midi`) en `t0`, `dur` s, con volumen `vol` (0-1). */
export function tocarNota(ctx: Contexto, destino: AudioNode, instrumento: Instrumento, midi: number, t0: number, dur: number, vol: number) {
  const f = frecuencia(midi);
  switch (instrumento) {
    case 'marimba': {
      const fin = t0 + 1.2;
      const e = envolvente(ctx, destino, t0, 0.05, vol * 0.5, 0.003, 1.1, 0.6);
      oscilador(ctx, 'sine', f, t0, fin, e);
      const brillo = envolvente(ctx, destino, t0, 0.02, vol * 0.12, 0.002, 0.15, 0.3);
      oscilador(ctx, 'sine', f * 3.9, t0, t0 + 0.3, brillo);
      break;
    }
    case 'arpa':
    case 'guitarra':
    case 'pulso': {
      const brillante = instrumento === 'guitarra';
      const fin = t0 + Math.max(dur, 0.2) + 0.8;
      const filtro = ctx.createBiquadFilter();
      filtro.type = 'lowpass';
      filtro.Q.value = brillante ? 2 : 0.8;
      filtro.frequency.setValueAtTime(f * (brillante ? 10 : 7), t0);
      filtro.frequency.exponentialRampToValueAtTime(f * 1.6, t0 + 0.35);
      filtro.connect(envolvente(ctx, destino, t0, Math.max(dur, 0.15), vol * (brillante ? 0.3 : 0.38), 0.003, 0.7, 0.35));
      oscilador(ctx, 'sawtooth', f, t0, fin, filtro);
      if (instrumento === 'arpa') oscilador(ctx, 'triangle', f * 2, t0, fin, filtro);
      break;
    }
    case 'flauta': {
      const fin = t0 + dur + 0.3;
      const e = envolvente(ctx, destino, t0, dur, vol * 0.42, 0.06, 0.15, 0.85);
      const o = oscilador(ctx, 'sine', f, t0, fin, e);
      vibrato(ctx, o, t0, fin, 5.5, 14, 0.15);
      oscilador(ctx, 'triangle', f * 2, t0, fin, envolvente(ctx, destino, t0, dur, vol * 0.05, 0.08, 0.15));
      ruido(ctx, destino, 'bandpass', f * 2, 2, t0, 0.12, vol * 0.08);
      break;
    }
    case 'dolcaina': {
      // La dolçaina: una lengüeta doble, nasal y chillona (cuadrada por un filtro estrecho, alto).
      const fin = t0 + dur + 0.2;
      const filtro = ctx.createBiquadFilter();
      filtro.type = 'bandpass';
      filtro.frequency.value = Math.min(f * 3, 3200);
      filtro.Q.value = 1.6;
      filtro.connect(envolvente(ctx, destino, t0, dur, vol * 0.6, 0.02, 0.08, 0.9));
      const o = oscilador(ctx, 'square', f, t0, fin, filtro);
      vibrato(ctx, o, t0, fin, 6, 18, 0.12);
      const o2 = oscilador(ctx, 'sawtooth', f, t0, fin, filtro, 6);
      vibrato(ctx, o2, t0, fin, 6, 18, 0.12);
      break;
    }
    case 'organillo': {
      // El organillo de Madrid: tubos con un temblor rápido (el fuelle de la manivela).
      const fin = t0 + dur + 0.15;
      const filtro = ctx.createBiquadFilter();
      filtro.type = 'lowpass';
      filtro.frequency.value = 2600;
      filtro.connect(envolvente(ctx, destino, t0, dur, vol * 0.22, 0.012, 0.06, 0.95));
      for (const [tipo, m, d] of [
        ['square', 1, 0],
        ['square', 2, 4],
        ['triangle', 0.5, -3],
      ] as const) {
        const o = oscilador(ctx, tipo, f * m, t0, fin, filtro, d);
        vibrato(ctx, o, t0, fin, 7.5, 9);
      }
      break;
    }
    case 'acordeon': {
      // El acordeón del musette: dos lengüetas desafinadas entre sí (el batido) y un poco de fuelle.
      const fin = t0 + dur + 0.2;
      const filtro = ctx.createBiquadFilter();
      filtro.type = 'lowpass';
      filtro.frequency.value = Math.min(f * 6, 3400);
      filtro.connect(envolvente(ctx, destino, t0, dur, vol * 0.24, 0.03, 0.1, 0.9));
      for (const d of [-9, 9]) oscilador(ctx, 'sawtooth', f, t0, fin, filtro, d);
      oscilador(ctx, 'square', f * 2, t0, fin, filtro, 3);
      break;
    }
    case 'bajo': {
      const fin = t0 + dur + 0.3;
      const e = envolvente(ctx, destino, t0, dur, vol * 0.6, 0.02, 0.2, 0.7);
      oscilador(ctx, 'triangle', f, t0, fin, e);
      oscilador(ctx, 'sine', f * 2, t0, fin, envolvente(ctx, destino, t0, dur, vol * 0.15, 0.02, 0.2, 0.5));
      break;
    }
    case 'bajoSinte': {
      // Bajo de sintetizador: diente de sierra y una cuadrada una octava abajo, con el filtro que se cierra.
      const fin = t0 + dur + 0.2;
      const filtro = ctx.createBiquadFilter();
      filtro.type = 'lowpass';
      filtro.Q.value = 4;
      filtro.frequency.setValueAtTime(f * 9, t0);
      filtro.frequency.exponentialRampToValueAtTime(f * 2, t0 + 0.18);
      filtro.connect(envolvente(ctx, destino, t0, dur, vol * 0.42, 0.006, 0.08, 0.7));
      oscilador(ctx, 'sawtooth', f, t0, fin, filtro);
      oscilador(ctx, 'square', f / 2, t0, fin, filtro);
      break;
    }
    case 'pluck': {
      // Una cuerda sintética corta y brillante (los acordes a contratiempo).
      const fin = t0 + dur + 0.4;
      const filtro = ctx.createBiquadFilter();
      filtro.type = 'lowpass';
      filtro.Q.value = 3;
      filtro.frequency.setValueAtTime(f * 12, t0);
      filtro.frequency.exponentialRampToValueAtTime(f * 1.5, t0 + 0.22);
      filtro.connect(envolvente(ctx, destino, t0, Math.max(dur, 0.1), vol * 0.32, 0.003, 0.3, 0.3));
      oscilador(ctx, 'square', f, t0, fin, filtro, -6);
      oscilador(ctx, 'sawtooth', f, t0, fin, filtro, 6);
      break;
    }
    case 'bombo': {
      // El bombo: un seno que cae de tono muy deprisa (el golpe) y un clic.
      const g = envolvente(ctx, destino, t0, 0.04, vol * 0.95, 0.002, 0.3, 0.5);
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(140, t0);
      o.frequency.exponentialRampToValueAtTime(48, t0 + 0.12);
      o.connect(g);
      o.start(t0);
      o.stop(t0 + 0.45);
      ruido(ctx, destino, 'bandpass', 3500, 1, t0, 0.012, vol * 0.15);
      break;
    }
    case 'caja': {
      // La caja: el parche (un tono corto) y la bordonera (ruido). `midi` 1: flojita (un roce).
      const fuerte = midi === 0;
      const g = envolvente(ctx, destino, t0, 0.02, vol * (fuerte ? 0.35 : 0.2), 0.002, 0.12, 0.3);
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(200, t0);
      o.frequency.exponentialRampToValueAtTime(150, t0 + 0.1);
      o.connect(g);
      o.start(t0);
      o.stop(t0 + 0.25);
      ruido(ctx, destino, 'highpass', 1500, 0.7, t0, fuerte ? 0.14 : 0.08, vol * (fuerte ? 0.55 : 0.3));
      break;
    }
    case 'palmas':
      // Unas palmas: tres chasquidos muy juntos (varias manos) y la cola.
      for (const [d, v] of [
        [0, 0.6],
        [0.011, 0.5],
        [0.023, 0.7],
      ] as const) {
        ruido(ctx, destino, 'bandpass', 1300, 1.4, t0 + d, 0.02, vol * v);
      }
      ruido(ctx, destino, 'bandpass', 1100, 1, t0 + 0.03, 0.09, vol * 0.3);
      break;
    case 'charles':
      // El charles: ruido muy agudo; cerrado, un tic; abierto (`midi` 1), un chas que dura algo más.
      ruido(ctx, destino, 'highpass', 7500, 0.8, t0, midi === 1 ? 0.16 : 0.035, vol * 0.5);
      break;
    case 'tabal': {
      // El tabal: golpe grave (la madera y la piel) y el chasquido de la baqueta; `midi` 0 fuerte, 1 flojo.
      const fuerte = midi === 0;
      const g = envolvente(ctx, destino, t0, 0.03, vol * (fuerte ? 0.7 : 0.45), 0.002, 0.18, 0.4);
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(fuerte ? 150 : 210, t0);
      o.frequency.exponentialRampToValueAtTime(fuerte ? 70 : 110, t0 + 0.15);
      o.connect(g);
      o.start(t0);
      o.stop(t0 + 0.4);
      ruido(ctx, destino, 'bandpass', fuerte ? 900 : 1700, 1.2, t0, 0.06, vol * (fuerte ? 0.35 : 0.25));
      break;
    }
  }
}

/**
 * Programa en `ctx` las notas de la canción que empiezan entre `desde` y
 * `hasta` (s del AudioContext), si la canción empezó en `inicio` y vuelve a
 * empezar al acabar. Devuelve cuántas ha programado.
 */
export function programarCancion(ctx: Contexto, destino: AudioNode, c: Cancion, inicio: number, desde: number, hasta: number): number {
  const segundosPorPulso = 60 / c.bpm;
  const largo = duracionCancion(c);
  let puestas = 0;
  const vueltaDesde = Math.max(Math.floor((desde - inicio) / largo), 0);
  const vueltaHasta = Math.floor((hasta - inicio) / largo);
  for (let v = vueltaDesde; v <= vueltaHasta; v++) {
    const base = inicio + v * largo;
    for (const n of c.notas) {
      const t = base + n.pulso * segundosPorPulso;
      if (t < desde || t >= hasta) continue;
      tocarNota(ctx, destino, n.instrumento, n.midi, t, n.dur * segundosPorPulso, n.vol);
      puestas++;
    }
  }
  return puestas;
}
