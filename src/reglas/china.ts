/*
 * CHINA y la subida de la GRAN MURALLA (decisión 151): la pantalla 18, la
 * noche de la Fiesta de los Faroles. LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Se llega por el Portal al PUEBLO que está al pie de la montaña (el arco de
 * madera de la entrada, el estanque con su puente de piedra, el pabellón, la
 * Torre del Tambor, las mesas de té, los bambúes), y se sube por la cara de
 * −z, en zigzag:
 *
 *   0-38 m    la ROCA de la montaña;
 *   38-76 m   la PUERTA fortificada, con un baluarte a cada lado;
 *   76-114 m  la MURALLA empinada, de ladrillo gris;
 *   114-150 m la TORRE DE VIGÍA más alta.
 *
 * Cada parte está 5 m más metida que la de abajo: lo alto de cada una es un
 * ADARVE con sus almenas, donde se descansa. Arriba, la almenara (el fuego con
 * el que se avisaban de torre en torre), el pabellón y el PORTAL HACIA LA
 * INDIA (el de Madrid, 1950 m más alto).
 *
 * Todo lo macizo son cajas y postes (reglas/obstaculos.ts), y el dibujo
 * (mundo/china.ts) sale de estas mismas medidas: lo que se ve es lo que
 * choca (decisión 126).
 *
 * Marco de China: el origen, bajo la torre; se sube por −z; h = 0 el suelo (2760 m).
 */
import { CONFIG } from '../config.ts';
import { crearAzar, derivarSemilla, type Azar } from './azar.ts';
import type { Limite } from './ladera.ts';
import { SUELO_CHINA, aLocalChina, aMundoChina, enChina } from './chinaMarco.ts';
import { cajaDeEsquinas, fueraDeObstaculos, grosorObstaculos, sueloObstaculos, type Caja, type Obstaculos, type Poste } from './obstaculos.ts';
import { CIMA_PUERTA, PORTAL, RAMPA, alturaRampaPortal, barandillaPortal } from './puerta.ts';
import { trozoEnCara, type SalienteCara } from './subidaCara.ts';
import { paradaEnPlanta, type Losa } from './techos.ts';
import { GROSOR_MAX } from './torre.ts';
import type { Rectangulo } from './valencia.ts';

/** El tramo de China es el decimoctavo (índice 17). */
export const INDICE_CHINA = 17;
export { CENTRO_CHINA, SUELO_CHINA, aLocalChina, aMundoChina, enChina } from './chinaMarco.ts';

const RADIO_CUERPO = CONFIG.escalador.radio;

/* ---------- La Muralla: sus cuatro partes ---------- */

export interface ParteMuralla {
  /** Desde qué altura y hasta cuál (m sobre el suelo). */
  h0: number;
  h1: number;
  /** Medio ancho (m) y dónde está su cara de delante (z). */
  w: number;
  z: number;
}

/** La roca, la puerta fortificada, la muralla empinada y la torre de vigía, de abajo arriba. */
export const PARTES_MURALLA: readonly ParteMuralla[] = [
  { h0: 0, h1: 38, w: 48, z: -39.5 },
  { h0: 38, h1: 76, w: 38, z: -34.5 },
  { h0: 76, h1: 114, w: 30, z: -29.5 },
  { h0: 114, h1: 150, w: 24, z: -24.5 },
];
/** Hasta dónde llega todo por detrás (z). */
export const FONDO_MURALLA = 20;
export const ALTO_MURALLA = 150;
export const BASE_CHINA = SUELO_CHINA;
export const CIMA_CHINA = SUELO_CHINA + ALTO_MURALLA;

/** La parte a la altura `h` (m sobre el suelo); por encima de todo, la de arriba. */
export function parteMurallaEn(h: number): ParteMuralla {
  return PARTES_MURALLA.find((p) => h < p.h1) ?? PARTES_MURALLA[PARTES_MURALLA.length - 1]!;
}

