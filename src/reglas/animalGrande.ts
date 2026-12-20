/*
 * EL ANIMAL GRANDE (decisión 141), el mini-jefe del Vía al Cielo 2D. LÓGICA PURA.
 *
 * Desde El Cairo (la pantalla 10), en un tramo de cada subida (35 m), antes de
 * una parada, aparece un animal enorme: avisa un momento y te persigue POR
 * DONDE HAS SUBIDO (tu rastro: los sitios que has pisado), a una rapidez fija,
 * algo menor que la de subir sin pararse. Si te alcanza, te quita la mitad de
 * la vida y se va. Si llegas a la parada, estás a salvo y se va. Una vez por
 * pantalla: te pille o no, ya no vuelve.
 *
 * Dónde está su tramo sale de la semilla; la persecución es de cada jugador,
 * como los osos (decisión 053).
 */
import { crearAzar, derivarSemilla } from './azar.ts';

export type EspecieGrande = 'halconGigante' | 'grullaGigante' | 'tucanGigante' | 'canguroGigante';

export const GRANDE = {
  /** Lo que quita (la mitad de la vida). */
  danio: 50,
  /** Lo que mide su tramo, hasta la parada donde se está a salvo (m). */
  tramo: 35,
  /** Lo que avisa antes de salir detrás de ti (s). */
  aviso: 3,
  /** Sale desde estos metros por debajo de donde estabas: la ventaja que te da. */
  ventaja: 4,
  /** A cuánto del cuerpo te alcanza (m). */
  radioGolpe: 1.5,
  /** Cayendo más de esto por debajo del tramo, te pierde (m); y lo que tarda en poder volver a salir (s). */
  pierde: 9,
  espera: 5,
  /** Lo más que te persigue (s). */
  dura: 90,
  /** Lo que tarda en irse (s): mientras, ya no golpea. */
  seVa: 2.5,
} as const;

/** Cómo es el de cada pantalla (por su índice): cada una, algo más rápido. */
export const GRANDES: Readonly<Record<number, { especie: EspecieGrande; rapidez: number }>> = {
  9: { especie: 'halconGigante', rapidez: 1.25 }, // El Cairo
  10: { especie: 'grullaGigante', rapidez: 1.35 }, // Tokio
  11: { especie: 'tucanGigante', rapidez: 1.42 }, // Río
  12: { especie: 'canguroGigante', rapidez: 1.5 }, // Sídney
};

/** Su tramo en una pantalla: de `y0` a la parada, `y1` (m del juego). */
export interface TramoGrande {
  indice: number;
  especie: EspecieGrande;
  rapidez: number;
  y0: number;
  y1: number;
}

/**
 * El tramo del animal grande de una pantalla: los últimos metros antes de una
 * parada (ni la primera, que se está empezando, ni la de arriba, que es la
 * meta). null si en esa pantalla no hay.
 */
export function tramoGrande(semilla: number, indice: number, paradas: readonly number[]): TramoGrande | null {
  const como = GRANDES[indice];
  const posibles = paradas.slice(1, -1);
  if (!como || posibles.length === 0) return null;
  const azar = crearAzar(derivarSemilla(semilla, 7500 + indice));
  const y1 = posibles[Math.floor(azar() * posibles.length)]!;
  return { indice, ...como, y0: y1 - GRANDE.tramo, y1 };
}

interface Punto {
  x: number;
  y: number;
  z: number;
}

export type FaseGrande = 'espera' | 'avisa' | 'persigue' | 'seVa';

export interface EstadoGrande {
  tramos: readonly TramoGrande[];
  /** Las pantallas en las que ya ha salido (no repite). */
  hechos: Set<number>;
  fase: FaseGrande;
  /** El tramo en el que está persiguiendo (null en la espera). */
  tramo: TramoGrande | null;
  /** Lo que lleva en esta fase (s). */
  t: number;
  /** Dónde va: sobre el rastro, a la altura de los pies de quien lo dejó. */
  x: number;
  y: number;
  z: number;
  /** Hacia dónde mira (rad, 0 = +z). */
  rumbo: number;
  /** Los sitios que ha pisado el jugador y por los que aún no ha pasado el animal. */
  rastro: Punto[];
  /** El último sitio del que salió y lo que lleva andado hacia el siguiente (para los saltos del canguro). */
  desde: Punto;
  /** Lo que falta para poder volver a salir, si te perdió (s). */
  descansa: number;
}

export function crearEstadoGrande(tramos: readonly TramoGrande[]): EstadoGrande {
  const cero = { x: 0, y: 0, z: 0 };
  return { tramos, hechos: new Set(), fase: 'espera', tramo: null, t: 0, ...cero, rumbo: 0, rastro: [], desde: cero, descansa: 0 };
}

export interface PasoGrande {
  /** Acaba de aparecer (para el aviso y el sonido). */
  aparece: boolean;
  /** Acaba de salir detrás de ti. */
  persigue: boolean;
  /** Te ha alcanzado. */
  golpea: boolean;
  /** Has llegado a la parada: a salvo. */
  aSalvo: boolean;
  /** Te ha perdido (te has caído) o se ha cansado. */
  tePierde: boolean;
}

