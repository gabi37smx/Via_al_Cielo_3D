/*
 * La subida de la PUERTA DE EUROPA, el tramo 5 (880-1100 m) en Madrid (idea
 * I10, decisión 049). LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Se sube la torre de la IZQUIERDA (lado −1) por su cara SUR, la que mira a
 * la plaza: es vertical (un romboide, por la inclinación), y la torre se va
 * desplazando hacia la otra 0,27 m por cada metro de subida. Los SALIENTES
 * (plataformas de acero de limpiar cristales) van en zigzag, siguiendo el
 * medio de la cara, que se mueve con la inclinación. Arriba, la AZOTEA
 * (1100 m) con su pretil por los otros tres lados y, en medio, EL PORTAL
 * (idea I11): un anillo que lleva al siguiente país.
 *
 * Como la cara es vertical, cada saliente sale de ella lo que diga su tipo
 * (como en el pozo). Todo va en el MARCO DE MADRID (x de lado, z al norte;
 * ver madrid.ts) y las alturas, en metros del juego (880 = la plaza).
 */
import { CONFIG } from '../config.ts';
import { crearAzar, derivarSemilla, entre, type Azar } from './azar.ts';
import type { Limite } from './ladera.ts';
import { DESPLOME, SUELO_MADRID, TORRES, aLocalMadrid, aMundoMadrid, alturaSueloMadrid, enMadrid, limiteMadrid, plantaTorre } from './madrid.ts';
import { TIPOS, type TipoSaliente, HUECO_GIRO, LIBRE_SOBRE_GIRO, SUBIDA_TRAS_GIRO, grosorSinCaberDebajo } from './torre.ts';
import { fueraDeRectangulo, type Rectangulo } from './valencia.ts';

/** El tramo de la Puerta de Europa es el quinto (índice 4): de 880 a 1100 m. */
export const INDICE_PUERTA = 4;
/** Donde empieza la subida (la plaza) y donde acaba (la azotea). */
export const BASE_PUERTA = SUELO_MADRID;
export const CIMA_PUERTA = SUELO_MADRID + TORRES.alto;
/** La cara que se sube: la sur de la torre de la izquierda, en z = −fondo/2 (los salientes salen hacia −z). */
export const Z_CARA = -TORRES.fondo / 2;
/** Medio ancho del zigzag (m): la cara mide 48, así quedan 12 m de margen a cada lado. */
export const ANCHO_ZIGZAG_PUERTA = 12;

/** El medio de la cara a la altura `y` (x, m): se mueve hacia la otra torre al subir. */
export function centroCara(y: number): number {
  const p = plantaTorre(-1, y - SUELO_MADRID);
  return (p.x0 + p.x1) / 2;
}

export interface SalientePuerta {
  tipo: TipoSaliente;
  /** Centro a lo largo de la cara (x, m). */
  u: number;
  /** Altura de la cara de arriba (m del juego). */
  y: number;
  ancho: number;
  /** Cuánto sale de la cara hacia −z (m). */
  fondo: number;
  grosor: number;
}

export interface Puerta {
  indice: number;
  base: number;
  /** La azotea (m): el «rellano» de este tramo. */
  rellano: number;
  salientes: SalientePuerta[];
}

const PROBABILIDAD = { bajo: 0.18, alto: 0.15 } as const;

function elegirTipo(azar: Azar, anterior: TipoSaliente | undefined): TipoSaliente {
  const n = azar();
  const tipo: TipoSaliente = n < PROBABILIDAD.bajo ? 'bajo' : n < PROBABILIDAD.bajo + PROBABILIDAD.alto ? 'alto' : 'normal';
  return tipo === 'alto' && anterior === 'alto' ? 'normal' : tipo;
}

