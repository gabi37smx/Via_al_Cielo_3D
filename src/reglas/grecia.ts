/*
 * GRECIA y la subida de la ACRÓPOLIS (decisión 150): la pantalla 17, Atenas una
 * mañana azul. LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Se llega por el Portal a PLAKA, el barrio que está al pie de la Acrópolis (la
 * Torre de los Vientos, la iglesia de Kapnikarea, el Arco de Adriano, las
 * mesas de las tabernas, los olivos), y se sube por la cara de −z, en zigzag:
 *
 *   0-38 m    la ROCA, de caliza;
 *   38-76 m   los PROPILEOS, la gran puerta de mármol, con sus pórticos a los lados;
 *   76-114 m  el ERECTEIÓN, con el pórtico de las CARIÁTIDES (−x) y el jónico (+x);
 *   114-150 m el PARTENÓN en obras: por su andamio, entre las columnas dóricas.
 *
 * Cada parte está 5 m más metida que la de abajo: lo alto de cada una es una
 * TERRAZA donde se descansa. Arriba, sobre el Partenón, las esquinas del
 * frontón, las columnas del fondo, la bandera y el PORTAL HACIA CHINA (el de
 * Madrid, 1800 m más alto).
 *
 * Todo lo macizo son cajas y postes (reglas/obstaculos.ts), y el dibujo
 * (mundo/grecia.ts) sale de estas mismas medidas: lo que se ve es lo que
 * choca (decisión 126).
 *
 * Marco de Grecia: el origen, bajo el Partenón; se sube por −z; h = 0 el suelo (2610 m).
 */
import { CONFIG } from '../config.ts';
import { crearAzar, derivarSemilla, entre, type Azar } from './azar.ts';
import type { Limite } from './ladera.ts';
import { SUELO_GRECIA, aLocalGrecia, aMundoGrecia, enGrecia } from './greciaMarco.ts';
import { cajaDeEsquinas, fueraDeObstaculos, grosorObstaculos, sueloObstaculos, type Caja, type Obstaculos, type Poste } from './obstaculos.ts';
import { CIMA_PUERTA, PORTAL, RAMPA, alturaRampaPortal, barandillaPortal } from './puerta.ts';
import { trozoEnCara, type SalienteCara } from './subidaCara.ts';
import { paradaEnPlanta, type Losa } from './techos.ts';
import type { Rectangulo } from './valencia.ts';

/** El tramo de Grecia es el decimoséptimo (índice 16). */
export const INDICE_GRECIA = 16;
export { CENTRO_GRECIA, SUELO_GRECIA, aLocalGrecia, aMundoGrecia, enGrecia } from './greciaMarco.ts';

const RADIO_CUERPO = CONFIG.escalador.radio;

/* ---------- La Acrópolis: sus cuatro partes ---------- */

export interface ParteAcropolis {
  /** Desde qué altura y hasta cuál (m sobre el suelo). */
  h0: number;
  h1: number;
  /** Medio ancho (m) y dónde está su cara de delante (z). */
  w: number;
  z: number;
}

/** La roca, los Propileos, el Erecteión y el Partenón, de abajo arriba. */
export const PARTES: readonly ParteAcropolis[] = [
  { h0: 0, h1: 38, w: 48, z: -39.5 },
  { h0: 38, h1: 76, w: 41, z: -34.5 },
  { h0: 76, h1: 114, w: 34, z: -29.5 },
  { h0: 114, h1: 150, w: 26, z: -24.5 },
];
/** Hasta dónde llega todo por detrás (z). */
export const FONDO_ACROPOLIS = 20;
export const ALTO_ACROPOLIS = 150;
export const BASE_GRECIA = SUELO_GRECIA;
export const CIMA_GRECIA = SUELO_GRECIA + ALTO_ACROPOLIS;

/** Medio ancho del muro macizo del medio, por donde se sube (m): a sus lados, en los edificios, los pórticos. */
export const MEDIO_CENTRO = 12.5;

/** La parte a la altura `h` (m sobre el suelo); por encima de todo, la de arriba. */
export function parteEn(h: number): ParteAcropolis {
  return PARTES.find((p) => h < p.h1) ?? PARTES[PARTES.length - 1]!;
}

/** Dónde está la cara (z) por la que se sube a la altura `y` (m del juego). */
export function caraAcropolis(y: number): { z: number } {
  return { z: parteEn(y - SUELO_GRECIA).z };
}

