/*
 * VER LOS CHOQUES (decisión 104). Edu, en el vídeo 17 del curso: «cuando algo
 * choque raro, no mires el dibujo: pídele a tu agente que te enseñe los
 * colliders». Aquí no hay colliders sueltos: lo que choca son dos preguntas,
 * `suelo` (dónde se pisa y lo grueso que es) y `limite` (por dónde no se
 * puede pasar). Este módulo se las hace alrededor del escalador, en una
 * rejilla, y devuelve lo que contestan; mundo/verChoques.ts lo dibuja encima
 * del juego. Así se ve exactamente lo que usa el juego, en cualquier
 * pantalla, sin una lista aparte que se pueda desajustar.
 *
 * Lógica pura: sin three ni DOM (se prueba con Vitest).
 */
import type { Suelo } from '../jugador/control.ts';
import type { Limite } from './ladera.ts';

export const VER_CHOQUES = {
  /** Cuánto se mira alrededor del escalador (m, de lado a lado la mitad). */
  radio: 10,
  /** Lado de cada casilla de la rejilla (m). */
  paso: 0.5,
  /** Hasta dónde por encima y por debajo de los pies se buscan caras de arriba (m). */
  arriba: 6,
  abajo: 6,
  /** Cuántas cosas, una encima de otra, como mucho en cada casilla. */
  capas: 5,
  /** Si no se sabe lo grueso (el suelo de la plaza, la roca), se sigue buscando por debajo de esto (m). */
  saltoSinGrosor: 0.3,
};

/** Una cara de arriba: se pisa a `y`; `grosor` 0 = no se sabe (el suelo de la pantalla, la roca). */
export interface Pisable {
  x: number;
  z: number;
  y: number;
  grosor: number;
}

/** Una casilla por donde el centro del escalador no puede ir, a la altura de sus pies. */
export interface Prohibido {
  x: number;
  z: number;
}

export interface Choques {
  pisables: Pisable[];
  prohibidos: Prohibido[];
}

/** Redondea a la rejilla, para que las casillas no «naden» al moverse el escalador. */
function aRejilla(v: number, paso: number) {
  return Math.round(v / paso) * paso;
}

/**
 * Lo que choca alrededor de (cx, cy, cz): las caras de arriba de todo lo que
 * se pisa entre `cy − abajo` y `cy + arriba` (con su grosor) y las casillas
 * que el límite no deja pisar a la altura de los pies.
 */
export function muestrearChoques(suelo: Suelo, limite: Limite, cx: number, cy: number, cz: number, o = VER_CHOQUES): Choques {
  const pisables: Pisable[] = [];
  const prohibidos: Prohibido[] = [];
  const x0 = aRejilla(cx, o.paso);
  const z0 = aRejilla(cz, o.paso);
  const n = Math.round(o.radio / o.paso);
  for (let i = -n; i <= n; i++) {
    for (let j = -n; j <= n; j++) {
      const x = x0 + i * o.paso;
      const z = z0 + j * o.paso;
      let techo = cy + o.arriba;
      for (let k = 0; k < o.capas; k++) {
        const y = suelo(x, z, techo);
        if (!Number.isFinite(y) || y < cy - o.abajo) break;
        const grosor = Math.max(suelo.grosor?.(x, z, y) ?? 0, 0);
        pisables.push({ x, z, y, grosor });
        techo = y - Math.max(grosor, o.saltoSinGrosor) - 0.01;
      }
      const p = { x, z };
      if (limite(p, cy) !== null) prohibidos.push({ x, z });
    }
  }
  return { pisables, prohibidos };
}
