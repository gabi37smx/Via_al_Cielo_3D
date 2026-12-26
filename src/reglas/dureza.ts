/*
 * LO DIFÍCIL desde El Cairo (decisión 141; idea I18 de Gabi: el juego, por
 * bloques de 9 pantallas, cada uno más difícil). LÓGICA PURA. Junta lo que
 * lleva cada jugador (y cada rival del ordenador): los bloques que se le caen
 * (bloquesQueCaen.ts) y el animal grande que le persigue (animalGrande.ts).
 * Y, desde la India, el viento (vientoCiudad.ts), igual para todos.
 * Nunca a la vez: en el tramo del animal no hay bloques que se caigan.
 */
import type { Escalador, Suelo } from '../jugador/control.ts';
import { crearEstadoGrande, pasoGrande, tramoGrande, type EstadoGrande, type PasoGrande, type TramoGrande } from './animalGrande.ts';
import { crearEstadoBloques, generarBloques, pasoBloques, sueloSinCaidos, type Bloque, type EstadoBloques, type PasoBloques } from './bloquesQueCaen.ts';
import { CENTRO_EL_CAIRO } from './elCairoMarco.ts';
import { INDICE_EL_CAIRO, PARADAS_EL_CAIRO, zCaraSalientePiramide, type Piramide } from './elCairo.ts';
import { lugarEn } from './madrid.ts';
import { CENTRO_MARRAKECH } from './marrakechMarco.ts';
import { CENTRO_MACHU_PICCHU } from './machuPicchuMarco.ts';
import { INDICE_MACHU_PICCHU, PARADAS_MACHU_PICCHU, zCaraSalienteHuayna, type Huayna } from './machuPicchu.ts';
import { CENTRO_RUSIA } from './rusiaMarco.ts';
import { INDICE_RUSIA, PARADAS_RUSIA, zCaraSalienteSanBasilio, type SanBasilio } from './rusia.ts';
import { CENTRO_GRECIA } from './greciaMarco.ts';
import { INDICE_GRECIA, PARADAS_GRECIA, zCaraSalienteAcropolis, type Acropolis } from './grecia.ts';
import { CENTRO_CHINA } from './chinaMarco.ts';
import { CENTRO_INDIA } from './indiaMarco.ts';
import { CENTRO_MEXICO } from './mexicoMarco.ts';
import { INDICE_CHINA, PARADAS_CHINA, zCaraSalienteMuralla, type Muralla } from './china.ts';
import { INDICE_INDIA, PARADAS_INDIA, zCaraSalienteHawa, type HawaMahal } from './india.ts';
import { INDICE_MEXICO, PARADAS_MEXICO, zCaraSalienteKukulcan, type Kukulcan } from './mexico.ts';
import { empiezaRacha, empujeEn, rachaEn, vientoDonde, type Racha, type TramoViento } from './vientoCiudad.ts';
import { INDICE_MARRAKECH, PARADAS_MARRAKECH, zCaraSalienteKoutoubia, type Koutoubia } from './marrakech.ts';
import { CENTRO_RIO } from './rioMarco.ts';
import { INDICE_RIO, PARADAS_RIO, zCaraSalienteCorcovado, type Corcovado } from './rio.ts';
import { CENTRO_SIDNEY } from './sidneyMarco.ts';
import { INDICE_SIDNEY, PARADAS_SIDNEY, zCaraSalienteOpera, zDetrasSalienteOpera, type Opera } from './sidney.ts';
import type { SalienteCara } from './subidaCara.ts';
import { CENTRO_TOKIO } from './tokioMarco.ts';
import { INDICE_TOKIO, PARADAS_TOKIO, zCaraSalientePagoda, type Pagoda } from './tokio.ts';

/** Lo difícil de una torre, para todos los de la sala: qué bloques se caen y dónde espera cada animal grande. */
export interface LoDificil {
  bloques: Bloque[];
  grandes: TramoGrande[];
  /** Dónde sopla el viento, desde la India (decisión 152). */
  vientos: TramoViento[];
}

