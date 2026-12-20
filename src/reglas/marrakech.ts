/*
 * MARRAKECH, el tramo 14 (2160-2310 m), y la subida del alminar de la
 * KOUTOUBIA (decisión 144; Gabi, 20-dic: «sí, empieza con Marrakech»: como en
 * el 2D, la Koutoubia y la plaza Jemaa el-Fnaa, al anochecer, y los monos).
 * LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Se llega por el Portal de la terraza de la Ópera, en Sídney, y se sale por
 * otro igual (el de Madrid, girado de cara a la torre) en el paseo de los
 * naranjos. Se pasa por la PUERTA DE LA MEDINA, en la muralla roja, y detrás
 * está la PLAZA, con sus puestos. El suelo de Marrakech está a 2160 m, lo alto
 * de la Ópera: el contador no salta.
 *
 * LA KOUTOUBIA, a escala de juego (150 m hasta las almenas; la de verdad mide
 * 69 y es igual de esbelta): una torre cuadrada de arenisca rosa, igual de
 * ancha de abajo a arriba. Se sube por la CARA de la plaza, por repisas en
 * zigzag (subidaCara.ts), en cuatro trozos separados por tres BALCONES (a 38,
 * 76 y 114 m). Arriba, la TERRAZA con sus almenas; en medio, la LINTERNA (la
 * torre pequeña, con su cúpula y las bolas doradas), y a un lado, el PORTAL
 * HACIA MACHU PICCHU (el de Madrid, 1350 m más alto).
 *
 * Marrakech está lejos de todo lo demás (CENTRO_MARRAKECH). Marco propio con el
 * origen en el medio de la torre: Z hacia el SUR (al fondo, el Atlas nevado) y
 * X de lado: subiendo, el este (+x) queda a la izquierda y el oeste (−x), por
 * donde se pone el sol, a la derecha.
 */
import { CONFIG } from '../config.ts';
import { crearAzar, derivarSemilla, type Azar } from './azar.ts';
import type { Limite } from './ladera.ts';
import { SUELO_MARRAKECH, aLocalMarrakech, aMundoMarrakech, enMarrakech } from './marrakechMarco.ts';
import { cajaDeEsquinas, fueraDeObstaculos, grosorObstaculos, sueloObstaculos, type Obstaculos } from './obstaculos.ts';
import { CIMA_PUERTA, PORTAL, RAMPA, alturaRampaPortal, barandillaPortal } from './puerta.ts';
import { trozoEnCara, type SalienteCara } from './subidaCara.ts';
import { grosorEnParadas, paradaEnPlanta, type Losa } from './techos.ts';
import { fueraDeRectangulo, type Rectangulo } from './valencia.ts';

/** El tramo de Marrakech es el decimocuarto (índice 13). */
export const INDICE_MARRAKECH = 13;
// Dónde está Marrakech (su centro, su suelo y su marco): en marrakechMarco.ts, sin dependencias.
export { CENTRO_MARRAKECH, SUELO_MARRAKECH, aLocalMarrakech, aMundoMarrakech, enMarrakech } from './marrakechMarco.ts';

const RADIO_CUERPO = CONFIG.escalador.radio;

/* ---------- La torre ---------- */

/** La Koutoubia (m): su medio lado (igual de abajo a arriba), lo alto hasta la terraza y a qué alturas están los balcones. */
export const KOUTOUBIA = { medio: 19, alto: 150, balcones: [38, 76, 114] } as const;
export const BASE_MARRAKECH = SUELO_MARRAKECH;
export const CIMA_MARRAKECH = SUELO_MARRAKECH + KOUTOUBIA.alto;

/** La cara por la que se sube (z): la misma a todas las alturas. */
export function caraKoutoubia(_y: number): { z: number } {
  return { z: -KOUTOUBIA.medio };
}

/** Por dónde va el medio del zigzag (el de la cara) y cuánto se aparta. */
export function centroZigzagKoutoubia(_y: number): { u: number; ancho: number } {
  return { u: 0, ancho: 7 };
}

