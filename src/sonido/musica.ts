/*
 * La MÚSICA de cada escena (decisión 057; Gabi: «una melodía para cada
 * escena, sin voces, solo instrumental, diferente en cada partida, que tenga
 * que ver con la ciudad»). LÓGICA PURA: compone; no suena (eso, en
 * instrumentos.ts y audio.ts).
 *
 * Cada escena tiene su ESTILO, siempre el mismo (sus acordes, su escala, su
 * compás, sus instrumentos y su ritmo de acompañamiento), y la MELODÍA se
 * inventa con la semilla de la partida: otra partida, otra melodía. En una
 * sala todos tienen la misma semilla: oyen lo mismo.
 *
 * - Cueva: marimba lenta y misteriosa (re menor), con un bajo suelto.
 * - Grieta: arpa en arpegios (mi menor), más clara.
 * - Montaña: flauta alpina en 6/8 sobre quintas al aire (sol mayor).
 * - Valencia: dolçaina y tabal (como en las fiestas valencianas), con la
 *   cadencia andaluza (la menor, sol, fa, mi) y la guitarra rasgueando.
 * - Madrid: organillo de chotis (do mayor): bajo y acorde, «chotis».
 * - París: acordeón de vals musette en 3/4 (re menor armónica).
 *
 * Forma de cada canción: 8 compases de acordes que se repiten; encima, la
 * melodía A, A (con el final cambiado), B y A: 32 compases que vuelven a
 * empezar (en el vals, que va rápido, 64: A A' B A C C' B A). Las notas, en números MIDI (60 = do central).
 */
import { crearAzar, type Azar } from '../reglas/azar.ts';

export const ESTILOS = ['cueva', 'grieta', 'montana', 'valencia', 'madrid', 'paris'] as const;
export type Estilo = (typeof ESTILOS)[number];

export type Instrumento = 'marimba' | 'arpa' | 'flauta' | 'pulso' | 'dolcaina' | 'guitarra' | 'tabal' | 'organillo' | 'acordeon' | 'bajo';

export interface Nota {
  /** Cuándo empieza (en pulsos desde el principio de la canción) y cuánto dura (pulsos). */
  pulso: number;
  dur: number;
  /** La nota (MIDI); en la percusión, 0 = golpe fuerte, 1 = flojo. */
  midi: number;
  /** Lo fuerte que suena (0-1). */
  vol: number;
  instrumento: Instrumento;
}

export interface Cancion {
  estilo: Estilo;
  /** Pulsos por minuto y por compás. */
  bpm: number;
  pulsosPorCompas: number;
  compases: number;
  notas: Nota[];
}

/** Un acorde: su raíz (semitonos sobre la tónica) y su tipo. */
type Acorde = [raiz: number, tipo: 'M' | 'm' | '7' | 'dim'];

const TIPOS_ACORDE: Record<Acorde[1], number[]> = { M: [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], dim: [0, 3, 6] };

type Acompanamiento = 'arpegioLento' | 'arpegio' | 'quintas' | 'rasgueo' | 'chotis' | 'vals';

interface Receta {
  bpm: readonly [number, number];
  pulsosPorCompas: number;
  /** La tónica (MIDI) y la escala de la melodía (semitonos). */
  tonica: number;
  escala: readonly number[];
  /** Dos progresiones posibles de 8 compases (un acorde por compás). */
  progresiones: readonly (readonly Acorde[])[];
  melodia: Instrumento;
  /** La octava de la melodía (MIDI de la nota más baja que suele tocar). */
  registro: number;
  acompanamiento: Acompanamiento;
  instrumentoAcomp: Instrumento;
  /** Ritmos de la melodía para un compás (duraciones en pulsos que suman el compás). */
  ritmos: readonly (readonly number[])[];
  percusion?: boolean;
  volumenMelodia: number;
  /** Compases de la canción: 32 (A A' B A) o, si el compás es corto y rápido (el vals), 64 (A A' B A C C' B A). */
  compases?: 32 | 64;
}

