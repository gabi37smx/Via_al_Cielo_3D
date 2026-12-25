/*
 * Dónde está GRECIA (Atenas) en el mundo (decisión 150): su centro y su marco.
 * Aparte de reglas/grecia.ts y sin depender de nada más que del suelo de
 * Rusia, para que lo puedan usar madrid.ts (`lugarEn`) y los demás sin
 * dependencias en círculo. LÓGICA PURA.
 */
import { BASE_PANTALLA } from './torre.ts';

/** Dónde está el origen de Grecia en el mundo (m). Lejos de todo (las ciudades van cada 6 km). */
export const CENTRO_GRECIA = { x: 84000, z: 0 } as const;
/** El suelo de Grecia (m): a la altura de la cumbre de San Basilio, en Rusia (2610): el contador no salta. */
export const SUELO_GRECIA = BASE_PANTALLA[16]!;
/** Hasta dónde llega Grecia alrededor de su centro (m). */
const RADIO_CIUDAD = 1500;

export function enGrecia(x: number, z: number): boolean {
  return Math.abs(x - CENTRO_GRECIA.x) < RADIO_CIUDAD && Math.abs(z - CENTRO_GRECIA.z) < RADIO_CIUDAD;
}

export function aLocalGrecia(x: number, z: number): { x: number; z: number } {
  return { x: x - CENTRO_GRECIA.x, z: z - CENTRO_GRECIA.z };
}

export function aMundoGrecia(x: number, z: number): { x: number; z: number } {
  return { x: x + CENTRO_GRECIA.x, z: z + CENTRO_GRECIA.z };
}
