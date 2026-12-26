/*
 * MÉXICO y la subida de la PIRÁMIDE DE KUKULCÁN (decisión 153): la pantalla
 * 20, en Chichén Itzá, al caer la tarde del Hanal Pixán, el Día de Muertos
 * maya. LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Se llega por el Portal a la EXPLANADA (el mercado, los altares con velas, el
 * juego de pelota, el Templo de los Guerreros con sus mil columnas, el muro de
 * las calaveras, la ceiba y el cenote), y se sube por la cara de −z de la
 * pirámide, por su gran escalera, en zigzag, en cuatro cuerpos (0-38, 38-76,
 * 76-114 y 114-150 m).
 *
 * Es cuadrada, y cada cuerpo está 16 m más metido que el de abajo: lo alto de
 * cada uno es una TERRAZA ancha donde se descansa… y donde ronda un JAGUAR
 * (jaguares.ts), lo nuevo de esta pantalla. Entre dos de ellas sopla el
 * viento (vientoCiudad.ts). Arriba, el templo y el PORTAL HACIA CANADÁ (el de
 * Madrid, 2250 m más alto).
 *
 * Todo lo macizo son cajas y postes (reglas/obstaculos.ts), y el dibujo
 * (mundo/mexico.ts) sale de estas mismas medidas: lo que se ve es lo que
 * choca (decisión 126).
 *
 * Marco de México: el origen, bajo la pirámide; se sube por −z; h = 0 el suelo (3060 m).
 */
import { CONFIG } from '../config.ts';
import { crearAzar, derivarSemilla, type Azar } from './azar.ts';
import type { Limite } from './ladera.ts';
import { SUELO_MEXICO, aLocalMexico, aMundoMexico, enMexico } from './mexicoMarco.ts';
import { cajaDeEsquinas, fueraDeObstaculos, grosorObstaculos, sueloObstaculos, type Caja, type Obstaculos, type Poste } from './obstaculos.ts';
import { CIMA_PUERTA, PORTAL, RAMPA, alturaRampaPortal, barandillaPortal } from './puerta.ts';
import { trozoEnCara, type SalienteCara } from './subidaCara.ts';
import { paradaEnPlanta, type Losa } from './techos.ts';
import { GROSOR_MAX } from './torre.ts';
import type { Rectangulo } from './valencia.ts';
import { tramoViento, type TramoViento } from './vientoCiudad.ts';

/** El tramo de México es el vigésimo (índice 19). */
export const INDICE_MEXICO = 19;
export { CENTRO_MEXICO, SUELO_MEXICO, aLocalMexico, aMundoMexico, enMexico } from './mexicoMarco.ts';

const RADIO_CUERPO = CONFIG.escalador.radio;

/* ---------- La pirámide: sus cuatro cuerpos ---------- */

export interface CuerpoKukulcan {
  /** Desde qué altura y hasta cuál (m sobre el suelo). */
  h0: number;
  h1: number;
  /** Medio lado (m: la planta es cuadrada) y dónde está su cara de delante (z). */
  w: number;
  z: number;
}

/** Los cuatro cuerpos, de abajo arriba. */
export const PARTES_KUKULCAN: readonly CuerpoKukulcan[] = [
  { h0: 0, h1: 38, w: 70, z: -70 },
  { h0: 38, h1: 76, w: 54, z: -54 },
  { h0: 76, h1: 114, w: 38, z: -38 },
  { h0: 114, h1: 150, w: 22, z: -22 },
];
export const ALTO_KUKULCAN = 150;
export const BASE_MEXICO = SUELO_MEXICO;
export const CIMA_MEXICO = SUELO_MEXICO + ALTO_KUKULCAN;

/** El cuerpo a la altura `h` (m sobre el suelo); por encima de todo, el de arriba. */
export function parteKukulcanEn(h: number): CuerpoKukulcan {
  return PARTES_KUKULCAN.find((p) => h < p.h1) ?? PARTES_KUKULCAN[PARTES_KUKULCAN.length - 1]!;
}

/** Dónde está la cara (z) por la que se sube a la altura `y` (m del juego). */
export function caraKukulcan(y: number): { z: number } {
  return { z: parteKukulcanEn(y - SUELO_MEXICO).z };
}

