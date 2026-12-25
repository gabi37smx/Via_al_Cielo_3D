/*
 * RUSIA (Moscú), el tramo 16 (2460-2610 m), y la subida de la CATEDRAL DE SAN
 * BASILIO (decisión 146; Gabi, 24-dic: «sí a todo, que sigan los bloques,
 * empieza con Rusia»: como en el 2D, la Plaza Roja y la Catedral de San
 * Basilio, una tarde de invierno nevando). LÓGICA PURA: sin Three.js, sin DOM
 * y sin red.
 *
 * Se llega por el Portal de la cumbre del Huayna Picchu, en Machu Picchu, y se
 * sale por otro igual (el de Madrid, girado de cara a la catedral) al fondo
 * de la PLAZA ROJA, nevada. A un lado, la muralla roja del KREMLIN con la
 * torre SPÁSSKAYA; al otro, la fachada de los almacenes GUM. Por la plaza, el
 * MERCADO DE NAVIDAD (sus casetas), el gran ABETO, el MONUMENTO a Minin y
 * Pozharski, el LOBNOYE MESTO (la tribuna redonda de piedra), farolas y algún
 * muñeco de nieve. El suelo de Rusia está a 2460 m, la cumbre del Huayna
 * Picchu: el contador no salta.
 *
 * SAN BASILIO, a escala de juego (150 m hasta la cumbre; la de verdad mide
 * unos 65): la TORRE CENTRAL, de ladrillo rojo con franjas blancas, ancha
 * abajo y estrecha arriba, con las esquinas achaflanadas (choca como un
 * cuadrado de esquinas redondas). Se sube por su CARA en zigzag
 * (subidaCara.ts), en cuatro trozos separados por tres GALERÍAS (a 38, 76 y
 * 114 m): los balcones de arcos de la catedral, y en sus puntas, sobre su
 * tambor, las CÚPULAS DE CEBOLLA de colores (las que caben sin tapar ningún
 * saliente: dependen de la semilla). Arriba, la CUMBRE: un rellano con su
 * pretil, la TIENDA (el chapitel octogonal de la torre, con su cupulita de
 * oro), dos cúpulas más y, a un lado, el PORTAL HACIA GRECIA.
 *
 * Rusia está lejos de todo lo demás (CENTRO_RUSIA). Marco propio con el
 * origen en el medio del pie de la torre: Z hacia la catedral y X de lado:
 * subiendo, el Kremlin (+x) queda a la izquierda y el GUM (−x), a la derecha.
 */
import { CONFIG } from '../config.ts';
import { crearAzar, derivarSemilla, type Azar } from './azar.ts';
import type { Limite } from './ladera.ts';
import { SUELO_RUSIA, aLocalRusia, aMundoRusia, enRusia } from './rusiaMarco.ts';
import { cajaDeEsquinas, fueraDeObstaculos, grosorObstaculos, sueloObstaculos, type Caja, type Obstaculos, type Poste } from './obstaculos.ts';
import { CIMA_PUERTA, PORTAL, RAMPA, alturaRampaPortal, barandillaPortal } from './puerta.ts';
import { fueraDeRedondeado } from './rio.ts';
import { trozoEnCara, type SalienteCara } from './subidaCara.ts';
import { grosorEnParadas, paradaEnPlanta, type Losa } from './techos.ts';
import type { Rectangulo } from './valencia.ts';

/** El tramo de Rusia es el decimosexto (índice 15). */
export const INDICE_RUSIA = 15;
// Dónde está Rusia (su centro, su suelo y su marco): en rusiaMarco.ts, sin dependencias.
export { CENTRO_RUSIA, SUELO_RUSIA, aLocalRusia, aMundoRusia, enRusia } from './rusiaMarco.ts';

const RADIO_CUERPO = CONFIG.escalador.radio;

/* ---------- La torre ---------- */

/**
 * La torre central de San Basilio (m): el medio lado abajo y arriba, lo alto
 * hasta la cumbre, lo curva que es (1: recta; algo más, se estrecha antes),
 * lo grandes que son los chaflanes de las esquinas (parte del medio lado) y
 * a qué alturas están las galerías. A cada altura choca como un cuadrado de
 * esquinas redondas, y se dibuja por dentro de él (decisión 126).
 */
export const SAN_BASILIO = { abajo: 24, arriba: 9, alto: 150, curva: 1.15, redondo: 0.3, galerias: [38, 76, 114] } as const;
export const BASE_RUSIA = SUELO_RUSIA;
export const CIMA_RUSIA = SUELO_RUSIA + SAN_BASILIO.alto;

/** Medio lado de la torre (m) a `h` m del suelo: 24 abajo y 9 arriba. */
export function medioLadoSanBasilio(h: number): number {
  const q = Math.min(Math.max(h / SAN_BASILIO.alto, 0), 1);
  return SAN_BASILIO.arriba + (SAN_BASILIO.abajo - SAN_BASILIO.arriba) * (1 - q) ** SAN_BASILIO.curva;
}

