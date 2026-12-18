/*
 * RÍO DE JANEIRO, el tramo 12 (1860-2010 m), y la subida del CORCOVADO hasta
 * los pies del Cristo Redentor (decisión 130; Gabi eligió: «el Corcovado y el
 * Cristo», «atardecer de carnaval» y «tucanes»). LÓGICA PURA: sin Three.js,
 * sin DOM y sin red.
 *
 * Se llega por el Portal de la terraza de la pagoda de Tokio y se sale por
 * otro igual (el de Madrid, girado de cara a la montaña) en la plaza, entre
 * palmeras. El suelo de Río está a 1860 m, lo alto de la pagoda: el contador
 * no salta.
 *
 * EL CORCOVADO, a escala de juego (150 m; el de verdad mide 710): un peñón de
 * granito con las esquinas redondas que se estrecha al subir. Se sube por su
 * CARA SUR, llana por el medio, por repisas de roca con hierba en zigzag
 * (subidaCara.ts), en cuatro trozos separados por tres MIRADORES (a 38, 76 y
 * 114 m). Arriba, una TERRAZA con balaustrada, el CRISTO con los brazos
 * abiertos en su pedestal y, a un lado, el PORTAL HACIA SÍDNEY (el de Madrid,
 * 1050 m más alto).
 *
 * Río está lejos de todo lo demás (CENTRO_RIO). Marco propio con el origen en
 * el medio de la montaña: X de lado, Z hacia el norte.
 */
import { CONFIG } from '../config.ts';
import { crearAzar, derivarSemilla, type Azar } from './azar.ts';
import type { Limite } from './ladera.ts';
import { cajaDeEsquinas, fueraDeObstaculos, grosorObstaculos, sueloObstaculos, type Obstaculos } from './obstaculos.ts';
import { CIMA_PUERTA, PORTAL, RAMPA, alturaRampaPortal, barandillaPortal } from './puerta.ts';
import { SUELO_RIO, aLocalRio, aMundoRio, enRio } from './rioMarco.ts';
import { trozoEnCara, type SalienteCara } from './subidaCara.ts';
import { grosorEnParadas, paradaEnPlanta, type Losa } from './techos.ts';
import { fueraDeRectangulo, type Rectangulo } from './valencia.ts';

/** El tramo de Río es el duodécimo (índice 11). */
export const INDICE_RIO = 11;
// Dónde está Río (su centro, su suelo y su marco): en rioMarco.ts, sin dependencias.
export { CENTRO_RIO, SUELO_RIO, aLocalRio, aMundoRio, enRio } from './rioMarco.ts';

const RADIO_CUERPO = CONFIG.escalador.radio;

/* ---------- La forma de la montaña ---------- */

/**
 * El Corcovado (m): el medio lado abajo y arriba, lo alto, lo redondas que son
 * las esquinas (parte del medio lado) y a qué alturas están los miradores.
 */
export const CORCOVADO = { abajo: 40, arriba: 23, alto: 150, redondo: 0.4, miradores: [38, 76, 114] } as const;
export const BASE_RIO = SUELO_RIO;
export const CIMA_RIO = SUELO_RIO + CORCOVADO.alto;

/** Medio lado de la montaña (m) a `h` m del suelo: 40 abajo y 23 arriba. */
export function medioLadoCorcovado(h: number): number {
  const q = Math.min(Math.max(h / CORCOVADO.alto, 0), 1);
  return CORCOVADO.abajo + (CORCOVADO.arriba - CORCOVADO.abajo) * q;
}

/** Medio ancho de lo LLANO de cada cara (m) a `h` m del suelo: de ahí hacia fuera, la esquina redonda. */
export function medioLlanoCorcovado(h: number): number {
  return medioLadoCorcovado(h) * (1 - CORCOVADO.redondo);
}

/** La cara sur a la altura `y` (m del juego): su z (se mete al subir) y de dónde a dónde es llana en x. */
export function caraCorcovado(y: number): { z: number; x0: number; x1: number } {
  const h = y - SUELO_RIO;
  const llano = medioLlanoCorcovado(h);
  return { z: -medioLadoCorcovado(h), x0: -llano, x1: llano };
}