/** A quién persigue: dónde está, si pisa algo y si se le puede golpear. */
export interface Presa extends Punto {
  enSuelo: boolean;
  /** Protegido (acaba de recibir otro golpe) o sin vida. */
  protegido: boolean;
}

const distancia = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

function irse(g: EstadoGrande): void {
  g.fase = 'seVa';
  g.t = 0;
}

/**
 * Un paso del animal grande. `presa`: el jugador, o null si no está (en un
 * viaje, reapareciendo). `indice`: la pantalla en la que está.
 */
export function pasoGrande(g: EstadoGrande, presa: Presa | null, indice: number, paso: number): PasoGrande {
  const r: PasoGrande = { aparece: false, persigue: false, golpea: false, aSalvo: false, tePierde: false };
  if (g.tramos.length === 0) return r;
  g.descansa = Math.max(g.descansa - paso, 0);
  g.t += paso;

  if (g.fase === 'seVa') {
    if (g.t >= GRANDE.seVa) {
      g.fase = 'espera';
      g.tramo = null;
    }
    return r;
  }
  if (g.fase === 'espera') {
    if (!presa || !presa.enSuelo || g.descansa > 0 || g.hechos.has(indice)) return r;
    const tramo = g.tramos.find((x) => x.indice === indice && presa.y >= x.y0 && presa.y < x.y1 - GRANDE.tramo / 2);
    if (!tramo) return r;
    Object.assign(g, { fase: 'avisa', tramo, t: 0, x: presa.x, y: presa.y - GRANDE.ventaja, z: presa.z });
    g.desde = { x: g.x, y: g.y, z: g.z };
    g.rastro = [{ x: presa.x, y: presa.y, z: presa.z }];
    r.aparece = true;
    return r;
  }

  const tramo = g.tramo!;
  // Ha desaparecido (sin vida, en un viaje, en otra pantalla) o se ha caído muy abajo: le pierde, y podrá volver a salir.
  if (!presa || indice !== tramo.indice || presa.y < tramo.y0 - GRANDE.pierde) {
    g.descansa = GRANDE.espera;
    r.tePierde = presa !== null;
    irse(g);
    return r;
  }
  // El rastro: cada sitio nuevo que pisa (separados: andando por uno ancho no se llena).
  const ultimo = g.rastro[g.rastro.length - 1] ?? g.desde;
  if (presa.enSuelo && distancia(presa, ultimo) > 1) g.rastro.push({ x: presa.x, y: presa.y, z: presa.z });
  if (presa.enSuelo && presa.y >= tramo.y1 - 0.6) {
    g.hechos.add(tramo.indice);
    r.aSalvo = true;
    irse(g);
    return r;
  }
  if (g.fase === 'avisa') {
    if (g.t >= GRANDE.aviso) {
      g.fase = 'persigue';
      g.t = 0;
      r.persigue = true;
    }
    return r;
  }
  // Detrás, por el rastro; al final de él, derecho a por ti.
  let queda = tramo.rapidez * paso;
  while (queda > 1e-9) {
    const meta = g.rastro[0] ?? presa;
    const d = distancia(g, meta);
    if (d > 1e-6) g.rumbo = Math.abs(meta.x - g.x) + Math.abs(meta.z - g.z) > 0.05 ? Math.atan2(meta.x - g.x, meta.z - g.z) : g.rumbo;
    if (d > queda) {
      const f = queda / d;
      g.x += (meta.x - g.x) * f;
      g.y += (meta.y - g.y) * f;
      g.z += (meta.z - g.z) * f;
      break;
    }
    g.x = meta.x;
    g.y = meta.y;
    g.z = meta.z;
    queda -= d;
    if (g.rastro.length === 0) break;
    g.desde = g.rastro.shift()!;
  }
  if (!presa.protegido && distancia(g, presa) <= GRANDE.radioGolpe) {
    g.hechos.add(tramo.indice);
    r.golpea = true;
    irse(g);
  } else if (g.t > GRANDE.dura) {
    g.hechos.add(tramo.indice);
    r.tePierde = true;
    irse(g);
  }
  return r;
}

/** Los metros que le faltan para alcanzarte, por tu rastro (null si no te persigue). Para el marcador. */
export function ventajaGrande(g: EstadoGrande, presa: Punto): number | null {
  if (g.fase !== 'persigue') return null;
  let total = 0;
  let antes: Punto = g;
  for (const p of g.rastro) {
    total += distancia(antes, p);
    antes = p;
  }
  return total + distancia(antes, presa);
}

/** Lo que lleva hecho del trecho entre dos sitios pisados (0-1) y lo que mide: para los saltos del canguro. */
export function trechoGrande(g: EstadoGrande, presa: Punto): { f: number; largo: number } {
  const meta = g.rastro[0] ?? presa;
  const largo = distancia(g.desde, meta);
  return { f: largo > 0.01 ? Math.min(distancia(g.desde, g) / largo, 1) : 0, largo };
}