/** Medio ancho de lo LLANO de cada cara (m) a `h` m del suelo: de ahí hacia fuera, el chaflán. */
export function medioLlanoSanBasilio(h: number): number {
  return medioLadoSanBasilio(h) * (1 - SAN_BASILIO.redondo);
}

/** La cara por la que se sube a la altura `y` (m del juego): su z (se mete al subir) y de dónde a dónde es llana en x. */
export function caraSanBasilio(y: number): { z: number; x0: number; x1: number } {
  const h = y - SUELO_RUSIA;
  const llano = medioLlanoSanBasilio(h);
  return { z: -medioLadoSanBasilio(h), x0: -llano, x1: llano };
}

/** Por dónde va el medio del zigzag (el centro de la cara) y cuánto se aparta. */
export function centroZigzagSanBasilio(y: number): { u: number; ancho: number } {
  return { u: 0, ancho: Math.max(Math.min(medioLlanoSanBasilio(y - SUELO_RUSIA) - 4.5, 7), 2.5) };
}

/* ---------- Las galerías y la cumbre ---------- */

/** Lo que sobresalen las galerías de la cara y su medio ancho; y lo que vuela la cumbre por delante (m). */
export const GALERIA_RUSIA = { sale: 3.6, medio: 15 } as const;
const VUELO_CUMBRE = 3;

export interface GaleriaRusia {
  y: number;
  rect: Rectangulo;
}

/** Las tres galerías (a 38, 76 y 114 m), delante de la cara por la que se sube: como mucho, tan anchas como lo llano de la cara. */
export const GALERIAS_RUSIA: readonly GaleriaRusia[] = SAN_BASILIO.galerias.map((h) => {
  const w = medioLadoSanBasilio(h);
  const m = Math.min(GALERIA_RUSIA.medio, medioLlanoSanBasilio(h) + 1);
  return { y: SUELO_RUSIA + h, rect: { x0: -m, x1: m, z0: -w - GALERIA_RUSIA.sale, z1: -w } };
});

/** La cumbre (150 m): un rellano llano y cuadrado que vuela 3 m alrededor de lo alto de la torre. */
export const CUMBRE_RUSIA: Rectangulo = (() => {
  const w = SAN_BASILIO.arriba + VUELO_CUMBRE;
  return { x0: -w, x1: w, z0: -w, z1: w };
})();

/** Lo alto del pretil de la cumbre y de las galerías (m): como se dibujan. */
export const PRETIL_RUSIA = { cumbre: 1, galeria: 0.9 } as const;

/** Lo gruesas que son (m), como se dibujan. */
export const GROSOR_GALERIA_RUSIA = 0.6;
export const GROSOR_CUMBRE_RUSIA = 1.2;

/** Donde se para al subir, de abajo arriba: las tres galerías y la cumbre. */
export const PARADAS_RUSIA: readonly number[] = [...GALERIAS_RUSIA.map((g) => g.y), CIMA_RUSIA];
/** Las paradas con su grosor (decisión 088). Marco de Rusia. */
export const PARADAS_SAN_BASILIO: readonly Losa[] = [
  ...GALERIAS_RUSIA.map((g) => paradaEnPlanta(g.rect, g.y, GROSOR_GALERIA_RUSIA)),
  paradaEnPlanta(CUMBRE_RUSIA, CIMA_RUSIA, GROSOR_CUMBRE_RUSIA),
];

/** Dónde pisar en una parada (z en el eje): en una galería, por el medio; en la cumbre, justo detrás del borde. */
export function puntoEnParada(y: number): number {
  const g = GALERIAS_RUSIA.find((q) => Math.abs(q.y - y) < 1e-6);
  return g ? (g.rect.z0 + g.rect.z1) / 2 : CUMBRE_RUSIA.z0 + 2.5;
}

/** La TIENDA de lo alto: el chapitel octogonal de la torre, en la cumbre (su centro, su radio abajo y lo alto que choca, desde la cumbre). */
export const TIENDA_RUSIA = { x: -6.5, z: 6, r: 3.2, alto: 16 } as const;

/** Las cúpulas de cebolla: su radio y lo alto que llegan (tambor y bulbo, m desde lo que pisan). */
export const CUPULA_RUSIA = { r: 1.4, alto: 6 } as const;

/** Una cúpula de cebolla puesta (marco de Rusia, `y` en m del juego: donde se apoya). `color`: qué dibujo lleva (0-4). */
export interface CupulaRusia {
  x: number;
  z: number;
  y: number;
  color: number;
}