/** Por dónde va el medio del zigzag (el centro de la cara) y cuánto se aparta. */
export function centroZigzagCorcovado(y: number): { u: number; ancho: number } {
  return { u: 0, ancho: Math.min(medioLlanoCorcovado(y - SUELO_RIO) - 4.5, 7) };
}

/**
 * Saca a `p` de un cuadrado de medio lado `w` con las esquinas redondas (de
 * `r` m), agrandado con el cuerpo: la montaña a una altura. Devuelve hacia
 * dónde queda la roca, o null si está fuera.
 */
export function fueraDeRedondeado(p: { x: number; z: number }, w: number, r: number, margen: number = RADIO_CUERPO): { nx: number; nz: number } | null {
  const c = w - r;
  const qx = Math.abs(p.x) - c;
  const qz = Math.abs(p.z) - c;
  const sx = p.x >= 0 ? 1 : -1;
  const sz = p.z >= 0 ? 1 : -1;
  const R = r + margen;
  if (qx > 0 && qz > 0) {
    const d = Math.hypot(qx, qz);
    if (d >= R) return null;
    p.x = sx * (c + (qx / d) * R);
    p.z = sz * (c + (qz / d) * R);
    return { nx: (-sx * qx) / d, nz: (-sz * qz) / d };
  }
  if (Math.max(qx, qz) >= R) return null;
  if (qx > qz) {
    p.x = sx * (c + R);
    return { nx: -sx, nz: 0 };
  }
  p.z = sz * (c + R);
  return { nx: 0, nz: -sz };
}

/* ---------- Los miradores y la terraza ---------- */

/** Lo que sobresalen los miradores por delante de la roca y su medio ancho; y lo que vuela la terraza (m). */
export const MIRADOR_RIO = { sale: 3, medio: 14.5 } as const;
const VUELO_TERRAZA = 4;

export interface MiradorRio {
  y: number;
  rect: Rectangulo;
}

/** Los tres miradores (a 38, 76 y 114 m): una repisa de piedra delante de la cara sur. */
export const MIRADORES_RIO: readonly MiradorRio[] = CORCOVADO.miradores.map((h) => {
  const w = medioLadoCorcovado(h);
  return { y: SUELO_RIO + h, rect: { x0: -MIRADOR_RIO.medio, x1: MIRADOR_RIO.medio, z0: -w - MIRADOR_RIO.sale, z1: -w } };
});

/** La terraza de arriba (150 m): llana, vuela 4 m alrededor de la cumbre. */
export const TERRAZA_RIO: Rectangulo = (() => {
  const w = CORCOVADO.arriba + VUELO_TERRAZA;
  return { x0: -w, x1: w, z0: -w, z1: w };
})();

/** Lo gruesos que son (m), como se dibujan. */
export const GROSOR_MIRADOR_RIO = 0.6;
export const GROSOR_TERRAZA_RIO = 1.2;

/** Donde se para al subir, de abajo arriba: los tres miradores y la terraza. */
export const PARADAS_RIO: readonly number[] = [...MIRADORES_RIO.map((m) => m.y), CIMA_RIO];
/** Las paradas con su grosor (decisión 088). Marco de Río. */
export const PARADAS_CORCOVADO: readonly Losa[] = [
  ...MIRADORES_RIO.map((m) => paradaEnPlanta(m.rect, m.y, GROSOR_MIRADOR_RIO)),
  paradaEnPlanta(TERRAZA_RIO, CIMA_RIO, GROSOR_TERRAZA_RIO),
];

/** Dónde pisar en una parada (z en el eje): en un mirador, por el medio; en la terraza, justo detrás del borde. */
export function puntoEnParada(y: number): number {
  const m = MIRADORES_RIO.find((q) => Math.abs(q.y - y) < 1e-6);
  return m ? (m.rect.z0 + m.rect.z1) / 2 : TERRAZA_RIO.z0 + 2.5;
}

/**
 * El Portal hacia Sídney, en la terraza: a un lado (+x) del Cristo, con la
 * rampa de sur a norte (como en Madrid), que empieza 6 m dentro desde el borde
 * de la subida.
 */
export const PORTAL_SIDNEY = { x: 16.5, z: TERRAZA_RIO.z0 + 6 + PORTAL.rampa.largo + PORTAL.grueso / 2 } as const;

