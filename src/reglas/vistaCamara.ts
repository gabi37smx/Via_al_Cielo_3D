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
import type { Suelo } from '../jugador/control.ts';
import { BASE_LADERA, RADIO_COLINA, TUNEL, acortarFuera, aLocal, ejes, type Ladera, type Limite } from './ladera.ts';
import { acortarMadrid, acortarTorres, enMadrid, enTrinchera, lugarEn } from './madrid.ts';
import { enCostadoPalau } from './palau.ts';
import { enParis } from './paris.ts';
import { enLondres } from './londresMarco.ts';
import { enNuevaYork } from './nuevaYorkMarco.ts';
import { enRoma } from './romaMarco.ts';
import { enElCairo } from './elCairoMarco.ts';
import { enTokio } from './tokioMarco.ts';
import { enRio } from './rioMarco.ts';
import { enMarrakech } from './marrakechMarco.ts';
import { enMachuPicchu } from './machuPicchuMarco.ts';
import { enRusia } from './rusiaMarco.ts';
import { enGrecia } from './greciaMarco.ts';
import { enChina } from './chinaMarco.ts';
import { enIndia } from './indiaMarco.ts';
import { enMexico } from './mexicoMarco.ts';
import { enSidney } from './sidneyMarco.ts';
import { acortarValencia, aLocalValencia, enValencia } from './valencia.ts';
import { BASE_PANTALLA, tramoEnAltura } from './torre.ts';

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
/** En Tokio, detrás del escalador mirando al norte (hacia +z): la pagoda. */
export const GIRO_TOKIO = Math.PI;
/** En Río, detrás del escalador mirando al norte (hacia +z): el Corcovado. */
export const GIRO_RIO = Math.PI;
/** En Sídney, detrás del escalador mirando al norte (hacia +z): la Ópera. */
export const GIRO_SIDNEY = Math.PI;
/** En Marrakech, detrás del escalador mirando a la Koutoubia (hacia +z). */
export const GIRO_MARRAKECH = Math.PI;
/** En Machu Picchu, detrás del escalador mirando al Huayna Picchu (hacia +z). */
export const GIRO_MACHU_PICCHU = Math.PI;
/** En Rusia, detrás del escalador mirando a San Basilio (hacia +z). */
export const GIRO_RUSIA = Math.PI;
/** En Grecia, detrás del escalador mirando a la Acrópolis (hacia +z). */
export const GIRO_GRECIA = Math.PI;
/** Hacia dónde se sube en China (decisión 151): igual, hacia +z. */
export const GIRO_CHINA = Math.PI;
/** Hacia dónde se sube en la India (decisión 152): igual, hacia +z. */
export const GIRO_INDIA = Math.PI;
/** Hacia dónde se sube en México (decisión 153): igual, hacia +z. */
export const GIRO_MEXICO = Math.PI;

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
  return enMadrid(x, z) ? GIRO_MADRID : enParis(x, z) ? GIRO_PARIS : enLondres(x, z) ? GIRO_LONDRES : enNuevaYork(x, z) ? GIRO_NUEVA_YORK : enRoma(x, z) ? GIRO_ROMA : enElCairo(x, z) ? GIRO_EL_CAIRO : enTokio(x, z) ? GIRO_TOKIO : enRio(x, z) ? GIRO_RIO : enSidney(x, z) ? GIRO_SIDNEY : enMarrakech(x, z) ? GIRO_MARRAKECH : enMachuPicchu(x, z) ? GIRO_MACHU_PICCHU : enRusia(x, z) ? GIRO_RUSIA : enGrecia(x, z) ? GIRO_GRECIA : enChina(x, z) ? GIRO_CHINA : enIndia(x, z) ? GIRO_INDIA : enMexico(x, z) ? GIRO_MEXICO : giroEnValencia(x, z);
}

