/*
 * ROMA, el tramo 9 (1760-1980 m), y la subida del COLISEO (decisión 077;
 * Gabi eligió: «el Coliseo», «gatos romanos, como el 2D» y «mediodía de
 * sol»). LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Se llega por el Portal del mirador del Empire State y se sale por otro
 * igual (el de Madrid, girado de cara al anfiteatro) en la plaza de delante
 * del Coliseo, junto al Arco de Constantino. El suelo de Roma está a 1760 m,
 * lo alto del Empire State: el contador no salta.
 *
 * EL COLISEO, a escala de juego (2,5 veces el de verdad: 120 m): un muro en
 * elipse, de 8 m de grueso, con la arena dentro. Se sube por su FACHADA SUR
 * por salientes en zigzag (subidaCara.ts); en cada piso queda la CORNISA, una
 * franja de 2,5 m alrededor por fuera para descansar (a 26, 56 y 85 m), y a
 * 120 m se pisa lo alto del muro. Encima, EL ANDAMIO de la restauración: una
 * torre de tubos de 30 m de ancho apoyada en lo alto del muro, que se sube
 * por su cara sur, con dos plataformas (a 155 y 190 m) y la PLATAFORMA DE
 * ARRIBA (220 m, la meta), que vuela sobre la arena. En ella, a un lado, el
 * PORTAL HACIA EL CAIRO (el de Madrid, 880 m más alto).
 *
 * Roma está lejos de todo lo demás (CENTRO_ROMA). Marco propio con el origen
 * en el centro de la arena: X de lado, Z hacia el norte.
 */
import { CONFIG } from '../config.ts';
import { crearAzar, derivarSemilla, type Azar } from './azar.ts';
import { SUELO_ROMA, aLocalRoma, aMundoRoma, enRoma } from './romaMarco.ts';
import type { Limite } from './ladera.ts';
import { CIMA_PUERTA, PORTAL, RAMPA, alturaRampaPortal, barandillaPortal } from './puerta.ts';
import { trozoEnCara, type SalienteCara } from './subidaCara.ts';
import { grosorEnParadas, paradaEnPlanta, type Losa } from './techos.ts';
import { fueraDeRectangulo, type Rectangulo } from './valencia.ts';
import { cajaDeEsquinas, fueraDeObstaculos, sueloObstaculos, type Caja, type Obstaculos, type Poste } from './obstaculos.ts';

/** El tramo de Roma es el noveno (índice 8). */
export const INDICE_ROMA = 8;
// Dónde está Roma (su centro, su suelo y su marco): en romaMarco.ts, sin dependencias.
export { CENTRO_ROMA, SUELO_ROMA, aLocalRoma, aMundoRoma, enRoma } from './romaMarco.ts';

const RADIO_CUERPO = CONFIG.escalador.radio;

/* ---------- La forma del Coliseo y del andamio ---------- */

/**
 * El Coliseo (m): los semiejes de la elipse de fuera (este-oeste y
 * norte-sur), el grueso del muro, las cornisas de los pisos, lo que
 * sobresalen y lo alto del ático (lo de arriba del muro).
 */
export const COLISEO = { a: 235, b: 195, muro: 8, pisos: [26, 56, 85], cornisa: 2.5, atico: 120 } as const;

/** La fachada sur (la de la subida), en el eje: z = −b. */
const Z_FACHADA = -COLISEO.b;

/**
 * El andamio de la restauración (m sobre el suelo): la torre de tubos (de
 * x0 a x1, de z0 a z1, apoyada en lo alto del muro), sus dos plataformas y la
 * de arriba (la meta), que vuela 3 m por delante y por encima de la arena.
 */
export const ANDAMIO = {
  x0: -15,
  x1: 15,
  z0: Z_FACHADA + 4,
  z1: Z_FACHADA + COLISEO.muro,
  plataformas: [155, 190],
  vuelo: 2.5,
  cima: 220,
  arriba: { x0: -17, x1: 17, z0: Z_FACHADA + 1, z1: Z_FACHADA + 24 },
} as const;

export const BASE_ROMA = SUELO_ROMA;
export const CIMA_ROMA = SUELO_ROMA + ANDAMIO.cima;

/**
 * Lo que se está fuera (+) o dentro (−) de la elipse de fuera del Coliseo
 * en (x, z), medido a lo largo de la línea que va al centro (m). Muy cerca de
 * la distancia de verdad en todo el contorno (la elipse es casi redonda).
 */
export function distanciaElipse(x: number, z: number): number {
  const r = Math.hypot(x, z);
  if (r < 1e-6) return -COLISEO.b;
  const q = Math.sqrt((x / COLISEO.a) ** 2 + (z / COLISEO.b) ** 2);
  return r * (1 - 1 / q);
}