/** Dónde está la cara (z) por la que se sube a la altura `y` (m del juego). */
export function caraMuralla(y: number): { z: number } {
  return { z: parteMurallaEn(y - SUELO_CHINA).z };
}

/** Por dónde va el medio del zigzag y cuánto se aparta. */
export const centroZigzagMuralla = (): { u: number; ancho: number } => ({ u: 0, ancho: 6.5 });

/* ---------- Los adarves (los descansos) y la cumbre ---------- */

const loAlto = (p: ParteMuralla): Rectangulo => ({ x0: -p.w, x1: p.w, z0: p.z, z1: FONDO_MURALLA });
export const ADARVES_CHINA: readonly { y: number; rect: Rectangulo }[] = PARTES_MURALLA.slice(0, -1).map((p) => ({ y: SUELO_CHINA + p.h1, rect: loAlto(p) }));
export const CUMBRE_CHINA: Rectangulo = loAlto(PARTES_MURALLA[PARTES_MURALLA.length - 1]!);
/** Lo hondo que es lo que se ve de un adarve (m), hasta la cara de la parte de encima. */
export const FONDO_ADARVE = 5;
/** Lo grueso de la losa de los adarves y de la cumbre (m); debajo, todo es macizo. */
const GROSOR_ADARVE = 1.2;

/** Donde se para al subir, de abajo arriba: los tres adarves y la cumbre. */
export const PARADAS_CHINA: readonly number[] = [...ADARVES_CHINA.map((t) => t.y), CIMA_CHINA];
/** Las paradas con su grosor (decisión 088). Marco de China. */
export const PARADAS_MURALLA: readonly Losa[] = [...ADARVES_CHINA.map((t) => paradaEnPlanta(t.rect, t.y, GROSOR_ADARVE)), paradaEnPlanta(CUMBRE_CHINA, CIMA_CHINA, GROSOR_ADARVE)];

/** Dónde pisar en una parada (z en el eje): a 2,5 m del borde, a medio camino de la pared siguiente. */
export function puntoEnParada(y: number): number {
  const t = ADARVES_CHINA.find((q) => Math.abs(q.y - y) < 1e-6);
  return (t ? t.rect.z0 : CUMBRE_CHINA.z0) + FONDO_ADARVE / 2;
}

/**
 * Las ALMENAS: un murete en el borde de cada adarve y de la cumbre, con sus
 * dientes encima. Por delante, solo a los lados (`desde`: por el medio se sube).
 */
export const ALMENAS = { grueso: 0.5, murete: 1, alto: 1.8, ancho: 1.4, paso: 2.4, desde: 13.5 } as const;

/** Un trozo de murete: de (x0, z0) a (x1, z1) en planta y la altura del suelo del que sale. */
interface Murete {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  h: number;
}
/** Los muretes de una parte: los dos trozos de delante, los de los lados y, en la cumbre, el de detrás. */
export const MURETES: readonly Murete[] = PARTES_MURALLA.flatMap((p, i) => {
  const g = ALMENAS.grueso;
  const h = p.h1;
  const m: Murete[] = [];
  for (const s of [-1, 1]) {
    const [a, b] = [s * ALMENAS.desde, s * p.w];
    m.push({ x0: Math.min(a, b), x1: Math.max(a, b), z0: p.z, z1: p.z + g, h });
    m.push({ x0: s > 0 ? p.w - g : -p.w, x1: s > 0 ? p.w : -p.w + g, z0: p.z + g, z1: FONDO_MURALLA, h });
  }
  if (i === PARTES_MURALLA.length - 1) m.push({ x0: -p.w + g, x1: p.w - g, z0: FONDO_MURALLA - g, z1: FONDO_MURALLA, h });
  return m;
});
/** Los dientes de un murete: sus rectángulos en planta, repartidos a lo largo. */
export function dientes(m: Murete): Rectangulo[] {
  const alLargo = m.x1 - m.x0 > m.z1 - m.z0;
  const largo = alLargo ? m.x1 - m.x0 : m.z1 - m.z0;
  const n = Math.max(Math.floor(largo / ALMENAS.paso), 1);
  return Array.from({ length: n }, (_, k) => {
    const c = ((k + 0.5) * largo) / n;
    const [a, b] = [c - ALMENAS.ancho / 2, c + ALMENAS.ancho / 2];
    return alLargo ? { x0: m.x0 + a, x1: m.x0 + b, z0: m.z0, z1: m.z1 } : { x0: m.x0, x1: m.x1, z0: m.z0 + a, z1: m.z0 + b };
  });
}

