/*
 * Las OFICINAS de la Puerta de Europa (decisión 052): lo que hay detrás del
 * cristal de la cara sur de las dos torres (la que mira a la plaza y la que
 * se sube). LÓGICA PURA: dónde va cada planta, cada mesa, cada oficinista y
 * cada planta de maceta, y por dónde anda quien camina por el pasillo. Solo
 * se ve (no se pisa ni choca): lo dibuja mundo/oficinas.ts.
 *
 * Todo en el MARCO DE MADRID (x de lado, z al norte; y = metros sobre la
 * plaza). El cristal está en z = −fondo/2; la franja de oficinas, detrás.
 */
import { crearAzar, entre } from './azar.ts';
import { TORRES, plantaTorre, type LadoTorre } from './madrid.ts';

/** Lo alto de cada planta (m): 4 por baldosa de la fachada (14,4 m). */
export const ALTO_PLANTA = 3.6;
/** La primera planta con oficinas (encima del zócalo de 6 m) y la última (debajo de la corona, que empieza a H − 7). */
export const PRIMERA_PLANTA = 7.2;
export const ULTIMA_PLANTA = PRIMERA_PLANTA + Math.floor((TORRES.alto - 7 - ALTO_PLANTA - PRIMERA_PLANTA) / ALTO_PLANTA + 1e-9) * ALTO_PLANTA;
/** El cristal (z) y lo que se ve de fondo detrás de él (m). */
export const Z_CRISTAL = -TORRES.fondo / 2;
export const FONDO_OFICINAS = 7;
/**
 * Dónde va cada cosa, desde el cristal hacia dentro (m): el oficinista,
 * sentado de espaldas al cristal; la mesa y su pantalla, de cara al cristal
 * (así se ve la pantalla encendida por encima de su hombro); el pasillo.
 */
export const FILA = { persona: 0.95, mesa: 1.75, pantalla: 1.95, pasillo: 3.6 } as const;
/** Margen en los extremos de cada planta (m), donde están los pilares de las esquinas. */
const MARGEN = 2.2;

export interface Puesto {
  /** Centro de la mesa a lo largo de la planta (x, m). */
  x: number;
  /** Si hay alguien sentado y de qué color va (índice en la paleta de ropa). */
  persona: number | null;
}

export interface Caminante {
  /** Por dónde va y vuelve (x, m) y lo rápido que anda (m/s). */
  desde: number;
  hasta: number;
  velocidad: number;
  /** Desfase (s), para que no vayan todos a la vez. */
  fase: number;
  ropa: number;
}

export interface PlantaOficina {
  lado: LadoTorre;
  /** El suelo de la planta (m sobre la plaza). */
  y: number;
  /** De dónde a dónde llega la planta en x a esa altura (la torre está inclinada). */
  x0: number;
  x1: number;
  /** El color de la pared del fondo (índice en su paleta). */
  pared: number;
  puestos: Puesto[];
  /** Plantas de maceta (x). */
  macetas: number[];
  caminante: Caminante | null;
}

/**
 * Qué parte de las plantas tiene gente (Gabi: «no en todas las oficinas, solo
 * en algunos pisos, para no gastar tantos recursos»). Las demás se ven vacías,
 * con su suelo, sus luces y su pared (eso apenas cuesta).
 */
export const PLANTAS_CON_GENTE = 0.3;

/** Cuántos colores de ropa y de pared hay (las paletas, en mundo/oficinas.ts). */
export const COLORES_ROPA = 8;
export const COLORES_PARED = 5;

/** Las plantas de oficinas de las dos torres, de una semilla (fija: es decoración). */
export function generarOficinas(semilla: number): PlantaOficina[] {
  const azar = crearAzar(semilla);
  const plantas: PlantaOficina[] = [];
  for (const lado of [-1, 1] as const) {
    for (let i = 0; PRIMERA_PLANTA + i * ALTO_PLANTA <= ULTIMA_PLANTA + 1e-6; i++) {
      const y = PRIMERA_PLANTA + i * ALTO_PLANTA;
      // La planta, a media altura (la torre se inclina 1 m por planta: así no se sale ni arriba ni abajo).
      const p = plantaTorre(lado, y + ALTO_PLANTA / 2);
      const x0 = p.x0 + MARGEN;
      const x1 = p.x1 - MARGEN;
      const puestos: Puesto[] = [];
      const conGente = azar() < PLANTAS_CON_GENTE;
      // En las plantas con gente: mesas cada 5-7 m, con algún hueco; 3 de cada 4, con alguien.
      for (let x = x0 + entre(azar, 1, 3); conGente && x < x1 - 1; x += entre(azar, 5, 7)) {
        if (azar() < 0.15) continue;
        puestos.push({ x, persona: azar() < 0.75 ? Math.floor(azar() * COLORES_ROPA) : null });
      }
      const macetas = conGente && azar() < 0.6 ? [entre(azar, x0, x1)] : [];
      const caminante =
        conGente && azar() < 0.3
          ? { desde: x0 + 1, hasta: x1 - 1, velocidad: entre(azar, 0.9, 1.4), fase: azar() * 100, ropa: Math.floor(azar() * COLORES_ROPA) }
          : null;
      plantas.push({ lado, y, x0, x1, pared: Math.floor(azar() * COLORES_PARED), puestos, macetas, caminante });
    }
  }
  return plantas;
}

/** Dónde va quien camina a los `t` s (x) y hacia dónde (+1 o −1): va y vuelve por el pasillo. */
export function posicionCaminante(c: Caminante, t: number): { x: number; sentido: 1 | -1 } {
  const largo = c.hasta - c.desde;
  const recorrido = ((t + c.fase) * c.velocidad) % (2 * largo);
  return recorrido < largo ? { x: c.desde + recorrido, sentido: 1 } : { x: c.hasta - (recorrido - largo), sentido: -1 };
}
