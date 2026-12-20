/*
 * Dónde está SÍDNEY en el mundo (decisión 140): su centro y su marco. Aparte de
 * reglas/sidney.ts y sin depender de nada más que del suelo de Río, para que
 * lo puedan usar madrid.ts (`lugarEn`) y los demás sin dependencias en
 * círculo. LÓGICA PURA.
 */
import { BASE_PANTALLA } from './torre.ts';

/** Dónde está el origen de Sídney en el mundo (m). Lejos de todo (las ciudades van cada 6 km). */
export const CENTRO_SIDNEY = { x: 60000, z: 0 } as const;
/** El suelo de Sídney (m): a la altura de la terraza del Cristo, en Río (2010): el contador no salta. */
export const SUELO_SIDNEY = BASE_PANTALLA[12]!;
/** Hasta dónde llega Sídney alrededor de su centro (m). */
const RADIO_CIUDAD = 1500;

export function enSidney(x: number, z: number): boolean {
  return Math.abs(x - CENTRO_SIDNEY.x) < RADIO_CIUDAD && Math.abs(z - CENTRO_SIDNEY.z) < RADIO_CIUDAD;
}

export function aLocalSidney(x: number, z: number): { x: number; z: number } {
  return { x: x - CENTRO_SIDNEY.x, z: z - CENTRO_SIDNEY.z };
}

export function aMundoSidney(x: number, z: number): { x: number; z: number } {
  return { x: x + CENTRO_SIDNEY.x, z: z + CENTRO_SIDNEY.z };
}