/** Los dos BALUARTES de la Puerta, en su adarve: una torre cuadrada a cada lado (x, en +x), delante de la cara, y hasta dónde llegan. */
export const BALUARTE = { x0: 20, x1: 31, z0: -36.4, h0: 38, h1: 60, almenas: 1.6 } as const;

/** La ALMENARA de la cumbre: el pedestal redondo con su fuego. */
export const ALMENARA = { x: -15, z: -13, r: 1.5, alto: 1.7 } as const;
/**
 * Un tejado que choca. «Pisable»: saltando debajo se da con la cabeza, no te
 * aparta de golpe (087). En capas, porque la cabeza solo mira lo que mide
 * como mucho `GROSOR_MAX`.
 */
function tejado(x0: number, x1: number, z0: number, z1: number, abajo: number, arriba: number): Caja[] {
  const capas = Math.ceil((arriba - abajo) / GROSOR_MAX);
  const g = (arriba - abajo) / capas;
  return Array.from({ length: capas }, (_, k) => cajaDeEsquinas(x0, x1, z0, z1, k === capas - 1 ? arriba : abajo + g * (k + 1), { y0: abajo + g * k, pisable: true }));
}

/** El PABELLÓN de la cumbre, al fondo a la derecha: medio lado, sus cuatro columnas y su tejado (desde y hasta dónde). */
export const PABELLON_CUMBRE = { x: -13, z: 8, medio: 3.6, r: 0.3, techo: 4.2, alto: 8.4 } as const;

/** Lo macizo de la subida y de la cumbre, con las alturas sobre el suelo de China. */
export const MACIZO_MURALLA: Obstaculos = (() => {
  const cajas: Caja[] = PARTES_MURALLA.map((p) => cajaDeEsquinas(-p.w, p.w, p.z, FONDO_MURALLA, p.h1, { y0: p.h0 }));
  const postes: Poste[] = [];
  for (const m of MURETES) {
    cajas.push(cajaDeEsquinas(m.x0, m.x1, m.z0, m.z1, m.h + ALMENAS.murete, { y0: m.h, pisable: true }));
    for (const d of dientes(m)) cajas.push(cajaDeEsquinas(d.x0, d.x1, d.z0, d.z1, m.h + ALMENAS.alto, { y0: m.h, pisable: true }));
  }
  const B = BALUARTE;
  for (const s of [-1, 1]) cajas.push(cajaDeEsquinas(Math.min(s * B.x0, s * B.x1), Math.max(s * B.x0, s * B.x1), B.z0, PARTES_MURALLA[1]!.z, B.h1 + B.almenas, { y0: B.h0 }));
  const a = ALTO_MURALLA;
  postes.push({ x: ALMENARA.x, z: ALMENARA.z, r: ALMENARA.r, y0: a, y1: a + 4 });
  const P = PABELLON_CUMBRE;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) postes.push({ x: P.x + sx * (P.medio - 0.6), z: P.z + sz * (P.medio - 0.6), r: P.r, y0: a, y1: a + P.techo });
  cajas.push(...tejado(P.x - P.medio, P.x + P.medio, P.z - P.medio, P.z + P.medio, a + P.techo, a + P.alto));
  return { cajas, postes };
})();

/* ---------- Los Portales ---------- */