/** La cara de la subida a la altura `y` (m del juego): la fachada del Coliseo y, por encima del ático, la del andamio. */
export function caraRoma(y: number): { z: number; x0: number; x1: number } {
  const h = y - SUELO_ROMA;
  return h < COLISEO.atico ? { z: Z_FACHADA, x0: -40, x1: 40 } : { z: ANDAMIO.z0, x0: ANDAMIO.x0, x1: ANDAMIO.x1 };
}

/** Por dónde va el medio del zigzag y cuánto se aparta (en el andamio, menos: es más estrecho). */
export function centroZigzagRoma(y: number): { u: number; ancho: number } {
  return { u: 0, ancho: y - SUELO_ROMA < COLISEO.atico ? 7 : 6 };
}

/* ---------- La arena por dentro (decisión 078) ---------- */

/**
 * Las GRADAS, alrededor por dentro del muro: 6 escalones de 4 m de fondo y
 * 5 m de alto (con el doble salto se suben), del de arriba (30 m, junto al
 * muro) al de abajo (5 m, el podio, junto a la arena). Se pisan.
 */
export const GRADAS = { escalones: 6, fondo: 4, alto: 5 } as const;

/** Lo alto de las gradas a `d` m dentro del muro (d < 0, como `distanciaElipse`); −∞ fuera de ellas. */
export function alturaGrada(d: number): number {
  const dentroDelMuro = -COLISEO.muro - d;
  if (dentroDelMuro < 0 || dentroDelMuro >= GRADAS.escalones * GRADAS.fondo) return -Infinity;
  const k = Math.floor(dentroDelMuro / GRADAS.fondo);
  return (GRADAS.escalones - k) * GRADAS.alto;
}

/** Lo que llega de hondo las gradas (m dentro de la elipse de fuera): de aquí hacia el centro, la arena. */
export const D_ARENA = -COLISEO.muro - GRADAS.escalones * GRADAS.fondo;

/**
 * Las dos PUERTAS del Coliseo, en los extremos del eje largo (como la Porta
 * Triumphalis y la Libitinaria): un túnel de `ancho` m por el muro (hasta
 * `alto` m) y un hueco en las gradas, de arriba abajo. Por ellas se sale de la
 * arena a la plaza (y se entra).
 */
export const PUERTAS_COLISEO = { ancho: 12, alto: 12 } as const;

/** ¿(x, z) está en el paso de una de las dos puertas (el túnel del muro o el hueco de las gradas)? */
export function enPuertaColiseo(x: number, z: number, margen = 0): boolean {
  return Math.abs(z) < PUERTAS_COLISEO.ancho / 2 + margen && Math.abs(x) > COLISEO.a - 60;
}

/**
 * El HIPOGEO, los pasillos de debajo de la arena (al aire, como hoy): muros de
 * ladrillo en cuadrícula, de 3,2 m (se suben de un salto y se anda por
 * encima), de x0 a x1 cada `pasoX` m y de z0 a z1 cada `pasoZ` m.
 */
export const HIPOGEO = { x0: -150, x1: 40, z0: -84, z1: 84, pasoX: 10, pasoZ: 12, grueso: 1.2, alto: 3.2 } as const;

/** El ESCENARIO de madera reconstruido sobre el hipogeo (al oeste, +x), con una rampa que baja a la arena por su lado de fuera. */
export const ESCENARIO = { x0: 50, x1: 150, z0: -78, z1: 78, alto: 3.6, rampa: { largo: 20, ancho: 10 } } as const;

/** Lo alto de la rampa del escenario en (x, z) (o −∞). */
export function alturaRampaEscenario(x: number, z: number): number {
  const E = ESCENARIO;
  if (Math.abs(z) > E.rampa.ancho / 2 || x < E.x1 || x > E.x1 + E.rampa.largo) return -Infinity;
  return E.alto * (1 - (x - E.x1) / E.rampa.largo);
}

/** El muro del hipogeo más cercano por cada eje en (x, z): su x (muro de norte a sur) y su z (muro de este a oeste). */
function murosHipogeo(x: number, z: number): { xm: number; zm: number } {
  const H = HIPOGEO;
  const xm = Math.min(Math.max(H.x0 + Math.round((x - H.x0) / H.pasoX) * H.pasoX, H.x0), H.x1);
  const zm = Math.min(Math.max(H.z0 + Math.round((z - H.z0) / H.pasoZ) * H.pasoZ, H.z0), H.z1);
  return { xm, zm };
}

/** ¿(x, z) cae encima de un muro del hipogeo? (con `margen` m de más a cada lado) */
export function sobreMuroHipogeo(x: number, z: number, margen = 0): boolean {
  const H = HIPOGEO;
  const g = H.grueso / 2 + margen;
  const { xm, zm } = murosHipogeo(x, z);
  const enLargoX = z >= H.z0 - g && z <= H.z1 + g;
  const enLargoZ = x >= H.x0 - g && x <= H.x1 + g;
  return (enLargoX && Math.abs(x - xm) <= g) || (enLargoZ && Math.abs(z - zm) <= g);
}

