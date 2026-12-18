/*
 * TOKIO, el tramo 11 (1710-1860 m), y la subida de la PAGODA DE ASAKUSA
 * (decisión 128; Gabi eligió: «la pagoda de Asakusa», «amanecer rosa y
 * cerezos, como el 2D» y «grullas»). LÓGICA PURA: sin Three.js, sin DOM y sin
 * red.
 *
 * Se llega por el Portal de la cúspide de la Gran Pirámide y se sale por otro
 * igual (el de Madrid, girado de cara a la pagoda) en el recinto del templo
 * Senso-ji, delante de la Puerta del Trueno (Kaminarimon) con su farol rojo.
 * El suelo de Tokio está a 1710 m, la cúspide: el contador no salta.
 *
 * LA PAGODA, a escala de juego (150 m; la de verdad mide 48): cinco pisos
 * rojos, cada uno más estrecho que el de abajo, y entre ellos CUATRO TEJADOS
 * que dan la vuelta entera y vuelan 4 m por delante de la pared. Se sube por
 * su CARA SUR, por vigas en zigzag (subidaCara.ts), y cada tejado es un
 * descanso. Los tejados están INCLINADOS de verdad (se pisan inclinados, con
 * las esquinas hacia arriba): `alturaTejado` la usan a la vez las reglas y el
 * dibujo. Arriba, el quinto piso acaba en una TERRAZA llana con barandilla
 * roja, el remate de la pagoda (su tejadillo y la aguja dorada, el sorin) y,
 * a un lado, el PORTAL HACIA RÍO (el de Madrid, 900 m más alto).
 *
 * Tokio está lejos de todo lo demás (CENTRO_TOKIO). Marco propio con el origen
 * en el medio de la pagoda: X de lado, Z hacia el norte.
 */
import { CONFIG } from '../config.ts';
import { crearAzar, derivarSemilla, type Azar } from './azar.ts';
import type { Limite } from './ladera.ts';
import { cajaDeEsquinas, fueraDeObstaculos, grosorObstaculos, sueloObstaculos, type Obstaculos } from './obstaculos.ts';
import { CIMA_PUERTA, PORTAL, RAMPA, alturaRampaPortal, barandillaPortal } from './puerta.ts';
import { trozoEnCara, type SalienteCara } from './subidaCara.ts';
import { paradaEnPlanta, type Losa } from './techos.ts';
import { SUELO_TOKIO, aLocalTokio, aMundoTokio, enTokio } from './tokioMarco.ts';
import { fueraDeRectangulo, type Rectangulo } from './valencia.ts';

/** El tramo de Tokio es el undécimo (índice 10). */
export const INDICE_TOKIO = 10;
// Dónde está Tokio (su centro, su suelo y su marco): en tokioMarco.ts, sin dependencias.
export { CENTRO_TOKIO, SUELO_TOKIO, aLocalTokio, aMundoTokio, enTokio } from './tokioMarco.ts';

const RADIO_CUERPO = CONFIG.escalador.radio;

/* ---------- La forma de la pagoda ---------- */

/**
 * La pagoda (m): el medio lado de cada piso (de abajo arriba), lo que mide
 * cada uno de alto, lo que vuelan los tejados por fuera de la pared del piso
 * de debajo, su pendiente (lo que suben por cada metro hacia dentro) y lo que
 * se levantan las esquinas.
 */
export const PAGODA = { pisos: [24, 22, 20, 18, 16], alto: 150, altoPiso: 30, vuelo: 4, pendiente: 0.2, esquina: { alto: 0.9, largo: 7 } } as const;
export const BASE_TOKIO = SUELO_TOKIO;
export const CIMA_TOKIO = SUELO_TOKIO + PAGODA.alto;

/** El medio lado de la pagoda (m) a `h` m del suelo: 24 abajo y 16 en el último piso. */
export function medioLadoPagoda(h: number): number {
  const i = Math.min(Math.max(Math.floor(h / PAGODA.altoPiso + 1e-9), 0), PAGODA.pisos.length - 1);
  return PAGODA.pisos[i]!;
}

