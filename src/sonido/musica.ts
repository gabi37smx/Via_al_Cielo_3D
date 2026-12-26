/*
 * La MÚSICA de cada escena (decisión 057; Gabi: «una melodía para cada
 * escena, sin voces, solo instrumental, diferente en cada partida, que tenga
 * que ver con la ciudad»; y luego: «más animado y más actual»). LÓGICA PURA:
 * compone; no suena (eso, en instrumentos.ts y audio.ts).
 *
 * Cada escena tiene su ESTILO, siempre el mismo: sus acordes, su escala, su
 * tempo, su BATERÍA, su bajo y su instrumento de la ciudad, que lleva la
 * melodía. La MELODÍA se inventa con la semilla de la partida: otra partida,
 * otra melodía (en una sala, todos la misma).
 *
 * - Cueva: marimba sobre una base suave de las de «lo-fi».
 * - Grieta: arpa en arpegios con un ritmo tranquilo.
 * - Montaña: flauta en 6/8 de folk-pop, con pisotones y palmas.
 * - Valencia: dolçaina y tabal con palmas, ritmo latino y la cadencia andaluza.
 * - Madrid: «electro-chotis»: el organillo sobre un ritmo de baile.
 * - París: «electro-swing»: el acordeón musette sobre un ritmo de swing.
 *
 * La melodía tiene GANCHO: un motivo de 2 compases (su ritmo y su forma) que
 * se repite moviéndose con los acordes y, al final de la frase, cierra. Forma:
 * A A' B A (32 compases) y vuelve a empezar. Las notas, en MIDI (60 = do
 * central); en la percusión, `midi` dice el golpe (0 fuerte, 1 flojo o abierto).
 */
import { crearAzar, type Azar } from '../reglas/azar.ts';

export const ESTILOS = ['cueva', 'grieta', 'montana', 'valencia', 'madrid', 'paris', 'londres', 'nuevayork', 'roma', 'elcairo', 'tokio', 'rio', 'sidney', 'marrakech', 'machupicchu', 'rusia', 'grecia', 'china', 'india', 'mexico'] as const;
export type Estilo = (typeof ESTILOS)[number];

export type Instrumento =
  | 'marimba'
  | 'arpa'
  | 'flauta'
  | 'pulso'
  | 'dolcaina'
  | 'guitarra'
  | 'tabal'
  | 'organillo'
  | 'acordeon'
  | 'bajo'
  | 'bajoSinte'
  | 'pluck'
  | 'bombo'
  | 'caja'
  | 'palmas'
  | 'charles';

/** Los de percusión (su `midi` es el golpe, no una nota). */
export const PERCUSION: readonly Instrumento[] = ['tabal', 'bombo', 'caja', 'palmas', 'charles'];

