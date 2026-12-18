/*
 * Dónde está RÍO en el mundo (decisión 130): su centro y su marco. Aparte de
 * reglas/rio.ts y sin depender de nada más que del suelo de Tokio, para que
 * lo puedan usar madrid.ts (`lugarEn`) y los demás sin dependencias en
 * círculo. LÓGICA PURA.
 */
import { BASE_PANTALLA } from './torre.ts';

/** Dónde está el origen de Río en el mundo (m). Lejos de todo (las ciudades van cada 6 km). */
export const CENTRO_RIO = { x: 54000, z: 0 } as const;
/** El suelo de Río (m): a la altura de la terraza de la pagoda de Tokio (1860): el contador no salta. */
export const SUELO_RIO = BASE_PANTALLA[11]!;
/** Hasta dónde llega Río alrededor de su centro (m). */
const RADIO_CIUDAD = 1500;

export function enRio(x: number, z: number): boolean {
  return Math.abs(x - CENTRO_RIO.x) < RADIO_CIUDAD && Math.abs(z - CENTRO_RIO.z) < RADIO_CIUDAD;
}

export function aLocalRio(x: number, z: number): { x: number; z: number } {
  return { x: x - CENTRO_RIO.x, z: z - CENTRO_RIO.z };
}

export function aMundoRio(x: number, z: number): { x: number; z: number } {
  return { x: x + CENTRO_RIO.x, z: z + CENTRO_RIO.z };
}