/** La cara sur a la altura `y` (m del juego): su z (recta en cada piso) y de dónde a dónde llega en x. */
export function caraPagoda(y: number): { z: number; x0: number; x1: number } {
  const w = medioLadoPagoda(y - SUELO_TOKIO);
  return { z: -w, x0: -w, x1: w };
}

/** Por dónde va el medio del zigzag (el centro de la cara) y cuánto se aparta. */
export function centroZigzagPagoda(_y: number): { u: number; ancho: number } {
  return { u: 0, ancho: 7 };
}

/* ---------- Los tejados y la terraza ---------- */

export interface Tejado {
  /** La altura de su borde (m del juego): por donde se llega. Hacia dentro, sube. */
  y: number;
  /** Medio lado hasta el borde y hasta la pared del piso de encima (m). */
  fuera: number;
  dentro: number;
}

/** Los cuatro tejados (a 30, 60, 90 y 120 m): dan la vuelta entera a la pagoda. */
export const TEJADOS: readonly Tejado[] = PAGODA.pisos.slice(0, -1).map((w, i) => ({ y: SUELO_TOKIO + (i + 1) * PAGODA.altoPiso, fuera: w + PAGODA.vuelo, dentro: PAGODA.pisos[i + 1]! }));

/**
 * La altura (m del juego) de la cara de arriba de un tejado en (x, z), o −∞
 * fuera de él: sube hacia la pared y, cerca de las esquinas, se levanta (la
 * curva de los tejados japoneses). La usa también el dibujo.
 */
export function alturaTejado(t: Tejado, x: number, z: number): number {
  const ax = Math.abs(x);
  const az = Math.abs(z);
  const lejos = Math.max(ax, az);
  if (lejos > t.fuera) return -Infinity;
  // (Por dentro de la pared no se llega: se queda con la altura de junto a ella.)
  const sube = (t.fuera - Math.max(lejos, t.dentro)) * PAGODA.pendiente;
  const e = PAGODA.esquina;
  const k = Math.max((Math.min(ax, az) - (t.fuera - e.largo)) / e.largo, 0);
  return t.y + sube + e.alto * k * k;
}

/** Lo grueso de los tejados en su borde (la cara de abajo es llana: hacia dentro son más gruesos) y de la terraza de arriba (m). */
export const GROSOR_TEJADO = 0.7;
export const GROSOR_TERRAZA_PAGODA = 1.2;

/** La terraza de arriba (150 m): llana, vuela 4 m alrededor del último piso. */
export const TERRAZA_PAGODA: Rectangulo = (() => {
  const w = PAGODA.pisos[PAGODA.pisos.length - 1]! + PAGODA.vuelo;
  return { x0: -w, x1: w, z0: -w, z1: w };
})();

/** Donde se para al subir, de abajo arriba: el borde de los cuatro tejados y la terraza. */
export const PARADAS_TOKIO: readonly number[] = [...TEJADOS.map((t) => t.y), CIMA_TOKIO];

/** Dónde pisar en una parada (z en el eje): en un tejado, cerca del borde; en la terraza, justo detrás de él. */
export function puntoEnParada(y: number): number {
  const t = TEJADOS.find((q) => Math.abs(q.y - y) < 1e-6);
  return t ? -t.fuera + 1.2 : TERRAZA_PAGODA.z0 + 2.5;
}
/** La altura a la que se está de pie en ese punto de la parada. */
export function alturaEnParada(y: number): number {
  const t = TEJADOS.find((q) => Math.abs(q.y - y) < 1e-6);
  return t ? alturaTejado(t, 0, puntoEnParada(y)) : y;
}

/**
 * El Portal hacia Río, en la terraza: a un lado (+x), con la rampa de sur a
 * norte (como en Madrid), que empieza 6 m dentro desde el borde de la subida.
 */
export const PORTAL_RIO = { x: 7, z: TERRAZA_PAGODA.z0 + 6 + PORTAL.rampa.largo + PORTAL.grueso / 2 } as const;

/** El remate, en la mitad de atrás de la terraza: el tejadillo (una pirámide de `medio` lado y `alto`) y la aguja dorada (el sorin), de `radio` m, hasta `punta`. */
export const REMATE = { x: 0, z: 10.4, medio: 8.6, alto: 8, radio: 0.9, punta: 34 } as const;

