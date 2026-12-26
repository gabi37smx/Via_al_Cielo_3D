/*
 * El tramo 5: MADRID, la PUERTA DE EUROPA (idea I10, decisión 047).
 * LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * De la estación de Valencia se llega en tren (reglas/tren.ts) a una
 * estación en TRINCHERA: las vías van por una zanja de hormigón, por debajo
 * de la plaza. Se baja al andén y se sube por una ESCALERA hasta la plaza;
 * al salir, delante, las dos TORRES de la Puerta de Europa, inclinadas la
 * una hacia la otra a los lados de la Castellana (agrandadas hasta 150 m, decisión
 * 097: las de verdad miden 114), y en medio de la plaza, el OBELISCO dorado en su
 * fuente. Junto a la salida de la escalera, la estatua del OSO Y EL MADROÑO
 * (en Madrid está en la Puerta del Sol: aquí, para que se vea que es Madrid).
 *
 * Se sube por la cara de la torre de la izquierda que mira a la plaza (la
 * subida va en otro archivo); arriba espera el portal al siguiente país
 * (idea I11).
 *
 * El contador sigue la escala del juego: la plaza está a 880 m, lo alto del
 * Palau, así el contador no salta con el tren. El andén queda unos metros
 * por debajo (872 m): se sube andando por la escalera.
 *
 * Madrid está lejos de la montaña y de Valencia (CENTRO_MADRID). Todo se mide
 * en un marco propio con el origen en el medio de la Castellana, entre los
 * pies de las torres: X de lado (hacia las torres), Z hacia el norte (de la
 * estación a las torres).
 */
import { enLondres } from './londresMarco.ts';
import { enNuevaYork } from './nuevaYorkMarco.ts';
import { enRoma } from './romaMarco.ts';
import { enElCairo } from './elCairoMarco.ts';
import { enTokio } from './tokioMarco.ts';
import { enRio } from './rioMarco.ts';
import { enMarrakech } from './marrakechMarco.ts';
import { enMachuPicchu } from './machuPicchuMarco.ts';
import { enRusia } from './rusiaMarco.ts';
import { enGrecia } from './greciaMarco.ts';
import { enChina } from './chinaMarco.ts';
import { enIndia } from './indiaMarco.ts';
import { enMexico } from './mexicoMarco.ts';
import { enSidney } from './sidneyMarco.ts';
import { CONFIG } from '../config.ts';
import type { Limite } from './ladera.ts';
import { CIMA_PALAU } from './palau.ts';
import type { Lugar } from './torre.ts';
import { enParis } from './paris.ts';
import { TREN, enValencia, fueraDeRectangulo, type Rectangulo } from './valencia.ts';
import { crearAzar, entre } from './azar.ts';
import { fueraDeObstaculos, type Obstaculos } from './obstaculos.ts';

/** Dónde está el origen de Madrid en el mundo (m). Lejos de la montaña y de Valencia. */
export const CENTRO_MADRID = { x: 12000, z: 0 } as const;
/** La plaza de Madrid (m): a la altura de lo alto del Palau, el contador no salta. */
export const SUELO_MADRID = CIMA_PALAU;
/** Hasta dónde llega Madrid alrededor de su centro (m). */
const RADIO_CIUDAD = 1500;

/* ---------- La estación en trinchera ---------- */

/**
 * La estación (marco de Madrid): una zanja de hormigón a lo largo de X con
 * la vía al sur y el andén al norte, contra la pared por la que sube la
 * escalera. En las dos puntas, la boca del túnel. Alturas en m del juego.
 */
export const ESTACION_MADRID = {
  /** La zanja entera (entre las paredes) y su fondo: el de la vía. */
  trinchera: { x0: -90, x1: 90, z0: -212, z1: -190 } as Rectangulo,
  fondo: SUELO_MADRID - 9,
  /** El andén, contra la pared norte. */
  anden: { x0: -84, x1: 84, z0: -202, z1: -190 } as Rectangulo,
  alturaAnden: SUELO_MADRID - 8,
  /** El centro de la vía: el tren queda a un palmo del andén. */
  zVia: -202 - 0.25 - TREN.ancho / 2,
  /** Dónde se para el tren (su centro): una puerta queda delante de la escalera. */
  xParada: 13,
} as const;

