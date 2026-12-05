/*
 * EL CAIRO, el tramo 10 (1980-2200 m), y la subida de la GRAN PIRÁMIDE
 * (decisión 079; Gabi eligió: «la Gran Pirámide», «camellos, como el 2D» y
 * «calima del desierto»). LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Se llega por el Portal de lo alto del andamio del Coliseo y se sale por
 * otro igual (el de Madrid, girado de cara a la pirámide) en el desierto de
 * Guiza, delante de la cara sur, con la Esfinge a un lado. El suelo de El
 * Cairo está a 1980 m, lo alto del Coliseo: el contador no salta.
 *
 * LA GRAN PIRÁMIDE, a escala de juego (220 m, 1,6 veces la de verdad) y con
 * su pendiente de verdad (51,8°): 378 m de lado abajo. Le falta la punta,
 * como a la de verdad: arriba queda la CÚSPIDE, un cuadrado llano de 32 m
 * (con una losa que vuela un poco por delante). Se sube por su CARA SUR, que
 * se mete al subir, por salientes de piedra en zigzag (subidaCara.ts, como
 * The Shard), en cuatro trozos separados por tres TERRAZAS (franjas de 4 m
 * delante de la cara, a 55, 110 y 165 m). En la cúspide, a un lado, el PORTAL
 * HACIA TOKIO (el de Madrid, 1100 m más alto).
 *
 * El Cairo está lejos de todo lo demás (CENTRO_EL_CAIRO). Marco propio con el
 * origen en el medio de la pirámide: X de lado, Z hacia el norte.
 */
import { CONFIG } from '../config.ts';
import { crearAzar, derivarSemilla, type Azar } from './azar.ts';
import { SUELO_EL_CAIRO, aLocalElCairo, aMundoElCairo, enElCairo } from './elCairoMarco.ts';
import type { Limite } from './ladera.ts';
import { CIMA_PUERTA, PORTAL, RAMPA, alturaRampaPortal, barandillaPortal } from './puerta.ts';
import { trozoEnCara, type SalienteCara } from './subidaCara.ts';
import { paradaEnPlanta, type Losa } from './techos.ts';
import { fueraDeRectangulo, type Rectangulo } from './valencia.ts';
import { cajaDeEsquinas, fueraDeObstaculos, sueloObstaculos, type Obstaculos } from './obstaculos.ts';

/** El tramo de El Cairo es el décimo (índice 9). */
export const INDICE_EL_CAIRO = 9;
// Dónde está El Cairo (su centro, su suelo y su marco): en elCairoMarco.ts, sin dependencias.
export { CENTRO_EL_CAIRO, SUELO_EL_CAIRO, aLocalElCairo, aMundoElCairo, enElCairo } from './elCairoMarco.ts';

const RADIO_CUERPO = CONFIG.escalador.radio;

/* ---------- La forma de la pirámide ---------- */

/**
 * La pirámide (m): el medio lado arriba (en la cúspide), lo alto, la
 * pendiente (lo que sube por cada metro que se mete: la tangente de 51,8°) y
 * las terrazas.
 */
export const PIRAMIDE = { arriba: 16, alto: 150, pendiente: 1.2727, terrazas: [37, 75, 112] } as const;
export const BASE_EL_CAIRO = SUELO_EL_CAIRO;
export const CIMA_EL_CAIRO = SUELO_EL_CAIRO + PIRAMIDE.alto;

/** Medio lado de la pirámide (m) a `h` m del suelo: 189 abajo y 16 en la cúspide. */
export function medioLadoPiramide(h: number): number {
  return PIRAMIDE.arriba + (PIRAMIDE.alto - Math.min(Math.max(h, 0), PIRAMIDE.alto)) / PIRAMIDE.pendiente;
}

/** La cara sur a la altura `y` (m del juego): su z (se mete al subir) y de dónde a dónde llega en x. */
export function caraPiramide(y: number): { z: number; x0: number; x1: number } {
  const w = medioLadoPiramide(y - SUELO_EL_CAIRO);
  return { z: -w, x0: -w, x1: w };
}

/** Por dónde va el medio del zigzag (el centro de la cara) y cuánto se aparta. */
export function centroZigzagPiramide(_y: number): { u: number; ancho: number } {
  return { u: 0, ancho: 7 };
}

/* ---------- Las terrazas y la cúspide ---------- */

/** Lo que salen las terrazas por delante de la cara (m). */
export const SOBRE_LA_CARA = 4;

export interface Terraza {
  y: number;
  rect: Rectangulo;
}