/** Por dónde va el medio del zigzag y cuánto se aparta. */
export const centroZigzagAcropolis = (): { u: number; ancho: number } => ({ u: 0, ancho: 6.5 });

/* ---------- Los pórticos ---------- */

/** Un PÓRTICO: un hueco en la fachada con su suelo (`suelo`), su techo (`techo`) y una fila de columnas delante. */
export interface Portico {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  suelo: number;
  techo: number;
  /** El centro de cada columna (x), su z y su radio. */
  columnas: readonly number[];
  zc: number;
  r: number;
  orden: 'dorico' | 'jonico';
}

const hacerPortico = (parte: ParteAcropolis, lado: 1 | -1, podio: number, dintel: number, columnas: readonly number[], r: number, orden: 'dorico' | 'jonico'): Portico => {
  const [a, b] = [lado * MEDIO_CENTRO, lado * parte.w];
  return {
    x0: Math.min(a, b),
    x1: Math.max(a, b),
    z0: parte.z,
    z1: parte.z + 2 * r + 1.8,
    suelo: parte.h0 + podio,
    techo: parte.h1 - dintel,
    columnas: columnas.map((x) => lado * x),
    zc: parte.z + r + 0.1,
    r,
    orden,
  };
};
/** Los de los Propileos (dóricos, uno a cada lado), el del Erecteión (jónico, a +x) y los del Partenón (dóricos). */
export const PORTICOS: readonly Portico[] = [
  hacerPortico(PARTES[1]!, 1, 5, 8, [17, 24.5, 32, 39], 1.4, 'dorico'),
  hacerPortico(PARTES[1]!, -1, 5, 8, [17, 24.5, 32, 39], 1.4, 'dorico'),
  hacerPortico(PARTES[2]!, 1, 4, 7, [15.4, 20.6, 25.8, 31], 1, 'jonico'),
  hacerPortico(PARTES[3]!, 1, 3, 10, [16.6, 23.8], 1.55, 'dorico'),
  hacerPortico(PARTES[3]!, -1, 3, 10, [16.6, 23.8], 1.55, 'dorico'),
];

/**
 * El pórtico de las CARIÁTIDES, en la terraza del Erecteión (−x): el podio, las
 * seis muchachas de mármol que sostienen el techo (cuatro delante y dos detrás)
 * y el techo.
 */
export const CARIATIDES = { x0: -28, x1: -15.5, z0: -33, z1: -29.5, podio: 2, techo: 7.6, alto: 9.4, r: 0.55 } as const;
export const SITIOS_CARIATIDES: readonly (readonly [number, number])[] = [
  ...[0, 1, 2, 3].map((k) => [CARIATIDES.x0 + 0.9 + (k * (CARIATIDES.x1 - CARIATIDES.x0 - 1.8)) / 3, CARIATIDES.z0 + 0.85] as const),
  [CARIATIDES.x0 + 0.9, CARIATIDES.z0 + 2.7],
  [CARIATIDES.x1 - 0.9, CARIATIDES.z0 + 2.7],
];

/* ---------- Las terrazas y la cumbre ---------- */

/** Lo alto de cada parte es una terraza (en la última, la cumbre): de su cara de delante hasta el fondo. */
const loAlto = (p: ParteAcropolis): Rectangulo => ({ x0: -p.w, x1: p.w, z0: p.z, z1: FONDO_ACROPOLIS });
export const TERRAZAS_GRECIA: readonly { y: number; rect: Rectangulo }[] = PARTES.slice(0, -1).map((p) => ({ y: SUELO_GRECIA + p.h1, rect: loAlto(p) }));
export const CUMBRE_GRECIA: Rectangulo = loAlto(PARTES[PARTES.length - 1]!);
/** Lo hondo que es lo que se ve de una terraza (m), hasta la cara de la parte de encima. */
export const FONDO_TERRAZA = 5;
/** Lo grueso de la losa de las terrazas y de la cumbre (m); debajo, todo es macizo (menos en los pórticos). */
const GROSOR_TERRAZA = 1.2;

/** Donde se para al subir, de abajo arriba: las tres terrazas y la cumbre. */
export const PARADAS_GRECIA: readonly number[] = [...TERRAZAS_GRECIA.map((t) => t.y), CIMA_GRECIA];
/** Las paradas con su grosor (decisión 088). Marco de Grecia. */
export const PARADAS_ACROPOLIS: readonly Losa[] = [...TERRAZAS_GRECIA.map((t) => paradaEnPlanta(t.rect, t.y, GROSOR_TERRAZA)), paradaEnPlanta(CUMBRE_GRECIA, CIMA_GRECIA, GROSOR_TERRAZA)];

