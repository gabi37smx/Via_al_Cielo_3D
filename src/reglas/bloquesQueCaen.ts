/*
 * LOS BLOQUES QUE SE CAEN (decisión 141). LÓGICA PURA.
 *
 * Desde El Cairo (la pantalla 10), algunos salientes están agrietados: al
 * pisarlos (o al colgarse de ellos) tiemblan un momento y se caen; a los 3 s
 * vuelven. Qué salientes son sale de la semilla: los mismos para todos los de
 * la sala. Pero CUÁNDO se cae cada uno es de cada jugador, como los osos
 * (decisión 053): a uno se le puede caer el bloque en el que otro sigue de pie.
 *
 * Nunca hay dos seguidos, ni lo son los descansillos, ni el primero ni el
 * último de cada trozo (el que sube a la parada), ni los del tramo en el que
 * persigue el animal grande (animalGrande.ts): las dos cosas, nunca a la vez.
 *
 * Al mundo no se le cambia nada: `sueloSinCaidos` envuelve el suelo y, donde
 * hay un bloque caído, mira qué hay debajo.
 */
import { CONFIG } from '../config.ts';
import type { Escalador, Suelo } from '../jugador/control.ts';
import { crearAzar, derivarSemilla } from './azar.ts';

export const BLOQUES = {
  /** Lo que falta hasta que vuelve, desde que se cae (s). */
  vuelve: 3,
  /** Si al volver hay alguien en su sitio, espera y lo mira otra vez (s). */
  reintento: 0.3,
} as const;

/** Lo difícil que es cada pantalla (por su índice): cada una, un poco más que la de antes. */
export interface DurezaBloques {
  /** Qué parte de los salientes se cae (0-1), más o menos. */
  parte: number;
  /** Lo que tiembla antes de caerse (s). */
  tiembla: number;
}
export const DUREZA_BLOQUES: Readonly<Record<number, DurezaBloques>> = {
  9: { parte: 0.14, tiembla: 1.6 }, // El Cairo
  10: { parte: 0.16, tiembla: 1.4 }, // Tokio
  11: { parte: 0.18, tiembla: 1.2 }, // Río
  12: { parte: 0.2, tiembla: 1 }, // Sídney
  13: { parte: 0.22, tiembla: 0.85 }, // Marrakech
  14: { parte: 0.24, tiembla: 0.7 }, // Machu Picchu
  15: { parte: 0.26, tiembla: 0.6 }, // Rusia
  16: { parte: 0.28, tiembla: 0.52 }, // Grecia
  17: { parte: 0.3, tiembla: 0.45 }, // China
  18: { parte: 0.2, tiembla: 0.4 }, // la India: de toda la subida (en dos de sus cuatro trozos no hay: el viento y la cobra); en los otros dos, más de un tercio, los que caben sin dos seguidos
  19: { parte: 0.22, tiembla: 0.36 }, // México: lo mismo (todos los que caben donde no hay viento ni alebrije), temblando un poco menos
};

/** Un bloque que se cae: su caja en el mundo. */
export interface Bloque {
  /** pantalla × 1000 + su puesto en la subida. */
  id: number;
  indice: number;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  /** Su cara de arriba y su grosor (m). */
  y: number;
  grosor: number;
  tiembla: number;
}

/** Desde qué pantalla se rellenan los que no caben en su franja (Rusia, decisión 146): las de antes, como estaban. */
const DESDE_RELLENO = 15;

/** Un saliente de la subida, visto desde aquí: su caja (en el mundo) y si puede caerse. */
export interface Candidato {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y: number;
  grosor: number;
  descansillo: boolean;
}

/**
 * Los bloques que se caen de una pantalla. `paradas`: las alturas donde se
 * descansa (parten la subida en trozos); `tranquilos`: el tramo del animal
 * grande y el del viento, donde no hay ninguno; `apartadoDe`: los fragmentos (en su saliente
 * hay que poder pararse).
 */