/** Las tres terrazas: una franja delante de la cara sur, de lado a lado (menos las esquinas). */
export const TERRAZAS: readonly Terraza[] = PIRAMIDE.terrazas.map((h) => {
  const w = medioLadoPiramide(h);
  return { y: SUELO_EL_CAIRO + h, rect: { x0: -w + 2, x1: w - 2, z0: -w - SOBRE_LA_CARA, z1: -w } };
});

/** La cúspide (150 m; decisión 097): el cuadrado de arriba, con una losa que vuela 3 m por delante (por donde se llega) y 2 por los lados. */
export const CUSPIDE: Rectangulo = { x0: -PIRAMIDE.arriba - 2, x1: PIRAMIDE.arriba + 2, z0: -PIRAMIDE.arriba - 3, z1: PIRAMIDE.arriba + 2 };

/** Donde se para al subir, de abajo arriba: las tres terrazas y la cúspide. */
export const PARADAS_EL_CAIRO: readonly number[] = [...TERRAZAS.map((t) => t.y), CIMA_EL_CAIRO];

/** Dónde pisar en una parada (z en el eje): en una terraza, cerca de la cara (lejos de los camellos, que van por el medio); en la cúspide, justo detrás del borde. */
export function puntoEnParada(y: number): number {
  if (y >= CIMA_EL_CAIRO - 0.01) return CUSPIDE.z0 + 2.5;
  return -medioLadoPiramide(y - SUELO_EL_CAIRO) - 0.6;
}

/**
 * El Portal hacia Tokio, en la cúspide: a un lado (+x), con la rampa de sur a
 * norte (como en Madrid), que empieza 6 m dentro desde el borde de la subida.
 */
export const PORTAL_TOKIO = { x: 7, z: CUSPIDE.z0 + 6 + PORTAL.rampa.largo + PORTAL.grueso / 2 } as const;

/** Lo que se sube la cúspide respecto a la azotea de Madrid (para usar las reglas de su Portal). */
const CUSPIDE_SOBRE_MADRID = CIMA_EL_CAIRO - CIMA_PUERTA;

function dentro(r: Rectangulo, x: number, z: number, margen = 0): boolean {
  return x >= r.x0 - margen && x <= r.x1 + margen && z >= r.z0 - margen && z <= r.z1 + margen;
}

/** Del marco de El Cairo (en la cúspide) al del Portal de Madrid: solo se desplaza. */
export function aMarcoDeTokio(x: number, z: number): { x: number; z: number } {
  return { x: x - PORTAL_TOKIO.x + PORTAL.x, z: z - PORTAL_TOKIO.z + PORTAL.z };
}
function deMarcoDeTokio(x: number, z: number): { x: number; z: number } {
  return { x: x + PORTAL_TOKIO.x - PORTAL.x, z: z + PORTAL_TOKIO.z - PORTAL.z };
}

/** Lo alto de la rampa o la pasarela del Portal hacia Tokio en (x, z) (o −∞). */
export function alturaRampaTokio(x: number, z: number): number {
  const m = aMarcoDeTokio(x, z);
  return alturaRampaPortal(m.x, m.z) + CUSPIDE_SOBRE_MADRID;
}

/* ---------- El Portal de llegada, la Esfinge y el desierto ---------- */

/** El Portal de llegada: el de Madrid, en el desierto de delante de la cara sur y girado media vuelta, de cara a ella. */
export const PORTAL_LLEGADA_EL_CAIRO = { x: 0, z: -300 } as const;
const LLEGADA_SOBRE_MADRID = SUELO_EL_CAIRO - CIMA_PUERTA;

/** De El Cairo (marco local) al marco del Portal de Madrid: media vuelta alrededor del anillo. */
function aMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL.x - (x - PORTAL_LLEGADA_EL_CAIRO.x), z: PORTAL.z - (z - PORTAL_LLEGADA_EL_CAIRO.z) };
}
function deMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL_LLEGADA_EL_CAIRO.x - (x - PORTAL.x), z: PORTAL_LLEGADA_EL_CAIRO.z - (z - PORTAL.z) };
}

/** Dónde se aparece al llegar: al pie de la rampa del Portal de llegada, mirando a la pirámide (+z), con el Portal a la espalda. */
export function llegadaPortalElCairo(): { x: number; y: number; z: number; orientacion: number } {
  const p = deMarcoDeLlegada(PORTAL.x, RAMPA.z0 - 1.5);
  return { x: p.x, y: SUELO_EL_CAIRO, z: p.z, orientacion: 0 };
}