/** Las dos de la cumbre, en las esquinas de atrás (lejos del Portal y de la tienda). */
export const CUPULAS_CUMBRE: readonly CupulaRusia[] = [
  { x: CUMBRE_RUSIA.x0 + 1.6, z: CUMBRE_RUSIA.z1 - 1.6, y: CIMA_RUSIA, color: 3 },
  { x: CUMBRE_RUSIA.x1 - 1.6, z: CUMBRE_RUSIA.z1 - 1.6, y: CIMA_RUSIA, color: 4 },
];

/**
 * El Portal hacia Grecia, en la cumbre: a la izquierda según se llega (+x; a la
 * derecha queda la tienda), con la rampa como en Madrid, que empieza 6 m dentro
 * desde el borde de la subida.
 */
export const PORTAL_GRECIA = { x: 5.5, z: CUMBRE_RUSIA.z0 + 6 + PORTAL.rampa.largo + PORTAL.grueso / 2 } as const;

/** Lo que se sube la cumbre respecto a la azotea de Madrid (para usar las reglas de su Portal). */
const CUMBRE_SOBRE_MADRID = CIMA_RUSIA - CIMA_PUERTA;

function dentro(r: Rectangulo, x: number, z: number, margen = 0): boolean {
  return x >= r.x0 - margen && x <= r.x1 + margen && z >= r.z0 - margen && z <= r.z1 + margen;
}

/** Del marco de Rusia (en la cumbre) al del Portal de Madrid: solo se desplaza. */
export function aMarcoDeGrecia(x: number, z: number): { x: number; z: number } {
  return { x: x - PORTAL_GRECIA.x + PORTAL.x, z: z - PORTAL_GRECIA.z + PORTAL.z };
}
function deMarcoDeGrecia(x: number, z: number): { x: number; z: number } {
  return { x: x + PORTAL_GRECIA.x - PORTAL.x, z: z + PORTAL_GRECIA.z - PORTAL.z };
}

/** Lo alto de la rampa o la pasarela del Portal hacia Grecia en (x, z) (o −∞). */
export function alturaRampaGrecia(x: number, z: number): number {
  const m = aMarcoDeGrecia(x, z);
  return alturaRampaPortal(m.x, m.z) + CUMBRE_SOBRE_MADRID;
}

/* ---------- El Portal de llegada y la plaza ---------- */

/** El Portal de llegada: el de Madrid, al fondo de la Plaza Roja y girado media vuelta, de cara a la catedral. */
export const PORTAL_LLEGADA_RUSIA = { x: 0, z: -180 } as const;
const LLEGADA_SOBRE_MADRID = SUELO_RUSIA - CIMA_PUERTA;

/** De Rusia (marco local) al marco del Portal de Madrid: media vuelta alrededor del anillo. */
function aMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL.x - (x - PORTAL_LLEGADA_RUSIA.x), z: PORTAL.z - (z - PORTAL_LLEGADA_RUSIA.z) };
}
function deMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL_LLEGADA_RUSIA.x - (x - PORTAL.x), z: PORTAL_LLEGADA_RUSIA.z - (z - PORTAL.z) };
}

/** Dónde se aparece al llegar: al pie de la rampa del Portal de llegada, mirando a la catedral (+z), con el Portal a la espalda. */
export function llegadaPortalRusia(): { x: number; y: number; z: number; orientacion: number } {
  const p = deMarcoDeLlegada(PORTAL.x, RAMPA.z0 - 1.5);
  return { x: p.x, y: SUELO_RUSIA, z: p.z, orientacion: 0 };
}

/**
 * Hasta dónde se puede andar (m): la plaza, entre la muralla del Kremlin
 * (+x) y la fachada del GUM (−x); por detrás, la catedral; por delante, el
 * Museo de Historia.
 */
export const BORDES_RUSIA: Rectangulo = { x0: -46, x1: 46, z0: -232, z1: 36 };

/* ---------- Lo que hay por la plaza: se dibuja aquí mismo y choca (decisión 083) ---------- */

/** La torre SPÁSSKAYA, pegada a la muralla del Kremlin, junto a la catedral: su caja (hasta el reloj) y lo alto del chapitel. */
export const SPASSKAYA = { x0: 36, x1: 46, z0: -52, z1: -42, alto: 22, chapitel: 34 } as const;
/** Las CASETAS del mercado de Navidad (su centro; el mostrador, hacia el medio de la plaza), con su tejado a dos aguas: una fila del lado del GUM y, del lado del Kremlin, una a cada lado del Mausoleo. */
export const CASETA = { mx: 1.5, mz: 1.2, alto: 3.2 } as const;
export const CASETAS: readonly (readonly [number, number])[] = [
  [-30, -140], [-30, -130], [-30, -120], [-30, -110], [-30, -100], [-30, -90],
  [26, -170], [26, -160], [26, -150], [26, -100], [26, -90], [26, -80],
];
/** El ABETO de Navidad (la «yolka»): su centro, el radio de abajo y lo alto. */
export const ABETO = { x: -14, z: -120, r: 3.4, alto: 13 } as const;
/**
 * El MONUMENTO a Minin y Pozharski, de cara al Kremlin (+x): el pedestal de
 * granito (con su zócalo, más ancho) y, encima, las dos figuras de bronce
 * (Minin de pie, señalando al Kremlin; Pozharski sentado, con su escudo).
 */
