/*
 * Las PANTALLAS de la carrera (decisión 048). LÓGICA PURA.
 *
 * En red cada pantalla es una ETAPA que todos empiezan a la vez. De cada una
 * hace falta saber: dónde sale cada puesto, dónde está la meta, dónde se
 * reaparece (los puntos de control, cada 55 m), hacia dónde va el escalador
 * del ordenador y con qué se pasa a la siguiente (nada, la avioneta, el tren
 * o el portal). Todo sale del mundo de la semilla (mundo.ts).
 *
 * Las pantallas van en BLOQUES de 3: el 1 es la naturaleza (cueva, grieta y
 * montaña); el 2, España (Valencia, Madrid…).
 */
import type { Escalador } from '../jugador/control.ts';
import { siguienteObjetivo, siguienteObjetivoLadera, siguienteObjetivoPalau, type Objetivo } from '../bots/cerebro.ts';
import { aMundo, alturaEnSaliente, centroSaliente, dCara, ejes, type Ladera, RADIO_COLINA } from './ladera.ts';
import { lugarEn } from './madrid.ts';
import type { Mundo } from './mundo.ts';
import { PALAU, zInterior } from './palau.ts';
import { ESCENARIOS, FONDO_RELLANO, METROS_POR_TRAMO, RADIO_PARED, posicionSaliente, puntoDeSalida, puntoEnAngulo, type Lugar, type Tramo } from './torre.ts';
import { aMundoValencia } from './valencia.ts';

/** Pantallas por bloque. */
export const POR_BLOQUE = 3;

/** Cómo se pasa de una pantalla a la siguiente. */
export type Transicion = 'ninguna' | 'avioneta' | 'tren' | 'portal';

export const PUNTOS_DE_CONTROL = {
  /** Cada cuántos metros hay uno (4 por pantalla). */
  cada: 55,
  /** Cayendo más de esto por debajo del último que se pasó, te recoge (m). Solo en red. */
  rescateBajo: 20,
} as const;

export interface Sitio {
  x: number;
  y: number;
  z: number;
}

export interface Pantalla {
  /** 0 = la cueva… (el mismo índice que ESCENARIOS). */
  indice: number;
  nombre: string;
  lugar: Lugar;
  /** Desde dónde se sube y dónde está la meta (m). */
  base: number;
  meta: number;
  /** En la montaña: para el viento y los crampones. */
  ladera?: Ladera;
  /** Dónde sale cada puesto (0-3) y hacia dónde mira (0 = +z). */
  salida(puesto: number): Sitio & { orientacion: number };
  /** Un sitio de la meta donde se está de pie (para las pruebas y la consola). */
  puntoDeMeta: Sitio;
  /** Dónde se puede uno poner de pie, de abajo arriba: para reaparecer en los puntos de control. */
  apoyos: readonly Sitio[];
  /** Hacia dónde va el escalador del ordenador (el siguiente sitio donde subir). */
  objetivo(e: Escalador, apoyo: number): Objetivo;
  /** Cómo se pasa a la siguiente. */
  transicion: Transicion;
}

/** Mirando a la pared del pozo desde (x, z) (como al empezar en la cueva). */
function haciaLaPared(x: number, z: number): number {
  const a = Math.atan2(z, x);
  return Math.atan2(Math.cos(a), Math.sin(a));
}

function delPozo(t: Tramo, transicion: Transicion): Pantalla {
  return {
    indice: t.indice,
    nombre: ESCENARIOS[t.indice]!,
    lugar: 'montana',
    base: t.base,
    meta: t.rellano,
    salida(puesto) {
      const p = puntoDeSalida(t, puesto);
      return { x: p.x, y: t.base, z: p.z, orientacion: haciaLaPared(p.x, p.z) };
    },
    puntoDeMeta: { ...puntoEnAngulo(0, RADIO_PARED - FONDO_RELLANO / 2), y: t.rellano },
    apoyos: t.salientes.map((s) => ({ ...posicionSaliente(s), y: s.y })),
    objetivo: (e, apoyo) => siguienteObjetivo(e, t, apoyo),
    transicion,
  };
}