/** La subida de la torre para una semilla (la misma para todos los de una sala). */
export function generarPuerta(semilla: number): Puerta {
  const azar = crearAzar(derivarSemilla(semilla, INDICE_PUERTA));
  const salientes: SalientePuerta[] = [];
  const { subida: [NMIN, NMAX] } = TIPOS.normal;
  let y = BASE_PUERTA;
  let sentido = azar() < 0.5 ? -1 : 1;
  let anterior: SalientePuerta | undefined;

  for (;;) {
    const resto = CIMA_PUERTA - y;
    if (resto <= NMAX) break;
    let tipo: TipoSaliente;
    // ¿Toca dar la vuelta? Si el siguiente se pasaría del zigzag en el sentido en que va.
    const medio = centroCara(y + 2.5);
    if (anterior && anterior.tipo !== 'descansillo' && (anterior.u + sentido * (anterior.ancho / 2 + 3) - medio) * sentido > ANCHO_ZIGZAG_PUERTA) {
      tipo = 'descansillo';
    } else if (resto <= 8) {
      tipo = 'normal';
    } else {
      // Tras el giro, uno normal: uno bajo quedaría encima del de antes del descansillo (decisión 085).
      tipo = anterior && anterior.tipo !== 'descansillo' ? elegirTipo(azar, anterior.tipo) : 'normal';
    }
    const girar = anterior?.tipo === 'descansillo';

    let [min, max] = TIPOS[tipo].subida;
    if (resto <= 8) {
      // Los últimos: que el hueco hasta la azotea también mida 2-3 m.
      if (resto <= NMAX * 2) {
        min = Math.max(NMIN, resto - NMAX);
        max = Math.min(NMAX, resto - NMIN);
      } else {
        max = Math.min(NMAX, resto - NMIN * 2);
      }
    } else {
      max = Math.min(max, resto - NMIN * 2);
      min = Math.min(min, max);
    }
    const m = TIPOS[tipo];
    // El descansillo deja sitio hasta arriba para que el siguiente, el del
    // giro, suba lo suyo (si no, quedaría encima del de antes; decisión 085).
    if (tipo === 'descansillo' && resto - NMIN - SUBIDA_TRAS_GIRO >= min) max = Math.min(max, resto - NMIN - SUBIDA_TRAS_GIRO);
    // Tras el giro, más alto: no tapa el salto del de antes al descansillo (decisión 085).
    if (girar) min = Math.min(Math.max(min, SUBIDA_TRAS_GIRO), max);
    const desde = y;
    y += entre(azar, min, max);
    const ancho = tipo === 'descansillo' ? entre(azar, 3, 3.8) : entre(azar, m.ancho[0], m.ancho[1]);
    // Tras el giro, su cara de abajo a más de un cuerpo del descansillo: si no sube bastante, más fino (decisión 085).
    // …y que no se quepa debajo de él (decisión 117): entre las dos cosas, su cara de abajo queda entre 1,85 y 2,3 m sobre el descansillo.
    const grosor = grosorSinCaberDebajo(y - desde, Math.min(entre(azar, m.grosor[0], m.grosor[1]), girar && anterior ? Math.max(y - anterior.y - LIBRE_SOBRE_GIRO, 0.2) : Infinity));
    const fondo = entre(azar, m.fondo[0], m.fondo[1]);

    let u: number;
    if (!anterior) {
      u = centroCara(y) + entre(azar, -1.5, 1.5);
    } else if (girar) {
      sentido = -sentido;
      u = anterior.u + sentido * (anterior.ancho / 2 + entre(azar, HUECO_GIRO[0], HUECO_GIRO[1]) + ancho / 2);
    } else {
      const hueco = entre(azar, m.hueco[0], m.hueco[1]);
      u = anterior.u + sentido * (anterior.ancho / 2 + hueco + ancho / 2);
    }
    const s: SalientePuerta = { tipo, u, y, ancho, fondo, grosor };
    salientes.push(s);
    anterior = s;
  }
  return { indice: INDICE_PUERTA, base: BASE_PUERTA, rellano: CIMA_PUERTA, salientes };
}

/* ---------- La azotea y el Portal ---------- */

