/*
 * SÍDNEY, el tramo 13 (2010-2160 m), y la subida de la ÓPERA por el lomo de
 * sus velas blancas (decisión 140; Gabi, 20-dic: «sí a todo, empieza con
 * Sídney»: como en el 2D, la Ópera con el Harbour Bridge al lado, al atardecer
 * dorado y rosa, y los canguros). LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Se llega por el Portal de la terraza del Cristo, en Río, y se sale por otro
 * igual (el de Madrid, girado de cara a la Ópera) en el muelle, entre
 * jacarandas. El suelo de Sídney está a 2010 m, lo alto del Corcovado: el
 * contador no salta.
 *
 * LA ÓPERA, a escala de juego (186 m; la de verdad mide 65): cinco VELAS en
 * fila, encajadas una detrás de otra y cada una más alta. De frente, cada una
 * es un arco apuntado; de lado, se inclina hacia el norte. Se sube por el LOMO
 * de las cuatro primeras, por repisas en zigzag (subidaCara.ts): en la punta
 * de cada una hay un MIRADOR (a 38, 76 y 114 m) del que sale la siguiente.
 * Encima de la cuarta, la TERRAZA (150 m), con el PORTAL HACIA MARRAKECH a un
 * lado; y detrás sigue subiendo la quinta, que la corona.
 *
 * A los lados, pegadas, otras dos velas por costado; y aparte, la sala pequeña
 * y el restaurante, hechos igual (`SALAS_SIDNEY`):
 * lo que choca y lo que se dibuja sale de las mismas medidas.
 *
 * Sídney está lejos de todo lo demás (CENTRO_SIDNEY). Marco propio: X de lado
 * (el oeste, +x), Z hacia el norte; el origen, debajo de la terraza.
 */
import { CONFIG } from '../config.ts';
import { crearAzar, derivarSemilla, type Azar } from './azar.ts';
import type { Limite } from './ladera.ts';
import { cajaDeEsquinas, fueraDeObstaculos, grosorObstaculos, sueloObstaculos, type Obstaculos } from './obstaculos.ts';
import { CIMA_PUERTA, PORTAL, RAMPA, alturaRampaPortal, barandillaPortal } from './puerta.ts';
import { SUELO_SIDNEY, aLocalSidney, aMundoSidney, enSidney } from './sidneyMarco.ts';
import { trozoEnCara, type SalienteCara } from './subidaCara.ts';
import { grosorEnParadas, paradaEnPlanta, type Losa } from './techos.ts';
import type { Rectangulo } from './valencia.ts';

/** El tramo de Sídney es el decimotercero (índice 12). */
export const INDICE_SIDNEY = 12;
// Dónde está Sídney (su centro, su suelo y su marco): en sidneyMarco.ts, sin dependencias.
export { CENTRO_SIDNEY, SUELO_SIDNEY, aLocalSidney, aMundoSidney, enSidney } from './sidneyMarco.ts';

const RADIO_CUERPO = CONFIG.escalador.radio;

/* ---------- Las velas ---------- */

/**
 * Una vela (m): lo alta que es hasta la punta, su medio ancho en el suelo,
 * dónde tiene el lomo (z) en el suelo y cuánto se inclina hacia el norte de
 * abajo a la punta. `corte`: si se acaba antes de la punta (la terraza).
 */
export interface Vela {
  alto: number;
  ancho: number;
  z: number;
  inclina: number;
  corte?: number;
}

/** Una sala: sus velas en fila (de la más baja, al sur, a la más alta) y hasta dónde llega por detrás la cristalera de la última (z, en el suelo). */
export interface Sala {
  x: number;
  velas: readonly Vela[];
  fondo: number;
}

export const BASE_SIDNEY = SUELO_SIDNEY;
/** A qué alturas están los miradores (la punta de cada una de las tres primeras velas) y la terraza (m sobre el suelo). */
export const ALTOS_OPERA = [38, 76, 114, 150] as const;
export const CIMA_SIDNEY = SUELO_SIDNEY + ALTOS_OPERA[3];