/** Dónde pisar en una parada (z en el eje): a 2,5 m del borde, a medio camino de la pared siguiente. */
export function puntoEnParada(y: number): number {
  const t = TERRAZAS_GRECIA.find((q) => Math.abs(q.y - y) < 1e-6);
  return (t ? t.rect.z0 : CUMBRE_GRECIA.z0) + FONDO_TERRAZA / 2;
}

/** Lo alto del murete de la cumbre (m): por los lados y por detrás (delante, por donde se sube, queda abierto). */
export const PRETIL_GRECIA = 1;
/** El FRONTÓN: solo quedan sus dos esquinas, a trozos que suben hacia el medio (como en el de verdad). Cada trozo, de x0 a x1 (en +x) y hasta dónde llega. */
export const FRONTON = {
  fondo: 1.8,
  trozos: [
    { x0: 22.75, x1: 26, alto: 1.3 },
    { x0: 19.5, x1: 22.75, alto: 2.5 },
    { x0: 16.25, x1: 19.5, alto: 3.7 },
    { x0: 13, x1: 16.25, alto: 4.9 },
  ],
} as const;
/** Las columnas que quedan de pie al fondo de la cumbre, con su trozo de dintel encima. */
export const COLUMNAS_CUMBRE = { z: 16.4, r: 1, alto: 8, dintel: 1.6, x: [-21, -14, -7, 0, 7, 14, 21] } as const;
/** El mástil de la bandera griega (en la Acrópolis de verdad también hay uno). */
export const BANDERA_GRECIA = { x: -17, z: -12, r: 0.14, alto: 12 } as const;

/** Lo macizo de la subida y de la cumbre, con las alturas sobre el suelo de Grecia. */
export const MACIZO_ACROPOLIS: Obstaculos = (() => {
  const cajas: Caja[] = [];
  const postes: Poste[] = [];
  for (const p of PARTES) {
    const suyos = PORTICOS.filter((q) => q.z0 === p.z);
    // Los lados sin pórtico, macizos hasta la cara; con él, hasta su pared del fondo.
    const lado = (s: 1 | -1) => suyos.find((q) => Math.sign(q.x0 + q.x1) === s);
    const hondo = suyos.length > 0 ? suyos[0]!.z1 : p.z;
    cajas.push(cajaDeEsquinas(-p.w, p.w, hondo, FONDO_ACROPOLIS, p.h1, { y0: p.h0 }));
    if (suyos.length === 0) continue;
    cajas.push(cajaDeEsquinas(lado(-1) ? -MEDIO_CENTRO : -p.w, lado(1) ? MEDIO_CENTRO : p.w, p.z, hondo + 0.5, p.h1, { y0: p.h0 }));
    for (const q of suyos) {
      cajas.push(cajaDeEsquinas(q.x0, q.x1, q.z0, q.z1, q.suelo, { y0: p.h0 }), cajaDeEsquinas(q.x0, q.x1, q.z0, q.z1, p.h1, { y0: q.techo }));
      for (const x of q.columnas) postes.push({ x, z: q.zc, r: q.r, y0: q.suelo, y1: q.techo });
    }
  }
  const C = CARIATIDES;
  const e = PARTES[2]!.h0;
  cajas.push(cajaDeEsquinas(C.x0, C.x1, C.z0, C.z1, e + C.podio, { y0: e, pisable: true }), cajaDeEsquinas(C.x0, C.x1, C.z0, C.z1, e + C.alto, { y0: e + C.techo, pisable: true }));
  for (const [x, z] of SITIOS_CARIATIDES) postes.push({ x, z, r: C.r, y0: e + C.podio, y1: e + C.techo });
  // La cumbre: las esquinas del frontón, las columnas del fondo con su dintel y el mástil.
  const a = ALTO_ACROPOLIS;
  const F = FRONTON;
  const z = CUMBRE_GRECIA.z0;
  for (const t of F.trozos) for (const s of [-1, 1]) cajas.push(cajaDeEsquinas(Math.min(s * t.x0, s * t.x1), Math.max(s * t.x0, s * t.x1), z, z + F.fondo, a + t.alto, { y0: a }));
  const K = COLUMNAS_CUMBRE;
  for (const x of K.x) postes.push({ x, z: K.z, r: K.r, y0: a, y1: a + K.alto });
  cajas.push(cajaDeEsquinas(K.x[0]! - K.r, K.x[K.x.length - 1]! + K.r, K.z - K.r, K.z + K.r, a + K.alto + K.dintel, { y0: a + K.alto }));
  postes.push({ x: BANDERA_GRECIA.x, z: BANDERA_GRECIA.z, r: BANDERA_GRECIA.r, y0: a, y1: a + BANDERA_GRECIA.alto });
  return { cajas, postes };
})();