/** La azotea: la planta de la torre arriba del todo. */
export const AZOTEA: Rectangulo = plantaTorre(-1, TORRES.alto);

/**
 * El Portal (idea I11), en la azotea, como en el dibujo de Gabi: una RAMPA
 * pequeña sube desde la azotea a una PASARELA elevada que cruza un anillo de
 * pie, de cara a la subida (al sur). El anillo va alto, en sus SOPORTES, para
 * que las marcas de abajo queden en el aire y no hundidas en el suelo.
 * `x, z`: su centro; `radio`: hasta el borde de dentro del anillo; `aro`: lo
 * ancho que es el aro (plano, con las marcas incrustadas); `grueso`: su fondo
 * (en z). La pasarela: lo alta que va sobre la azotea, su ancho y lo que
 * sigue detrás del anillo (un balcón). La rampa: lo que mide en planta.
 */
export const PORTAL = {
  x: (AZOTEA.x0 + AZOTEA.x1) / 2,
  z: 6,
  radio: 3.8,
  aro: 1.75,
  grueso: 0.9,
  pasarela: { alto: 2.6, ancho: 2.4, detras: 3 },
  rampa: { largo: 11 },
} as const;

/** La altura de la pasarela del Portal (m del juego): se cruza el anillo de pie en ella. */
export const ALTURA_PASARELA = CIMA_PUERTA + PORTAL.pasarela.alto;
/** El centro del anillo, sobre la azotea (m): el borde de dentro, justo encima de la pasarela. */
export const CENTRO_ANILLO = PORTAL.pasarela.alto + PORTAL.radio + 0.02;

/** La rampa: sube de la azotea (por su lado sur) a la pasarela (por el norte). */
export const RAMPA: Rectangulo = {
  x0: PORTAL.x - PORTAL.pasarela.ancho / 2,
  x1: PORTAL.x + PORTAL.pasarela.ancho / 2,
  z0: PORTAL.z - PORTAL.grueso / 2 - PORTAL.rampa.largo,
  z1: PORTAL.z - PORTAL.grueso / 2,
};

/** La pasarela: desde lo alto de la rampa, cruza el anillo y acaba en el balcón de detrás. */
export const PASARELA: Rectangulo = {
  x0: RAMPA.x0,
  x1: RAMPA.x1,
  z0: RAMPA.z1,
  z1: PORTAL.z + PORTAL.grueso / 2 + PORTAL.pasarela.detras,
};

/** Lo alto de las barandillas de la rampa y la pasarela (m): se pueden saltar. */
export const BARANDILLA_PORTAL = 1;

/**
 * Los SOPORTES del anillo: dos patas abajo a cada lado, a 40° del punto más
 * bajo (entre las marcas). `dx`: lo que se separan del medio; los rectángulos,
 * sus zapatas en la azotea (no se atraviesan).
 */
export const SOPORTE_PORTAL = { angulo: (Math.PI * 2) / 9, dx: Math.sin((Math.PI * 2) / 9) * (PORTAL.radio + PORTAL.aro - 0.15) } as const;
export const SOPORTES_PORTAL: readonly Rectangulo[] = [-1, 1].map((lado) => ({
  x0: PORTAL.x + lado * SOPORTE_PORTAL.dx - 0.7,
  x1: PORTAL.x + lado * SOPORTE_PORTAL.dx + 0.7,
  z0: PORTAL.z - 0.8,
  z1: PORTAL.z + 0.8,
}));

/**
 * Las ciudades del juego, en el orden del 2D (CATALOGO_PANTALLAS), con lo que
 * se lee en su marca del Portal (sin repetir ninguna).
 */