/** La sala grande: la que se sube. */
export const SALA_GRANDE: Sala = {
  x: 0,
  velas: [
    { alto: 37.6, ancho: 34, z: -70, inclina: 12 },
    { alto: 75.6, ancho: 44, z: -63.6, inclina: 26 },
    { alto: 113.6, ancho: 52, z: -54.6, inclina: 38 },
    { alto: 182, ancho: 54, z: -43.7, inclina: 63.7, corte: 149 },
    { alto: 186, ancho: 58, z: -18.5, inclina: 60 },
  ],
  fondo: 66,
};
/** Las velas de los COSTADOS de la sala grande, dos a cada lado: le dan su silueta de velas sueltas. */
const COSTADO: Omit<Sala, 'x'> = {
  velas: [
    { alto: 47, ancho: 17, z: -62, inclina: 15 },
    { alto: 92, ancho: 23, z: -51, inclina: 31 },
  ],
  fondo: 6,
};
/** Todas las salas: la grande, sus costados, la pequeña (al este) y el restaurante (al oeste, delante). */
export const SALAS_SIDNEY: readonly Sala[] = [
  SALA_GRANDE,
  { x: -47, ...COSTADO },
  { x: 47, ...COSTADO },
  {
    x: -98,
    velas: [
      { alto: 26, ancho: 18, z: -46, inclina: 8 },
      { alto: 47, ancho: 23, z: -39, inclina: 16 },
      { alto: 72, ancho: 27, z: -29, inclina: 26 },
    ],
    fondo: 34,
  },
  {
    x: 96,
    velas: [
      { alto: 17, ancho: 14, z: -86, inclina: 6 },
      { alto: 31, ancho: 18, z: -79, inclina: 11 },
    ],
    fondo: -48,
  },
];

/** Lo redondas que son las esquinas de delante de una vela (parte de su medio ancho). */
const REDONDO = 0.35;

/** Hasta dónde llega de alta una vela (m): la punta, o donde la corta la terraza. */
export function topeVela(v: Vela): number {
  return v.corte ?? v.alto;
}

/** El medio ancho de una vela a `h` m del suelo: un arco apuntado (dos arcos de circunferencia que se juntan en la punta). */
export function medioAnchoVela(v: Vela, h: number): number {
  if (h >= v.alto) return 0;
  const R = (v.alto ** 2 + v.ancho ** 2) / (2 * v.ancho);
  return Math.sqrt(R ** 2 - Math.max(h, 0) ** 2) - (R - v.ancho);
}

/** El lomo de una vela (z) a `h` m del suelo, por el medio: casi recto abajo y más tumbado arriba. */
export function lomoVela(v: Vela, h: number): number {
  return v.z + v.inclina * Math.min(Math.max(h / v.alto, 0), 1) ** 1.6;
}

/** La superficie de delante de una vela (z) en `dx` (de lado, desde su medio) a `h` m: el lomo, con las esquinas redondas; ∞ si no llega hasta ahí. */
export function frenteVela(v: Vela, dx: number, h: number): number {
  const w = h < topeVela(v) ? medioAnchoVela(v, h) : 0;
  const x = Math.abs(dx);
  if (x >= w) return Infinity;
  const r = w * REDONDO;
  const q = Math.max(x - (w - r), 0);
  return lomoVela(v, h) + r - Math.sqrt(r * r - q * q);
}

/** Hasta dónde llega por detrás (z) la vela `i` de una sala a `h` m: hasta la siguiente, por dentro; la última, hasta su cristalera, que se abomba hacia el norte. */
export function detrasVela(s: Sala, i: number, h: number): number {
  const v = s.velas[i]!;
  const otra = s.velas[i + 1];
  if (otra) return frenteVela(otra, medioAnchoVela(v, h), h) + 0.5;
  const punta = lomoVela(v, v.alto) + 2;
  return punta + (s.fondo - punta) * Math.sqrt(Math.max(1 - (h / v.alto) ** 2, 0));
}

/** Lo primero que se toca de la Ópera yendo hacia el norte en (x, h) (z): la vela de delante o, por donde esa ya no llega, la de detrás. */
export function frenteOpera(x: number, h: number): number {
  let z = Infinity;
  for (const v of SALA_GRANDE.velas) z = Math.min(z, frenteVela(v, x, h));
  return z;
}