/**
 * La ESFINGE, al este (−x) de la llegada, mirando al este como la de verdad
 * (algo más grande): el cuerpo de león tumbado (que no se atraviesa) y la
 * cabeza, más alta, en su extremo.
 */
export const ESFINGE = { x0: -165, x1: -95, z0: -345, z1: -327, alto: 12, cabeza: 22 } as const;
export const CZ_ESFINGE = (ESFINGE.z0 + ESFINGE.z1) / 2;
/**
 * Sus dos patas delanteras, estiradas hacia el este: no se atraviesan (por
 * encima se anda; se sube con el doble salto). Entre ellas queda un pasillo
 * con la estela en medio, y se puede entrar andando hasta el pecho (decisión
 * 111: ahí puede esconderse una pieza del Sello).
 */
export const PATAS_ESFINGE: readonly (Rectangulo & { alto: number })[] = [-4.2, 4.2].map((dz) => ({ x0: ESFINGE.x0 - 17, x1: ESFINGE.x0 + 12, z0: CZ_ESFINGE + dz - 1.4, z1: CZ_ESFINGE + dz + 1.4, alto: 3.6 }));
/** La estela de piedra entre las patas: deja 2,1 m a cada lado para pasar. */
export const ESTELA_ESFINGE = { x0: ESFINGE.x0 - 8, x1: ESFINGE.x0 - 7, z0: CZ_ESFINGE - 0.7, z1: CZ_ESFINGE + 0.7, alto: 4.5 } as const;

/** Hasta dónde se puede andar (m): el desierto alrededor de la pirámide. */
export const BORDES_EL_CAIRO: Rectangulo = { x0: -260, x1: 260, z0: -430, z1: 260 };

/* ---------- Lo que hay junto al Portal de llegada (decisión 083): se dibuja aquí mismo y choca ---------- */

/** Las palmeras y los puestos de los vendedores (su centro). */
export const PALMERAS_EL_CAIRO: readonly (readonly [number, number])[] = [[-60, PORTAL_LLEGADA_EL_CAIRO.z - 40], [-75, PORTAL_LLEGADA_EL_CAIRO.z - 15], [60, PORTAL_LLEGADA_EL_CAIRO.z - 45], [80, PORTAL_LLEGADA_EL_CAIRO.z - 20], [120, PORTAL_LLEGADA_EL_CAIRO.z + 30], [-130, PORTAL_LLEGADA_EL_CAIRO.z + 40], [200, PORTAL_LLEGADA_EL_CAIRO.z - 80], [-210, PORTAL_LLEGADA_EL_CAIRO.z - 70]];
export const PUESTOS_EL_CAIRO: readonly (readonly [number, number])[] = [[-40, PORTAL_LLEGADA_EL_CAIRO.z + 10], [-28, PORTAL_LLEGADA_EL_CAIRO.z + 10], [34, PORTAL_LLEGADA_EL_CAIRO.z + 6], [46, PORTAL_LLEGADA_EL_CAIRO.z + 6]];

/** Todo lo que choca junto a la llegada: el tronco de las palmeras y, en cada puesto, la mesa (se puede subir), los postes y la alfombra colgada. */
export const OBSTACULOS_EL_CAIRO: Obstaculos = {
  cajas: PUESTOS_EL_CAIRO.flatMap(([x, z]) => [cajaDeEsquinas(x - 2, x + 2, z - 1.4, z + 1.4, 0.95, { pisable: true }), cajaDeEsquinas(x - 2, x + 2, z + 2.02, z + 2.13, 2.8, { y0: 0.6 })]),
  postes: [
    ...PALMERAS_EL_CAIRO.map(([x, z]) => ({ x, z, r: 0.32, y1: 11 })),
    ...PUESTOS_EL_CAIRO.flatMap(([x, z]) => ([[-2.5, -2], [2.5, -2], [-2.5, 2], [2.5, 2]] as const).map(([dx, dz]) => ({ x: x + dx, z: z + dz, r: 0.06, y1: 3 }))),
  ],
};

/* ---------- La subida ---------- */

export type SalientePiramide = SalienteCara;

export interface Piramide {
  indice: number;
  base: number;
  /** La cúspide (m): el «rellano» de este tramo. */
  rellano: number;
  salientes: SalientePiramide[];
}

/** La cara (z) a la altura de un saliente: sale hacia −z desde ahí. */
export function zCaraSalientePiramide(s: SalientePiramide): number {
  return caraPiramide(s.y).z;
}

