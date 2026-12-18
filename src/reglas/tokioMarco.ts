/*
 * Dónde está TOKIO en el mundo (decisión 128): su centro y su marco. Aparte
 * de reglas/tokio.ts y sin depender de nada más que del suelo de El Cairo,
 * para que lo puedan usar madrid.ts (`lugarEn`) y los demás sin dependencias
 * en círculo. LÓGICA PURA.
 */
import { BASE_PANTALLA } from './torre.ts';

/** Dónde está el origen de Tokio en el mundo (m). Lejos de todo (las ciudades van cada 6 km). */
export const CENTRO_TOKIO = { x: 48000, z: 0 } as const;
/** El suelo de Tokio (m): a la altura de la cúspide de la Gran Pirámide (1710): el contador no salta. */
export const SUELO_TOKIO = BASE_PANTALLA[10]!;
/** Hasta dónde llega Tokio alrededor de su centro (m). */
const RADIO_CIUDAD = 1500;

export function enTokio(x: number, z: number): boolean {
  return Math.abs(x - CENTRO_TOKIO.x) < RADIO_CIUDAD && Math.abs(z - CENTRO_TOKIO.z) < RADIO_CIUDAD;
}

export function aLocalTokio(x: number, z: number): { x: number; z: number } {
  return { x: x - CENTRO_TOKIO.x, z: z - CENTRO_TOKIO.z };
}

export function aMundoTokio(x: number, z: number): { x: number; z: number } {
  return { x: x + CENTRO_TOKIO.x, z: z + CENTRO_TOKIO.z };
}