/**
 * La escalera del andén a la plaza: sube hacia el norte (+z) desde el borde
 * del andén, `peldanos` peldaños de `huella` m de fondo; cada uno sube lo
 * mismo (del andén a la plaza). El último ya está a la altura de la plaza.
 */
export const ESCALERA = { x0: -6, x1: 6, z0: ESTACION_MADRID.anden.z1, peldanos: 20, huella: 0.6 } as const;
/** Lo que sube cada peldaño (m): menos que lo que se sube andando (`escalon`). */
export const ALTO_PELDANO = (SUELO_MADRID - ESTACION_MADRID.alturaAnden) / ESCALERA.peldanos;
/** El hueco de la escalera en la plaza. */
export const HUECO_ESCALERA: Rectangulo = { x0: ESCALERA.x0, x1: ESCALERA.x1, z0: ESCALERA.z0, z1: ESCALERA.z0 + ESCALERA.peldanos * ESCALERA.huella };

/** Lo que mide de alto la barandilla del borde de la trinchera y de la escalera (m): por encima, se salta. */
export const ALTO_BARANDILLA = 1.1;
/**
 * Las barandillas, en la plaza: alrededor de la trinchera (menos donde
 * empieza la escalera) y a los dos lados de la escalera. Su entrada, por el
 * norte, queda abierta. Rectángulos finos, justo por fuera de cada hueco.
 */
export const BARANDILLAS: readonly Rectangulo[] = (() => {
  const t = ESTACION_MADRID.trinchera;
  const h = HUECO_ESCALERA;
  const g = 0.1;
  return [
    { x0: t.x0 - g, x1: t.x1 + g, z0: t.z0 - g, z1: t.z0 },
    { x0: t.x0 - g, x1: t.x0, z0: t.z0, z1: t.z1 },
    { x0: t.x1, x1: t.x1 + g, z0: t.z0, z1: t.z1 },
    { x0: t.x0 - g, x1: h.x0 - g, z0: t.z1, z1: t.z1 + g },
    { x0: h.x1 + g, x1: t.x1 + g, z0: t.z1, z1: t.z1 + g },
    { x0: h.x0 - g, x1: h.x0, z0: t.z1, z1: h.z1 },
    { x0: h.x1, x1: h.x1 + g, z0: t.z1, z1: h.z1 },
  ];
})();

/** El tren parado en Madrid (no se atraviesa): de su fondo (la vía) a su techo. */
export const TREN_MADRID: Rectangulo = {
  x0: ESTACION_MADRID.xParada - TREN.largo / 2,
  x1: ESTACION_MADRID.xParada + TREN.largo / 2,
  z0: ESTACION_MADRID.zVia - TREN.ancho / 2,
  z1: ESTACION_MADRID.zVia + TREN.ancho / 2,
};

/* ---------- La Puerta de Europa ---------- */

/**
 * Las dos torres (marco de Madrid): cada una, un prisma de planta cuadrada
 * inclinado `inclinacion` rad hacia la otra (las caras norte y sur son
 * romboides; las de los lados, inclinadas). Entre sus pies, `separacion` m
 * (la Castellana); arriba, por la inclinación, mucho menos.
 */
export const TORRES = {
  ancho: 48,
  fondo: 48,
  alto: 150,
  inclinacion: (15 * Math.PI) / 180,
  separacion: 110,
} as const;
/** Lo que se desplaza la torre hacia la otra por cada metro de subida. */
export const DESPLOME = Math.tan(TORRES.inclinacion);
/** La torre de la izquierda (−1, la que se sube) y la de la derecha (+1). */
export type LadoTorre = -1 | 1;

/** La planta de una torre a `h` m sobre la plaza: el pie, movido hacia la otra torre. */
export function plantaTorre(lado: LadoTorre, h: number): Rectangulo {
  const interior = lado * (TORRES.separacion / 2);
  const desplazado = -lado * DESPLOME * Math.min(Math.max(h, 0), TORRES.alto);
  const [a, b] = lado < 0 ? [interior - TORRES.ancho, interior] : [interior, interior + TORRES.ancho];
  return { x0: a + desplazado, x1: b + desplazado, z0: -TORRES.fondo / 2, z1: TORRES.fondo / 2 };
}

