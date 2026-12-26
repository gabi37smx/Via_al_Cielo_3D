/*
 * EL GROSOR de lo que se pisa (decisión 084). El suelo solo sabía la cara de
 * arriba de cada cosa; para que los salientes respeten la física (no se
 * atraviesan de lado ni con la cabeza, aunque su cara de arriba quede por
 * encima de ella) hace falta saber dónde está su cara de abajo. Esto dice,
 * para la cara de arriba `arriba` que el suelo ha encontrado en (x, z), cuánto
 * mide de grueso lo que hay debajo: el de su saliente, o 0 si no es un
 * saliente (no se sabe: se trata como hasta ahora, solo por arriba). Las
 * paradas que sobresalen de la pared (el rellano, el mirador del Palau, las
 * plataformas, los balcones, las cornisas, las terrazas…) también tienen el
 * suyo (decisión 088).
 * LÓGICA PURA, en las coordenadas del mundo.
 */
import { alturaEnSaliente, aLocal, sobreSalienteLadera, type Ladera } from './ladera.ts';
import { GROSOR_RELLANO, RADIO_RELLANO, sobreSaliente, type Tramo } from './torre.ts';
import { GROSOR_MIRADOR_PALAU, sobreMirador, sobreSalientePalau, type Palau } from './palau.ts';
import { aLocalValencia, enValencia } from './valencia.ts';
import { aLocalMadrid, enMadrid } from './madrid.ts';
import { sobreSalientePuerta, type Puerta } from './puerta.ts';
import { aLocalParis, enParis } from './paris.ts';
import { PARADAS_EIFFEL, sobreSalienteEiffel, type Eiffel } from './eiffel.ts';
import { PARADAS_LONDRES, aLocalLondres, enLondres, sobreSalienteShard, type Shard } from './londres.ts';
import { aLocalNuevaYork, enNuevaYork, sobreSalienteEmpire, type Empire } from './nuevaYork.ts';
import { aLocalRoma, enRoma, grosorParadaRoma, sobreSalienteRoma, type Coliseo } from './roma.ts';
import { PARADAS_PIRAMIDE, aLocalElCairo, enElCairo, sobreSalientePiramide, type Piramide } from './elCairo.ts';
import { aLocalTokio, enTokio, grosorParadaTokio, sobreSalientePagoda, type Pagoda } from './tokio.ts';
import { aLocalRio, enRio, grosorParadaRio, sobreSalienteCorcovado, type Corcovado } from './rio.ts';
import { aLocalMarrakech, enMarrakech, grosorParadaMarrakech, sobreSalienteKoutoubia, type Koutoubia } from './marrakech.ts';
import { aLocalMachuPicchu, enMachuPicchu, grosorParadaMachuPicchu, sobreSalienteHuayna, type Huayna } from './machuPicchu.ts';
import { aLocalRusia, enRusia, grosorParadaRusia, sobreSalienteSanBasilio, type SanBasilio } from './rusia.ts';
import { aLocalGrecia, enGrecia, grosorParadaGrecia, REPISA, sobreRepisa, sobreSalienteAcropolis, type Acropolis } from './grecia.ts';
import { aLocalChina, enChina, grosorParadaChina, sobreSalienteMuralla, type Muralla } from './china.ts';
import { aLocalIndia, enIndia, grosorParadaIndia, REPISA_INDIA, sobreRepisaIndia, sobreSalienteHawa, type HawaMahal } from './india.ts';
import { aLocalMexico, enMexico, grosorParadaMexico, sobreSalienteKukulcan, type Kukulcan } from './mexico.ts';
import { aLocalSidney, enSidney, grosorParadaSidney, sobreSalienteOpera, type Opera } from './sidney.ts';
import { grosorEnParadas } from './techos.ts';

/** El grosor del primer saliente con la cara de arriba en `arriba` que esté bajo el punto (`sobre`); 0 si ninguno. */
export function grosorEnSalientes<S extends { y: number; grosor: number }>(salientes: readonly S[], arriba: number, sobre: (s: S) => boolean, alto: (s: S) => number = (s) => s.y): number {
  for (const s of salientes) if (Math.abs(alto(s) - arriba) < 1e-6 && sobre(s)) return s.grosor;
  return 0;
}

