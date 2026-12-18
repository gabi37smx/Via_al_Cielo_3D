/*
 * Las GRULLAS de Tokio (decisión 128; en el 2D, «grullas» que quitan 15).
 * LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Como los gallos de la Torre Eiffel, vuelan de lado a lado por la cara que
 * se sube, cada una por encima de un peldaño, a la altura del cuerpo (decisión
 * 099). Pero son grandes y PLANEAN DESPACIO, casi sin mover las alas: ocupan
 * más y tardan más en apartarse. Salen solo de la semilla y del tiempo: en una
 * sala todos ven las mismas y también tocan a los rivales del ordenador.
 */
import { crearAzar, derivarSemilla, entre } from './azar.ts';
import { elegirCarril, idaYVuelta, type Estorbo } from './esquivar.ts';
import { CIMA_TOKIO, GROSOR_TEJADO, GROSOR_TERRAZA_PAGODA, PARADAS_TOKIO, TEJADOS, TERRAZA_PAGODA, aMundoTokio, caraPagoda, zCaraSalientePagoda, type Pagoda } from './tokio.ts';

export const GRULLAS = {
  /** Cuántas hay en la pagoda. */
  cantidad: 11,
  /** Vida que quita (como en el 2D). */
  danio: 15,
  /** Distancia (m) al centro del cuerpo para que golpee. */
  radioGolpe: 1,
  /** Lo que ocupa una (m): de ahí lo que se aparta de los salientes y los tejados (decisiones 086 y 099). */
  radio: 0.65,
} as const;

export interface Grulla {
  id: number;
  /** Altura media de vuelo (m del juego): a la altura del cuerpo sobre su peldaño. */
  y: number;
  /** Por dónde va (z del marco de Tokio): encima del peldaño, a media profundidad. */
  z: number;
  /** De dónde a dónde va de lado (x del marco de Tokio): el hueco libre alrededor de su peldaño. */
  u0: number;
  u1: number;
  /** Velocidad de lado (m/s). */
  rapidez: number;
  /** Dónde está de su ida y vuelta al empezar (0-1). */
  fase: number;
  /** Cuánto sube y baja mientras vuela (m). */
  vaiven: number;
}

/** Dónde está la grulla (en el mundo) y hacia qué lado vuela (+1 hacia +x, −1 hacia −x). */
export interface PosicionGrulla {
  x: number;
  y: number;
  z: number;
  sentido: 1 | -1;
}

/** Lo que sale de la cara de la pagoda: los salientes, los tejados y la terraza. */
function estorbosPagoda(t: Pagoda): Estorbo[] {
  return [
    ...t.salientes.map((s) => ({ u0: s.u - s.ancho / 2, u1: s.u + s.ancho / 2, y0: s.y - s.grosor, y1: s.y, fuera: zCaraSalientePagoda(s) - s.fondo })),
    // El tejado sube hacia dentro: se cuenta entero, hasta lo más alto que tiene por el centro.
    ...TEJADOS.map((q) => ({ u0: -q.fuera, u1: q.fuera, y0: q.y - GROSOR_TEJADO, y1: q.y + 1.2, fuera: -q.fuera })),
    { u0: TERRAZA_PAGODA.x0, u1: TERRAZA_PAGODA.x1, y0: CIMA_TOKIO - GROSOR_TERRAZA_PAGODA, y1: CIMA_TOKIO, fuera: TERRAZA_PAGODA.z0 },
  ];
}

/** Las grullas, repartidas por la altura de la pagoda: ni junto al suelo ni pegadas a los tejados (ahí se descansa). */
export function generarGrullas(semilla: number, t: Pagoda, cantidad: number = GRULLAS.cantidad): Grulla[] {
  const azar = crearAzar(derivarSemilla(semilla, 3000 + t.indice));
  const estorbos = estorbosPagoda(t);
  const cara = (_u: number, y: number) => caraPagoda(y).z;
  const peldanos = t.salientes
    .filter((s) => s.tipo !== 'descansillo' && s.y > t.base + 9 && s.y < CIMA_TOKIO - 6 && PARADAS_TOKIO.every((p) => s.y + 1 < p - 3 || s.y + 1 > p + 4))
    .map((s) => estorbos[t.salientes.indexOf(s)]!);
  const grullas: Grulla[] = [];
  for (let i = 0; i < cantidad; i++) {
    const franja = Math.floor((peldanos.length * (i + azar())) / cantidad);
    const c = elegirCarril(peldanos, franja, estorbos, cara, GRULLAS.radio, azar, { minimo: 7, bueno: 16, intentos: 10, alcance: 16 });
    const rapidez = entre(azar, 1.6, 2.6);
    const fase = azar();
    if (!c) continue;
    grullas.push({ id: t.indice * 100 + i, y: c.y, z: c.z, u0: c.u0, u1: c.u1, rapidez, fase, vaiven: c.vaiven });
  }
  return grullas;
}

export function posicionGrulla(g: Grulla, tiempo: number): PosicionGrulla {
  // De lado a lado por el hueco de encima de su peldaño, subiendo y bajando despacio.
  const { u, sentido } = idaYVuelta(g.u0, g.u1, g.fase, g.rapidez, tiempo);
  const y = g.y + Math.sin(tiempo * 0.9 + g.fase * Math.PI * 2) * g.vaiven;
  const w = aMundoTokio(u, g.z);
  return { x: w.x, y, z: w.z, sentido };
}

/** ¿Pasa alguna grulla a menos de `radio` m de (x, y, z)? Para que se la oiga venir. */
export function grullaCerca(grullas: Grulla[], tiempo: number, x: number, y: number, z: number, radio: number): boolean {
  for (const g of grullas) {
    if (Math.abs(g.y - y) > radio + 1) continue;
    const p = posicionGrulla(g, tiempo);
    if (Math.hypot(p.x - x, p.y - y, p.z - z) < radio) return true;
  }
  return false;
}
