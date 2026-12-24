/*
 * Dónde está RUSIA (Moscú) en el mundo (decisión 146): su centro y su marco.
 * Aparte de reglas/rusia.ts y sin depender de nada más que del suelo de
 * Machu Picchu, para que lo puedan usar madrid.ts (`lugarEn`) y los demás sin
 * dependencias en círculo. LÓGICA PURA.
 */
import { BASE_PANTALLA } from './torre.ts';

/** Dónde está el origen de Rusia en el mundo (m). Lejos de todo (las ciudades van cada 6 km). */
export const CENTRO_RUSIA = { x: 78000, z: 0 } as const;
/** El suelo de Rusia (m): a la altura de la cumbre del Huayna Picchu, en Machu Picchu (2460): el contador no salta. */
export const SUELO_RUSIA = BASE_PANTALLA[15]!;
/** Hasta dónde llega Rusia alrededor de su centro (m). */
const RADIO_CIUDAD = 1500;

export function enRusia(x: number, z: number): boolean {
  return Math.abs(x - CENTRO_RUSIA.x) < RADIO_CIUDAD && Math.abs(z - CENTRO_RUSIA.z) < RADIO_CIUDAD;
}

export function aLocalRusia(x: number, z: number): { x: number; z: number } {
  return { x: x - CENTRO_RUSIA.x, z: z - CENTRO_RUSIA.z };
}

export function aMundoRusia(x: number, z: number): { x: number; z: number } {
  return { x: x + CENTRO_RUSIA.x, z: z + CENTRO_RUSIA.z };
}