/** En el pozo (la cueva y la grieta). */
export function grosorTorre(tramos: readonly Tramo[], x: number, z: number, arriba: number): number {
  for (const t of tramos) {
    const g = grosorEnSalientes(t.salientes, arriba, (s) => sobreSaliente(s, x, z));
    if (g > 0) return g;
    // El rellano de arriba del tramo: una cornisa que da la vuelta entera (decisión 088).
    if (Math.abs(t.rellano - arriba) < 1e-6 && Math.hypot(x, z) >= RADIO_RELLANO) return GROSOR_RELLANO;
  }
  return 0;
}

/** En la ladera de la montaña (sus salientes de hielo tienen la cara de arriba inclinada). */
export function grosorLadera(l: Ladera, x: number, z: number, arriba: number): number {
  const { d, u } = aLocal(l, x, z);
  return grosorEnSalientes(l.salientes, arriba, (s) => sobreSalienteLadera(s, d, u), (s) => alturaEnSaliente(s, d));
}

/** En el Palau de les Arts (Valencia). */
export function grosorPalau(p: Palau, x: number, z: number, arriba: number): number {
  if (!enValencia(x, z)) return 0;
  const l = aLocalValencia(x, z);
  if (Math.abs(p.rellano - arriba) < 1e-6 && sobreMirador(l.x, l.z)) return GROSOR_MIRADOR_PALAU; // decisión 088
  return grosorEnSalientes(p.salientes, arriba, (s) => sobreSalientePalau(s, l.x, l.z));
}

/** En la Puerta de Europa (Madrid). */
export function grosorPuerta(p: Puerta, x: number, z: number, arriba: number): number {
  if (!enMadrid(x, z)) return 0;
  const l = aLocalMadrid(x, z);
  return grosorEnSalientes(p.salientes, arriba, (s) => sobreSalientePuerta(s, l.x, l.z));
}

/** Las torres de las ciudades del Portal: cada una con su marco y sus salientes. */
export function grosorEiffel(t: Eiffel, x: number, z: number, arriba: number): number {
  if (!enParis(x, z)) return 0;
  const l = aLocalParis(x, z);
  return grosorEnSalientes(t.salientes, arriba, (s) => sobreSalienteEiffel(s, l.x, l.z)) || grosorEnParadas(PARADAS_EIFFEL, l.x, l.z, arriba);
}
export function grosorShard(t: Shard, x: number, z: number, arriba: number): number {
  if (!enLondres(x, z)) return 0;
  const l = aLocalLondres(x, z);
  return grosorEnSalientes(t.salientes, arriba, (s) => sobreSalienteShard(s, l.x, l.z)) || grosorEnParadas(PARADAS_LONDRES, l.x, l.z, arriba);
}
export function grosorEmpire(t: Empire, x: number, z: number, arriba: number): number {
  if (!enNuevaYork(x, z)) return 0;
  const l = aLocalNuevaYork(x, z);
  return grosorEnSalientes(t.salientes, arriba, (s) => sobreSalienteEmpire(s, l.x, l.z));
}
export function grosorColiseo(t: Coliseo, x: number, z: number, arriba: number): number {
  if (!enRoma(x, z)) return 0;
  const l = aLocalRoma(x, z);
  return grosorEnSalientes(t.salientes, arriba, (s) => sobreSalienteRoma(s, l.x, l.z)) || grosorParadaRoma(l.x, l.z, arriba);
}
export function grosorPiramide(t: Piramide, x: number, z: number, arriba: number): number {
  if (!enElCairo(x, z)) return 0;
  const l = aLocalElCairo(x, z);
  return grosorEnSalientes(t.salientes, arriba, (s) => sobreSalientePiramide(s, l.x, l.z)) || grosorEnParadas(PARADAS_PIRAMIDE, l.x, l.z, arriba);
}
export function grosorPagoda(t: Pagoda, x: number, z: number, arriba: number): number {
  if (!enTokio(x, z)) return 0;
  const l = aLocalTokio(x, z);
  return grosorEnSalientes(t.salientes, arriba, (s) => sobreSalientePagoda(s, l.x, l.z)) || grosorParadaTokio(l.x, l.z, arriba);
}
export function grosorCorcovado(t: Corcovado, x: number, z: number, arriba: number): number {
  if (!enRio(x, z)) return 0;
  const l = aLocalRio(x, z);
  return grosorEnSalientes(t.salientes, arriba, (s) => sobreSalienteCorcovado(s, l.x, l.z)) || grosorParadaRio(l.x, l.z, arriba);
}
export function grosorOpera(t: Opera, x: number, z: number, arriba: number): number {
  if (!enSidney(x, z)) return 0;
  const l = aLocalSidney(x, z);
  return grosorEnSalientes(t.salientes, arriba, (s) => sobreSalienteOpera(s, l.x, l.z)) || grosorParadaSidney(l.x, l.z, arriba);
}

