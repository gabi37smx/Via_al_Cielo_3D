/*
 * Dónde está la INDIA (Jaipur y el Hawa Mahal) en el mundo (decisión 152): su centro y su marco.
 * Aparte de reglas/india.ts y sin depender de nada más que del suelo de
 * China, para que lo puedan usar madrid.ts (`lugarEn`) y los demás sin
 * dependencias en círculo. LÓGICA PURA.
 */
import { BASE_PANTALLA } from './torre.ts';

/** Dónde está el origen de la India en el mundo (m). Lejos de todo (las ciudades van cada 6 km). */
export const CENTRO_INDIA = { x: 96000, z: 0 } as const;
/** El suelo de la India (m): a la altura de la torre más alta de la Gran Muralla, en China (2910): el contador no salta. */
export const SUELO_INDIA = BASE_PANTALLA[18]!;
/** Hasta dónde llega la India alrededor de su centro (m). */
const RADIO_CIUDAD = 1500;

export function enIndia(x: number, z: number): boolean {
  return Math.abs(x - CENTRO_INDIA.x) < RADIO_CIUDAD && Math.abs(z - CENTRO_INDIA.z) < RADIO_CIUDAD;
}

export function aLocalIndia(x: number, z: number): { x: number; z: number } {
  return { x: x - CENTRO_INDIA.x, z: z - CENTRO_INDIA.z };
}

export function aMundoIndia(x: number, z: number): { x: number; z: number } {
  return { x: x + CENTRO_INDIA.x, z: z + CENTRO_INDIA.z };
}
