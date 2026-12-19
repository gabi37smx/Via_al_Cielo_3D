/*
 * Los OBSTÁCULOS de las calles y plazas de las ciudades (decisión 083): los
 * taxis, los autobuses, las cabinas, las farolas, los árboles… Antes eran
 * «de adorno: no choca» y se atravesaban. Ahora cada ciudad tiene su lista
 * (en su marco local, con las alturas sobre su suelo) y la usan A LA VEZ las
 * reglas (lo que choca y lo que se pisa) y el dibujo (mundo/): lo que se ve
 * y lo que choca no se pueden separar.
 *
 * Dos formas:
 * - CAJA: un rectángulo (girado o no) entre dos alturas. Si es `pisable`, su
 *   cara de arriba es suelo (de un salto se sube uno a un taxi).
 * - POSTE: un cilindro (farolas, semáforos, troncos, bocas de incendio).
 *
 * Chocan con el cuerpo (de un escalón por encima de los pies a lo alto del
 * cuerpo): lo que queda por debajo de un escalón se pisa sin más y lo que
 * queda por encima de la cabeza no estorba. LÓGICA PURA.
 */
import { CONFIG } from '../config.ts';

const C = CONFIG.escalador;

export interface Caja {
  /** El centro (m, en el marco de la ciudad). */
  x: number;
  z: number;
  /** Medio largo (en su x) y medio ancho (en su z), antes de girar. */
  mx: number;
  mz: number;
  /** Giro alrededor de la vertical (rad), el mismo que `rotation.y` de Three.js. Sin él, 0. */
  giro?: number;
  /** Desde qué altura y hasta cuál, sobre el suelo de la ciudad (m). Sin `y0`, desde el suelo. */
  y0?: number;
  y1: number;
  /** ¿Se puede estar encima? (su cara de arriba es suelo) */
  pisable?: boolean;
}

export interface Poste {
  x: number;
  z: number;
  /** Radio (m). */
  r: number;
  y0?: number;
  y1: number;
}

export interface Obstaculos {
  cajas: readonly Caja[];
  postes: readonly Poste[];
}

/** Una caja de lados paralelos a los ejes, de esquina a esquina (como `caja()` del dibujo). */
export function cajaDeEsquinas(x0: number, x1: number, z0: number, z1: number, y1: number, opciones: { y0?: number; pisable?: boolean } = {}): Caja {
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, mx: (x1 - x0) / 2, mz: (z1 - z0) / 2, y1, ...opciones };
}

/**
 * Una caja de una pieza (un coche, el toro) puesta en su sitio: la pieza
 * está en el marco de la pieza y el conjunto se gira `giro` alrededor de
 * (x, z), como hace el dibujo con su Matrix4.
 */
export function colocar(c: Caja, x: number, z: number, giro: number): Caja {
  const cos = Math.cos(giro);
  const sin = Math.sin(giro);
  return { ...c, x: x + c.x * cos + c.z * sin, z: z - c.x * sin + c.z * cos, giro: (c.giro ?? 0) + giro };
}

/** (x, z) en el marco de la caja (sin girar, con el centro en 0). */
function aCaja(c: Caja, x: number, z: number): { u: number; v: number } {
  const dx = x - c.x;
  const dz = z - c.z;
  const g = c.giro ?? 0;
  if (g === 0) return { u: dx, v: dz };
  // Three.js gira con x' = x cos g + z sen g, z' = −x sen g + z cos g: aquí, lo contrario.
  const cos = Math.cos(g);
  const sin = Math.sin(g);
  return { u: dx * cos - dz * sin, v: dx * sin + dz * cos };
}

/** Del marco de la caja al de la ciudad (para puntos con `conCentro` y para direcciones sin él). */
function deCaja(c: Caja, u: number, v: number, conCentro = true): { x: number; z: number } {
  const g = c.giro ?? 0;
  const cos = Math.cos(g);
  const sin = Math.sin(g);
  const x = u * cos + v * sin;
  const z = -u * sin + v * cos;
  return conCentro ? { x: x + c.x, z: z + c.z } : { x, z };
}