/** Lo que se pisa dentro del anfiteatro (marco de Roma; −∞ si nada): las gradas, los muros del hipogeo, el escenario y su rampa. */
function alturaArena(x: number, z: number, d: number, techo: number): number {
  let mejor = -Infinity;
  const tomar = (y: number) => {
    if (y <= techo && y > mejor) mejor = y;
  };
  if (!enPuertaColiseo(x, z)) tomar(SUELO_ROMA + alturaGrada(d));
  if (sobreMuroHipogeo(x, z)) tomar(SUELO_ROMA + HIPOGEO.alto);
  if (dentro(ESCENARIO, x, z)) tomar(SUELO_ROMA + ESCENARIO.alto);
  tomar(SUELO_ROMA + alturaRampaEscenario(x, z));
  return mejor;
}

/** Por dónde no se pasa dentro del anfiteatro (marco de Roma): los escalones de las gradas, los muros del hipogeo, el escenario y los lados de su rampa. */
function limiteArena(p: { x: number; z: number }, h: number): { nx: number; nz: number } | null {
  const R = RADIO_CUERPO;
  let choque: { nx: number; nz: number } | null = null;
  // Las gradas: quien está por debajo de lo alto del escalón vuelve hacia la arena, hasta el primero que no le pasa de los pies.
  const d = distanciaElipse(p.x, p.z);
  if (d < -COLISEO.muro + R && d > D_ARENA - R && h < GRADAS.escalones * GRADAS.alto) {
    if (enPuertaColiseo(p.x, p.z)) {
      // En el hueco de una puerta: sus lados.
      const borde = PUERTAS_COLISEO.ancho / 2 - R;
      if (Math.abs(p.z) > borde) [p.z, choque] = [Math.sign(p.z) * borde, { nx: 0, nz: Math.sign(p.z) }];
    } else {
      const cabe = (dd: number) => alturaGrada(dd) <= h + 0.05;
      // (Con el borde del cuerpo, hacia fuera: así tampoco se mete desde la arena en el podio.)
      if (!cabe(d) || !cabe(d + R)) {
        // El escalón más alto que no pasa de los pies (o la arena) y, hacia dentro, hasta su borde.
        const k = Math.max(0, Math.ceil((GRADAS.escalones * GRADAS.alto - h - 0.05) / GRADAS.alto));
        const objetivo = -COLISEO.muro - k * GRADAS.fondo - R;
        if (d > objetivo) {
          const r = Math.hypot(p.x, p.z) || 1;
          const mover = objetivo - d;
          p.x += (p.x / r) * mover;
          p.z += (p.z / r) * mover;
          choque = { nx: p.x / r, nz: p.z / r };
        }
      }
    }
  }
  // Los muros del hipogeo (por debajo de lo alto; encima se anda).
  const H = HIPOGEO;
  if (h < H.alto - 0.05) {
    const g = H.grueso / 2 + R;
    const { xm, zm } = murosHipogeo(p.x, p.z);
    if (p.z >= H.z0 - g && p.z <= H.z1 + g && Math.abs(p.x - xm) < g) {
      const s = p.x >= xm ? 1 : -1;
      [p.x, choque] = [xm + s * g, { nx: -s, nz: 0 }];
    }
    if (p.x >= H.x0 - g && p.x <= H.x1 + g && Math.abs(p.z - zm) < g) {
      const s = p.z >= zm ? 1 : -1;
      [p.z, choque] = [zm + s * g, { nx: 0, nz: -s }];
    }
  }
  // El escenario (desde la rampa se sube: en lo alto, la rampa ya está a su altura).
  const E = ESCENARIO;
  if (h < E.alto - CONFIG.escalador.escalon) choque = fueraDeRectangulo(p, E) ?? choque;
  // Los lados de la rampa: quien está por debajo de ella sale de lado.
  const rampa = alturaRampaEscenario(p.x, p.z);
  if (rampa > -Infinity && h < rampa - CONFIG.escalador.escalon) {
    const s = p.z >= 0 ? 1 : -1;
    [p.z, choque] = [s * (E.rampa.ancho / 2 + R), { nx: 0, nz: -s }];
  }
  return choque;
}

/* ---------- Las paradas: cornisas, lo alto del muro, plataformas y la de arriba ---------- */

export type TipoParada = 'cornisa' | 'muro' | 'plataforma' | 'arriba';

export interface ParadaRoma {
  /** Altura (m del juego). */
  y: number;
  tipo: TipoParada;
}

