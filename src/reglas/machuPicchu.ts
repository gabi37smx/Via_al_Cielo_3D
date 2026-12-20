/*
 * MACHU PICCHU, el tramo 15 (2310-2460 m), y la subida del HUAYNA PICCHU
 * (decisión 145; Gabi, 20-dic: «sí, fusiona la 127, borra la rama y empieza con
 * Machu Picchu»: como en el 2D, la ciudadela inca en los Andes y las llamas).
 * LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Se llega por el Portal de la terraza de la Koutoubia, en Marrakech, y se sale
 * por otro igual (el de Madrid, girado de cara al pico) en el CAMINO INCA, entre
 * chozas de techo de paja. Se pasa por la PORTADA, la puerta de piedra de la
 * ciudadela, y detrás está la PLAZA SAGRADA, entre las casas de piedra sin
 * tejado, el Templo del Sol y el Intihuatana. A los lados, los ANDENES (las
 * terrazas de cultivo) suben en escalones. El suelo de Machu Picchu está a
 * 2310 m, lo alto de la Koutoubia: el contador no salta.
 *
 * EL HUAYNA PICCHU, a escala de juego (150 m hasta la cumbre; el de verdad se
 * levanta unos 300 sobre la ciudadela): el pico de roca de detrás, ancho abajo
 * y estrecho arriba, con las esquinas redondas (como el Corcovado, pero en
 * curva: se estrecha deprisa al principio y casi nada al final, como un pico de
 * verdad; Gabi, 21-dic: «es muy cuadrada y plana»). Se sube por su CARA, por los escalones incas en zigzag
 * (subidaCara.ts), en cuatro trozos separados por tres ANDENES (a 38, 76 y
 * 114 m). Arriba, la CUMBRE: un rellano con su murete, la ROCA de la cima y, a
 * un lado, el PORTAL HACIA RUSIA (el de Madrid, 1500 m más alto).
 *
 * Machu Picchu está lejos de todo lo demás (CENTRO_MACHU_PICCHU). Marco propio
 * con el origen en el medio del pie del pico: Z hacia el NORTE (el pico) y X
 * de lado: subiendo, el oeste (+x) queda a la izquierda y el este (−x), por
 * donde viene el sol de la mañana, a la derecha.
 */
import { CONFIG } from '../config.ts';
import { crearAzar, derivarSemilla, type Azar } from './azar.ts';
import type { Limite } from './ladera.ts';
import { SUELO_MACHU_PICCHU, aLocalMachuPicchu, aMundoMachuPicchu, enMachuPicchu } from './machuPicchuMarco.ts';
import { cajaDeEsquinas, fueraDeObstaculos, grosorObstaculos, sueloObstaculos, type Caja, type Obstaculos } from './obstaculos.ts';
import { CIMA_PUERTA, PORTAL, RAMPA, alturaRampaPortal, barandillaPortal } from './puerta.ts';
import { fueraDeRedondeado } from './rio.ts';
import { trozoEnCara, type SalienteCara } from './subidaCara.ts';
import { grosorEnParadas, paradaEnPlanta, type Losa } from './techos.ts';
import { fueraDeRectangulo, type Rectangulo } from './valencia.ts';

/** El tramo de Machu Picchu es el decimoquinto (índice 14). */
export const INDICE_MACHU_PICCHU = 14;
// Dónde está Machu Picchu (su centro, su suelo y su marco): en machuPicchuMarco.ts, sin dependencias.
export { CENTRO_MACHU_PICCHU, SUELO_MACHU_PICCHU, aLocalMachuPicchu, aMundoMachuPicchu, enMachuPicchu } from './machuPicchuMarco.ts';

const RADIO_CUERPO = CONFIG.escalador.radio;

/* ---------- El pico ---------- */

/**
 * El Huayna Picchu (m): el medio lado abajo y arriba, lo alto hasta la cumbre,
 * lo curva que es su ladera (1: recta; más, se estrecha antes), lo redondas que
 * son las esquinas (parte del medio lado) y a qué alturas están los andenes. A
 * cada altura choca como un cuadrado de esquinas redondas, y se dibuja por
 * dentro de él (roca irregular, sin salirse nunca; decisión 126).
 */