/**
 * El obelisco dorado, en el medio de su fuente (centro y radio del pilón, m).
 * Su altura va con la de las torres (el de verdad mide 92 m y ellas 114): con
 * las torres a 150 m (decisión 097) se quedó en 170 y las pasaba (decisión 101).
 */
export const OBELISCO = { x: 0, z: -112, alto: Math.round(TORRES.alto * 0.77), radioPie: 2.6, radioFuente: 18 } as const;

/**
 * La estatua del oso y el madroño: su pedestal, a la derecha al salir de la
 * escalera (mirando al norte, la derecha es −x), para verla nada más llegar.
 */
export const OSO = { x: -15, z: -164, lado: 4, altoPedestal: 2.2 } as const;

/** Un árbol de la Castellana: dónde, lo alto del tronco, el radio de la copa y lo que se ladea la copa (m). */
export interface ArbolMadrid {
  x: number;
  z: number;
  alto: number;
  copa: number;
  ladeo: number;
}

/** El radio del tronco de los árboles de la Castellana, abajo (m). */
export const RADIO_TRONCO_MADRID = 0.25;

/**
 * Los árboles a los dos lados de la Castellana (decisión 088), de la glorieta
 * del obelisco hacia el norte, uno cada 11 m (donde están las torres, no: sus
 * pies llegan hasta la acera). Se dibujan aquí mismo y su tronco choca.
 */
export const ARBOLES_MADRID: readonly ArbolMadrid[] = (() => {
  const azar = crearAzar(7301);
  const arboles: ArbolMadrid[] = [];
  const desde = OBELISCO.z + OBELISCO.radioFuente + 16;
  for (const x of [-32, 32]) {
    for (let z = desde; z < 520; z += 11) {
      if (Math.abs(z) < TORRES.fondo / 2 + 6) continue;
      const alto = entre(azar, 4, 6);
      const copa = entre(azar, 2.2, 3);
      arboles.push({ x, z, alto, copa, ladeo: entre(azar, -0.4, 0.4) });
    }
  }
  return arboles;
})();

/** Lo que choca por la plaza y la Castellana: el tronco de los árboles, hasta donde empieza la copa. */
export const OBSTACULOS_MADRID: Obstaculos = {
  cajas: [],
  postes: ARBOLES_MADRID.map((a) => ({ x: a.x, z: a.z, r: RADIO_TRONCO_MADRID, y1: a.alto })),
};

/** Hasta dónde se puede andar (m): la plaza no es infinita. */
export const BORDES_MADRID: Rectangulo = { x0: -230, x1: 230, z0: -222, z1: 140 };

/* ---------- El marco de Madrid ---------- */

export function enMadrid(x: number, z: number): boolean {
  return Math.abs(x - CENTRO_MADRID.x) < RADIO_CIUDAD && Math.abs(z - CENTRO_MADRID.z) < RADIO_CIUDAD;
}

/** En qué sitio está el punto (x, z) del mundo: Madrid, Valencia o la montaña. */
export function lugarEn(x: number, z: number): Lugar {
  return enMadrid(x, z) ? 'madrid' : enParis(x, z) ? 'paris' : enLondres(x, z) ? 'londres' : enNuevaYork(x, z) ? 'nuevayork' : enRoma(x, z) ? 'roma' : enElCairo(x, z) ? 'elcairo' : enTokio(x, z) ? 'tokio' : enRio(x, z) ? 'rio' : enSidney(x, z) ? 'sidney' : enMarrakech(x, z) ? 'marrakech' : enMachuPicchu(x, z) ? 'machupicchu' : enRusia(x, z) ? 'rusia' : enGrecia(x, z) ? 'grecia' : enChina(x, z) ? 'china' : enIndia(x, z) ? 'india' : enMexico(x, z) ? 'mexico' : enValencia(x, z) ? 'valencia' : 'montana';
}

export function aLocalMadrid(x: number, z: number): { x: number; z: number } {
  return { x: x - CENTRO_MADRID.x, z: z - CENTRO_MADRID.z };
}

