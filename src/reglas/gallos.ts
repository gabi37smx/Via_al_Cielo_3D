/*
 * Los GALLOS VOLADORES de París (decisión 059; en el 2D, «gallos voladores»
 * que quitan 10). LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Como las águilas de la montaña: vuelan de lado a lado por la cara de la
 * Torre Eiffel que se sube, cada uno por encima de un peldaño, a la altura
 * del cuerpo (decisión 099), subiendo y bajando un poco. Si tocan al escalador,
 * le quitan 10 (con los 1,5 s sin golpes de siempre). Salen solo de la
 * semilla y del tiempo: en una sala todos ven los mismos y también tocan a
 * los rivales del ordenador (la simulación los lleva).
 */
import { crearAzar, derivarSemilla, entre } from './azar.ts';
import { CIMA_PARIS, PLATAFORMAS, caraEiffel, zCaraSaliente, type Eiffel } from './eiffel.ts';
import { elegirCarril, idaYVuelta, type Estorbo } from './esquivar.ts';
import { aMundoParis } from './paris.ts';

export const GALLOS = {
  /** Cuántos hay en la torre. */
  cantidad: 16,
  /** Vida que quita (como en el 2D). */
  danio: 10,
  /** Distancia (m) al centro del cuerpo para que golpee. */
  radioGolpe: 0.9,
  /** Lo que ocupa uno con las alas (m): de ahí lo que se aparta de los salientes y las plataformas (decisiones 086 y 099). */
  radio: 0.5,
} as const;

export interface Gallo {
  id: number;
  /** Altura media de vuelo (m del juego): a la altura del cuerpo sobre su peldaño (decisión 099). */
  y: number;
  /** Por dónde va (z del marco de París): encima del peldaño, a media profundidad. */
  z: number;
  /** De dónde a dónde va de lado (x del marco de París): el hueco libre alrededor de su peldaño. */
  u0: number;
  u1: number;
  /** Velocidad de lado (m/s). */
  rapidez: number;
  /** Dónde está de su ida y vuelta al empezar (0-1). */
  fase: number;
  /** Cuánto sube y baja mientras vuela (m). */
  vaiven: number;
}

/** Dónde está el gallo (en el mundo) y hacia qué lado vuela (+1 hacia +x, −1 hacia −x). */
export interface PosicionGallo {
  x: number;
  y: number;
  z: number;
  sentido: 1 | -1;
}

/**
 * Gallos repartidos por la altura de la torre, cada uno por encima de un
 * peldaño, a la altura del cuerpo (decisión 099: así tocan a quien sube); ni
 * junto al suelo ni pegados a las plataformas (ahí se descansa).
 */
export function generarGallos(semilla: number, e: Eiffel, cantidad: number = GALLOS.cantidad): Gallo[] {
  const azar = crearAzar(derivarSemilla(semilla, 3000 + e.indice));
  const estorbos = estorbosEiffel(e);
  const cara = (_u: number, y: number) => caraEiffel(y).z;
  const peldanos = e.salientes
    .filter((s) => s.tipo !== 'descansillo' && s.y > e.base + 9 && s.y < CIMA_PARIS - 7 && PLATAFORMAS.every((p) => Math.abs(s.y + 1 - p.y) >= 3))
    .map((s) => estorbos[e.salientes.indexOf(s)]!);
  const gallos: Gallo[] = [];
  for (let i = 0; i < cantidad; i++) {
    const franja = Math.floor((peldanos.length * (i + azar())) / cantidad);
    const c = elegirCarril(peldanos, franja, estorbos, cara, GALLOS.radio, azar, { minimo: 6, bueno: 14, intentos: 10, alcance: 14 });
    const rapidez = entre(azar, 2.5, 4.5);
    const fase = azar();
    if (!c) continue;
    gallos.push({ id: e.indice * 100 + i, y: c.y, z: c.z, u0: c.u0, u1: c.u1, rapidez, fase, vaiven: c.vaiven });
  }
  return gallos;
}

/** Lo que sale de la cara de la torre: los salientes y las plataformas (decisión 086). */
function estorbosEiffel(e: Eiffel): Estorbo[] {
  return [
    ...e.salientes.map((s) => ({ u0: s.u - s.ancho / 2, u1: s.u + s.ancho / 2, y0: s.y - s.grosor, y1: s.y, fuera: zCaraSaliente(s) - s.fondo })),
    ...PLATAFORMAS.map((p) => ({ u0: p.rect.x0, u1: p.rect.x1, y0: p.y - 1, y1: p.y + 0.1, fuera: p.rect.z0 })),
  ];
}

export function posicionGallo(g: Gallo, tiempo: number): PosicionGallo {
  // De lado a lado por el hueco de encima de su peldaño (decisión 099), subiendo y bajando un poco.
  const { u, sentido } = idaYVuelta(g.u0, g.u1, g.fase, g.rapidez, tiempo);
  const y = g.y + Math.sin(tiempo * 1.7 + g.fase * Math.PI * 2) * g.vaiven;
  const w = aMundoParis(u, g.z);
  return { x: w.x, y, z: w.z, sentido };
}

/** ¿Pasa algún gallo a menos de `radio` m de (x, y, z)? Para que se le oiga venir. */
export function galloCerca(gallos: Gallo[], tiempo: number, x: number, y: number, z: number, radio: number): boolean {
  for (const g of gallos) {
    if (Math.abs(g.y - y) > radio + 1) continue;
    const p = posicionGallo(g, tiempo);
    if (Math.hypot(p.x - x, p.y - y, p.z - z) < radio) return true;
  }
  return false;
}
