/*
 * El «idioma» de la red. LÓGICA PURA (sin Supabase ni DOM): códigos de sala,
 * quién es el anfitrión y cómo se empaqueta el estado de un escalador.
 *
 * Cómo funciona la carrera en red (docs/diseno.md):
 * - Cada jugador simula SU escalador y envía su estado ~10 veces por segundo.
 * - Los demás lo ven interpolado con un pequeño retardo (red/interpolacion.ts).
 * - El anfitrión es el que lleva más tiempo en la sala; su semilla es la de
 *   la torre. Si se va, lo es el siguiente (y ya tiene la misma semilla).
 */
import type { Postura } from '../jugador/control.ts';
import { PUESTOS } from '../reglas/torre.ts';
import type { Look } from '../nucleo/tienda.ts';
import type { EstadoGrupo } from '../reglas/grupo.ts';

/** Personas en una sala (decisión 108: 8; antes 4). Los huecos, si se quiere, los llenan rivales del ordenador. */
export const MAX_JUGADORES = PUESTOS;
/** Estados por segundo que envía cada jugador. */
export const ENVIOS_POR_SEGUNDO = 10;

/** Sin I ni O: no se confunden con 1 y 0 al dictar el código. */
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

export function generarCodigo(azar: () => number = Math.random): string {
  return Array.from({ length: 4 }, () => LETRAS[Math.floor(azar() * LETRAS.length)]).join('');
}

/** Limpia lo que escribe el jugador: «ab-cd » → «ABCD». Devuelve null si no vale. */
export function normalizarCodigo(texto: string): string | null {
  const c = texto.toUpperCase().replace(/[^A-Z]/g, '');
  return c.length === 4 ? c : null;
}

/** Nombre visible: sin caracteres raros y como mucho 12 letras. */
export function limpiarNombre(texto: string): string {
  const n = texto.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12);
  return n || 'Escalador';
}

/** Con quién se sube (idea I5): se elige en el menú, no se adivina por el nombre. */
export type Aspecto = 'escalador' | 'escaladora';
export const ASPECTOS: readonly Aspecto[] = ['escalador', 'escaladora'];

/** Lee un aspecto que llega de fuera (red, URL, localStorage); si no vale, escalador. */
export function leerAspecto(valor: unknown): Aspecto {
  return ASPECTOS.includes(valor as Aspecto) ? (valor as Aspecto) : 'escalador';
}

export interface Miembro {
  id: string;
  nombre: string;
  /** Escalador o escaladora: los rivales te ven como te has elegido. */
  aspecto: Aspecto;
  /** Lo comprado en la tienda que lleva puesto (decisión 109): los rivales te ven vestido así. */
  look?: Look;
  /** Cuándo entró en la sala (ms desde 1970): el más antiguo es el anfitrión. */
  unidoEn: number;
  /** Semilla de la torre que trae este jugador. */
  semilla: number;
  /** En una sala de La Expedición (decisión 135): lo que sabe del grupo. Sin él, la sala es de carreras. */
  expedicion?: EstadoGrupo;
}