export const MONUMENTO = { x: 14, z: -62, mx: 2, mz: 3, pedestal: 4.2, figuras: { mx: 1.5, mz: 2.4, alto: 4.6 } } as const;
/** El LOBNOYE MESTO: la tribuna redonda de piedra blanca, con su pretil. */
export const LOBNOYE = { x: -16, z: -58, r: 4.2, alto: 1.4 } as const;
/**
 * El MAUSOLEO DE LENIN, pegado a la muralla del Kremlin, delante de la torre
 * del Senado: una pirámide de escalones de granito rojo y negro (cada uno,
 * más metido y más alto; se pueden subir) y, arriba, el templete de columnas.
 */
export const MAUSOLEO = {
  x0: 33,
  x1: 46,
  z0: -128,
  z1: -110,
  /** Los escalones: lo que se mete cada uno desde el borde (m) y hasta dónde llega (m). */
  escalones: [
    { mete: 0, alto: 2.2 },
    { mete: 1.4, alto: 3.8 },
    { mete: 2.6, alto: 5.2 },
    { mete: 3.6, alto: 6.4 },
  ],
  /** El templete de arriba: lo que se mete y hasta dónde llega su tejado. */
  templete: { mete: 4.3, alto: 8.2 },
} as const;
/** Los abetos azules de junto a la muralla, a los dos lados del Mausoleo: su centro (radio y alto, `ABETO_AZUL`). */
export const ABETOS_KREMLIN: readonly (readonly [number, number])[] = [[42.6, -148], [42.6, -141], [42.6, -134], [42.6, -104], [42.6, -97], [42.6, -90]];
export const ABETO_AZUL = { r: 1.7, alto: 8.5 } as const;
/**
 * La CATEDRAL DE KAZÁN, en la esquina del GUM y del Museo: la iglesia de
 * ladrillo rojo con sus remates blancos y sus tejados en escalones (lo que
 * choca, una caja hasta lo alto de los tejados) y, encima, el tambor con su cúpula verde de estrellas doradas.
 */
export const KAZAN = { x0: -44, x1: -32, z0: -206, z1: -192, alto: 12, cupula: { r: 2.7, alto: 21 } } as const;
/**
 * La PISTA DE PATINAJE del GUM (la de cada invierno en la Plaza Roja): el
 * hielo, que resbala (se acelera y se frena despacio, como patinando), y su
 * valla (1 m: se salta), abierta por el lado del medio de la plaza.
 */
export const PISTA_RUSIA = { x0: -42, x1: -18, z0: -180, z1: -150, valla: 1, grueso: 0.2, entrada: 3 } as const;
/** Las farolas (su pie) y los muñecos de nieve (su centro). */
export const FAROLAS_RUSIA: readonly (readonly [number, number])[] = [[-8, -170], [8, -170], [-8, -140], [8, -140], [-8, -110], [8, -110], [-8, -80], [8, -80], [-20, -36], [20, -36]];
export const MUNECOS_NIEVE: readonly (readonly [number, number])[] = [[-38, -60], [38, -66], [-12, -200]];
export const MUNECO = { r: 0.7, alto: 1.9 } as const;
/** Los BANCOS (decisión 148), de cara al medio de la plaza: su centro; medio fondo, medio largo, lo alto del asiento y del respaldo (por detrás), y lo grueso de este. */
export const BANCO_RUSIA = { mx: 0.35, mz: 1, asiento: 0.45, respaldo: 0.95, grueso: 0.12 } as const;
export const BANCOS_RUSIA: readonly (readonly [number, number])[] = [[30, -72], [-30, -74], [22, -188]];

/** ¿(x, z) está sobre el hielo de la pista? (marco de Rusia) */
export function enPistaRusia(x: number, z: number): boolean {
  const P = PISTA_RUSIA;
  return x > P.x0 + P.grueso && x < P.x1 - P.grueso && z > P.z0 + P.grueso && z < P.z1 - P.grueso;
}

