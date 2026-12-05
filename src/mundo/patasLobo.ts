/*
 * CÓMO SE MUEVEN LAS PATAS DEL LOBO al andar (decisión 116): cinemática
 * inversa, como en los juegos. En vez de girar cada articulación «a ojo», se
 * decide DÓNDE VA LA ZARPA y se calcula cómo doblar la pata para llegar:
 *
 * - Media vuelta del paso, APOYADA: la zarpa en el suelo, de delante hacia
 *   atrás (empuja al lobo).
 * - La otra media, EN EL AIRE: sube, va hacia delante y baja.
 *
 * Cada pata tiene tres trozos. El último (metatarso o cuartilla) se inclina con
 * una regla sencilla y los otros dos se resuelven con el triángulo de la
 * cadera, la rodilla y el corvejón (ley del coseno). La rodilla de atrás queda
 * siempre DELANTE de la línea cadera → corvejón (como la de un lobo, no como la
 * de una persona) y el codo de delante, DETRÁS.
 *
 * Todo en el plano de lado del lobo: `y` hacia arriba y `z` hacia delante.
 * Los ángulos, en radianes desde la vertical: + = lo de abajo va hacia atrás.
 * Lógica pura (sin Three.js): se prueba en patasLobo.test.ts.
 */

export type Punto2 = { y: number; z: number };
export type Angulos = [number, number, number];

export interface Pata {
  /** Dónde empieza (la cadera o el hombro). */
  cadera: Punto2;
  /** Lo que mide cada trozo (m). */
  largos: readonly [number, number, number];
  /** De delante: el codo se dobla hacia atrás. De atrás: la rodilla, hacia delante. */
  delante: boolean;
  /** Cómo está de pie (ángulos relativos: cada uno respecto al trozo de arriba). */
  dePie: readonly [number, number, number];
}

/** La pata de atrás: muslo, tibia y metatarso (la cadera, a 50 cm del suelo). */
export const PATA_TRASERA: Pata = { cadera: { y: 0.5, z: -0.38 }, largos: [0.19, 0.2, 0.14], delante: false, dePie: [-0.45, 1.05, -0.55] };
/** La de delante: brazo, antebrazo y cuartilla (el hombro, también a 50 cm). */
export const PATA_DELANTERA: Pata = { cadera: { y: 0.5, z: 0.32 }, largos: [0.15, 0.26, 0.1], delante: true, dePie: [0.6, -0.7, -0.15] };

/** Hacia dónde apunta un trozo con ángulo absoluto `a` (hacia abajo, girado hacia atrás). */
const dir = (a: number): Punto2 => ({ y: -Math.cos(a), z: -Math.sin(a) });

/** Dónde quedan la rodilla, el corvejón y la zarpa con estos ángulos relativos. */
export function puntosPata(p: Pata, rel: readonly number[]): [Punto2, Punto2, Punto2] {
  let a = 0;
  let q = p.cadera;
  const puntos: Punto2[] = [];
  for (let k = 0; k < 3; k++) {
    a += rel[k]!;
    const d = dir(a);
    q = { y: q.y + d.y * p.largos[k], z: q.z + d.z * p.largos[k] };
    puntos.push(q);
  }
  return puntos as [Punto2, Punto2, Punto2];
}

/** El ángulo absoluto de la línea que va de `a` a `b`. */
const anguloDe = (a: Punto2, b: Punto2) => Math.atan2(-(b.z - a.z), -(b.y - a.y));

/**
 * Los ángulos relativos para que la zarpa quede en `pie` con el último trozo
 * inclinado `ultimo` (absoluto). Si no llega, la pata se estira hacia allí.
 */
export function doblarPata(p: Pata, pie: Punto2, ultimo: number): Angulos {
  const [l1, l2, l3] = p.largos;
  const d3 = dir(ultimo);
  const w = { y: pie.y - d3.y * l3, z: pie.z - d3.z * l3 };
  const h = p.cadera;
  const d = Math.min(Math.max(Math.hypot(w.y - h.y, w.z - h.z), Math.abs(l1 - l2) + 1e-4), l1 + l2 - 1e-6);
  const linea = anguloDe(h, w);
  const alfa = Math.acos(Math.min(Math.max((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1), 1));
  // Atrás: el muslo, hacia delante (ángulo menor) y la rodilla queda delante. Delante: al revés.
  const a1 = p.delante ? linea + alfa : linea - alfa;
  const dk = dir(a1);
  const rodilla = { y: h.y + dk.y * l1, z: h.z + dk.z * l1 };
  const a2 = anguloDe(rodilla, w);
  return [a1, a2 - a1, ultimo - a2];
}

/** El ángulo absoluto del último trozo con unos ángulos relativos. */
export const ultimoDe = (rel: readonly number[]) => rel[0]! + rel[1]! + rel[2]!;

export interface Paso {
  /** Dónde va la zarpa. */
  pie: Punto2;
  /** Cuánto está levantada (0 apoyada, 1 lo más alto). */
  levanta: number;
}

/**
 * Dónde va la zarpa en el momento `u` del paso (0..1: la primera mitad,
 * apoyada; la segunda, en el aire). `neutro`: dónde pisa de pie. `zancada`:
 * lo que avanza (m); `altura`: lo que sube (m).
 */
export function pasoDeLaPata(neutro: Punto2, u: number, zancada: number, altura: number): Paso {
  const t = u - Math.floor(u);
  if (t < 0.5) return { pie: { y: neutro.y, z: neutro.z + zancada / 2 - zancada * (t / 0.5) }, levanta: 0 };
  const w = (t - 0.5) / 0.5;
  const suave = w * w * (3 - 2 * w);
  const levanta = Math.sin(Math.PI * w);
  return { pie: { y: neutro.y + altura * levanta, z: neutro.z - zancada / 2 + zancada * suave }, levanta };
}

/**
 * Los ángulos de una pata andando: la zarpa sigue su paso y el último trozo se
 * inclina con ella. Detrás del cuerpo (zarpa atrás), se inclina hacia atrás. En
 * el aire, la cuartilla de delante cuelga hacia atrás (la muñeca doblada) y el
 * metatarso de atrás, algo hacia delante. `subida`: lo que sube el cuerpo en
 * ese momento (la zarpa apoyada sigue en el suelo).
 */
export function pataAndando(p: Pata, u: number, zancada: number, altura: number, subida = 0): Angulos {
  const n = puntosPata(p, p.dePie)[2];
  // Si el cuerpo sube `subida` (el vaivén del trote), la zarpa, para seguir en el suelo, queda más abajo respecto a él.
  const neutro = { y: n.y - subida, z: n.z };
  const { pie, levanta } = pasoDeLaPata(neutro, u, zancada, altura);
  const base = ultimoDe(p.dePie);
  const ultimo = base - 1.1 * (pie.z - neutro.z) + (p.delante ? 1.9 : -0.5) * levanta;
  return doblarPata(p, pie, ultimo);
}
