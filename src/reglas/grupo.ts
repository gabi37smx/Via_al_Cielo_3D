/*
 * LA EXPEDICIÓN EN GRUPO (decisión 135): lo que comparten los de una sala y
 * cuándo se pasa de ciudad.
 *
 * Nadie manda: cada uno publica en su presencia lo que sabe (`EstadoGrupo`) y
 * todos lo juntan igual (`fundir`). Como todo lo compartido solo crece (las
 * piezas, el Portal abierto, las veces que se ha llamado al lobo), da igual en
 * qué orden llegue, que llegue dos veces o que alguien entre, se vaya o se
 * quede sin conexión: al final todos saben lo mismo. Quien entra tarde lo lee
 * de la presencia, sin preguntar.
 *
 * Lo que eligió Gabi (19-dic): las piezas son de todos; sin vida vuelve solo
 * ese jugador; un lobo para el grupo; se cambia de ciudad cuando están todos.
 *
 * LÓGICA PURA: sin Three.js, sin DOM y sin red.
 */
import { SELLO } from './sello.ts';

const ULTIMO = SELLO.piezas - 1;
/** De cuántos se acuerda el lobo, además de con quien va (una sala son 8). */
const PREVIOS = 7;

/** El lobo del grupo: con quién va (`dueno`, un id) y los rescates que ha hecho ya en `capitulo`. */
export interface LoboGrupo {
  dueno: string;
  /** Sube cada vez que alguien lo llama o que rescata: vale lo último. */
  vez: number;
  capitulo: number;
  gastados: number;
  /** Con quién iba antes, del último al primero (sin `dueno`): si `dueno` se va, vuelve con el primero de estos que esté (decisión 155). */
  previos: string[];
}

/** Lo que cada uno publica en la sala. */
export interface EstadoGrupo {
  /** El capítulo en el que está él (0 = la cueva … 19 = México). */
  capitulo: number;
  /** El último sitio en el que ha dicho «listo para salir» (−1: ninguno). */
  listo: number;
  /** Las piezas del Sello del grupo. */
  piezas: number[];
  /** El capítulo más alto cuyo Portal ha abierto alguien (−1: ninguno). */
  portal: number;
  /** El último capítulo en el que el lobo del grupo ha comido (−1: ninguno; decisión 137). */
  comio: number;
  lobo: LoboGrupo | null;
}

export interface DelGrupo {
  id: string;
  nombre: string;
  estado: EstadoGrupo;
}

/**
 * El sitio de un capítulo: la cueva, la grieta y la montaña son el mismo (se
 * sube sin viaje, cada uno a su ritmo); cada ciudad, el suyo.
 */
export function sitioDeCapitulo(capitulo: number): number {
  return Math.max(capitulo, 2);
}

export function estadoInicial(capitulo: number, piezas: readonly number[] = [], comio = -1): EstadoGrupo {
  return { capitulo, listo: -1, piezas: [...piezas], portal: -1, comio, lobo: null };
}

const entero = (v: unknown, min: number, max: number): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;

/** Valida lo que llega de la red; null si no tiene buena pinta. */
export function leerEstadoGrupo(v: unknown): EstadoGrupo | null {
  if (typeof v !== 'object' || v === null) return null;
  // La 1.5.0 no manda `comio`: como si no hubiera comido.
  const { capitulo, listo, piezas, portal, comio = -1, lobo } = v as Record<string, unknown>;
  if (!entero(capitulo, 0, ULTIMO) || !entero(listo, -1, ULTIMO) || !entero(portal, -1, ULTIMO) || !entero(comio, -1, ULTIMO)) return null;
  if (!Array.isArray(piezas) || piezas.length > SELLO.piezas || !piezas.every((p) => entero(p, 0, ULTIMO))) return null;
  const estado: EstadoGrupo = { capitulo, listo, portal, comio, piezas: juntar(piezas as number[], []), lobo: null };
  if (lobo === null || lobo === undefined) return estado;
  if (typeof lobo !== 'object') return null;
  const l = lobo as Record<string, unknown>;
  if (typeof l.dueno !== 'string' || l.dueno.length === 0 || l.dueno.length > 64) return null;
  // La 1.12.0 no manda `previos`: como si no hubiera ido antes con nadie.
  const { previos = [] } = l;
  if (!Array.isArray(previos) || previos.length > PREVIOS || !previos.every((p) => typeof p === 'string' && p.length > 0 && p.length <= 64)) return null;
  if (!entero(l.vez, 1, 1e6) || !entero(l.capitulo, 0, ULTIMO) || !entero(l.gastados, 0, 10)) return null;
  return { ...estado, lobo: { dueno: l.dueno, vez: l.vez, capitulo: l.capitulo, gastados: l.gastados, previos: previos as string[] } };
}

function juntar(a: readonly number[], b: readonly number[]): number[] {
  return [...new Set([...a, ...b])].sort((x, y) => x - y);
}