export function generarBloques(semilla: number, indice: number, salientes: readonly Candidato[], paradas: readonly number[], tranquilos: readonly { y0: number; y1: number }[], apartadoDe: readonly { x: number; y: number; z: number }[] = []): Bloque[] {
  const dureza = DUREZA_BLOQUES[indice];
  if (!dureza) return [];
  const azar = crearAzar(derivarSemilla(semilla, 7000 + indice));
  const trozo = (y: number) => paradas.findIndex((p) => y < p);
  const puede = (s: Candidato, i: number): boolean => {
    const antes = salientes[i - 1];
    const despues = salientes[i + 1];
    if (s.descansillo || !antes || !despues || trozo(antes.y) !== trozo(s.y) || trozo(despues.y) !== trozo(s.y)) return false;
    if (tranquilos.some((t) => s.y > t.y0 - 3 && s.y < t.y1 + 0.1)) return false;
    return !apartadoDe.some((f) => f.x > s.x0 && f.x < s.x1 && f.z > s.z0 && f.z < s.z1 && f.y > s.y && f.y < s.y + 2.5);
  };
  const posibles = salientes.map((s, i) => ({ s, i })).filter(({ s, i }) => puede(s, i));
  const cuantos = Math.round(salientes.length * dureza.parte);
  // Repartidos a lo alto: uno por cada franja de los que pueden, sin dos seguidos.
  const elegidos = new Set<number>();
  for (let k = 0; k < cuantos; k++) {
    const franja = posibles.slice(Math.floor((k * posibles.length) / cuantos), Math.floor(((k + 1) * posibles.length) / cuantos)).filter(({ i }) => !elegidos.has(i - 1) && !elegidos.has(i + 1));
    const n = azar();
    if (franja.length > 0) elegidos.add(franja[Math.floor(n * franja.length)]!.i);
  }
  // Desde Rusia (decisión 146), los que no cupieron en su franja se buscan entre los demás que pueden (sin dos seguidos).
  if (indice >= DESDE_RELLENO)
    while (elegidos.size < cuantos) {
      const libres = posibles.filter(({ i }) => !elegidos.has(i) && !elegidos.has(i - 1) && !elegidos.has(i + 1));
      if (libres.length === 0) break;
      elegidos.add(libres[Math.floor(azar() * libres.length)]!.i);
    }
  return [...elegidos].map((i) => {
    const s = salientes[i]!;
    return { id: indice * 1000 + i, indice, x0: s.x0, x1: s.x1, z0: s.z0, z1: s.z1, y: s.y, grosor: s.grosor, tiembla: dureza.tiembla };
  });
}

/** Los bloques de un jugador que no están quietos: cuánto llevan desde que los pisó (s). */
export interface EstadoBloques {
  bloques: readonly Bloque[];
  /** id → segundos desde que empezó a temblar. */
  tocados: Map<number, number>;
}

export function crearEstadoBloques(bloques: readonly Bloque[]): EstadoBloques {
  return { bloques, tocados: new Map() };
}

export type FaseBloque = 'quieto' | 'tiembla' | 'caido';

/** Cómo está un bloque y cuánto lleva así (s). */
export function faseBloque(e: EstadoBloques, b: Bloque): { fase: FaseBloque; t: number } {
  const t = e.tocados.get(b.id);
  if (t === undefined) return { fase: 'quieto', t: 0 };
  return t < b.tiembla ? { fase: 'tiembla', t } : { fase: 'caido', t: t - b.tiembla };
}

const encima = (b: Bloque, x: number, z: number, margen = 0) => x >= b.x0 - margen && x <= b.x1 + margen && z >= b.z0 - margen && z <= b.z1 + margen;

/** El bloque (de los que se caen) con la cara de arriba en `y` bajo (x, z), o undefined. */
export function bloqueEn(e: EstadoBloques, x: number, z: number, y: number): Bloque | undefined {
  return e.bloques.find((b) => Math.abs(b.y - y) < 1e-6 && encima(b, x, z));
}