const RECETAS: Record<Estilo, Receta> = {
  cueva: {
    bpm: [62, 70],
    pulsosPorCompas: 4,
    tonica: 50, // re
    escala: [0, 2, 3, 5, 7, 8, 10],
    progresiones: [
      [[0, 'm'], [0, 'm'], [8, 'M'], [8, 'M'], [5, 'm'], [5, 'm'], [7, 'M'], [7, 'M']],
      [[0, 'm'], [10, 'M'], [8, 'M'], [7, 'M'], [0, 'm'], [5, 'm'], [7, '7'], [0, 'm']],
    ],
    melodia: 'marimba',
    registro: 62,
    acompanamiento: 'arpegioLento',
    instrumentoAcomp: 'marimba',
    ritmos: [[2, 2], [3, 1], [1, 1, 2], [4], [2, 1, 1]],
    volumenMelodia: 0.55,
  },
  grieta: {
    bpm: [76, 84],
    pulsosPorCompas: 4,
    tonica: 52, // mi
    escala: [0, 2, 3, 5, 7, 8, 10],
    progresiones: [
      [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M'], [0, 'm'], [8, 'M'], [10, 'M'], [0, 'm']],
      [[0, 'm'], [5, 'm'], [8, 'M'], [10, 'M'], [3, 'M'], [8, 'M'], [10, 'M'], [10, 'M']],
    ],
    melodia: 'arpa',
    registro: 64,
    acompanamiento: 'arpegio',
    instrumentoAcomp: 'arpa',
    ritmos: [[2, 2], [1, 1, 2], [3, 1], [2, 1, 1], [1.5, 0.5, 2]],
    volumenMelodia: 0.5,
  },
  montana: {
    bpm: [96, 104], // en corcheas de 6/8
    pulsosPorCompas: 6,
    tonica: 55, // sol
    escala: [0, 2, 4, 5, 7, 9, 11],
    progresiones: [
      [[0, 'M'], [0, 'M'], [5, 'M'], [0, 'M'], [0, 'M'], [7, 'M'], [5, 'M'], [0, 'M']],
      [[0, 'M'], [9, 'm'], [5, 'M'], [7, 'M'], [0, 'M'], [5, 'M'], [7, '7'], [0, 'M']],
    ],
    melodia: 'flauta',
    registro: 67,
    acompanamiento: 'quintas',
    instrumentoAcomp: 'pulso',
    ritmos: [[3, 3], [2, 1, 3], [1, 1, 1, 3], [3, 2, 1], [6]],
    volumenMelodia: 0.5,
  },
  valencia: {
    bpm: [104, 112],
    pulsosPorCompas: 4,
    tonica: 52, // mi (frigio mayor: la cadencia andaluza baja a mi mayor)
    escala: [0, 1, 4, 5, 7, 8, 10],
    progresiones: [
      [[5, 'm'], [3, 'M'], [1, 'M'], [0, 'M'], [5, 'm'], [3, 'M'], [1, 'M'], [0, 'M']],
      [[5, 'm'], [5, 'm'], [3, 'M'], [3, 'M'], [1, 'M'], [1, 'M'], [0, 'M'], [0, 'M']],
    ],
    melodia: 'dolcaina',
    registro: 69,
    acompanamiento: 'rasgueo',
    instrumentoAcomp: 'guitarra',
    ritmos: [[1, 1, 1, 1], [0.5, 0.5, 1, 2], [1, 0.5, 0.5, 2], [2, 1, 1], [0.5, 0.5, 0.5, 0.5, 2]],
    percusion: true,
    volumenMelodia: 0.45,
  },
  madrid: {
    bpm: [96, 104],
    pulsosPorCompas: 4,
    tonica: 48, // do
    escala: [0, 2, 4, 5, 7, 9, 11],
    progresiones: [
      [[0, 'M'], [0, 'M'], [7, '7'], [7, '7'], [7, '7'], [7, '7'], [0, 'M'], [0, 'M']],
      [[0, 'M'], [5, 'M'], [7, '7'], [0, 'M'], [9, 'm'], [2, 'm'], [7, '7'], [0, 'M']],
    ],
    melodia: 'organillo',
    registro: 67,
    acompanamiento: 'chotis',
    instrumentoAcomp: 'organillo',
    ritmos: [[1.5, 0.5, 2], [1, 1, 1, 1], [1.5, 0.5, 1, 1], [2, 2], [0.5, 0.5, 1, 2]],
    volumenMelodia: 0.42,
  },
  paris: {
    bpm: [150, 164], // vals: pulsos de negra, 3 por compás
    pulsosPorCompas: 3,
    tonica: 50, // re menor armónica
    escala: [0, 2, 3, 5, 7, 8, 11],
    progresiones: [
      [[0, 'm'], [0, 'm'], [7, '7'], [7, '7'], [7, '7'], [7, '7'], [0, 'm'], [0, 'm']],
      [[0, 'm'], [5, 'm'], [0, 'm'], [7, '7'], [0, 'm'], [5, 'm'], [7, '7'], [0, 'm']],
    ],
    melodia: 'acordeon',
    registro: 67,
    acompanamiento: 'vals',
    instrumentoAcomp: 'acordeon',
    ritmos: [[1, 1, 1], [2, 1], [1.5, 0.5, 1], [3], [0.5, 0.5, 0.5, 0.5, 1]],
    volumenMelodia: 0.42,
    compases: 64,
  },
};

/** Las notas del acorde (MIDI) cerca de `base`. */
function notasDeAcorde(r: Receta, a: Acorde, base: number): number[] {
  const raiz = r.tonica + a[0];
  const notas: number[] = [];
  for (let o = -2; o <= 3; o++) for (const i of TIPOS_ACORDE[a[1]]) notas.push(raiz + i + 12 * o);
  return notas.filter((n) => n >= base - 12 && n <= base + 24);
}

/** La escala de la melodía en todas las octavas, quitando las que chocan (a un semitono) con el acorde. */
function escalaSobre(r: Receta, a: Acorde): number[] {
  const delAcorde = new Set(TIPOS_ACORDE[a[1]].map((i) => (((r.tonica + a[0] + i) % 12) + 12) % 12));
  const notas: number[] = [];
  for (let n = r.registro - 7; n <= r.registro + 16; n++) {
    const grado = (((n - r.tonica) % 12) + 12) % 12;
    const clase = ((n % 12) + 12) % 12;
    if (!r.escala.includes(grado) && !delAcorde.has(clase)) continue;
    const choca = [...delAcorde].some((c) => !delAcorde.has(clase) && (Math.abs(c - clase) === 1 || Math.abs(c - clase) === 11));
    if (!choca) notas.push(n);
  }
  return notas;
}

function elegir<T>(azar: Azar, lista: readonly T[]): T {
  return lista[Math.floor(azar() * lista.length)]!;
}

/** La nota de `lista` más cerca de `n`. */
function masCerca(lista: number[], n: number): number {
  return lista.reduce((m, x) => (Math.abs(x - n) < Math.abs(m - n) ? x : m), lista[0]!);
}

/**
 * Una frase de melodía de 8 compases sobre la progresión: en cada compás, un
 * ritmo de la receta; la primera nota, del acorde (cerca de la anterior) y
 * las demás, pasos de la escala hacia arriba o hacia abajo (la línea sube y
 * baja). La última nota de la frase, la tónica del acorde, larga.
 */
function frase(azar: Azar, r: Receta, progresion: readonly Acorde[], desdePulso: number, inicio: number): { notas: Nota[]; ultima: number } {
  const notas: Nota[] = [];
  let actual = inicio;
  let sentido = azar() < 0.5 ? 1 : -1;
  progresion.forEach((acorde, compas) => {
    const ritmo = compas === progresion.length - 1 ? [r.pulsosPorCompas] : elegir(azar, r.ritmos);
    const escala = escalaSobre(r, acorde);
    let pulso = desdePulso + compas * r.pulsosPorCompas;
    ritmo.forEach((dur, k) => {
      let n: number;
      if (k === 0) {
        // En el tiempo fuerte, una nota del acorde, cerca de donde iba la melodía.
        const delAcorde = notasDeAcorde(r, acorde, r.registro).filter((x) => x >= r.registro - 2 && x <= r.registro + 14);
        n = masCerca(delAcorde, actual + sentido * (azar() < 0.5 ? 2 : 0));
      } else {
        // Después, uno o dos pasos de la escala; a veces cambia de sentido, y no se sale del registro.
        if (azar() < 0.3) sentido = -sentido;
        const i = escala.indexOf(masCerca(escala, actual));
        const salto = azar() < 0.75 ? 1 : 2;
        let j = i + sentido * salto;
        if (j < 0 || escala[j]! < r.registro - 3 || j >= escala.length || escala[j]! > r.registro + 14) {
          sentido = -sentido;
          j = i + sentido * salto;
        }
        n = escala[Math.min(Math.max(j, 0), escala.length - 1)]!;
      }
      // Un silencio de vez en cuando (respira), nunca en el primer tiempo.
      if (k > 0 && azar() < 0.12) {
        pulso += dur;
        return;
      }
      notas.push({ pulso, dur: dur * 0.92, midi: n, vol: r.volumenMelodia * (k === 0 ? 1 : 0.85), instrumento: r.melodia });
      actual = n;
      pulso += dur;
    });
  });
  return { notas, ultima: actual };
}

/** El acompañamiento y el bajo de un compás. */
function acompanar(r: Receta, a: Acorde, compas: number): Nota[] {
  const p0 = compas * r.pulsosPorCompas;
  const raiz = r.tonica + a[0];
  const bajo = raiz - 12 + (raiz - 12 < 36 ? 12 : 0);
  const acorde = TIPOS_ACORDE[a[1]].map((i) => raiz + 12 + i);
  const inst = r.instrumentoAcomp;
  const notas: Nota[] = [];
  const n = (pulso: number, dur: number, midi: number, vol: number, instrumento: Instrumento = inst) => notas.push({ pulso: p0 + pulso, dur, midi, vol, instrumento });
  switch (r.acompanamiento) {
    case 'arpegioLento':
      n(0, 3.8, bajo, 0.35, 'bajo');
      acorde.slice(0, 3).forEach((m, i) => n(1 + i, 1.8, m, 0.22));
      break;
    case 'arpegio':
      n(0, 3.8, bajo, 0.3, 'bajo');
      for (let i = 0; i < 8; i++) n(i * 0.5, 0.9, acorde[[0, 1, 2, 1, 2, 0, 1, 2][i]!]!, 0.18);
      break;
    case 'quintas':
      // 6/8: la raíz y la quinta al aire en los dos tiempos fuertes.
      for (const p of [0, 3]) {
        n(p, 2.6, bajo, 0.3, 'bajo');
        n(p, 1.2, raiz, 0.2);
        n(p, 1.2, raiz + 7, 0.18);
      }
      break;
    case 'rasgueo':
      n(0, 1.8, bajo, 0.35, 'bajo');
      n(2, 1.8, bajo + 7, 0.3, 'bajo');
      // La guitarra: un rasgueo en cada tiempo, más fuerte el primero.
      for (const [p, v] of [[0, 0.24], [1, 0.16], [1.5, 0.12], [2, 0.2], [3, 0.16]] as const) for (const m of acorde) n(p, 0.45, m, v);
      break;
    case 'chotis':
      // El organillo: bajo en 1 y 3; el acorde en 2 y 4 (el «chotis»).
      n(0, 0.9, bajo, 0.32, 'bajo');
      n(2, 0.9, bajo + 7, 0.28, 'bajo');
      for (const p of [1, 3]) for (const m of acorde) n(p, 0.5, m, 0.13);
      break;
    case 'vals':
      // El vals: bajo en el 1, el acorde en el 2 y el 3 («um-pa-pa»).
      n(0, 0.9, bajo, 0.32, 'bajo');
      for (const p of [1, 2]) for (const m of acorde) n(p, 0.45, m, 0.11);
      break;
  }
  if (r.percusion) {
    // El tabal: fuerte en el 1 y el 3, flojo en el 2 y el 4, y algún redoble.
    for (const [p, fuerte] of [[0, 1], [1, 0], [2, 1], [3, 0]] as const) n(p, 0.2, fuerte ? 0 : 1, fuerte ? 0.5 : 0.32, 'tabal');
    if (compas % 4 === 3) for (const p of [3.5, 3.75]) n(p, 0.12, 1, 0.28, 'tabal');
  }
  return notas;
}

/**
 * Compone la canción de una escena con una semilla: el estilo es siempre el
 * mismo y la melodía cambia con la semilla. Forma A A' B A (32 compases).
 */
export function componer(estilo: Estilo, semilla: number): Cancion {
  const r = RECETAS[estilo];
  const azar = crearAzar((semilla ^ (ESTILOS.indexOf(estilo) * 0x9e3779b1)) >>> 0);
  const bpm = Math.round(r.bpm[0] + (r.bpm[1] - r.bpm[0]) * azar());
  const progresion = elegir(azar, r.progresiones);
  const P = r.pulsosPorCompas;
  const notas: Nota[] = [];
  const a = frase(azar, r, progresion, 0, r.registro + 4);
  const b = frase(azar, r, progresion, 0, r.registro + 9);
  /** La misma frase con los dos últimos compases de nuevo (A', C'). */
  const variar = (f: { notas: Nota[]; ultima: number }) => [...f.notas.filter((n) => n.pulso < 6 * P), ...frase(azar, r, progresion.slice(6), 6 * P, f.ultima).notas];
  const aPrima = variar(a);
  const compases = r.compases ?? 32;
  let secciones = [a.notas, aPrima, b.notas, a.notas];
  if (compases === 64) {
    const c = frase(azar, r, progresion, 0, r.registro + 2);
    secciones = [...secciones, c.notas, variar(c), b.notas, a.notas];
  }
  secciones.forEach((sec, i) => {
    for (const n of sec) notas.push({ ...n, pulso: n.pulso + i * 8 * P });
  });
  for (let k = 0; k < compases; k++) notas.push(...acompanar(r, progresion[k % 8]!, k));
  // Ninguna nota se pasa del final (al volver a empezar se cortaría): las del último compás, más cortas.
  const total = compases * P;
  for (const n of notas) n.dur = Math.min(n.dur, total - n.pulso);
  notas.sort((x, y) => x.pulso - y.pulso);
  return { estilo, bpm, pulsosPorCompas: P, compases, notas };
}

/** Lo que dura una canción (s). */
export function duracionCancion(c: Cancion): number {
  return (c.compases * c.pulsosPorCompas * 60) / c.bpm;
}

/** La frecuencia de una nota MIDI (Hz). */
export function frecuencia(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** La escena de cada tramo (0 = la cueva…). */
export function estiloDelTramo(tramo: number): Estilo {
  return ESTILOS[Math.min(Math.max(tramo, 0), ESTILOS.length - 1)]!;
}
