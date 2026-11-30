/*
 * Las RATAS de Nueva York (decisión 073; Gabi eligió «ratas, como el 2D»: en
 * el juego 2D andan por las plataformas). LÓGICA PURA: sin Three.js, sin DOM
 * y sin red.
 *
 * Corren de un lado a otro, deprisa, por la avenida de delante del Empire
 * State y por sus TERRAZAS (las de los retranqueos, donde se descansa). Si
 * tocan al escalador le muerden (−10, con los 1,5 s sin golpes de siempre).
 * Son bajitas: saltando, se les pasa por encima. Como los gallos y los
 * cuervos, salen solo de la semilla y del tiempo: en una sala todos ven las
 * mismas y también muerden a los rivales del ordenador.
 */
import { crearAzar, derivarSemilla, entre } from './azar.ts';
import { TERRAZAS, aMundoNuevaYork, type Empire } from './nuevaYork.ts';
import { SUELO_NUEVA_YORK } from './nuevaYorkMarco.ts';

export const RATAS = {
  /** Cuántas corren por cada terraza y por la avenida. */
  porTerraza: 2,
  enLaAvenida: 6,
  /** Vida que quitan. */
  danio: 10,
  /** Distancia (m, en horizontal) a los pies para que muerda, y lo alto que llega (saltando más, se esquiva). */
  radioGolpe: 0.8,
  alto: 0.45,
  /** Velocidad (m/s): más que un oso, menos que el escalador corriendo. */
  rapidez: [3.5, 5.5] as const,
} as const;

/** Por dónde corren las de la avenida: delante de la torre, hasta el Portal de llegada. */
const AVENIDA = { x0: -60, x1: 60, z0: -110, z1: -38 } as const;

export interface Rata {
  id: number;
  /** El suelo por el que corre (m del juego). */
  y: number;
  /** Su carrera, de un extremo a otro (marco de Nueva York). */
  desde: { x: number; z: number };
  hasta: { x: number; z: number };
  rapidez: number;
  /** Dónde está de su ida y vuelta al empezar (0-1). */
  fase: number;
}

/** Dónde está la rata (en el mundo) y hacia dónde corre (rad, 0 = +z). */
export interface PosicionRata {
  x: number;
  y: number;
  z: number;
  rumbo: number;
}

/** Las ratas de una semilla: unas por la avenida (cada una por su recta) y dos por cada terraza, de lado a lado. */
export function generarRatas(semilla: number, t: Empire): Rata[] {
  const azar = crearAzar(derivarSemilla(semilla, 4000 + t.indice));
  const ratas: Rata[] = [];
  const nueva = (y: number, desde: { x: number; z: number }, hasta: { x: number; z: number }) =>
    ratas.push({ id: t.indice * 100 + ratas.length, y, desde, hasta, rapidez: entre(azar, RATAS.rapidez[0], RATAS.rapidez[1]), fase: azar() });
  const A = AVENIDA;
  for (let i = 0; i < RATAS.enLaAvenida; i++) {
    // Rectas de 25 a 50 m, unas de lado y otras hacia la torre.
    const largo = entre(azar, 25, 50);
    const angulo = azar() * Math.PI;
    const cx = entre(azar, A.x0 + largo / 2, A.x1 - largo / 2);
    const cz = entre(azar, A.z0 + 6, A.z1 - 6);
    const dx = (Math.cos(angulo) * largo) / 2;
    const dz = Math.max(Math.min((Math.sin(angulo) * largo) / 2, (A.z1 - A.z0) / 2 - 6), -((A.z1 - A.z0) / 2 - 6));
    nueva(SUELO_NUEVA_YORK, { x: cx - dx, z: Math.max(cz - dz, A.z0) }, { x: cx + dx, z: Math.min(cz + dz, A.z1) });
  }
  for (const terraza of TERRAZAS) {
    const f = terraza.franja;
    for (let k = 0; k < RATAS.porTerraza; k++) {
      // De lado a lado de la franja, por el medio (cada una algo más hacia fuera o hacia dentro).
      const z = f.z0 + (f.z1 - f.z0) * (k === 0 ? 0.35 : 0.65);
      nueva(terraza.y, { x: f.x0 + 1.5, z }, { x: f.x1 - 1.5, z });
    }
  }
  return ratas;
}

/** Dónde está la rata en `tiempo` (s): va y vuelve por su recta sin parar. */
export function posicionRata(r: Rata, tiempo: number): PosicionRata {
  const largo = Math.hypot(r.hasta.x - r.desde.x, r.hasta.z - r.desde.z);
  const vuelta = 2 * largo;
  const p = (((r.fase * vuelta + r.rapidez * tiempo) % vuelta) + vuelta) % vuelta;
  const ida = p < largo;
  const s = (ida ? p : vuelta - p) / largo;
  const lx = r.desde.x + (r.hasta.x - r.desde.x) * s;
  const lz = r.desde.z + (r.hasta.z - r.desde.z) * s;
  const w = aMundoNuevaYork(lx, lz);
  const rumbo = Math.atan2(r.hasta.x - r.desde.x, r.hasta.z - r.desde.z) + (ida ? 0 : Math.PI);
  return { x: w.x, y: r.y, z: w.z, rumbo };
}

/**
 * ¿Muerde alguna rata a quien tiene los pies en (x, y, z)? Solo si está a su
 * altura (en su suelo o poco más: saltando, se le pasa por encima) y cerca.
 */
export function muerdeRata(ratas: readonly Rata[], tiempo: number, x: number, y: number, z: number): boolean {
  for (const r of ratas) {
    if (y < r.y - 0.3 || y > r.y + RATAS.alto) continue;
    const p = posicionRata(r, tiempo);
    if (Math.hypot(p.x - x, p.z - z) <= RATAS.radioGolpe) return true;
  }
  return false;
}

/** ¿Corre alguna rata a menos de `radio` m de (x, y, z)? Para que se le oiga chillar. */
export function rataCerca(ratas: readonly Rata[], tiempo: number, x: number, y: number, z: number, radio: number): boolean {
  for (const r of ratas) {
    if (Math.abs(r.y - y) > 2) continue;
    const p = posicionRata(r, tiempo);
    if (Math.hypot(p.x - x, p.z - z) < radio) return true;
  }
  return false;
}