const C = CONFIG.escalador;
/** ¿Ocupa el cuerpo el sitio del bloque? (con un poco de margen: que no reaparezca dentro de nadie) */
function estorba(b: Bloque, e: Escalador): boolean {
  return encima(b, e.x, e.z, C.radio + 0.1) && e.y < b.y - 1e-6 && e.y + C.alto > b.y - b.grosor - 0.1;
}

export interface PasoBloques {
  /** Los que acaban de empezar a temblar, de caerse y de volver. */
  tiemblan: Bloque[];
  caen: Bloque[];
  vuelven: Bloque[];
}

/**
 * Un paso: el bloque que se pisa (o del que se cuelga) empieza a temblar; los
 * que tiemblan se caen, aunque ya no haya nadie; y los caídos vuelven. Si se
 * cae el bloque del que se colgaba, se suelta.
 */
export function pasoBloques(st: EstadoBloques, e: Escalador, paso: number): PasoBloques {
  const r: PasoBloques = { tiemblan: [], caen: [], vuelven: [] };
  if (st.bloques.length === 0) return r;
  for (const [id, antes] of st.tocados) {
    const b = st.bloques.find((x) => x.id === id)!;
    let t = antes + paso;
    if (antes < b.tiembla && t >= b.tiembla) {
      r.caen.push(b);
      // Se pisaba: ya no hay suelo; el paso siguiente del escalador empieza a caer. Colgado o trepando, se suelta.
      if (e.agarre && Math.abs(e.agarre.y - b.y) < 1e-6 && encima(b, e.agarre.arribaX, e.agarre.arribaZ, 0.1)) {
        e.agarre = null;
        e.trepar = 0;
        e.sinAgarre = C.esperaReagarre;
        e.enSuelo = false;
        e.saltosAereos = 1;
        e.postura = 'cayendo';
      }
    }
    if (t >= b.tiembla + BLOQUES.vuelve) {
      if (estorba(b, e)) t = b.tiembla + BLOQUES.vuelve - BLOQUES.reintento;
      else {
        st.tocados.delete(id);
        r.vuelven.push(b);
        continue;
      }
    }
    st.tocados.set(id, t);
  }
  const pisa = e.agarre ? bloqueEn(st, e.agarre.arribaX, e.agarre.arribaZ, e.agarre.y) : e.enSuelo ? bloqueEn(st, e.x, e.z, e.y) : undefined;
  if (pisa && !st.tocados.has(pisa.id)) {
    st.tocados.set(pisa.id, 0);
    r.tiemblan.push(pisa);
  }
  return r;
}

/**
 * El suelo del mundo sin los bloques que se le han caído a este jugador. Lo
 * que dice cada pregunta es lo del mundo, salvo que sea la cara de arriba de
 * un bloque caído: entonces, lo que haya debajo. `tiembla` y `falta` son para
 * el cerebro de los rivales del ordenador (no se para en uno que tiembla, y
 * espera a que vuelva el que falta).
 */
export function sueloSinCaidos(suelo: Suelo, st: EstadoBloques): Suelo {
  if (st.bloques.length === 0) return suelo;
  const caido = (x: number, z: number, y: number) => {
    const b = bloqueEn(st, x, z, y);
    return b !== undefined && faseBloque(st, b).fase === 'caido';
  };
  return Object.assign(
    (x: number, z: number, techo: number) => {
      let y = suelo(x, z, techo);
      if (st.tocados.size > 0) for (let k = 0; k < 3 && caido(x, z, y); k++) y = suelo(x, z, y - 1e-3);
      return y;
    },
    {
      ...(suelo.resbala && { resbala: suelo.resbala }),
      ...(suelo.patina && { patina: suelo.patina }),
      ...(suelo.grosor && { grosor: suelo.grosor }),
      ...(suelo.techo && { techo: suelo.techo }),
      tiembla: (x: number, z: number, y: number) => bloqueEn(st, x, z, y) !== undefined,
      falta: (x: number, z: number, y: number) => st.tocados.size > 0 && caido(x, z, y),
    },
  );
}
