/*
 * El aire libre de la montaña (tramo 3, decisión 042): las ÁGUILAS y el
 * VIENTO. LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * - Las águilas vuelan de lado a lado por la cara de la montaña, por donde
 *   se sube (como en el 2D: van y vuelven, subiendo y bajando un poco), cada
 *   una por encima de un peldaño, a la altura del cuerpo (decisión 099).
 *   Si tocan al escalador le quitan 15 de vida (el 2D: DAÑO_AGUILA = 15).
 * - El viento sopla a RÁFAGAS: cada PERIODO segundos, una ráfaga de unos
 *   segundos que empuja de lado (a lo largo de la cara), a un lado o al otro.
 *   Solo empuja EN EL AIRE (de pie en un saliente no se nota): saltar en
 *   plena ráfaga obliga a corregir.
 *
 * Todo sale de la semilla y del tiempo de la partida: en una sala todos ven
 * las mismas águilas y las mismas ráfagas, y la simulación también.
 */
import { crearAzar, derivarSemilla, entre } from './azar.ts';
import { ANCHO_ZIGZAG, RADIO_COLINA, dCara, type Ladera } from './ladera.ts';
import { elegirCarril, idaYVuelta } from './esquivar.ts';

export const AIRE = {
  /**
   * Águilas en la ladera. En el 2D eran 22, pero desde la decisión 099 todas
   * pasan por encima de un peldaño, a la altura del cuerpo: con 22, el
   * escalador del ordenador (que no esquiva) recibía 4,7 golpes por subida y
   * moría 1 de cada 8 veces. Con 12, unos 3 golpes (como los rat penats del
   * Palau en vida perdida).
   */
  aguilas: 12,
  /** Vida que quita un águila (como en el 2D). */
  danioAguila: 15,
  /** Distancia (m) del águila al centro del cuerpo para que golpee: es más grande que un murciélago. */
  radioGolpeAguila: 1,
  /** Lo que ocupa con las alas abiertas (m): de ahí lo que se aparta de los salientes (decisión 086). */
  radioAguila: 0.8,
  /** Como mucho van de −RECORRIDO a +RECORRIDO de lado: todo el zigzag y un poco más. */
  recorrido: ANCHO_ZIGZAG + 8,
  /** Cada cuántos segundos hay una ráfaga, cuánto dura y con qué fuerza empuja (m/s). */
  rafaga: { periodo: 8, duracion: 2.6, fuerza: [2.5, 3.5] as const },
} as const;

export interface Aguila {
  id: number;
  /** Altura media de vuelo (m): a la altura del cuerpo sobre su peldaño (decisión 099). */
  y: number;
  /** Lo lejos del pasillo (d, como dCara): encima de su peldaño, a media profundidad. */
  d: number;
  /** De dónde a dónde va de lado (u): el hueco libre alrededor de su peldaño. */
  u0: number;
  u1: number;
  /** Velocidad de lado (m/s). */
  rapidez: number;
  /** Dónde está de su ida y vuelta al empezar (0-1). */
  fase: number;
  /** Cuánto sube y baja mientras vuela (m). */
  vaiven: number;
  /** Ángulo del pasillo (el marco de la ladera): así se coloca sin la ladera. */
  angulo: number;
}

/** Dónde está el águila y hacia qué lado vuela (+1 hacia +u, −1 hacia −u). */
export interface PosicionAguila {
  x: number;
  y: number;
  z: number;
  /** De lado (m) y sentido: para dibujarla mirando hacia donde va. */
  u: number;
  sentido: number;
}

/**
 * Águilas repartidas por la altura de la ladera, cada una por encima de un
 * peldaño, a la altura del cuerpo (decisión 099: así tocan a quien sube).
 */
export function generarAguilas(semilla: number, l: Ladera, cantidad: number = AIRE.aguilas): Aguila[] {
  const azar = crearAzar(derivarSemilla(semilla, 3000 + l.indice));
  // Lo que sale de la cara: los salientes (su cara de arriba baja un poco hacia la pared: con margen).
  const estorbos = l.salientes.map((s) => ({ u0: s.u - s.ancho / 2, u1: s.u + s.ancho / 2, y0: s.y - s.grosor - 0.2, y1: s.y + 0.2, fuera: dCara(s.y) - s.fondo }));
  const cara = (_u: number, y: number) => dCara(y);
  // Ni la explanada y los primeros saltos ni junto al rellano de arriba: tranquilos.
  const peldanos = estorbos.filter((_e, i) => {
    const s = l.salientes[i]!;
    return s.tipo !== 'descansillo' && s.y > l.base + 13 && s.y < l.rellano - 7;
  });
  const aguilas: Aguila[] = [];
  for (let i = 0; i < cantidad; i++) {
    const franja = Math.floor((peldanos.length * (i + azar())) / cantidad);
    const c = elegirCarril(peldanos, franja, estorbos, cara, AIRE.radioAguila, azar, { minimo: 6, bueno: 14, intentos: 10, limites: [-AIRE.recorrido, AIRE.recorrido], alcance: 14 });
    const rapidez = entre(azar, 3, 5);
    const fase = azar();
    if (!c) continue;
    aguilas.push({ id: l.indice * 100 + i, y: c.y, d: c.z, u0: c.u0, u1: c.u1, rapidez, fase, vaiven: c.vaiven, angulo: l.angulo });
  }
  return aguilas;
}