/* ---------- Los Portales ---------- */

/** El Portal hacia China, en la cumbre: a la izquierda según se llega (+x), con la rampa como en Madrid, que empieza 6 m dentro desde el borde de la subida. */
export const PORTAL_CHINA = { x: 5.5, z: CUMBRE_GRECIA.z0 + 6 + PORTAL.rampa.largo + PORTAL.grueso / 2 } as const;
/** Lo que se sube la cumbre respecto a la azotea de Madrid (para usar las reglas de su Portal). */
const CUMBRE_SOBRE_MADRID = CIMA_GRECIA - CIMA_PUERTA;

function dentro(r: Rectangulo, x: number, z: number, margen = 0): boolean {
  return x >= r.x0 - margen && x <= r.x1 + margen && z >= r.z0 - margen && z <= r.z1 + margen;
}

/** Del marco de Grecia (en la cumbre) al del Portal de Madrid: solo se desplaza. */
export function aMarcoDeChina(x: number, z: number): { x: number; z: number } {
  return { x: x - PORTAL_CHINA.x + PORTAL.x, z: z - PORTAL_CHINA.z + PORTAL.z };
}
function deMarcoDeChina(x: number, z: number): { x: number; z: number } {
  return { x: x + PORTAL_CHINA.x - PORTAL.x, z: z + PORTAL_CHINA.z - PORTAL.z };
}

/** Lo alto de la rampa o la pasarela del Portal hacia China en (x, z) (o −∞). */
export function alturaRampaChina(x: number, z: number): number {
  const m = aMarcoDeChina(x, z);
  return alturaRampaPortal(m.x, m.z) + CUMBRE_SOBRE_MADRID;
}

/** El Portal de llegada: el de Madrid, al fondo de Plaka y girado media vuelta, de cara a la Acrópolis. */
export const PORTAL_LLEGADA_GRECIA = { x: 0, z: -196 } as const;
const LLEGADA_SOBRE_MADRID = SUELO_GRECIA - CIMA_PUERTA;

/** De Grecia (marco local) al marco del Portal de Madrid: media vuelta alrededor del anillo. */
function aMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL.x - (x - PORTAL_LLEGADA_GRECIA.x), z: PORTAL.z - (z - PORTAL_LLEGADA_GRECIA.z) };
}
function deMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL_LLEGADA_GRECIA.x - (x - PORTAL.x), z: PORTAL_LLEGADA_GRECIA.z - (z - PORTAL.z) };
}

/** Dónde se aparece al llegar: al pie de la rampa del Portal de llegada, mirando a la Acrópolis (+z), con el Portal a la espalda. */
export function llegadaPortalGrecia(): { x: number; y: number; z: number; orientacion: number } {
  const p = deMarcoDeLlegada(PORTAL.x, RAMPA.z0 - 1.5);
  return { x: p.x, y: SUELO_GRECIA, z: p.z, orientacion: 0 };
}

/** Hasta dónde se puede andar (m): Plaka, entre las casas de los dos lados, y lo alto de la roca hasta el fondo. */
export const BORDES_GRECIA: Rectangulo = { x0: -47, x1: 47, z0: -246, z1: FONDO_ACROPOLIS - 0.5 };

/* ---------- Plaka: se dibuja aquí mismo y choca (decisión 083) ---------- */

