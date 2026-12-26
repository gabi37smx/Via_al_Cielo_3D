/*
 * Las SUBIDAS de las 20 pantallas vistas desde arriba (decisión 085): los
 * salientes de cada trozo (de una parada a la siguiente) como losas en planta,
 * para revisar con `techosQueTapan` que ninguno tapa el salto de otro. Lo usan
 * las pruebas y el lobo probador. LÓGICA PURA.
 */
import { paradaEnPlanta, type Losa } from './techos.ts';
import { GROSOR_RELLANO, RADIO_PARED, RADIO_RELLANO, fondoCaja, generarTramo, type Saliente } from './torre.ts';
import { INDICE_LADERA, dCara, generarLadera } from './ladera.ts';
import { GROSOR_MIRADOR_PALAU, INDICE_PALAU, MIRADOR, PALAU, Z_MIRADOR, generarPalau, zInterior } from './palau.ts';
import { INDICE_PUERTA, Z_CARA, generarPuerta } from './puerta.ts';
import { INDICE_PARIS, PARADAS_EIFFEL, PLATAFORMAS, generarEiffel, zCaraSaliente } from './eiffel.ts';
import { BALCONES, INDICE_LONDRES, PARADAS_LONDRES, generarShard, zCaraSalienteShard } from './londres.ts';
import { INDICE_NUEVA_YORK, TERRAZAS, generarEmpire, zCaraSalienteEmpire } from './nuevaYork.ts';
import { INDICE_ROMA, PARADAS_EN_PLANTA_ROMA, PARADAS_ROMA, generarColiseo, zCaraSalienteRoma } from './roma.ts';
import { INDICE_EL_CAIRO, PARADAS_EL_CAIRO, PARADAS_PIRAMIDE, generarPiramide, zCaraSalientePiramide } from './elCairo.ts';
import { INDICE_TOKIO, PARADAS_PAGODA, PARADAS_TOKIO, generarPagoda, zCaraSalientePagoda } from './tokio.ts';
import { INDICE_RIO, PARADAS_CORCOVADO, PARADAS_RIO, generarCorcovado, zCaraSalienteCorcovado } from './rio.ts';
import { INDICE_MACHU_PICCHU, PARADAS_HUAYNA, PARADAS_MACHU_PICCHU, generarHuayna, zCaraSalienteHuayna } from './machuPicchu.ts';
import { INDICE_RUSIA, PARADAS_RUSIA, PARADAS_SAN_BASILIO, generarSanBasilio, zCaraSalienteSanBasilio } from './rusia.ts';
import { INDICE_GRECIA, PARADAS_ACROPOLIS, PARADAS_GRECIA, generarAcropolis, zCaraSalienteAcropolis } from './grecia.ts';
import { INDICE_CHINA, PARADAS_CHINA, PARADAS_MURALLA, generarMuralla, zCaraSalienteMuralla } from './china.ts';
import { INDICE_INDIA, PARADAS_INDIA, PARADAS_HAWA, generarHawa, zCaraSalienteHawa } from './india.ts';
import { INDICE_MEXICO, PARADAS_MEXICO, PARADAS_KUKULCAN, generarKukulcan, zCaraSalienteKukulcan } from './mexico.ts';
import { INDICE_MARRAKECH, PARADAS_KOUTOUBIA, PARADAS_MARRAKECH, generarKoutoubia, zCaraSalienteKoutoubia } from './marrakech.ts';
import { INDICE_SIDNEY, PARADAS_OPERA, PARADAS_SIDNEY, generarOpera, zCaraSalienteOpera } from './sidney.ts';
import type { SalienteCara } from './subidaCara.ts';

/** Una subida: sus trozos (cada uno, de abajo arriba) y, en el pozo, cuánto mide la vuelta (m). */
export interface SubidaEnPlanta {
  trozos: Losa[][];
  vuelta?: number;
}