/** Todo lo que choca por la plaza (en el marco de Rusia, con las alturas sobre el suelo). */
export const OBSTACULOS_RUSIA: Obstaculos = (() => {
  const S = SPASSKAYA;
  const C = CASETA;
  const M = MONUMENTO;
  const L = MAUSOLEO;
  const K = KAZAN;
  const P = PISTA_RUSIA;
  const medioZ = (P.z0 + P.z1) / 2;
  const B = BANCO_RUSIA;
  const cajas: Caja[] = [
    cajaDeEsquinas(S.x0, S.x1, S.z0, S.z1, S.alto),
    ...CASETAS.map(([x, z]) => cajaDeEsquinas(x - C.mx, x + C.mx, z - C.mz, z + C.mz, C.alto, { pisable: true })),
    cajaDeEsquinas(M.x - M.mx, M.x + M.mx, M.z - M.mz, M.z + M.mz, M.pedestal, { pisable: true }),
    cajaDeEsquinas(M.x - M.figuras.mx, M.x + M.figuras.mx, M.z - M.figuras.mz, M.z + M.figuras.mz, M.pedestal + M.figuras.alto, { y0: M.pedestal }),
    ...L.escalones.map((e) => cajaDeEsquinas(L.x0 + e.mete, L.x1 - Math.min(e.mete, 0.4), L.z0 + e.mete, L.z1 - e.mete, e.alto, { pisable: true })),
    cajaDeEsquinas(L.x0 + L.templete.mete, L.x1 - 0.4, L.z0 + L.templete.mete, L.z1 - L.templete.mete, L.templete.alto, { pisable: true }),
    cajaDeEsquinas(K.x0, K.x1, K.z0, K.z1, K.alto),
    // La valla de la pista: los cuatro lados, con la entrada en el medio del de +x.
    cajaDeEsquinas(P.x0, P.x1, P.z0, P.z0 + P.grueso, P.valla),
    cajaDeEsquinas(P.x0, P.x1, P.z1 - P.grueso, P.z1, P.valla),
    cajaDeEsquinas(P.x0, P.x0 + P.grueso, P.z0, P.z1, P.valla),
    cajaDeEsquinas(P.x1 - P.grueso, P.x1, P.z0, medioZ - P.entrada / 2, P.valla),
    cajaDeEsquinas(P.x1 - P.grueso, P.x1, medioZ + P.entrada / 2, P.z1, P.valla),
    ...BANCOS_RUSIA.flatMap(([x, z]) => {
      const atras = x + Math.sign(x) * (B.mx - B.grueso / 2);
      return [
        cajaDeEsquinas(x - B.mx, x + B.mx, z - B.mz, z + B.mz, B.asiento, { pisable: true }),
        cajaDeEsquinas(atras - B.grueso / 2, atras + B.grueso / 2, z - B.mz, z + B.mz, B.respaldo),
      ];
    }),
  ];
  const postes: Poste[] = [
    { x: ABETO.x, z: ABETO.z, r: ABETO.r, y1: ABETO.alto },
    { x: LOBNOYE.x, z: LOBNOYE.z, r: LOBNOYE.r, y1: LOBNOYE.alto },
    { x: (K.x0 + K.x1) / 2, z: (K.z0 + K.z1) / 2, r: K.cupula.r, y0: K.alto, y1: K.cupula.alto },
    ...ABETOS_KREMLIN.map(([x, z]) => ({ x, z, r: ABETO_AZUL.r, y1: ABETO_AZUL.alto })),
    ...FAROLAS_RUSIA.map(([x, z]) => ({ x, z, r: 0.18, y1: 5 })),
    ...MUNECOS_NIEVE.map(([x, z]) => ({ x, z, r: MUNECO.r, y1: MUNECO.alto })),
  ];
  return { cajas, postes };
})();

/* ---------- Las capillas de San Basilio ---------- */

/**
 * Las CAPILLAS de la catedral, alrededor del pie de la torre (lo que hace que
 * San Basilio sea San Basilio): cada una, una torre octogonal de ladrillo y,
 * encima, su gran cúpula de cebolla de colores, retorcida en espiral. Tres
 * grandes (a los lados y detrás) y cuatro pequeñas en las esquinas; por la
 * cara de la subida, ninguna (las de delante quedan a sus lados, fuera de lo
 * llano). Se meten un poco en la torre: no queda hueco entre las dos.
 * `alto`: hasta dónde llega la torre (m); `dibujo`: el de su cúpula (0-4).
 */
export interface CapillaRusia {
  x: number;
  z: number;
  r: number;
  alto: number;
  dibujo: number;
}
export const CAPILLAS_SAN_BASILIO: readonly CapillaRusia[] = [
  { x: -30, z: 0, r: 6, alto: 15, dibujo: 0 },
  { x: 30, z: 0, r: 6, alto: 15, dibujo: 1 },
  { x: 0, z: 29.5, r: 6, alto: 15, dibujo: 4 },
  { x: -23, z: -23, r: 4.2, alto: 10, dibujo: 2 },
  { x: 23, z: -23, r: 4.2, alto: 10, dibujo: 4 },
  { x: -23, z: 23, r: 4.2, alto: 10, dibujo: 1 },
  { x: 23, z: 23, r: 4.2, alto: 10, dibujo: 0 },
];
/**
 * Lo que mide la cúpula de una capilla, por cada metro de su radio: lo ancho
 * del cuerpo (el octógono y el tambor, por dentro del bulbo), lo alto del
 * tambor y lo alto del bulbo. Sale de la misma forma que las de las galerías.
 */