export function posicionAguila(a: Aguila, tiempo: number): PosicionAguila {
  // De lado a lado por el hueco de encima de su peldaño (decisión 099), subiendo y bajando un poco.
  const { u, sentido } = idaYVuelta(a.u0, a.u1, a.fase, a.rapidez, tiempo);
  const y = a.y + Math.sin(tiempo * 1.3 + a.fase * Math.PI * 2) * a.vaiven;
  const nx = Math.cos(a.angulo);
  const nz = Math.sin(a.angulo);
  return { x: nx * a.d - nz * u, y, z: nz * a.d + nx * u, u, sentido };
}

/** ¿Pasa alguna águila a menos de `radio` m de (x, y, z)? Para que se oiga venir. */
export function aguilaCerca(aguilas: Aguila[], tiempo: number, x: number, y: number, z: number, radio: number): boolean {
  for (const a of aguilas) {
    if (Math.abs(a.y - y) > radio + 1) continue;
    const p = posicionAguila(a, tiempo);
    if (Math.hypot(p.x - x, p.y - y, p.z - z) < radio) return true;
  }
  return false;
}

/* ---------- El viento ---------- */

/** La ráfaga de este momento: cuánto sopla (0-1 de su fuerza) y hacia qué lado. */
export interface Rafaga {
  /** 0 = calma; sube y baja suave durante la ráfaga. */
  intensidad: number;
  /** +1 hacia +u, −1 hacia −u. */
  sentido: number;
  /** Fuerza máxima de esta ráfaga (m/s). */
  fuerza: number;
}

const CALMA: Rafaga = { intensidad: 0, sentido: 1, fuerza: 0 };

/**
 * La ráfaga en el instante `tiempo` (s de partida). Cada periodo tiene una:
 * empieza en un momento al azar del periodo, dura `duracion` y su fuerza sube
 * y baja como media onda (sin tirones).
 */
export function rafagaEn(l: Ladera, tiempo: number): Rafaga {
  const { periodo, duracion, fuerza } = AIRE.rafaga;
  if (tiempo < 0) return CALMA;
  const k = Math.floor(tiempo / periodo);
  const azar = crearAzar(derivarSemilla(l.semilla, 4000 + k));
  const inicio = k * periodo + entre(azar, 0, periodo - duracion);
  const sentido = azar() < 0.5 ? -1 : 1;
  const f = entre(azar, fuerza[0], fuerza[1]);
  const t = (tiempo - inicio) / duracion;
  if (t < 0 || t > 1) return { ...CALMA, sentido, fuerza: f };
  return { intensidad: Math.sin(Math.PI * t), sentido, fuerza: f };
}

/** ¿Está fuera, al aire libre (donde sopla el viento)? Por encima de la explanada y fuera de la colina. */
export function alAireLibre(l: Ladera, x: number, y: number, z: number): boolean {
  return y >= l.base + 0.5 && Math.hypot(x, z) >= RADIO_COLINA;
}

/**
 * Hacia dónde y a qué velocidad lleva el viento a quien está en (x, y, z) en
 * el aire (m/s, en x y en z). Dentro del pozo, en el pasillo o en la
 * explanada, nada.
 */
export function viento(l: Ladera, x: number, y: number, z: number, tiempo: number): { x: number; z: number } {
  if (!alAireLibre(l, x, y, z)) return { x: 0, z: 0 };
  const r = rafagaEn(l, tiempo);
  if (r.intensidad === 0) return { x: 0, z: 0 };
  // A lo largo de la cara (el eje u): T = (−sen, cos) del ángulo del pasillo.
  const v = r.intensidad * r.fuerza * r.sentido;
  return { x: -Math.sin(l.angulo) * v, z: Math.cos(l.angulo) * v };
}

/** ¿Acaba de empezar una ráfaga en este paso? (para que suene). */
export function empiezaRafaga(l: Ladera, tiempo: number, paso: number): boolean {
  return rafagaEn(l, tiempo - paso).intensidad === 0 && rafagaEn(l, tiempo).intensidad > 0;
}
