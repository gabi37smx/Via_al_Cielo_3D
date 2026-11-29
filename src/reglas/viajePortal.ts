/*
 * El VIAJE POR EL PORTAL de Madrid a París (decisión 055): una escena
 * corta, como la avioneta y el tren, que se puede saltar. LÓGICA PURA: el
 * tiempo de la escena decide lo que se ve.
 *
 * - Al cruzar el anillo, la pantalla se funde en un TÚNEL de luz que gira.
 * - Ya tapado del todo, se cambia de sitio: se aparece en París, en lo alto
 *   de la rampa del Portal de llegada (Gabi: «por otro Portal»).
 * - El túnel se abre y se ve París. El Portal de llegada sigue abierto un
 *   momento y luego se cierra (el remolino se apaga y el diafragma se cierra).
 */
import { APERTURA, type FaseApertura } from './puerta.ts';

/** Lo que dura la escena (s), cuándo se cambia de sitio y cuándo está el túnel del todo. */
export const VIAJE_PORTAL = { duracion: 5, cambio: 2.2, entrada: 0.6, salida: 0.8 } as const;
/** Lo que sigue abierto el Portal de París al llegar (s) antes de cerrarse. */
export const ABIERTO_AL_LLEGAR = 3.5;

function suave(u: number): number {
  const v = Math.min(Math.max(u, 0), 1);
  return v * v * (3 - 2 * v);
}

export interface FaseViajePortal {
  /** Dónde se está: aún en Madrid o ya en París. */
  lugar: 'madrid' | 'paris';
  /** Lo que tapa el túnel (0 nada, 1 todo). */
  tunel: number;
}

/** Cómo va el viaje a los `t` s de cruzar. */
export function faseViajePortal(t: number): FaseViajePortal {
  const V = VIAJE_PORTAL;
  const entra = suave(t / V.entrada);
  const sale = 1 - suave((t - (V.duracion - V.salida)) / V.salida);
  return { lugar: t < V.cambio ? 'madrid' : 'paris', tunel: Math.min(entra, sale) };
}

/**
 * El Portal de París a los `t` s de llegar: abierto un momento (con su
 * remolino) y luego se cierra: se apaga el remolino y el diafragma se cierra
 * (al revés que al abrirse). Antes de llegar (t < 0), cerrado.
 */
export function faseLlegadaParis(t: number): FaseApertura {
  if (t < 0) return { iris: 0, remolino: 0, estallido: 0, abierto: false };
  const c = t - ABIERTO_AL_LLEGAR;
  const remolino = 1 - suave(c / APERTURA.encender / 1.6);
  const iris = 1 - suave((c - 0.3) / APERTURA.iris);
  return { iris, remolino, estallido: 0, abierto: false };
}