/* ---------- Los balcones y la terraza ---------- */

/** Lo que sobresalen los balcones y su medio ancho; y lo que vuela la terraza alrededor de la torre (m). */
export const BALCON_MARRAKECH = { sale: 3.2, medio: 14.5 } as const;
const VUELO_TERRAZA = 3.5;

export interface BalconMarrakech {
  y: number;
  rect: Rectangulo;
}

/** Los tres balcones (a 38, 76 y 114 m), delante de la cara por la que se sube. */
export const BALCONES_MARRAKECH: readonly BalconMarrakech[] = KOUTOUBIA.balcones.map((h) => ({
  y: SUELO_MARRAKECH + h,
  rect: { x0: -BALCON_MARRAKECH.medio, x1: BALCON_MARRAKECH.medio, z0: -KOUTOUBIA.medio - BALCON_MARRAKECH.sale, z1: -KOUTOUBIA.medio },
}));

/** La terraza (150 m): llana, vuela 3,5 m alrededor de la torre. */
export const TERRAZA_MARRAKECH: Rectangulo = (() => {
  const w = KOUTOUBIA.medio + VUELO_TERRAZA;
  return { x0: -w, x1: w, z0: -w, z1: w };
})();

/** Lo alto de las almenas de la terraza y del pretil de los balcones (m): como se dibujan. */
export const ALMENAS_MARRAKECH = { terraza: 1.9, balcon: 1.1 } as const;

/** Lo gruesos que son (m), como se dibujan. */
export const GROSOR_BALCON_MARRAKECH = 0.6;
export const GROSOR_TERRAZA_MARRAKECH = 1.2;

/** Donde se para al subir, de abajo arriba: los tres balcones y la terraza. */
export const PARADAS_MARRAKECH: readonly number[] = [...BALCONES_MARRAKECH.map((m) => m.y), CIMA_MARRAKECH];
/** Las paradas con su grosor (decisión 088). Marco de Marrakech. */
export const PARADAS_KOUTOUBIA: readonly Losa[] = [
  ...BALCONES_MARRAKECH.map((m) => paradaEnPlanta(m.rect, m.y, GROSOR_BALCON_MARRAKECH)),
  paradaEnPlanta(TERRAZA_MARRAKECH, CIMA_MARRAKECH, GROSOR_TERRAZA_MARRAKECH),
];

/** Dónde pisar en una parada (z en el eje): en un balcón, por el medio; en la terraza, justo detrás del borde. */
export function puntoEnParada(y: number): number {
  const m = BALCONES_MARRAKECH.find((q) => Math.abs(q.y - y) < 1e-6);
  return m ? (m.rect.z0 + m.rect.z1) / 2 : TERRAZA_MARRAKECH.z0 + 2.5;
}

/**
 * La LINTERNA, la torre pequeña de encima: su medio lado, dónde está (z) y lo
 * alta que es hasta sus almenas (m, desde la terraza). Encima, la cúpula y las
 * bolas doradas, que solo se ven.
 */
export const LINTERNA = { x: 0, z: 4, medio: 6.5, alto: 24 } as const;

/**
 * El Portal hacia Machu Picchu, en la terraza: a la izquierda según se llega
 * (+x: a la derecha queda el sol, que se pone, sin nada delante), con la rampa
 * como en Madrid, que empieza 6 m dentro desde el borde de la subida.
 */
export const PORTAL_MACHU_PICCHU = { x: 15, z: TERRAZA_MARRAKECH.z0 + 6 + PORTAL.rampa.largo + PORTAL.grueso / 2 } as const;

/** Lo que se sube la terraza respecto a la azotea de Madrid (para usar las reglas de su Portal). */
const TERRAZA_SOBRE_MADRID = CIMA_MARRAKECH - CIMA_PUERTA;

function dentro(r: Rectangulo, x: number, z: number, margen = 0): boolean {
  return x >= r.x0 - margen && x <= r.x1 + margen && z >= r.z0 - margen && z <= r.z1 + margen;
}