/** Por dónde va el medio del zigzag y cuánto se aparta. */
export const centroZigzagKukulcan = (): { u: number; ancho: number } => ({ u: 0, ancho: 6.5 });

/* ---------- Las terrazas (los descansos) y la cumbre ---------- */

const loAlto = (p: CuerpoKukulcan): Rectangulo => ({ x0: -p.w, x1: p.w, z0: -p.w, z1: p.w });
export const TERRAZAS_MEXICO: readonly { y: number; rect: Rectangulo }[] = PARTES_KUKULCAN.slice(0, -1).map((p) => ({ y: SUELO_MEXICO + p.h1, rect: loAlto(p) }));
export const CUMBRE_MEXICO: Rectangulo = loAlto(PARTES_KUKULCAN[PARTES_KUKULCAN.length - 1]!);
/** Lo hondo que es una terraza (m), hasta la cara del cuerpo de encima. */
export const FONDO_TERRAZA_MEXICO = 16;
/** Lo grueso de la losa de las terrazas y de la cumbre (m); debajo, todo es macizo. */
const GROSOR_TERRAZA = 1.2;

/** Donde se para al subir, de abajo arriba: las tres terrazas y la cumbre. */
export const PARADAS_MEXICO: readonly number[] = [...TERRAZAS_MEXICO.map((t) => t.y), CIMA_MEXICO];
/** Las paradas con su grosor (decisión 088). Marco de México. */
export const PARADAS_KUKULCAN: readonly Losa[] = [...TERRAZAS_MEXICO.map((t) => paradaEnPlanta(t.rect, t.y, GROSOR_TERRAZA)), paradaEnPlanta(CUMBRE_MEXICO, CIMA_MEXICO, GROSOR_TERRAZA)];

/** Dónde pisar en una parada (z en el eje): a 2,5 m del borde. */
export function puntoEnParada(y: number): number {
  const t = TERRAZAS_MEXICO.find((q) => Math.abs(q.y - y) < 1e-6);
  return (t ? t.rect.z0 : CUMBRE_MEXICO.z0) + 2.5;
}

/**
 * Las ALFARDAS: las dos rampas macizas que bordean la gran escalera, de abajo
 * arriba de cada cuerpo (`x0` a `x1`, a cada lado; lo que salen de la cara).
 */
export const ALFARDA = { x0: 14, x1: 15.8, sale: 1.2 } as const;
/** Las dos CABEZAS DE SERPIENTE del pie de la escalera (lo que ocupan): donde acaban las alfardas. Se puede subir encima. */
export const SERPIENTE = { x: 14.9, z: PARTES_KUKULCAN[0]!.z - ALFARDA.sale - 2, mx: 1.3, mz: 2, alto: 2.3 } as const;
/** Los BRASEROS de piedra de las terrazas y la cumbre, a los lados de donde se llega. */
export const BRASERO = { r: 0.45, alto: 1.15 } as const;
export const BRASEROS: readonly { x: number; z: number; h: number }[] = PARTES_KUKULCAN.flatMap((p) => [-1, 1].map((s) => ({ x: s * 17.4, z: p.z + 1.4, h: p.h1 })));
/** El TEMPLO de la cumbre: el cuerpo macizo, con sus puertas pintadas de sombra, y las dos columnas de serpiente de delante. */
export const TEMPLO_KUKULCAN = { x0: -19, x1: -4, z0: 4, z1: 16, alto: 7.4 } as const;
export const COLUMNAS_TEMPLO: readonly (readonly [number, number])[] = [[-14.5, 2.4], [-8.5, 2.4]];
export const COLUMNA_TEMPLO = { r: 0.5, alto: 4.6 } as const;

/** Hasta dónde asoma lo de la pirámide (z): las cabezas de serpiente. */
const DELANTE_PIRAMIDE = SERPIENTE.z - SERPIENTE.mz;

/** Un cuerpo macizo con la cara de arriba de suelo (en una capa: la cabeza y las manos solo miran lo que mide como mucho `GROSOR_MAX`). */
function macizo(x0: number, x1: number, z0: number, z1: number, abajo: number, arriba: number): Caja[] {
  const capa = arriba - Math.min(1, GROSOR_MAX);
  return [cajaDeEsquinas(x0, x1, z0, z1, capa, { y0: abajo }), cajaDeEsquinas(x0, x1, z0, z1, arriba, { y0: capa, pisable: true })];
}