/**
 * El CRISTO REDENTOR, en medio de la terraza y mirando al sur, a quien sube
 * (m): el pedestal (medio lado y alto), el cuerpo (medio ancho que choca), lo
 * alto que es con el pedestal y lo que abre cada brazo. El de verdad mide 38 m
 * con su pedestal; este, 27: para que desde la terraza se vea entero.
 */
export const CRISTO = { x: 0, z: 9, pedestal: { medio: 3.4, alto: 5 }, cuerpo: 2, alto: 27, brazo: 10 } as const;

/** Lo que se sube la terraza respecto a la azotea de Madrid (para usar las reglas de su Portal). */
const TERRAZA_SOBRE_MADRID = CIMA_RIO - CIMA_PUERTA;

function dentro(r: Rectangulo, x: number, z: number, margen = 0): boolean {
  return x >= r.x0 - margen && x <= r.x1 + margen && z >= r.z0 - margen && z <= r.z1 + margen;
}

/** Del marco de Río (en la terraza) al del Portal de Madrid: solo se desplaza. */
export function aMarcoDeSidney(x: number, z: number): { x: number; z: number } {
  return { x: x - PORTAL_SIDNEY.x + PORTAL.x, z: z - PORTAL_SIDNEY.z + PORTAL.z };
}
function deMarcoDeSidney(x: number, z: number): { x: number; z: number } {
  return { x: x + PORTAL_SIDNEY.x - PORTAL.x, z: z + PORTAL_SIDNEY.z - PORTAL.z };
}

/** Lo alto de la rampa o la pasarela del Portal hacia Sídney en (x, z) (o −∞). */
export function alturaRampaSidney(x: number, z: number): number {
  const m = aMarcoDeSidney(x, z);
  return alturaRampaPortal(m.x, m.z) + TERRAZA_SOBRE_MADRID;
}

/* ---------- El Portal de llegada y la plaza ---------- */

/** El Portal de llegada: el de Madrid, al fondo del paseo y girado media vuelta, de cara a la montaña. */
export const PORTAL_LLEGADA_RIO = { x: 0, z: -195 } as const;
const LLEGADA_SOBRE_MADRID = SUELO_RIO - CIMA_PUERTA;

/** De Río (marco local) al marco del Portal de Madrid: media vuelta alrededor del anillo. */
function aMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL.x - (x - PORTAL_LLEGADA_RIO.x), z: PORTAL.z - (z - PORTAL_LLEGADA_RIO.z) };
}
function deMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL_LLEGADA_RIO.x - (x - PORTAL.x), z: PORTAL_LLEGADA_RIO.z - (z - PORTAL.z) };
}

/** Dónde se aparece al llegar: al pie de la rampa del Portal de llegada, mirando a la montaña (+z), con el Portal a la espalda. */
export function llegadaPortalRio(): { x: number; y: number; z: number; orientacion: number } {
  const p = deMarcoDeLlegada(PORTAL.x, RAMPA.z0 - 1.5);
  return { x: p.x, y: SUELO_RIO, z: p.z, orientacion: 0 };
}

/** Hasta dónde se puede andar (m): la plaza y la selva de alrededor de la montaña. */
export const BORDES_RIO: Rectangulo = { x0: -130, x1: 130, z0: -255, z1: 100 };

/* ---------- Lo que hay por la plaza: se dibuja aquí mismo y choca (decisión 083) ---------- */

/**
 * Los ARCOS DE LAPA, el acueducto blanco que cruza el paseo: los pilares (cada
 * `paso` m, de medio ancho `pilar`, `n` a cada lado del paseo), el arranque y
 * la clave de los arcos de abajo, y lo alto que es. Se pasa por debajo. Por
 * arriba va el tranvía amarillo.
 */
export const ARCOS_LAPA = { z: -120, fondo: 1.4, pilar: 1, paso: 9, n: 7, arranque: 7, clave: 10.5, alto: 16 } as const;
/** El centro (x) de cada pilar: el paseo pasa por el arco del medio. */
export const PILARES_LAPA: readonly number[] = [-1, 1].flatMap((s) => Array.from({ length: ARCOS_LAPA.n }, (_, i) => s * ARCOS_LAPA.paso * (i + 0.5)));