export const CIUDADES = [
  { nombre: 'València', marca: 'V' },
  { nombre: 'Madrid', marca: 'M' },
  { nombre: 'París', marca: 'P' },
  { nombre: 'Londres', marca: 'L' },
  { nombre: 'Nueva York', marca: 'NY' },
  { nombre: 'Roma', marca: 'R' },
  { nombre: 'El Cairo', marca: 'C' },
  { nombre: 'Tokio', marca: 'T' },
  { nombre: 'Río', marca: 'RÍO' },
  { nombre: 'Sídney', marca: 'S' },
  { nombre: 'Marrakech', marca: 'MK' },
  { nombre: 'Machu Picchu', marca: 'MP' },
  { nombre: 'Rusia', marca: 'RU' },
  { nombre: 'Grecia', marca: 'G' },
  { nombre: 'China', marca: 'CH' },
  { nombre: 'India', marca: 'I' },
  { nombre: 'México', marca: 'MX' },
  { nombre: 'Canadá', marca: 'CA' },
  { nombre: 'Turquía', marca: 'TR' },
  { nombre: 'Antártida', marca: 'A' },
  { nombre: 'Alemania', marca: 'AL' },
] as const;

export type Ciudad = (typeof CIUDADES)[number];

/** Cuántas marcas tiene el anillo: las ciudades van por TANDAS de 9 (todas no caben). */
export const MARCAS_POR_TANDA = 9;

/**
 * Las marcas del Portal con `visitadas` ciudades ya vistas (decisión 050): la
 * tanda de 9 en la que está la siguiente ciudad adonde se va. Al completar
 * una tanda (después de Río), el anillo pasa a la siguiente (de Sídney en
 * adelante). En la última sobran huecos: van vacíos (null).
 * `cual`: esa tanda, aunque ya esté completa (el Portal por el que se llega a
 * Río, con sus 9 marcas encendidas; decisión 130).
 */
export function marcasPortal(visitadas: number, cual?: number): { tanda: number; ciudades: (Ciudad | null)[]; encendidas: number } {
  const ultima = Math.ceil(CIUDADES.length / MARCAS_POR_TANDA) - 1;
  const tanda = cual ?? Math.min(Math.floor(Math.max(visitadas, 0) / MARCAS_POR_TANDA), ultima);
  const desde = tanda * MARCAS_POR_TANDA;
  const ciudades = Array.from({ length: MARCAS_POR_TANDA }, (_, i) => CIUDADES[desde + i] ?? null);
  return { tanda, ciudades, encendidas: Math.min(Math.max(visitadas - desde, 0), MARCAS_POR_TANDA) };
}

/**
 * Dónde va cada marca alrededor del anillo (rad, en el plano x-y; 0 = +x).
 * No dan la vuelta entera: dejan libre ABAJO un hueco de 120° (lo que tapa
 * la rampa y donde van los soportes). Van como en un reloj de aguja, de 30
 * en 30°: la primera, abajo a la izquierda según se llega (la izquierda de
 * quien mira es +x) y suben por arriba hasta abajo a la derecha.
 */
export const HUECO_MARCAS = (Math.PI * 2) / 3;
/**
 * Las marcas van INCRUSTADAS en el aro (Gabi: «el triángulo incrustado dentro
 * del círculo del portal»): el triángulo, cerca del borde de dentro y
 * apuntando al centro (`RADIO_MARCA`, de `TAM_MARCA` m del centro a cada
 * punta); su letra, en el aro, por fuera de él (`RADIO_LETRA`, en una casilla
 * de `TAM_LETRA` m).
 */
export const RADIO_MARCA = PORTAL.radio + 0.55;
export const TAM_MARCA = 0.5;
export const RADIO_LETRA = PORTAL.radio + 1.25;
/** Lo que mide la casilla de cada letra (m): grande, para leerla desde la azotea. */
export const TAM_LETRA = 0.85;
export function anguloMarca(i: number): number {
  const arco = Math.PI * 2 - HUECO_MARCAS;
  return -Math.PI / 2 + HUECO_MARCAS / 2 + (arco * i) / (MARCAS_POR_TANDA - 1);
}

function dentro(r: Rectangulo, x: number, z: number, margen = 0): boolean {
  return x >= r.x0 - margen && x <= r.x1 + margen && z >= r.z0 - margen && z <= r.z1 + margen;
}

