/*
 * Dónde está LONDRES en el mundo (decisión 065): su centro y su marco. Aparte
 * de reglas/londres.ts y sin depender de nada, para que lo puedan usar
 * madrid.ts (`lugarEn`) y los demás sin dependencias en círculo. LÓGICA PURA.
 */
import { EIFFEL, SUELO_PARIS } from './paris.ts';

/** Dónde está el origen de Londres en el mundo (m). Lejos de todo. */
export const CENTRO_LONDRES = { x: 24000, z: 0 } as const;
/** El suelo de Londres (m): a la altura de la terraza de la Torre Eiffel. */
export const SUELO_LONDRES = SUELO_PARIS + EIFFEL.tercera;
/** Hasta dónde llega Londres alrededor de su centro (m). */
const RADIO_CIUDAD = 1500;

export function enLondres(x: number, z: number): boolean {
  return Math.abs(x - CENTRO_LONDRES.x) < RADIO_CIUDAD && Math.abs(z - CENTRO_LONDRES.z) < RADIO_CIUDAD;
}

export function aLocalLondres(x: number, z: number): { x: number; z: number } {
  return { x: x - CENTRO_LONDRES.x, z: z - CENTRO_LONDRES.z };
}

export function aMundoLondres(x: number, z: number): { x: number; z: number } {
  return { x: x + CENTRO_LONDRES.x, z: z + CENTRO_LONDRES.z };
}
