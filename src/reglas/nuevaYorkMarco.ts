/*
 * Dónde está NUEVA YORK en el mundo (decisión 073): su centro y su marco.
 * Aparte de reglas/nuevaYork.ts y sin depender de nada más que del suelo de
 * Londres, para que lo puedan usar madrid.ts (`lugarEn`) y los demás sin
 * dependencias en círculo. LÓGICA PURA.
 */
import { SUELO_LONDRES } from './londresMarco.ts';
import { METROS_POR_TRAMO } from './torre.ts';

/** Dónde está el origen de Nueva York en el mundo (m). Lejos de todo (las ciudades van cada 6 km). */
export const CENTRO_NUEVA_YORK = { x: 30000, z: 0 } as const;
/** El suelo de Nueva York (m): a la altura del mirador de The Shard (1540): el contador no salta. */
export const SUELO_NUEVA_YORK = SUELO_LONDRES + METROS_POR_TRAMO;
/** Hasta dónde llega Nueva York alrededor de su centro (m). */
const RADIO_CIUDAD = 1500;

export function enNuevaYork(x: number, z: number): boolean {
  return Math.abs(x - CENTRO_NUEVA_YORK.x) < RADIO_CIUDAD && Math.abs(z - CENTRO_NUEVA_YORK.z) < RADIO_CIUDAD;
}

export function aLocalNuevaYork(x: number, z: number): { x: number; z: number } {
  return { x: x - CENTRO_NUEVA_YORK.x, z: z - CENTRO_NUEVA_YORK.z };
}

export function aMundoNuevaYork(x: number, z: number): { x: number; z: number } {
  return { x: x + CENTRO_NUEVA_YORK.x, z: z + CENTRO_NUEVA_YORK.z };
}