export const HUAYNA = { abajo: 30, arriba: 11, alto: 150, curva: 1.5, redondo: 0.35, andenes: [38, 76, 114] } as const;
export const BASE_MACHU_PICCHU = SUELO_MACHU_PICCHU;
export const CIMA_MACHU_PICCHU = SUELO_MACHU_PICCHU + HUAYNA.alto;

/** Medio lado del pico (m) a `h` m del suelo: 30 abajo y 11 arriba, en curva. */
export function medioLadoHuayna(h: number): number {
  const q = Math.min(Math.max(h / HUAYNA.alto, 0), 1);
  return HUAYNA.arriba + (HUAYNA.abajo - HUAYNA.arriba) * (1 - q) ** HUAYNA.curva;
}

/** Medio ancho de lo LLANO de cada cara (m) a `h` m del suelo: de ahí hacia fuera, la esquina redonda. */
export function medioLlanoHuayna(h: number): number {
  return medioLadoHuayna(h) * (1 - HUAYNA.redondo);
}

/** La cara por la que se sube a la altura `y` (m del juego): su z (se mete al subir) y de dónde a dónde es llana en x. */
export function caraHuayna(y: number): { z: number; x0: number; x1: number } {
  const h = y - SUELO_MACHU_PICCHU;
  const llano = medioLlanoHuayna(h);
  return { z: -medioLadoHuayna(h), x0: -llano, x1: llano };
}

/** Por dónde va el medio del zigzag (el centro de la cara) y cuánto se aparta. */
export function centroZigzagHuayna(y: number): { u: number; ancho: number } {
  return { u: 0, ancho: Math.max(Math.min(medioLlanoHuayna(y - SUELO_MACHU_PICCHU) - 4.5, 7), 2.5) };
}

/* ---------- Los andenes y la cumbre ---------- */

/** Lo que sobresalen los andenes de la cara y su medio ancho; y lo que vuela la cumbre por delante (m). */
export const ANDEN_MACHU_PICCHU = { sale: 3.4, medio: 15 } as const;
const VUELO_CUMBRE = 3;

export interface AndenMachuPicchu {
  y: number;
  rect: Rectangulo;
}

/** Los tres andenes (a 38, 76 y 114 m), delante de la cara por la que se sube: como mucho, tan anchos como lo llano de la cara. */
export const ANDENES_MACHU_PICCHU: readonly AndenMachuPicchu[] = HUAYNA.andenes.map((h) => {
  const w = medioLadoHuayna(h);
  const m = Math.min(ANDEN_MACHU_PICCHU.medio, medioLlanoHuayna(h) + 1);
  return { y: SUELO_MACHU_PICCHU + h, rect: { x0: -m, x1: m, z0: -w - ANDEN_MACHU_PICCHU.sale, z1: -w } };
});

/** La cumbre (150 m): un rellano llano y cuadrado que vuela 3 m alrededor de lo alto del pico. */
export const CUMBRE_MACHU_PICCHU: Rectangulo = (() => {
  const w = HUAYNA.arriba + VUELO_CUMBRE;
  return { x0: -w, x1: w, z0: -w, z1: w };
})();

/** Lo alto del murete de piedra de la cumbre y de los andenes (m): como se dibujan. */
export const MURETE_MACHU_PICCHU = { cumbre: 1, anden: 0.9 } as const;

/** Lo gruesos que son (m), como se dibujan. */
export const GROSOR_ANDEN_MACHU_PICCHU = 0.6;
export const GROSOR_CUMBRE_MACHU_PICCHU = 1.2;

/** Donde se para al subir, de abajo arriba: los tres andenes y la cumbre. */
export const PARADAS_MACHU_PICCHU: readonly number[] = [...ANDENES_MACHU_PICCHU.map((m) => m.y), CIMA_MACHU_PICCHU];
/** Las paradas con su grosor (decisión 088). Marco de Machu Picchu. */
export const PARADAS_HUAYNA: readonly Losa[] = [
  ...ANDENES_MACHU_PICCHU.map((m) => paradaEnPlanta(m.rect, m.y, GROSOR_ANDEN_MACHU_PICCHU)),
  paradaEnPlanta(CUMBRE_MACHU_PICCHU, CIMA_MACHU_PICCHU, GROSOR_CUMBRE_MACHU_PICCHU),
];

