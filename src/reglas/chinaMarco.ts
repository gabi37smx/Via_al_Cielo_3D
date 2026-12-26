/*
 * Dónde está CHINA (la Gran Muralla) en el mundo (decisión 151): su centro y su marco.
 * Aparte de reglas/china.ts y sin depender de nada más que del suelo de
 * Grecia, para que lo puedan usar madrid.ts (`lugarEn`) y los demás sin
 * dependencias en círculo. LÓGICA PURA.
 */
import { BASE_PANTALLA } from './torre.ts';

/** Dónde está el origen de China en el mundo (m). Lejos de todo (las ciudades van cada 6 km). */
export const CENTRO_CHINA = { x: 90000, z: 0 } as const;
/** El suelo de China (m): a la altura de la cumbre del Partenón, en Grecia (2760): el contador no salta. */
export const SUELO_CHINA = BASE_PANTALLA[17]!;
/** Hasta dónde llega China alrededor de su centro (m). */
const RADIO_CIUDAD = 1500;

export function enChina(x: number, z: number): boolean {
  return Math.abs(x - CENTRO_CHINA.x) < RADIO_CIUDAD && Math.abs(z - CENTRO_CHINA.z) < RADIO_CIUDAD;
}

export function aLocalChina(x: number, z: number): { x: number; z: number } {
  return { x: x - CENTRO_CHINA.x, z: z - CENTRO_CHINA.z };
}

export function aMundoChina(x: number, z: number): { x: number; z: number } {
  return { x: x + CENTRO_CHINA.x, z: z + CENTRO_CHINA.z };
}