/** La TORRE DE LOS VIENTOS: octogonal, de mármol, con el friso de los ocho vientos (su radio, el de las esquinas) y el tejado de pirámide. */
export const VIENTOS = { x: -25, z: -118, r: 4.2, alto: 12.5, tejado: 2.2 } as const;
/** La iglesia bizantina de KAPNIKAREA: el cuerpo de piedra y ladrillo y su cúpula. */
export const KAPNIKAREA = { x0: 21, x1: 33, z0: -132, z1: -119, alto: 7, cupula: { x: 27, z: -125.5, r: 2.5, alto: 13 } } as const;
/** El ARCO DE ADRIANO: dos pilares con su arco y, encima, la fila de columnas con su frontoncito. */
export const ADRIANO = { x: -26, z: -78, mx: 6.6, mz: 1.2, hueco: 3.1, arco: 8.6, alto: 17 } as const;
/** Los puestos de recuerdos (vasijas, imanes, sandalias): su centro; el mostrador, hacia el medio de la calle. */
export const PUESTO_GRECIA = { mx: 1.1, mz: 1.6, alto: 2.9, mostrador: 1 } as const;
export const PUESTOS_GRECIA: readonly (readonly [number, number])[] = [[-33, -178], [-33, -168], [-33, -158], [33, -178], [33, -168]];
/** Las MESAS de las tabernas: cuadradas, con su mantel azul, dos sillas de enea (a los lados de z) y, en el medio, la sombrilla. */
export const MESA = { m: 0.5, alto: 0.75, silla: { lejos: 0.95, m: 0.24, asiento: 0.46, respaldo: 0.92, grueso: 0.07 }, sombrilla: { alto: 2.9, r: 1.5, palo: 0.04 } } as const;
export const MESAS: readonly (readonly [number, number])[] = [
  [-39, -146], [-39, -139], [-33, -142.5], [-39, -132],
  [38, -106], [38, -99], [32, -102.5], [38, -92], [32, -95.5],
];
/** Los OLIVOS: el tronco (radio y hasta dónde llega) y la copa (radio, y de dónde a dónde). Choca el tronco; las hojas, por encima de la cabeza, no (como en Madrid y París). */
export const OLIVO = { tronco: 0.45, copa: 2.3, desde: 2.5, alto: 5.6 } as const;
export const OLIVOS: readonly (readonly [number, number])[] = [[-13, -146], [14, -140], [13, -108], [-11, -98], [16, -76], [-41, -98], [41, -76], [-40, -60], [41, -146], [17, -168]];
/** Los CIPRESES de junto a la roca y las casas. */
export const CIPRES = { r: 1.05, alto: 10 } as const;
export const CIPRESES: readonly (readonly [number, number])[] = [[-44, -47], [-37, -46], [44, -47], [36, -46], [-44.5, -122], [44.5, -116], [44.5, -61]];
/** Los TAMBORES de columna caídos por el suelo, al pie de la roca. */
export const TAMBOR = { r: 1.15, alto: 1.35 } as const;
export const TAMBORES: readonly (readonly [number, number])[] = [[19, -50], [22.5, -53], [-18, -51], [27, -48.5], [-26, -54]];
/** Las farolas de la calle, los bancos de mármol (sin respaldo: su centro; medio fondo, medio largo y lo alto). */
export const FAROLAS_GRECIA: readonly (readonly [number, number])[] = [[-8, -160], [8, -160], [-8, -130], [8, -130], [-8, -100], [8, -100], [-8, -70], [8, -70]];
export const BANCO_GRECIA = { mx: 0.35, mz: 1.1, alto: 0.46 } as const;
export const BANCOS_GRECIA: readonly (readonly [number, number])[] = [[20, -152], [-18, -134], [22, -88]];

