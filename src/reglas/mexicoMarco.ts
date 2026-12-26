/*
 * Dónde está la MÉXICO (Chichén Itzá y la pirámide de Kukulcán) en el mundo (decisión 153): su centro y su marco.
 * Aparte de reglas/mexico.ts y sin depender de nada más que del suelo de
 * la India, para que lo puedan usar madrid.ts (`lugarEn`) y los demás sin
 * dependencias en círculo. LÓGICA PURA.
 */
import { BASE_PANTALLA } from './torre.ts';

/** Dónde está el origen de México en el mundo (m). Lejos de todo (las ciudades van cada 6 km). */
export const CENTRO_MEXICO = { x: 102000, z: 0 } as const;
/** El suelo de México (m): a la altura de lo alto del Hawa Mahal, en la India (3060): el contador no salta. */
export const SUELO_MEXICO = BASE_PANTALLA[19]!;
/** Hasta dónde llega México alrededor de su centro (m). */
const RADIO_CIUDAD = 1500;

export function enMexico(x: number, z: number): boolean {
  return Math.abs(x - CENTRO_MEXICO.x) < RADIO_CIUDAD && Math.abs(z - CENTRO_MEXICO.z) < RADIO_CIUDAD;
}

export function aLocalMexico(x: number, z: number): { x: number; z: number } {
  return { x: x - CENTRO_MEXICO.x, z: z - CENTRO_MEXICO.z };
}

export function aMundoMexico(x: number, z: number): { x: number; z: number } {
  return { x: x + CENTRO_MEXICO.x, z: z + CENTRO_MEXICO.z };
}