/** Donde se descansa al subir, de abajo arriba: las tres cornisas, lo alto del muro, las dos plataformas y la de arriba (la meta). */
export const PARADAS_ROMA: readonly ParadaRoma[] = [
  ...COLISEO.pisos.map((h) => ({ y: SUELO_ROMA + h, tipo: 'cornisa' as const })),
  { y: SUELO_ROMA + COLISEO.atico, tipo: 'muro' },
  ...ANDAMIO.plataformas.map((h) => ({ y: SUELO_ROMA + h, tipo: 'plataforma' as const })),
  { y: CIMA_ROMA, tipo: 'arriba' },
];

/** Las paradas de en medio (todas menos la de arriba). */
export const DESCANSOS_ROMA = PARADAS_ROMA.slice(0, -1);

/** Dónde pisar en una parada (z en el eje, marco de Roma): el medio de su franja, o justo detrás del borde. */
export function puntoEnParada(p: ParadaRoma): number {
  switch (p.tipo) {
    case 'cornisa':
      return Z_FACHADA - COLISEO.cornisa / 2;
    case 'muro':
      return Z_FACHADA + 2;
    case 'plataforma':
      return ANDAMIO.z0 - ANDAMIO.vuelo / 2;
    case 'arriba':
      return ANDAMIO.arriba.z0 + 2.5;
  }
}

/** Las plataformas del andamio: una franja delante de su cara, de lado a lado. */
function rectPlataforma(): Rectangulo {
  return { x0: ANDAMIO.x0 - 1, x1: ANDAMIO.x1 + 1, z0: ANDAMIO.z0 - ANDAMIO.vuelo, z1: ANDAMIO.z0 };
}

/**
 * El Portal hacia El Cairo, en la plataforma de arriba: a un lado (+x), con
 * la rampa de sur a norte (como en Madrid), que empieza 6 m dentro desde el
 * borde de la subida.
 */
export const PORTAL_EL_CAIRO = { x: 8, z: ANDAMIO.arriba.z0 + 6 + PORTAL.rampa.largo + PORTAL.grueso / 2 } as const;

/** Lo que se sube la plataforma de arriba respecto a la azotea de Madrid (para usar las reglas de su Portal). */
const ARRIBA_SOBRE_MADRID = CIMA_ROMA - CIMA_PUERTA;

function dentro(r: Rectangulo, x: number, z: number, margen = 0): boolean {
  return x >= r.x0 - margen && x <= r.x1 + margen && z >= r.z0 - margen && z <= r.z1 + margen;
}

/** Del marco de Roma (en la plataforma de arriba) al del Portal de Madrid: solo se desplaza. */
export function aMarcoDeElCairo(x: number, z: number): { x: number; z: number } {
  return { x: x - PORTAL_EL_CAIRO.x + PORTAL.x, z: z - PORTAL_EL_CAIRO.z + PORTAL.z };
}
function deMarcoDeElCairo(x: number, z: number): { x: number; z: number } {
  return { x: x + PORTAL_EL_CAIRO.x - PORTAL.x, z: z + PORTAL_EL_CAIRO.z - PORTAL.z };
}

/** Lo alto de la rampa o la pasarela del Portal hacia El Cairo en (x, z) (o −∞). */
export function alturaRampaElCairo(x: number, z: number): number {
  const m = aMarcoDeElCairo(x, z);
  return alturaRampaPortal(m.x, m.z) + ARRIBA_SOBRE_MADRID;
}

/* ---------- El Portal de llegada (en la plaza) ---------- */

/** El Portal de llegada: el de Madrid, en la plaza de delante del Coliseo y girado media vuelta, de cara a él. */
export const PORTAL_LLEGADA_ROMA = { x: 0, z: -290 } as const;
const LLEGADA_SOBRE_MADRID = SUELO_ROMA - CIMA_PUERTA;

/** De Roma (marco local) al marco del Portal de Madrid: media vuelta alrededor del anillo. */
function aMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL.x - (x - PORTAL_LLEGADA_ROMA.x), z: PORTAL.z - (z - PORTAL_LLEGADA_ROMA.z) };
}
function deMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL_LLEGADA_ROMA.x - (x - PORTAL.x), z: PORTAL_LLEGADA_ROMA.z - (z - PORTAL.z) };
}

/** Dónde se aparece al llegar: al pie de la rampa del Portal de llegada, mirando al Coliseo (+z), con el Portal a la espalda. */
export function llegadaPortalRoma(): { x: number; y: number; z: number; orientacion: number } {
  const p = deMarcoDeLlegada(PORTAL.x, RAMPA.z0 - 1.5);
  return { x: p.x, y: SUELO_ROMA, z: p.z, orientacion: 0 };
}

/** Hasta dónde se puede andar (m): la plaza alrededor del Coliseo (y su arena, dentro). */
export const BORDES_ROMA: Rectangulo = { x0: -290, x1: 290, z0: -400, z1: 250 };

/* ---------- Lo que hay por la plaza y la arena (decisión 083): se dibuja aquí mismo y choca ---------- */