/** Todo lo que choca por Plaka (en el marco de Grecia, con las alturas sobre el suelo). */
export const OBSTACULOS_GRECIA: Obstaculos = (() => {
  const K = KAPNIKAREA;
  const A = ADRIANO;
  const P = PUESTO_GRECIA;
  const M = MESA;
  const B = BANCO_GRECIA;
  const cajas: Caja[] = [
    cajaDeEsquinas(K.x0, K.x1, K.z0, K.z1, K.alto),
    cajaDeEsquinas(A.x - A.mx, A.x - A.hueco, A.z - A.mz, A.z + A.mz, A.arco),
    cajaDeEsquinas(A.x + A.hueco, A.x + A.mx, A.z - A.mz, A.z + A.mz, A.arco),
    cajaDeEsquinas(A.x - A.mx, A.x + A.mx, A.z - A.mz, A.z + A.mz, A.alto, { y0: A.arco }),
    ...PUESTOS_GRECIA.map(([x, z]) => cajaDeEsquinas(x - P.mx, x + P.mx, z - P.mz, z + P.mz, P.alto, { pisable: true })),
    ...MESAS.flatMap(([x, z]) => [
      cajaDeEsquinas(x - M.m, x + M.m, z - M.m, z + M.m, M.alto, { pisable: true }),
      ...[-1, 1].flatMap((s) => {
        const S = M.silla;
        const zs = z + s * S.lejos;
        const atras = zs + s * (S.m - S.grueso / 2);
        return [cajaDeEsquinas(x - S.m, x + S.m, zs - S.m, zs + S.m, S.asiento, { pisable: true }), cajaDeEsquinas(x - S.m, x + S.m, atras - S.grueso / 2, atras + S.grueso / 2, S.respaldo)];
      }),
    ]),
    ...BANCOS_GRECIA.map(([x, z]) => cajaDeEsquinas(x - B.mx, x + B.mx, z - B.mz, z + B.mz, B.alto, { pisable: true })),
  ];
  const O = OLIVO;
  const postes: Poste[] = [
    { x: VIENTOS.x, z: VIENTOS.z, r: VIENTOS.r, y1: VIENTOS.alto + VIENTOS.tejado },
    { x: K.cupula.x, z: K.cupula.z, r: K.cupula.r, y0: K.alto, y1: K.cupula.alto },
    ...OLIVOS.map(([x, z]) => ({ x, z, r: O.tronco, y1: O.desde })),
    ...CIPRESES.map(([x, z]) => ({ x, z, r: CIPRES.r, y1: CIPRES.alto })),
    ...TAMBORES.map(([x, z]) => ({ x, z, r: TAMBOR.r, y1: TAMBOR.alto })),
    ...FAROLAS_GRECIA.map(([x, z]) => ({ x, z, r: 0.18, y1: 4.6 })),
    ...MESAS.map(([x, z]) => ({ x, z, r: M.sombrilla.palo, y0: M.alto, y1: M.sombrilla.alto })),
  ];
  return { cajas, postes };
})();
/** Por encima de esto (m) ya no hay nada de Plaka. */
const ALTO_PLAKA = ADRIANO.alto + 0.5;

/* ---------- La subida ---------- */

export type SalienteAcropolis = SalienteCara;

/** Una REPISA de mármol donde se posa un búho (marco de Grecia): su centro (x), su cara de arriba (m del juego) y la pared de la que sale. */
export interface Repisa {
  x: number;
  y: number;
  z: number;
}
/** Lo que mide una repisa: medio ancho, lo que sale de la pared y lo gruesa que es (m). */
export const REPISA = { medio: 0.45, sale: 0.7, grosor: 0.35, x: 11.4 } as const;
/** Cuántas hay (una por franja de altura). */
export const CUANTAS_REPISAS = 11;

export interface Acropolis {
  indice: number;
  base: number;
  /** La cumbre (m): el «rellano» de este tramo. */
  rellano: number;
  salientes: SalienteAcropolis[];
  /** Las repisas de los búhos, a los lados del zigzag. */
  repisas: Repisa[];
}

/** La cara (z) de la que sale un saliente: hacia −z desde ahí. */
export function zCaraSalienteAcropolis(s: SalienteAcropolis): number {
  return caraAcropolis(s.y).z;
}

/** Las repisas: una por franja de altura, a un lado o al otro, donde no hay ningún saliente cerca y lejos de las terrazas (ahí se descansa). */
function ponerRepisas(azar: Azar, salientes: readonly SalienteAcropolis[]): Repisa[] {
  const repisas: Repisa[] = [];
  const cabe = (x: number, y: number) =>
    PARADAS_GRECIA.every((p) => y < p - 4 || y > p + 5) && salientes.every((s) => Math.abs(s.u - x) > s.ancho / 2 + REPISA.medio + 0.5 || Math.abs(s.y - y) > 2.6);
  for (let i = 0; i < CUANTAS_REPISAS; i++) {
    const franja = (ALTO_ACROPOLIS - 14) / CUANTAS_REPISAS;
    const lado = azar() < 0.5 ? -1 : 1;
    let puesta = false;
    for (let k = 0; k < 12 && !puesta; k++) {
      const y = SUELO_GRECIA + 9 + (i + entre(azar, 0.05, 0.95)) * franja;
      const x = REPISA.x * (k % 2 === 0 ? lado : -lado);
      if (!cabe(x, y)) continue;
      repisas.push({ x, y, z: caraAcropolis(y).z });
      puesta = true;
    }
  }
  return repisas;
}

/** Lo que choca de una repisa (alturas sobre el suelo). */
function cajaDeRepisa(r: Repisa): Caja {
  const h = r.y - SUELO_GRECIA;
  return cajaDeEsquinas(r.x - REPISA.medio, r.x + REPISA.medio, r.z - REPISA.sale, r.z + 0.2, h, { y0: h - REPISA.grosor });
}