/** Dónde pisar en una parada (z en el eje): en un andén, por el medio; en la cumbre, justo detrás del borde. */
export function puntoEnParada(y: number): number {
  const m = ANDENES_MACHU_PICCHU.find((q) => Math.abs(q.y - y) < 1e-6);
  return m ? (m.rect.z0 + m.rect.z1) / 2 : CUMBRE_MACHU_PICCHU.z0 + 2.5;
}

/** La ROCA de la cima: su medio lado, dónde está y lo alta que es (m, desde la cumbre). Choca como un bloque. */
export const ROCA_CIMA = { x: -8, z: 7, medio: 3.5, alto: 7 } as const;

/**
 * El Portal hacia Rusia, en la cumbre: a la izquierda según se llega (+x; a la
 * derecha queda el sol de la mañana), con la rampa como en Madrid, que empieza
 * 6 m dentro desde el borde de la subida.
 */
export const PORTAL_RUSIA = { x: 5.5, z: CUMBRE_MACHU_PICCHU.z0 + 6 + PORTAL.rampa.largo + PORTAL.grueso / 2 } as const;

/** Lo que se sube la cumbre respecto a la azotea de Madrid (para usar las reglas de su Portal). */
const CUMBRE_SOBRE_MADRID = CIMA_MACHU_PICCHU - CIMA_PUERTA;

function dentro(r: Rectangulo, x: number, z: number, margen = 0): boolean {
  return x >= r.x0 - margen && x <= r.x1 + margen && z >= r.z0 - margen && z <= r.z1 + margen;
}

/** Del marco de Machu Picchu (en la cumbre) al del Portal de Madrid: solo se desplaza. */
export function aMarcoDeRusia(x: number, z: number): { x: number; z: number } {
  return { x: x - PORTAL_RUSIA.x + PORTAL.x, z: z - PORTAL_RUSIA.z + PORTAL.z };
}
function deMarcoDeRusia(x: number, z: number): { x: number; z: number } {
  return { x: x + PORTAL_RUSIA.x - PORTAL.x, z: z + PORTAL_RUSIA.z - PORTAL.z };
}

/** Lo alto de la rampa o la pasarela del Portal hacia Rusia en (x, z) (o −∞). */
export function alturaRampaRusia(x: number, z: number): number {
  const m = aMarcoDeRusia(x, z);
  return alturaRampaPortal(m.x, m.z) + CUMBRE_SOBRE_MADRID;
}

/* ---------- El Portal de llegada y la ciudadela ---------- */

/** El Portal de llegada: el de Madrid, al fondo del camino inca y girado media vuelta, de cara al pico. */
export const PORTAL_LLEGADA_MACHU_PICCHU = { x: 0, z: -180 } as const;
const LLEGADA_SOBRE_MADRID = SUELO_MACHU_PICCHU - CIMA_PUERTA;

/** De Machu Picchu (marco local) al marco del Portal de Madrid: media vuelta alrededor del anillo. */
function aMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL.x - (x - PORTAL_LLEGADA_MACHU_PICCHU.x), z: PORTAL.z - (z - PORTAL_LLEGADA_MACHU_PICCHU.z) };
}
function deMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL_LLEGADA_MACHU_PICCHU.x - (x - PORTAL.x), z: PORTAL_LLEGADA_MACHU_PICCHU.z - (z - PORTAL.z) };
}

/** Dónde se aparece al llegar: al pie de la rampa del Portal de llegada, mirando al pico (+z), con el Portal a la espalda. */
export function llegadaPortalMachuPicchu(): { x: number; y: number; z: number; orientacion: number } {
  const p = deMarcoDeLlegada(PORTAL.x, RAMPA.z0 - 1.5);
  return { x: p.x, y: SUELO_MACHU_PICCHU, z: p.z, orientacion: 0 };
}

/** Hasta dónde se puede andar (m): el camino, la ciudadela y los andenes de los lados; por detrás, el pico. */
export const BORDES_MACHU_PICCHU: Rectangulo = { x0: -110, x1: 110, z0: -232, z1: 36 };

/* ---------- Lo que hay por la ciudadela: se dibuja aquí mismo y choca (decisión 083) ---------- */

