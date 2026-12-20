/*
 * Dónde está MARRAKECH en el mundo (decisión 144): su centro y su marco. Aparte
 * de reglas/marrakech.ts y sin depender de nada más que del suelo de Sídney,
 * para que lo puedan usar madrid.ts (`lugarEn`) y los demás sin dependencias en
 * círculo. LÓGICA PURA.
 */
import { BASE_PANTALLA } from './torre.ts';

/** Dónde está el origen de Marrakech en el mundo (m). Lejos de todo (las ciudades van cada 6 km). */
export const CENTRO_MARRAKECH = { x: 66000, z: 0 } as const;
/** El suelo de Marrakech (m): a la altura de la terraza de la Ópera, en Sídney (2160): el contador no salta. */
export const SUELO_MARRAKECH = BASE_PANTALLA[13]!;
/** Hasta dónde llega Marrakech alrededor de su centro (m). */
const RADIO_CIUDAD = 1500;

export function enMarrakech(x: number, z: number): boolean {
  return Math.abs(x - CENTRO_MARRAKECH.x) < RADIO_CIUDAD && Math.abs(z - CENTRO_MARRAKECH.z) < RADIO_CIUDAD;
}

export function aLocalMarrakech(x: number, z: number): { x: number; z: number } {
  return { x: x - CENTRO_MARRAKECH.x, z: z - CENTRO_MARRAKECH.z };
}

export function aMundoMarrakech(x: number, z: number): { x: number; z: number } {
  return { x: x + CENTRO_MARRAKECH.x, z: z + CENTRO_MARRAKECH.z };
}
