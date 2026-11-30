/*
 * Dónde está ROMA en el mundo (decisión 077): su centro y su marco. Aparte
 * de reglas/roma.ts y sin depender de nada más que del suelo de Nueva York,
 * para que lo puedan usar madrid.ts (`lugarEn`) y los demás sin dependencias
 * en círculo. LÓGICA PURA.
 */
import { SUELO_NUEVA_YORK } from './nuevaYorkMarco.ts';
import { METROS_POR_TRAMO } from './torre.ts';

/** Dónde está el origen de Roma en el mundo (m). Lejos de todo (las ciudades van cada 6 km). */
export const CENTRO_ROMA = { x: 36000, z: 0 } as const;
/** El suelo de Roma (m): a la altura del mirador del Empire State (1760): el contador no salta. */
export const SUELO_ROMA = SUELO_NUEVA_YORK + METROS_POR_TRAMO;
/** Hasta dónde llega Roma alrededor de su centro (m). */
const RADIO_CIUDAD = 1500;

export function enRoma(x: number, z: number): boolean {
  return Math.abs(x - CENTRO_ROMA.x) < RADIO_CIUDAD && Math.abs(z - CENTRO_ROMA.z) < RADIO_CIUDAD;
}

export function aLocalRoma(x: number, z: number): { x: number; z: number } {
  return { x: x - CENTRO_ROMA.x, z: z - CENTRO_ROMA.z };
}

export function aMundoRoma(x: number, z: number): { x: number; z: number } {
  return { x: x + CENTRO_ROMA.x, z: z + CENTRO_ROMA.z };
}