/**
 * La PORTADA, la puerta de la ciudadela, en su muro de piedra: medio fondo; el
 * hueco, trapecial (medio ancho abajo y arriba), hasta el dintel; lo alto del
 * cuerpo encima; y el muro de los lados, hasta `x1`. Se pasa por debajo.
 */
export const PORTADA = { z: -110, fondo: 1, hueco: { abajo: 1.7, arriba: 1.35 }, dintel: 3.6, alto: 4.6, cuerpo: 4.5, muro: { x1: 46, alto: 3.2, fondo: 0.7 } } as const;

/** Las CHOZAS de techo de paja del camino inca (su centro), con su muro de piedra y el tejado a dos aguas. */
export const CHOZA = { mx: 2.6, mz: 3.2, muro: 2.4, alto: 4.6 } as const;
export const CHOZAS: readonly (readonly [number, number])[] = [[-17, -158], [18, -150], [-19, -134], [20, -128]];

/** Las casas de piedra sin tejado de la ciudadela (de x0 a x1 y de z0 a z1), con su puerta hacia la plaza. */
export const RECINTO = { muro: 0.8, alto: 2.6, puerta: 0.9 } as const;
export const RECINTOS: readonly Rectangulo[] = [-1, 1].flatMap((s) =>
  [[-100, -90], [-84, -74], [-68, -58]].flatMap(([z0, z1]) =>
    [[20, 31], [35, 46]].map(([a, b]) => ({ x0: Math.min(s * a!, s * b!), x1: Math.max(s * a!, s * b!), z0: z0!, z1: z1! })),
  ),
);

/** El TEMPLO DEL SOL: la torre redonda de piedra (su centro, radio y alto). */
export const TEMPLO_SOL = { x: 32, z: -46, r: 4.2, alto: 6.5 } as const;
/** El INTIHUATANA: la roca tallada en su plataforma escalonada. */
export const INTIHUATANA = { x: -32, z: -46, m: 2.6, plataforma: 0.9, roca: 0.6, alto: 2.6 } as const;
/** El mástil de la bandera del Perú, junto a la portada. */
export const BANDERA_PERU = { x: -8, z: -118, alto: 9 } as const;
/** Los árboles (de flores rojas) del camino y de la plaza (su tronco). */
export const ARBOLES_MACHU_PICCHU: readonly (readonly [number, number])[] = [[-10, -163], [11, -163], [-10, -142], [11, -136], [-12, -124], [12, -121], [-16, -36], [16, -36], [-50, -90], [50, -70], [-50, -60], [50, -100]];
/** Las rocas grandes (su centro y su radio). */
export const ROCAS_MACHU_PICCHU: readonly (readonly [number, number, number])[] = [[-50, -150, 1.4], [48, -170, 1.6], [-46, -196, 1.3], [50, -206, 1.5], [-30, -212, 1.2], [30, -218, 1.4], [-50, -30, 1.5], [50, -26, 1.3]];

/** Los ANDENES de los lados: escalones de cultivo que suben hacia fuera, desde |x| = `desde`, de `ancho` m y `sube` m cada uno. */
export const ANDENES_LADO = { desde: 54, ancho: 7, sube: 1.1, cuantos: 8 } as const;