export const CUPULA_CAPILLA = { cuerpo: 0.84, tambor: 0.6, bulbo: 1.5 } as const;
/** Lo que chocan las capillas: el cuerpo hasta el tambor y, encima, el bulbo (más ancho). */
export const POSTES_CAPILLAS: readonly Poste[] = CAPILLAS_SAN_BASILIO.flatMap((c) => {
  const arriba = c.alto + c.r * CUPULA_CAPILLA.tambor;
  return [
    { x: c.x, z: c.z, r: c.r * CUPULA_CAPILLA.cuerpo, y1: arriba },
    { x: c.x, z: c.z, r: c.r, y0: arriba, y1: arriba + c.r * CUPULA_CAPILLA.bulbo },
  ];
});
/** Por encima de esto (m) ya no hay ninguna capilla. */
const ALTO_CAPILLAS = Math.max(...POSTES_CAPILLAS.map((p) => p.y1));
/** Por encima de esto (m) ya no hay nada de la plaza. */
const ALTO_PLAZA = SPASSKAYA.alto + 1;
/** Lo que choca abajo, la plaza y las capillas: con sus alturas sobre el suelo. */
const ABAJO_RUSIA: Obstaculos = { cajas: OBSTACULOS_RUSIA.cajas, postes: [...OBSTACULOS_RUSIA.postes, ...POSTES_CAPILLAS] };
const ALTO_ABAJO = Math.max(ALTO_PLAZA, ALTO_CAPILLAS);

/* ---------- La subida ---------- */

export type SalienteSanBasilio = SalienteCara;

export interface SanBasilio {
  indice: number;
  base: number;
  /** La cumbre (m): el «rellano» de este tramo. */
  rellano: number;
  salientes: SalienteSanBasilio[];
  /** Las cúpulas de las galerías (las que caben) y las dos de la cumbre. */
  cupulas: CupulaRusia[];
}

/** La cara (z) a la altura de un saliente: sale hacia −z desde ahí. */
export function zCaraSalienteSanBasilio(s: SalienteSanBasilio): number {
  return caraSanBasilio(s.y).z;
}

/**
 * Las cúpulas de cada galería: una en cada punta, contra la torre, si cabe:
 * ningún saliente del trozo de encima puede quedar dentro de ella (ni rozarla:
 * se atravesaría). Las que no caben, no se ponen.
 */
function cupulasDeGalerias(salientes: readonly SalienteSanBasilio[]): CupulaRusia[] {
  const r = CUPULA_RUSIA.r;
  const cupulas: CupulaRusia[] = [];
  GALERIAS_RUSIA.forEach((g, i) => {
    for (const s of [-1, 1] as const) {
      const x = s > 0 ? g.rect.x1 - r - 0.25 : g.rect.x0 + r + 0.25;
      const z = g.rect.z1 - r - 0.2;
      const choca = salientes.some((v) => {
        if (v.y - v.grosor > g.y + CUPULA_RUSIA.alto + 0.2 || v.y < g.y - 0.01) return false;
        const zc = zCaraSalienteSanBasilio(v);
        return Math.abs(v.u - x) < v.ancho / 2 + r + 0.4 && zc - v.fondo < z + r + 0.4;
      });
      if (!choca) cupulas.push({ x, z, y: g.y, color: (i * 2 + (s > 0 ? 1 : 0)) % 5 });
    }
  });
  return cupulas;
}

/**
 * Lo que choca de una cúpula: una caja que la contiene y que llega hasta más
 * allá del pretil de su lado y de la pared de detrás. Así no queda un hueco estrecho
 * entre la cúpula y el pretil donde el cuerpo se quedaría apretado (un poste
 * empujaría hacia el pretil y el pretil hacia la cúpula: lo vio el lobo).
 */
export function cajaDeCupula(c: CupulaRusia): Caja {
  const r = CUPULA_RUSIA.r;
  const rect = c.y === CIMA_RUSIA ? CUMBRE_RUSIA : GALERIAS_RUSIA.find((g) => g.y === c.y)!.rect;
  // Pasa 1 m del pretil: así, quien se le mete de lado (saltando) sale por
  // delante o hacia dentro, nunca por la cara del pretil, que lo tiraría fuera.
  const [x0, x1] = c.x < 0 ? [rect.x0 - 1, c.x + r] : [c.x - r, rect.x1 + 1];
  return cajaDeEsquinas(x0, x1, c.z - r, rect.z1, c.y - SUELO_RUSIA + CUPULA_RUSIA.alto, { y0: c.y - SUELO_RUSIA });
}

