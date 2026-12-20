/*
 * LA TIENDA COMO UNA PANTALLA (decisión 115; idea I16 de Gabi: «que la tienda
 * sea como otra pantalla, con la ropa y los cachivaches expuestos, como una
 * tienda, y un PNJ como tendero, igual que los vendedores de las ciudades»).
 *
 * «La Cordada»: una sala de 21 × 15 m donde se entra por la puerta del sur
 * (era de 16 × 12: creció con los estilos de la decisión 138; y a lo ancho, 3 m más con la cuerda y los piolets, decisión 143).
 * Lo que se vende (nucleo/tienda.ts) está EXPUESTO:
 * - las camisetas y las de dibujo, en dos percheros en la pared oeste;
 * - los cascos y los gorros, en dos estanterías en la pared este;
 * - a los lados de la puerta, lo del cuello y las gafas, y lo del lobo (con un
 *   lobo sentado al lado, que se prueba lo suyo);
 * - las mochilas, colgadas en la pared del fondo, a la izquierda del mostrador;
 * - los pantalones, colgados en la pared del fondo, a la derecha;
 * - la cuerda y los piolets, cada uno en su panel, en el rincón del fondo;
 * - en medio del fondo, el mostrador con la tendera.
 * Te acercas a una cosa y te la pruebas al momento; se compra (o se pone y
 * se quita, si ya es tuya) con B o con el botón. Por la puerta se sale.
 *
 * Aquí, solo dónde va cada cosa, por dónde se anda y qué tienes cerca.
 * LÓGICA PURA, con pruebas en salaTienda.test.ts.
 */
import { CONFIG } from '../config.ts';
import { CATALOGO, PARTES, type Articulo, type Parte } from '../nucleo/tienda.ts';

const R = CONFIG.escalador.radio;

export const SALA = {
  /** Las paredes (m): el oeste es −x; el fondo (con el mostrador), +z; la puerta, en −z. */
  x0: -10.5,
  x1: 10.5,
  z0: -7.5,
  z1: 7.5,
  alto: 3.6,
  /** Lo que sobresalen los expositores de las paredes de los lados y del fondo (m): por ahí no se pasa. */
  fondoLados: 1,
  fondoFondo: 1.1,
  /** La puerta: de dónde a dónde (x) en la pared del sur. */
  puerta: { x0: -0.9, x1: 0.9 },
  /** El mostrador (en el fondo, en medio) y dónde está la tendera, detrás. */
  mostrador: { x0: -1.6, x1: 1.6, z0: 6.4, z1: 7.1, alto: 1.05 },
  tendera: { x: 0, z: 7.1 },
  /** El lobo que se prueba lo suyo, sentado junto a su estantería. */
  lobo: { x: 7, z: -6.75 },
  /** Las lámparas del techo: a estas distancias del centro. */
  lamparas: { x: 4.5, z: 3.75 },
  /** A cuánto de una cosa (m, en horizontal, desde el centro del cuerpo) se la tiene «cerca»: te la pruebas. */
  cerca: 1.3,
} as const;

/** Por dónde se anda: el centro del cuerpo se queda en este rectángulo (los expositores, la puerta cerrada y las paredes, fuera). */
export const ANDABLE = {
  x0: SALA.x0 + SALA.fondoLados + R,
  x1: SALA.x1 - SALA.fondoLados - R,
  z0: SALA.z0 + SALA.fondoLados + R,
  z1: SALA.z1 - SALA.fondoFondo - R,
} as const;

/** Dónde se aparece al entrar: pasado el felpudo (que la cámara quepa detrás), mirando al mostrador (0 = +z). */
export const ENTRADA = { x: 0, y: 0, z: SALA.z0 + 3, orientacion: 0 } as const;

/** Una cosa expuesta: el artículo, dónde está (su centro) y hacia dónde mira (rad, 0 = +z): hacia la sala. */
export interface Expositor {
  articulo: Articulo;
  x: number;
  y: number;
  z: number;
  mira: number;
}

/** Cómo se expone cada parte: en qué pared, desde dónde y hacia dónde va la fila, lo que separa cada cosa y a qué altura. */
const OESTE = { x: SALA.x0 + 0.55, dx: 0, dz: 1, paso: 0.85, mira: Math.PI / 2 };
const ESTE = { x: SALA.x1 - 0.55, dx: 0, dz: 1, paso: 0.85, mira: -Math.PI / 2 };
const NORTE = { z: SALA.z1 - 0.55, dx: 1, dz: 0, paso: 0.8, mira: Math.PI };
const SUR = { z: SALA.z0 + 0.55, dx: 1, dz: 0, paso: 0.85, mira: 0 };
const FILAS: Record<Parte, { x: number; z: number; dx: number; dz: number; paso: number; y: number; mira: number }> = {
  dibujo: { ...OESTE, z: -5.6, y: 1.25 },
  ropa: { ...OESTE, z: -1.1, y: 1.25 },
  gorro: { ...ESTE, z: -5.7, y: 1.15 },
  cabeza: { ...ESTE, z: -0.2, y: 1.15 },
  mochila: { ...NORTE, x: -6.1, y: 1.2 },
  pantalones: { ...NORTE, x: 3.4, y: 1.05 },
  cuello: { ...SUR, x: -7.2, y: 1.15 },
  cara: { ...SUR, x: -4.2, y: 1.15 },
  lobo: { ...SUR, x: 2.2, y: 1.05 },
  cuerda: { ...NORTE, x: -8.4, y: 1.2 },
  piolets: { ...NORTE, x: -7.3, y: 1.2 },
};