/** El Arco de Constantino (algo más grande que el de verdad): centro, escala y medidas. */
export const ARCO_CONSTANTINO = { x: -55, z: PORTAL_LLEGADA_ROMA.z + 35, escala: 1.4 } as const;
/** Sus tres huecos: [desplazamiento en x, ancho, alto hasta lo alto del arco] (sin escalar). Por ellos se pasa. */
export const HUECOS_ARCO: readonly (readonly [number, number, number])[] = [[0, 6.5, 11.5], [-8.6, 3.4, 7.4], [8.6, 3.4, 7.4]];
/** Las columnas de cada cara (su x, sin escalar). */
export const COLUMNAS_ARCO: readonly number[] = [-11, -4.2, 4.2, 11];
/** Los pinos piñoneros, los cipreses, las Vespas y el Fiat 500. */
export const PINOS_ROMA: readonly (readonly [number, number])[] = [[-120, -330], [-150, -280], [-95, -230], [110, -330], [145, -265], [95, -225], [-200, -150], [200, -140], [-230, 40], [230, 60], [-180, 180], [170, 190]];
export const CIPRESES_ROMA: readonly (readonly [number, number])[] = [[-30, -350], [30, -350], [-30, -380], [30, -380], [-250, -300], [250, -300]];
export const VESPAS_ROMA: readonly (readonly [number, number])[] = [[40, -330], [43, -330], [46, -331], [-70, -345], [-67, -346]];
export const FIAT_ROMA = { x: 70, z: -350 } as const;
/** La grúa torre amarilla (su mástil) y lo alto de su pluma. */
export const GRUA_ROMA = { x: 60, z: -COLISEO.b - 40, alto: 250 } as const;
/** En la arena: los gladiadores en su peana (en el escenario), la cuadriga y los grupos de ánforas [x, z, sobre el suelo]. */
export const GLADIADORES_ROMA: readonly (readonly [number, number, number])[] = [[85, 20, Math.PI], [85, -20, 0]];
export const PEANA_GLADIADOR = 1.4;
export const CUADRIGA_ROMA = { x: -178, z: 30 } as const;
export const ANFORAS_ROMA: readonly (readonly [number, number, number])[] = [[-185, 55, 0], [-160, -70, 0], [195, 20, 0], [168, -75, 0], [110, 60, ESCENARIO.alto]];

/** Todo lo que choca por la plaza y por la arena (en el marco de Roma, con las alturas sobre la plaza). */
export const OBSTACULOS_ROMA: Obstaculos = (() => {
  const A = ARCO_CONSTANTINO;
  const e = A.escala;
  const ancho = 26 * e;
  const fondo = 7.4 * e;
  const alto = 21 * e;
  const cuerpo = alto * 0.72;
  const cajas: Caja[] = [];
  // El arco: los machones entre los huecos, lo de encima de cada hueco y el ático (en lo alto se puede estar).
  const huecos = HUECOS_ARCO.map(([dx, w, h]) => ({ x0: dx * e - (w * e) / 2, x1: dx * e + (w * e) / 2, techo: h * e - (w * e) / 2 })).sort((a, b) => a.x0 - b.x0);
  let desde = -ancho / 2;
  for (const h of huecos) {
    cajas.push(cajaDeEsquinas(A.x + desde, A.x + h.x0, A.z - fondo / 2, A.z + fondo / 2, cuerpo));
    cajas.push(cajaDeEsquinas(A.x + h.x0, A.x + h.x1, A.z - fondo / 2, A.z + fondo / 2, cuerpo, { y0: h.techo }));
    desde = h.x1;
  }
  cajas.push(cajaDeEsquinas(A.x + desde, A.x + ancho / 2, A.z - fondo / 2, A.z + fondo / 2, cuerpo));
  cajas.push(cajaDeEsquinas(A.x - ancho / 2 - 0.3, A.x + ancho / 2 + 0.3, A.z - fondo / 2 - 0.3, A.z + fondo / 2 + 0.3, alto, { y0: cuerpo, pisable: true }));
  const postes: Poste[] = [];
  for (const dz of [-fondo / 2 - 0.8, fondo / 2 + 0.8]) for (const dx of COLUMNAS_ARCO) postes.push({ x: A.x + dx * e, z: A.z + dz, r: 0.6 * e, y1: cuerpo + 1.2 });
  // Los árboles (el tronco del pino; el ciprés entero, que es estrecho) y los vehículos (encima se puede estar).
  postes.push(...PINOS_ROMA.map(([x, z]) => ({ x, z, r: 0.45, y1: 13 })), ...CIPRESES_ROMA.map(([x, z]) => ({ x, z, r: 1.2, y1: 15 })));
  cajas.push(...VESPAS_ROMA.map(([x, z]) => cajaDeEsquinas(x - 0.3, x + 0.3, z - 0.8, z + 0.88, 1.05, { pisable: true })));
  cajas.push(cajaDeEsquinas(FIAT_ROMA.x - 0.75, FIAT_ROMA.x + 0.75, FIAT_ROMA.z - 1.5, FIAT_ROMA.z + 1.5, 1.5, { pisable: true }));
  cajas.push(cajaDeEsquinas(GRUA_ROMA.x - 1.4, GRUA_ROMA.x + 1.4, GRUA_ROMA.z - 1.4, GRUA_ROMA.z + 1.4, GRUA_ROMA.alto));
  // En el escenario: las peanas (se puede subir) con su gladiador, el travesaño con las lanzas y los escudos.
  const E = ESCENARIO;
  for (const [x, z] of GLADIADORES_ROMA) {
    cajas.push(cajaDeEsquinas(x - 1.2, x + 1.2, z - 1.2, z + 1.2, E.alto + PEANA_GLADIADOR, { y0: E.alto, pisable: true }));
    postes.push({ x, z, r: 0.6, y0: E.alto + PEANA_GLADIADOR, y1: E.alto + PEANA_GLADIADOR + 2.2 });
  }
  cajas.push(cajaDeEsquinas(119.9, 120.9, -7, 7, E.alto + 3.4, { y0: E.alto }));
  for (let k = 0; k < 3; k++) cajas.push(cajaDeEsquinas(123, 123.15, -4 + k * 3, -2.9 + k * 3, E.alto + 1.8, { y0: E.alto }));
  // La cuadriga (la caja con sus ruedas, la lanza y el yugo) y los grupos de ánforas.
  const Q = CUADRIGA_ROMA;
  cajas.push(cajaDeEsquinas(Q.x - 1.15, Q.x + 1.15, Q.z - 1.2, Q.z + 0.4, 2), cajaDeEsquinas(Q.x - 0.1, Q.x + 0.1, Q.z + 0.4, Q.z + 4.4, 1.15, { y0: 0.8 }), cajaDeEsquinas(Q.x - 1.2, Q.x + 1.2, Q.z + 4.4, Q.z + 4.6, 1.15, { y0: 0.8 }));
  cajas.push(...ANFORAS_ROMA.map(([x, z, y0]) => cajaDeEsquinas(x - 0.35, x + 1.25, z - 0.35, z + 1.25, y0 + 1.45, { y0 })));
  return { cajas, postes };
})();