/**
 * Corta la lista de salientes en trozos, uno por cada tramo entre paradas.
 * Al final de cada trozo, su parada si sobresale (`conGrosor`, decisión 088):
 * no puede tapar el salto de ninguno y el último tiene que asomar.
 */
function enTrozos<T extends { y: number }>(salientes: readonly T[], paradas: readonly number[], losa: (s: T) => Losa, conGrosor: readonly Losa[] = []): Losa[][] {
  // Un trozo por debajo de cada parada y otro por encima de la última.
  const trozos: Losa[][] = [...paradas, Infinity].map(() => []);
  for (const s of salientes) {
    const i = paradas.findIndex((p) => s.y < p);
    trozos[i < 0 ? paradas.length : i]!.push(losa(s));
  }
  trozos.forEach((t, i) => {
    const arriba = conGrosor.find((p) => Math.abs(p.y - (paradas[i] ?? NaN)) < 1e-6);
    if (arriba && t.length > 0) t.push(arriba);
  });
  return trozos.filter((t) => t.length > 0);
}

/** La parada de arriba del todo (la meta del tramo), si sobresale: al final del último trozo. */
function conLaDeArriba(trozos: Losa[][], paradas: readonly Losa[], cima: number): Losa[][] {
  const arriba = paradas.find((p) => Math.abs(p.y - cima) < 1e-6);
  if (arriba && trozos.length > 0) trozos[trozos.length - 1]!.push(arriba);
  return trozos;
}

function losaCara(zc: (s: SalienteCara) => number) {
  return (s: SalienteCara): Losa => ({ u0: s.u - s.ancho / 2, u1: s.u + s.ancho / 2, z0: zc(s) - s.fondo, z1: zc(s), y: s.y, grosor: s.grosor });
}

function losaPozo(s: Saliente): Losa {
  const u = s.angulo * RADIO_PARED;
  return { u0: u - s.ancho / 2, u1: u + s.ancho / 2, z0: RADIO_PARED - fondoCaja(s), z1: RADIO_PARED, y: s.y, grosor: s.grosor };
}