/**
 * Saca a `p` de las velas de una sala, agrandadas con el cuerpo, por el lado
 * más cercano. Devuelve hacia dónde queda la vela, o null si está fuera.
 */
export function fueraDeSala(s: Sala, p: { x: number; z: number }, h: number, margen: number = RADIO_CUERPO): { nx: number; nz: number } | null {
  let choque: { nx: number; nz: number } | null = null;
  for (let i = 0; i < s.velas.length; i++) {
    const v = s.velas[i]!;
    if (h >= topeVela(v)) continue;
    const w = medioAnchoVela(v, h);
    const lomo = lomoVela(v, h);
    const dx = p.x - s.x;
    if (Math.abs(dx) >= w + margen || p.z <= lomo - margen) continue;
    const detras = detrasVela(s, i, h);
    if (p.z >= detras + margen) continue;
    const sx = dx >= 0 ? 1 : -1;
    const r = w * REDONDO;
    const qx = Math.abs(dx) - (w - r);
    const qz = lomo + r - p.z;
    if (qx > 0 && qz > 0) {
      const d = Math.hypot(qx, qz);
      if (d >= r + margen) continue;
      p.x = s.x + sx * (w - r + (qx / d) * (r + margen));
      p.z = lomo + r - (qz / d) * (r + margen);
      choque = { nx: (-sx * qx) / d, nz: qz / d };
      continue;
    }
    const porLado = w + margen - Math.abs(dx);
    const porDelante = p.z - (lomo - margen);
    const porDetras = i === s.velas.length - 1 ? detras + margen - p.z : Infinity;
    if (porLado <= porDelante && porLado <= porDetras) {
      p.x = s.x + sx * (w + margen);
      choque = { nx: -sx, nz: 0 };
    } else if (porDelante <= porDetras) {
      p.z = lomo - margen;
      choque = { nx: 0, nz: 1 };
    } else {
      p.z = detras + margen;
      choque = { nx: 0, nz: -1 };
    }
  }
  return choque;
}

/** La cara por la que se sube a la altura `y` (m del juego): el lomo de la vela de ese trozo. */
export function caraOpera(y: number): { z: number } {
  const h = y - SUELO_SIDNEY;
  const k = ALTOS_OPERA.findIndex((a) => h <= a);
  return { z: lomoVela(SALA_GRANDE.velas[k < 0 ? 3 : k]!, h) };
}

/** Por dónde va el medio del zigzag (el lomo) y cuánto se aparta. */
export function centroZigzagOpera(): { u: number; ancho: number } {
  return { u: 0, ancho: 7 };
}

/* ---------- Los miradores y la terraza ---------- */

/** Lo que sobresalen los miradores por delante de la punta de su vela y su medio ancho (m). */
export const MIRADOR_SIDNEY = { sale: 3.2, medio: 14.5 } as const;
/** La terraza: su medio ancho, lo que vuela por delante y hasta dónde llega (z). */
const TERRAZA = { medio: 26, vuela: 3, z1: 35 } as const;

export interface MiradorSidney {
  y: number;
  rect: Rectangulo;
}

/** Los tres miradores (a 38, 76 y 114 m): en la punta de cada vela, hasta el lomo de la siguiente. */
export const MIRADORES_SIDNEY: readonly MiradorSidney[] = [0, 1, 2].map((i) => {
  const h = ALTOS_OPERA[i]!;
  const v = SALA_GRANDE.velas[i]!;
  return { y: SUELO_SIDNEY + h, rect: { x0: -MIRADOR_SIDNEY.medio, x1: MIRADOR_SIDNEY.medio, z0: lomoVela(v, h) - MIRADOR_SIDNEY.sale, z1: lomoVela(SALA_GRANDE.velas[i + 1]!, h) } };
});

/** La terraza (150 m): encima de la cuarta vela y a los dos lados de la quinta, que sigue subiendo. */
export const TERRAZA_SIDNEY: Rectangulo = { x0: -TERRAZA.medio, x1: TERRAZA.medio, z0: lomoVela(SALA_GRANDE.velas[3]!, ALTOS_OPERA[3]) - TERRAZA.vuela, z1: TERRAZA.z1 };

