/*
 * EL VIENTO DE LAS CIUDADES (decisiones 147 y 152), desde la India (la
 * pantalla 19). LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * En un tramo de la subida, entre dos terrazas, sopla a RACHAS, siempre de lado
 * (a lo largo de la fachada, nunca hacia fuera). Cada racha AVISA antes: un
 * segundo en el que suena y se mueven los banderines y los polvos hacia donde
 * va a empujar. Solo empuja EN EL AIRE: de pie en un saliente se espera a que
 * pase. Nunca donde sale el animal gigante, donde se caen los bloques ni donde
 * se posan los pavos reales (nunca dos peligros a la vez).
 *
 * Dónde y cuándo sopla sale de la semilla y del tiempo de la partida, como el
 * de la montaña (aire.ts): los mismos números para todos los de la sala.
 */
import { tramoGrande } from './animalGrande.ts';
import { crearAzar, derivarSemilla, entre } from './azar.ts';

export const VIENTO = {
  /** Cada cuánto hay una racha (s): lo que avisa, lo que sopla y, el resto, calma. */
  ciclo: 5.4,
  aviso: 1,
  sopla: 2.2,
} as const;

/** Lo fuerte que sopla en cada pantalla (por su índice), en m/s: de menos a más. */
export const FUERZA_VIENTO: Readonly<Record<number, readonly [number, number]>> = {
  18: [3, 3.8], // la India
  19: [3.6, 4.4], // México
};

/** Dónde sopla en una pantalla: de `y0` a `y1` (m del juego). */
export interface TramoViento {
  indice: number;
  semilla: number;
  y0: number;
  y1: number;
}

/** El tramo del viento de una pantalla: el trozo del medio en el que NO sale el animal gigante. null si no hay. */
export function tramoViento(semilla: number, indice: number, paradas: readonly number[]): TramoViento | null {
  if (!FUERZA_VIENTO[indice]) return null;
  const grande = tramoGrande(semilla, indice, paradas);
  const k = paradas.findIndex((p, i) => i > 0 && i < paradas.length - 1 && p !== grande?.y1);
  return k < 0 ? null : { indice, semilla, y0: paradas[k - 1]! + 1, y1: paradas[k]! - 0.6 };
}

export interface Racha {
  fase: 'calma' | 'avisa' | 'sopla';
  /** Lo que lleva de su fase (0-1). */
  q: number;
  /** +1 hacia +x, −1 hacia −x (quien sube mira a +z: +x le queda a la izquierda). */
  sentido: 1 | -1;
  /** Lo que empuja ahora (m/s). */
  empuje: number;
}

/** La racha de este momento (`tiempo`: s de partida). Sube y baja sin tirones. */
export function rachaEn(t: TramoViento, tiempo: number): Racha {
  const k = Math.floor(Math.max(tiempo, 0) / VIENTO.ciclo);
  const azar = crearAzar(derivarSemilla(t.semilla, 8000 + t.indice * 100000 + k));
  const sentido = azar() < 0.5 ? -1 : 1;
  const [min, max] = FUERZA_VIENTO[t.indice]!;
  const fuerza = entre(azar, min, max);
  const s = Math.max(tiempo, 0) - k * VIENTO.ciclo;
  if (s < VIENTO.aviso) return { fase: 'avisa', q: s / VIENTO.aviso, sentido, empuje: 0 };
  const q = (s - VIENTO.aviso) / VIENTO.sopla;
  if (q >= 1) return { fase: 'calma', q: 0, sentido, empuje: 0 };
  return { fase: 'sopla', q, sentido, empuje: fuerza * Math.min(Math.sin(Math.PI * q) * 1.6, 1) };
}

/** El tramo en el que está quien tiene los pies a la altura `y`, en esa pantalla (o null). */
export function vientoDonde(tramos: readonly TramoViento[], indice: number, y: number): TramoViento | null {
  return tramos.find((t) => t.indice === indice && y >= t.y0 && y <= t.y1) ?? null;
}

/** Hacia dónde lleva el viento (m/s, en el mundo) a quien está en el aire ahí. */
export function empujeEn(tramos: readonly TramoViento[], indice: number, y: number, tiempo: number): { x: number; z: number } {
  const t = vientoDonde(tramos, indice, y);
  if (!t) return { x: 0, z: 0 };
  const r = rachaEn(t, tiempo);
  return { x: r.empuje * r.sentido, z: 0 };
}

/** ¿Acaba de empezar a avisar una racha en este paso? (para que suene) */
export function empiezaRacha(tiempo: number, paso: number): boolean {
  // Un pelín corrido: que el redondeo de sumar pasos no la cuente dos veces en el cambio justo de ciclo.
  const cual = (s: number) => Math.floor((Math.max(s, 0) + paso / 5) / VIENTO.ciclo);
  return cual(tiempo - paso) < cual(tiempo);
}
