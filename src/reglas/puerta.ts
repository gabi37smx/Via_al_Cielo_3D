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
import { TIPOS, type TipoSaliente } from './torre.ts';
import type { Rectangulo } from './valencia.ts';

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
      tipo = anterior ? elegirTipo(azar, anterior.tipo) : 'normal';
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
    y += entre(azar, min, max);
    const ancho = tipo === 'descansillo' ? entre(azar, 3, 3.8) : entre(azar, m.ancho[0], m.ancho[1]);
    const grosor = entre(azar, m.grosor[0], m.grosor[1]);
    const fondo = entre(azar, m.fondo[0], m.fondo[1]);

    let u: number;
    if (!anterior) {
      u = centroCara(y) + entre(azar, -1.5, 1.5);
    } else if (girar) {
      sentido = -sentido;
      u = anterior.u + sentido * (anterior.ancho / 2 + entre(azar, 0.2, 0.9) + ancho / 2) - sentido * anterior.ancho * 0.5;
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
 * El Portal (idea I11), en la azotea: un anillo de pie, de cara a la subida
 * (al sur), sobre una tarima baja (un peldaño). `x, z`: su centro; `radio`:
 * hasta el borde de dentro del anillo; `grueso`: el anillo.
 */
export const PORTAL = {
  x: (AZOTEA.x0 + AZOTEA.x1) / 2,
  z: 6,
  radio: 3.8,
  grueso: 0.9,
  tarima: { ancho: 11, fondo: 5, alto: 0.4 },
} as const;

/** La tarima del Portal (rectángulo en la azotea). */
export const TARIMA: Rectangulo = {
  x0: PORTAL.x - PORTAL.tarima.ancho / 2,
  x1: PORTAL.x + PORTAL.tarima.ancho / 2,
  z0: PORTAL.z - PORTAL.tarima.fondo / 2,
  z1: PORTAL.z + PORTAL.tarima.fondo / 2,
};

/** Las ciudades del juego, en las marcas del Portal: las visitadas se encienden (idea I11). */
export const CIUDADES_PORTAL = ['València', 'Madrid', '?', '?', '?', '?', '?', '?', '?'] as const;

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

/**
 * Lo más alto que se pisa de la torre debajo de (x, z) sin pasar de `techo`
 * (marco de Madrid): los salientes, la azotea y la tarima del Portal.
 */
export function alturaSueloPuerta(p: Puerta, x: number, z: number, techo: number): number {
  let mejor = -Infinity;
  if (p.rellano <= techo && sobreAzotea(x, z)) {
    mejor = p.rellano;
    const tarima = p.rellano + PORTAL.tarima.alto;
    if (tarima <= techo && dentro(TARIMA, x, z)) mejor = tarima;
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

/** ¿Entra por el Portal? De pie en la tarima (o casi) y dentro del anillo, de lado a lado. */
export function tocaPortal(x: number, y: number, z: number): boolean {
  const tarima = CIMA_PUERTA + PORTAL.tarima.alto;
  return Math.abs(x - PORTAL.x) <= PORTAL.radio - 0.6 && Math.abs(z - PORTAL.z) <= 0.6 && y >= tarima - 0.3 && y <= tarima + PORTAL.radio;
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

/** El límite de Madrid con el pretil de la azotea. */
export const limiteMadridConPuerta: Limite = (p, y) => {
  const choque = limiteMadrid(p, y);
  const l = aLocalMadrid(p.x, p.z);
  const pretil = pretilAzotea(l, y);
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
