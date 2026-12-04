/*
 * PARÍS, el tramo 6 (1100-1320 m), al otro lado del Portal (decisión 055;
 * en el 2D, «La Torre Eiffel al atardecer»). LÓGICA PURA: sin Three.js, sin
 * DOM y sin red.
 *
 * Se llega por el Portal de Madrid y se sale por otro igual, en el CAMPO DE
 * MARTE, mirando a la TORRE EIFFEL (Gabi). El suelo de París está a 1100 m,
 * lo alto de la Puerta de Europa: el contador no salta. La torre, agrandada
 * para que su tercera plataforma quede a 220 m (como todos los tramos), se
 * subirá por fuera de una de sus patas (siguiente PR).
 *
 * París está lejos de todo lo demás (CENTRO_PARIS). Todo se mide en un marco
 * propio con el origen en el medio de la torre: X de lado, Z hacia el norte
 * (del Campo de Marte a la torre y, detrás, el Sena).
 */
import { CONFIG } from '../config.ts';
import { BASE_PANTALLA } from './torre.ts';
import type { Limite } from './ladera.ts';
import { fueraDeRectangulo, type Rectangulo } from './valencia.ts';
import { fueraDeObstaculos, type Obstaculos } from './obstaculos.ts';

/** Dónde está el origen de París en el mundo (m). Lejos de la montaña, de Valencia y de Madrid. */
export const CENTRO_PARIS = { x: 18000, z: 0 } as const;
/** El suelo de París (m): a la altura de la azotea de la Puerta de Europa (la base de su pantalla: decisión 097). */
export const SUELO_PARIS = BASE_PANTALLA[5]!;
/** Hasta dónde llega París alrededor de su centro (m). */
const RADIO_CIUDAD = 1500;

export function enParis(x: number, z: number): boolean {
  return Math.abs(x - CENTRO_PARIS.x) < RADIO_CIUDAD && Math.abs(z - CENTRO_PARIS.z) < RADIO_CIUDAD;
}

export function aLocalParis(x: number, z: number): { x: number; z: number } {
  return { x: x - CENTRO_PARIS.x, z: z - CENTRO_PARIS.z };
}

export function aMundoParis(x: number, z: number): { x: number; z: number } {
  return { x: x + CENTRO_PARIS.x, z: z + CENTRO_PARIS.z };
}

/* ---------- La Torre Eiffel ---------- */

/**
 * La torre (m, sobre el suelo de París), agrandada: la TERCERA PLATAFORMA (la
 * de arriba, la meta del tramo) a 220 m y la aguja hasta 262. La primera y la
 * segunda plataforma, a 46 y 92 m (como la de verdad, en proporción).
 */
export const EIFFEL = {
  primera: 31,
  segunda: 63,
  tercera: 150,
  aguja: 180,
  /** Lo que mide cada pata en el suelo (m de lado). */
  pata: 13,
} as const;

/**
 * Medio ancho de la torre (m) a `h` m del suelo: la curva de la torre, ancha
 * abajo (72 m) y cada vez más estrecha (unos 13 m arriba). Con la torre a
 * 150 m (decisión 097), la curva se encoge a lo alto en la misma proporción.
 */
export function medioAnchoEiffel(h: number): number {
  return 6 + 30 * Math.exp(-Math.min(Math.max(h, 0), EIFFEL.aguja) / 37.5);
}

/**
 * Las cuatro patas en el suelo (no se atraviesan): en las esquinas, de
 * `pata` m de lado, por dentro de la planta de la torre.
 */
export const PATAS_EIFFEL: readonly Rectangulo[] = (() => {
  const w = medioAnchoEiffel(0);
  const p = EIFFEL.pata;
  return [-1, 1].flatMap((sx) => [-1, 1].map((sz) => ({ x0: sx < 0 ? -w : w - p, x1: sx < 0 ? -w + p : w, z0: sz < 0 ? -w : w - p, z1: sz < 0 ? -w + p : w })));
})();

/* ---------- El Campo de Marte y la llegada ---------- */

/**
 * El Portal de llegada (Gabi: «por otro Portal»): el mismo que el de Madrid,
 * en el Campo de Marte, al sur de la torre y girado de cara a ella: se sale
 * del anillo por la pasarela y se baja por la rampa hacia la torre (+z).
 * `x, z`: el centro del anillo (marco de París).
 */
export const PORTAL_PARIS = { x: 0, z: -175 } as const;

/** Hasta dónde se puede andar (m): el Campo de Marte y alrededor de la torre (al norte, el Sena). */
export const BORDES_PARIS: Rectangulo = { x0: -140, x1: 140, z0: -420, z1: 95 };

/**
 * Las filas de árboles a los lados del Campo de Marte (decisión 088): cuatro
 * filas, un árbol cada 12 m. Se dibujan aquí mismo y su tronco choca.
 */
export const ARBOLES_PARIS: readonly (readonly [number, number])[] = [-62, -74, 62, 74].flatMap((x) => Array.from({ length: 27 }, (_, i) => [x, -400 + i * 12] as const));
/** El tronco de cada árbol (m): su radio abajo y hasta dónde llega antes de la copa. */
export const TRONCO_PARIS = { radio: 0.5, alto: 4 } as const;

/** Lo que choca por el Campo de Marte: el tronco de los árboles (la copa queda por encima de la cabeza). */
export const OBSTACULOS_PARIS: Obstaculos = {
  cajas: [],
  postes: ARBOLES_PARIS.map(([x, z]) => ({ x, z, r: TRONCO_PARIS.radio, y1: TRONCO_PARIS.alto })),
};

/** Dónde empieza la subida (el suelo) y dónde acaba (la tercera plataforma). */
export const BASE_PARIS = SUELO_PARIS;
export const CIMA_PARIS = SUELO_PARIS + EIFFEL.tercera;

const RADIO_CUERPO = CONFIG.escalador.radio;

/** El suelo de París: plano, en todo lo que se puede andar (la torre y su subida llegarán en la siguiente PR). */
export function alturaSueloParis(x: number, z: number, techo: number): number {
  if (!enParis(x, z)) return -Infinity;
  return techo >= SUELO_PARIS ? SUELO_PARIS : -Infinity;
}

/** Por dónde no se pasa en París: las patas de la torre, el tronco de los árboles y los bordes. */
export const limiteParis: Limite = (p, y) => {
  const l = aLocalParis(p.x, p.z);
  let choque: { nx: number; nz: number } | null = null;
  // Las patas en el suelo (subiendo, las de cada altura las pone reglas/eiffel.ts: la torre se estrecha).
  if (y < SUELO_PARIS + 0.5) for (const r of PATAS_EIFFEL) choque = fueraDeRectangulo(l, r) ?? choque;
  // Los árboles del Campo de Marte (decisión 088).
  if (y < SUELO_PARIS + TRONCO_PARIS.alto) choque = fueraDeObstaculos(OBSTACULOS_PARIS, l, y - SUELO_PARIS) ?? choque;
  const b = BORDES_PARIS;
  if (l.x < b.x0 + RADIO_CUERPO) [l.x, choque] = [b.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
  if (l.x > b.x1 - RADIO_CUERPO) [l.x, choque] = [b.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
  if (l.z < b.z0 + RADIO_CUERPO) [l.z, choque] = [b.z0 + RADIO_CUERPO, { nx: 0, nz: -1 }];
  if (l.z > b.z1 - RADIO_CUERPO) [l.z, choque] = [b.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  if (!choque) return null;
  const vuelta = aMundoParis(l.x, l.z);
  p.x = vuelta.x;
  p.z = vuelta.z;
  return choque;
};