/* ---------- La subida ---------- */

export type SalienteRoma = SalienteCara;

export interface Coliseo {
  indice: number;
  base: number;
  /** La plataforma de arriba (m): el «rellano» de este tramo. */
  rellano: number;
  salientes: SalienteRoma[];
}

/** La cara (z) a la altura de un saliente: sale hacia −z desde ahí. */
export function zCaraSalienteRoma(s: SalienteRoma): number {
  return caraRoma(s.y).z;
}

/** Lo grueso de las cornisas, de los tablones del andamio y de la plataforma de arriba (m), como se dibujan (decisión 088). */
export const GROSOR_CORNISA = 0.9;
export const GROSOR_TABLON = 0.35;
export const GROSOR_ARRIBA_ROMA = 0.5;
/** Las plataformas del andamio y la de arriba, con su grosor (decisión 088). Marco de Roma. */
const TABLONES_ROMA: readonly Losa[] = [...ANDAMIO.plataformas.map((h) => paradaEnPlanta(rectPlataforma(), SUELO_ROMA + h, GROSOR_TABLON)), paradaEnPlanta(ANDAMIO.arriba, CIMA_ROMA, GROSOR_ARRIBA_ROMA)];
/**
 * Las paradas que sobresalen, en planta (para revisar la subida y para que el
 * último saliente de cada trozo asome): las cornisas (por delante de la
 * fachada; dan la vuelta al Coliseo, pero por la subida son casi rectas), las
 * plataformas del andamio y la de arriba. Lo alto del muro no sobresale.
 */
export const PARADAS_EN_PLANTA_ROMA: readonly Losa[] = [
  ...COLISEO.pisos.map((h) => paradaEnPlanta({ x0: -40, x1: 40, z0: Z_FACHADA - COLISEO.cornisa, z1: Z_FACHADA + 0.3 }, SUELO_ROMA + h, GROSOR_CORNISA)),
  ...TABLONES_ROMA,
];

/** Lo grueso de la parada con la cara de arriba en `arriba` que haya en (x, z) (marco de Roma; decisión 088); 0 si ninguna. */
export function grosorParadaRoma(x: number, z: number, arriba: number): number {
  const h = arriba - SUELO_ROMA;
  if (COLISEO.pisos.some((p) => Math.abs(p - h) < 1e-6)) {
    const d = distanciaElipse(x, z);
    return d >= -0.3 && d <= COLISEO.cornisa ? GROSOR_CORNISA : 0;
  }
  return grosorEnParadas(TABLONES_ROMA, x, z, arriba);
}

