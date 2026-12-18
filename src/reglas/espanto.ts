/*
 * EL LOBO ESPANTA A LAS AVES (decisión 118). Desde el nivel 2 de La
 * Expedición, el lobo ya espantaba a los animales del suelo (decisión 113);
 * a las aves no llegaba, porque él va por el suelo. Ahora AÚLLA: si un
 * murciélago, un águila, un gallo, un cuervo, una grulla o un tucán se te echa encima y el lobo está
 * cerca, todas las aves de alrededor huyen volando: suben y se alejan de ti,
 * no golpean mientras huyen y, al cabo de unos segundos, vuelven a su vuelo
 * de siempre (por donde iban, sin saltos).
 *
 * Las aves no guardan nada: su vuelo sale de la hora de la partida. Lo que se
 * guarda es qué aves están espantadas y desde cuándo (`Espantadas`, una por
 * jugador, como los desvíos del acecho). Lógica pura (sin Three.js).
 */

export const ESPANTO = {
  /** El aullido espanta a las aves que haya a menos de esto (m) de ti. */
  radio: 9,
  /** Lo que dura la huida (s): se van y vuelven. */
  dura: 7,
  /** Lo más que suben (m)… */
  sube: 7,
  /** …y lo más que se alejan de ti (m). */
  aleja: 8,
} as const;

export type TipoAve = 'murcielago' | 'aguila' | 'gallo' | 'cuervo' | 'grulla' | 'tucan';

/** Una huida: cuándo empezó y hacia dónde (en horizontal, lejos de ti; de largo 1). */
export interface Huida {
  desde: number;
  dx: number;
  dz: number;
}

/** Las aves espantadas (por su clave) y su huida. */
export type Espantadas = Map<string, Huida>;

/** La clave de un ave: su tipo y su número en la lista. */
export const claveAve = (tipo: TipoAve, indice: number) => `${tipo}:${indice}`;

/** Cómo va la huida (0 al empezar, 1 al acabar), o −1 si no huye. */
export function progresoHuida(h: Huida | undefined, tiempo: number): number {
  if (!h) return -1;
  const p = (tiempo - h.desde) / ESPANTO.dura;
  return p >= 0 && p < 1 ? p : -1;
}

/** ¿Está huyendo ahora? (entonces no golpea) */
export function huyendo(e: Espantadas | undefined, clave: string, tiempo: number): boolean {
  return progresoHuida(e?.get(clave), tiempo) >= 0;
}

/**
 * Lo que se aparta de su vuelo de siempre (m). Sale deprisa (el susto), se
 * queda lejos un rato y vuelve despacio: al empezar y al acabar, nada (no
 * da saltos).
 */
export function desvioHuida(e: Espantadas | undefined, clave: string, tiempo: number): { x: number; y: number; z: number } | null {
  const h = e?.get(clave);
  const p = progresoHuida(h, tiempo);
  if (!h || p < 0) return null;
  // Sube en el primer 20 % (rápido), se queda y vuelve en el último 45 % (suave).
  const f = p < 0.2 ? Math.sin((p / 0.2) * (Math.PI / 2)) : p < 0.55 ? 1 : 0.5 + 0.5 * Math.cos(((p - 0.55) / 0.45) * Math.PI);
  return { x: h.dx * ESPANTO.aleja * f, y: ESPANTO.sube * f, z: h.dz * ESPANTO.aleja * f };
}

/** Hacia dónde mira el ave que huye (rad, 0 = +z): se va por su camino y vuelve de frente; null si no huye. */
export function rumboHuida(e: Espantadas | undefined, clave: string, tiempo: number): number | null {
  const h = e?.get(clave);
  const p = progresoHuida(h, tiempo);
  if (!h || p < 0 || (p >= 0.2 && p < 0.55)) return null;
  const a = Math.atan2(h.dx, h.dz);
  return p < 0.2 ? a : a + Math.PI;
}

/** Espanta a un ave que está en (x, z) por un aullido junto a ti (jx, jz): huye lejos de ti. */
export function espantar(e: Espantadas, clave: string, tiempo: number, ave: { x: number; z: number }, jugador: { x: number; z: number }): void {
  let dx = ave.x - jugador.x;
  let dz = ave.z - jugador.z;
  const largo = Math.hypot(dx, dz);
  if (largo < 1e-6) {
    dx = 1;
    dz = 0;
  } else {
    dx /= largo;
    dz /= largo;
  }
  e.set(clave, { desde: tiempo, dx, dz });
}

/** Olvida las huidas que ya han acabado. */
export function olvidarHuidas(e: Espantadas, tiempo: number): void {
  for (const [clave, h] of e) if (tiempo - h.desde >= ESPANTO.dura) e.delete(clave);
}