export function aMundoMadrid(x: number, z: number): { x: number; z: number } {
  return { x: x + CENTRO_MADRID.x, z: z + CENTRO_MADRID.z };
}

/**
 * Dónde se aparece al bajar del tren: en el andén, delante de la puerta y de
 * la escalera, mirando hacia ella (al norte, +z: orientación 0).
 */
export function llegadaMadrid(): { x: number; y: number; z: number; orientacion: number } {
  const p = aMundoMadrid(0, -199);
  return { x: p.x, y: ESTACION_MADRID.alturaAnden, z: p.z, orientacion: 0 };
}

/* ---------- Dónde se pisa ---------- */

function dentro(r: Rectangulo, x: number, z: number): boolean {
  return x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
}

/** El peldaño que hay en (x, z) (1 = el primero, sobre el andén), o 0 si no se está en la escalera. */
export function peldanoEn(x: number, z: number): number {
  if (!dentro(HUECO_ESCALERA, x, z)) return 0;
  return Math.min(Math.max(Math.floor((z - ESCALERA.z0) / ESCALERA.huella) + 1, 1), ESCALERA.peldanos);
}

/**
 * El suelo de Madrid, en el mundo: la plaza; en la trinchera, el fondo de la
 * vía y el andén; en la escalera, sus peldaños (macizos: debajo no hay nada).
 */
export function alturaSueloMadrid(x: number, z: number, techo: number): number {
  if (!enMadrid(x, z)) return -Infinity;
  const l = aLocalMadrid(x, z);
  const E = ESTACION_MADRID;
  const n = peldanoEn(l.x, l.z);
  if (n > 0) {
    const h = E.alturaAnden + n * ALTO_PELDANO;
    return techo >= h - 1e-9 ? h : -Infinity;
  }
  if (dentro(E.trinchera, l.x, l.z)) {
    if (techo >= E.alturaAnden && dentro(E.anden, l.x, l.z)) return E.alturaAnden;
    // El techo del tren (decisión 134): cayendo encima desde la plaza, lo apartaba de golpe.
    if (techo >= E.fondo + TREN.alto && dentro(TREN_MADRID, l.x, l.z)) return E.fondo + TREN.alto;
    return techo >= E.fondo ? E.fondo : -Infinity;
  }
  return techo >= SUELO_MADRID ? SUELO_MADRID : -Infinity;
}

/* ---------- Por dónde no se puede pasar ---------- */

const RADIO_CUERPO = CONFIG.escalador.radio;

/** Lo que no se atraviesa en la plaza: de la plaza hacia arriba, hasta `alto` m. */
interface Obstaculo extends Rectangulo {
  alto: number;
}
const OBSTACULOS_PLAZA: readonly Obstaculo[] = [
  // El pedestal y la estatua del oso.
  { x0: OSO.x - OSO.lado / 2, x1: OSO.x + OSO.lado / 2, z0: OSO.z - OSO.lado / 2, z1: OSO.z + OSO.lado / 2, alto: OSO.altoPedestal + 4 },
];

/** Saca el punto de un círculo (agrandado con el cuerpo). Devuelve hacia dónde queda, o null. */
function fueraDeCirculo(p: { x: number; z: number }, cx: number, cz: number, r: number): { nx: number; nz: number } | null {
  const dx = p.x - cx;
  const dz = p.z - cz;
  const d = Math.hypot(dx, dz);
  const R = r + RADIO_CUERPO;
  if (d >= R) return null;
  const [ux, uz] = d > 1e-9 ? [dx / d, dz / d] : [0, -1];
  p.x = cx + ux * R;
  p.z = cz + uz * R;
  return { nx: -ux, nz: -uz };
}

/**
 * Dentro de la trinchera (más de un peldaño por debajo de la plaza): no se
 * sale por las paredes; solo por la escalera, subiéndola.
 */