/** Lo que se vende (`articulos`: todo, o lo de la fecha), expuesto en el orden del catálogo. */
export function expositores(articulos: readonly Articulo[] = CATALOGO): Expositor[] {
  return PARTES.flatMap((parte) => {
    const f = FILAS[parte];
    return articulos.filter((a) => a.parte === parte).map((articulo, i) => ({ articulo, x: f.x + f.dx * f.paso * i, y: f.y, z: f.z + f.dz * f.paso * i, mira: f.mira }));
  });
}

/** Dónde empieza y acaba cada fila (para pintar el perchero, la estantería o la pared de ganchos). */
export function filaDe(expuesto: readonly Expositor[], parte: Parte): { x0: number; z0: number; x1: number; z1: number; mira: number; y: number } {
  const lista = expuesto.filter((e) => e.articulo.parte === parte);
  const a = lista[0]!;
  const b = lista[lista.length - 1]!;
  return { x0: a.x, z0: a.z, x1: b.x, z1: b.z, mira: a.mira, y: a.y };
}

/** El suelo de la sala: llano, a y = 0. */
export const sueloSala = Object.assign((_x: number, _z: number, _techo: number) => 0, {});

/**
 * Por dónde no se pasa (como los límites del juego, reglas/ladera.ts): saca
 * el punto de fuera del rectángulo andable y devuelve hacia dónde empujaba la
 * pared (la normal hacia dentro de la sala); null si no choca.
 */
export function limiteSala(p: { x: number; z: number }, _y: number): { nx: number; nz: number } | null {
  let nx = 0;
  let nz = 0;
  if (p.x < ANDABLE.x0) {
    p.x = ANDABLE.x0;
    nx = -1;
  } else if (p.x > ANDABLE.x1) {
    p.x = ANDABLE.x1;
    nx = 1;
  }
  if (p.z < ANDABLE.z0) {
    p.z = ANDABLE.z0;
    nz = -1;
  } else if (p.z > ANDABLE.z1) {
    p.z = ANDABLE.z1;
    nz = 1;
  }
  if (nx === 0 && nz === 0) return null;
  const l = Math.hypot(nx, nz);
  return { nx: nx / l, nz: nz / l };
}

/** La cosa expuesta más cercana al cuerpo en (x, z), si está a menos de `SALA.cerca`; null si no hay ninguna. */
export function expositorCerca(lista: readonly Expositor[], x: number, z: number): Expositor | null {
  let mejor: Expositor | null = null;
  let d: number = SALA.cerca;
  for (const e of lista) {
    const de = Math.hypot(e.x - x, e.z - z);
    if (de <= d) {
      mejor = e;
      d = de;
    }
  }
  return mejor;
}

/** ¿Está delante de la puerta (para salir)? */
export function enLaPuerta(x: number, z: number): boolean {
  return z < ANDABLE.z0 + 0.6 && x > SALA.puerta.x0 - 0.3 && x < SALA.puerta.x1 + 0.3;
}

/** ¿Está en el mostrador (la tendera le habla)? */
export function enElMostrador(x: number, z: number): boolean {
  return z > ANDABLE.z1 - 0.8 && x > SALA.mostrador.x0 - 0.3 && x < SALA.mostrador.x1 + 0.3;
}

/** Que la cámara (a la que se va desde `mira`) no se salga de la sala: la fracción del camino que vale (0-1). */
export function acortarEnSala(mira: { x: number; y: number; z: number }, camara: { x: number; y: number; z: number }): number {
  const M = 0.25;
  let f = 1;
  const eje = (m: number, c: number, lo: number, hi: number) => {
    if (c < lo) f = Math.min(f, (m - lo) / (m - c));
    else if (c > hi) f = Math.min(f, (hi - m) / (c - m));
  };
  eje(mira.x, camara.x, SALA.x0 + M, SALA.x1 - M);
  eje(mira.z, camara.z, SALA.z0 + M, SALA.z1 - M);
  eje(mira.y, camara.y, 0.3, SALA.alto - M);
  return Math.max(Math.min(f, 1), 0.1);
}
