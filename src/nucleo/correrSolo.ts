/*
 * CORRER SOLO (Gabi, 28-nov; decisión 080): manteniendo pulsada una tecla de
 * moverse (W, A, S o D, o las flechas) con los pies en el suelo, al rato el
 * escalador sale corriendo más rápido HACIA ESE LADO y sigue corriendo
 * aunque se suelte la tecla (se gira con el ratón). Se para al pulsar
 * cualquier tecla. Pensado para los tramos largos que hay que andar, para
 * curiosear y para ir de lado junto a la pared buscando por dónde subir.
 *
 * ANTES ERAN TRES TOQUES (decisión 044) y Gabi: «hay veces que funciona y
 * otras que no». Mantener pulsado no depende de la hora a la que llegan los
 * avisos del teclado: basta con que la tecla siga abajo.
 *
 * SOLO POR EL SUELO (decisión 068; Gabi, probándolo con su hija: «al subir en
 * Londres se le ponía a correr a toda hora y se caía de los bloques»): solo
 * empieza con los pies en el suelo de la pantalla (la plaza, el césped, el
 * fondo de la cueva) y se para al pisar un saliente o algo más alto. Trepando
 * no cuenta el tiempo que se mantiene. Saltando mientras se corre por el
 * suelo, se sigue corriendo.
 *
 * LÓGICA PURA: recibe las pulsaciones y sueltas con su instante (s) y dice si
 * está corriendo y hacia dónde. La entrada (entrada.ts) le pasa las del teclado.
 */
import { CONFIG } from '../config.ts';
import { BASE_PANTALLA } from '../reglas/torre.ts';

export type Sentido = 'adelante' | 'atras' | 'izquierda' | 'derecha';

/** Qué tecla mueve hacia qué lado (W y la flecha de arriba cuentan igual). */
export const TECLAS_CORRER: Readonly<Record<string, Sentido>> = {
  KeyW: 'adelante',
  ArrowUp: 'adelante',
  KeyS: 'atras',
  ArrowDown: 'atras',
  KeyA: 'izquierda',
  ArrowLeft: 'izquierda',
  KeyD: 'derecha',
  ArrowRight: 'derecha',
};

/** Lo que se mueve hacia cada lado (como las teclas: x de lado, y adelante). */
export const DIRECCION: Readonly<Record<Sentido, { moverX: number; moverY: number }>> = {
  adelante: { moverX: 0, moverY: 1 },
  atras: { moverX: 0, moverY: -1 },
  izquierda: { moverX: -1, moverY: 0 },
  derecha: { moverX: 1, moverY: 0 },
};

export interface CorrerSolo {
  /** Hacia dónde corre, o null si no corre. */
  activo: Sentido | null;
  /** La tecla de moverse que se mantiene pulsada, hacia dónde y desde cuándo (s). */
  sujetando: { codigo: string; sentido: Sentido; desde: number } | null;
}

export function crearCorrerSolo(): CorrerSolo {
  return { activo: null, sujetando: null };
}

/**
 * Una tecla pulsada (sin contar la repetición de mantenerla) en el instante
 * `t` (s). Corriendo, cualquier tecla lo para (y esa pulsación no empieza a
 * contar: para volver a correr, se suelta y se mantiene otra vez). Si no, una
 * tecla de moverse empieza a contar el tiempo que se mantiene; cualquier
 * otra (saltar, por ejemplo) corta la cuenta.
 */
export function pulsarTecla(c: CorrerSolo, codigo: string, t: number): void {
  if (c.activo) {
    pararCorrer(c);
    return;
  }
  const sentido = TECLAS_CORRER[codigo];
  c.sujetando = sentido ? { codigo, sentido, desde: t } : null;
}

/** Una tecla soltada: si era la que se mantenía, se deja de contar (corriendo, se sigue corriendo). */
export function soltarTecla(c: CorrerSolo, codigo: string): void {
  if (c.sujetando?.codigo === codigo) c.sujetando = null;
}

/**
 * Cada paso, en el instante `t` (s): si la tecla de moverse lleva pulsada
 * `tiempoSujetarCorrer` y se puede correr (`permitido`: pies en el suelo de la
 * pantalla), empieza a correr hacia ese lado. Mientras no se puede, la cuenta
 * vuelve a empezar. Devuelve true si acaba de empezar a correr.
 */
export function comprobarCorrer(c: CorrerSolo, t: number, permitido: boolean): boolean {
  if (c.activo || !c.sujetando) return false;
  if (!permitido) {
    c.sujetando.desde = t;
    return false;
  }
  if (t - c.sujetando.desde < CONFIG.escalador.tiempoSujetarCorrer) return false;
  c.activo = c.sujetando.sentido;
  c.sujetando = null;
  return true;
}

/** Lo que puede estar por encima del suelo de la pantalla y seguir contando como suelo (m): un bordillo, no un saliente. */
const SOBRE_EL_SUELO = 0.6;

/**
 * ¿Se puede correr solo? Pisando, solo en el suelo de la pantalla en la que
 * se está (`tramo`: la pantalla, 0 = la cueva; vale hasta 0,6 m por encima o
 * cualquier cosa por debajo, como el andén de Madrid); en el aire, lo que
 * fuera al despegar (`antes`): un salto corriendo por la plaza sigue
 * corriendo, y al caer en un saliente se para.
 */
export function sePuedeCorrer(enSuelo: boolean, y: number, tramo: number, antes: boolean): boolean {
  if (!enSuelo) return antes;
  // El suelo de cada pantalla, de la tabla (la cueva a 0, la grieta a 220, Valencia a 660, Madrid a 810…; decisión 097).
  return y <= (BASE_PANTALLA[tramo] ?? BASE_PANTALLA[BASE_PANTALLA.length - 1]!) + SOBRE_EL_SUELO;
}

/** Parar (al subir a la avioneta, al acabar la partida, al quedarse quieto en la carrera…). */
export function pararCorrer(c: CorrerSolo): void {
  c.activo = null;
  c.sujetando = null;
}
