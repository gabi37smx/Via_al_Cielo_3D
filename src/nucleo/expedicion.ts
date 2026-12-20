/*
 * EL PROGRESO DE LA EXPEDICIÓN (Fase 3 paso 2; decisión 110). Se guarda en el
 * navegador: la torre (su semilla: así las piezas siguen donde estaban), hasta
 * qué capítulo (pantalla) se ha llegado, las piezas del Sello encontradas y si
 * ya se completó.
 *
 * Gabi (5-dic): sin vida, se vuelve al principio de la ciudad; desde el menú se
 * sigue por la última o se repite cualquiera de las ya abiertas (para buscar
 * las piezas que falten). Sin ranking: con ayudas no sería justo.
 *
 * La lectura es LÓGICA PURA (`leerExpedicion`), con pruebas.
 */
import { SELLO } from '../reglas/sello.ts';

export interface Expedicion {
  semilla: number;
  /** El capítulo más alto al que se ha llegado (0 = la cueva … 14 = Machu Picchu). */
  alcanzada: number;
  /** Las piezas encontradas (su pantalla), sin repetir. */
  piezas: number[];
  /** Ya se abrió el Portal con las 15 piezas. */
  completada: boolean;
  /** El último capítulo en el que el lobo ha comido (decisión 137): sigue con la barriga llena aunque se cierre el juego. */
  comio?: number;
}

const ULTIMA = SELLO.piezas - 1;

/** Una Expedición nueva, en una torre nueva. */
export function nuevaExpedicion(semilla: number): Expedicion {
  return { semilla: semilla >>> 0, alcanzada: 0, piezas: [], completada: false };
}

/** El progreso de un texto guardado (JSON); si no vale, null (no hay Expedición empezada). */
export function leerExpedicion(texto: string | null): Expedicion | null {
  try {
    const d: unknown = texto ? JSON.parse(texto) : null;
    if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
    const o = d as Record<string, unknown>;
    if (typeof o.semilla !== 'number' || !Number.isFinite(o.semilla)) return null;
    const alcanzada = typeof o.alcanzada === 'number' && Number.isFinite(o.alcanzada) ? Math.min(Math.max(Math.floor(o.alcanzada), 0), ULTIMA) : 0;
    const piezas = Array.isArray(o.piezas)
      ? [...new Set(o.piezas.filter((n): n is number => Number.isInteger(n) && n >= 0 && n <= alcanzada))].sort((a, b) => a - b)
      : [];
    const comio = Number.isInteger(o.comio) && (o.comio as number) >= 0 && (o.comio as number) <= alcanzada ? { comio: o.comio as number } : {};
    return { semilla: o.semilla >>> 0, alcanzada, piezas, completada: o.completada === true && piezas.length === SELLO.piezas, ...comio };
  } catch {
    return null;
  }
}

/** Se llega a un capítulo (sube `alcanzada` si es más alto). */
export function llegarACapitulo(e: Expedicion, pantalla: number): Expedicion {
  return { ...e, alcanzada: Math.min(Math.max(e.alcanzada, pantalla), ULTIMA) };
}

/** Se encuentra la pieza de un capítulo. */
export function encontrarPieza(e: Expedicion, pantalla: number): Expedicion {
  if (e.piezas.includes(pantalla)) return e;
  return { ...e, alcanzada: Math.max(e.alcanzada, pantalla), piezas: [...e.piezas, pantalla].sort((a, b) => a - b) };
}

export function tienePieza(e: Expedicion, pantalla: number): boolean {
  return e.piezas.includes(pantalla);
}

export function selloCompleto(e: Expedicion): boolean {
  return e.piezas.length === SELLO.piezas;
}

/* ---------- Guardada en el navegador ---------- */

const CLAVE = 'via-al-cielo-3d:expedicion';

/** La Expedición guardada, o null si no hay. */
export function expedicionGuardada(): Expedicion | null {
  try {
    return leerExpedicion(typeof localStorage === 'undefined' ? null : localStorage.getItem(CLAVE));
  } catch {
    return null;
  }
}

export function guardarExpedicion(e: Expedicion) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(e));
  } catch {
    /* sin almacenamiento: dura lo que la pestaña */
  }
}

/* ---------- Las de grupo (decisión 135): aparte de la de jugar solo ---------- */

/** Una Expedición en grupo guardada: con quién se ha jugado y cuándo fue la última vez. */
export interface ExpedicionGrupo extends Expedicion {
  con: string[];
  hora: number;
}

/** Se guardan las últimas: con los de casa, con los de clase… */
export const MAX_GRUPOS = 4;
const CLAVE_GRUPOS = 'via-al-cielo-3d:expediciones-en-grupo';

/** Lee las guardadas (JSON), de la más nueva a la más vieja; las que no valen, fuera. */
export function leerGrupos(texto: string | null): ExpedicionGrupo[] {
  try {
    const lista: unknown = texto ? JSON.parse(texto) : null;
    if (!Array.isArray(lista)) return [];
    return lista
      .flatMap((g: unknown) => {
        const e = leerExpedicion(JSON.stringify(g));
        if (!e) return [];
        const { con, hora } = g as Record<string, unknown>;
        return [{ ...e, con: Array.isArray(con) ? con.filter((n): n is string => typeof n === 'string').map((n) => n.slice(0, 12)).slice(0, 7) : [], hora: typeof hora === 'number' && Number.isFinite(hora) ? hora : 0 }];
      })
      .sort((a, b) => b.hora - a.hora)
      .slice(0, MAX_GRUPOS);
  } catch {
    return [];
  }
}

/** Apunta una en la lista: la de la misma torre se pone al día (con los nombres de antes y los de ahora). */
export function apuntarGrupo(lista: readonly ExpedicionGrupo[], nueva: ExpedicionGrupo): ExpedicionGrupo[] {
  const antes = lista.find((g) => g.semilla === nueva.semilla);
  const con = [...new Set([...nueva.con, ...(antes?.con ?? [])])].slice(0, 7);
  return [{ ...nueva, con }, ...lista.filter((g) => g.semilla !== nueva.semilla)].slice(0, MAX_GRUPOS);
}

export function gruposGuardados(): ExpedicionGrupo[] {
  try {
    return leerGrupos(typeof localStorage === 'undefined' ? null : localStorage.getItem(CLAVE_GRUPOS));
  } catch {
    return [];
  }
}

export function guardarGrupo(e: Expedicion, con: string[]) {
  try {
    localStorage.setItem(CLAVE_GRUPOS, JSON.stringify(apuntarGrupo(gruposGuardados(), { ...e, con, hora: Date.now() })));
  } catch {
    /* sin almacenamiento: dura lo que la pestaña */
  }
}