/** ¿Está en el pasillo o fuera? (ahí la cámara mira a la montaña, no a la pared del pozo) */
export function enElExterior(l: Ladera, x: number, z: number, y: number): boolean {
  if (enValencia(x, z) || enMadrid(x, z) || enParis(x, z) || enLondres(x, z) || enNuevaYork(x, z) || enRoma(x, z) || enElCairo(x, z) || enTokio(x, z) || enRio(x, z) || enSidney(x, z) || enMarrakech(x, z) || enMachuPicchu(x, z) || enRusia(x, z) || enGrecia(x, z)) return false;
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

/** Lo que choca y lo que se pisa del mundo: con eso se aparta la cámara en las ciudades sin lo suyo. */
export interface ChoquesDelMundo {
  suelo: Suelo;
  limite: Limite;
}

/**
 * ¿El punto (x, y, z) está metido en algo macizo? Lo que choca sacaría de ahí
 * un cuerpo (casi todo su radio: el punto ya está pasada la pared) y encima
 * hay algo que se pisa (un techo, una terraza, el lomo de la Esfinge). El agua
 * de un estanque o el borde de la plaza chocan pero no tienen nada encima: no
 * tapan (decisión 093; lo mismo que mira el lobo probador).
 *
 * El cuerpo de prueba se pone con el punto por el medio y con el punto en la cabeza (decisión 134):
 * junto a una pared que se echa encima, como la torre de Madrid, el de en medio chocaba con lo de más arriba.
 */
export function metidoEnAlgo(m: ChoquesDelMundo, x: number, y: number, z: number): boolean {
  const E = CONFIG.escalador;
  const empuje = (pies: number) => {
    const p = { x, z };
    m.limite(p, pies);
    return Math.hypot(p.x - x, p.z - z);
  };
  const dentro = E.radio - 0.05;
  // Bajo un techo (el del pasillo, decisión 132), el cuerpo de prueba se pone donde cabe: justo debajo.
  const techo = m.suelo.techo?.(x, z) ?? Infinity;
  return empuje(y < techo ? Math.min(y - E.alto / 2, techo - E.alto) : y - E.alto / 2) > dentro && empuje(y - E.alto) > dentro && m.suelo(x, z, Infinity) > y;
}

/**
 * Qué fracción (0-1) del segmento mira → cámara se puede usar sin que la
 * cámara se meta en algo macizo (decisión 093; el lobo probador la vio dentro
 * de la Esfinge). Se recorre a trocitos desde la mira y se para al ENTRAR
 * (pegado a una pared, la mira ya puede estar cerca: eso no cuenta).
 */
export function acortarConChoques(m: ChoquesDelMundo, mira: Punto3, c: Punto3, trozos = 24): number {
  let antes = metidoEnAlgo(m, mira.x, mira.y, mira.z);
  for (let i = 1; i <= trozos; i++) {
    const t = i / trozos;
    const ahora = metidoEnAlgo(m, mira.x + (c.x - mira.x) * t, mira.y + (c.y - mira.y) * t, mira.z + (c.z - mira.z) * t);
    if (ahora && !antes) return (i - 1) / trozos;
    antes = ahora;
  }
  return 1;
}

/**
 * Qué aparta la cámara de las paredes según el sitio (fuera del pozo): una
 * función de la mira y la cámara que da qué fracción del segmento se puede
 * usar. La montaña tiene lo suyo; París, Londres, Nueva York,
 * Roma, El Cairo, Tokio, Río, Sídney, Marrakech, Machu Picchu, Rusia y Grecia, lo que choca del mundo (`acortarConChoques`); y Madrid y Valencia, las
 * dos cosas: lo suyo (la trinchera y el tren; el Palau) y lo que choca de la plaza (con
 * la cámara más lejos al trepar, decisión 102, el lobo la vio metida en algo).
 */
export function acortarDeLugar(l: Ladera, x: number, z: number, mundo?: ChoquesDelMundo): ((m: Punto3, c: Punto3) => number) | undefined {
  const lugar = lugarEn(x, z);
  if (lugar === 'madrid') return mundo ? (a, c) => Math.min(acortarMadrid(a, c), acortarTorres(a, c), acortarConChoques(mundo, a, c)) : (a, c) => Math.min(acortarMadrid(a, c), acortarTorres(a, c));
  if (lugar === 'valencia') return mundo ? (a, c) => Math.min(acortarValencia(a, c), acortarConChoques(mundo, a, c)) : acortarValencia;
  if (lugar === 'montana') return (m, c) => acortarFuera(l, m, c);
  return mundo ? (a, c) => acortarConChoques(mundo, a, c) : undefined;
}

/** Lo que hay que estar por encima del suelo de la pantalla para que la cámara cuente que se trepa (m; decisión 102). */
export const SOBRE_EL_SUELO_TREPANDO = 2.5;

/**
 * ¿Está trepando, para la cámara? (Entonces vuelve sola detrás y se aleja un
 * poco y mira más arriba: decisión 102.) A partir de 2,5 m sobre el suelo de
 * la pantalla: más abajo, al pie de la torre de Madrid (que se inclina por
 * encima), la mira más alta se metía en ella; y un salto desde el suelo
 * apenas llega.
 */
export function trepandoParaCamara(x: number, y: number, z: number): boolean {
  const tramo = tramoEnAltura(y, lugarEn(x, z));
  return y > (BASE_PANTALLA[tramo] ?? BASE_PANTALLA[BASE_PANTALLA.length - 1]!) + SOBRE_EL_SUELO_TREPANDO;
}