/** La CARROZA de carnaval, aparcada a un lado: la base (se sube uno de un salto) y lo de encima. */
export const CARROZA = { x: 25, z: -152, base: { mx: 2.6, mz: 5.5, alto: 1.5 }, cuerpo: { mx: 1.7, z0: -3.2, z1: 4.6, alto: 6 } } as const;

/** Las CASAS DE COLORES, a los dos lados del paseo: de x0 a x1 (y su simétrica), de dónde a dónde en z y lo altas que son. */
export const CASAS_RIO = {
  x0: 12.5,
  x1: 20,
  hileras: [
    { z0: -108, z1: -100, alto: [6.4, 8] },
    { z0: -100, z1: -92, alto: [8.2, 6] },
    { z0: -92, z1: -84, alto: [5.6, 7.4] },
    { z0: -84, z1: -76, alto: [7.6, 6.6] },
  ],
} as const;

/** El TRENCITO rojo del Corcovado, parado en su apeadero: un vagón a lo largo de x. */
export const TRENCITO = { x: -36, z: -60, largo: 15, ancho: 2.8, alto: 3.4 } as const;

/** Las palmeras del paseo (su tronco). */
export const PALMERAS_RIO: readonly (readonly [number, number])[] = [
  ...[-170, -158, -146, -134].flatMap((z) => [[-9.5, z], [9.5, z]] as const),
  ...[-66, -56].flatMap((z) => [[-11, z], [11, z]] as const),
  [-40, -150], [-58, -170], [52, -172], [60, -138], [-70, -128], [-28, -215], [30, -218], [84, -160], [-90, -180],
];
/** Los árboles de la selva (su tronco): al pie de la montaña, por los lados y por detrás. */
export const ARBOLES_RIO: readonly (readonly [number, number])[] = [
  [30, -56], [42, -48], [54, -62], [66, -40], [-62, -46], [-56, -74], [-74, -62], [40, -78], [74, -78], [-84, -34],
  [54, -20], [62, 4], [52, 26], [70, 34], [84, -12], [-54, -14], [-66, 8], [-52, 30], [-76, 36], [-88, 4],
  [40, 54], [18, 58], [-6, 54], [-30, 60], [-48, 66], [58, 72], [30, 82], [-16, 84], [-70, 80], [86, 64],
  [100, -60], [104, 20], [-106, -70], [-108, 24], [-104, 70], [106, -110], [-104, -120],
];

/** Todo lo que choca por la plaza (en el marco de Río, con las alturas sobre el suelo). */
export const OBSTACULOS_RIO: Obstaculos = (() => {
  const A = ARCOS_LAPA;
  const C = CARROZA;
  const H = CASAS_RIO;
  const T = TRENCITO;
  const x1 = PILARES_LAPA[PILARES_LAPA.length - 1]! + A.pilar;
  return {
    cajas: [
      ...PILARES_LAPA.map((x) => cajaDeEsquinas(x - A.pilar, x + A.pilar, A.z - A.fondo, A.z + A.fondo, A.clave)),
      cajaDeEsquinas(-x1, x1, A.z - A.fondo, A.z + A.fondo, A.alto, { y0: A.clave, pisable: true }),
      cajaDeEsquinas(C.x - C.base.mx, C.x + C.base.mx, C.z - C.base.mz, C.z + C.base.mz, C.base.alto, { pisable: true }),
      cajaDeEsquinas(C.x - C.cuerpo.mx, C.x + C.cuerpo.mx, C.z + C.cuerpo.z0, C.z + C.cuerpo.z1, C.cuerpo.alto, { pisable: true }),
      ...H.hileras.flatMap((h) => [cajaDeEsquinas(H.x0, H.x1, h.z0, h.z1, h.alto[0], { pisable: true }), cajaDeEsquinas(-H.x1, -H.x0, h.z0, h.z1, h.alto[1], { pisable: true })]),
      cajaDeEsquinas(T.x - T.largo / 2, T.x + T.largo / 2, T.z - T.ancho / 2, T.z + T.ancho / 2, T.alto, { pisable: true }),
    ],
    postes: [...PALMERAS_RIO.map(([x, z]) => ({ x, z, r: 0.3, y1: 9 })), ...ARBOLES_RIO.map(([x, z]) => ({ x, z, r: 0.5, y1: 7 }))],
  };
})();