/** Lo macizo de la subida y de la cumbre, con las alturas sobre el suelo de México. */
export const MACIZO_KUKULCAN: Obstaculos = (() => {
  const cajas: Caja[] = PARTES_KUKULCAN.map((p) => cajaDeEsquinas(-p.w, p.w, -p.w, p.w, p.h1, { y0: p.h0 }));
  for (const p of PARTES_KUKULCAN) for (const s of [-1, 1]) cajas.push(...macizo(Math.min(s * ALFARDA.x0, s * ALFARDA.x1), Math.max(s * ALFARDA.x0, s * ALFARDA.x1), p.z - ALFARDA.sale, p.z + 0.2, p.h0, p.h1));
  const S = SERPIENTE;
  for (const s of [-1, 1]) cajas.push(cajaDeEsquinas(s * S.x - S.mx, s * S.x + S.mx, S.z - S.mz, S.z + S.mz, S.alto, { pisable: true }));
  const T = TEMPLO_KUKULCAN;
  const a = ALTO_KUKULCAN;
  cajas.push(cajaDeEsquinas(T.x0, T.x1, T.z0, T.z1, a + T.alto, { y0: a }));
  const postes: Poste[] = [
    ...BRASEROS.map((b) => ({ x: b.x, z: b.z, r: BRASERO.r, y0: b.h, y1: b.h + BRASERO.alto })),
    ...COLUMNAS_TEMPLO.map(([x, z]) => ({ x, z, r: COLUMNA_TEMPLO.r, y0: a, y1: a + COLUMNA_TEMPLO.alto })),
  ];
  return { cajas, postes };
})();

/* ---------- Los Portales ---------- */

/** El Portal hacia Canadá, en la cumbre: a la izquierda según se llega (+x), con la rampa como en Madrid, que empieza 6 m dentro desde el borde de la subida. */
export const PORTAL_CANADA = { x: 9, z: CUMBRE_MEXICO.z0 + 6 + PORTAL.rampa.largo + PORTAL.grueso / 2 } as const;
/** Lo que se sube la cumbre respecto a la azotea de Madrid (para usar las reglas de su Portal). */
const CUMBRE_SOBRE_MADRID = CIMA_MEXICO - CIMA_PUERTA;

function dentro(r: Rectangulo, x: number, z: number, margen = 0): boolean {
  return x >= r.x0 - margen && x <= r.x1 + margen && z >= r.z0 - margen && z <= r.z1 + margen;
}

/** Del marco de México (en la cumbre) al del Portal de Madrid: solo se desplaza. */
export function aMarcoDeCanada(x: number, z: number): { x: number; z: number } {
  return { x: x - PORTAL_CANADA.x + PORTAL.x, z: z - PORTAL_CANADA.z + PORTAL.z };
}
function deMarcoDeCanada(x: number, z: number): { x: number; z: number } {
  return { x: x + PORTAL_CANADA.x - PORTAL.x, z: z + PORTAL_CANADA.z - PORTAL.z };
}

/** Lo alto de la rampa o la pasarela del Portal hacia Canadá en (x, z) (o −∞). */
export function alturaRampaCanada(x: number, z: number): number {
  const m = aMarcoDeCanada(x, z);
  return alturaRampaPortal(m.x, m.z) + CUMBRE_SOBRE_MADRID;
}

/** El Portal de llegada: el de Madrid, al fondo de la explanada y girado media vuelta, de cara a la pirámide. */
export const PORTAL_LLEGADA_MEXICO = { x: 0, z: -216 } as const;
const LLEGADA_SOBRE_MADRID = SUELO_MEXICO - CIMA_PUERTA;

/** De México (marco local) al marco del Portal de Madrid: media vuelta alrededor del anillo. */
function aMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL.x - (x - PORTAL_LLEGADA_MEXICO.x), z: PORTAL.z - (z - PORTAL_LLEGADA_MEXICO.z) };
}
function deMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL_LLEGADA_MEXICO.x - (x - PORTAL.x), z: PORTAL_LLEGADA_MEXICO.z - (z - PORTAL.z) };
}

