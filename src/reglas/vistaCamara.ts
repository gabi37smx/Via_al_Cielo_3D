/*
 * HACIA DÓNDE MIRA LA CÁMARA cuando nadie la toca, y qué la aparta de las
 * paredes, según dónde se esté. Antes estaba en main.ts; aquí, puro, lo usan
 * a la vez el juego y el LOBO PROBADOR (decisión 092), que mira si la cámara
 * se queda dentro de algo: así el lobo ve lo mismo que quien juega.
 *
 * El giro, como en mundo/camara.ts: la cámara está en (sen giro, cos giro)
 * respecto al escalador. LÓGICA PURA.
 */
import { CONFIG } from '../config.ts';
import { BASE_LADERA, RADIO_COLINA, TUNEL, acortarFuera, aLocal, ejes, type Ladera } from './ladera.ts';
import { acortarMadrid, enMadrid, enTrinchera, lugarEn } from './madrid.ts';
import { enCostadoPalau } from './palau.ts';
import { enParis } from './paris.ts';
import { enLondres } from './londresMarco.ts';
import { enNuevaYork } from './nuevaYorkMarco.ts';
import { enRoma } from './romaMarco.ts';
import { enElCairo } from './elCairoMarco.ts';
import { acortarValencia, aLocalValencia, enValencia } from './valencia.ts';

type Punto3 = { x: number; y: number; z: number };

/** En Valencia la cámara va detrás del escalador, mirando al Palau (hacia +X). */
export const GIRO_VALENCIA = -Math.PI / 2;
/** Junto al costado del Palau (y subiéndolo), detrás del escalador mirando a la cáscara (hacia +z). */
export const GIRO_PALAU = Math.PI;
/** En Madrid, detrás del escalador mirando al norte (hacia +z): la escalera y las torres. */
export const GIRO_MADRID = Math.PI;
/** En París, detrás del escalador mirando al norte (hacia +z): la Torre Eiffel. */
export const GIRO_PARIS = Math.PI;
/** En Londres, detrás del escalador mirando al norte (hacia +z): The Shard. */
export const GIRO_LONDRES = Math.PI;
/** En Nueva York, detrás del escalador mirando al norte (hacia +z): el Empire State. */
export const GIRO_NUEVA_YORK = Math.PI;
/** En Roma, detrás del escalador mirando al norte (hacia +z): el Coliseo. */
export const GIRO_ROMA = Math.PI;
/** En El Cairo, detrás del escalador mirando al norte (hacia +z): la Gran Pirámide. */
export const GIRO_EL_CAIRO = Math.PI;

/** Fuera, la cámara va detrás del escalador, mirando a la montaña (hacia +N). */
export function giroFueraDe(l: Ladera): number {
  const e = ejes(l);
  return Math.atan2(-e.nx, -e.nz);
}

export function giroEnValencia(x: number, z: number): number {
  const l = aLocalValencia(x, z);
  return enCostadoPalau(l.x, l.z) ? GIRO_PALAU : GIRO_VALENCIA;
}

/** La cámara en una ciudad: en Madrid, mirando a las torres; en París, a la Torre Eiffel; en Londres, a The Shard; en Nueva York, al Empire State; en Roma, al Coliseo; en Valencia, al Palau. */
export function giroEnCiudad(x: number, z: number): number {
  return enMadrid(x, z) ? GIRO_MADRID : enParis(x, z) ? GIRO_PARIS : enLondres(x, z) ? GIRO_LONDRES : enNuevaYork(x, z) ? GIRO_NUEVA_YORK : enRoma(x, z) ? GIRO_ROMA : enElCairo(x, z) ? GIRO_EL_CAIRO : giroEnValencia(x, z);
}

/** ¿Está en el pasillo o fuera? (ahí la cámara mira a la montaña, no a la pared del pozo) */
export function enElExterior(l: Ladera, x: number, z: number, y: number): boolean {
  if (enValencia(x, z) || enMadrid(x, z) || enParis(x, z) || enLondres(x, z) || enNuevaYork(x, z) || enRoma(x, z) || enElCairo(x, z)) return false;
  if (y < BASE_LADERA - 1) return false;
  const { d, u } = aLocal(l, x, z);
  return Math.hypot(x, z) > RADIO_COLINA - 1 || (d > 11 && Math.abs(u) < TUNEL.ancho);
}

/** El giro que pone la cámara entre el centro del pozo y el punto (x, z), mirando hacia la pared. */
export function giroHaciaPared(x: number, z: number): number {
  return Math.atan2(-x, -z);
}

/**
 * Adónde va sola la cámara (sin tocarla), con los pies en (x, y, z): en una
 * ciudad, mirando a su torre; fuera, a la montaña; en el pozo, a la pared.
 */
export function vistaIdeal(l: Ladera, x: number, y: number, z: number): { giro: number; inclinacion: number } {
  const C = CONFIG.camara;
  const enCiudad = lugarEn(x, z) !== 'montana';
  const afuera = enElExterior(l, x, z, y);
  const giro = enCiudad ? giroEnCiudad(x, z) : afuera ? giroFueraDe(l) : giroHaciaPared(x, z);
  const inclinacion = enTrinchera(x, z, y) ? C.inclinacionTrinchera : enCiudad || afuera ? C.inclinacionFuera : C.inclinacion;
  return { giro, inclinacion };
}

/**
 * Qué aparta la cámara de las paredes según el sitio (fuera del pozo): una
 * función de la mira y la cámara que da qué fracción del segmento se puede
 * usar. En París, Londres, Nueva York, Roma y El Cairo, de momento, nada.
 */
export function acortarDeLugar(l: Ladera, x: number, z: number): ((m: Punto3, c: Punto3) => number) | undefined {
  const lugar = lugarEn(x, z);
  if (lugar === 'madrid') return acortarMadrid;
  if (lugar === 'valencia') return acortarValencia;
  if (lugar === 'montana') return (m, c) => acortarFuera(l, m, c);
  return undefined;
}