/** ¿(x, z) cae encima del saliente? (marco de Madrid) */
export function sobreSalientePuerta(s: SalientePuerta, x: number, z: number, margen = 0): boolean {
  return Math.abs(x - s.u) <= s.ancho / 2 + margen && z <= Z_CARA + margen && z >= Z_CARA - s.fondo - margen;
}

/** ¿(x, z) está sobre la azotea? */
export function sobreAzotea(x: number, z: number, margen = 0): boolean {
  return dentro(AZOTEA, x, z, margen);
}

/** Lo alto de la rampa o la pasarela del Portal en (x, z) (m del juego), o −∞ si no está encima. */
export function alturaRampaPortal(x: number, z: number): number {
  if (dentro(PASARELA, x, z)) return ALTURA_PASARELA;
  if (dentro(RAMPA, x, z)) return CIMA_PUERTA + (PORTAL.pasarela.alto * (z - RAMPA.z0)) / PORTAL.rampa.largo;
  return -Infinity;
}

/**
 * Lo más alto que se pisa de la torre debajo de (x, z) sin pasar de `techo`
 * (marco de Madrid): los salientes, la azotea y la rampa y la pasarela del
 * Portal (por debajo de la pasarela se puede pasar).
 */
export function alturaSueloPuerta(p: Puerta, x: number, z: number, techo: number): number {
  let mejor = -Infinity;
  if (p.rellano <= techo && sobreAzotea(x, z)) {
    mejor = p.rellano;
    const rampa = alturaRampaPortal(x, z);
    if (rampa <= techo && rampa > mejor) mejor = rampa;
  }
  for (const s of p.salientes) {
    if (s.y <= techo && s.y > mejor && sobreSalientePuerta(s, x, z)) mejor = s.y;
  }
  return mejor;
}

const RADIO_CUERPO = CONFIG.escalador.radio;

/**
 * En la azotea, el pretil: no se cae por los lados norte, este y oeste (el
 * sur, el de la subida, queda abierto). Devuelve hacia dónde queda, o null.
 */