/** Dónde se aparece al llegar: al pie de la rampa del Portal de llegada, mirando a la pirámide (+z), con el Portal a la espalda. */
export function llegadaPortalMexico(): { x: number; y: number; z: number; orientacion: number } {
  const p = deMarcoDeLlegada(PORTAL.x, RAMPA.z0 - 1.5);
  return { x: p.x, y: SUELO_MEXICO, z: p.z, orientacion: 0 };
}

/** Hasta dónde se puede andar (m): la explanada, entre la selva de los dos lados, y la pirámide entera. */
export const BORDES_MEXICO: Rectangulo = { x0: -76, x1: 76, z0: -266, z1: 74 };

/* ---------- La explanada: se dibuja aquí mismo y choca (decisión 083) ---------- */

/** El TEMPLO DE LOS GUERREROS, a la izquierda: tres cuerpos escalonados de 2,1 m (se sube a saltos), cada uno `mete` m más metido. */
export const GUERREROS = { x0: 44, x1: 72, z0: -154, z1: -122, alto: 2.1, mete: 3, cuerpos: 3 } as const;
/** Lo alto del templo: los dos pilares de serpiente y el Chac Mool, tumbado, que mira a la explanada (−x). */
export const PILARES_GUERREROS: readonly (readonly [number, number])[] = [[52.5, -141.5], [52.5, -134.5]];
export const CHAC_MOOL = { x: 52.2, z: -138, mx: 0.6, mz: 1.25, alto: 1.15 } as const;
/** Las MIL COLUMNAS (unas pocas): en filas, delante del templo. */
export const COLUMNA_GUERRERO = { r: 0.55, alto: 3.4 } as const;
export const COLUMNAS_GUERREROS: readonly (readonly [number, number])[] = [0, 1, 2].flatMap((i) => [0, 1, 2, 3, 4, 5, 6].map((k) => [28 + i * 5, -153 + k * 5] as const));
/** El JUEGO DE PELOTA, a la derecha: dos muros largos con su banqueta por dentro y, en lo alto, el aro de piedra. Se pasa por el medio. */
export const PELOTA = { x: -50, z: -138, medio: 10, grueso: 5, largo: 23, alto: 6.4, banqueta: 1.6, altoBanqueta: 1, aro: { h: 4.4, sale: 0.55, r: 0.6 } } as const;
/** El muro de las CALAVERAS (tzompantli): una plataforma baja, con filas de calaveras en relieve. */
export const CALAVERAS = { x: 46, z: -97, mx: 10, mz: 4, alto: 1.8 } as const;
/** El CENOTE: el borde de piedra (un escalón) y el agua, que cubre los tobillos. */
export const CENOTE = { x: -48, z: -94, r: 10.5, borde: 1.3, alto: 0.3, agua: 0.22, fondo: 0.12 } as const;
/** La CEIBA, el árbol sagrado: el tronco choca; la copa queda por encima de la cabeza. */
export const CEIBA = { x: -22, z: -112, r: 1.35, desde: 7.5 } as const;
/** Los ALTARES (ofrendas) del Hanal Pixán: tres escalones con mantel, velas, pan y fotos, y el arco de flores. De cara a quien llega (−z). */
export const ALTAR = { mx: 1.5, mz: 1.2, escalon: 0.42, arco: 2.5 } as const;
export const ALTARES: readonly (readonly [number, number])[] = [[-15, -177], [16, -168], [-17, -146], [15, -128], [-13, -90], [22, -84]];
/** Los puestos del mercado: su centro; el mostrador, hacia el medio. */
export const PUESTO_MEXICO = { mx: 1.1, mz: 1.7, alto: 2.9, mostrador: 1 } as const;
export const PUESTOS_MEXICO: readonly (readonly [number, number])[] = [[-32, -204], [-32, -193], [-32, -182], [32, -204], [32, -193], [32, -182]];
/** Los postes de los que cuelga el PAPEL PICADO, a los dos lados del camino. */
export const POSTE_PAPEL = { x: 10.5, r: 0.13, alto: 5.2 } as const;
export const FILAS_PAPEL: readonly number[] = [-206, -186, -160, -138, -116, -92];
/** Las PALMERAS y los bancos de piedra. */
export const PALMERA_MEXICO = { r: 0.34, alto: 8 } as const;
export const PALMERAS_MEXICO: readonly (readonly [number, number])[] = [[-24, -212], [25, -212], [-64, -190], [66, -186], [-70, -104], [68, -110], [-30, -80], [34, -80], [-22, -162], [22, -186]];
export const BANCO_MEXICO = { mx: 0.35, mz: 1.1, alto: 0.46 } as const;
export const BANCOS_MEXICO: readonly (readonly [number, number])[] = [[-24, -128], [21, -150], [-31, -108]];