/** Del marco de Marrakech (en la terraza) al del Portal de Madrid: solo se desplaza. */
export function aMarcoDeMachuPicchu(x: number, z: number): { x: number; z: number } {
  return { x: x - PORTAL_MACHU_PICCHU.x + PORTAL.x, z: z - PORTAL_MACHU_PICCHU.z + PORTAL.z };
}
function deMarcoDeMachuPicchu(x: number, z: number): { x: number; z: number } {
  return { x: x + PORTAL_MACHU_PICCHU.x - PORTAL.x, z: z + PORTAL_MACHU_PICCHU.z - PORTAL.z };
}

/** Lo alto de la rampa o la pasarela del Portal hacia Machu Picchu en (x, z) (o −∞). */
export function alturaRampaMachuPicchu(x: number, z: number): number {
  const m = aMarcoDeMachuPicchu(x, z);
  return alturaRampaPortal(m.x, m.z) + TERRAZA_SOBRE_MADRID;
}

/* ---------- El Portal de llegada y la plaza ---------- */

/** El Portal de llegada: el de Madrid, al fondo del paseo y girado media vuelta, de cara a la torre. */
export const PORTAL_LLEGADA_MARRAKECH = { x: 0, z: -180 } as const;
const LLEGADA_SOBRE_MADRID = SUELO_MARRAKECH - CIMA_PUERTA;

/** De Marrakech (marco local) al marco del Portal de Madrid: media vuelta alrededor del anillo. */
function aMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL.x - (x - PORTAL_LLEGADA_MARRAKECH.x), z: PORTAL.z - (z - PORTAL_LLEGADA_MARRAKECH.z) };
}
function deMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL_LLEGADA_MARRAKECH.x - (x - PORTAL.x), z: PORTAL_LLEGADA_MARRAKECH.z - (z - PORTAL.z) };
}

/** Dónde se aparece al llegar: al pie de la rampa del Portal de llegada, mirando a la torre (+z), con el Portal a la espalda. */
export function llegadaPortalMarrakech(): { x: number; y: number; z: number; orientacion: number } {
  const p = deMarcoDeLlegada(PORTAL.x, RAMPA.z0 - 1.5);
  return { x: p.x, y: SUELO_MARRAKECH, z: p.z, orientacion: 0 };
}

/** Hasta dónde se puede andar (m): el paseo, la plaza y los jardines de alrededor de la torre. */
export const BORDES_MARRAKECH: Rectangulo = { x0: -120, x1: 120, z0: -232, z1: 92 };

/* ---------- Lo que hay por la plaza: se dibuja aquí mismo y choca (decisión 083) ---------- */

/**
 * La PUERTA DE LA MEDINA, en la muralla roja, entre el paseo y la plaza: medio
 * fondo, medio ancho del hueco, dónde arranca su arco de herradura y su clave,
 * el medio ancho y lo alto del cuerpo; la muralla de los lados (hasta `x1`) y
 * el torreón en el que acaba. Se pasa por debajo, y por los lados.
 */
export const PUERTA_MEDINA = { z: -112, fondo: 1.6, hueco: 3.8, arranque: 5.4, clave: 9, cuerpo: 9, alto: 13.5, muro: { x1: 44, fondo: 0.9, alto: 8 }, torreon: { medio: 2.5, alto: 10.5 } } as const;

/** Los PUESTOS de la plaza, a los dos lados (su centro): el mostrador (medio largo y medio ancho, alto) y el toldo, con sus cuatro palos. */
export const PUESTO_MARRAKECH = { mx: 1.3, mz: 2.2, alto: 1.1, toldo: { mx: 1.8, mz: 2.7, y0: 2.75, y1: 3.15 }, palo: { dx: 1.6, dz: 2.5, r: 0.06 } } as const;
export const PUESTOS_MARRAKECH: readonly (readonly [number, number])[] = [-97, -85.5, -74, -62.5, -51].flatMap((z) => [[-12.5, z], [12.5, z]] as const);

