/*
 * LAS PIEZAS DEL SELLO DEL CIELO (La Expedición, Fase 3 paso 2; decisión 110).
 * Una en cada pantalla, escondida FUERA DEL CAMINO de subida: en el suelo de
 * abajo (la cueva, el rellano de la grieta, la explanada, las plazas de las
 * ciudades), en un rincón lejos de la salida (detrás de un monumento, al otro
 * lado de la plaza…).
 *
 * Para que siempre se pueda coger, se busca ANDANDO: desde la salida se
 * recorre el suelo por casillas de 1 m (como un relleno de pintura), pasando
 * solo por donde se anda (escalones de hasta medio metro, sin chocar con nada
 * y sin bajar de la base de la pantalla) y, de las casillas a las que se llega,
 * la semilla elige una de las más lejanas. Todos los de la misma torre la
 * tienen en el mismo sitio.
 *
 * LÓGICA PURA, con pruebas en sello.test.ts.
 */
import { CONFIG } from '../config.ts';
import type { Suelo } from '../jugador/control.ts';
import { crearAzar, derivarSemilla } from './azar.ts';
import type { Limite } from './ladera.ts';
import type { Pantalla } from './pantallas.ts';

export const SELLO = {
  /** Cuántas piezas tiene el Sello (una por pantalla). */
  piezas: 10,
  /** A qué altura sobre el suelo flota (m) y a qué distancia del centro del cuerpo se coge. */
  altura: 1,
  radio: 1.2,
  /** Lado de las casillas del recorrido (m) y hasta dónde se busca desde la salida. */
  casilla: 1,
  alcance: 48,
  /** Se elige entre las casillas más lejanas: las que están a más de esta parte de la más lejana. */
  lejos: 0.6,
  /** Cuánto puede subir o bajar el suelo respecto a la base de la pantalla (m): que sea «el suelo de abajo». */
  margenAltura: 1.5,
} as const;

export interface Pieza {
  /** La pantalla (0-9): también es el número de la pieza. */
  pantalla: number;
  x: number;
  y: number;
  z: number;
}

/**
 * Dónde está la pieza de una pantalla: recorre andando el suelo desde la
 * salida y elige, con la semilla, una casilla lejana a la que se llega.
 */
export function sitioDePieza(semilla: number, p: Pick<Pantalla, 'indice' | 'base' | 'salida'>, suelo: Suelo, limite: Limite): Pieza {
  const salida = p.salida(0);
  const paso = SELLO.casilla;
  const n = Math.ceil(SELLO.alcance / paso);
  const clave = (i: number, j: number) => (i + n) * (2 * n + 1) + (j + n);
  /** Altura del suelo en cada casilla a la que se llega (por su clave). */
  const alturas = new Map<number, number>();
  const cola: [number, number][] = [[0, 0]];
  alturas.set(clave(0, 0), salida.y);
  const vecinos = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const;
  // Los obstáculos se miran con el contorno del cuerpo: un poco más ancho que él.
  const holgura = CONFIG.escalador.radio + 0.15;
  const libre = (x: number, z: number, y: number) =>
    limite({ x, z }, y) === null && [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].every((a) => limite({ x: x + Math.cos(a) * holgura, z: z + Math.sin(a) * holgura }, y) === null);
  for (let k = 0; k < cola.length; k++) {
    const [i, j] = cola[k]!;
    const y = alturas.get(clave(i, j))!;
    for (const [di, dj] of vecinos) {
      const a = i + di;
      const b = j + dj;
      if (Math.abs(a) > n || Math.abs(b) > n || alturas.has(clave(a, b))) continue;
      const x = salida.x + a * paso;
      const z = salida.z + b * paso;
      // Andando: se sube un escalón como mucho; se baja, pero sin salir del suelo de abajo.
      const g = suelo(x, z, y + CONFIG.escalador.escalon);
      if (!Number.isFinite(g) || Math.abs(g - p.base) > SELLO.margenAltura) continue;
      // A medio camino tampoco puede haber nada (un poste fino entre dos casillas).
      if (!libre(x, z, g + 0.1) || !libre(salida.x + (i + di / 2) * paso, salida.z + (j + dj / 2) * paso, Math.max(g, y) + 0.1)) continue;
      alturas.set(clave(a, b), g);
      cola.push([a, b]);
    }
  }
  // De las casillas a las que se llega, las más lejanas; la semilla elige una.
  const casillas = cola.map(([i, j]) => ({ i, j, d: Math.hypot(i, j) * paso }));
  const masLejos = Math.max(...casillas.map((c) => c.d));
  const lejanas = casillas.filter((c) => c.d >= masLejos * SELLO.lejos);
  const azar = crearAzar(derivarSemilla(semilla, 7000 + p.indice));
  const c = lejanas[Math.floor(azar() * lejanas.length)] ?? casillas[0]!;
  const g = alturas.get(clave(c.i, c.j))!;
  return { pantalla: p.indice, x: salida.x + c.i * paso, y: g + SELLO.altura, z: salida.z + c.j * paso };
}

/** ¿Se coge la pieza? (el centro del cuerpo a menos de `radio`). */
export function tocaPieza(pieza: Pieza, cuerpo: { x: number; y: number; z: number }): boolean {
  return Math.hypot(pieza.x - cuerpo.x, pieza.y - cuerpo.y, pieza.z - cuerpo.z) <= SELLO.radio;
}