/** Orden de la sala: por antigüedad (y por id si entraron a la vez). */
export function ordenarMiembros(miembros: Miembro[]): Miembro[] {
  return [...miembros].sort((a, b) => a.unidoEn - b.unidoEn || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

export function elegirAnfitrion(miembros: Miembro[]): Miembro | undefined {
  return ordenarMiembros(miembros)[0];
}

/**
 * Cuándo dice haber entrado quien VUELVE tras perder la conexión (decisión
 * 119): como si acabara de llegar, detrás de todos los que se quedaron. Así no
 * vuelve a ser el anfitrión: mientras no estaba, la sala ha podido seguir sin
 * él (otro dio etapas por acabadas, otro dio salidas) y quien manda tiene que
 * ser uno que lo ha visto todo. No basta con «ahora»: el reloj de cada
 * ordenador va a su aire y el de otro puede ir adelantado.
 */
export function unidoAlVolver(miembros: readonly Miembro[], yo: string, ahora: number): number {
  return Math.max(ahora, ...miembros.filter((m) => m.id !== yo).map((m) => m.unidoEn + 1));
}

/** ¿Este jugador cabe? Solo los MAX_JUGADORES más antiguos juegan. */
export function cabeEnSala(miembros: Miembro[], id: string): boolean {
  return ordenarMiembros(miembros).slice(0, MAX_JUGADORES).some((m) => m.id === id);
}

/**
 * Sin noticias de un jugador en tanto tiempo (ms), se marca «sin señal» en la
 * lista de la sala (decisión 119): se le ha cortado la conexión y Supabase
 * tarda casi un minuto en darlo por ido. Los estados llegan como poco una vez
 * por segundo (la reserva con 8), así que 4 s sin nada ya es un corte.
 */
export const SIN_SENAL = 4_000;

/** Los jugadores de los que no llega nada desde hace más de `SIN_SENAL` ms (solo los que ya habían mandado algo). */
export function sinSenal(ultimaVez: ReadonlyMap<string, number>, ahora: number): Set<string> {
  return new Set([...ultimaVez].filter(([, t]) => ahora - t > SIN_SENAL).map(([id]) => id));
}

/* ---------- Estado de un escalador ---------- */

export const POSTURAS: readonly Postura[] = ['quieto', 'corriendo', 'subiendo', 'cayendo', 'dobleSalto', 'colgado', 'trepando', 'cuerda', 'piolets'];

export interface EstadoRed {
  /** Reloj del que lo envía (ms). Solo sirve para espaciar los estados. */
  t: number;
  x: number;
  y: number;
  z: number;
  orientacion: number;
  postura: Postura;
  rapidez: number;
  /** Progreso de la voltereta del doble salto o de trepar (0-1). */
  voltereta: number;
  /** El lobo del grupo, si va con este jugador (La Expedición en grupo, decisión 135). */
  lobo?: LoboRed;
}

/** Lo que hace el lobo (los mismos estados que en bots/companero.ts). */
export const ESTADOS_LOBO = ['sigue', 'sentado', 'salta', 'olfatea'] as const;

/** Dónde está el lobo del grupo: lo mueve quien va con él y los demás lo ven. */
export interface LoboRed {
  x: number;
  y: number;
  z: number;
  orientacion: number;
  estado: (typeof ESTADOS_LOBO)[number];
  /** Por dónde va el salto (0-1). */
  salto: number;
}

/*
 * Se envía como una lista de números redondeados (cm y milésimas): unas 40
 * cifras en vez de un objeto con nombres. 10 veces por segundo × 8
 * jugadores, se nota.
 */
export function codificar(e: EstadoRed): number[] {
  const cm = (v: number) => Math.round(v * 100) / 100;
  return [
    Math.round(e.t),
    cm(e.x),
    cm(e.y),
    cm(e.z),
    Math.round(e.orientacion * 1000) / 1000,
    POSTURAS.indexOf(e.postura),
    cm(e.rapidez),
    Math.round(e.voltereta * 100) / 100,
    ...(e.lobo ? [cm(e.lobo.x), cm(e.lobo.y), cm(e.lobo.z), cm(e.lobo.orientacion), ESTADOS_LOBO.indexOf(e.lobo.estado), cm(e.lobo.salto)] : []),
  ];
}

/** Devuelve null si el mensaje no tiene buena pinta (no se confía en la red). */
export function decodificar(d: unknown): EstadoRed | null {
  if (!Array.isArray(d) || (d.length !== 8 && d.length !== 14) || !d.every((v) => typeof v === 'number' && Number.isFinite(v))) return null;
  const [t, x, y, z, orientacion, p, rapidez, voltereta] = d as number[];
  const postura = POSTURAS[p!];
  if (!postura) return null;
  const e: EstadoRed = { t: t!, x: x!, y: y!, z: z!, orientacion: orientacion!, postura, rapidez: rapidez!, voltereta: voltereta! };
  if (d.length === 8) return e;
  const [lx, ly, lz, giro, l, salto] = (d as number[]).slice(8);
  const estado = ESTADOS_LOBO[l!];
  return estado ? { ...e, lobo: { x: lx!, y: ly!, z: lz!, orientacion: giro!, estado, salto: salto! } } : null;
}

/* ---------- Mensajes de la carrera (sesión 6; por etapas, decisión 048) ---------- */

/** Pantallas que puede tener una carrera como mucho (las 27 del 2D). */
export const MAX_PANTALLAS = 27;

/**
 * - `salida`: el anfitrión da la salida de la etapa `etapa` de la carrera
 *   número `ronda`: qué pantallas tiene la carrera (`pantallas`, por su
 *   índice), qué personas juegan (`jugadores`, sus id; quien no está mira y
 *   entra en la siguiente) y cuántos rivales del ordenador (`bots`). Cada uno
 *   arranca su cuenta atrás al recibirlo.
 * - `meta`: un jugador ha llegado a la meta de la etapa con este tiempo (s).
 * - `estrella`: un jugador ha cogido la estrella de cima `cual` (0-2).
 * - `reaccion`: un jugador manda la reacción `cual` (0-3: 👏 😂 😱 🔥). Vale
 *   en cualquier momento (también en la sala de espera): no lleva ronda.
 * - `finEtapa`: el anfitrión da la etapa por acabada (han llegado todos o se
 *   ha acabado la cuenta atrás de cierre) con los puntos de cada uno en ella
 *   (con sus estrellas) y, si cierra un bloque, quién se lleva su bonus. Los
 *   reparte él: las alturas de los demás llegan por la red con retraso y así
 *   todos suman lo mismo. Luego, el marcador y, si hay, el viaje.
 * - `comoVa` (decisión 067): quien acaba de entrar en la sala pregunta si hay
 *   una carrera en marcha. Si la hay, el anfitrión vuelve a mandar la `salida`
 *   de la etapa en curso con `enMarcha`: cuánto lleva, los puntos de cada uno
 *   y quién ha llegado ya. Así quien llega tarde la ve en su pantalla (no en
 *   la cueva) y juega desde la siguiente. Los demás ya la tienen: la ignoran.
 *   Con `vuelvo` (decisión 119) pregunta quien vuelve tras perder la conexión:
 *   a él se le contesta también entre etapas y con la carrera acabada, y su
 *   `enMarcha` lleva el `fin` de la etapa si ya se ha acabado.
 */
export interface EnMarcha {
  /** Segundos desde la salida de la etapa. */
  tiempo: number;
  /** Los puntos de cada uno en la carrera (antes de esta etapa). */
  totales: [string, number][];
  /** Quién ha llegado ya a la meta de la etapa, y en cuánto. */
  llegadas: [string, number][];
  /**
   * Si la etapa ya se ha acabado (decisión 119: para quien vuelve tras perder
   * la conexión): sus puntos y su bonus, como en `finEtapa`, y los segundos
   * que le quedan a la espera hasta la salida de la siguiente.
   */
  fin?: FinDeEtapa;
}

/** Cómo acabó una etapa: lo que lleva `finEtapa` y, al repetirlo, lo que queda de espera. */
export interface FinDeEtapa {
  puntos: [string, number][];
  bonus: string[];
  espera: number;
}

export type MensajeCarrera =
  | { tipo: 'salida'; ronda: number; etapa: number; pantallas: number[]; jugadores: string[]; bots: number; enMarcha?: EnMarcha }
  | { tipo: 'comoVa'; vuelvo?: boolean }
  | { tipo: 'meta'; ronda: number; etapa: number; tiempo: number }
  | { tipo: 'estrella'; ronda: number; etapa: number; cual: number }
  | { tipo: 'reaccion'; cual: number }
  | { tipo: 'finEtapa'; ronda: number; etapa: number; puntos: [string, number][]; bonus: string[] };

const esEntero = (v: unknown, min: number, max: number): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;

/** Valida el `enMarcha` de una salida repetida para quien llega tarde. */
function leerEnMarcha(v: unknown): EnMarcha | null {
  if (typeof v !== 'object' || v === null) return null;
  const { tiempo, totales, llegadas, fin } = v as Record<string, unknown>;
  if (typeof tiempo !== 'number' || !Number.isFinite(tiempo) || tiempo < 0 || tiempo > 3600) return null;
  const par = (max: number) => (p: unknown) => Array.isArray(p) && p.length === 2 && typeof p[0] === 'string' && p[0].length > 0 && p[0].length <= 64 && typeof p[1] === 'number' && Number.isFinite(p[1]) && p[1] >= 0 && p[1] <= max;
  if (!Array.isArray(totales) || totales.length > MAX_JUGADORES || !totales.every(par(1000))) return null;
  if (!Array.isArray(llegadas) || llegadas.length > MAX_JUGADORES || !llegadas.every(par(3600))) return null;
  const pares = (a: unknown[]) => a.map((p) => [(p as [string, number])[0], (p as [string, number])[1]] as [string, number]);
  const em: EnMarcha = { tiempo, totales: pares(totales), llegadas: pares(llegadas) };
  if (fin === undefined) return em;
  if (typeof fin !== 'object' || fin === null) return null;
  const { puntos, bonus, espera } = fin as Record<string, unknown>;
  const p = leerPuntos(puntos, bonus);
  if (!p || typeof espera !== 'number' || !Number.isFinite(espera) || espera < 0 || espera > 600) return null;
  return { ...em, fin: { ...p, espera } };
}

/** Los puntos de una etapa y quién se lleva el bonus (de `finEtapa` o del `fin` de un `enMarcha`); null si no tienen buena pinta. */
function leerPuntos(puntos: unknown, bonus: unknown): { puntos: [string, number][]; bonus: string[] } | null {
  const vale = (p: unknown) => Array.isArray(p) && p.length === 2 && typeof p[0] === 'string' && p[0].length <= 64 && esEntero(p[1], 0, 20);
  if (!Array.isArray(puntos) || puntos.length > MAX_JUGADORES || !puntos.every(vale)) return null;
  if (!Array.isArray(bonus) || bonus.length > MAX_JUGADORES || !bonus.every((b) => typeof b === 'string' && b.length > 0 && b.length <= 64)) return null;
  return { puntos: puntos.map((p) => [p[0], p[1]] as [string, number]), bonus: [...bonus] as string[] };
}

/** Valida un mensaje de carrera que llega de la red; null si no tiene buena pinta. */
export function leerMensajeCarrera(m: unknown): MensajeCarrera | null {
  if (typeof m !== 'object' || m === null) return null;
  const { tipo, ronda, etapa, pantallas, jugadores, bots, tiempo, puntos, bonus, cual, enMarcha, vuelvo } = m as Record<string, unknown>;
  if (tipo === 'reaccion') return esEntero(cual, 0, 3) ? { tipo, cual } : null;
  if (tipo === 'comoVa') return vuelvo === true ? { tipo, vuelvo } : { tipo };
  if (!esEntero(ronda, 1, Number.MAX_SAFE_INTEGER) || !esEntero(etapa, 0, MAX_PANTALLAS - 1)) return null;
  if (tipo === 'salida') {
    if (!esEntero(bots, 0, MAX_JUGADORES - 1)) return null;
    if (!Array.isArray(pantallas) || pantallas.length < 1 || pantallas.length > MAX_PANTALLAS || !pantallas.every((p) => esEntero(p, 0, MAX_PANTALLAS - 1))) return null;
    if (etapa >= pantallas.length) return null;
    if (!Array.isArray(jugadores) || jugadores.length > MAX_JUGADORES || !jugadores.every((j) => typeof j === 'string' && j.length > 0 && j.length <= 64)) return null;
    const salida: MensajeCarrera = { tipo, ronda, etapa, pantallas: [...pantallas] as number[], jugadores: [...jugadores] as string[], bots };
    if (enMarcha === undefined) return salida;
    const em = leerEnMarcha(enMarcha);
    return em ? { ...salida, enMarcha: em } : null;
  }
  // Un tiempo de menos de 220 m / 14 m/s sería imposible (o una trampa): se tira.
  if (tipo === 'meta' && typeof tiempo === 'number' && Number.isFinite(tiempo) && tiempo >= 220 / 14 && tiempo < 3600) {
    return { tipo, ronda, etapa, tiempo };
  }
  if (tipo === 'estrella' && esEntero(cual, 0, 2)) return { tipo, ronda, etapa, cual };
  if (tipo === 'finEtapa') {
    const p = leerPuntos(puntos, bonus);
    return p ? { tipo, ronda, etapa, ...p } : null;
  }
  return null;
}
