/*
 * LOS PODERES DEL LOBO en La Expedición (Fase 3; decisión 113). Gabi eligió
 * cuatro: huele las piezas, ahuyenta a los animales, te rescata al caer y
 * sube de nivel. Las ayudas, SOLO en La Expedición (en la carrera y jugando
 * solo normal, el lobo sigue siendo un compañero sin poderes).
 *
 * Sube de nivel con las piezas del Sello encontradas (no se guarda nada más:
 * sale del progreso de la Expedición):
 * - Nivel 1 (al empezar): te sigue, huele los fragmentos y, pasado un rato,
 *   te lleva a la pieza (decisión 111).
 * - Nivel 2 (2 piezas): AHUYENTA. Si una rata, un gato, un camello o un oso
 *   se te echa encima y el lobo está cerca y a tu altura, se lanza ladrando y
 *   lo espanta (se vuelve a lo suyo y tarda en repetir). Luego necesita un
 *   rato para volver a hacerlo.
 * - Nivel 3 (5 piezas): RESCATA. La primera caída peligrosa de cada ciudad no
 *   quita vida: el lobo llega corriendo y te ayuda a levantarte.
 * - Nivel 4 (8 piezas): VETERANO. Ahuyenta el doble de a menudo y rescata dos
 *   veces por ciudad.
 *
 * LÓGICA PURA: sin Three.js, sin DOM y sin red.
 */

export const PODERES_LOBO = {
  /** Las piezas que hacen falta para cada nivel (el 1, el 2, el 3 y el 4). */
  piezasPorNivel: [0, 2, 5, 8],
  /** Ahuyenta si el lobo está a menos de `alcance` m de ti, a menos de `desnivel` m de tu altura… */
  alcance: 10,
  desnivel: 1.5,
  /** …y el animal que te persigue, a menos de `amenaza` m de ti. */
  amenaza: 4.5,
  /** Lo que tarda en poder volver a ahuyentar (s); el veterano, menos. */
  recarga: 10,
  recargaVeterano: 5,
  /** Lo que tarda en volver a por ti un animal espantado (s): una rata, un gato o un camello… */
  esperaEspantado: 8,
  /** …y lo que se aparta un oso (s; si te golpea, solo 2,5). */
  retiradaOso: 6,
} as const;

export type NivelLobo = 1 | 2 | 3 | 4;

export interface PoderesLobo {
  nivel: NivelLobo;
  /** Espanta a los animales que te persiguen. */
  ahuyenta: boolean;
  /** Lo que tarda en volver a espantar (s). */
  recarga: number;
  /** Las caídas peligrosas de cada ciudad que no quitan vida. */
  rescates: number;
}

/** El nivel del lobo con `piezas` del Sello encontradas. */
export function nivelLobo(piezas: number): NivelLobo {
  const p = PODERES_LOBO.piezasPorNivel;
  return piezas >= p[3] ? 4 : piezas >= p[2] ? 3 : piezas >= p[1] ? 2 : 1;
}

/** Lo que sabe hacer el lobo en cada nivel. */
export function poderesLobo(nivel: NivelLobo): PoderesLobo {
  return {
    nivel,
    ahuyenta: nivel >= 2,
    recarga: nivel >= 4 ? PODERES_LOBO.recargaVeterano : PODERES_LOBO.recarga,
    rescates: nivel >= 4 ? 2 : nivel >= 3 ? 1 : 0,
  };
}

/** Si al pasar de `antes` a `ahora` piezas el lobo sube de nivel, el nivel nuevo; si no, null. */
export function subeDeNivel(antes: number, ahora: number): NivelLobo | null {
  const n = nivelLobo(ahora);
  return n > nivelLobo(antes) ? n : null;
}

interface Punto3 {
  x: number;
  y: number;
  z: number;
}

/**
 * ¿Espanta ahora el lobo al animal que te persigue? Solo si sabe (nivel 2),
 * ya puede (`recargaQueda` 0), está cerca de ti y a tu altura, y el animal
 * (`amenaza`, null si no te persigue ninguno) ya se te echa encima.
 */
export function tocaAhuyentar(p: PoderesLobo, recargaQueda: number, lobo: Punto3, jugador: Punto3, amenaza: { x: number; z: number } | null): boolean {
  if (!p.ahuyenta || recargaQueda > 0 || !amenaza) return false;
  if (Math.hypot(lobo.x - jugador.x, lobo.z - jugador.z) > PODERES_LOBO.alcance || Math.abs(lobo.y - jugador.y) > PODERES_LOBO.desnivel) return false;
  return Math.hypot(amenaza.x - jugador.x, amenaza.z - jugador.z) <= PODERES_LOBO.amenaza;
}