/** La subida para una semilla (la misma para todos los de una sala): un trozo entre cada dos paradas. */
export function generarColiseo(semilla: number): Coliseo {
  const azar: Azar = crearAzar(derivarSemilla(semilla, INDICE_ROMA));
  const paradas = [BASE_ROMA, ...PARADAS_ROMA.map((p) => p.y)];
  const salientes: SalienteRoma[] = [];
  const borde = (y: number) => {
    const p = PARADAS_EN_PLANTA_ROMA.find((q) => Math.abs(q.y - y) < 1e-6);
    return p && { borde: p.z0, grosor: p.grosor };
  };
  for (let i = 0; i < paradas.length - 1; i++) salientes.push(...trozoEnCara(azar, paradas[i]!, paradas[i + 1]!, caraRoma, centroZigzagRoma, borde(paradas[i + 1]!)));
  return { indice: INDICE_ROMA, base: BASE_ROMA, rellano: CIMA_ROMA, salientes };
}

/** ¿(x, z) cae encima del saliente? (marco de Roma) */
export function sobreSalienteRoma(s: SalienteRoma, x: number, z: number, margen = 0): boolean {
  const zc = zCaraSalienteRoma(s);
  return Math.abs(x - s.u) <= s.ancho / 2 + margen && z <= zc + margen && z >= zc - s.fondo - margen;
}

/**
 * Lo más alto que se pisa debajo de (x, z) sin pasar de `techo` (marco de
 * Roma): la plaza (y la arena), la rampa del Portal de llegada, las
 * cornisas, lo alto del muro, las plataformas del andamio, la de arriba, la
 * rampa del Portal hacia El Cairo y los salientes. Todo se atraviesa desde
 * abajo.
 */
export function alturaSueloRomaLocal(t: Coliseo, x: number, z: number, techo: number): number {
  let mejor = techo >= SUELO_ROMA ? SUELO_ROMA : -Infinity;
  // Encima del Arco, de las Vespas, del Fiat o de una peana (decisión 083).
  mejor = Math.max(mejor, SUELO_ROMA + sueloObstaculos(OBSTACULOS_ROMA, x, z, techo - SUELO_ROMA));
  const ml = aMarcoDeLlegada(x, z);
  const rampaLlegada = alturaRampaPortal(ml.x, ml.z) + LLEGADA_SOBRE_MADRID;
  if (rampaLlegada <= techo && rampaLlegada > mejor) mejor = rampaLlegada;
  const d = distanciaElipse(x, z);
  // Las cornisas: una franja alrededor por fuera del muro. Lo alto del muro, encima de su grueso.
  for (const h of COLISEO.pisos) {
    const y = SUELO_ROMA + h;
    if (y <= techo && y > mejor && d >= -0.3 && d <= COLISEO.cornisa) mejor = y;
  }
  const yMuro = SUELO_ROMA + COLISEO.atico;
  if (yMuro <= techo && yMuro > mejor && d <= 0 && d >= -COLISEO.muro) mejor = yMuro;
  // Dentro: las gradas, el hipogeo, el escenario y su rampa (decisión 078).
  if (d < -COLISEO.muro + 0.5) mejor = Math.max(mejor, alturaArena(x, z, d, techo));
  for (const h of ANDAMIO.plataformas) {
    const y = SUELO_ROMA + h;
    if (y <= techo && y > mejor && dentro(rectPlataforma(), x, z)) mejor = y;
  }
  if (CIMA_ROMA <= techo && dentro(ANDAMIO.arriba, x, z)) {
    mejor = Math.max(mejor, CIMA_ROMA);
    const rampa = alturaRampaElCairo(x, z);
    if (rampa <= techo && rampa > mejor) mejor = rampa;
  }
  for (const s of t.salientes) if (s.y <= techo && s.y > mejor && sobreSalienteRoma(s, x, z)) mejor = s.y;
  return mejor;
}

/**
 * Por dónde no se pasa (marco de Roma): el muro del Coliseo (su grueso, de
 * la plaza al ático: ni desde fuera ni desde la arena), la torre del
 * andamio, el pretil de la plataforma de arriba (menos por el sur, el de la
 * subida), las barandillas de los dos Portales y los bordes de la plaza.
 */