/** Todo lo que choca por la explanada (en el marco de México, con las alturas sobre el suelo). El cenote, aparte: son escalones. */
export const OBSTACULOS_MEXICO: Obstaculos = (() => {
  const G = GUERREROS;
  const P = PELOTA;
  const A = ALTAR;
  const B = BANCO_MEXICO;
  const en = (c: { x: number; z: number; mx: number; mz: number; alto: number }, y0 = 0) => cajaDeEsquinas(c.x - c.mx, c.x + c.mx, c.z - c.mz, c.z + c.mz, y0 + c.alto, { y0, pisable: true });
  const alto = G.alto * G.cuerpos;
  const cajas: Caja[] = [
    ...Array.from({ length: G.cuerpos }, (_, k) => cajaDeEsquinas(G.x0 + k * G.mete, G.x1 - k * G.mete, G.z0 + k * G.mete, G.z1 - k * G.mete, G.alto * (k + 1), { y0: G.alto * k, pisable: true })),
    en(CHAC_MOOL, alto),
    ...[-1, 1].flatMap((s) => {
      const dentro = P.x + s * P.medio;
      const fuera = dentro + s * P.grueso;
      const x = (a: number, b: number) => [Math.min(a, b), Math.max(a, b)] as const;
      return [
        ...macizo(...x(dentro, fuera), P.z - P.largo, P.z + P.largo, 0, P.alto),
        cajaDeEsquinas(...x(dentro, dentro - s * P.banqueta), P.z - P.largo, P.z + P.largo, P.altoBanqueta, { pisable: true }),
        cajaDeEsquinas(...x(dentro, dentro - s * P.aro.sale), P.z - P.aro.r, P.z + P.aro.r, P.aro.h + P.aro.r, { y0: P.aro.h - P.aro.r, pisable: true }),
      ];
    }),
    en(CALAVERAS),
    ...ALTARES.flatMap(([x, z]) => [
      ...[0, 1, 2].map((k) => cajaDeEsquinas(x - A.mx, x + A.mx, z - A.mz + k * 0.8, z + A.mz, A.escalon * (k + 1), { pisable: true })),
      cajaDeEsquinas(x - A.mx, x + A.mx, z + A.mz - 0.4, z + A.mz, A.arco + 0.25, { y0: A.arco - 0.25, pisable: true }),
    ]),
    ...PUESTOS_MEXICO.map(([x, z]) => en({ x, z, ...PUESTO_MEXICO })),
    ...BANCOS_MEXICO.map(([x, z]) => en({ x, z, ...B })),
  ];
  const postes: Poste[] = [
    ...PILARES_GUERREROS.map(([x, z]) => ({ x, z, r: 0.5, y0: alto, y1: alto + 4 })),
    ...COLUMNAS_GUERREROS.map(([x, z]) => ({ x, z, r: COLUMNA_GUERRERO.r, y1: COLUMNA_GUERRERO.alto })),
    { x: CEIBA.x, z: CEIBA.z, r: CEIBA.r, y1: CEIBA.desde },
    ...ALTARES.flatMap(([x, z]) => [-1, 1].map((s) => ({ x: x + s * (A.mx - 0.16), z: z + A.mz - 0.2, r: 0.16, y1: A.arco }))),
    ...FILAS_PAPEL.flatMap((z) => [-1, 1].map((s) => ({ x: s * POSTE_PAPEL.x, z, r: POSTE_PAPEL.r, y1: POSTE_PAPEL.alto }))),
    ...PALMERAS_MEXICO.map(([x, z]) => ({ x, z, r: PALMERA_MEXICO.r, y1: PALMERA_MEXICO.alto })),
  ];
  return { cajas, postes };
})();
/** Por encima de esto (m) ya no hay nada de la explanada (los pilares de los Guerreros). */
const ALTO_EXPLANADA = GUERREROS.alto * GUERREROS.cuerpos + 4.5;