/** Las pantallas que hay hechas, en orden (la carrera las recorre todas o un bloque). */
export function crearPantallas(m: Mundo): Pantalla[] {
  const l = m.ladera;
  const p = m.palau;
  const e = ejes(l);
  const primero = p.salientes[0]!;
  return [
    delPozo(m.tramos[0]!, 'ninguna'),
    delPozo(m.tramos[1]!, 'ninguna'),
    {
      indice: 2,
      nombre: ESCENARIOS[2],
      lugar: 'montana',
      base: l.base,
      meta: l.rellano,
      ladera: l,
      // En la explanada, a la salida del pasillo, uno al lado del otro, mirando a la montaña.
      salida: (puesto) => ({ ...aMundo(l, RADIO_COLINA + 3, (puesto - 1.5) * 2.4), y: l.base, orientacion: Math.atan2(e.nx, e.nz) }),
      puntoDeMeta: { ...aMundo(l, dCara(l.rellano) + 4, 0), y: l.rellano },
      apoyos: l.salientes.map((s) => {
        const c = centroSaliente(s);
        return { ...aMundo(l, c.d, c.u), y: alturaEnSaliente(s, c.d) };
      }),
      objetivo: (es, apoyo) => siguienteObjetivoLadera(es, l, apoyo),
      transicion: 'avioneta',
    },
    {
      indice: 3,
      nombre: ESCENARIOS[3],
      lugar: 'valencia',
      base: l.rellano, // el suelo de Valencia (660), a la altura de la cima: se sube al zócalo de un salto
      meta: p.rellano,
      // En la plaza, delante del primer saliente, mirando a la cáscara (+z).
      salida: (puesto) => ({ ...aMundoValencia(primero.u + (puesto - 1.5) * 2.4, zInterior(primero) - 9), y: l.rellano, orientacion: 0 }),
      puntoDeMeta: { ...aMundoValencia(PALAU.x, 0), y: p.rellano },
      apoyos: p.salientes.map((s) => ({ ...aMundoValencia(s.u, zInterior(s) - s.fondo / 2), y: s.y })),
      objetivo: (es, apoyo) => siguienteObjetivoPalau(es, p, apoyo),
      transicion: 'tren',
    },
  ];
}

/** Los bloques: grupos de POR_BLOQUE pantallas seguidas (el último, con las que haya). */
export function bloques(n: number): number[][] {
  const r: number[][] = [];
  for (let i = 0; i < n; i += POR_BLOQUE) r.push(Array.from({ length: Math.min(POR_BLOQUE, n - i) }, (_, k) => i + k));
  return r;
}

/** ¿Ha llegado a la meta de la pantalla? De pie, a su altura y en su sitio (no en otra ciudad). */
export function haLlegado(p: Pick<Pantalla, 'meta' | 'lugar'>, e: Escalador): boolean {
  return e.enSuelo && e.y >= p.meta - 1e-6 && lugarEn(e.x, e.z) === p.lugar;
}

/** Altura del último punto de control alcanzado (la base si aún no se ha pasado ninguno). */
export function puntoDeControl(p: Pick<Pantalla, 'base' | 'meta'>, alturaMaxima: number): number {
  const n = Math.max(Math.floor((alturaMaxima - p.base + 1e-9) / PUNTOS_DE_CONTROL.cada), 0);
  return Math.max(Math.min(p.base + n * PUNTOS_DE_CONTROL.cada, p.meta - PUNTOS_DE_CONTROL.cada), p.base);
}

/** Las alturas de los puntos de control de la pantalla (sin la base). */
export function alturasDeControl(p: Pick<Pantalla, 'base' | 'meta'>): number[] {
  const r: number[] = [];
  for (let h = p.base + PUNTOS_DE_CONTROL.cada; h <= p.meta - PUNTOS_DE_CONTROL.cada + 1e-9; h += PUNTOS_DE_CONTROL.cada) r.push(h);
  return r;
}

/** El apoyo de un punto de control: el más alto que no pasa de su altura (donde se reaparece y está el banderín). */
export function apoyoDeControl(p: Pantalla, altura: number): Sitio | undefined {
  let mejor: Sitio | undefined;
  for (const a of p.apoyos) if (a.y <= altura + 1e-9 && (!mejor || a.y >= mejor.y)) mejor = a;
  return mejor && mejor.y > p.base + 1e-9 ? mejor : undefined;
}

/** Dónde se reaparece: en el apoyo del último punto de control, o en la salida de su puesto. */
export function sitioDeReaparicion(p: Pantalla, alturaMaxima: number, puesto: number): Sitio {
  const control = puntoDeControl(p, alturaMaxima);
  const apoyo = control > p.base ? apoyoDeControl(p, control) : undefined;
  if (apoyo) return { ...apoyo };
  const s = p.salida(puesto);
  return { x: s.x, y: s.y, z: s.z };
}

/** ¿Toca recogerle? Cayendo y más de `rescateBajo` m por debajo del último punto de control que pasó. */
export function debeRescatar(p: Pick<Pantalla, 'base' | 'meta'>, e: Escalador, alturaMaxima: number): boolean {
  const control = puntoDeControl(p, alturaMaxima);
  return control > p.base && !e.enSuelo && e.vy < 0 && e.y < control - PUNTOS_DE_CONTROL.rescateBajo;
}

/** Los metros de cada pantalla (la mitad da 1 punto a quien no llega). */
export const ALTO_PANTALLA = METROS_POR_TRAMO;