/** El Portal hacia la India, en la cumbre: a la izquierda según se llega (+x), con la rampa como en Madrid, que empieza 6 m dentro desde el borde de la subida. */
export const PORTAL_INDIA = { x: 5.5, z: CUMBRE_CHINA.z0 + 6 + PORTAL.rampa.largo + PORTAL.grueso / 2 } as const;
/** Lo que se sube la cumbre respecto a la azotea de Madrid (para usar las reglas de su Portal). */
const CUMBRE_SOBRE_MADRID = CIMA_CHINA - CIMA_PUERTA;

function dentro(r: Rectangulo, x: number, z: number, margen = 0): boolean {
  return x >= r.x0 - margen && x <= r.x1 + margen && z >= r.z0 - margen && z <= r.z1 + margen;
}

/** Del marco de China (en la cumbre) al del Portal de Madrid: solo se desplaza. */
export function aMarcoDeIndia(x: number, z: number): { x: number; z: number } {
  return { x: x - PORTAL_INDIA.x + PORTAL.x, z: z - PORTAL_INDIA.z + PORTAL.z };
}
function deMarcoDeIndia(x: number, z: number): { x: number; z: number } {
  return { x: x + PORTAL_INDIA.x - PORTAL.x, z: z + PORTAL_INDIA.z - PORTAL.z };
}

/** Lo alto de la rampa o la pasarela del Portal hacia la India en (x, z) (o −∞). */
export function alturaRampaIndia(x: number, z: number): number {
  const m = aMarcoDeIndia(x, z);
  return alturaRampaPortal(m.x, m.z) + CUMBRE_SOBRE_MADRID;
}

/** El Portal de llegada: el de Madrid, al fondo del pueblo y girado media vuelta, de cara a la Muralla. */
export const PORTAL_LLEGADA_CHINA = { x: 0, z: -196 } as const;
const LLEGADA_SOBRE_MADRID = SUELO_CHINA - CIMA_PUERTA;

/** De China (marco local) al marco del Portal de Madrid: media vuelta alrededor del anillo. */
function aMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL.x - (x - PORTAL_LLEGADA_CHINA.x), z: PORTAL.z - (z - PORTAL_LLEGADA_CHINA.z) };
}
function deMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL_LLEGADA_CHINA.x - (x - PORTAL.x), z: PORTAL_LLEGADA_CHINA.z - (z - PORTAL.z) };
}

/** Dónde se aparece al llegar: al pie de la rampa del Portal de llegada, mirando a la Muralla (+z), con el Portal a la espalda. */
export function llegadaPortalChina(): { x: number; y: number; z: number; orientacion: number } {
  const p = deMarcoDeLlegada(PORTAL.x, RAMPA.z0 - 1.5);
  return { x: p.x, y: SUELO_CHINA, z: p.z, orientacion: 0 };
}

/** Hasta dónde se puede andar (m): el pueblo, entre las casas de los dos lados, y lo alto de la roca hasta el fondo. */
export const BORDES_CHINA: Rectangulo = { x0: -48, x1: 48, z0: -246, z1: FONDO_MURALLA };

/* ---------- El pueblo: se dibuja aquí mismo y choca (decisión 083) ---------- */