/** Todo lo que choca por la ciudadela (en el marco de Machu Picchu, con las alturas sobre el suelo). */
export const OBSTACULOS_MACHU_PICCHU: Obstaculos = (() => {
  const P = PORTADA;
  const C = CHOZA;
  const R = RECINTO;
  const I = INTIHUATANA;
  const A = ANDENES_LADO;
  const B = BORDES_MACHU_PICCHU;
  const lados = [-1, 1] as const;
  const aLado = (s: number, a: number, b: number, z0: number, z1: number, y1: number, op?: { y0?: number; pisable?: boolean }) => cajaDeEsquinas(Math.min(s * a, s * b), Math.max(s * a, s * b), z0, z1, y1, op);
  const cajas: Caja[] = [
    // La portada: las jambas se inclinan hacia dentro (el hueco es un trapecio), en seis alturas, cada una
    // tan cerrada como el trapecio en lo alto de la suya (lo dibujado nunca sobresale); encima, el dintel y el cuerpo.
    ...lados.flatMap((s) => [0, 1, 2, 3, 4, 5].map((k) => aLado(s, P.hueco.abajo + ((P.hueco.arriba - P.hueco.abajo) * (k + 1)) / 6, P.cuerpo, P.z - P.fondo, P.z + P.fondo, (P.dintel * (k + 1)) / 6, { y0: (P.dintel * k) / 6 }))),
    cajaDeEsquinas(-P.cuerpo, P.cuerpo, P.z - P.fondo, P.z + P.fondo, P.alto, { y0: P.dintel, pisable: true }),
    ...lados.map((s) => aLado(s, P.cuerpo, P.muro.x1, P.z - P.muro.fondo, P.z + P.muro.fondo, P.muro.alto, { pisable: true })),
    ...CHOZAS.map(([x, z]) => cajaDeEsquinas(x - C.mx, x + C.mx, z - C.mz, z + C.mz, C.alto, { pisable: true })),
    // Las casas sin tejado: cuatro muros; el que da a la plaza (el de dentro), con su puerta en medio.
    ...RECINTOS.flatMap((r) => {
      const dentro = r.x0 > 0 ? [r.x0, r.x0 + R.muro] : [r.x1 - R.muro, r.x1];
      const fuera = r.x0 > 0 ? [r.x1 - R.muro, r.x1] : [r.x0, r.x0 + R.muro];
      const zm = (r.z0 + r.z1) / 2;
      const op = { pisable: true };
      return [
        cajaDeEsquinas(r.x0, r.x1, r.z0, r.z0 + R.muro, R.alto, op),
        cajaDeEsquinas(r.x0, r.x1, r.z1 - R.muro, r.z1, R.alto, op),
        cajaDeEsquinas(fuera[0]!, fuera[1]!, r.z0 + R.muro, r.z1 - R.muro, R.alto, op),
        cajaDeEsquinas(dentro[0]!, dentro[1]!, r.z0 + R.muro, zm - R.puerta, R.alto, op),
        cajaDeEsquinas(dentro[0]!, dentro[1]!, zm + R.puerta, r.z1 - R.muro, R.alto, op),
      ];
    }),
    cajaDeEsquinas(I.x - I.m, I.x + I.m, I.z - I.m, I.z + I.m, I.plataforma, { pisable: true }),
    cajaDeEsquinas(I.x - I.roca, I.x + I.roca, I.z - I.roca, I.z + I.roca, I.alto, { pisable: true }),
    // Los andenes de los lados: cada escalón, del suyo hasta el borde (se pisan unos encima de otros).
    ...lados.flatMap((s) => Array.from({ length: A.cuantos }, (_, k) => aLado(s, A.desde + A.ancho * k, B.x1 + 1, B.z0 - 1, B.z1 + 1, A.sube * (k + 1), { pisable: true }))),
  ];
  return {
    cajas,
    postes: [
      { x: TEMPLO_SOL.x, z: TEMPLO_SOL.z, r: TEMPLO_SOL.r, y1: TEMPLO_SOL.alto },
      { x: BANDERA_PERU.x, z: BANDERA_PERU.z, r: 0.12, y1: BANDERA_PERU.alto },
      ...ARBOLES_MACHU_PICCHU.map(([x, z]) => ({ x, z, r: 0.28, y1: 3 })),
      ...ROCAS_MACHU_PICCHU.map(([x, z, r]) => ({ x, z, r, y1: r * 0.75 })),
    ],
  };
})();
/** Por encima de esto (m) ya no hay nada de la ciudadela. */
const ALTO_CIUDADELA = Math.max(ANDENES_LADO.sube * ANDENES_LADO.cuantos, BANDERA_PERU.alto) + 1;

/* ---------- La subida ---------- */

export type SalienteHuayna = SalienteCara;

export interface Huayna {
  indice: number;
  base: number;
  /** La cumbre (m): el «rellano» de este tramo. */
  rellano: number;
  salientes: SalienteHuayna[];
}

/** La cara (z) a la altura de un saliente: sale hacia −z desde ahí. */
export function zCaraSalienteHuayna(s: SalienteHuayna): number {
  return caraHuayna(s.y).z;
}