/* ---------- La subida ---------- */

export type SalienteCorcovado = SalienteCara;

export interface Corcovado {
  indice: number;
  base: number;
  /** La terraza de arriba (m): el «rellano» de este tramo. */
  rellano: number;
  salientes: SalienteCorcovado[];
}

/** La cara (z) a la altura de un saliente: sale hacia −z desde ahí. */
export function zCaraSalienteCorcovado(s: SalienteCorcovado): number {
  return caraCorcovado(s.y).z;
}

/** La subida para una semilla (la misma para todos los de una sala): un trozo hasta cada mirador y el de la terraza. */
export function generarCorcovado(semilla: number): Corcovado {
  const azar: Azar = crearAzar(derivarSemilla(semilla, INDICE_RIO));
  const salientes: SalienteCorcovado[] = [];
  PARADAS_CORCOVADO.forEach((p, i) => {
    const desde = i === 0 ? BASE_RIO : PARADAS_CORCOVADO[i - 1]!.y;
    salientes.push(...trozoEnCara(azar, desde, p.y, caraCorcovado, centroZigzagCorcovado, { borde: p.z0, grosor: p.grosor }));
  });
  return { indice: INDICE_RIO, base: BASE_RIO, rellano: CIMA_RIO, salientes };
}

/** ¿(x, z) cae encima del saliente? (marco de Río) */
export function sobreSalienteCorcovado(s: SalienteCorcovado, x: number, z: number, margen = 0): boolean {
  const zc = zCaraSalienteCorcovado(s);
  return Math.abs(x - s.u) <= s.ancho / 2 + margen && z <= zc + margen && z >= zc - s.fondo - margen;
}

/** Lo grueso de la parada (mirador o terraza), de lo de la plaza o nada, con la cara de arriba en `arriba` en (x, z). */
export function grosorParadaRio(x: number, z: number, arriba: number): number {
  return grosorEnParadas(PARADAS_CORCOVADO, x, z, arriba) || (arriba < SUELO_RIO + ARCOS_LAPA.alto + 1 ? grosorObstaculos(OBSTACULOS_RIO, x, z, arriba - SUELO_RIO) : 0);
}

/**
 * Lo más alto que se pisa debajo de (x, z) sin pasar de `techo` (marco de
 * Río): la plaza, la rampa del Portal de llegada, lo de la plaza, los
 * miradores, la terraza con la rampa del Portal hacia Sídney y los salientes.
 */
export function alturaSueloRioLocal(t: Corcovado, x: number, z: number, techo: number): number {
  let mejor = techo >= SUELO_RIO ? SUELO_RIO : -Infinity;
  const tomar = (y: number) => {
    if (y <= techo && y > mejor) mejor = y;
  };
  const ml = aMarcoDeLlegada(x, z);
  tomar(alturaRampaPortal(ml.x, ml.z) + LLEGADA_SOBRE_MADRID);
  tomar(SUELO_RIO + sueloObstaculos(OBSTACULOS_RIO, x, z, techo - SUELO_RIO));
  for (const m of MIRADORES_RIO) if (dentro(m.rect, x, z)) tomar(m.y);
  if (dentro(TERRAZA_RIO, x, z)) {
    tomar(CIMA_RIO);
    tomar(alturaRampaSidney(x, z));
  }
  for (const s of t.salientes) if (sobreSalienteCorcovado(s, x, z)) tomar(s.y);
  return mejor;
}

/**
 * Por dónde no se pasa (marco de Río): la montaña (a cada altura, su cuadrado
 * de esquinas redondas), lo de la plaza (los arcos, las casas, la carroza, los
 * árboles…), el pretil de los miradores (por los lados), la balaustrada de la
 * terraza (por los lados y por detrás: el sur, el de la subida, queda abierto),
 * el Cristo, las barandillas de los dos Portales y los bordes.
 */