/** ¿Está (x, z) sobre la repisa de un búho? (se pisa y tiene techo, como un saliente) */
export function sobreRepisa(r: Repisa, x: number, z: number): boolean {
  return Math.abs(x - r.x) <= REPISA.medio && z >= r.z - REPISA.sale && z <= r.z;
}

/** La subida para una semilla (la misma para todos los de una sala): un trozo hasta cada terraza y el de la cumbre. */
export function generarAcropolis(semilla: number): Acropolis {
  const azar: Azar = crearAzar(derivarSemilla(semilla, INDICE_GRECIA));
  const salientes: SalienteAcropolis[] = [];
  PARADAS_ACROPOLIS.forEach((p, i) => {
    const desde = i === 0 ? BASE_GRECIA : PARADAS_ACROPOLIS[i - 1]!.y;
    salientes.push(...trozoEnCara(azar, desde, p.y, () => ({ z: PARTES[i]!.z }), centroZigzagAcropolis, { borde: p.z0, grosor: p.grosor }));
  });
  return { indice: INDICE_GRECIA, base: BASE_GRECIA, rellano: CIMA_GRECIA, salientes, repisas: ponerRepisas(azar, salientes) };
}

/** ¿(x, z) cae encima del saliente? (marco de Grecia) */
export function sobreSalienteAcropolis(s: SalienteAcropolis, x: number, z: number, margen = 0): boolean {
  const zc = zCaraSalienteAcropolis(s);
  return Math.abs(x - s.u) <= s.ancho / 2 + margen && z <= zc + margen && z >= zc - s.fondo - margen;
}

/** El pórtico en el que cae (x, z), con el suelo o el techo que cumpla `cual`. */
const porticoEn = (x: number, z: number, cual: (p: Portico) => boolean) => PORTICOS.find((p) => cual(p) && x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1);

/** Lo grueso de la terraza, de un pórtico, de lo de Plaka o nada, con la cara de arriba en `arriba` en (x, z). */
export function grosorParadaGrecia(x: number, z: number, arriba: number): number {
  const h = arriba - SUELO_GRECIA;
  const parte = PARTES.find((p) => Math.abs(p.h1 - h) < 1e-6 && Math.abs(x) <= p.w && z >= p.z && z <= FONDO_ACROPOLIS);
  if (parte) {
    // Encima de un pórtico, lo que mide su dintel; en lo demás, la losa (debajo es macizo).
    const q = porticoEn(x, z, (p) => p.z0 === parte.z);
    return q ? parte.h1 - q.techo : GROSOR_TERRAZA;
  }
  if (porticoEn(x, z, (p) => Math.abs(p.suelo - h) < 1e-6)) return GROSOR_TERRAZA;
  return grosorObstaculos(MACIZO_ACROPOLIS, x, z, h) || (h < ALTO_PLAKA ? grosorObstaculos(OBSTACULOS_GRECIA, x, z, h) : 0);
}

/**
 * Lo más alto que se pisa debajo de (x, z) sin pasar de `techo` (marco de
 * Grecia): el suelo, la rampa del Portal de llegada, lo de Plaka, las
 * terrazas, los pórticos, el de las Cariátides, la cumbre con la rampa del
 * Portal hacia China y los salientes.
 */
export function alturaSueloGreciaLocal(t: Acropolis, x: number, z: number, techo: number): number {
  let mejor = techo >= SUELO_GRECIA ? SUELO_GRECIA : -Infinity;
  const tomar = (y: number) => {
    if (y <= techo && y > mejor) mejor = y;
  };
  const ml = aMarcoDeLlegada(x, z);
  tomar(alturaRampaPortal(ml.x, ml.z) + LLEGADA_SOBRE_MADRID);
  const h = techo - SUELO_GRECIA;
  tomar(SUELO_GRECIA + sueloObstaculos(OBSTACULOS_GRECIA, x, z, h));
  tomar(SUELO_GRECIA + sueloObstaculos(MACIZO_ACROPOLIS, x, z, h));
  for (const q of TERRAZAS_GRECIA) if (dentro(q.rect, x, z)) tomar(q.y);
  for (const q of PORTICOS) if (dentro(q, x, z)) tomar(SUELO_GRECIA + q.suelo);
  if (dentro(CUMBRE_GRECIA, x, z)) {
    tomar(CIMA_GRECIA);
    tomar(alturaRampaChina(x, z));
  }
  for (const r of t.repisas) if (sobreRepisa(r, x, z)) tomar(r.y);
  for (const s of t.salientes) if (s.y > mejor && s.y <= techo && sobreSalienteAcropolis(s, x, z)) tomar(s.y);
  return mejor;
}