/** El tendedero de ALFOMBRAS, alto y tapado hasta el suelo. */
export const ALFOMBRAS = { x: 33, z: -82, mx: 3.4, mz: 0.35, alto: 3.4 } as const;
/** La FUENTE de azulejos: la pila, delante (hacia el paseo), y el muro con su arco. */
export const FUENTE_MARRAKECH = { x: -33, z: -76, mx: 2.8, mz: 1.5, pila: 0.9, alto: 4.6 } as const;
/** La CALESA verde, aparcada en el paseo. */
export const CALESA = { x: -25, z: -144, mx: 1, mz: 2.1, alto: 2.4 } as const;
/** Los taxis viejos, de color crema y rojo. */
export const TAXIS_MARRAKECH: readonly (readonly [number, number])[] = [[26, -150], [33, -139]];
export const TAXI_MARRAKECH = { mx: 0.9, mz: 2.25, alto: 1.45 } as const;
/** La MEZQUITA, baja, pegada a la torre por la izquierda: su azotea es llana. */
export const MEZQUITA: Rectangulo & { alto: number } = { x0: KOUTOUBIA.medio, x1: 78, z0: -8, z1: 70, alto: 9 };
/** Las COLUMNAS rotas de la mezquita vieja (la que había antes), en los jardines de la derecha: su sitio y lo que queda en pie. */
export const COLUMNAS_ROTAS: readonly (readonly [number, number, number])[] = [0, 1, 2, 3, 4].flatMap((i) => [0, 1, 2].map((j) => [-36 - i * 8, -14 + j * 9, 0.9 + ((i * 5 + j * 3) % 4) * 0.65] as const));

/** Los NARANJOS del paseo y de los jardines (su tronco). */
export const NARANJOS: readonly (readonly [number, number])[] = [
  ...[-162, -148, -134, -121].flatMap((z) => [[-10, z], [10, z]] as const),
  [-26, -42], [-38, -40], [-50, -42], [-62, -40], [26, -40], [38, -42], [50, -40], [62, -42], [-30, 26], [-42, 30], [-54, 26], [-66, 30],
  [-30, 48], [-42, 52], [-54, 48], [-66, 52], [44, -128], [58, -134], [-46, -130], [-60, -134],
];
/** Las PALMERAS (su tronco). */
export const PALMERAS_MARRAKECH: readonly (readonly [number, number])[] = [
  ...[-155, -141, -127].flatMap((z) => [[-10, z], [10, z]] as const),
  [-36, -172], [38, -176], [-58, -196], [62, -202], [84, -160], [-88, -166], [-26, -212], [24, -216], [98, -206], [-104, -214],
  [70, -98], [-72, -94], [92, -66], [-94, -58], [-84, -22], [92, -24], [-96, 22], [100, 30], [-80, 70], [96, 78], [-34, 78], [8, 82], [-104, -118], [106, -124],
];