/** ¿Está (x, z) encima de la caja? (`margen`: agrandada por todos los lados) */
export function sobreCaja(c: Caja, x: number, z: number, margen = 0): boolean {
  const { u, v } = aCaja(c, x, z);
  return Math.abs(u) <= c.mx + margen && Math.abs(v) <= c.mz + margen;
}

/**
 * La cara de arriba más alta de las cajas pisables bajo (x, z) que no pase
 * de `techo` (todo sobre el suelo de la ciudad); −∞ si no hay ninguna.
 */
export function sueloObstaculos(o: Obstaculos, x: number, z: number, techo: number): number {
  let mejor = -Infinity;
  for (const c of o.cajas) if (c.pisable && c.y1 <= techo && c.y1 > mejor && sobreCaja(c, x, z)) mejor = c.y1;
  return mejor;
}

/**
 * Lo grueso de la caja pisable cuya cara de arriba está a `arriba` bajo
 * (x, z) (decisión 087): saltando por debajo, la cabeza se da con su cara de
 * abajo (como con los salientes, decisión 084). 0 si no hay ninguna.
 */
export function grosorObstaculos(o: Obstaculos, x: number, z: number, arriba: number): number {
  for (const c of o.cajas) if (c.pisable && Math.abs(c.y1 - arriba) < 1e-6 && sobreCaja(c, x, z)) return c.y1 - (c.y0 ?? 0);
  return 0;
}

/**
 * ¿Lo que va de `y0` a `y1` toca el cuerpo con los pies a `h`? (de un escalón
 * a lo alto del cuerpo). Con la cabeza justo debajo (el cabezazo la deja ahí,
 * decisión 087) no: si no, saltando bajo el ala de la avioneta le sacaría de lado.
 */
function tocaElCuerpo(y0: number, y1: number, h: number): boolean {
  return y1 > h + C.escalon + 1e-6 && y0 < h + C.alto - 1e-3;
}

/**
 * Saca el punto (con los pies a `h` sobre el suelo de la ciudad) de las cajas
 * y los postes que le toquen el cuerpo, agrandados con su radio. Devuelve
 * hacia dónde queda el obstáculo (como los demás límites, para quitar esa
 * parte de la velocidad) o null si no tocaba nada.
 */
export function fueraDeObstaculos(o: Obstaculos, p: { x: number; z: number }, h: number, radio = C.radio): { nx: number; nz: number } | null {
  let choque: { nx: number; nz: number } | null = null;
  for (const c of o.cajas) {
    if (!tocaElCuerpo(c.y0 ?? 0, c.y1, h)) continue;
    const { u, v } = aCaja(c, p.x, p.z);
    const mx = c.mx + radio;
    const mz = c.mz + radio;
    if (Math.abs(u) >= mx - 1e-9 || Math.abs(v) >= mz - 1e-9) continue;
    // Por el lado más cercano.
    const porU = mx - Math.abs(u);
    const porV = mz - Math.abs(v);
    let nu = 0;
    let nv = 0;
    let su = u;
    let sv = v;
    if (porU <= porV) {
      const s = u >= 0 ? 1 : -1;
      su = s * mx;
      nu = -s;
    } else {
      const s = v >= 0 ? 1 : -1;
      sv = s * mz;
      nv = -s;
    }
    const fuera = deCaja(c, su, sv);
    p.x = fuera.x;
    p.z = fuera.z;
    const n = deCaja(c, nu, nv, false);
    choque = { nx: n.x, nz: n.z };
  }
  for (const t of o.postes) {
    if (!tocaElCuerpo(t.y0 ?? 0, t.y1, h)) continue;
    const r = t.r + radio;
    const dx = p.x - t.x;
    const dz = p.z - t.z;
    const d = Math.hypot(dx, dz);
    if (d >= r) continue;
    // Justo en el centro: se le saca hacia −x.
    const ux = d > 1e-9 ? dx / d : -1;
    const uz = d > 1e-9 ? dz / d : 0;
    p.x = t.x + ux * r;
    p.z = t.z + uz * r;
    choque = { nx: -ux, nz: -uz };
  }
  return choque;
}