/** Lo que se sube la terraza respecto a la azotea de Madrid (para usar las reglas de su Portal). */
const TERRAZA_SOBRE_MADRID = CIMA_TOKIO - CIMA_PUERTA;

function dentro(r: Rectangulo, x: number, z: number, margen = 0): boolean {
  return x >= r.x0 - margen && x <= r.x1 + margen && z >= r.z0 - margen && z <= r.z1 + margen;
}

/** Del marco de Tokio (en la terraza) al del Portal de Madrid: solo se desplaza. */
export function aMarcoDeRio(x: number, z: number): { x: number; z: number } {
  return { x: x - PORTAL_RIO.x + PORTAL.x, z: z - PORTAL_RIO.z + PORTAL.z };
}
function deMarcoDeRio(x: number, z: number): { x: number; z: number } {
  return { x: x + PORTAL_RIO.x - PORTAL.x, z: z + PORTAL_RIO.z - PORTAL.z };
}

/** Lo alto de la rampa o la pasarela del Portal hacia Río en (x, z) (o −∞). */
export function alturaRampaRio(x: number, z: number): number {
  const m = aMarcoDeRio(x, z);
  return alturaRampaPortal(m.x, m.z) + TERRAZA_SOBRE_MADRID;
}

/* ---------- El Portal de llegada y el recinto del templo ---------- */

/** El Portal de llegada: el de Madrid, delante de la Puerta del Trueno y girado media vuelta, de cara a la pagoda. */
export const PORTAL_LLEGADA_TOKIO = { x: 0, z: -170 } as const;
const LLEGADA_SOBRE_MADRID = SUELO_TOKIO - CIMA_PUERTA;

/** De Tokio (marco local) al marco del Portal de Madrid: media vuelta alrededor del anillo. */
function aMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL.x - (x - PORTAL_LLEGADA_TOKIO.x), z: PORTAL.z - (z - PORTAL_LLEGADA_TOKIO.z) };
}
function deMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL_LLEGADA_TOKIO.x - (x - PORTAL.x), z: PORTAL_LLEGADA_TOKIO.z - (z - PORTAL.z) };
}

/** Dónde se aparece al llegar: al pie de la rampa del Portal de llegada, mirando a la pagoda (+z), con el Portal a la espalda. */
export function llegadaPortalTokio(): { x: number; y: number; z: number; orientacion: number } {
  const p = deMarcoDeLlegada(PORTAL.x, RAMPA.z0 - 1.5);
  return { x: p.x, y: SUELO_TOKIO, z: p.z, orientacion: 0 };
}

/** Hasta dónde se puede andar (m): el recinto del templo. */
export const BORDES_TOKIO: Rectangulo = { x0: -140, x1: 140, z0: -230, z1: 120 };

/* ---------- Lo que hay por el recinto: se dibuja aquí mismo y choca (decisión 083) ---------- */

/**
 * La PUERTA DEL TRUENO (Kaminarimon), en medio del paseo: dos cuerpos macizos
 * (donde están los dioses del viento y del trueno), el tejado encima y, en el
 * hueco, colgado, el gran FAROL rojo: se pasa por debajo.
 */
export const KAMINARIMON = { z: -125, hueco: 3.5, ancho: 8, fondo: 2.5, alto: 7, tejado: { medio: 9.5, fondo: 4, alto: 10 }, farol: { radio: 1.5, y0: 3, y1: 7 } } as const;

/** Las tiendas de la calle Nakamise, a los dos lados del paseo: de x0 a x1 (y su simétrica), y de dónde a dónde en z. */
export const NAKAMISE = { x0: 8, x1: 12, alto: 3.4, tramos: [[-112, -103], [-100, -91], [-88, -79], [-76, -67]] } as const;

/** El templo (el Hondo del Senso-ji), al lado de la pagoda: el cuerpo y su gran tejado. */
export const HONDO = { cuerpo: { x0: 62, x1: 112, z0: -25, z1: 15 }, alto: 11, tejado: { x0: 56, x1: 118, z0: -31, z1: 21, alto: 25 } } as const;