/** Todo lo que choca por la plaza (en el marco de Marrakech, con las alturas sobre el suelo). */
export const OBSTACULOS_MARRAKECH: Obstaculos = (() => {
  const P = PUERTA_MEDINA;
  const Q = PUESTO_MARRAKECH;
  const A = ALFOMBRAS;
  const F = FUENTE_MARRAKECH;
  const C = CALESA;
  const T = TAXI_MARRAKECH;
  const M = MEZQUITA;
  const lados = [-1, 1] as const;
  /** Una caja a un lado u otro: de |x| = a hasta |x| = b. */
  const aLado = (s: number, a: number, b: number, z0: number, z1: number, y1: number, op?: { y0?: number; pisable?: boolean }) => cajaDeEsquinas(Math.min(s * a, s * b), Math.max(s * a, s * b), z0, z1, y1, op);
  return {
    cajas: [
      ...lados.flatMap((s) => [
        aLado(s, P.hueco, P.cuerpo, P.z - P.fondo, P.z + P.fondo, P.clave),
        aLado(s, P.cuerpo, P.muro.x1, P.z - P.muro.fondo, P.z + P.muro.fondo, P.muro.alto, { pisable: true }),
        aLado(s, P.muro.x1, P.muro.x1 + 2 * P.torreon.medio, P.z - P.torreon.medio, P.z + P.torreon.medio, P.torreon.alto, { pisable: true }),
      ]),
      cajaDeEsquinas(-P.cuerpo, P.cuerpo, P.z - P.fondo, P.z + P.fondo, P.alto, { y0: P.clave, pisable: true }),
      ...PUESTOS_MARRAKECH.flatMap(([x, z]) => [
        cajaDeEsquinas(x - Q.mx, x + Q.mx, z - Q.mz, z + Q.mz, Q.alto, { pisable: true }),
        cajaDeEsquinas(x - Q.toldo.mx, x + Q.toldo.mx, z - Q.toldo.mz, z + Q.toldo.mz, Q.toldo.y1, { y0: Q.toldo.y0, pisable: true }),
      ]),
      cajaDeEsquinas(A.x - A.mx, A.x + A.mx, A.z - A.mz, A.z + A.mz, A.alto, { pisable: true }),
      cajaDeEsquinas(F.x - F.mx, F.x + F.mx, F.z - F.mz, F.z, F.pila, { pisable: true }),
      cajaDeEsquinas(F.x - F.mx, F.x + F.mx, F.z, F.z + F.mz, F.alto, { pisable: true }),
      cajaDeEsquinas(C.x - C.mx, C.x + C.mx, C.z - C.mz, C.z + C.mz, C.alto, { pisable: true }),
      ...TAXIS_MARRAKECH.map(([x, z]) => cajaDeEsquinas(x - T.mx, x + T.mx, z - T.mz, z + T.mz, T.alto, { pisable: true })),
      cajaDeEsquinas(M.x0, M.x1, M.z0, M.z1, M.alto, { pisable: true }),
    ],
    postes: [
      ...PUESTOS_MARRAKECH.flatMap(([x, z]) => lados.flatMap((a) => lados.map((b) => ({ x: x + a * Q.palo.dx, z: z + b * Q.palo.dz, r: Q.palo.r, y1: Q.toldo.y0 })))),
      ...COLUMNAS_ROTAS.map(([x, z, y1]) => ({ x, z, r: 0.6, y1 })),
      ...NARANJOS.map(([x, z]) => ({ x, z, r: 0.25, y1: 3 })),
      ...PALMERAS_MARRAKECH.map(([x, z]) => ({ x, z, r: 0.34, y1: 10 })),
    ],
  };
})();
/** Por encima de esto (m) ya no hay nada de la plaza. */
const ALTO_PLAZA = PUERTA_MEDINA.alto + 1;

/* ---------- La subida ---------- */

export type SalienteKoutoubia = SalienteCara;

export interface Koutoubia {
  indice: number;
  base: number;
  /** La terraza de arriba (m): el «rellano» de este tramo. */
  rellano: number;
  salientes: SalienteKoutoubia[];
}

/** La cara (z) a la altura de un saliente: sale hacia −z desde ahí. */
export function zCaraSalienteKoutoubia(s: SalienteKoutoubia): number {
  return caraKoutoubia(s.y).z;
}

/** La subida para una semilla (la misma para todos los de una sala): un trozo hasta cada balcón y el de la terraza. */
export function generarKoutoubia(semilla: number): Koutoubia {
  const azar: Azar = crearAzar(derivarSemilla(semilla, INDICE_MARRAKECH));
  const salientes: SalienteKoutoubia[] = [];
  PARADAS_KOUTOUBIA.forEach((p, i) => {
    const desde = i === 0 ? BASE_MARRAKECH : PARADAS_KOUTOUBIA[i - 1]!.y;
    salientes.push(...trozoEnCara(azar, desde, p.y, caraKoutoubia, centroZigzagKoutoubia, { borde: p.z0, grosor: p.grosor }));
  });
  return { indice: INDICE_MARRAKECH, base: BASE_MARRAKECH, rellano: CIMA_MARRAKECH, salientes };
}