export interface Nota {
  /** Cuándo empieza (en pulsos desde el principio de la canción) y cuánto dura (pulsos). */
  pulso: number;
  dur: number;
  /** La nota (MIDI); en la percusión, 0 = golpe fuerte, 1 = flojo (o abierto). */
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
type Acorde = [raiz: number, tipo: 'M' | 'm' | '7' | 'm7' | 'dim'];

const TIPOS_ACORDE: Record<Acorde[1], number[]> = { M: [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], dim: [0, 3, 6] };

type Bateria = 'lofi' | 'tranquila' | 'folk68' | 'latina' | 'baile' | 'swing' | 'maqsum';
type Bajo = 'largo' | 'sincopado' | 'octavas' | 'saltado' | 'paseo';
type Relleno = 'arpegio' | 'rasgueo' | 'contratiempo' | 'quintas';

interface Receta {
  bpm: readonly [number, number];
  pulsosPorCompas: number;
  /** La tónica (MIDI) y la escala de la melodía (semitonos). */
  tonica: number;
  escala: readonly number[];
  /** Progresiones de 8 compases (un acorde por compás). */
  progresiones: readonly (readonly Acorde[])[];
  melodia: Instrumento;
  /** La nota más baja que suele tocar la melodía. */
  registro: number;
  /** Ritmos del motivo de 2 compases (duraciones en pulsos que suman 2 compases). */
  motivos: readonly (readonly number[])[];
  bateria: Bateria;
  bajo: Bajo;
  instrumentoBajo: Instrumento;
  relleno: Relleno;
  instrumentoRelleno: Instrumento;
  /** Swing: las corcheas a contratiempo se retrasan (0 = rectas; 1/6 ≈ tresillo). */
  swing: number;
  /** El tabal valenciano encima de la batería. */
  tabal?: boolean;
  volumenMelodia: number;
}

export const RECETAS: Record<Estilo, Receta> = {
  cueva: {
    bpm: [84, 90],
    pulsosPorCompas: 4,
    tonica: 50, // re menor
    escala: [0, 2, 3, 5, 7, 8, 10],
    progresiones: [
      [[0, 'm7'], [0, 'm7'], [8, 'M'], [8, 'M'], [5, 'm7'], [5, 'm7'], [7, 'M'], [7, '7']],
      [[0, 'm7'], [10, 'M'], [8, 'M'], [7, '7'], [0, 'm7'], [5, 'm7'], [10, 'M'], [7, '7']],
    ],
    melodia: 'marimba',
    registro: 62,
    motivos: [
      [1.5, 0.5, 1, 1, 2, 2],
      [0.5, 1, 0.5, 2, 1.5, 0.5, 2],
      [1, 0.5, 1.5, 1, 1, 3],
    ],
    bateria: 'lofi',
    bajo: 'largo',
    instrumentoBajo: 'bajo',
    relleno: 'arpegio',
    instrumentoRelleno: 'pluck',
    swing: 1 / 8,
    volumenMelodia: 0.55,
  },
  grieta: {
    bpm: [94, 100],
    pulsosPorCompas: 4,
    tonica: 52, // mi menor
    escala: [0, 2, 3, 5, 7, 8, 10],
    progresiones: [
      [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M'], [0, 'm'], [8, 'M'], [10, 'M'], [10, '7']],
      [[0, 'm'], [5, 'm'], [8, 'M'], [10, 'M'], [3, 'M'], [8, 'M'], [10, 'M'], [10, '7']],
    ],
    melodia: 'arpa',
    registro: 64,
    motivos: [
      [1, 1, 0.5, 0.5, 1, 2, 2],
      [1.5, 0.5, 2, 1, 1, 2],
      [0.5, 0.5, 1, 2, 1, 1, 2],
    ],
    bateria: 'tranquila',
    bajo: 'sincopado',
    instrumentoBajo: 'bajo',
    relleno: 'arpegio',
    instrumentoRelleno: 'arpa',
    swing: 0,
    volumenMelodia: 0.5,
  },
  montana: {
    bpm: [116, 124], // en corcheas de 6/8
    pulsosPorCompas: 6,
    tonica: 55, // sol mayor
    escala: [0, 2, 4, 5, 7, 9, 11],
    progresiones: [
      [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M'], [0, 'M'], [7, 'M'], [5, 'M'], [7, 'M']],
      [[9, 'm'], [5, 'M'], [0, 'M'], [7, 'M'], [9, 'm'], [5, 'M'], [0, 'M'], [7, 'M']],
    ],
    melodia: 'flauta',
    registro: 67,
    motivos: [
      [1, 1, 1, 2, 1, 3, 3],
      [2, 1, 2, 1, 1, 1, 1, 3],
      [1, 2, 1, 2, 3, 3],
    ],
    bateria: 'folk68',
    bajo: 'saltado',
    instrumentoBajo: 'bajo',
    relleno: 'quintas',
    instrumentoRelleno: 'guitarra',
    swing: 0,
    volumenMelodia: 0.5,
  },
  valencia: {
    bpm: [112, 120],
    pulsosPorCompas: 4,
    tonica: 52, // mi frigio mayor: la cadencia andaluza baja a mi mayor
    escala: [0, 1, 4, 5, 7, 8, 10],
    progresiones: [
      [[5, 'm'], [3, 'M'], [1, 'M'], [0, 'M'], [5, 'm'], [3, 'M'], [1, 'M'], [0, 'M']],
      [[5, 'm'], [5, 'm'], [3, 'M'], [3, 'M'], [1, 'M'], [1, 'M'], [0, 'M'], [0, '7']],
    ],
    melodia: 'dolcaina',
    registro: 69,
    motivos: [
      [0.5, 0.5, 1, 0.5, 0.5, 1, 1, 1, 2],
      [1, 0.5, 0.5, 1, 1, 0.5, 0.5, 0.5, 0.5, 2],
      [0.75, 0.75, 0.5, 1, 1, 1, 1, 2],
    ],
    bateria: 'latina',
    bajo: 'sincopado',
    instrumentoBajo: 'bajoSinte',
    relleno: 'rasgueo',
    instrumentoRelleno: 'guitarra',
    swing: 0,
    tabal: true,
    volumenMelodia: 0.45,
  },
  madrid: {
    bpm: [118, 124],
    pulsosPorCompas: 4,
    tonica: 48, // do mayor
    escala: [0, 2, 4, 5, 7, 9, 11],
    progresiones: [
      [[0, 'M'], [9, 'm'], [5, 'M'], [7, '7'], [0, 'M'], [9, 'm'], [2, 'm7'], [7, '7']],
      [[9, 'm'], [5, 'M'], [0, 'M'], [7, 'M'], [9, 'm'], [5, 'M'], [2, 'm7'], [7, '7']],
    ],
    melodia: 'organillo',
    registro: 67,
    motivos: [
      [1.5, 0.5, 1, 1, 0.5, 0.5, 0.5, 0.5, 2],
      [0.5, 0.5, 0.5, 0.5, 1, 1, 1.5, 0.5, 2],
      [1, 0.5, 1, 0.5, 1, 1, 1, 2],
    ],
    bateria: 'baile',
    bajo: 'octavas',
    instrumentoBajo: 'bajoSinte',
    relleno: 'contratiempo',
    instrumentoRelleno: 'pluck',
    swing: 0,
    volumenMelodia: 0.42,
  },
  paris: {
    bpm: [122, 128],
    pulsosPorCompas: 4,
    tonica: 50, // re menor armónica
    escala: [0, 2, 3, 5, 7, 8, 11],
    progresiones: [
      [[0, 'm'], [0, 'm'], [7, '7'], [7, '7'], [5, 'm'], [0, 'm'], [7, '7'], [0, 'm']],
      [[0, 'm'], [10, 'M'], [5, 'm'], [7, '7'], [0, 'm'], [10, 'M'], [7, '7'], [7, '7']],
    ],
    melodia: 'acordeon',
    registro: 67,
    motivos: [
      [0.5, 0.5, 0.5, 0.5, 1, 1, 1, 1, 2],
      [1, 0.5, 0.5, 1, 1, 0.5, 0.5, 0.5, 0.5, 2],
      [0.5, 0.5, 1, 0.5, 0.5, 1, 1.5, 0.5, 2],
    ],
    bateria: 'swing',
    bajo: 'paseo',
    instrumentoBajo: 'bajo',
    relleno: 'contratiempo',
    instrumentoRelleno: 'pluck',
    swing: 1 / 6,
    volumenMelodia: 0.42,
  },
  // Londres (decisión 065), de reserva: pop británico bajo la lluvia, la «guitarra» punteada sobre un ritmo de baile, en mi menor.
  londres: {
    bpm: [116, 122],
    pulsosPorCompas: 4,
    tonica: 52, // mi menor
    escala: [0, 2, 3, 5, 7, 8, 10],
    progresiones: [
      [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M'], [0, 'm'], [8, 'M'], [5, 'm'], [10, 'M']],
      [[0, 'm'], [5, 'm'], [8, 'M'], [10, 'M'], [0, 'm'], [3, 'M'], [10, 'M'], [10, 'M']],
    ],
    melodia: 'pluck',
    registro: 64,
    motivos: [
      [1, 0.5, 0.5, 1, 1, 1, 1, 2],
      [0.5, 0.5, 1, 1, 0.5, 0.5, 1, 1, 2],
      [1.5, 0.5, 1, 1, 1, 1, 2],
    ],
    bateria: 'baile',
    bajo: 'octavas',
    instrumentoBajo: 'bajoSinte',
    relleno: 'arpegio',
    instrumentoRelleno: 'arpa',
    swing: 0,
    volumenMelodia: 0.42,
  },
  // Nueva York (decisión 073), de reserva: jazz de club al atardecer, con swing y el bajo andando, en si bemol.
  nuevayork: {
    bpm: [132, 140],
    pulsosPorCompas: 4,
    tonica: 46, // si bemol mayor
    escala: [0, 2, 4, 5, 7, 9, 10],
    progresiones: [
      [[0, 'M'], [9, 'm7'], [2, 'm7'], [7, '7'], [0, 'M'], [9, 'm7'], [2, 'm7'], [7, '7']],
      [[5, 'M'], [5, 'm7'], [0, 'M'], [9, '7'], [2, 'm7'], [7, '7'], [0, 'M'], [7, '7']],
    ],
    melodia: 'organillo',
    registro: 62,
    motivos: [
      [0.5, 0.5, 1, 0.5, 0.5, 1, 1, 1, 2],
      [1, 0.5, 0.5, 1, 1, 1.5, 0.5, 2],
      [0.5, 0.5, 0.5, 0.5, 1, 1, 1, 1, 2],
    ],
    bateria: 'swing',
    bajo: 'paseo',
    instrumentoBajo: 'bajo',
    relleno: 'contratiempo',
    instrumentoRelleno: 'guitarra',
    swing: 1 / 6,
    volumenMelodia: 0.4,
  },
  // Roma (decisión 077), de reserva: una tarantela al sol, la mandolina (punteada) muy rápida en compás de 6/8, en la menor.
  roma: {
    bpm: [150, 158],
    pulsosPorCompas: 6,
    tonica: 57, // la menor
    escala: [0, 2, 3, 5, 7, 8, 11],
    progresiones: [
      [[0, 'm'], [0, 'm'], [7, '7'], [7, '7'], [0, 'm'], [5, 'm'], [7, '7'], [0, 'm']],
      [[5, 'm'], [0, 'm'], [7, '7'], [0, 'm'], [5, 'm'], [0, 'm'], [7, '7'], [0, 'm']],
    ],
    melodia: 'pluck',
    registro: 64,
    motivos: [
      [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1.5, 1.5, 1, 1, 1, 3],
      [1, 0.5, 1, 0.5, 1, 0.5, 1, 0.5, 3, 3],
      [0.5, 0.5, 0.5, 1.5, 0.5, 0.5, 0.5, 1.5, 3, 3],
    ],
    bateria: 'folk68',
    bajo: 'saltado',
    instrumentoBajo: 'bajo',
    relleno: 'rasgueo',
    instrumentoRelleno: 'guitarra',
    swing: 0,
    volumenMelodia: 0.42,
  },
  // El Cairo (decisión 079): la escala hijaz (la segunda menor y la tercera mayor, el sonido «oriental»), la flauta
  // como el ney y el laúd punteado como el oud sobre el ritmo maqsum de la darbuka; en do.
  elcairo: {
    bpm: [96, 104],
    pulsosPorCompas: 4,
    tonica: 60, // do (en re, el arpegio del acorde más agudo se salía de lo razonable)
    escala: [0, 1, 4, 5, 7, 8, 10],
    progresiones: [
      [[0, 'M'], [0, 'M'], [10, 'm'], [0, 'M'], [5, 'm'], [5, 'm'], [1, 'M'], [0, 'M']],
      [[0, 'M'], [1, 'M'], [0, 'M'], [10, 'm'], [5, 'm'], [1, 'M'], [1, 'M'], [0, 'M']],
    ],
    melodia: 'flauta',
    registro: 62,
    motivos: [
      [1, 0.5, 0.5, 1, 1, 0.5, 0.5, 0.5, 0.5, 2],
      [0.5, 0.5, 0.5, 0.5, 1, 1, 1.5, 0.5, 2],
      [1.5, 0.5, 1, 1, 0.25, 0.25, 0.5, 1, 2],
    ],
    bateria: 'maqsum',
    bajo: 'largo',
    instrumentoBajo: 'bajo',
    relleno: 'arpegio',
    instrumentoRelleno: 'pluck',
    swing: 0,
    volumenMelodia: 0.42,
  },
  // Río (decisión 130): una samba alegre, con acordes de séptima, la guitarra a contratiempo, flauta y batería latina; en do.
  rio: {
    bpm: [100, 108],
    pulsosPorCompas: 4,
    tonica: 60, // do
    escala: [0, 2, 4, 5, 7, 9, 11],
    progresiones: [
      [[0, 'M'], [9, 'm7'], [2, 'm7'], [7, '7'], [0, 'M'], [9, '7'], [2, 'm7'], [7, '7']],
      [[0, 'M'], [0, '7'], [5, 'M'], [5, 'm'], [4, 'm7'], [9, '7'], [2, 'm7'], [7, '7']],
    ],
    melodia: 'flauta',
    registro: 67,
    motivos: [
      [0.5, 1, 0.5, 1, 1, 0.5, 1, 0.5, 2],
      [1, 0.5, 0.5, 1, 0.5, 1.5, 1, 2],
      [0.5, 0.5, 1, 0.5, 0.5, 1, 1.5, 0.5, 2],
    ],
    bateria: 'latina',
    bajo: 'sincopado',
    instrumentoBajo: 'bajo',
    relleno: 'contratiempo',
    instrumentoRelleno: 'guitarra',
    swing: 0,
    volumenMelodia: 0.42,
  },
  // Sídney (decisión 140), de reserva: un aire de surf tranquilo, la guitarra a contratiempo y la marimba, con acordes abiertos; en sol.
  sidney: {
    bpm: [92, 100],
    pulsosPorCompas: 4,
    tonica: 55, // sol
    escala: [0, 2, 4, 5, 7, 9, 11],
    progresiones: [
      [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M'], [0, 'M'], [7, 'M'], [5, 'M'], [7, 'M']],
      [[0, 'M'], [4, 'm'], [5, 'M'], [7, 'M'], [9, 'm'], [5, 'M'], [2, 'm'], [7, 'M']],
    ],
    melodia: 'marimba',
    registro: 67,
    motivos: [
      [1, 0.5, 0.5, 1, 1, 1.5, 0.5, 2],
      [0.5, 0.5, 1, 1, 0.5, 0.5, 2, 2],
      [1.5, 0.5, 1, 1, 1, 1, 2],
    ],
    bateria: 'latina',
    bajo: 'sincopado',
    instrumentoBajo: 'bajo',
    relleno: 'contratiempo',
    instrumentoRelleno: 'guitarra',
    swing: 0,
    volumenMelodia: 0.42,
  },
  // Marrakech (decisión 144), de reserva: un modo con la segunda baja y la tercera alta (el de la música andalusí), la guitarra punteada como un laúd sobre un bajo sincopado; en re.
  marrakech: {
    bpm: [96, 104],
    pulsosPorCompas: 4,
    tonica: 50, // re
    escala: [0, 1, 4, 5, 7, 8, 10],
    progresiones: [
      [[0, 'M'], [1, 'M'], [0, 'M'], [10, 'm'], [0, 'M'], [1, 'M'], [10, 'm'], [0, 'M']],
      [[0, 'M'], [5, 'm'], [1, 'M'], [0, 'M'], [5, 'm'], [1, 'M'], [10, 'm'], [0, 'M']],
    ],
    melodia: 'guitarra',
    registro: 64,
    motivos: [
      [0.5, 0.5, 0.5, 0.5, 1, 1, 0.5, 0.5, 1, 2],
      [1, 0.5, 0.5, 0.5, 0.5, 1, 2, 2],
      [1.5, 0.5, 0.5, 0.5, 1, 1, 3],
    ],
    bateria: 'latina',
    bajo: 'sincopado',
    instrumentoBajo: 'bajo',
    relleno: 'contratiempo',
    instrumentoRelleno: 'guitarra',
    swing: 0,
    volumenMelodia: 0.45,
  },
  // Machu Picchu (decisión 145), de reserva: un huayno andino (la pentatónica menor, la flauta como una quena, con la guitarra rasgueada como un charango y el bajo saltado, con el bombo a negras, a buen paso); en mi.
  machupicchu: {
    bpm: [104, 112],
    pulsosPorCompas: 4,
    tonica: 52, // mi
    escala: [0, 3, 5, 7, 10],
    progresiones: [
      [[0, 'm'], [3, 'M'], [10, 'M'], [0, 'm'], [3, 'M'], [10, 'M'], [7, 'm'], [0, 'm']],
      [[0, 'm'], [0, 'm'], [3, 'M'], [3, 'M'], [10, 'M'], [10, 'M'], [7, 'm'], [0, 'm']],
    ],
    melodia: 'flauta',
    registro: 69,
    motivos: [
      [0.5, 0.25, 0.25, 0.5, 0.5, 1, 1, 0.5, 0.25, 0.25, 0.5, 0.5, 2],
      [0.25, 0.25, 0.5, 0.25, 0.25, 0.5, 2, 1, 1, 2],
      [0.75, 0.25, 0.5, 0.5, 0.5, 0.5, 1, 0.75, 0.25, 1, 2],
    ],
    bateria: 'baile',
    bajo: 'saltado',
    instrumentoBajo: 'bajo',
    relleno: 'rasgueo',
    instrumentoRelleno: 'guitarra',
    swing: 0,
    volumenMelodia: 0.5,
  },  // Rusia (decisión 146), de reserva: una canción popular rusa que empieza despacio y se anima (la menor natural, la balalaica punteada con el trémolo del pluck y el acordeón llevando la melodía, el bajo de polca); en la.
  rusia: {
    bpm: [126, 134],
    pulsosPorCompas: 4,
    tonica: 57, // la menor
    escala: [0, 2, 3, 5, 7, 8, 10],
    progresiones: [
      [[0, 'm'], [5, 'm'], [0, 'm'], [7, '7'], [0, 'm'], [5, 'm'], [7, '7'], [0, 'm']],
      [[0, 'm'], [3, 'M'], [8, 'M'], [7, '7'], [0, 'm'], [3, 'M'], [7, '7'], [0, 'm']],
    ],
    melodia: 'acordeon',
    registro: 69,
    motivos: [
      [0.5, 0.5, 0.5, 0.5, 1, 1, 0.5, 0.5, 0.5, 0.5, 2],
      [0.25, 0.25, 0.25, 0.25, 0.5, 0.5, 1, 1, 0.25, 0.25, 0.25, 0.25, 0.5, 0.5, 2],
      [1, 0.5, 0.5, 1, 1, 1, 0.5, 0.5, 2],
    ],
    bateria: 'baile',
    bajo: 'saltado',
    instrumentoBajo: 'bajo',
    relleno: 'contratiempo',
    instrumentoRelleno: 'pluck',
    swing: 0,
    volumenMelodia: 0.45,
  },
  // Grecia (decisión 150), de reserva: un «sirtaki» (el modo frigio dominante, el pluck de buzuki llevando la melodía a pares de notas y el bajo saltado, que empieza tranquilo y va alegre); en re.
  grecia: {
    bpm: [120, 128],
    pulsosPorCompas: 4,
    tonica: 50, // re
    escala: [0, 1, 4, 5, 7, 8, 10],
    progresiones: [
      [[0, 'M'], [0, 'M'], [1, 'M'], [0, 'M'], [5, 'm'], [1, 'M'], [10, 'm'], [0, 'M']],
      [[0, 'M'], [5, 'm'], [0, 'M'], [1, 'M'], [5, 'm'], [0, 'M'], [1, 'M'], [0, 'M']],
    ],
    melodia: 'pluck',
    registro: 69,
    motivos: [
      [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1, 0.5, 0.5, 0.5, 0.5, 2],
      [1, 0.5, 0.5, 1, 1, 0.25, 0.25, 0.25, 0.25, 0.5, 0.5, 2],
      [0.5, 0.5, 1, 0.5, 0.5, 1, 1, 1, 2],
    ],
    bateria: 'baile',
    bajo: 'saltado',
    instrumentoBajo: 'bajo',
    relleno: 'contratiempo',
    instrumentoRelleno: 'guitarra',
    swing: 0,
    volumenMelodia: 0.5,
  },
  // China (decisión 151), de reserva: la noche de los faroles (la pentatónica, el pluck de guzheng con aire y campanitas detrás), tranquila; en sol.
  china: {
    bpm: [88, 96],
    pulsosPorCompas: 4,
    tonica: 43, // sol
    escala: [0, 2, 4, 7, 9],
    progresiones: [
      [[0, 'M'], [9, 'm'], [0, 'M'], [7, 'M'], [4, 'm'], [9, 'm'], [7, 'M'], [0, 'M']],
      [[0, 'M'], [0, 'M'], [9, 'm'], [4, 'm'], [0, 'M'], [7, 'M'], [9, 'm'], [0, 'M']],
    ],
    melodia: 'pluck',
    registro: 67,
    motivos: [
      [1, 0.5, 0.5, 2, 1, 0.5, 0.5, 2],
      [0.5, 0.5, 1, 0.5, 0.5, 1, 1, 1, 2],
      [1.5, 0.5, 1, 1, 0.5, 0.5, 0.5, 0.5, 2],
    ],
    bateria: 'tranquila',
    bajo: 'saltado',
    instrumentoBajo: 'bajo',
    relleno: 'contratiempo',
    instrumentoRelleno: 'guitarra',
    swing: 0,
    volumenMelodia: 0.5,
  },
  // La India (decisión 152), de reserva: la mañana de Holi (el modo con la segunda bemol y la tercera mayor, el pluck de sitar), alegre; en re.
  india: {
    bpm: [100, 110],
    pulsosPorCompas: 4,
    tonica: 38, // re
    escala: [0, 1, 4, 5, 7, 8, 10],
    progresiones: [
      [[0, 'M'], [0, 'M'], [1, 'M'], [0, 'M'], [5, 'm'], [0, 'M'], [1, 'M'], [0, 'M']],
      [[0, 'M'], [1, 'M'], [0, 'M'], [5, 'm'], [0, 'M'], [1, 'M'], [1, 'M'], [0, 'M']],
    ],
    melodia: 'pluck',
    registro: 62,
    motivos: [
      [0.5, 0.5, 0.5, 0.5, 1, 1, 0.5, 0.5, 1, 2],
      [1, 0.5, 0.5, 1, 1, 0.5, 0.5, 0.5, 0.5, 2],
      [1.5, 0.5, 0.5, 0.5, 1, 1, 1, 2],
    ],
    bateria: 'tranquila',
    bajo: 'saltado',
    instrumentoBajo: 'bajo',
    relleno: 'contratiempo',
    instrumentoRelleno: 'guitarra',
    swing: 0,
    volumenMelodia: 0.5,
  },
  // México (decisión 153), de reserva: la tarde del Hanal Pixán, a tres por cuatro, dulce y con algo de nostalgia (guitarra y marimba); en sol menor.
  mexico: {
    bpm: [104, 114],
    pulsosPorCompas: 3,
    tonica: 43, // sol
    escala: [0, 2, 3, 5, 7, 8, 10],
    progresiones: [
      [[0, 'm'], [0, 'm'], [3, 'm'], [0, 'm'], [5, 'M'], [2, 'M'], [6, 'M'], [0, 'm']],
      [[0, 'm'], [6, 'M'], [2, 'M'], [5, 'M'], [3, 'm'], [0, 'm'], [6, 'M'], [0, 'm']],
    ],
    melodia: 'pluck',
    registro: 67,
    motivos: [
      [1, 1, 1, 1.5, 0.5, 1],
      [0.5, 0.5, 0.5, 0.5, 1, 1, 2],
      [2, 1, 1.5, 0.5, 1],
    ],
    bateria: 'tranquila',
    bajo: 'saltado',
    instrumentoBajo: 'bajo',
    relleno: 'contratiempo',
    instrumentoRelleno: 'guitarra',
    swing: 0,
    volumenMelodia: 0.5,
  },

  // Tokio (decisión 128), de reserva: la escala japonesa hirajoshi (cinco notas), el koto (punteado) despacio y con aire, sobre un arpa; en la.
  tokio: {
    bpm: [78, 86],
    pulsosPorCompas: 4,
    tonica: 57, // la
    escala: [0, 2, 3, 7, 8],
    progresiones: [
      [[0, 'm'], [0, 'm'], [8, 'M'], [8, 'M'], [5, 'm'], [0, 'm'], [7, 'm'], [0, 'm']],
      [[0, 'm'], [8, 'M'], [0, 'm'], [7, 'm'], [8, 'M'], [5, 'm'], [7, 'm'], [0, 'm']],
    ],
    melodia: 'pluck',
    registro: 64,
    motivos: [
      [1.5, 0.5, 1, 1, 0.5, 0.5, 3],
      [1, 1, 0.5, 0.5, 1, 1.5, 0.5, 2],
      [2, 0.5, 0.5, 1, 1, 3],
    ],
    bateria: 'tranquila',
    bajo: 'largo',
    instrumentoBajo: 'bajo',
    relleno: 'arpegio',
    instrumentoRelleno: 'arpa',
    swing: 0,
    volumenMelodia: 0.42,
  },
};

/** Las notas del acorde (MIDI) en todas las octavas. */
function notasDeAcorde(r: Receta, a: Acorde): number[] {
  const raiz = r.tonica + a[0];
  const notas: number[] = [];
  for (let o = -2; o <= 3; o++) for (const i of TIPOS_ACORDE[a[1]]) notas.push(raiz + i + 12 * o);
  return notas.sort((x, y) => x - y);
}

/** La escala de la melodía en su registro, quitando las que chocan (a un semitono) con el acorde. */
function escalaSobre(r: Receta, a: Acorde): number[] {
  const delAcorde = new Set(TIPOS_ACORDE[a[1]].map((i) => (((r.tonica + a[0] + i) % 12) + 12) % 12));
  const notas: number[] = [];
  for (let n = r.registro - 7; n <= r.registro + 17; n++) {
    const grado = (((n - r.tonica) % 12) + 12) % 12;
    const clase = ((n % 12) + 12) % 12;
    if (!r.escala.includes(grado) && !delAcorde.has(clase)) continue;
    const choca = !delAcorde.has(clase) && [...delAcorde].some((c) => Math.abs(c - clase) === 1 || Math.abs(c - clase) === 11);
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

/** Un pulso con swing: las corcheas a contratiempo (x,5) se retrasan. */
function conSwing(pulso: number, swing: number): number {
  const frac = pulso - Math.floor(pulso);
  return Math.abs(frac - 0.5) < 1e-6 ? pulso + swing : pulso;
}

/**
 * El MOTIVO de 2 compases: su ritmo (de la receta) y su forma (cuántos pasos
 * de escala sube o baja cada nota desde la primera). Se inventa con el azar.
 */
interface Motivo {
  ritmo: readonly number[];
  pasos: number[];
}
function inventarMotivo(azar: Azar, r: Receta): Motivo {
  const ritmo = elegir(azar, r.motivos);
  const pasos = [0];
  let p = 0;
  for (let i = 1; i < ritmo.length; i++) {
    // Pasos cortos sobre todo, algún salto; la forma sube y luego baja (un arco).
    const hacia = i < ritmo.length / 2 ? 1 : -1;
    const salto = azar() < 0.7 ? 1 : azar() < 0.6 ? 2 : 0;
    p += (azar() < 0.75 ? hacia : -hacia) * salto;
    p = Math.max(-4, Math.min(6, p));
    pasos.push(p);
  }
  return { ritmo, pasos };
}

/**
 * Una frase de 8 compases con el motivo: compases 1-2, el motivo; 3-4, el
 * motivo otra vez (anclado al acorde de ahí: se mueve con la armonía); 5-6,
 * el motivo con el final cambiado; 7-8, el principio del motivo y cierre en
 * una nota del acorde final, larga.
 */
function frase(azar: Azar, r: Receta, progresion: readonly Acorde[], motivo: Motivo, alto: number): Nota[] {
  const P = r.pulsosPorCompas;
  const notas: Nota[] = [];
  for (let trozo = 0; trozo < 4; trozo++) {
    const compas = trozo * 2;
    const acorde = progresion[compas]!;
    const escala = escalaSobre(r, acorde);
    // El ancla: una nota del acorde cerca de la altura de la frase.
    const ancla = masCerca(notasDeAcorde(r, acorde).filter((n) => n >= r.registro - 2 && n <= r.registro + 14), alto);
    const i0 = escala.indexOf(masCerca(escala, ancla));
    const ultimo = trozo === 3;
    // En el último trozo: el principio del motivo y una nota larga hasta el final.
    let ritmo: number[] = [...motivo.ritmo];
    if (ultimo) {
      ritmo = motivo.ritmo.slice(0, Math.max(motivo.ritmo.length - 3, 1));
      ritmo.push(2 * P - ritmo.reduce((s, x) => s + x, 0));
    }
    let pulso = compas * P;
    ritmo.forEach((dur, k) => {
      let paso = motivo.pasos[Math.min(k, motivo.pasos.length - 1)]!;
      // En el tercer trozo, el final del motivo cambia (no aburre).
      if (trozo === 2 && k >= ritmo.length - 3) paso += azar() < 0.5 ? 1 : -1;
      let n = escala[Math.min(Math.max(i0 + paso, 0), escala.length - 1)]!;
      // En el primer tiempo de cada compás, una nota del acorde que suena ahí.
      const acordeAhora = progresion[Math.min(Math.floor(pulso / P), progresion.length - 1)]!;
      if (Math.abs(pulso % P) < 1e-6) n = masCerca(notasDeAcorde(r, acordeAhora), n);
      // La última nota de la frase: del acorde final.
      if (ultimo && k === ritmo.length - 1) n = masCerca(notasDeAcorde(r, progresion[7]!), n);
      notas.push({ pulso: conSwing(pulso, r.swing), dur: Math.max(dur * 0.85, 0.2), midi: n, vol: r.volumenMelodia * (Number.isInteger(pulso) ? 1 : 0.85), instrumento: r.melodia });
      pulso += dur;
    });
  }
  return notas;
}

/** La batería, el bajo y el relleno de un compás. */
function base(r: Receta, a: Acorde, compas: number, siguiente: Acorde): Nota[] {
  const P = r.pulsosPorCompas;
  const p0 = compas * P;
  const raiz = r.tonica + a[0];
  const bajo = raiz - 12 + (raiz - 12 < 36 ? 12 : 0);
  const acorde = TIPOS_ACORDE[a[1]].slice(0, 3).map((i) => raiz + 12 + i);
  const notas: Nota[] = [];
  const n = (pulso: number, dur: number, midi: number, vol: number, instrumento: Instrumento) =>
    notas.push({ pulso: p0 + conSwing(pulso, r.swing), dur, midi, vol, instrumento });
  const ib = r.instrumentoBajo;
  const ir = r.instrumentoRelleno;
  const finDeFrase = compas % 4 === 3;

  // La batería.
  switch (r.bateria) {
    case 'lofi':
      n(0, 0.3, 0, 0.5, 'bombo');
      n(2.5, 0.3, 0, 0.35, 'bombo');
      n(1, 0.2, 1, 0.3, 'caja');
      n(3, 0.2, 1, 0.3, 'caja');
      for (let i = 0; i < 8; i++) n(i * 0.5, 0.1, 0, i % 2 ? 0.1 : 0.16, 'charles');
      break;
    case 'tranquila':
      n(0, 0.3, 0, 0.5, 'bombo');
      n(2, 0.3, 0, 0.35, 'bombo');
      n(1, 0.2, 1, 0.22, 'palmas');
      n(3, 0.2, 1, 0.28, 'palmas');
      for (let i = 0; i < 8; i++) n(i * 0.5, 0.1, 0, i % 2 ? 0.08 : 0.13, 'charles');
      break;
    case 'folk68':
      // 6/8 de folk-pop: pisotón en 1 y 4, palmas en 3 y 6, y el charles en cada corchea.
      n(0, 0.3, 0, 0.6, 'bombo');
      n(3, 0.3, 0, 0.5, 'bombo');
      n(2, 0.2, 0, 0.32, 'palmas');
      n(5, 0.2, 0, 0.38, 'palmas');
      for (let i = 0; i < 6; i++) n(i, 0.1, 0, i % 3 === 0 ? 0.14 : 0.09, 'charles');
      if (finDeFrase) for (const p of [4, 4.5, 5, 5.5]) n(p, 0.15, 1, 0.25, 'caja');
      break;
    case 'latina':
      n(0, 0.3, 0, 0.55, 'bombo');
      n(1.5, 0.3, 0, 0.4, 'bombo');
      n(2.5, 0.3, 0, 0.45, 'bombo');
      n(1, 0.2, 0, 0.35, 'palmas');
      n(3, 0.2, 0, 0.4, 'palmas');
      // Las palmas a contratiempo, como en la rumba.
      for (const p of [0.5, 2.5, 3.5]) n(p, 0.15, 1, 0.2, 'palmas');
      for (let i = 0; i < 16; i++) n(i * 0.25, 0.06, 0, i % 4 === 2 ? 0.12 : 0.06, 'charles');
      break;
    case 'baile':
      // A negras (el «chunda» de la pista de baile), palmas en 2 y 4, charles abierto a contratiempo.
      for (let i = 0; i < 4; i++) n(i, 0.3, 0, 0.6, 'bombo');
      n(1, 0.2, 0, 0.42, 'palmas');
      n(3, 0.2, 0, 0.42, 'palmas');
      for (let i = 0; i < 4; i++) n(i + 0.5, 0.2, 1, 0.16, 'charles');
      for (let i = 0; i < 4; i++) n(i, 0.06, 0, 0.07, 'charles');
      if (finDeFrase) for (const p of [3, 3.25, 3.5, 3.75]) n(p, 0.12, 0, 0.3, 'caja');
      break;
    case 'swing':
      n(0, 0.3, 0, 0.55, 'bombo');
      n(2, 0.3, 0, 0.5, 'bombo');
      n(2.5, 0.3, 0, 0.3, 'bombo');
      n(1, 0.2, 0, 0.42, 'caja');
      n(3, 0.2, 0, 0.42, 'caja');
      // El charles del swing: «chin, chi-ki chin».
      for (let i = 0; i < 4; i++) {
        n(i, 0.1, 0, 0.14, 'charles');
        n(i + 0.5, 0.1, 0, 0.09, 'charles');
      }
      if (finDeFrase) for (const p of [3, 3.5]) n(p, 0.15, 1, 0.3, 'caja');
      break;
    case 'maqsum':
      // El maqsum de la darbuka (con el tabal): «dum tek - tek dum - tek -» (dum, el golpe grave del medio; tek, el seco del borde).
      for (const [p, dum] of [[0, 1], [0.5, 0], [1.5, 0], [2, 1], [3, 0]] as const) n(p, 0.2, dum ? 0 : 1, dum ? 0.45 : 0.3, 'tabal');
      for (const p of [1, 2.5, 3.5]) n(p, 0.1, 1, 0.14, 'tabal');
      n(0, 0.3, 0, 0.35, 'bombo');
      n(2, 0.3, 0, 0.3, 'bombo');
      if (finDeFrase) for (const p of [3, 3.25, 3.5, 3.75]) n(p, 0.12, 1, 0.28, 'tabal');
      break;
  }
  if (r.tabal) {
    // El tabal valenciano: fuerte en el 1 y el 3, flojo en el 2 y el 4, y algún redoble.
    for (const [p, fuerte] of [[0, 1], [1, 0], [2, 1], [3, 0]] as const) n(p, 0.2, fuerte ? 0 : 1, fuerte ? 0.42 : 0.26, 'tabal');
    if (finDeFrase) for (const p of [3.5, 3.75]) n(p, 0.12, 1, 0.26, 'tabal');
  }

  // El bajo.
  switch (r.bajo) {
    case 'largo':
      n(0, 2.8, bajo, 0.42, ib);
      n(3, 0.9, bajo + 7, 0.3, ib);
      break;
    case 'sincopado':
      n(0, 1.2, bajo, 0.45, ib);
      n(1.5, 0.45, bajo, 0.35, ib);
      n(2.5, 0.9, bajo + 7, 0.38, ib);
      n(3.5, 0.45, bajo + 12, 0.3, ib);
      break;
    case 'octavas':
      // El bajo de las pistas de baile: a contratiempo, saltando de octava.
      for (let i = 0; i < 4; i++) {
        n(i + 0.5, 0.4, bajo, 0.45, ib);
        if (i % 2) n(i + 0.75, 0.2, bajo + 12, 0.28, ib);
      }
      break;
    case 'saltado':
      n(0, 1.6, bajo, 0.45, ib);
      n(2, 0.9, bajo + 7, 0.32, ib);
      n(3, 1.6, bajo, 0.42, ib);
      n(5, 0.9, bajo + 12, 0.3, ib);
      break;
    case 'paseo': {
      // Un contrabajo que pasea: raíz, tercera, quinta y una nota que lleva al acorde siguiente.
      const tercera = bajo + TIPOS_ACORDE[a[1]][1]!;
      const proxima = r.tonica + siguiente[0] - 12 + (r.tonica + siguiente[0] - 12 < 36 ? 12 : 0);
      const camino = [bajo, tercera, bajo + 7, proxima + (proxima > bajo ? -1 : 1)];
      camino.forEach((m, i) => n(i, 0.85, m, i === 0 ? 0.48 : 0.38, ib));
      break;
    }
  }

  // El relleno (los acordes).
  switch (r.relleno) {
    case 'arpegio': {
      const orden = [0, 1, 2, 1, 2, 0, 1, 2];
      for (let i = 0; i < 8; i++) n(i * 0.5, 0.45, acorde[orden[i]!]!, i % 2 ? 0.13 : 0.17, ir);
      break;
    }
    case 'rasgueo':
      for (const [p, v] of [[0, 0.2], [1, 0.12], [1.5, 0.1], [2, 0.16], [2.75, 0.1], [3.5, 0.12]] as const) for (const m of acorde) n(p, 0.3, m, v, ir);
      break;
    case 'contratiempo':
      // Los acordes cortos a contratiempo (el «chuc» del swing y del baile).
      for (let i = 0; i < 4; i++) for (const m of acorde) n(i + 0.5, 0.3, m, 0.1, ir);
      break;
    case 'quintas':
      for (const p of [0, 3]) {
        n(p, 1.2, raiz + 12, 0.14, ir);
        n(p, 1.2, raiz + 19, 0.12, ir);
        n(p + 1.5, 0.6, raiz + 24, 0.1, ir);
      }
      break;
  }
  return notas;
}

/**
 * Compone la canción de una escena con una semilla: el estilo es siempre el
 * mismo y la melodía (sus motivos) cambia con la semilla. Forma A A' B A.
 */
export function componer(estilo: Estilo, semilla: number): Cancion {
  const r = RECETAS[estilo];
  const azar = crearAzar((semilla ^ (ESTILOS.indexOf(estilo) * 0x9e3779b1)) >>> 0);
  const bpm = Math.round(r.bpm[0] + (r.bpm[1] - r.bpm[0]) * azar());
  const progresion = elegir(azar, r.progresiones);
  const P = r.pulsosPorCompas;
  const compases = 32;
  const motivoA = inventarMotivo(azar, r);
  const motivoB = inventarMotivo(azar, r);
  const a = frase(azar, r, progresion, motivoA, r.registro + 4);
  const aPrima = frase(azar, r, progresion, { ...motivoA, pasos: motivoA.pasos.map((p, i) => (i > motivoA.pasos.length / 2 ? p + 1 : p)) }, r.registro + 4);
  const b = frase(azar, r, progresion, motivoB, r.registro + 9);
  const notas: Nota[] = [];
  [a, aPrima, b, a].forEach((sec, i) => {
    for (const n of sec) notas.push({ ...n, pulso: n.pulso + i * 8 * P });
  });
  for (let k = 0; k < compases; k++) notas.push(...base(r, progresion[k % 8]!, k, progresion[(k + 1) % 8]!));
  // Ninguna nota se pasa del final (al volver a empezar se cortaría): las del último compás, más cortas.
  const total = compases * P;
  const dentro = notas.filter((n) => n.pulso < total - 0.05);
  for (const n of dentro) n.dur = Math.max(Math.min(n.dur, total - n.pulso), 0.05);
  dentro.sort((x, y) => x.pulso - y.pulso);
  return { estilo, bpm, pulsosPorCompas: P, compases, notas: dentro };
}

/** Lo que dura una canción (s). */
export function duracionCancion(c: Cancion): number {
  return (c.compases * c.pulsosPorCompas * 60) / c.bpm;
}

/** La frecuencia de una nota MIDI (Hz). */
export function frecuencia(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

/**
 * La MÚSICA DE GABI (decisión 058; Nueva York, decisión 073): las canciones que
 * generó, una por zona, en `public/musica/`. Es la que suena; la compuesta de arriba queda de
 * reserva (si un archivo no carga). Las escenas que comparten archivo siguen
 * con la misma canción al pasar de una a otra (no vuelve a empezar).
 */
/** El archivo de cada zona; `null`: aún no hay (suena la compuesta). */
export const ARCHIVO_MUSICA: Record<Estilo, string | null> = {
  cueva: 'musica/cuevas.mp3',
  grieta: 'musica/cuevas.mp3',
  montana: 'musica/montana.mp3',
  valencia: 'musica/valencia-madrid.mp3',
  madrid: 'musica/valencia-madrid.mp3',
  paris: 'musica/paris-londres.mp3',
  londres: 'musica/paris-londres.mp3',
  nuevayork: 'musica/nuevayork-roma.mp3',
  roma: 'musica/nuevayork-roma.mp3',
  // El Cairo y Tokio (decisión 128): la canción que Gabi generó para las dos.
  elcairo: 'musica/elcairo-tokio.mp3',
  tokio: 'musica/elcairo-tokio.mp3',
  // Río (decisión 130) y Sídney (140): la canción que Gabi generó para las dos.
  rio: 'musica/rio-sidney.mp3',
  sidney: 'musica/rio-sidney.mp3',
  // Marrakech (decisión 144): la canción que Gabi generó para Marruecos y Perú, que será la siguiente.
  marrakech: 'musica/marrakech-machupicchu.mp3',
  // Machu Picchu (decisión 145): la misma, la que Gabi generó para las dos.
  machupicchu: 'musica/marrakech-machupicchu.mp3',
  // Rusia (decisión 146): la canción que Gabi generó para Rusia y Grecia, que será la siguiente.
  rusia: 'musica/rusia-grecia.mp3',
  // Grecia (decisión 150): la misma, la que Gabi generó para las dos.
  grecia: 'musica/rusia-grecia.mp3',
  // China (decisión 151): la que Gabi generó para China y la India.
  china: 'musica/china-india.mp3',
  // Y la India (decisión 152), con la misma.
  india: 'musica/china-india.mp3',
  // México (decisión 153): la que Gabi generó para México y Canadá, que será la siguiente.
  mexico: 'musica/mexico-canada.mp3',
};

/** La escena de cada tramo (0 = la cueva…). */
export function estiloDelTramo(tramo: number): Estilo {
  return ESTILOS[Math.min(Math.max(tramo, 0), ESTILOS.length - 1)]!;
}