function dentroDelHueco(p: { x: number; z: number }): { nx: number; nz: number } | null {
  const t = ESTACION_MADRID.trinchera;
  const h = HUECO_ESCALERA;
  const r = RADIO_CUERPO;
  const enTrinchera = p.x >= t.x0 + r && p.x <= t.x1 - r && p.z >= t.z0 + r && p.z <= t.z1 - r;
  const enEscalera = p.x >= h.x0 + r && p.x <= h.x1 - r && p.z >= t.z1 - r && p.z <= h.z1;
  if (enTrinchera || enEscalera) return null;
  // Al hueco más cercano de los dos.
  const meter = (x0: number, x1: number, z0: number, z1: number) => ({ x: Math.min(Math.max(p.x, x0), x1), z: Math.min(Math.max(p.z, z0), z1) });
  const a = meter(t.x0 + r, t.x1 - r, t.z0 + r, t.z1 - r);
  const b = meter(h.x0 + r, h.x1 - r, t.z1 - r, h.z1);
  const mejor = Math.hypot(a.x - p.x, a.z - p.z) <= Math.hypot(b.x - p.x, b.z - p.z) ? a : b;
  const dx = p.x - mejor.x;
  const dz = p.z - mejor.z;
  const d = Math.hypot(dx, dz) || 1;
  p.x = mejor.x;
  p.z = mejor.z;
  return { nx: dx / d, nz: dz / d };
}

/**
 * Saca de una torre el cuerpo con los pies a la altura `y`. Las torres están
 * inclinadas: por el lado en que se echan encima, la pared a la altura de la
 * cabeza sobresale ~40 cm más que a la de los pies, y la cabeza se metía en
 * ella (Gabi: «te metes un poco dentro, no para como una pared»). Por eso
 * choca la planta de los pies y la de la cabeza juntas (decisión 125).
 */
export function fueraDeTorres(p: { x: number; z: number }, y: number): { nx: number; nz: number } | null {
  const h = y - SUELO_MADRID;
  if (h < -1 || h >= TORRES.alto) return null;
  const cabeza = Math.min(h + CONFIG.escalador.alto, TORRES.alto);
  const cuerpo = (lado: LadoTorre): Rectangulo => {
    const pies = plantaTorre(lado, h);
    const arriba = plantaTorre(lado, cabeza);
    return { x0: Math.min(pies.x0, arriba.x0), x1: Math.max(pies.x1, arriba.x1), z0: pies.z0, z1: pies.z1 };
  };
  return fueraDeRectangulo(p, cuerpo(-1)) ?? fueraDeRectangulo(p, cuerpo(1));
}

/** ¿Está por debajo de la plaza, en la trinchera o en la escalera? (ahí la cámara mira algo desde arriba) */
export function enTrinchera(x: number, z: number, y: number): boolean {
  return enMadrid(x, z) && y < SUELO_MADRID - 1;
}

/**
 * La cámara en Madrid: qué fracción del segmento mira → cámara se puede usar
 * (0-1). Por debajo de la plaza no se mete en el tren parado (que si no tapa
 * la vista desde el andén) ni detrás de la pared norte de la trinchera.
 */
export function acortarMadrid(m: { x: number; y: number; z: number }, c: { x: number; y: number; z: number }, margen = 0.4): number {
  if (c.y >= SUELO_MADRID) return 1;
  const a = aLocalMadrid(m.x, m.z);
  const b = aLocalMadrid(c.x, c.z);
  let t = 1;
  /** Donde f pasa de ≤ 0 (se puede) a > 0 (no se puede), en línea recta de la mira a la cámara. */
  const corte = (f0: number, f1: number) => (f1 > 0 && f0 <= 0 ? -f0 / (f1 - f0) : 1);
  const T = TREN_MADRID;
  if (b.x > T.x0 - margen && b.x < T.x1 + margen && c.y < ESTACION_MADRID.fondo + TREN.alto + margen) {
    const lado = T.z1 + margen;
    t = Math.min(t, corte(lado - a.z, lado - b.z));
  }
  const pared = ESTACION_MADRID.trinchera.z1 - margen;
  if (Math.abs(b.x) > HUECO_ESCALERA.x1 - margen || b.z > HUECO_ESCALERA.z1) t = Math.min(t, corte(a.z - pared, b.z - pared));
  return Math.max(t, 0);
}

/** Los márgenes de la cámara con las torres (m): el primero en el que cabe la mira. */
const MARGENES_TORRES = [0.3, 0.15, 0.05] as const;

