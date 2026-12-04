/*
 * LO QUE CHOCA DE LA AVIONETA (decisión 087). Gabi, 4-dic: «las alas del
 * avión, en Valencia y en la montaña, se atraviesan y no se puede subir
 * encima». Antes solo chocaba el fuselaje de la de Valencia (un rectángulo
 * de 3 m de alto) y la de la cima no chocaba nada. Ahora las dos son las
 * mismas piezas, con las medidas del dibujo (mundo/avioneta.ts las usa):
 * - el FUSELAJE, desde el suelo (no se pasa por debajo: las ruedas y las
 *   patas lo tapan), más alto por delante que por la cola; se puede subir;
 * - el ALA, por encima de la cabeza (debajo se anda de pie), con su grosor:
 *   saltando por debajo se da con la cabeza, de lado su canto frena y
 *   encima se puede estar de pie, de punta a punta;
 * - el ESTABILIZADOR de la cola (se pisa) y la DERIVA (la aleta: choca).
 * Los tirantes del ala y la hélice son finos: no chocan. LÓGICA PURA.
 */
import { colocar, type Caja, type Obstaculos } from './obstaculos.ts';

/**
 * Medidas de la avioneta (m), desde su centro (en el suelo, bajo el ala): el
 * morro queda `morro` por delante (+z) y la cola `cola` por detrás; `ancho`
 * del fuselaje; `eje`, la altura del eje del fuselaje (lo que miden las
 * ruedas); el ala, a `ala.y` (su centro), con su grueso, su fondo y lo que
 * está adelantada.
 */
export const AVIONETA = {
  morro: 3.9,
  cola: 4.6,
  ancho: 1.4,
  envergadura: 11,
  eje: 1.25,
  ala: { y: 2.12, grueso: 0.16, fondo: 1.55, z: 0.55 },
} as const;

const A = AVIONETA;
const ALA = A.ala;

/** Las piezas que chocan, en el marco de la avioneta (x de lado, z hacia el morro, alturas sobre su suelo). */
export const PIEZAS_AVIONETA: readonly Caja[] = [
  // Fuselaje: de la cabina al morro, alto (llega al ala); de la cabina a la cola, más bajo y estrecho.
  { x: 0, z: (-1.4 + A.morro) / 2, mx: A.ancho / 2, mz: (A.morro + 1.4) / 2, y1: 2, pisable: true },
  { x: 0, z: (-A.cola - 1.4) / 2, mx: 0.5, mz: (A.cola - 1.4) / 2, y1: 1.7, pisable: true },
  // El ala, de punta a punta: se anda por debajo y se puede estar encima.
  { x: 0, z: ALA.z, mx: A.envergadura / 2, mz: ALA.fondo / 2, y0: ALA.y - ALA.grueso / 2, y1: ALA.y + ALA.grueso / 2, pisable: true },
  // El estabilizador (el ala pequeña de la cola) y la deriva (la aleta).
  { x: 0, z: -A.cola + 0.55, mx: 1.8, mz: 0.425, y0: A.eje + 0.08, y1: A.eje + 0.16, pisable: true },
  { x: 0, z: -A.cola + 0.65, mx: 0.06, mz: 0.65, y1: A.eje + 1.55 },
];

/** Las piezas de una avioneta aparcada en (x, z), mirando a `rumbo` (0 = el morro hacia +z, como `rotation.y`). */
export function obstaculosAvioneta(x: number, z: number, rumbo: number): Obstaculos {
  return { cajas: PIEZAS_AVIONETA.map((c) => colocar(c, x, z, rumbo)), postes: [] };
}