/** El PAIFANG, el arco de madera de la entrada: cuatro postes (x) y, por encima de la cabeza, sus vigas y tejados. Se pasa por debajo. */
export const PAIFANG = { z: -160, postes: [-9.5, -4, 4, 9.5], r: 0.42, viga: 5.4, alto: 10.5, medio: 10.6, fondo: 0.9 } as const;
/** El ESTANQUE: su bordillo de piedra (se pasa por encima de un paso) y el agua, que cubre los tobillos. */
export const ESTANQUE_CHINA = { x0: -22, x1: 22, z0: -128, z1: -108, bordillo: 0.5, alto: 0.35, agua: 0.2 } as const;
/** El PUENTE de piedra, por el medio del estanque: escalones que suben, un trozo llano y escalones que bajan, con su pretil. */
export const PUENTE_CHINA = { medio: 2.5, z0: -132.5, z1: -103.5, escalones: 7, huella: 1.1, sube: 0.3, pretil: 0.8, grueso: 0.28 } as const;
/** El PABELLÓN de té, de seis lados, junto al estanque: sus columnas y el tejado, por encima de la cabeza. */
export const PABELLON_CHINA = { x: 33, z: -118, r: 4.6, columnas: 3.8, gordo: 0.24, techo: 3.8, alto: 8 } as const;
/** La TORRE DEL TAMBOR: el cuerpo de ladrillo rojo y, encima, la sala de madera con su tambor y su tejado. */
export const TORRE_TAMBOR = { x0: -38, x1: -27, z0: -97, z1: -86, cuerpo: 7, alto: 15, mete: 1.2 } as const;
/** Los LEONES de piedra (su pedestal y el león): de dos en dos, junto al arco y al pie de la montaña. */
export const LEON = { mx: 0.8, mz: 1.15, alto: 2.7 } as const;
export const LEONES: readonly (readonly [number, number])[] = [[-13, -162], [13, -162], [-10.5, -54], [10.5, -54]];
/** El INCENSARIO de bronce, delante de la montaña. */
export const INCENSARIO = { x: 0, z: -78, r: 1.05, alto: 2.4 } as const;
/** Los puestos de la fiesta (faroles, dulces, juguetes): su centro; el mostrador, hacia el medio de la calle. */
export const PUESTO_CHINA = { mx: 1.1, mz: 1.6, alto: 2.9, mostrador: 1 } as const;
export const PUESTOS_CHINA: readonly (readonly [number, number])[] = [[-33, -178], [-33, -168], [-33, -158], [33, -178], [33, -168]];
/** Las MESAS de té: bajas y cuadradas, con un taburete a cada lado de z. */
export const MESA_TE = { m: 0.55, alto: 0.72, taburete: { lejos: 1, m: 0.22, alto: 0.45 } } as const;
export const MESAS_TE: readonly (readonly [number, number])[] = [[-37, -146], [-31, -142], [-37, -138], [37, -146], [31, -142], [36, -98], [30, -94], [37, -89]];
/** Las matas de BAMBÚ (lo que ocupan las cañas juntas) y hasta dónde llegan. */
export const BAMBU = { r: 0.95, alto: 8.5 } as const;
export const BAMBUES: readonly (readonly [number, number])[] = [[-43, -128], [-43, -114], [43, -132], [43, -106], [-20, -97], [21, -99], [-42, -66], [42, -70], [-26, -62]];
/** Los PINOS retorcidos: el tronco choca; las hojas quedan por encima de la cabeza. */
export const PINO_CHINA = { r: 0.42, desde: 3 } as const;
export const PINOS_CHINA: readonly (readonly [number, number])[] = [[-15, -76], [17, -70], [28, -58], [15, -182], [-17, -186]];
/** Los faroles de piedra y los postes con su farolillo; los bancos, sin respaldo. */
export const FAROLES_CHINA: readonly (readonly [number, number])[] = [[-8, -178], [8, -178], [-9, -146], [9, -146], [-9, -94], [9, -94], [-9, -66], [9, -66]];
export const BANCO_CHINA = { mx: 0.35, mz: 1.1, alto: 0.46 } as const;
export const BANCOS_CHINA: readonly (readonly [number, number])[] = [[19, -150], [-18, -140], [22, -84]];

/** Los escalones del puente, de fuera adentro: cada uno, de z0 a z1 y lo alto que es. El último, el trozo llano. */
export const ESCALONES_PUENTE: readonly { z0: number; z1: number; h: number }[] = Array.from({ length: PUENTE_CHINA.escalones }, (_, k) => ({
  z0: PUENTE_CHINA.z0 + k * PUENTE_CHINA.huella,
  z1: PUENTE_CHINA.z1 - k * PUENTE_CHINA.huella,
  h: (k + 1) * PUENTE_CHINA.sube,
}));