/** La subida para una semilla (la misma para todos los de una sala): un trozo hasta cada galería y el de la cumbre. */
export function generarSanBasilio(semilla: number): SanBasilio {
  const azar: Azar = crearAzar(derivarSemilla(semilla, INDICE_RUSIA));
  const salientes: SalienteSanBasilio[] = [];
  PARADAS_SAN_BASILIO.forEach((p, i) => {
    const desde = i === 0 ? BASE_RUSIA : PARADAS_SAN_BASILIO[i - 1]!.y;
    salientes.push(...trozoEnCara(azar, desde, p.y, caraSanBasilio, centroZigzagSanBasilio, { borde: p.z0, grosor: p.grosor }));
  });
  return { indice: INDICE_RUSIA, base: BASE_RUSIA, rellano: CIMA_RUSIA, salientes, cupulas: [...cupulasDeGalerias(salientes), ...CUPULAS_CUMBRE] };
}

/** ¿(x, z) cae encima del saliente? (marco de Rusia) */
export function sobreSalienteSanBasilio(s: SalienteSanBasilio, x: number, z: number, margen = 0): boolean {
  const zc = zCaraSalienteSanBasilio(s);
  return Math.abs(x - s.u) <= s.ancho / 2 + margen && z <= zc + margen && z >= zc - s.fondo - margen;
}

/** Lo grueso de la parada (galería o cumbre), de lo de la plaza o nada, con la cara de arriba en `arriba` en (x, z). */
export function grosorParadaRusia(x: number, z: number, arriba: number): number {
  return grosorEnParadas(PARADAS_SAN_BASILIO, x, z, arriba) || (arriba < SUELO_RUSIA + ALTO_PLAZA ? grosorObstaculos(OBSTACULOS_RUSIA, x, z, arriba - SUELO_RUSIA) : 0);
}

/**
 * Lo más alto que se pisa debajo de (x, z) sin pasar de `techo` (marco de
 * Rusia): el suelo, la rampa del Portal de llegada, lo de la plaza, las
 * galerías, la cumbre con la rampa del Portal hacia Grecia y los salientes.
 */
export function alturaSueloRusiaLocal(t: SanBasilio, x: number, z: number, techo: number): number {
  let mejor = techo >= SUELO_RUSIA ? SUELO_RUSIA : -Infinity;
  const tomar = (y: number) => {
    if (y <= techo && y > mejor) mejor = y;
  };
  const ml = aMarcoDeLlegada(x, z);
  tomar(alturaRampaPortal(ml.x, ml.z) + LLEGADA_SOBRE_MADRID);
  tomar(SUELO_RUSIA + sueloObstaculos(OBSTACULOS_RUSIA, x, z, techo - SUELO_RUSIA));
  for (const g of GALERIAS_RUSIA) if (dentro(g.rect, x, z)) tomar(g.y);
  if (dentro(CUMBRE_RUSIA, x, z)) {
    tomar(CIMA_RUSIA);
    tomar(alturaRampaGrecia(x, z));
  }
  for (const s of t.salientes) if (s.y > mejor && s.y <= techo && sobreSalienteSanBasilio(s, x, z)) tomar(s.y);
  return mejor;
}

/**
 * Por dónde no se pasa (marco de Rusia): la torre y sus capillas, lo de la
 * plaza (la Spásskaya, las casetas, el abeto, el monumento, el Lobnoye Mesto,
 * el Mausoleo, los abetos azules, la catedral de Kazán, la valla de la pista,
 * las farolas, los muñecos), el pretil de las galerías (por los lados), el de la
 * cumbre (por los lados y por detrás: el lado de la subida queda abierto), la
 * tienda de lo alto, las cúpulas, las barandillas de los dos Portales y los bordes.
 */