/**
 * La cámara y las torres de la Puerta de Europa (decisión 134): pegado a la
 * torre por el lado en que se echa encima, la cámara, más alta que el
 * escalador, quedaba a 4 cm de la fachada y se veía por dentro. Se para donde
 * le queda el margen. Todo cambia en línea recta: basta con cortar.
 */
export function acortarTorres(m: { x: number; y: number; z: number }, c: { x: number; y: number; z: number }): number {
  const a = aLocalMadrid(m.x, m.z);
  const b = aLocalMadrid(c.x, c.z);
  let t = 1;
  for (const lado of [-1, 1] as const) {
    /** Lo que falta (m) para salir de la planta de la torre con `margen`, por cada lado (> 0: dentro de ese lado). */
    const lados = (p: { x: number; z: number }, y: number, margen: number) => {
      const r = plantaTorre(lado, y - SUELO_MADRID);
      return [p.x - r.x0 + margen, r.x1 + margen - p.x, p.z - r.z0 + margen, r.z1 + margen - p.z];
    };
    if (Math.min(m.y, c.y) > SUELO_MADRID + TORRES.alto) continue;
    const margen = MARGENES_TORRES.find((g) => Math.min(...lados(a, m.y, g)) <= 0);
    if (margen === undefined) continue;
    const desde = lados(a, m.y, margen);
    const hasta = lados(b, c.y, margen);
    // Dentro = los cuatro a la vez: entra cuando pasa el último de los que faltan y sale con el primero que se va.
    let entra = 0;
    let sale = 1;
    for (let i = 0; i < 4; i++) {
      const [f0, f1] = [desde[i]!, hasta[i]!];
      if (f0 <= 0 && f1 <= 0) entra = Infinity;
      else if (f0 <= 0) entra = Math.max(entra, -f0 / (f1 - f0));
      else if (f1 <= 0) sale = Math.min(sale, f0 / (f0 - f1));
    }
    if (entra < sale) t = Math.min(t, entra);
  }
  return t;
}

/**
 * El límite de Madrid, en el mundo: en la trinchera, sus paredes y el tren;
 * en la plaza, las barandillas (se pueden saltar), las torres, la fuente del
 * obelisco, el oso, el tronco de los árboles y los bordes.
 */
export const limiteMadrid: Limite = (p, y) => {
  const l = aLocalMadrid(p.x, p.z);
  let choque: { nx: number; nz: number } | null = null;
  if (y < SUELO_MADRID - CONFIG.escalador.escalon) {
    choque = dentroDelHueco(l);
    if (y < ESTACION_MADRID.fondo + TREN.alto) choque = fueraDeRectangulo(l, TREN_MADRID) ?? choque;
  } else {
    for (const r of OBSTACULOS_PLAZA) if (y < SUELO_MADRID + r.alto) choque = fueraDeRectangulo(l, r) ?? choque;
    if (y < SUELO_MADRID + ALTO_BARANDILLA) for (const r of BARANDILLAS) choque = fueraDeRectangulo(l, r) ?? choque;
    choque = fueraDeCirculo(l, OBELISCO.x, OBELISCO.z, OBELISCO.radioFuente) ?? choque;
    choque = fueraDeTorres(l, y) ?? choque;
    // Los árboles de la Castellana (decisión 088).
    if (y < SUELO_MADRID + 6) choque = fueraDeObstaculos(OBSTACULOS_MADRID, l, y - SUELO_MADRID) ?? choque;
  }
  const b = BORDES_MADRID;
  if (l.x < b.x0) [l.x, choque] = [b.x0, { nx: -1, nz: 0 }];
  if (l.x > b.x1) [l.x, choque] = [b.x1, { nx: 1, nz: 0 }];
  if (l.z < b.z0) [l.z, choque] = [b.z0, { nx: 0, nz: -1 }];
  if (l.z > b.z1) [l.z, choque] = [b.z1, { nx: 0, nz: 1 }];
  if (!choque) return null;
  const vuelta = aMundoMadrid(l.x, l.z);
  p.x = vuelta.x;
  p.z = vuelta.z;
  return choque;
};
