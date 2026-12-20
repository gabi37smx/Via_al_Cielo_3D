/*
 * Dónde está MACHU PICCHU en el mundo (decisión 145): su centro y su marco.
 * Aparte de reglas/machuPicchu.ts y sin depender de nada más que del suelo de
 * Marrakech, para que lo puedan usar madrid.ts (`lugarEn`) y los demás sin
 * dependencias en círculo. LÓGICA PURA.
 */
import { BASE_PANTALLA } from './torre.ts';

/** Dónde está el origen de Machu Picchu en el mundo (m). Lejos de todo (las ciudades van cada 6 km). */
export const CENTRO_MACHU_PICCHU = { x: 72000, z: 0 } as const;
/** El suelo de Machu Picchu (m): a la altura de la terraza de la Koutoubia, en Marrakech (2310): el contador no salta. */
export const SUELO_MACHU_PICCHU = BASE_PANTALLA[14]!;
/** Hasta dónde llega Machu Picchu alrededor de su centro (m). */
const RADIO_CIUDAD = 1500;

export function enMachuPicchu(x: number, z: number): boolean {
  return Math.abs(x - CENTRO_MACHU_PICCHU.x) < RADIO_CIUDAD && Math.abs(z - CENTRO_MACHU_PICCHU.z) < RADIO_CIUDAD;
}

export function aLocalMachuPicchu(x: number, z: number): { x: number; z: number } {
  return { x: x - CENTRO_MACHU_PICCHU.x, z: z - CENTRO_MACHU_PICCHU.z };
}

export function aMundoMachuPicchu(x: number, z: number): { x: number; z: number } {
  return { x: x + CENTRO_MACHU_PICCHU.x, z: z + CENTRO_MACHU_PICCHU.z };
}