/** Todo lo que choca por el pueblo (en el marco de China, con las alturas sobre el suelo). */
export const OBSTACULOS_CHINA: Obstaculos = (() => {
  const E = ESTANQUE_CHINA;
  const P = PUENTE_CHINA;
  const F = PAIFANG;
  const T = TORRE_TAMBOR;
  const Q = PABELLON_CHINA;
  const M = MESA_TE;
  const S = PUESTO_CHINA;
  const B = BANCO_CHINA;
  const b = E.bordillo;
  const cajas: Caja[] = [
    // El bordillo del estanque, por los cuatro lados.
    cajaDeEsquinas(E.x0, E.x1, E.z0, E.z0 + b, E.alto, { pisable: true }),
    cajaDeEsquinas(E.x0, E.x1, E.z1 - b, E.z1, E.alto, { pisable: true }),
    cajaDeEsquinas(E.x0, E.x0 + b, E.z0, E.z1, E.alto, { pisable: true }),
    cajaDeEsquinas(E.x1 - b, E.x1, E.z0, E.z1, E.alto, { pisable: true }),
    // El puente: los escalones, unos encima de otros, y el pretil, que sube con ellos.
    ...ESCALONES_PUENTE.map((e) => cajaDeEsquinas(-P.medio, P.medio, e.z0, e.z1, e.h, { pisable: true })),
    ...ESCALONES_PUENTE.flatMap((e) => [-1, 1].map((s) => cajaDeEsquinas(Math.min(s * P.medio, s * (P.medio - P.grueso)), Math.max(s * P.medio, s * (P.medio - P.grueso)), e.z0, e.z1, e.h + P.pretil, { pisable: true }))),
    ...tejado(-F.medio, F.medio, F.z - F.fondo, F.z + F.fondo, F.viga, F.alto),
    // El tejado del pabellón de té (seis picos, con dos en ±x).
    ...tejado(Q.x - Q.r, Q.x + Q.r, Q.z - Q.r * 0.87, Q.z + Q.r * 0.87, Q.techo, Q.alto),
    cajaDeEsquinas(T.x0, T.x1, T.z0, T.z1, T.alto),
    ...LEONES.map(([x, z]) => cajaDeEsquinas(x - LEON.mx, x + LEON.mx, z - LEON.mz, z + LEON.mz, LEON.alto, { pisable: true })),
    ...PUESTOS_CHINA.map(([x, z]) => cajaDeEsquinas(x - S.mx, x + S.mx, z - S.mz, z + S.mz, S.alto, { pisable: true })),
    ...MESAS_TE.flatMap(([x, z]) => [
      cajaDeEsquinas(x - M.m, x + M.m, z - M.m, z + M.m, M.alto, { pisable: true }),
      ...[-1, 1].map((s) => cajaDeEsquinas(x - M.taburete.m, x + M.taburete.m, z + s * M.taburete.lejos - M.taburete.m, z + s * M.taburete.lejos + M.taburete.m, M.taburete.alto, { pisable: true })),
    ]),
    ...BANCOS_CHINA.map(([x, z]) => cajaDeEsquinas(x - B.mx, x + B.mx, z - B.mz, z + B.mz, B.alto, { pisable: true })),
  ];
  const postes: Poste[] = [
    ...F.postes.map((x) => ({ x, z: F.z, r: F.r, y1: F.viga })),
    ...Array.from({ length: 6 }, (_, k) => ({ x: Q.x + Math.cos((k * Math.PI) / 3) * Q.columnas, z: Q.z + Math.sin((k * Math.PI) / 3) * Q.columnas, r: Q.gordo, y1: Q.techo })),
    { x: INCENSARIO.x, z: INCENSARIO.z, r: INCENSARIO.r, y1: INCENSARIO.alto },
    ...BAMBUES.map(([x, z]) => ({ x, z, r: BAMBU.r, y1: BAMBU.alto })),
    ...PINOS_CHINA.map(([x, z]) => ({ x, z, r: PINO_CHINA.r, y1: PINO_CHINA.desde })),
    ...FAROLES_CHINA.map(([x, z]) => ({ x, z, r: 0.18, y1: 4.4 })),
  ];
  return { cajas, postes };
})();
/** Por encima de esto (m) ya no hay nada del pueblo. */
const ALTO_PUEBLO = TORRE_TAMBOR.alto + 0.5;

