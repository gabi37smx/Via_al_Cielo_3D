/*
 * EL ANIMAL GRANDE (decisión 141), el mini-jefe del Vía al Cielo 2D. LÓGICA PURA.
 *
 * Desde El Cairo (la pantalla 10), en un tramo de cada subida (35 m, hasta una
 * parada), un animal enorme avisa un momento y va A POR TI hasta el final del
 * tramo. Nunca se queda a más de 5 m: SUBIENDO te alejas lo que subes, y todo
 * el rato se te va acercando, a una rapidez fija. Si te alcanza, te quita la
 * mitad de la vida, retrocede y vuelve a por ti (las siguientes veces quita
 * menos). Al llegar a la parada estás a salvo y desiste. Una vez por pantalla.
 *
 * Dónde está su tramo sale de la semilla; la persecución es de cada jugador,
 * como los osos (decisión 053).
 */
import { crearAzar, derivarSemilla } from './azar.ts';

export type EspecieGrande = 'halconGigante' | 'grullaGigante' | 'tucanGigante' | 'canguroGigante' | 'monoGigante' | 'condorGigante' | 'tigreGigante' | 'minotauroGigante' | 'dragonGigante' | 'cobraGigante' | 'alebrijeGigante';

export const GRANDE = {
  /** Lo que quita la primera vez que te alcanza (la mitad de la vida) y las siguientes. */
  danio: 50,
  danioOtra: 15,
  /** Lo que mide su tramo, hasta la parada donde se está a salvo (m). */
  tramo: 35,
  /** Lo que avisa antes de ir a por ti (s). */
  aviso: 3,
  /** Lo más que se queda atrás (m): por deprisa que subas, no te lo quitas de encima. Y lo que retrocede tras darte. */
  atras: 5,
  /** Cayendo más de esto por debajo del tramo, te pierde (m); y lo que tarda en poder volver a salir (s). */
  pierde: 9,
  espera: 5,
  /** Lo más que te persigue (s). */
  dura: 120,
  /** Cada cuánto ruge mientras te persigue (s). */
  ruge: 6,
  /** Lo que tarda en irse (s): mientras, ya no golpea. */
  seVa: 2.5,
} as const;

/** Cómo es el de cada pantalla (por su índice) y los metros que se te acerca por segundo: cada una, algo más. */
export const GRANDES: Readonly<Record<number, { especie: EspecieGrande; rapidez: number }>> = {
  9: { especie: 'halconGigante', rapidez: 0.7 }, // El Cairo
  10: { especie: 'grullaGigante', rapidez: 0.76 }, // Tokio
  11: { especie: 'tucanGigante', rapidez: 0.82 }, // Río
  12: { especie: 'canguroGigante', rapidez: 0.88 }, // Sídney
  13: { especie: 'monoGigante', rapidez: 0.94 }, // Marrakech
  14: { especie: 'condorGigante', rapidez: 1 }, // Machu Picchu
  15: { especie: 'tigreGigante', rapidez: 1.06 }, // Rusia
  16: { especie: 'minotauroGigante', rapidez: 1.12 }, // Grecia
  17: { especie: 'dragonGigante', rapidez: 1.18 }, // China
  18: { especie: 'cobraGigante', rapidez: 1.24 }, // la India
  19: { especie: 'alebrijeGigante', rapidez: 1.27 }, // México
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
  /** Lo que le falta para alcanzarte (m). */
  hueco: number;
  /** Dónde pisabas la última vez: lo que subas desde ahí es lo que te alejas. */
  pisada: number;
  /** Las veces que te ha dado. */
  golpes: number;
  /** Lo que falta para poder volver a salir, si te perdió (s). */
  descansa: number;
}

export function crearEstadoGrande(tramos: readonly TramoGrande[]): EstadoGrande {
  return { tramos, hechos: new Set(), fase: 'espera', tramo: null, t: 0, hueco: GRANDE.atras, pisada: 0, golpes: 0, descansa: 0 };
}

export interface PasoGrande {
  /** Acaba de aparecer (para el aviso y el sonido). */
  aparece: boolean;
  /** Ruge: al salir a por ti y, de vez en cuando, persiguiéndote. */
  ruge: boolean;
  /** Te ha alcanzado: lo que quita (0: no). */
  golpea: number;
  /** Has llegado a la parada: a salvo, desiste. */
  aSalvo: boolean;
  /** Te ha perdido (te has caído) o se ha cansado. */
  tePierde: boolean;
}

/** A quién persigue: a qué altura está, si pisa algo y si se le puede golpear. */
export interface Presa {
  y: number;
  enSuelo: boolean;
  /** Protegido (acaba de recibir otro golpe) o sin vida. */
  protegido: boolean;
}

function irse(g: EstadoGrande): void {
  // Si ya te ha dado, esta pantalla está hecha: no vuelve a salir (ni al reaparecer).
  if (g.golpes > 0) g.hechos.add(g.tramo!.indice);
  g.fase = 'seVa';
  g.t = 0;
}

/**
 * Un paso del animal grande. `presa`: el jugador, o null si no está (en un
 * viaje, reapareciendo). `indice`: la pantalla en la que está.
 */
export function pasoGrande(g: EstadoGrande, presa: Presa | null, indice: number, paso: number): PasoGrande {
  const r: PasoGrande = { aparece: false, ruge: false, golpea: 0, aSalvo: false, tePierde: false };
  if (g.tramos.length === 0) return r;
  g.descansa = Math.max(g.descansa - paso, 0);
  const antes = g.t;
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
    Object.assign(g, { fase: 'avisa', tramo, t: 0, hueco: GRANDE.atras, pisada: presa.y, golpes: 0 });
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
  if (presa.enSuelo && presa.y >= tramo.y1 - 0.6) {
    g.hechos.add(tramo.indice);
    r.aSalvo = true;
    irse(g);
    return r;
  }
  // Te alejas lo que subes, de pisada en pisada (saltando en el sitio, nada).
  if (presa.enSuelo) {
    if (presa.y > g.pisada) g.hueco = Math.min(g.hueco + presa.y - g.pisada, GRANDE.atras);
    g.pisada = presa.y;
  }
  if (g.fase === 'avisa') {
    if (g.t >= GRANDE.aviso) {
      g.fase = 'persigue';
      g.t = 0;
      r.ruge = true;
    }
    return r;
  }
  if (Math.floor(antes / GRANDE.ruge) < Math.floor(g.t / GRANDE.ruge)) r.ruge = true;
  g.hueco = Math.max(g.hueco - tramo.rapidez * paso, 0);
  if (g.hueco === 0 && !presa.protegido) {
    r.golpea = g.golpes === 0 ? GRANDE.danio : GRANDE.danioOtra;
    g.golpes++;
    g.hueco = GRANDE.atras;
  } else if (g.t > GRANDE.dura) {
    g.hechos.add(tramo.indice);
    r.tePierde = true;
    irse(g);
  }
  return r;
}

/** Los metros que le faltan para alcanzarte (null si no te persigue). Para el marcador. */
export function ventajaGrande(g: EstadoGrande): number | null {
  return g.fase === 'persigue' ? g.hueco : null;
}