/** La subida de la pantalla `indice` (0-15) para una semilla, en planta. */
export function subidaEnPlanta(indice: number, semilla: number): SubidaEnPlanta {
  if (indice === INDICE_LADERA) {
    const l = generarLadera(semilla);
    return { trozos: [l.salientes.map((s) => ({ u0: s.u - s.ancho / 2, u1: s.u + s.ancho / 2, z0: dCara(s.y) - s.fondo, z1: dCara(s.y), y: s.y, grosor: s.grosor }))] };
  }
  if (indice === INDICE_PALAU) {
    const p = generarPalau(semilla);
    // Al final, el mirador (con su grosor, decisión 088).
    const mirador = paradaEnPlanta({ x0: PALAU.x - MIRADOR.largo / 2, x1: PALAU.x + MIRADOR.largo / 2, z0: -Z_MIRADOR, z1: Z_MIRADOR }, p.rellano, GROSOR_MIRADOR_PALAU);
    return { trozos: [[...p.salientes.map((s) => ({ u0: s.u - s.ancho / 2, u1: s.u + s.ancho / 2, z0: zInterior(s) - s.fondo, z1: zInterior(s), y: s.y, grosor: s.grosor })), mirador]] };
  }
  if (indice === INDICE_PUERTA) {
    const p = generarPuerta(semilla);
    return { trozos: [p.salientes.map((s) => ({ u0: s.u - s.ancho / 2, u1: s.u + s.ancho / 2, z0: Z_CARA - s.fondo, z1: Z_CARA, y: s.y, grosor: s.grosor }))] };
  }
  if (indice === INDICE_PARIS) {
    const t = generarEiffel(semilla);
    return { trozos: conLaDeArriba(enTrozos(t.salientes, PLATAFORMAS.map((p) => p.y), losaCara(zCaraSaliente), PARADAS_EIFFEL), PARADAS_EIFFEL, t.rellano) };
  }
  if (indice === INDICE_LONDRES) {
    const t = generarShard(semilla);
    return { trozos: conLaDeArriba(enTrozos(t.salientes, BALCONES.map((b) => b.y), losaCara(zCaraSalienteShard), PARADAS_LONDRES), PARADAS_LONDRES, t.rellano) };
  }
  if (indice === INDICE_NUEVA_YORK) return { trozos: enTrozos(generarEmpire(semilla).salientes, TERRAZAS.map((t) => t.y), losaCara(zCaraSalienteEmpire)) };
  if (indice === INDICE_ROMA) return { trozos: enTrozos(generarColiseo(semilla).salientes, PARADAS_ROMA.map((p) => p.y), losaCara(zCaraSalienteRoma), PARADAS_EN_PLANTA_ROMA) };
  if (indice === INDICE_EL_CAIRO) return { trozos: enTrozos(generarPiramide(semilla).salientes, PARADAS_EL_CAIRO, losaCara(zCaraSalientePiramide), PARADAS_PIRAMIDE) };
  if (indice === INDICE_TOKIO) return { trozos: enTrozos(generarPagoda(semilla).salientes, PARADAS_TOKIO, losaCara(zCaraSalientePagoda), PARADAS_PAGODA) };
  if (indice === INDICE_RIO) return { trozos: enTrozos(generarCorcovado(semilla).salientes, PARADAS_RIO, losaCara(zCaraSalienteCorcovado), PARADAS_CORCOVADO) };
  if (indice === INDICE_SIDNEY) return { trozos: enTrozos(generarOpera(semilla).salientes, PARADAS_SIDNEY, losaCara(zCaraSalienteOpera), PARADAS_OPERA) };
  if (indice === INDICE_MARRAKECH) return { trozos: enTrozos(generarKoutoubia(semilla).salientes, PARADAS_MARRAKECH, losaCara(zCaraSalienteKoutoubia), PARADAS_KOUTOUBIA) };
  if (indice === INDICE_MACHU_PICCHU) return { trozos: enTrozos(generarHuayna(semilla).salientes, PARADAS_MACHU_PICCHU, losaCara(zCaraSalienteHuayna), PARADAS_HUAYNA) };
  if (indice === INDICE_RUSIA) return { trozos: enTrozos(generarSanBasilio(semilla).salientes, PARADAS_RUSIA, losaCara(zCaraSalienteSanBasilio), PARADAS_SAN_BASILIO) };
  if (indice === INDICE_GRECIA) return { trozos: enTrozos(generarAcropolis(semilla).salientes, PARADAS_GRECIA, losaCara(zCaraSalienteAcropolis), PARADAS_ACROPOLIS) };
  if (indice === INDICE_CHINA) return { trozos: enTrozos(generarMuralla(semilla).salientes, PARADAS_CHINA, losaCara(zCaraSalienteMuralla), PARADAS_MURALLA) };
  if (indice === INDICE_INDIA) return { trozos: enTrozos(generarHawa(semilla).salientes, PARADAS_INDIA, losaCara(zCaraSalienteHawa), PARADAS_HAWA) };
  if (indice === INDICE_MEXICO) return { trozos: enTrozos(generarKukulcan(semilla).salientes, PARADAS_MEXICO, losaCara(zCaraSalienteKukulcan), PARADAS_KUKULCAN) };
  // El pozo (la cueva y la grieta): la pared da la vuelta. Al final, el rellano (con su grosor, decisión 088), entero alrededor.
  const t = generarTramo(semilla, indice);
  const vuelta = 2 * Math.PI * RADIO_PARED;
  const rellano = paradaEnPlanta({ x0: -2 * vuelta, x1: 2 * vuelta, z0: RADIO_RELLANO, z1: RADIO_PARED }, t.rellano, GROSOR_RELLANO);
  return { trozos: [[...t.salientes.map(losaPozo), rellano]], vuelta };
}