/** Lo gruesos que son (m), como se dibujan. */
export const GROSOR_MIRADOR_SIDNEY = 0.6;
export const GROSOR_TERRAZA_SIDNEY = 1.2;

/** Donde se para al subir, de abajo arriba: los tres miradores y la terraza. */
export const PARADAS_SIDNEY: readonly number[] = [...MIRADORES_SIDNEY.map((m) => m.y), CIMA_SIDNEY];
/** Las paradas con su grosor (decisión 088). Marco de Sídney. */
export const PARADAS_OPERA: readonly Losa[] = [
  ...MIRADORES_SIDNEY.map((m) => paradaEnPlanta(m.rect, m.y, GROSOR_MIRADOR_SIDNEY)),
  paradaEnPlanta(TERRAZA_SIDNEY, CIMA_SIDNEY, GROSOR_TERRAZA_SIDNEY),
];

/** Dónde pisar en una parada (z en el eje): en un mirador, por el medio; en la terraza, justo detrás del borde. */
export function puntoEnParada(y: number): number {
  const m = MIRADORES_SIDNEY.find((q) => Math.abs(q.y - y) < 1e-6);
  return m ? (m.rect.z0 + m.rect.z1) / 2 : TERRAZA_SIDNEY.z0 + 2.5;
}

/**
 * El Portal hacia Marrakech, en la terraza: a la derecha según se llega (−x:
 * a la izquierda queda el puente, sin nada delante), con la rampa de sur a
 * norte (como en Madrid), que empieza 6 m dentro desde el borde de la subida.
 */
export const PORTAL_MARRAKECH = { x: -15, z: TERRAZA_SIDNEY.z0 + 6 + PORTAL.rampa.largo + PORTAL.grueso / 2 } as const;

/** Lo que se sube la terraza respecto a la azotea de Madrid (para usar las reglas de su Portal). */
const TERRAZA_SOBRE_MADRID = CIMA_SIDNEY - CIMA_PUERTA;

function dentro(r: Rectangulo, x: number, z: number, margen = 0): boolean {
  return x >= r.x0 - margen && x <= r.x1 + margen && z >= r.z0 - margen && z <= r.z1 + margen;
}

/** Del marco de Sídney (en la terraza) al del Portal de Madrid: solo se desplaza. */
export function aMarcoDeMarrakech(x: number, z: number): { x: number; z: number } {
  return { x: x - PORTAL_MARRAKECH.x + PORTAL.x, z: z - PORTAL_MARRAKECH.z + PORTAL.z };
}
function deMarcoDeMarrakech(x: number, z: number): { x: number; z: number } {
  return { x: x + PORTAL_MARRAKECH.x - PORTAL.x, z: z + PORTAL_MARRAKECH.z - PORTAL.z };
}

/** Lo alto de la rampa o la pasarela del Portal hacia Marrakech en (x, z) (o −∞). */
export function alturaRampaMarrakech(x: number, z: number): number {
  const m = aMarcoDeMarrakech(x, z);
  return alturaRampaPortal(m.x, m.z) + TERRAZA_SOBRE_MADRID;
}

/* ---------- El Portal de llegada y el muelle ---------- */

/** El Portal de llegada: el de Madrid, al fondo del paseo y girado media vuelta, de cara a la Ópera. */
export const PORTAL_LLEGADA_SIDNEY = { x: 0, z: -215 } as const;
const LLEGADA_SOBRE_MADRID = SUELO_SIDNEY - CIMA_PUERTA;

/** De Sídney (marco local) al marco del Portal de Madrid: media vuelta alrededor del anillo. */
function aMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL.x - (x - PORTAL_LLEGADA_SIDNEY.x), z: PORTAL.z - (z - PORTAL_LLEGADA_SIDNEY.z) };
}
function deMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL_LLEGADA_SIDNEY.x - (x - PORTAL.x), z: PORTAL_LLEGADA_SIDNEY.z - (z - PORTAL.z) };
}