/** La subida para una semilla (la misma para todos los de una sala): un trozo hasta cada andén y el de la cumbre. */
export function generarHuayna(semilla: number): Huayna {
  const azar: Azar = crearAzar(derivarSemilla(semilla, INDICE_MACHU_PICCHU));
  const salientes: SalienteHuayna[] = [];
  PARADAS_HUAYNA.forEach((p, i) => {
    const desde = i === 0 ? BASE_MACHU_PICCHU : PARADAS_HUAYNA[i - 1]!.y;
    salientes.push(...trozoEnCara(azar, desde, p.y, caraHuayna, centroZigzagHuayna, { borde: p.z0, grosor: p.grosor }));
  });
  return { indice: INDICE_MACHU_PICCHU, base: BASE_MACHU_PICCHU, rellano: CIMA_MACHU_PICCHU, salientes };
}

/** ¿(x, z) cae encima del saliente? (marco de Machu Picchu) */
export function sobreSalienteHuayna(s: SalienteHuayna, x: number, z: number, margen = 0): boolean {
  const zc = zCaraSalienteHuayna(s);
  return Math.abs(x - s.u) <= s.ancho / 2 + margen && z <= zc + margen && z >= zc - s.fondo - margen;
}

/** Lo grueso de la parada (andén o cumbre), de lo de la ciudadela o nada, con la cara de arriba en `arriba` en (x, z). */
export function grosorParadaMachuPicchu(x: number, z: number, arriba: number): number {
  return grosorEnParadas(PARADAS_HUAYNA, x, z, arriba) || (arriba < SUELO_MACHU_PICCHU + ALTO_CIUDADELA ? grosorObstaculos(OBSTACULOS_MACHU_PICCHU, x, z, arriba - SUELO_MACHU_PICCHU) : 0);
}

/**
 * Lo más alto que se pisa debajo de (x, z) sin pasar de `techo` (marco de
 * Machu Picchu): el suelo, la rampa del Portal de llegada, lo de la ciudadela
 * (con los andenes de los lados), los andenes del pico, la cumbre con la rampa
 * del Portal hacia Rusia y los salientes.
 */
export function alturaSueloMachuPicchuLocal(t: Huayna, x: number, z: number, techo: number): number {
  let mejor = techo >= SUELO_MACHU_PICCHU ? SUELO_MACHU_PICCHU : -Infinity;
  const tomar = (y: number) => {
    if (y <= techo && y > mejor) mejor = y;
  };
  const ml = aMarcoDeLlegada(x, z);
  tomar(alturaRampaPortal(ml.x, ml.z) + LLEGADA_SOBRE_MADRID);
  tomar(SUELO_MACHU_PICCHU + sueloObstaculos(OBSTACULOS_MACHU_PICCHU, x, z, techo - SUELO_MACHU_PICCHU));
  for (const m of ANDENES_MACHU_PICCHU) if (dentro(m.rect, x, z)) tomar(m.y);
  if (dentro(CUMBRE_MACHU_PICCHU, x, z)) {
    tomar(CIMA_MACHU_PICCHU);
    tomar(alturaRampaRusia(x, z));
  }
  for (const s of t.salientes) if (s.y > mejor && s.y <= techo && sobreSalienteHuayna(s, x, z)) tomar(s.y);
  return mejor;
}

/**
 * Por dónde no se pasa (marco de Machu Picchu): el pico, lo de la ciudadela
 * (la portada y su muro, las chozas, las casas, el templo, los árboles, los
 * andenes de los lados…), el murete de los andenes (por los lados), el de la
 * cumbre (por los lados y por detrás: el lado de la subida queda abierto), la
 * roca de la cima, las barandillas de los dos Portales y los bordes.
 */
