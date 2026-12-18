/*
 * Los TUCANES de Río (decisión 130; en el 2D, «tucanes» que quitan 10).
 * LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Como los gallos y las grullas, vuelan de lado a lado por la cara que se
 * sube, por encima de un peldaño y a la altura del cuerpo (decisión 099). Pero
 * van EN GRUPITOS de dos o tres, en fila y deprisa: cuando ha pasado el
 * primero, aún faltan los otros. Quien se lleva un golpe queda protegido un
 * momento (como con los demás animales): el grupo entero quita una sola vez.
 * Salen solo de la semilla y del tiempo: en una sala todos ven los mismos.
 */
import { crearAzar, derivarSemilla, entre } from './azar.ts';
import { elegirCarril, idaYVuelta, type Estorbo } from './esquivar.ts';
import { CIMA_RIO, PARADAS_CORCOVADO, PARADAS_RIO, aMundoRio, caraCorcovado, zCaraSalienteCorcovado, type Corcovado } from './rio.ts';

export const TUCANES = {
  /** Cuántos grupitos hay en la montaña. */
  grupos: 8,
  /** Vida que quita (como en el 2D). */
  danio: 10,
  /** Distancia (m) al centro del cuerpo para que golpee. */
  radioGolpe: 0.8,
  /** Lo que ocupa uno (m): de ahí lo que se aparta de los salientes y los miradores (decisiones 086 y 099). */
  radio: 0.42,
  /** Lo que va cada uno por detrás del anterior (m). */
  separacion: 1.5,
} as const;

export interface Tucan {
  id: number;
  /** Su grupito y su puesto en la fila (0, el primero). */
  grupo: number;
  puesto: number;
  /** Altura media de vuelo (m del juego): a la altura del cuerpo sobre su peldaño. */
  y: number;
  /** Por dónde va (z del marco de Río): encima del peldaño, a media profundidad. */
  z: number;
  /** De dónde a dónde va de lado (x del marco de Río): el hueco libre alrededor de su peldaño. */
  u0: number;
  u1: number;
  /** Velocidad de lado (m/s). */
  rapidez: number;
  /** Dónde está de su ida y vuelta al empezar (0-1). */
  fase: number;
  /** Cuánto sube y baja mientras vuela (m). */
  vaiven: number;
}

/** Dónde está el tucán (en el mundo) y hacia qué lado vuela (+1 hacia +x, −1 hacia −x). */
export interface PosicionTucan {
  x: number;
  y: number;
  z: number;
  sentido: 1 | -1;
}

/** Lo que sale de la cara de la montaña: los salientes, los miradores y la terraza. */
function estorbosCorcovado(t: Corcovado): Estorbo[] {
  return [
    ...t.salientes.map((s) => ({ u0: s.u - s.ancho / 2, u1: s.u + s.ancho / 2, y0: s.y - s.grosor, y1: s.y, fuera: zCaraSalienteCorcovado(s) - s.fondo })),
    ...PARADAS_CORCOVADO.map((p) => ({ u0: p.u0, u1: p.u1, y0: p.y - p.grosor, y1: p.y, fuera: p.z0 })),
  ];
}

/** Los tucanes, en `grupos` grupitos repartidos por la altura de la montaña: ni junto al suelo ni pegados a los miradores (ahí se descansa). */
export function generarTucanes(semilla: number, t: Corcovado, grupos: number = TUCANES.grupos): Tucan[] {
  const azar = crearAzar(derivarSemilla(semilla, 3000 + t.indice));
  const estorbos = estorbosCorcovado(t);
  const cara = (_u: number, y: number) => caraCorcovado(y).z;
  const peldanos = t.salientes
    .filter((s) => s.tipo !== 'descansillo' && s.y > t.base + 9 && s.y < CIMA_RIO - 6 && PARADAS_RIO.every((p) => s.y + 1 < p - 3 || s.y + 1 > p + 3))
    .map((s) => estorbos[t.salientes.indexOf(s)]!);
  const tucanes: Tucan[] = [];
  for (let i = 0; i < grupos; i++) {
    const franja = Math.floor((peldanos.length * (i + azar())) / grupos);
    const c = elegirCarril(peldanos, franja, estorbos, cara, TUCANES.radio, azar, { minimo: 7, bueno: 16, intentos: 10, alcance: 16 });
    const rapidez = entre(azar, 3.6, 5);
    const fase = azar();
    const cuantos = azar() < 0.5 ? 2 : 3;
    if (!c) continue;
    // En fila: cada uno va por el mismo camino, un poco por detrás.
    const vuelta = 2 * (c.u1 - c.u0);
    for (let k = 0; k < cuantos; k++) {
      const f = fase - (k * TUCANES.separacion) / vuelta;
      tucanes.push({ id: t.indice * 100 + i * 3 + k, grupo: i, puesto: k, y: c.y, z: c.z, u0: c.u0, u1: c.u1, rapidez, fase: f - Math.floor(f), vaiven: c.vaiven });
    }
  }
  return tucanes;
}

export function posicionTucan(g: Tucan, tiempo: number): PosicionTucan {
  // De lado a lado por el hueco de encima de su peldaño, a saltitos: cada uno, a su compás.
  const { u, sentido } = idaYVuelta(g.u0, g.u1, g.fase, g.rapidez, tiempo);
  const y = g.y + Math.sin(tiempo * 2.6 + g.grupo + g.puesto * 1.7) * g.vaiven;
  const w = aMundoRio(u, g.z);
  return { x: w.x, y, z: w.z, sentido };
}

/** ¿Pasa algún tucán a menos de `radio` m de (x, y, z)? Para que se le oiga venir. */
export function tucanCerca(tucanes: Tucan[], tiempo: number, x: number, y: number, z: number, radio: number): boolean {
  for (const g of tucanes) {
    if (Math.abs(g.y - y) > radio + 1) continue;
    const p = posicionTucan(g, tiempo);
    if (Math.hypot(p.x - x, p.y - y, p.z - z) < radio) return true;
  }
  return false;
}