/** Lo grueso de las terrazas y de la losa de la cúspide (m), como se dibujan: no se atraviesan desde abajo (decisión 088). */
export const GROSOR_TERRAZA = 0.8;
export const GROSOR_CUSPIDE = 1;
/** Las paradas con su grosor (decisión 088): las tres terrazas y la cúspide. Marco de El Cairo. */
export const PARADAS_PIRAMIDE: readonly Losa[] = [...TERRAZAS.map((t) => paradaEnPlanta(t.rect, t.y, GROSOR_TERRAZA)), paradaEnPlanta(CUSPIDE, CIMA_EL_CAIRO, GROSOR_CUSPIDE)];

/** La subida para una semilla (la misma para todos los de una sala): los cuatro trozos. */
export function generarPiramide(semilla: number): Piramide {
  const azar: Azar = crearAzar(derivarSemilla(semilla, INDICE_EL_CAIRO));
  const paradas = [BASE_EL_CAIRO, ...PARADAS_EL_CAIRO];
  const salientes: SalientePiramide[] = [];
  const borde = (y: number) => {
    const p = PARADAS_PIRAMIDE.find((q) => Math.abs(q.y - y) < 1e-6);
    return p && { borde: p.z0, grosor: p.grosor };
  };
  for (let i = 0; i < paradas.length - 1; i++) salientes.push(...trozoEnCara(azar, paradas[i]!, paradas[i + 1]!, caraPiramide, centroZigzagPiramide, borde(paradas[i + 1]!)));
  return { indice: INDICE_EL_CAIRO, base: BASE_EL_CAIRO, rellano: CIMA_EL_CAIRO, salientes };
}

/** ¿(x, z) cae encima del saliente? (marco de El Cairo) */
export function sobreSalientePiramide(s: SalientePiramide, x: number, z: number, margen = 0): boolean {
  const zc = zCaraSalientePiramide(s);
  return Math.abs(x - s.u) <= s.ancho / 2 + margen && z <= zc + margen && z >= zc - s.fondo - margen;
}

/**
 * Lo más alto que se pisa debajo de (x, z) sin pasar de `techo` (marco de El
 * Cairo): el desierto, la rampa del Portal de llegada, el lomo y las patas de la Esfinge,
 * las terrazas, la cúspide con la rampa del Portal hacia Tokio y los
 * salientes. Todo lo de la pirámide se atraviesa desde abajo.
 */
export function alturaSueloElCairoLocal(t: Piramide, x: number, z: number, techo: number): number {
  let mejor = techo >= SUELO_EL_CAIRO ? SUELO_EL_CAIRO : -Infinity;
  const tomar = (y: number) => {
    if (y <= techo && y > mejor) mejor = y;
  };
  const ml = aMarcoDeLlegada(x, z);
  tomar(alturaRampaPortal(ml.x, ml.z) + LLEGADA_SOBRE_MADRID);
  if (dentro(ESFINGE, x, z)) tomar(SUELO_EL_CAIRO + ESFINGE.alto);
  // Encima de la mesa de un puesto (decisión 083).
  const mesa = sueloObstaculos(OBSTACULOS_EL_CAIRO, x, z, techo - SUELO_EL_CAIRO);
  if (mesa > -Infinity) tomar(SUELO_EL_CAIRO + mesa);
  for (const pata of PATAS_ESFINGE) if (dentro(pata, x, z)) tomar(SUELO_EL_CAIRO + pata.alto);
  if (dentro(ESTELA_ESFINGE, x, z)) tomar(SUELO_EL_CAIRO + ESTELA_ESFINGE.alto);
  for (const tz of TERRAZAS) if (dentro(tz.rect, x, z)) tomar(tz.y);
  if (dentro(CUSPIDE, x, z)) {
    tomar(CIMA_EL_CAIRO);
    tomar(alturaRampaTokio(x, z));
  }
  for (const s of t.salientes) if (sobreSalientePiramide(s, x, z)) tomar(s.y);
  return mejor;
}

/**
 * Por dónde no se pasa (marco de El Cairo): la pirámide a cada altura (un
 * cuadrado que se estrecha al subir), la Esfinge, el pretil de la cúspide (por
 * los lados y por detrás: el sur, el de la subida, queda abierto), las
 * barandillas de los dos Portales y los bordes del desierto.
 */