/** El torii rojo, al otro lado: sus dos postes y el travesaño. */
export const TORII = { x: -78, z: -20, medio: 5, radio: 0.55, alto: 11 } as const;

/** Los cerezos (su tronco), por el recinto: junto al paseo, alrededor de la pagoda y delante del templo. */
export const CEREZOS: readonly (readonly [number, number])[] = [
  [-22, -150], [22, -148], [-30, -122], [30, -120], [-24, -96], [25, -92], [-27, -70], [28, -66],
  [-46, -52], [48, -50], [-52, -18], [-48, 22], [-30, 52], [4, 58], [36, 54],
  [-74, -60], [76, -62], [104, -54], [-100, -30], [-96, 12], [-60, -100], [62, -104], [-58, 76], [70, 62],
];
/** Los faroles de piedra (tōrō), a los lados del paseo. */
export const FAROLES_TOKIO: readonly (readonly [number, number])[] = [[-8, -143], [8, -143], [-8, -134], [8, -134], [-9, -60], [9, -60], [-9, -50], [9, -50], [-9, -40], [9, -40]];

/** Todo lo que choca por el recinto (en el marco de Tokio, con las alturas sobre el suelo). */
export const OBSTACULOS_TOKIO: Obstaculos = (() => {
  const K = KAMINARIMON;
  const N = NAKAMISE;
  const H = HONDO;
  const T = TORII;
  return {
    cajas: [
      ...[-1, 1].map((s) => cajaDeEsquinas(Math.min(s * K.hueco, s * K.ancho), Math.max(s * K.hueco, s * K.ancho), K.z - K.fondo, K.z + K.fondo, K.alto)),
      cajaDeEsquinas(-K.tejado.medio, K.tejado.medio, K.z - K.tejado.fondo, K.z + K.tejado.fondo, K.tejado.alto, { y0: K.alto, pisable: true }),
      // El farol (algo más estrecho que su cilindro en las esquinas): se le da con la cabeza.
      cajaDeEsquinas(-K.farol.radio, K.farol.radio, K.z - K.farol.radio, K.z + K.farol.radio, K.farol.y1, { y0: K.farol.y0, pisable: true }),
      ...N.tramos.flatMap(([z0, z1]) => [cajaDeEsquinas(N.x0, N.x1, z0, z1, N.alto, { pisable: true }), cajaDeEsquinas(-N.x1, -N.x0, z0, z1, N.alto, { pisable: true })]),
      cajaDeEsquinas(H.cuerpo.x0, H.cuerpo.x1, H.cuerpo.z0, H.cuerpo.z1, H.alto),
      cajaDeEsquinas(H.tejado.x0, H.tejado.x1, H.tejado.z0, H.tejado.z1, H.tejado.alto, { y0: H.alto, pisable: true }),
    ],
    postes: [
      ...CEREZOS.map(([x, z]) => ({ x, z, r: 0.4, y1: 5 })),
      ...FAROLES_TOKIO.map(([x, z]) => ({ x, z, r: 0.5, y1: 2.6 })),
      ...[-1, 1].map((s) => ({ x: T.x + s * T.medio, z: T.z, r: T.radio, y1: T.alto })),
    ],
  };
})();

/* ---------- La subida ---------- */

export type SalientePagoda = SalienteCara;

export interface Pagoda {
  indice: number;
  base: number;
  /** La terraza de arriba (m): el «rellano» de este tramo. */
  rellano: number;
  salientes: SalientePagoda[];
}

/** La cara (z) a la altura de un saliente: sale hacia −z desde ahí. */
export function zCaraSalientePagoda(s: SalientePagoda): number {
  return caraPagoda(s.y).z;
}

/** Las paradas con su grosor (decisión 088): los cuatro tejados (por su borde) y la terraza. Marco de Tokio. */
export const PARADAS_PAGODA: readonly Losa[] = [
  ...TEJADOS.map((t) => paradaEnPlanta({ x0: -t.fuera, x1: t.fuera, z0: -t.fuera, z1: t.fuera }, t.y, GROSOR_TEJADO)),
  paradaEnPlanta(TERRAZA_PAGODA, CIMA_TOKIO, GROSOR_TERRAZA_PAGODA),
];