/** ¿(x, z) cae encima del saliente? (marco de Marrakech) */
export function sobreSalienteKoutoubia(s: SalienteKoutoubia, x: number, z: number, margen = 0): boolean {
  const zc = zCaraSalienteKoutoubia(s);
  return Math.abs(x - s.u) <= s.ancho / 2 + margen && z <= zc + margen && z >= zc - s.fondo - margen;
}

/** Lo grueso de la parada (balcón o terraza), de lo de la plaza o nada, con la cara de arriba en `arriba` en (x, z). */
export function grosorParadaMarrakech(x: number, z: number, arriba: number): number {
  return grosorEnParadas(PARADAS_KOUTOUBIA, x, z, arriba) || (arriba < SUELO_MARRAKECH + ALTO_PLAZA ? grosorObstaculos(OBSTACULOS_MARRAKECH, x, z, arriba - SUELO_MARRAKECH) : 0);
}

/**
 * Lo más alto que se pisa debajo de (x, z) sin pasar de `techo` (marco de
 * Marrakech): la plaza, la rampa del Portal de llegada, lo de la plaza, los
 * balcones, la terraza con la rampa del Portal hacia Machu Picchu y los salientes.
 */
export function alturaSueloMarrakechLocal(t: Koutoubia, x: number, z: number, techo: number): number {
  let mejor = techo >= SUELO_MARRAKECH ? SUELO_MARRAKECH : -Infinity;
  const tomar = (y: number) => {
    if (y <= techo && y > mejor) mejor = y;
  };
  const ml = aMarcoDeLlegada(x, z);
  tomar(alturaRampaPortal(ml.x, ml.z) + LLEGADA_SOBRE_MADRID);
  tomar(SUELO_MARRAKECH + sueloObstaculos(OBSTACULOS_MARRAKECH, x, z, techo - SUELO_MARRAKECH));
  for (const m of BALCONES_MARRAKECH) if (dentro(m.rect, x, z)) tomar(m.y);
  if (dentro(TERRAZA_MARRAKECH, x, z)) {
    tomar(CIMA_MARRAKECH);
    tomar(alturaRampaMachuPicchu(x, z));
  }
  for (const s of t.salientes) if (s.y > mejor && s.y <= techo && sobreSalienteKoutoubia(s, x, z)) tomar(s.y);
  return mejor;
}

/**
 * Por dónde no se pasa (marco de Marrakech): la torre, lo de la plaza (la
 * puerta y la muralla, los puestos, la mezquita, los árboles…), el pretil de
 * los balcones (por los lados), las almenas de la terraza (por los lados y por
 * detrás: el lado de la subida queda abierto), la linterna, las barandillas de
 * los dos Portales y los bordes.
 */