/** Dónde se aparece al llegar: al pie de la rampa del Portal de llegada, mirando a la Ópera (+z), con el Portal a la espalda. */
export function llegadaPortalSidney(): { x: number; y: number; z: number; orientacion: number } {
  const p = deMarcoDeLlegada(PORTAL.x, RAMPA.z0 - 1.5);
  return { x: p.x, y: SUELO_SIDNEY, z: p.z, orientacion: 0 };
}

/** Hasta dónde se puede andar (m): la punta de tierra en la que está la Ópera; alrededor, la bahía. */
export const BORDES_SIDNEY: Rectangulo = { x0: -130, x1: 130, z0: -270, z1: 92 };

/* ---------- Lo que hay por el muelle: se dibuja aquí mismo y choca (decisión 083) ---------- */

/** El FARO de rayas rojas y blancas: su torre (radio y alto) y la caseta de al lado, hacia el este. */
export const FARO = { x: 44, z: -150, radio: 2.9, alto: 17, caseta: { x0: -8.2, x1: -2.4, mz: 2.2, alto: 3.2 } } as const;
/** La FURGONETA de surf, con las tablas en el techo: a lo largo de z. */
export const FURGONETA = { x: -24, z: -168, mx: 1.15, mz: 2.6, alto: 2.3 } as const;
/** La caseta de los SOCORRISTAS, roja y amarilla. */
export const SOCORRISTA = { x: -42, z: -122, m: 2, alto: 4.2 } as const;
/** Las tablas de surf clavadas en fila, junto a la caseta. */
export const TABLAS_SURF: readonly (readonly [number, number])[] = [0, 1, 2, 3, 4].map((i) => [-36.5 + i * 1.7, -121 - (i % 2) * 0.5] as const);
/** La señal amarilla de «ojo, canguros». */
export const SENAL_CANGURO = { x: 9, z: -178, alto: 3 } as const;

/** Las JACARANDAS del paseo, en flor (su tronco). */
export const JACARANDAS: readonly (readonly [number, number])[] = [
  ...[-196, -180, -164, -148, -132, -116, -100].flatMap((z) => [[-13, z], [13, z]] as const),
  [-34, -192], [30, -196], [62, -176], [-62, -158], [74, -128], [-74, -190], [94, -192], [-98, -134], [-30, -98], [32, -104],
];
/** Los eucaliptos, por los lados y por detrás (su tronco). */
export const EUCALIPTOS: readonly (readonly [number, number])[] = [
  [-58, -104], [-84, -108], [-112, -96], [-108, -160], [-90, -216], [-52, -228], [-118, -236], [54, -220], [86, -232], [116, -204],
  [112, -156], [114, -112], [58, -84], [80, -30], [104, -24], [112, 14], [88, 34], [78, 68], [104, 76], [-84, 62], [-106, 58], [-118, -72],
  [28, -240], [-26, -244],
];

/** Todo lo que choca por el muelle (en el marco de Sídney, con las alturas sobre el suelo). */
export const OBSTACULOS_SIDNEY: Obstaculos = (() => {
  const F = FARO;
  const V = FURGONETA;
  const S = SOCORRISTA;
  return {
    cajas: [
      cajaDeEsquinas(F.x + F.caseta.x0, F.x + F.caseta.x1, F.z - F.caseta.mz, F.z + F.caseta.mz, F.caseta.alto, { pisable: true }),
      cajaDeEsquinas(V.x - V.mx, V.x + V.mx, V.z - V.mz, V.z + V.mz, V.alto, { pisable: true }),
      cajaDeEsquinas(S.x - S.m, S.x + S.m, S.z - S.m, S.z + S.m, S.alto, { pisable: true }),
    ],
    postes: [
      { x: F.x, z: F.z, r: F.radio, y1: F.alto },
      { x: SENAL_CANGURO.x, z: SENAL_CANGURO.z, r: 0.12, y1: SENAL_CANGURO.alto },
      ...TABLAS_SURF.map(([x, z]) => ({ x, z, r: 0.34, y1: 2.5 })),
      ...JACARANDAS.map(([x, z]) => ({ x, z, r: 0.35, y1: 5 })),
      ...EUCALIPTOS.map(([x, z]) => ({ x, z, r: 0.45, y1: 8 })),
    ],
  };
})();

/* ---------- La subida ---------- */

export type SalienteOpera = SalienteCara;