/* ---------- La subida ---------- */

export type SalienteKukulcan = SalienteCara;

export interface Kukulcan {
  indice: number;
  base: number;
  /** La cumbre (m): el «rellano» de este tramo. */
  rellano: number;
  salientes: SalienteKukulcan[];
  /** Dónde sopla el viento (m del juego): entre dos terrazas, nunca donde sale el alebrije. */
  viento: TramoViento | null;
}

/** La cara (z) de la que sale un saliente: hacia −z desde ahí. */
export function zCaraSalienteKukulcan(s: SalienteKukulcan): number {
  return caraKukulcan(s.y).z;
}

/** La subida para una semilla (la misma para todos los de una sala): un trozo hasta cada terraza y el de la cumbre. */
export function generarKukulcan(semilla: number): Kukulcan {
  const azar: Azar = crearAzar(derivarSemilla(semilla, INDICE_MEXICO));
  const salientes: SalienteKukulcan[] = [];
  PARADAS_KUKULCAN.forEach((p, i) => {
    const desde = i === 0 ? BASE_MEXICO : PARADAS_KUKULCAN[i - 1]!.y;
    salientes.push(...trozoEnCara(azar, desde, p.y, () => ({ z: PARTES_KUKULCAN[i]!.z }), centroZigzagKukulcan, { borde: p.z0, grosor: p.grosor }));
  });
  const viento = tramoViento(semilla, INDICE_MEXICO, PARADAS_MEXICO);
  return { indice: INDICE_MEXICO, base: BASE_MEXICO, rellano: CIMA_MEXICO, salientes, viento };
}

/** ¿(x, z) cae encima del saliente? (marco de México) */
export function sobreSalienteKukulcan(s: SalienteKukulcan, x: number, z: number, margen = 0): boolean {
  const zc = zCaraSalienteKukulcan(s);
  return Math.abs(x - s.u) <= s.ancho / 2 + margen && z <= zc + margen && z >= zc - s.fondo - margen;
}

/** Lo grueso de la terraza, de lo macizo, de lo de la explanada o nada, con la cara de arriba en `arriba` en (x, z). */
export function grosorParadaMexico(x: number, z: number, arriba: number): number {
  const h = arriba - SUELO_MEXICO;
  if (PARTES_KUKULCAN.some((p) => Math.abs(p.h1 - h) < 1e-6 && Math.abs(x) <= p.w && Math.abs(z) <= p.w)) return GROSOR_TERRAZA;
  return grosorObstaculos(MACIZO_KUKULCAN, x, z, h) || (h < ALTO_EXPLANADA ? grosorObstaculos(OBSTACULOS_MEXICO, x, z, h) : 0);
}

/**
 * Lo más alto que se pisa debajo de (x, z) sin pasar de `techo` (marco de
 * México): el suelo, la rampa del Portal de llegada, lo de la explanada, el
 * cenote, las terrazas, la cumbre con la rampa del Portal hacia Canadá y los
 * salientes.
 */
export function alturaSueloMexicoLocal(t: Kukulcan, x: number, z: number, techo: number): number {
  let mejor = techo >= SUELO_MEXICO ? SUELO_MEXICO : -Infinity;
  const tomar = (y: number) => {
    if (y <= techo && y > mejor) mejor = y;
  };
  const ml = aMarcoDeLlegada(x, z);
  tomar(alturaRampaPortal(ml.x, ml.z) + LLEGADA_SOBRE_MADRID);
  const h = techo - SUELO_MEXICO;
  tomar(SUELO_MEXICO + sueloObstaculos(OBSTACULOS_MEXICO, x, z, h));
  // El cenote: el borde de piedra, un escalón, y el agua, que cubre los tobillos.
  const c = Math.hypot(x - CENOTE.x, z - CENOTE.z);
  if (c < CENOTE.r) tomar(SUELO_MEXICO + (c < CENOTE.r - CENOTE.borde ? CENOTE.fondo : CENOTE.alto));
  if (z >= DELANTE_PIRAMIDE) tomar(SUELO_MEXICO + sueloObstaculos(MACIZO_KUKULCAN, x, z, h));
  for (const q of TERRAZAS_MEXICO) if (dentro(q.rect, x, z)) tomar(q.y);
  if (dentro(CUMBRE_MEXICO, x, z)) {
    tomar(CIMA_MEXICO);
    tomar(alturaRampaCanada(x, z));
  }
  for (const s of t.salientes) if (s.y > mejor && s.y <= techo && sobreSalienteKukulcan(s, x, z)) tomar(s.y);
  return mejor;
}