export function limiteRusiaLocal(t: SanBasilio, p: { x: number; z: number }, y: number, salidaAbierta = false): { nx: number; nz: number } | null {
  const h = y - SUELO_RUSIA;
  let choque: { nx: number; nz: number } | null = null;
  if (h >= -1 && h < SAN_BASILIO.alto) {
    const w = medioLadoSanBasilio(h);
    choque = fueraDeRedondeado(p, w, w * SAN_BASILIO.redondo) ?? choque;
  }
  if (h < ALTO_ABAJO) choque = fueraDeObstaculos(ABAJO_RUSIA, p, h) ?? choque;
  // El pretil es una pared fina en el borde: aparta el cuerpo hacia el lado en el que
  // está su centro (de dentro, hacia dentro; de fuera, hacia fuera). Si apartara siempre
  // hacia dentro, a quien cae por fuera, pegado, lo metería de golpe (lo vio el lobo).
  const pretil = (r: Rectangulo, alto: number, mide: number, porDetras: boolean) => {
    if (y < alto - 0.3 || y > alto + mide) return;
    const R = RADIO_CUERPO;
    const pared = (eje: 'x' | 'z', en: number, normal: number) => {
      const d = p[eje] - en;
      if (Math.abs(d) >= R) return;
      const lado = d * normal > 0 ? 1 : -1; // 1: del lado de fuera
      p[eje] = en + lado * normal * R;
      choque = eje === 'x' ? { nx: normal * lado, nz: 0 } : { nx: 0, nz: normal * lado };
    };
    if (p.z > r.z0 - R && p.z < r.z1 + R) {
      pared('x', r.x0, -1);
      pared('x', r.x1, 1);
    }
    if (porDetras && p.x > r.x0 - R && p.x < r.x1 + R) pared('z', r.z1, 1);
  };
  for (const g of GALERIAS_RUSIA) pretil(g.rect, g.y, PRETIL_RUSIA.galeria, false);
  pretil(CUMBRE_RUSIA, CIMA_RUSIA, PRETIL_RUSIA.cumbre, true);
  // La tienda de lo alto y las cúpulas (cada una desde lo que pisa).
  const T = TIENDA_RUSIA;
  const alto = SAN_BASILIO.alto;
  const redondos: Poste[] = [{ x: T.x, z: T.z, r: T.r, y0: alto, y1: alto + T.alto }];
  if (h > SAN_BASILIO.galerias[0]! - 3) choque = fueraDeObstaculos({ cajas: t.cupulas.map(cajaDeCupula), postes: redondos }, p, h) ?? choque;
  // Las barandillas y zapatas de los dos Portales.
  const portales: [(x: number, z: number) => { x: number; z: number }, (x: number, z: number) => { x: number; z: number }, number, number][] = [
    [aMarcoDeGrecia, deMarcoDeGrecia, CUMBRE_SOBRE_MADRID, 1],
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
  const b = BORDES_RUSIA;
  if (p.x < b.x0 + RADIO_CUERPO) [p.x, choque] = [b.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
  if (p.x > b.x1 - RADIO_CUERPO) [p.x, choque] = [b.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
  if (p.z < b.z0 + RADIO_CUERPO) [p.z, choque] = [b.z0 + RADIO_CUERPO, { nx: 0, nz: -1 }];
  if (p.z > b.z1 - RADIO_CUERPO) [p.z, choque] = [b.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  return choque;
}

/* ---------- En el mundo ---------- */

/** ¿Patina en (x, z) del mundo? Solo en el hielo de la pista de la Plaza Roja. */
export function patinaRusia(x: number, z: number): boolean {
  if (!enRusia(x, z)) return false;
  const l = aLocalRusia(x, z);
  return enPistaRusia(l.x, l.z);
}

/** Lo que se pisa en Rusia (o −∞ fuera). */
export function alturaSueloRusia(t: SanBasilio, x: number, z: number, techo: number): number {
  if (!enRusia(x, z)) return -Infinity;
  const l = aLocalRusia(x, z);
  return alturaSueloRusiaLocal(t, l.x, l.z, techo);
}

/** El límite de Rusia en el mundo (con las cúpulas de esta torre). */
export function crearLimiteRusia(t: SanBasilio): Limite {
  return (p, y, abiertos) => {
    const l = aLocalRusia(p.x, p.z);
    const choque = limiteRusiaLocal(t, l, y, abiertos?.rusia);
    if (!choque) return null;
    const v = aMundoRusia(l.x, l.z);
    p.x = v.x;
    p.z = v.z;
    return choque;
  };
}

/* ---------- Fragmentos ---------- */

/** Un fragmento por tercio, flotando sobre un saliente (ids 150, 151, 152), en el marco de Rusia. */
export function generarFragmentosSanBasilio(semilla: number, t: SanBasilio, fragmentosPorTramo: number): { id: number; x: number; y: number; z: number }[] {
  const azar = crearAzar(derivarSemilla(semilla, 1000 + t.indice));
  const alto = t.rellano - t.base;
  const fragmentos: { id: number; x: number; y: number; z: number }[] = [];
  for (let i = 0; i < fragmentosPorTramo; i++) {
    const desde = t.base + (alto * i) / fragmentosPorTramo;
    const hasta = t.base + (alto * (i + 1)) / fragmentosPorTramo;
    const candidatos = t.salientes.filter((s) => s.y > desde + 5 && s.y < hasta && s.tipo !== 'descansillo');
    if (candidatos.length === 0) continue;
    const s = candidatos[Math.floor(azar() * candidatos.length)]!;
    fragmentos.push({ id: t.indice * 10 + i, x: s.u, y: s.y + 1.2, z: zCaraSalienteSanBasilio(s) - s.fondo + Math.min(1.2, s.fondo / 2) });
  }
  return fragmentos;
}
