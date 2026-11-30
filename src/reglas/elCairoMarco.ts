/*
 * Dónde está EL CAIRO en el mundo (decisión 079): su centro y su marco. Aparte
 * de reglas/elCairo.ts y sin depender de nada más que del suelo de Roma, para
 * que lo puedan usar madrid.ts (`lugarEn`) y los demás sin dependencias en
 * círculo. LÓGICA PURA.
 */
import { SUELO_ROMA } from './romaMarco.ts';
import { METROS_POR_TRAMO } from './torre.ts';

/** Dónde está el origen de El Cairo en el mundo (m). Lejos de todo (las ciudades van cada 6 km). */
export const CENTRO_EL_CAIRO = { x: 42000, z: 0 } as const;
/** El suelo de El Cairo (m): a la altura de lo alto del andamio del Coliseo (1980): el contador no salta. */
export const SUELO_EL_CAIRO = SUELO_ROMA + METROS_POR_TRAMO;
/** Hasta dónde llega El Cairo alrededor de su centro (m). */
const RADIO_CIUDAD = 1500;

export function enElCairo(x: number, z: number): boolean {
  return Math.abs(x - CENTRO_EL_CAIRO.x) < RADIO_CIUDAD && Math.abs(z - CENTRO_EL_CAIRO.z) < RADIO_CIUDAD;
}

export function aLocalElCairo(x: number, z: number): { x: number; z: number } {
  return { x: x - CENTRO_EL_CAIRO.x, z: z - CENTRO_EL_CAIRO.z };
}

export function aMundoElCairo(x: number, z: number): { x: number; z: number } {
  return { x: x + CENTRO_EL_CAIRO.x, z: z + CENTRO_EL_CAIRO.z };
}