export function limiteRomaLocal(p: { x: number; z: number }, y: number, salidaAbierta = false): { nx: number; nz: number } | null {
  const h = y - SUELO_ROMA;
  let choque: { nx: number; nz: number } | null = null;
  // El Arco de Constantino, los árboles, los vehículos, la grúa y lo de la arena (decisión 083).
  if (h < 35) choque = fueraDeObstaculos(OBSTACULOS_ROMA, p, h) ?? choque;
  if (h >= -1 && h < COLISEO.atico) {
    const d = distanciaElipse(p.x, p.z);
    const R = RADIO_CUERPO;
    const borde = PUERTAS_COLISEO.ancho / 2 - R;
    if (d > -COLISEO.muro - R && d < R && h < PUERTAS_COLISEO.alto && enPuertaColiseo(p.x, p.z)) {
      // En el túnel de una puerta (decisión 078): solo chocan sus lados.
      if (Math.abs(p.z) > borde) [p.z, choque] = [Math.sign(p.z) * borde, { nx: 0, nz: Math.sign(p.z) }];
    } else if (d > -COLISEO.muro - R && d < R) {
      // Dentro del muro: fuera por el lado más cercano (hacia la plaza o hacia la arena), a lo largo de la línea al centro.
      const r = Math.hypot(p.x, p.z) || 1;
      const nx = p.x / r;
      const nz = p.z / r;
      const salir = d > -COLISEO.muro / 2 ? R - d : -(COLISEO.muro + R + d);
      p.x += nx * salir;
      p.z += nz * salir;
      choque = salir > 0 ? { nx: -nx, nz: -nz } : { nx, nz };
    }
  }
  // Dentro del anfiteatro: las gradas, el hipogeo y el escenario.
  if (h >= -1 && h < GRADAS.escalones * GRADAS.alto && distanciaElipse(p.x, p.z) < -COLISEO.muro + RADIO_CUERPO) choque = limiteArena(p, h) ?? choque;
  if (h >= COLISEO.atico - 0.5 && h < ANDAMIO.cima) {
    choque = fueraDeRectangulo(p, { x0: ANDAMIO.x0, x1: ANDAMIO.x1, z0: ANDAMIO.z0, z1: ANDAMIO.z1 }) ?? choque;
  }
  // El pretil de la plataforma de arriba (por los lados y por detrás).
  const A = ANDAMIO.arriba;
  if (y >= CIMA_ROMA - 0.3 && y <= CIMA_ROMA + 1.1 && dentro(A, p.x, p.z, 1)) {
    if (p.x < A.x0 + RADIO_CUERPO) [p.x, choque] = [A.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
    if (p.x > A.x1 - RADIO_CUERPO) [p.x, choque] = [A.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
    if (p.z > A.z1 - RADIO_CUERPO) [p.z, choque] = [A.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  }
  // Las barandillas y zapatas de los dos Portales.
  const portales: [(x: number, z: number) => { x: number; z: number }, (x: number, z: number) => { x: number; z: number }, number, number][] = [
    [aMarcoDeElCairo, deMarcoDeElCairo, ARRIBA_SOBRE_MADRID, 1],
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
  const b = BORDES_ROMA;
  if (p.x < b.x0 + RADIO_CUERPO) [p.x, choque] = [b.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
  if (p.x > b.x1 - RADIO_CUERPO) [p.x, choque] = [b.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
  if (p.z < b.z0 + RADIO_CUERPO) [p.z, choque] = [b.z0 + RADIO_CUERPO, { nx: 0, nz: -1 }];
  if (p.z > b.z1 - RADIO_CUERPO) [p.z, choque] = [b.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  return choque;
}

/* ---------- En el mundo ---------- */

/** Lo que se pisa en Roma (o −∞ fuera). */
export function alturaSueloRoma(t: Coliseo, x: number, z: number, techo: number): number {
  if (!enRoma(x, z)) return -Infinity;
  const l = aLocalRoma(x, z);
  return alturaSueloRomaLocal(t, l.x, l.z, techo);
}

/** El límite de Roma en el mundo. */
export const limiteRoma: Limite = (p, y, abiertos) => {
  const l = aLocalRoma(p.x, p.z);
  const choque = limiteRomaLocal(l, y, abiertos?.roma);
  if (!choque) return null;
  const v = aMundoRoma(l.x, l.z);
  p.x = v.x;
  p.z = v.z;
  return choque;
};

/* ---------- Fragmentos ---------- */

/** Un fragmento por tercio, flotando sobre un saliente (ids 80, 81, 82), en el marco de Roma. */
export function generarFragmentosColiseo(semilla: number, t: Coliseo, fragmentosPorTramo: number): { id: number; x: number; y: number; z: number }[] {
  const azar = crearAzar(derivarSemilla(semilla, 1000 + t.indice));
  const alto = t.rellano - t.base;
  const fragmentos: { id: number; x: number; y: number; z: number }[] = [];
  for (let i = 0; i < fragmentosPorTramo; i++) {
    const desde = t.base + (alto * i) / fragmentosPorTramo;
    const hasta = t.base + (alto * (i + 1)) / fragmentosPorTramo;
    const candidatos = t.salientes.filter((s) => s.y > desde + 5 && s.y < hasta && s.tipo !== 'descansillo');
    if (candidatos.length === 0) continue;
    const s = candidatos[Math.floor(azar() * candidatos.length)]!;
    fragmentos.push({ id: t.indice * 10 + i, x: s.u, y: s.y + 1.2, z: zCaraSalienteRoma(s) - Math.min(0.8, s.fondo / 2) });
  }
  return fragmentos;
}