export interface Opera {
  indice: number;
  base: number;
  /** La terraza de arriba (m): el «rellano» de este tramo. */
  rellano: number;
  salientes: SalienteOpera[];
}

/** La cara (z) a la altura de un saliente: sale hacia −z desde ahí. */
export function zCaraSalienteOpera(s: SalienteOpera): number {
  return caraOpera(s.y).z;
}

/**
 * Hasta dónde llega un saliente por detrás (z): cerca de la punta de una vela,
 * que se estrecha, sigue hasta la de detrás (si no, quedaría en el aire, con
 * un hueco por el que colarse).
 */
export function zDetrasSalienteOpera(s: SalienteOpera): number {
  const h = s.y - SUELO_SIDNEY;
  return Math.max(zCaraSalienteOpera(s), frenteOpera(s.u - s.ancho / 2, h), frenteOpera(s.u + s.ancho / 2, h));
}

/** La subida para una semilla (la misma para todos los de una sala): un trozo hasta cada mirador y el de la terraza. */
export function generarOpera(semilla: number): Opera {
  const azar: Azar = crearAzar(derivarSemilla(semilla, INDICE_SIDNEY));
  const salientes: SalienteOpera[] = [];
  PARADAS_OPERA.forEach((p, i) => {
    const desde = i === 0 ? BASE_SIDNEY : PARADAS_OPERA[i - 1]!.y;
    salientes.push(...trozoEnCara(azar, desde, p.y, caraOpera, centroZigzagOpera, { borde: p.z0, grosor: p.grosor }));
  });
  return { indice: INDICE_SIDNEY, base: BASE_SIDNEY, rellano: CIMA_SIDNEY, salientes };
}

/** ¿(x, z) cae encima del saliente? (marco de Sídney) */
export function sobreSalienteOpera(s: SalienteOpera, x: number, z: number, margen = 0): boolean {
  return Math.abs(x - s.u) <= s.ancho / 2 + margen && z >= zCaraSalienteOpera(s) - s.fondo - margen && z <= zDetrasSalienteOpera(s) + margen;
}

/** Lo grueso de la parada (mirador o terraza), de lo del muelle o nada, con la cara de arriba en `arriba` en (x, z). */
export function grosorParadaSidney(x: number, z: number, arriba: number): number {
  return grosorEnParadas(PARADAS_OPERA, x, z, arriba) || (arriba < SUELO_SIDNEY + 6 ? grosorObstaculos(OBSTACULOS_SIDNEY, x, z, arriba - SUELO_SIDNEY) : 0);
}

/**
 * Lo más alto que se pisa debajo de (x, z) sin pasar de `techo` (marco de
 * Sídney): el muelle, la rampa del Portal de llegada, lo del muelle, los
 * miradores, la terraza con la rampa del Portal hacia Marrakech y los salientes.
 */
export function alturaSueloSidneyLocal(t: Opera, x: number, z: number, techo: number): number {
  let mejor = techo >= SUELO_SIDNEY ? SUELO_SIDNEY : -Infinity;
  const tomar = (y: number) => {
    if (y <= techo && y > mejor) mejor = y;
  };
  const ml = aMarcoDeLlegada(x, z);
  tomar(alturaRampaPortal(ml.x, ml.z) + LLEGADA_SOBRE_MADRID);
  tomar(SUELO_SIDNEY + sueloObstaculos(OBSTACULOS_SIDNEY, x, z, techo - SUELO_SIDNEY));
  for (const m of MIRADORES_SIDNEY) if (dentro(m.rect, x, z)) tomar(m.y);
  if (dentro(TERRAZA_SIDNEY, x, z)) {
    tomar(CIMA_SIDNEY);
    tomar(alturaRampaMarrakech(x, z));
  }
  for (const s of t.salientes) if (s.y > mejor && s.y <= techo && sobreSalienteOpera(s, x, z)) tomar(s.y);
  return mejor;
}

/**
 * Por dónde no se pasa (marco de Sídney): las velas de las tres salas (a cada
 * altura, lo que miden ahí), lo del muelle (el faro, la furgoneta, los
 * árboles…), la barandilla de los miradores (por los lados) y de la terraza
 * (por los lados y por detrás: el sur, el de la subida, queda abierto), las de
 * los dos Portales y los bordes.
 */