/* ---------- La subida ---------- */

export type SalienteMuralla = SalienteCara;

export interface Muralla {
  indice: number;
  base: number;
  /** La cumbre (m): el «rellano» de este tramo. */
  rellano: number;
  salientes: SalienteMuralla[];
}

/** La cara (z) de la que sale un saliente: hacia −z desde ahí. */
export function zCaraSalienteMuralla(s: SalienteMuralla): number {
  return caraMuralla(s.y).z;
}

/** La subida para una semilla (la misma para todos los de una sala): un trozo hasta cada adarve y el de la cumbre. */
export function generarMuralla(semilla: number): Muralla {
  const azar: Azar = crearAzar(derivarSemilla(semilla, INDICE_CHINA));
  const salientes: SalienteMuralla[] = [];
  PARADAS_MURALLA.forEach((p, i) => {
    const desde = i === 0 ? BASE_CHINA : PARADAS_MURALLA[i - 1]!.y;
    salientes.push(...trozoEnCara(azar, desde, p.y, () => ({ z: PARTES_MURALLA[i]!.z }), centroZigzagMuralla, { borde: p.z0, grosor: p.grosor }));
  });
  return { indice: INDICE_CHINA, base: BASE_CHINA, rellano: CIMA_CHINA, salientes };
}

/** ¿(x, z) cae encima del saliente? (marco de China) */
export function sobreSalienteMuralla(s: SalienteMuralla, x: number, z: number, margen = 0): boolean {
  const zc = zCaraSalienteMuralla(s);
  return Math.abs(x - s.u) <= s.ancho / 2 + margen && z <= zc + margen && z >= zc - s.fondo - margen;
}

/** Lo grueso del adarve, de las almenas, de lo del pueblo o nada, con la cara de arriba en `arriba` en (x, z). */
export function grosorParadaChina(x: number, z: number, arriba: number): number {
  const h = arriba - SUELO_CHINA;
  if (PARTES_MURALLA.some((p) => Math.abs(p.h1 - h) < 1e-6 && Math.abs(x) <= p.w && z >= p.z && z <= FONDO_MURALLA)) return GROSOR_ADARVE;
  return grosorObstaculos(MACIZO_MURALLA, x, z, h) || (h < ALTO_PUEBLO ? grosorObstaculos(OBSTACULOS_CHINA, x, z, h) : 0);
}

/**
 * Lo más alto que se pisa debajo de (x, z) sin pasar de `techo` (marco de
 * China): el suelo, la rampa del Portal de llegada, lo del pueblo (con el
 * puente), los adarves y sus almenas, la cumbre con la rampa del Portal hacia
 * la India y los salientes.
 */
export function alturaSueloChinaLocal(t: Muralla, x: number, z: number, techo: number): number {
  let mejor = techo >= SUELO_CHINA ? SUELO_CHINA : -Infinity;
  const tomar = (y: number) => {
    if (y <= techo && y > mejor) mejor = y;
  };
  const ml = aMarcoDeLlegada(x, z);
  tomar(alturaRampaPortal(ml.x, ml.z) + LLEGADA_SOBRE_MADRID);
  const h = techo - SUELO_CHINA;
  tomar(SUELO_CHINA + sueloObstaculos(OBSTACULOS_CHINA, x, z, h));
  if (z >= PARTES_MURALLA[0]!.z) tomar(SUELO_CHINA + sueloObstaculos(MACIZO_MURALLA, x, z, h));
  for (const q of ADARVES_CHINA) if (dentro(q.rect, x, z)) tomar(q.y);
  if (dentro(CUMBRE_CHINA, x, z)) {
    tomar(CIMA_CHINA);
    tomar(alturaRampaIndia(x, z));
  }
  for (const s of t.salientes) if (s.y > mejor && s.y <= techo && sobreSalienteMuralla(s, x, z)) tomar(s.y);
  return mejor;
}