export function pretilAzotea(p: { x: number; z: number }, y: number): { nx: number; nz: number } | null {
  if (y < CIMA_PUERTA - 0.3 || !sobreAzotea(p.x, p.z, 1)) return null;
  const a = AZOTEA;
  let choque: { nx: number; nz: number } | null = null;
  if (p.x < a.x0 + RADIO_CUERPO) [p.x, choque] = [a.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
  if (p.x > a.x1 - RADIO_CUERPO) [p.x, choque] = [a.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
  if (p.z > a.z1 - RADIO_CUERPO) [p.z, choque] = [a.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  return choque;
}

/** Hasta qué altura sobre la azotea la rampa se trata como maciza por fuera (m): más alta, por debajo se pasa. */
const RAMPA_MACIZA = 2.2;

/**
 * La rampa y la pasarela del Portal, con sus barandillas (marco de Madrid):
 * - Encima, no se cae por los lados ni por el fondo del balcón, salvo que
 *   salte por encima de la barandilla (como en la plaza).
 * - Por fuera, desde la azotea, la parte baja de la rampa no se atraviesa
 *   (por debajo de la pasarela, que va alta, sí se pasa); tampoco las
 *   zapatas de los soportes.
 * Devuelve hacia dónde queda lo que choca, o null.
 */
export function barandillaPortal(p: { x: number; z: number }, y: number, ojoCerrado = true): { nx: number; nz: number } | null {
  // El aro (y, cerrado, el ojo) llega más alto que las barandillas (decisión 089).
  const aro = fueraDelAro(p, y, ojoCerrado);
  if (y < CIMA_PUERTA - 0.3 || y > ALTURA_PASARELA + BARANDILLA_PORTAL + 0.5) return aro;
  let choque: { nx: number; nz: number } | null = aro;
  const r = RADIO_CUERPO;
  const P = PASARELA;
  const zDentro = Math.min(Math.max(p.z, RAMPA.z0), P.z1);
  const s = alturaRampaPortal(PORTAL.x, zDentro);
  const dentroEnX = p.x >= P.x0 && p.x <= P.x1;
  if (dentroEnX && p.z >= RAMPA.z0 && p.z <= P.z1 && y >= s - 0.05 && y < s + BARANDILLA_PORTAL) {
    // Encima: las barandillas de los lados y la del fondo.
    if (p.x < P.x0 + r) [p.x, choque] = [P.x0 + r, { nx: -1, nz: 0 }];
    if (p.x > P.x1 - r) [p.x, choque] = [P.x1 - r, { nx: 1, nz: 0 }];
    if (p.z > P.z1 - r) [p.z, choque] = [P.z1 - r, { nx: 0, nz: 1 }];
  } else if (y < s + BARANDILLA_PORTAL && y + CONFIG.escalador.alto > s && tocaBarandillaPorFuera(p)) {
    // Por fuera, a su altura (decisión 089): las barandillas son paredes finas y no se atraviesan
    // tampoco desde fuera (antes, al llegar por detrás o de lado, se le metía dentro).
    choque = fueraDeLasBarandillas(p);
  } else if (y < s - 0.05 && y < CIMA_PUERTA + RAMPA_MACIZA) {
    // Por fuera: la parte baja de la rampa, maciza; se sale por el lado más cercano en x.
    const zMaciza = RAMPA.z0 + (RAMPA_MACIZA / PORTAL.pasarela.alto) * PORTAL.rampa.largo;
    if (p.z > RAMPA.z0 && p.z < zMaciza && p.x > P.x0 - r && p.x < P.x1 + r) {
      if (p.x < PORTAL.x) [p.x, choque] = [P.x0 - r, { nx: 1, nz: 0 }];
      else [p.x, choque] = [P.x1 + r, { nx: -1, nz: 0 }];
    }
  }
  if (y < CIMA_PUERTA + 1.5) for (const z of SOPORTES_PORTAL) choque = fueraDeRectangulo(p, z) ?? choque;
  return choque;
}

/** ¿Está, desde fuera, a menos de su radio de las barandillas de los lados o de la del fondo? */
function tocaBarandillaPorFuera(p: { x: number; z: number }): boolean {
  const q = { ...p };
  return fueraDeLasBarandillas(q) !== null;
}

/** Desde fuera, contra las barandillas de los lados y la del fondo del balcón: le saca hacia fuera (o null si no las toca). */
function fueraDeLasBarandillas(p: { x: number; z: number }): { nx: number; nz: number } | null {
  const r = RADIO_CUERPO;
  const P = PASARELA;
  let choque: { nx: number; nz: number } | null = null;
  const alLado = p.z > RAMPA.z0 && p.z < P.z1 + r;
  if (alLado && p.x > P.x0 - r && p.x < P.x0) [p.x, choque] = [P.x0 - r, { nx: 1, nz: 0 }];
  if (alLado && p.x < P.x1 + r && p.x > P.x1) [p.x, choque] = [P.x1 + r, { nx: -1, nz: 0 }];
  if (p.x > P.x0 - r && p.x < P.x1 + r && p.z > P.z1 && p.z < P.z1 + r) [p.z, choque] = [P.z1 + r, { nx: 0, nz: -1 }];
  return choque;
}

/**
 * EL ARO Y EL OJO (decisión 089; Gabi: «atravieso el ojo cerrado, el círculo y
 * las barandas de atrás del Portal»). El aro, de pie en el plano x-y, no se
 * atraviesa nunca: si el cuerpo (de un escalón sobre los pies a lo alto de
 * él, y su radio a cada lado) toca la arandela, se le saca por delante o por
 * detrás. Con el ojo CERRADO (el diafragma de láminas), tampoco el disco de
 * dentro; abierto, se pasa por el medio (y así se entra en el Portal).
 */
function fueraDelAro(p: { x: number; z: number }, y: number, conOjo: boolean): { nx: number; nz: number } | null {
  const r = RADIO_CUERPO;
  const medio = PORTAL.grueso / 2 + r;
  const dz = p.z - PORTAL.z;
  if (Math.abs(dz) >= medio) return null;
  // El cuerpo visto de frente (en el plano del aro), desde el centro del anillo.
  const centro = CIMA_PUERTA + CENTRO_ANILLO;
  const x0 = p.x - r - PORTAL.x;
  const x1 = p.x + r - PORTAL.x;
  const y0 = y + CONFIG.escalador.escalon - centro;
  const y1 = y + CONFIG.escalador.alto - centro;
  const cerca = Math.hypot(Math.min(Math.max(0, x0), x1), Math.min(Math.max(0, y0), y1));
  const lejos = Math.hypot(Math.max(Math.abs(x0), Math.abs(x1)), Math.max(Math.abs(y0), Math.abs(y1)));
  const fuera = PORTAL.radio + PORTAL.aro;
  if (cerca >= fuera || (!conOjo && lejos <= PORTAL.radio)) return null;
  // Por delante o por detrás, por donde esté más cerca.
  const s = dz >= 0 ? 1 : -1;
  p.z = PORTAL.z + s * medio;
  return { nx: 0, nz: -s };
}

/* ---------- La llave y la apertura del Portal ---------- */

/**
 * El Portal está CERRADO (con su diafragma de láminas) hasta que llega quien
 * lleva los 3 fragmentos de Madrid: además de la vida, son la LLAVE (Gabi).
 * Cuántos de esos 3 lleva, de los fragmentos recogidos.
 */
export function llavesPortal(recogidos: readonly number[]): number {
  return recogidos.filter((id) => Math.floor(id / 10) === INDICE_PUERTA).length;
}

/** Cuántas llaves hacen falta: los fragmentos de un tramo. */
export const LLAVES_PORTAL = 3;

/** A cuánto de la rampa se abre (m): con tiempo para ver el estallido antes de subir (Gabi: «a unos 5 m»). */
export const DISTANCIA_APERTURA = 5;

/**
 * ¿Se acerca a la rampa? En la azotea, a menos de `DISTANCIA_APERTURA` m de
 * la rampa o la pasarela (o ya encima). Ahí se abre si lleva la llave.
 */
export function llegaALaRampa(x: number, y: number, z: number): boolean {
  if (y < CIMA_PUERTA - 0.3) return false;
  const dx = Math.max(RAMPA.x0 - x, 0, x - RAMPA.x1);
  const dz = Math.max(RAMPA.z0 - z, 0, z - PASARELA.z1);
  return Math.hypot(dx, dz) <= DISTANCIA_APERTURA;
}

/**
 * Cómo se abre (s y m): primero el diafragma (`iris`); luego el ESTALLIDO,
 * una columna de energía que sale por encima de toda la rampa (`largo`: del
 * anillo al pie de la rampa, Gabi: «que ocupe toda la rampa, como en la
 * serie») y vuelve; después se queda el remolino. `encender`: lo que tarda
 * en aparecer el remolino.
 */
export const APERTURA = { iris: 1.6, estallido: 2.2, largo: PORTAL.grueso / 2 + PORTAL.rampa.largo, encender: 0.25 } as const;

export interface FaseApertura {
  /** El diafragma: 0 cerrado, 1 abierto del todo. */
  iris: number;
  /** El remolino: 0 apagado, 1 encendido. */
  remolino: number;
  /** Lo que sale la columna de energía (m): 0 sin salir. */
  estallido: number;
  /** Ya se puede cruzar. */
  abierto: boolean;
}

function suave(u: number): number {
  const v = Math.min(Math.max(u, 0), 1);
  return v * v * (3 - 2 * v);
}

/** Cómo está el Portal a los `t` s de empezar a abrirse (t < 0: cerrado). */
export function faseApertura(t: number): FaseApertura {
  if (t < 0) return { iris: 0, remolino: 0, estallido: 0, abierto: false };
  const A = APERTURA;
  const iris = suave(t / A.iris);
  const remolino = suave((t - A.iris) / A.encender);
  // La columna sale deprisa, se queda un momento y vuelve más despacio.
  const u = (t - A.iris) / A.estallido;
  const estallido = u <= 0 || u >= 1 ? 0 : A.largo * (u < 0.25 ? suave(u / 0.25) : u < 0.4 ? 1 : 1 - suave((u - 0.4) / 0.6));
  return { iris, remolino, estallido, abierto: t >= A.iris + A.estallido * 0.5 };
}

/** ¿Entra por el Portal? De pie en la pasarela (o casi) y dentro del anillo, de lado a lado. */
export function tocaPortal(x: number, y: number, z: number): boolean {
  return Math.abs(x - PORTAL.x) <= PORTAL.radio - 0.6 && Math.abs(z - PORTAL.z) <= 0.6 && y >= ALTURA_PASARELA - 0.3 && y <= ALTURA_PASARELA + PORTAL.radio;
}

/** ¿Está junto a la cara de la subida (o encima, subiendo)? Ahí la cámara va detrás, mirando a la cara (+z). */
export function enCaraPuerta(x: number, z: number, y: number): boolean {
  if (y < SUELO_MADRID - 1) return false;
  const p = plantaTorre(-1, Math.min(Math.max(y - SUELO_MADRID, 0), TORRES.alto));
  return z < Z_CARA + 1 && z > Z_CARA - 40 && x > p.x0 - 20 && x < p.x1 + 20;
}

/* ---------- Madrid con la torre (en el mundo) ---------- */

/** El suelo de Madrid con la subida de la torre: la plaza, la estación, la escalera, los salientes y la azotea. */
export function alturaSueloMadridConPuerta(p: Puerta, x: number, z: number, techo: number): number {
  if (!enMadrid(x, z)) return -Infinity;
  const l = aLocalMadrid(x, z);
  return Math.max(alturaSueloMadrid(x, z, techo), alturaSueloPuerta(p, l.x, l.z, techo));
}

/** El límite de Madrid con el pretil de la azotea y las barandillas y soportes del Portal. */
export const limiteMadridConPuerta: Limite = (p, y, abiertos) => {
  const choque = limiteMadrid(p, y);
  const l = aLocalMadrid(p.x, p.z);
  const pretil = barandillaPortal(l, y, !abiertos?.madrid) ?? pretilAzotea(l, y);
  if (!pretil) return choque;
  const vuelta = aMundoMadrid(l.x, l.z);
  p.x = vuelta.x;
  p.z = vuelta.z;
  return pretil;
};

/* ---------- Fragmentos ---------- */

/** Un fragmento por tercio, flotando sobre un saliente (ids 40, 41, 42), en el marco de Madrid. */
export function generarFragmentosPuerta(semilla: number, p: Puerta, fragmentosPorTramo: number): { id: number; x: number; y: number; z: number }[] {
  const azar = crearAzar(derivarSemilla(semilla, 1000 + p.indice));
  const alto = p.rellano - p.base;
  const fragmentos: { id: number; x: number; y: number; z: number }[] = [];
  for (let i = 0; i < fragmentosPorTramo; i++) {
    const desde = p.base + (alto * i) / fragmentosPorTramo;
    const hasta = p.base + (alto * (i + 1)) / fragmentosPorTramo;
    const candidatos = p.salientes.filter((s) => s.y > desde + 5 && s.y < hasta && s.tipo !== 'descansillo');
    if (candidatos.length === 0) continue;
    const s = candidatos[Math.floor(azar() * candidatos.length)]!;
    fragmentos.push({ id: p.indice * 10 + i, x: s.u, y: s.y + 1.2, z: Z_CARA - Math.min(0.8, s.fondo / 2) });
  }
  return fragmentos;
}

/** Para las pruebas: lo que se desplaza la cara por cada metro (la inclinación). */
export const DESPLOME_CARA = DESPLOME;