/** De dos noticias del lobo, la que vale (la misma para todos, llegue la que llegue antes). */
function loboQueVale(a: LoboGrupo | null, b: LoboGrupo | null): LoboGrupo | null {
  if (!a || !b) return a ?? b;
  if (a.vez !== b.vez) return a.vez > b.vez ? a : b;
  if (a.dueno !== b.dueno) return a.dueno < b.dueno ? a : b;
  if (a.gastados !== b.gastados) return a.gastados > b.gastados ? a : b;
  if (a.previos.length !== b.previos.length) return a.previos.length > b.previos.length ? a : b;
  return a.previos.join() <= b.previos.join() ? a : b;
}

/** Lo mío, con lo compartido que saben los demás. Dónde estoy y si estoy listo, solo lo digo yo. */
export function fundir(mio: EstadoGrupo, otros: readonly EstadoGrupo[]): EstadoGrupo {
  let { piezas, portal, comio, lobo } = mio;
  for (const o of otros) {
    piezas = juntar(piezas, o.piezas);
    portal = Math.max(portal, o.portal);
    comio = Math.max(comio, o.comio);
    lobo = loboQueVale(lobo, o.lobo);
  }
  return { ...mio, piezas, portal, comio, lobo };
}

/** ¿Dicen lo mismo? (para no volver a publicarlo) */
export function iguales(a: EstadoGrupo, b: EstadoGrupo): boolean {
  return JSON.stringify([a.capitulo, a.listo, a.portal, a.comio, a.piezas, a.lobo]) === JSON.stringify([b.capitulo, b.listo, b.portal, b.comio, b.piezas, b.lobo]);
}

/**
 * Con qué se entra en un grupo en marcha: en la ciudad en la que van (en la
 * montaña, con el que vaya más abajo) y con lo que ya tienen.
 */
export function estadoAlEntrar(otros: readonly EstadoGrupo[]): EstadoGrupo {
  const sitio = Math.max(...otros.map((o) => sitioDeCapitulo(o.capitulo)), 2);
  const alli = otros.filter((o) => sitioDeCapitulo(o.capitulo) === sitio);
  return fundir(estadoInicial(alli.length > 0 ? Math.min(...alli.map((o) => o.capitulo)) : 0), otros);
}

/** Los que faltan por estar listos para salir del sitio en el que estoy. */
export function quienFalta(mio: EstadoGrupo, otros: readonly DelGrupo[]): DelGrupo[] {
  const sitio = sitioDeCapitulo(mio.capitulo);
  return otros.filter((o) => o.estado.listo < sitio && sitioDeCapitulo(o.estado.capitulo) <= sitio);
}

/**
 * ¿Me toca viajar a la ciudad siguiente? Cuando estamos listos todos o si
 * alguien ya se ha ido (estábamos todos y ha entrado uno nuevo, o me pilló sin
 * conexión): nunca se queda nadie atrás.
 */
export function tocaViajar(mio: EstadoGrupo, otros: readonly DelGrupo[]): boolean {
  const sitio = sitioDeCapitulo(mio.capitulo);
  if (sitio >= ULTIMO) return false;
  if (otros.some((o) => sitioDeCapitulo(o.estado.capitulo) > sitio)) return true;
  return mio.listo >= sitio && quienFalta(mio, otros).length === 0;
}

/**
 * Con quién va el lobo: con quien lo llamó el último; si se ha ido, con quien
 * lo tenía antes (decisión 155: no con el primero de la sala, que cambia si a
 * ese se le corta la conexión un momento), y si no queda ninguno (o no lo ha
 * llamado nadie), con el primero.
 */
export function duenoDelLobo(lobo: LoboGrupo | null, presentes: readonly string[]): string | null {
  const conocido = lobo && [lobo.dueno, ...lobo.previos].find((id) => presentes.includes(id));
  return conocido ?? presentes[0] ?? null;
}

/** `quien` llama al lobo, que iba con `estabaCon` (los rescates gastados siguen gastados). */
export function llamarAlLobo(lobo: LoboGrupo | null, quien: string, capitulo: number, estabaCon: string | null = null): LoboGrupo {
  const antes = [estabaCon, lobo?.dueno, ...(lobo?.previos ?? [])].filter((id): id is string => !!id && id !== quien);
  return { dueno: quien, vez: (lobo?.vez ?? 0) + 1, capitulo, gastados: rescatesGastados(lobo, capitulo), previos: [...new Set(antes)].slice(0, PREVIOS) };
}

/** Los rescates que el lobo ya ha hecho en este sitio (en el siguiente, de nuevo). */
export function rescatesGastados(lobo: LoboGrupo | null, capitulo: number): number {
  return lobo && sitioDeCapitulo(lobo.capitulo) === sitioDeCapitulo(capitulo) ? lobo.gastados : 0;
}

/** El lobo acaba de rescatar a `quien`. */
export function gastarRescate(lobo: LoboGrupo | null, quien: string, capitulo: number): LoboGrupo {
  const l = llamarAlLobo(lobo, quien, capitulo);
  return { ...l, gastados: l.gastados + 1 };
}