/**
 * Por dónde no se pasa (marco de Grecia): lo macizo de la Acrópolis (la roca,
 * los edificios con sus columnas, las Cariátides, las ruinas de la cumbre),
 * las repisas de los búhos, lo de Plaka, el murete de la cumbre, las
 * barandillas de los dos Portales y los bordes.
 */
export function limiteGreciaLocal(t: Acropolis, p: { x: number; z: number }, y: number, salidaAbierta = false): { nx: number; nz: number } | null {
  const h = y - SUELO_GRECIA;
  let choque: { nx: number; nz: number } | null = null;
  if (h >= -1) choque = fueraDeObstaculos(MACIZO_ACROPOLIS, p, h) ?? choque;
  if (h < ALTO_PLAKA) choque = fueraDeObstaculos(OBSTACULOS_GRECIA, p, h) ?? choque;
  const repisas = t.repisas.filter((r) => Math.abs(r.y - y) < 2.5);
  if (repisas.length > 0) choque = fueraDeObstaculos({ cajas: repisas.map(cajaDeRepisa), postes: [] }, p, h) ?? choque;
  // El murete de la cumbre: una pared fina en el borde, que aparta hacia el lado en el que se está (como en San Basilio).
  if (y >= CIMA_GRECIA - 0.3 && y <= CIMA_GRECIA + PRETIL_GRECIA) {
    const R = RADIO_CUERPO;
    const r = CUMBRE_GRECIA;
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
  }
  // Las barandillas y zapatas de los dos Portales.
  const portales: [(x: number, z: number) => { x: number; z: number }, (x: number, z: number) => { x: number; z: number }, number, number][] = [
    [aMarcoDeChina, deMarcoDeChina, CUMBRE_SOBRE_MADRID, 1],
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
  const b = BORDES_GRECIA;
  if (p.x < b.x0 + RADIO_CUERPO) [p.x, choque] = [b.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
  if (p.x > b.x1 - RADIO_CUERPO) [p.x, choque] = [b.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
  if (p.z < b.z0 + RADIO_CUERPO) [p.z, choque] = [b.z0 + RADIO_CUERPO, { nx: 0, nz: -1 }];
  if (p.z > b.z1 - RADIO_CUERPO) [p.z, choque] = [b.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  return choque;
}

/* ---------- En el mundo ---------- */

/** Lo que se pisa en Grecia (o −∞ fuera). */
export function alturaSueloGrecia(t: Acropolis, x: number, z: number, techo: number): number {
  if (!enGrecia(x, z)) return -Infinity;
  const l = aLocalGrecia(x, z);
  return alturaSueloGreciaLocal(t, l.x, l.z, techo);
}

/** El límite de Grecia en el mundo (con las repisas de esta subida). */
export function crearLimiteGrecia(t: Acropolis): Limite {
  return (p, y, abiertos) => {
    const l = aLocalGrecia(p.x, p.z);
    const choque = limiteGreciaLocal(t, l, y, abiertos?.grecia);
    if (!choque) return null;
    const v = aMundoGrecia(l.x, l.z);
    p.x = v.x;
    p.z = v.z;
    return choque;
  };
}

/* ---------- Fragmentos ---------- */

/** Un fragmento por tercio, flotando sobre un saliente (ids 160, 161, 162), en el marco de Grecia. */
export function generarFragmentosAcropolis(semilla: number, t: Acropolis, fragmentosPorTramo: number): { id: number; x: number; y: number; z: number }[] {
  const azar = crearAzar(derivarSemilla(semilla, 1000 + t.indice));
  const alto = t.rellano - t.base;
  const fragmentos: { id: number; x: number; y: number; z: number }[] = [];
  for (let i = 0; i < fragmentosPorTramo; i++) {
    const desde = t.base + (alto * i) / fragmentosPorTramo;
    const hasta = t.base + (alto * (i + 1)) / fragmentosPorTramo;
    const candidatos = t.salientes.filter((s) => s.y > desde + 5 && s.y < hasta && s.tipo !== 'descansillo');
    if (candidatos.length === 0) continue;
    const s = candidatos[Math.floor(azar() * candidatos.length)]!;
    fragmentos.push({ id: t.indice * 10 + i, x: s.u, y: s.y + 1.2, z: zCaraSalienteAcropolis(s) - s.fondo + Math.min(1.2, s.fondo / 2) });
  }
  return fragmentos;
}