export function limiteSidneyLocal(p: { x: number; z: number }, y: number, salidaAbierta = false): { nx: number; nz: number } | null {
  const h = y - SUELO_SIDNEY;
  let choque: { nx: number; nz: number } | null = null;
  if (h >= -1) for (const s of SALAS_SIDNEY) choque = fueraDeSala(s, p, Math.max(h, 0)) ?? choque;
  if (h < FARO.alto + 1) choque = fueraDeObstaculos(OBSTACULOS_SIDNEY, p, h) ?? choque;
  const pretil = (r: Rectangulo, alto: number, conNorte: boolean) => {
    if (y < alto - 0.3 || y > alto + 1.1 || !dentro(r, p.x, p.z, 1)) return;
    if (p.x < r.x0 + RADIO_CUERPO) [p.x, choque] = [r.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
    if (p.x > r.x1 - RADIO_CUERPO) [p.x, choque] = [r.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
    if (conNorte && p.z > r.z1 - RADIO_CUERPO) [p.z, choque] = [r.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  };
  for (const m of MIRADORES_SIDNEY) pretil(m.rect, m.y, false);
  pretil(TERRAZA_SIDNEY, CIMA_SIDNEY, true);
  // Las barandillas y zapatas de los dos Portales.
  const portales: [(x: number, z: number) => { x: number; z: number }, (x: number, z: number) => { x: number; z: number }, number, number][] = [
    [aMarcoDeMarrakech, deMarcoDeMarrakech, TERRAZA_SOBRE_MADRID, 1],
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
  const b = BORDES_SIDNEY;
  if (p.x < b.x0 + RADIO_CUERPO) [p.x, choque] = [b.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
  if (p.x > b.x1 - RADIO_CUERPO) [p.x, choque] = [b.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
  if (p.z < b.z0 + RADIO_CUERPO) [p.z, choque] = [b.z0 + RADIO_CUERPO, { nx: 0, nz: -1 }];
  if (p.z > b.z1 - RADIO_CUERPO) [p.z, choque] = [b.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  return choque;
}

/* ---------- En el mundo ---------- */

/** Lo que se pisa en Sídney (o −∞ fuera). */
export function alturaSueloSidney(t: Opera, x: number, z: number, techo: number): number {
  if (!enSidney(x, z)) return -Infinity;
  const l = aLocalSidney(x, z);
  return alturaSueloSidneyLocal(t, l.x, l.z, techo);
}

/** El límite de Sídney en el mundo. */
export const limiteSidney: Limite = (p, y, abiertos) => {
  const l = aLocalSidney(p.x, p.z);
  const choque = limiteSidneyLocal(l, y, abiertos?.sidney);
  if (!choque) return null;
  const v = aMundoSidney(l.x, l.z);
  p.x = v.x;
  p.z = v.z;
  return choque;
};

/* ---------- Fragmentos ---------- */

/** Un fragmento por tercio, flotando sobre un saliente (ids 120, 121, 122), en el marco de Sídney. */
export function generarFragmentosOpera(semilla: number, t: Opera, fragmentosPorTramo: number): { id: number; x: number; y: number; z: number }[] {
  const azar = crearAzar(derivarSemilla(semilla, 1000 + t.indice));
  const alto = t.rellano - t.base;
  const fragmentos: { id: number; x: number; y: number; z: number }[] = [];
  for (let i = 0; i < fragmentosPorTramo; i++) {
    const desde = t.base + (alto * i) / fragmentosPorTramo;
    const hasta = t.base + (alto * (i + 1)) / fragmentosPorTramo;
    const candidatos = t.salientes.filter((s) => s.y > desde + 5 && s.y < hasta && s.tipo !== 'descansillo');
    if (candidatos.length === 0) continue;
    const s = candidatos[Math.floor(azar() * candidatos.length)]!;
    fragmentos.push({ id: t.indice * 10 + i, x: s.u, y: s.y + 1.2, z: zCaraSalienteOpera(s) - s.fondo + Math.min(1.2, s.fondo / 2) });
  }
  return fragmentos;
}