/**
 * Por dónde no se pasa (marco de México): lo macizo (los cuerpos, las
 * alfardas, las serpientes, los braseros y el templo), lo de la explanada, las
 * barandillas de los dos Portales y los bordes.
 */
export function limiteMexicoLocal(p: { x: number; z: number }, y: number, salidaAbierta = false): { nx: number; nz: number } | null {
  const h = y - SUELO_MEXICO;
  let choque: { nx: number; nz: number } | null = null;
  if (h >= -1 && p.z > DELANTE_PIRAMIDE - 1) choque = fueraDeObstaculos(MACIZO_KUKULCAN, p, h) ?? choque;
  if (h < ALTO_EXPLANADA) choque = fueraDeObstaculos(OBSTACULOS_MEXICO, p, h) ?? choque;
  // Las barandillas y zapatas de los dos Portales.
  const portales: [(x: number, z: number) => { x: number; z: number }, (x: number, z: number) => { x: number; z: number }, number, number][] = [
    [aMarcoDeCanada, deMarcoDeCanada, CUMBRE_SOBRE_MADRID, 1],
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
  const b = BORDES_MEXICO;
  if (p.x < b.x0 + RADIO_CUERPO) [p.x, choque] = [b.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
  if (p.x > b.x1 - RADIO_CUERPO) [p.x, choque] = [b.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
  if (p.z < b.z0 + RADIO_CUERPO) [p.z, choque] = [b.z0 + RADIO_CUERPO, { nx: 0, nz: -1 }];
  if (p.z > b.z1 - RADIO_CUERPO) [p.z, choque] = [b.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  return choque;
}

/* ---------- En el mundo ---------- */

/** Lo que se pisa en México (o −∞ fuera). */
export function alturaSueloMexico(t: Kukulcan, x: number, z: number, techo: number): number {
  if (!enMexico(x, z)) return -Infinity;
  const l = aLocalMexico(x, z);
  return alturaSueloMexicoLocal(t, l.x, l.z, techo);
}

/** El límite de México en el mundo. */
export const limiteMexico: Limite = (p, y, abiertos) => {
  const l = aLocalMexico(p.x, p.z);
  const choque = limiteMexicoLocal(l, y, abiertos?.mexico);
  if (!choque) return null;
  const v = aMundoMexico(l.x, l.z);
  p.x = v.x;
  p.z = v.z;
  return choque;
};

/* ---------- Fragmentos ---------- */

/** Un fragmento por tercio, flotando sobre un saliente (ids 190, 191, 192), en el marco de México. */
export function generarFragmentosKukulcan(semilla: number, t: Kukulcan, fragmentosPorTramo: number): { id: number; x: number; y: number; z: number }[] {
  const azar = crearAzar(derivarSemilla(semilla, 1000 + t.indice));
  const alto = t.rellano - t.base;
  const fragmentos: { id: number; x: number; y: number; z: number }[] = [];
  for (let i = 0; i < fragmentosPorTramo; i++) {
    const desde = t.base + (alto * i) / fragmentosPorTramo;
    const hasta = t.base + (alto * (i + 1)) / fragmentosPorTramo;
    const candidatos = t.salientes.filter((s) => s.y > desde + 5 && s.y < hasta && s.tipo !== 'descansillo');
    if (candidatos.length === 0) continue;
    const s = candidatos[Math.floor(azar() * candidatos.length)]!;
    fragmentos.push({ id: t.indice * 10 + i, x: s.u, y: s.y + 1.2, z: zCaraSalienteKukulcan(s) - s.fondo + Math.min(1.2, s.fondo / 2) });
  }
  return fragmentos;
}