export function grosorKoutoubia(t: Koutoubia, x: number, z: number, arriba: number): number {
  if (!enMarrakech(x, z)) return 0;
  const l = aLocalMarrakech(x, z);
  return grosorEnSalientes(t.salientes, arriba, (s) => sobreSalienteKoutoubia(s, l.x, l.z)) || grosorParadaMarrakech(l.x, l.z, arriba);
}

export function grosorHuayna(t: Huayna, x: number, z: number, arriba: number): number {
  if (!enMachuPicchu(x, z)) return 0;
  const l = aLocalMachuPicchu(x, z);
  return grosorEnSalientes(t.salientes, arriba, (s) => sobreSalienteHuayna(s, l.x, l.z)) || grosorParadaMachuPicchu(l.x, l.z, arriba);
}

export function grosorSanBasilio(t: SanBasilio, x: number, z: number, arriba: number): number {
  if (!enRusia(x, z)) return 0;
  const l = aLocalRusia(x, z);
  return grosorEnSalientes(t.salientes, arriba, (s) => sobreSalienteSanBasilio(s, l.x, l.z)) || grosorParadaRusia(l.x, l.z, arriba);
}

export function grosorAcropolis(t: Acropolis, x: number, z: number, arriba: number): number {
  if (!enGrecia(x, z)) return 0;
  const l = aLocalGrecia(x, z);
  if (t.repisas.some((r) => Math.abs(r.y - arriba) < 1e-6 && sobreRepisa(r, l.x, l.z))) return REPISA.grosor;
  return grosorEnSalientes(t.salientes, arriba, (s) => sobreSalienteAcropolis(s, l.x, l.z)) || grosorParadaGrecia(l.x, l.z, arriba);
}

export function grosorMuralla(t: Muralla, x: number, z: number, arriba: number): number {
  if (!enChina(x, z)) return 0;
  const l = aLocalChina(x, z);
  return grosorEnSalientes(t.salientes, arriba, (s) => sobreSalienteMuralla(s, l.x, l.z)) || grosorParadaChina(l.x, l.z, arriba);
}

export function grosorHawa(t: HawaMahal, x: number, z: number, arriba: number): number {
  if (!enIndia(x, z)) return 0;
  const l = aLocalIndia(x, z);
  if (t.repisas.some((r) => Math.abs(r.y - arriba) < 1e-6 && sobreRepisaIndia(r, l.x, l.z))) return REPISA_INDIA.grosor;
  return grosorEnSalientes(t.salientes, arriba, (s) => sobreSalienteHawa(s, l.x, l.z)) || grosorParadaIndia(l.x, l.z, arriba);
}

export function grosorKukulcan(t: Kukulcan, x: number, z: number, arriba: number): number {
  if (!enMexico(x, z)) return 0;
  const l = aLocalMexico(x, z);
  return grosorEnSalientes(t.salientes, arriba, (s) => sobreSalienteKukulcan(s, l.x, l.z)) || grosorParadaMexico(l.x, l.z, arriba);
}