export function generarLoDificil(semilla: number, m: { piramide: Piramide; pagoda: Pagoda; corcovado: Corcovado; opera: Opera; koutoubia: Koutoubia; huayna: Huayna; sanBasilio: SanBasilio; acropolis: Acropolis; muralla: Muralla; hawa: HawaMahal; kukulcan: Kukulcan }, fragmentos: readonly { x: number; y: number; z: number }[]): LoDificil {
  const r: LoDificil = { bloques: [], grandes: [], vientos: [m.hawa.viento, m.kukulcan.viento].filter((v) => v !== null) };
  const poner = (indice: number, centro: { x: number; z: number }, salientes: readonly SalienteCara[], paradas: readonly number[], cara: (s: SalienteCara) => number, detras = cara) => {
    const tramo = tramoGrande(semilla, indice, paradas);
    if (tramo) r.grandes.push(tramo);
    const candidatos = salientes.map((s) => ({
      x0: centro.x + s.u - s.ancho / 2,
      x1: centro.x + s.u + s.ancho / 2,
      z0: centro.z + cara(s) - s.fondo,
      z1: centro.z + detras(s),
      y: s.y,
      grosor: s.grosor,
      descansillo: s.tipo === 'descansillo',
    }));
    r.bloques.push(...generarBloques(semilla, indice, candidatos, paradas, [...(tramo ? [tramo] : []), ...r.vientos.filter((v) => v.indice === indice)], fragmentos));
  };
  poner(INDICE_EL_CAIRO, CENTRO_EL_CAIRO, m.piramide.salientes, PARADAS_EL_CAIRO, zCaraSalientePiramide);
  poner(INDICE_TOKIO, CENTRO_TOKIO, m.pagoda.salientes, PARADAS_TOKIO, zCaraSalientePagoda);
  poner(INDICE_RIO, CENTRO_RIO, m.corcovado.salientes, PARADAS_RIO, zCaraSalienteCorcovado);
  poner(INDICE_SIDNEY, CENTRO_SIDNEY, m.opera.salientes, PARADAS_SIDNEY, zCaraSalienteOpera, zDetrasSalienteOpera);
  poner(INDICE_MARRAKECH, CENTRO_MARRAKECH, m.koutoubia.salientes, PARADAS_MARRAKECH, zCaraSalienteKoutoubia);
  poner(INDICE_MACHU_PICCHU, CENTRO_MACHU_PICCHU, m.huayna.salientes, PARADAS_MACHU_PICCHU, zCaraSalienteHuayna);
  poner(INDICE_RUSIA, CENTRO_RUSIA, m.sanBasilio.salientes, PARADAS_RUSIA, zCaraSalienteSanBasilio);
  poner(INDICE_GRECIA, CENTRO_GRECIA, m.acropolis.salientes, PARADAS_GRECIA, zCaraSalienteAcropolis);
  poner(INDICE_CHINA, CENTRO_CHINA, m.muralla.salientes, PARADAS_CHINA, zCaraSalienteMuralla);
  poner(INDICE_INDIA, CENTRO_INDIA, m.hawa.salientes, PARADAS_INDIA, zCaraSalienteHawa);
  poner(INDICE_MEXICO, CENTRO_MEXICO, m.kukulcan.salientes, PARADAS_MEXICO, zCaraSalienteKukulcan);
  return r;
}

/** Lo que lleva un jugador: sus bloques caídos, su animal grande y el suelo como está para él. */
export interface Dureza {
  bloques: EstadoBloques;
  grande: EstadoGrande;
  /** Los tramos de viento (los mismos para todos). */
  vientos: readonly TramoViento[];
  suelo: Suelo;
}

export function crearDureza(m: { suelo: Suelo; dificil: LoDificil }): Dureza {
  const bloques = crearEstadoBloques(m.dificil.bloques);
  return { bloques, grande: crearEstadoGrande(m.dificil.grandes), vientos: m.dificil.vientos, suelo: sueloSinCaidos(m.suelo, bloques) };
}

const INDICE_DE: Readonly<Record<string, number>> = { elcairo: INDICE_EL_CAIRO, tokio: INDICE_TOKIO, rio: INDICE_RIO, sidney: INDICE_SIDNEY, marrakech: INDICE_MARRAKECH, machupicchu: INDICE_MACHU_PICCHU, rusia: INDICE_RUSIA, grecia: INDICE_GRECIA, china: INDICE_CHINA, india: INDICE_INDIA, mexico: INDICE_MEXICO };

/** Antes de mover al escalador: sus bloques tiemblan, se caen o vuelven. */
export function antesDeMoverse(d: Dureza, e: Escalador, paso: number): PasoBloques {
  return pasoBloques(d.bloques, e, paso);
}

/** Después de moverlo: su animal grande (`esta`: false si no se le puede perseguir: sin vida, reapareciendo). */
export function despuesDeMoverse(d: Dureza, e: Escalador, esta: boolean, protegido: boolean, paso: number): PasoGrande {
  const indice = INDICE_DE[lugarEn(e.x, e.z)] ?? -1;
  return pasoGrande(d.grande, esta ? { y: e.y, enSuelo: e.enSuelo, protegido } : null, indice, paso);
}

/** Hacia dónde lleva el viento (m/s) a quien está ahí en el aire (decisión 152); de pie no se nota. */
export function vientoDe(d: Dureza, e: { x: number; y: number; z: number }, tiempo: number): { x: number; z: number } {
  return empujeEn(d.vientos, INDICE_DE[lugarEn(e.x, e.z)] ?? -1, e.y, tiempo);
}

/** La racha de quien está ahí (null fuera del viento) y si acaba de empezar a avisar: para verla y oírla. */
export function rachaDe(d: Dureza, e: { x: number; y: number; z: number }, tiempo: number, paso: number): (Racha & { empieza: boolean }) | null {
  const t = vientoDonde(d.vientos, INDICE_DE[lugarEn(e.x, e.z)] ?? -1, e.y);
  return t && { ...rachaEn(t, tiempo), empieza: empiezaRacha(tiempo, paso) };
}