/**
 * Por dónde no se pasa (marco de China): lo macizo (la roca, los muros, los
 * baluartes, las almenas, la almenara y el pabellón), lo del pueblo, las
 * barandillas de los dos Portales y los bordes.
 */
export function limiteChinaLocal(p: { x: number; z: number }, y: number, salidaAbierta = false): { nx: number; nz: number } | null {
  const h = y - SUELO_CHINA;
  let choque: { nx: number; nz: number } | null = null;
  if (h >= -1 && p.z > PARTES_MURALLA[0]!.z - 1) choque = fueraDeObstaculos(MACIZO_MURALLA, p, h) ?? choque;
  if (h < ALTO_PUEBLO) choque = fueraDeObstaculos(OBSTACULOS_CHINA, p, h) ?? choque;
  // Las barandillas y zapatas de los dos Portales.
  const portales: [(x: number, z: number) => { x: number; z: number }, (x: number, z: number) => { x: number; z: number }, number, number][] = [
    [aMarcoDeIndia, deMarcoDeIndia, CUMBRE_SOBRE_MADRID, 1],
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
  const b = BORDES_CHINA;
  if (p.x < b.x0 + RADIO_CUERPO) [p.x, choque] = [b.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
  if (p.x > b.x1 - RADIO_CUERPO) [p.x, choque] = [b.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
  if (p.z < b.z0 + RADIO_CUERPO) [p.z, choque] = [b.z0 + RADIO_CUERPO, { nx: 0, nz: -1 }];
  if (p.z > b.z1 - RADIO_CUERPO) [p.z, choque] = [b.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  return choque;
}

/* ---------- En el mundo ---------- */

/** Lo que se pisa en China (o −∞ fuera). */
export function alturaSueloChina(t: Muralla, x: number, z: number, techo: number): number {
  if (!enChina(x, z)) return -Infinity;
  const l = aLocalChina(x, z);
  return alturaSueloChinaLocal(t, l.x, l.z, techo);
}

/** El límite de China en el mundo. */
export const limiteChina: Limite = (p, y, abiertos) => {
  const l = aLocalChina(p.x, p.z);
  const choque = limiteChinaLocal(l, y, abiertos?.china);
  if (!choque) return null;
  const v = aMundoChina(l.x, l.z);
  p.x = v.x;
  p.z = v.z;
  return choque;
};

/* ---------- Fragmentos ---------- */

/** Un fragmento por tercio, flotando sobre un saliente (ids 170, 171, 172), en el marco de China. */
export function generarFragmentosMuralla(semilla: number, t: Muralla, fragmentosPorTramo: number): { id: number; x: number; y: number; z: number }[] {
  const azar = crearAzar(derivarSemilla(semilla, 1000 + t.indice));
  const alto = t.rellano - t.base;
  const fragmentos: { id: number; x: number; y: number; z: number }[] = [];
  for (let i = 0; i < fragmentosPorTramo; i++) {
    const desde = t.base + (alto * i) / fragmentosPorTramo;
    const hasta = t.base + (alto * (i + 1)) / fragmentosPorTramo;
    const candidatos = t.salientes.filter((s) => s.y > desde + 5 && s.y < hasta && s.tipo !== 'descansillo');
    if (candidatos.length === 0) continue;
    const s = candidatos[Math.floor(azar() * candidatos.length)]!;
    fragmentos.push({ id: t.indice * 10 + i, x: s.u, y: s.y + 1.2, z: zCaraSalienteMuralla(s) - s.fondo + Math.min(1.2, s.fondo / 2) });
  }
  return fragmentos;
}