export function limiteMachuPicchuLocal(p: { x: number; z: number }, y: number, salidaAbierta = false): { nx: number; nz: number } | null {
  const h = y - SUELO_MACHU_PICCHU;
  let choque: { nx: number; nz: number } | null = null;
  if (h >= -1 && h < HUAYNA.alto) {
    const w = medioLadoHuayna(h);
    choque = fueraDeRedondeado(p, w, w * HUAYNA.redondo) ?? choque;
  }
  if (h < ALTO_CIUDADELA) choque = fueraDeObstaculos(OBSTACULOS_MACHU_PICCHU, p, h) ?? choque;
  const murete = (r: Rectangulo, alto: number, mide: number, porDetras: boolean) => {
    if (y < alto - 0.3 || y > alto + mide || !dentro(r, p.x, p.z, 1)) return;
    if (p.x < r.x0 + RADIO_CUERPO) [p.x, choque] = [r.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
    if (p.x > r.x1 - RADIO_CUERPO) [p.x, choque] = [r.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
    if (porDetras && p.z > r.z1 - RADIO_CUERPO) [p.z, choque] = [r.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  };
  for (const m of ANDENES_MACHU_PICCHU) murete(m.rect, m.y, MURETE_MACHU_PICCHU.anden, false);
  murete(CUMBRE_MACHU_PICCHU, CIMA_MACHU_PICCHU, MURETE_MACHU_PICCHU.cumbre, true);
  if (y >= CIMA_MACHU_PICCHU - 0.3 && y < CIMA_MACHU_PICCHU + ROCA_CIMA.alto) {
    const R = ROCA_CIMA;
    choque = fueraDeRectangulo(p, { x0: R.x - R.medio, x1: R.x + R.medio, z0: R.z - R.medio, z1: R.z + R.medio }) ?? choque;
  }
  // Las barandillas y zapatas de los dos Portales.
  const portales: [(x: number, z: number) => { x: number; z: number }, (x: number, z: number) => { x: number; z: number }, number, number][] = [
    [aMarcoDeRusia, deMarcoDeRusia, CUMBRE_SOBRE_MADRID, 1],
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
  const b = BORDES_MACHU_PICCHU;
  if (p.x < b.x0 + RADIO_CUERPO) [p.x, choque] = [b.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
  if (p.x > b.x1 - RADIO_CUERPO) [p.x, choque] = [b.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
  if (p.z < b.z0 + RADIO_CUERPO) [p.z, choque] = [b.z0 + RADIO_CUERPO, { nx: 0, nz: -1 }];
  if (p.z > b.z1 - RADIO_CUERPO) [p.z, choque] = [b.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  return choque;
}

/* ---------- En el mundo ---------- */

/** Lo que se pisa en Machu Picchu (o −∞ fuera). */
export function alturaSueloMachuPicchu(t: Huayna, x: number, z: number, techo: number): number {
  if (!enMachuPicchu(x, z)) return -Infinity;
  const l = aLocalMachuPicchu(x, z);
  return alturaSueloMachuPicchuLocal(t, l.x, l.z, techo);
}

/** El límite de Machu Picchu en el mundo. */
export const limiteMachuPicchu: Limite = (p, y, abiertos) => {
  const l = aLocalMachuPicchu(p.x, p.z);
  const choque = limiteMachuPicchuLocal(l, y, abiertos?.machupicchu);
  if (!choque) return null;
  const v = aMundoMachuPicchu(l.x, l.z);
  p.x = v.x;
  p.z = v.z;
  return choque;
};

/* ---------- Fragmentos ---------- */

/** Un fragmento por tercio, flotando sobre un saliente (ids 140, 141, 142), en el marco de Machu Picchu. */
export function generarFragmentosHuayna(semilla: number, t: Huayna, fragmentosPorTramo: number): { id: number; x: number; y: number; z: number }[] {
  const azar = crearAzar(derivarSemilla(semilla, 1000 + t.indice));
  const alto = t.rellano - t.base;
  const fragmentos: { id: number; x: number; y: number; z: number }[] = [];
  for (let i = 0; i < fragmentosPorTramo; i++) {
    const desde = t.base + (alto * i) / fragmentosPorTramo;
    const hasta = t.base + (alto * (i + 1)) / fragmentosPorTramo;
    const candidatos = t.salientes.filter((s) => s.y > desde + 5 && s.y < hasta && s.tipo !== 'descansillo');
    if (candidatos.length === 0) continue;
    const s = candidatos[Math.floor(azar() * candidatos.length)]!;
    fragmentos.push({ id: t.indice * 10 + i, x: s.u, y: s.y + 1.2, z: zCaraSalienteHuayna(s) - s.fondo + Math.min(1.2, s.fondo / 2) });
  }
  return fragmentos;
}
