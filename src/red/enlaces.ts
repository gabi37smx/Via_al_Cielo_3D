/*
 * Los ENLACES DIRECTOS entre navegadores (decisión 107): las reglas, sin
 * WebRTC ni Supabase. LÓGICA PURA, con pruebas en enlaces.test.ts.
 *
 * Por qué: Supabase gratis deja 100 mensajes por segundo para TODO el
 * proyecto y cuenta cada entrega. Con N jugadores enviando su estado 10 veces
 * por segundo son unos 10·N² mensajes: con 4 ya se pasa (160) y con 8 sería
 * 640. Así que las posiciones van DIRECTAS de navegador a navegador (WebRTC,
 * red/webrtc.ts), y Supabase solo sirve para encontrarse (la presencia y una
 * oferta y una respuesta por pareja), para los mensajes de la carrera (pocos)
 * y de RESERVA: si con alguien no se puede abrir el enlace directo (una red
 * que lo bloquea), su estado va por Supabase, pero menos veces por segundo
 * cuantos más haya, para no pasar del límite.
 */

/** Las dos señales para abrir un enlace: la oferta del que llama y la respuesta del otro (cada una con todos sus caminos, sin goteo). */
export type TipoSenal = 'oferta' | 'respuesta';

export interface Senal {
  /** Quién la manda y para quién es (sus id de la sala). */
  de: string;
  para: string;
  tipo: TipoSenal;
  /** La descripción de la conexión (SDP), con los caminos (candidatos ICE) ya dentro. */
  sdp: string;
  /**
   * Qué llamada es (la pone quien llama y la respuesta la repite, decisión 136):
   * si contesta tarde, cuando ya se le ha vuelto a llamar, esa respuesta no vale
   * para la llamada nueva. Las versiones de antes no la mandan.
   */
  llamada?: number;
}

/** Lo más largo que puede ser una descripción (una normal mide 1-3 KB). */
const MAX_SDP = 16_000;

/** Lee una señal que llega por la red; null si no tiene buena pinta (no se confía en la red). */
export function leerSenal(d: unknown): Senal | null {
  if (!d || typeof d !== 'object') return null;
  const { de, para, tipo, sdp, llamada } = d as Record<string, unknown>;
  const id = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 64;
  if (!id(de) || !id(para) || de === para) return null;
  if (tipo !== 'oferta' && tipo !== 'respuesta') return null;
  if (typeof sdp !== 'string' || sdp.length === 0 || sdp.length > MAX_SDP) return null;
  return { de, para, tipo, sdp, ...(Number.isSafeInteger(llamada) ? { llamada: llamada as number } : {}) };
}

/** ¿Esta respuesta es a la llamada que tengo abierta? (Sin número, de una versión de antes: se acepta.) */
export function respondeA(s: Senal, llamada: number): boolean {
  return s.tipo === 'respuesta' && (s.llamada === undefined || s.llamada === llamada);
}

/**
 * ¿Llamo yo a `otro`? De cada pareja llama siempre el de id más pequeño: si
 * llamaran los dos a la vez, se cruzarían dos ofertas y no se abriría ninguno.
 */
export function llamoYo(yo: string, otro: string): boolean {
  return yo < otro;
}

/** Envíos por segundo de cada uno cuando todo va directo (como antes). */
export const ENVIOS_DIRECTOS = 10;
/**
 * Lo que se reserva para los estados que van por Supabase (mensajes por
 * segundo de toda la sala): menos de 100, porque también cuentan la presencia,
 * las señales y los mensajes de la carrera, y puede haber otra sala jugando.
 */
export const PRESUPUESTO_RESERVA = 60;

/**
 * Cuántas veces por segundo se manda el estado por Supabase (la reserva) en
 * una sala de `jugadores` personas. Cada envío lo reciben los otros N − 1:
 * cuenta N veces. Como no se sabe cuántos más van por reserva, se supone lo
 * peor (todos): N · N · r ≤ presupuesto. Entre 1 y 10 por segundo.
 */
export function enviosPorReserva(jugadores: number): number {
  const n = Math.max(jugadores, 2);
  return Math.min(ENVIOS_DIRECTOS, Math.max(1, Math.floor(PRESUPUESTO_RESERVA / (n * n))));
}

/** Cuánto se espera a juntar todos los caminos antes de mandar la señal (ms): si tarda más, se manda con los que haya. */
export const ESPERA_CAMINOS = 2500;
/** Si un enlace no se abre en este tiempo (ms), se da por perdido (y se va por reserva). */
export const ESPERA_ENLACE = 10_000;
/** Cuánto se espera para volver a llamar (ms): las primeras veces, poco; luego, cada vez más, hasta el tope. */
const ESPERA_REINTENTO = 4000;
const ESPERA_MAXIMA = 60_000;

/**
 * Tras `fallos` intentos fallidos con alguien, cuánto se espera para volver a
 * llamarle: 4, 4, 8, 16, 32 y 60 s. Nunca se rinde (decisión 136): quien acaba
 * de entrar puede tardar en contestar, con su PC cargando el mundo.
 */
export function esperaReintento(fallos: number): number {
  return Math.min(ESPERA_MAXIMA, ESPERA_REINTENTO * 2 ** Math.max(0, fallos - 2));
}