/** Los tejados suben hacia la pared: el primer saliente de cada piso se cuenta desde esto por encima del borde (m). */
const PIE_DE_PISO = 0.8;

/** La subida para una semilla (la misma para todos los de una sala): un trozo por piso. */
export function generarPagoda(semilla: number): Pagoda {
  const azar: Azar = crearAzar(derivarSemilla(semilla, INDICE_TOKIO));
  const salientes: SalientePagoda[] = [];
  PARADAS_PAGODA.forEach((p, i) => {
    const desde = i === 0 ? BASE_TOKIO : PARADAS_PAGODA[i - 1]!.y + PIE_DE_PISO;
    salientes.push(...trozoEnCara(azar, desde, p.y, caraPagoda, centroZigzagPagoda, { borde: p.z0, grosor: p.grosor }));
  });
  return { indice: INDICE_TOKIO, base: BASE_TOKIO, rellano: CIMA_TOKIO, salientes };
}

/** ¿(x, z) cae encima del saliente? (marco de Tokio) */
export function sobreSalientePagoda(s: SalientePagoda, x: number, z: number, margen = 0): boolean {
  const zc = zCaraSalientePagoda(s);
  return Math.abs(x - s.u) <= s.ancho / 2 + margen && z <= zc + margen && z >= zc - s.fondo - margen;
}

/** Lo grueso de la parada (tejado o terraza), de lo del recinto o nada, con la cara de arriba en `arriba` en (x, z). */
export function grosorParadaTokio(x: number, z: number, arriba: number): number {
  for (const t of TEJADOS) if (Math.abs(alturaTejado(t, x, z) - arriba) < 1e-6) return arriba - (t.y - GROSOR_TEJADO);
  if (Math.abs(arriba - CIMA_TOKIO) < 1e-6 && dentro(TERRAZA_PAGODA, x, z)) return GROSOR_TERRAZA_PAGODA;
  return arriba < SUELO_TOKIO + HONDO.tejado.alto + 1 ? grosorObstaculos(OBSTACULOS_TOKIO, x, z, arriba - SUELO_TOKIO) : 0;
}

/**
 * Lo más alto que se pisa debajo de (x, z) sin pasar de `techo` (marco de
 * Tokio): el recinto, la rampa del Portal de llegada, lo de la plaza, los
 * tejados (inclinados), la terraza con la rampa del Portal hacia Río y los
 * salientes.
 */
export function alturaSueloTokioLocal(t: Pagoda, x: number, z: number, techo: number): number {
  let mejor = techo >= SUELO_TOKIO ? SUELO_TOKIO : -Infinity;
  const tomar = (y: number) => {
    if (y <= techo && y > mejor) mejor = y;
  };
  const ml = aMarcoDeLlegada(x, z);
  tomar(alturaRampaPortal(ml.x, ml.z) + LLEGADA_SOBRE_MADRID);
  tomar(SUELO_TOKIO + sueloObstaculos(OBSTACULOS_TOKIO, x, z, techo - SUELO_TOKIO));
  for (const tj of TEJADOS) tomar(alturaTejado(tj, x, z));
  if (dentro(TERRAZA_PAGODA, x, z)) {
    tomar(CIMA_TOKIO);
    tomar(alturaRampaRio(x, z));
  }
  for (const s of t.salientes) if (sobreSalientePagoda(s, x, z)) tomar(s.y);
  return mejor;
}

/**
 * Por dónde no se pasa (marco de Tokio): la pagoda (cada piso, su cuadrado),
 * lo del recinto (la Puerta del Trueno, las tiendas, el templo, los cerezos…),
 * la barandilla de la terraza (por los lados y por detrás: el sur, el de la
 * subida, queda abierto), el remate, las barandillas de los dos Portales y los
 * bordes del recinto. Los tejados no tienen barandilla: se cae uno al de abajo.
 */