export function limiteRioLocal(p: { x: number; z: number }, y: number, salidaAbierta = false): { nx: number; nz: number } | null {
  const h = y - SUELO_RIO;
  let choque: { nx: number; nz: number } | null = null;
  if (h >= -1 && h < CORCOVADO.alto) {
    const w = medioLadoCorcovado(h);
    choque = fueraDeRedondeado(p, w, w * CORCOVADO.redondo) ?? choque;
  }
  if (h < ARCOS_LAPA.alto + 1) choque = fueraDeObstaculos(OBSTACULOS_RIO, p, h) ?? choque;
  const pretil = (r: Rectangulo, alto: number, conNorte: boolean) => {
    if (y < alto - 0.3 || y > alto + 1.1 || !dentro(r, p.x, p.z, 1)) return;
    if (p.x < r.x0 + RADIO_CUERPO) [p.x, choque] = [r.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
    if (p.x > r.x1 - RADIO_CUERPO) [p.x, choque] = [r.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
    if (conNorte && p.z > r.z1 - RADIO_CUERPO) [p.z, choque] = [r.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  };
  for (const m of MIRADORES_RIO) pretil(m.rect, m.y, false);
  pretil(TERRAZA_RIO, CIMA_RIO, true);
  // El Cristo: el pedestal y, encima, el cuerpo.
  if (y >= CIMA_RIO - 0.3 && y < CIMA_RIO + CRISTO.alto) {
    const m = y < CIMA_RIO + CRISTO.pedestal.alto ? CRISTO.pedestal.medio : CRISTO.cuerpo;
    choque = fueraDeRectangulo(p, { x0: CRISTO.x - m, x1: CRISTO.x + m, z0: CRISTO.z - m, z1: CRISTO.z + m }) ?? choque;
  }
  // Las barandillas y zapatas de los dos Portales.
  const portales: [(x: number, z: number) => { x: number; z: number }, (x: number, z: number) => { x: number; z: number }, number, number][] = [
    [aMarcoDeSidney, deMarcoDeSidney, TERRAZA_SOBRE_MADRID, 1],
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
  const b = BORDES_RIO;
  if (p.x < b.x0 + RADIO_CUERPO) [p.x, choque] = [b.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
  if (p.x > b.x1 - RADIO_CUERPO) [p.x, choque] = [b.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
  if (p.z < b.z0 + RADIO_CUERPO) [p.z, choque] = [b.z0 + RADIO_CUERPO, { nx: 0, nz: -1 }];
  if (p.z > b.z1 - RADIO_CUERPO) [p.z, choque] = [b.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  return choque;
}

/* ---------- En el mundo ---------- */

/** Lo que se pisa en Río (o −∞ fuera). */
export function alturaSueloRio(t: Corcovado, x: number, z: number, techo: number): number {
  if (!enRio(x, z)) return -Infinity;
  const l = aLocalRio(x, z);
  return alturaSueloRioLocal(t, l.x, l.z, techo);
}

/** El límite de Río en el mundo. */
export const limiteRio: Limite = (p, y, abiertos) => {
  const l = aLocalRio(p.x, p.z);
  const choque = limiteRioLocal(l, y, abiertos?.rio);
  if (!choque) return null;
  const v = aMundoRio(l.x, l.z);
  p.x = v.x;
  p.z = v.z;
  return choque;
};

/* ---------- Fragmentos ---------- */

/** Un fragmento por tercio, flotando sobre un saliente (ids 110, 111, 112), en el marco de Río. */
export function generarFragmentosCorcovado(semilla: number, t: Corcovado, fragmentosPorTramo: number): { id: number; x: number; y: number; z: number }[] {
  const azar = crearAzar(derivarSemilla(semilla, 1000 + t.indice));
  const alto = t.rellano - t.base;
  const fragmentos: { id: number; x: number; y: number; z: number }[] = [];
  for (let i = 0; i < fragmentosPorTramo; i++) {
    const desde = t.base + (alto * i) / fragmentosPorTramo;
    const hasta = t.base + (alto * (i + 1)) / fragmentosPorTramo;
    const candidatos = t.salientes.filter((s) => s.y > desde + 5 && s.y < hasta && s.tipo !== 'descansillo');
    if (candidatos.length === 0) continue;
    const s = candidatos[Math.floor(azar() * candidatos.length)]!;
    fragmentos.push({ id: t.indice * 10 + i, x: s.u, y: s.y + 1.2, z: zCaraSalienteCorcovado(s) - s.fondo + Math.min(1.2, s.fondo / 2) });
  }
  return fragmentos;
}