export function limiteMarrakechLocal(p: { x: number; z: number }, y: number, salidaAbierta = false): { nx: number; nz: number } | null {
  const h = y - SUELO_MARRAKECH;
  let choque: { nx: number; nz: number } | null = null;
  if (h >= -1 && h < KOUTOUBIA.alto) {
    const w = KOUTOUBIA.medio;
    choque = fueraDeRectangulo(p, { x0: -w, x1: w, z0: -w, z1: w }) ?? choque;
  }
  if (h < ALTO_PLAZA) choque = fueraDeObstaculos(OBSTACULOS_MARRAKECH, p, h) ?? choque;
  const pretil = (r: Rectangulo, alto: number, mide: number, porDetras: boolean) => {
    if (y < alto - 0.3 || y > alto + mide || !dentro(r, p.x, p.z, 1)) return;
    if (p.x < r.x0 + RADIO_CUERPO) [p.x, choque] = [r.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
    if (p.x > r.x1 - RADIO_CUERPO) [p.x, choque] = [r.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
    if (porDetras && p.z > r.z1 - RADIO_CUERPO) [p.z, choque] = [r.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  };
  for (const m of BALCONES_MARRAKECH) pretil(m.rect, m.y, ALMENAS_MARRAKECH.balcon, false);
  pretil(TERRAZA_MARRAKECH, CIMA_MARRAKECH, ALMENAS_MARRAKECH.terraza, true);
  if (y >= CIMA_MARRAKECH - 0.3 && y < CIMA_MARRAKECH + LINTERNA.alto) {
    const L = LINTERNA;
    choque = fueraDeRectangulo(p, { x0: L.x - L.medio, x1: L.x + L.medio, z0: L.z - L.medio, z1: L.z + L.medio }) ?? choque;
  }
  // Las barandillas y zapatas de los dos Portales.
  const portales: [(x: number, z: number) => { x: number; z: number }, (x: number, z: number) => { x: number; z: number }, number, number][] = [
    [aMarcoDeMachuPicchu, deMarcoDeMachuPicchu, TERRAZA_SOBRE_MADRID, 1],
    [aMarcoDeLlegada, deMarcoDeLlegada, LLEGADA_SOBRE_MADRID, -1],
  ];
  for (const [ida, vuelta, sobre, signo] of portales) {
    const m = ida(p.x, p.z);
    // El ojo del Portal de salida, solo abierto se pasa; el de llegada queda cerrado (decisión 089).
    const c = barandillaPortal(m, y - sobre, !(signo === 1 && salidaAbierta));
    if (!c) continue;
    const v = vuelta(m.x, m.z);
    p.x = v.x;
    p.z = v.z;
    choque = { nx: signo * c.nx, nz: signo * c.nz };
  }
  const b = BORDES_MARRAKECH;
  if (p.x < b.x0 + RADIO_CUERPO) [p.x, choque] = [b.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
  if (p.x > b.x1 - RADIO_CUERPO) [p.x, choque] = [b.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
  if (p.z < b.z0 + RADIO_CUERPO) [p.z, choque] = [b.z0 + RADIO_CUERPO, { nx: 0, nz: -1 }];
  if (p.z > b.z1 - RADIO_CUERPO) [p.z, choque] = [b.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  return choque;
}

/* ---------- En el mundo ---------- */

/** Lo que se pisa en Marrakech (o −∞ fuera). */
export function alturaSueloMarrakech(t: Koutoubia, x: number, z: number, techo: number): number {
  if (!enMarrakech(x, z)) return -Infinity;
  const l = aLocalMarrakech(x, z);
  return alturaSueloMarrakechLocal(t, l.x, l.z, techo);
}

/** El límite de Marrakech en el mundo. */
export const limiteMarrakech: Limite = (p, y, abiertos) => {
  const l = aLocalMarrakech(p.x, p.z);
  const choque = limiteMarrakechLocal(l, y, abiertos?.marrakech);
  if (!choque) return null;
  const v = aMundoMarrakech(l.x, l.z);
  p.x = v.x;
  p.z = v.z;
  return choque;
};

/* ---------- Fragmentos ---------- */

/** Un fragmento por tercio, flotando sobre un saliente (ids 130, 131, 132), en el marco de Marrakech. */
export function generarFragmentosKoutoubia(semilla: number, t: Koutoubia, fragmentosPorTramo: number): { id: number; x: number; y: number; z: number }[] {
  const azar = crearAzar(derivarSemilla(semilla, 1000 + t.indice));
  const alto = t.rellano - t.base;
  const fragmentos: { id: number; x: number; y: number; z: number }[] = [];
  for (let i = 0; i < fragmentosPorTramo; i++) {
    const desde = t.base + (alto * i) / fragmentosPorTramo;
    const hasta = t.base + (alto * (i + 1)) / fragmentosPorTramo;
    const candidatos = t.salientes.filter((s) => s.y > desde + 5 && s.y < hasta && s.tipo !== 'descansillo');
    if (candidatos.length === 0) continue;
    const s = candidatos[Math.floor(azar() * candidatos.length)]!;
    fragmentos.push({ id: t.indice * 10 + i, x: s.u, y: s.y + 1.2, z: zCaraSalienteKoutoubia(s) - s.fondo + Math.min(1.2, s.fondo / 2) });
  }
  return fragmentos;
}