export function limiteTokioLocal(p: { x: number; z: number }, y: number, salidaAbierta = false): { nx: number; nz: number } | null {
  const h = y - SUELO_TOKIO;
  let choque: { nx: number; nz: number } | null = null;
  if (h >= -1 && h < PAGODA.alto) {
    const w = medioLadoPagoda(Math.max(h, 0));
    choque = fueraDeRectangulo(p, { x0: -w, x1: w, z0: -w, z1: w }) ?? choque;
  }
  if (h < HONDO.tejado.alto + 1) choque = fueraDeObstaculos(OBSTACULOS_TOKIO, p, h) ?? choque;
  // La terraza: su barandilla y el remate (el tejadillo, que se estrecha al subir, y la aguja).
  const C = TERRAZA_PAGODA;
  if (y >= CIMA_TOKIO - 0.3 && y <= CIMA_TOKIO + 1.1 && dentro(C, p.x, p.z, 1)) {
    if (p.x < C.x0 + RADIO_CUERPO) [p.x, choque] = [C.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
    if (p.x > C.x1 - RADIO_CUERPO) [p.x, choque] = [C.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
    if (p.z > C.z1 - RADIO_CUERPO) [p.z, choque] = [C.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  }
  if (y >= CIMA_TOKIO - 0.3 && y < CIMA_TOKIO + REMATE.punta) {
    const m = Math.max(REMATE.medio * (1 - (y - CIMA_TOKIO) / REMATE.alto), REMATE.radio);
    choque = fueraDeRectangulo(p, { x0: REMATE.x - m, x1: REMATE.x + m, z0: REMATE.z - m, z1: REMATE.z + m }) ?? choque;
  }
  // Las barandillas y zapatas de los dos Portales.
  const portales: [(x: number, z: number) => { x: number; z: number }, (x: number, z: number) => { x: number; z: number }, number, number][] = [
    [aMarcoDeRio, deMarcoDeRio, TERRAZA_SOBRE_MADRID, 1],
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
  const b = BORDES_TOKIO;
  if (p.x < b.x0 + RADIO_CUERPO) [p.x, choque] = [b.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
  if (p.x > b.x1 - RADIO_CUERPO) [p.x, choque] = [b.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
  if (p.z < b.z0 + RADIO_CUERPO) [p.z, choque] = [b.z0 + RADIO_CUERPO, { nx: 0, nz: -1 }];
  if (p.z > b.z1 - RADIO_CUERPO) [p.z, choque] = [b.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  return choque;
}

/* ---------- En el mundo ---------- */

/** Lo que se pisa en Tokio (o −∞ fuera). */
export function alturaSueloTokio(t: Pagoda, x: number, z: number, techo: number): number {
  if (!enTokio(x, z)) return -Infinity;
  const l = aLocalTokio(x, z);
  return alturaSueloTokioLocal(t, l.x, l.z, techo);
}

/** El límite de Tokio en el mundo. */
export const limiteTokio: Limite = (p, y, abiertos) => {
  const l = aLocalTokio(p.x, p.z);
  const choque = limiteTokioLocal(l, y, abiertos?.tokio);
  if (!choque) return null;
  const v = aMundoTokio(l.x, l.z);
  p.x = v.x;
  p.z = v.z;
  return choque;
};

/* ---------- Fragmentos ---------- */

/** Un fragmento por tercio, flotando sobre un saliente (ids 100, 101, 102), en el marco de Tokio. */
export function generarFragmentosPagoda(semilla: number, t: Pagoda, fragmentosPorTramo: number): { id: number; x: number; y: number; z: number }[] {
  const azar = crearAzar(derivarSemilla(semilla, 1000 + t.indice));
  const alto = t.rellano - t.base;
  const fragmentos: { id: number; x: number; y: number; z: number }[] = [];
  for (let i = 0; i < fragmentosPorTramo; i++) {
    const desde = t.base + (alto * i) / fragmentosPorTramo;
    const hasta = t.base + (alto * (i + 1)) / fragmentosPorTramo;
    const candidatos = t.salientes.filter((s) => s.y > desde + 5 && s.y < hasta && s.tipo !== 'descansillo');
    if (candidatos.length === 0) continue;
    const s = candidatos[Math.floor(azar() * candidatos.length)]!;
    fragmentos.push({ id: t.indice * 10 + i, x: s.u, y: s.y + 1.2, z: zCaraSalientePagoda(s) - s.fondo + Math.min(1.2, s.fondo / 2) });
  }
  return fragmentos;
}