export function limiteElCairoLocal(p: { x: number; z: number }, y: number, salidaAbierta = false): { nx: number; nz: number } | null {
  const h = y - SUELO_EL_CAIRO;
  let choque: { nx: number; nz: number } | null = null;
  if (h >= -1 && h < PIRAMIDE.alto) {
    const w = medioLadoPiramide(Math.max(h, 0));
    choque = fueraDeRectangulo(p, { x0: -w, x1: w, z0: -w, z1: w }) ?? choque;
  }
  // Las palmeras y los puestos (decisión 083).
  if (h < 8) choque = fueraDeObstaculos(OBSTACULOS_EL_CAIRO, p, h) ?? choque;
  if (h >= -1 && h < ESFINGE.alto - CONFIG.escalador.escalon) choque = fueraDeRectangulo(p, ESFINGE) ?? choque;
  for (const pata of PATAS_ESFINGE) if (h >= -1 && h < pata.alto - CONFIG.escalador.escalon) choque = fueraDeRectangulo(p, pata) ?? choque;
  if (h >= -1 && h < ESTELA_ESFINGE.alto - CONFIG.escalador.escalon) choque = fueraDeRectangulo(p, ESTELA_ESFINGE) ?? choque;
  // El pretil de la cúspide.
  const C = CUSPIDE;
  if (y >= CIMA_EL_CAIRO - 0.3 && y <= CIMA_EL_CAIRO + 1.1 && dentro(C, p.x, p.z, 1)) {
    if (p.x < C.x0 + RADIO_CUERPO) [p.x, choque] = [C.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
    if (p.x > C.x1 - RADIO_CUERPO) [p.x, choque] = [C.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
    if (p.z > C.z1 - RADIO_CUERPO) [p.z, choque] = [C.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  }
  // Las barandillas y zapatas de los dos Portales.
  const portales: [(x: number, z: number) => { x: number; z: number }, (x: number, z: number) => { x: number; z: number }, number, number][] = [
    [aMarcoDeTokio, deMarcoDeTokio, CUSPIDE_SOBRE_MADRID, 1],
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
  const b = BORDES_EL_CAIRO;
  if (p.x < b.x0 + RADIO_CUERPO) [p.x, choque] = [b.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
  if (p.x > b.x1 - RADIO_CUERPO) [p.x, choque] = [b.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
  if (p.z < b.z0 + RADIO_CUERPO) [p.z, choque] = [b.z0 + RADIO_CUERPO, { nx: 0, nz: -1 }];
  if (p.z > b.z1 - RADIO_CUERPO) [p.z, choque] = [b.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  return choque;
}

/* ---------- En el mundo ---------- */

/** Lo que se pisa en El Cairo (o −∞ fuera). */
export function alturaSueloElCairo(t: Piramide, x: number, z: number, techo: number): number {
  if (!enElCairo(x, z)) return -Infinity;
  const l = aLocalElCairo(x, z);
  return alturaSueloElCairoLocal(t, l.x, l.z, techo);
}

/** El límite de El Cairo en el mundo. */
export const limiteElCairo: Limite = (p, y, abiertos) => {
  const l = aLocalElCairo(p.x, p.z);
  const choque = limiteElCairoLocal(l, y, abiertos?.elCairo);
  if (!choque) return null;
  const v = aMundoElCairo(l.x, l.z);
  p.x = v.x;
  p.z = v.z;
  return choque;
};

/* ---------- Fragmentos ---------- */

/** Un fragmento por tercio, flotando sobre un saliente (ids 90, 91, 92), en el marco de El Cairo. */
export function generarFragmentosPiramide(semilla: number, t: Piramide, fragmentosPorTramo: number): { id: number; x: number; y: number; z: number }[] {
  const azar = crearAzar(derivarSemilla(semilla, 1000 + t.indice));
  const alto = t.rellano - t.base;
  const fragmentos: { id: number; x: number; y: number; z: number }[] = [];
  for (let i = 0; i < fragmentosPorTramo; i++) {
    const desde = t.base + (alto * i) / fragmentosPorTramo;
    const hasta = t.base + (alto * (i + 1)) / fragmentosPorTramo;
    const candidatos = t.salientes.filter((s) => s.y > desde + 5 && s.y < hasta && s.tipo !== 'descansillo');
    if (candidatos.length === 0) continue;
    const s = candidatos[Math.floor(azar() * candidatos.length)]!;
    // Sobre la parte de fuera del saliente: la cara se mete tanto que salen casi 5 m, y se pisan por fuera (pegado a la cara no se cogía).
    fragmentos.push({ id: t.indice * 10 + i, x: s.u, y: s.y + 1.2, z: zCaraSalientePiramide(s) - s.fondo + Math.min(1.2, s.fondo / 2) });
  }
  return fragmentos;
}
