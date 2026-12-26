/*
 * El «cerebro» de un escalador del ordenador. Mira dónde está y devuelve las
 * MISMAS órdenes que daría el teclado (moverX, moverY, saltar), que pasan por
 * el mismo `pasoEscalador` que el jugador: no puede hacer nada que un jugador
 * no pueda. Sirve para simular partidas (equilibrio) y, en la sesión 6, para
 * los rivales de la carrera.
 *
 * Estrategia sencilla: ir hacia el punto más cercano del siguiente saliente, saltar
 * cuando está a tiro y usar el doble salto si se queda corto.
 */
import { BALCONES, CIMA_LONDRES, SOBRE_EL_MIRADOR, SOBRE_LA_CARA as SOBRE_LA_CARA_SHARD, aLocalLondres, aMundoLondres, caraShard, zCaraSalienteShard, type Shard } from '../reglas/londres.ts';
import { CIMA_NUEVA_YORK, TERRAZAS, aLocalNuevaYork, aMundoNuevaYork, caraEmpire, zCaraSalienteEmpire, type Empire } from '../reglas/nuevaYork.ts';
import { CIMA_ROMA, PARADAS_ROMA, aLocalRoma, aMundoRoma, caraRoma, puntoEnParada, zCaraSalienteRoma, type Coliseo } from '../reglas/roma.ts';
import { CIMA_TOKIO, PARADAS_TOKIO, aLocalTokio, aMundoTokio, alturaEnParada as alturaEnParadaTokio, puntoEnParada as puntoEnParadaTokio, zCaraSalientePagoda, type Pagoda } from '../reglas/tokio.ts';
import { CIMA_RIO, PARADAS_RIO, aLocalRio, aMundoRio, puntoEnParada as puntoEnParadaRio, zCaraSalienteCorcovado, type Corcovado } from '../reglas/rio.ts';
import { CIMA_MACHU_PICCHU, PARADAS_MACHU_PICCHU, aLocalMachuPicchu, aMundoMachuPicchu, puntoEnParada as puntoEnParadaMachuPicchu, zCaraSalienteHuayna, type Huayna } from '../reglas/machuPicchu.ts';
import { CIMA_RUSIA, PARADAS_RUSIA, aLocalRusia, aMundoRusia, puntoEnParada as puntoEnParadaRusia, zCaraSalienteSanBasilio, type SanBasilio } from '../reglas/rusia.ts';
import { CIMA_GRECIA, PARADAS_GRECIA, aLocalGrecia, aMundoGrecia, puntoEnParada as puntoEnParadaGrecia, zCaraSalienteAcropolis, type Acropolis } from '../reglas/grecia.ts';
import { CIMA_CHINA, PARADAS_CHINA, aLocalChina, aMundoChina, puntoEnParada as puntoEnParadaChina, zCaraSalienteMuralla, type Muralla } from '../reglas/china.ts';
import { CIMA_INDIA, PARADAS_INDIA, aLocalIndia, aMundoIndia, puntoEnParada as puntoEnParadaIndia, zCaraSalienteHawa, type HawaMahal } from '../reglas/india.ts';
import { CIMA_MEXICO, PARADAS_MEXICO, aLocalMexico, aMundoMexico, puntoEnParada as puntoEnParadaMexico, zCaraSalienteKukulcan, type Kukulcan } from '../reglas/mexico.ts';
import { CIMA_MARRAKECH, PARADAS_MARRAKECH, aLocalMarrakech, aMundoMarrakech, puntoEnParada as puntoEnParadaMarrakech, zCaraSalienteKoutoubia, type Koutoubia } from '../reglas/marrakech.ts';
import { CIMA_SIDNEY, PARADAS_SIDNEY, aLocalSidney, aMundoSidney, puntoEnParada as puntoEnParadaSidney, zCaraSalienteOpera, type Opera } from '../reglas/sidney.ts';
import { CIMA_EL_CAIRO, PARADAS_EL_CAIRO, aLocalElCairo, aMundoElCairo, puntoEnParada as puntoEnParadaElCairo, zCaraSalientePiramide, type Piramide } from '../reglas/elCairo.ts';
import { hayPared, type Escalador, type Ordenes, type Suelo } from '../jugador/control.ts';
import type { Limite } from '../reglas/ladera.ts';
import { CONFIG } from '../config.ts';
import { PASO } from '../nucleo/bucle.ts';
import type { Azar } from '../reglas/azar.ts';
import { ANCHO_CIMA, aLocal, aMundo, dCara, type Ladera } from '../reglas/ladera.ts';
import { RADIO_CAMINO, RADIO_PARED, puntoEnAngulo, type Tramo } from '../reglas/torre.ts';
import { MIRADOR, PALAU, Z_MIRADOR, zInterior, type Palau } from '../reglas/palau.ts';
import { aLocalValencia, aMundoValencia } from '../reglas/valencia.ts';
import { aLocalMadrid, aMundoMadrid } from '../reglas/madrid.ts';
import { AZOTEA, Z_CARA, type Puerta } from '../reglas/puerta.ts';
import { CIMA_PARIS, PLATAFORMAS, SOBRE_LA_CARA, caraEiffel, zCaraSaliente, type Eiffel } from '../reglas/eiffel.ts';
import { aLocalParis, aMundoParis } from '../reglas/paris.ts';

/** Distancia horizontal (m) a la que salta hacia el siguiente saliente. */
const DISTANCIA_SALTO = 2.6;
/**
 * Si por el suelo quiere avanzar y no avanza durante este tiempo (s), salta:
 * ha chocado con algo más alto que un escalón (un zócalo, un bordillo alto,
 * el lado de un saliente; decisión 082) y saltando se sube.
 */
const ATASCADO_SALTA = 0.25;

const C = CONFIG.escalador;

/** El centro y dos anillos de 8 puntos alrededor (m). */
const ALREDEDOR: readonly (readonly [number, number])[] = [
  [0, 0],
  ...[C.radio, C.radio + 0.35].flatMap((r) => Array.from({ length: 8 }, (_, k) => [Math.cos((k * Math.PI) / 4) * r, Math.sin((k * Math.PI) / 4) * r] as const)),
];

/**
 * ¿Hay encima de (x, z) un saliente que no deja saltar desde los pies en `y`
 * hasta `hasta` (decisión 085)? Su cara de abajo, por encima de la cabeza
 * pero a menos de lo que hay que subir (y un margen): saltando ahí, uno se da
 * con la cabeza. Mira el centro y dos anillos de 8 puntos, hasta algo más
 * allá del cuerpo (para saltar desde ahí sin meterse debajo al arrancar; con
 * solo 4 puntos se escapaban las esquinas, en diagonal).
 */
export function techoBajo(suelo: Suelo, x: number, z: number, y: number, hasta: number): boolean {
  if (!suelo.grosor) return false;
  const cabeza = y + C.alto;
  const falta = Math.max(hasta - y, 0) + 0.3;
  for (const [dx, dz] of ALREDEDOR) {
    let techo = cabeza + falta + 1;
    for (let k = 0; k < 4; k++) {
      const arriba = suelo(x + dx, z + dz, techo);
      if (arriba <= cabeza) break;
      const g = suelo.grosor(x + dx, z + dz, arriba);
      if (g > 0 && arriba - g >= cabeza - 1e-6 && arriba - g < cabeza + falta) return true;
      techo = arriba - 1e-3;
    }
  }
  return false;
}

/**
 * Debajo de un saliente que no deja saltar: el sitio más cercano al objetivo,
 * en el mismo suelo, sin nada encima y fuera de las paredes (`limite`), desde
 * donde sí se puede (o null).
 */
export function sitioParaSaltar(suelo: Suelo, e: Escalador, o: Objetivo, limite?: Limite): { x: number; z: number } | null {
  let mejor: { x: number; z: number } | null = null;
  let dMejor = Infinity;
  // Hasta 6 m alrededor (en un balcón estrecho, el sitio libre puede quedar al otro lado del saliente).
  for (let d = 0.8; d <= 6; d += 0.4) {
    for (let k = 0; k < 24; k++) {
      const a = (k * Math.PI) / 12;
      const x = e.x + Math.cos(a) * d;
      const z = e.z + Math.sin(a) * d;
      // El mismo suelo por todo el camino y allí (sin bajar ni subir), sin paredes ni nada que choque.
      const llano = [0.25, 0.5, 0.75, 1].every((f) => {
        const p = { x: e.x + (x - e.x) * f, z: e.z + (z - e.z) * f };
        return Math.abs(suelo(p.x, p.z, e.y + 0.3) - e.y) < 0.05 && !limite?.(p, e.y) && !hayPared(suelo, p.x, p.z, e.y);
      });
      if (!llano || techoBajo(suelo, x, z, e.y, o.y)) continue;
      const dObjetivo = Math.hypot(o.x - x, o.z - z);
      if (dObjetivo < dMejor) {
        dMejor = dObjetivo;
        mejor = { x, z };
      }
    }
  }
  return mejor;
}

export interface Objetivo {
  x: number;
  y: number;
  z: number;
}

/**
 * El siguiente sitio donde subir: el primer saliente por encima del último
 * sitio PISADO (`apoyo`), o el rellano. No sirve la altura actual: en mitad
 * del salto ya está por encima del objetivo y cambiaría al siguiente sin
 * llegar a posarse (primer fallo de la simulación).
 */
export function siguienteObjetivo(e: Escalador, tramo: Tramo, apoyo: number): Objetivo {
  const s = tramo.salientes.find((x) => x.y > apoyo + 0.3);
  if (s) {
    // El punto del saliente más cercano, sin acercarse a sus bordes (en una
    // cornisa de 6 m no tiene sentido ir al medio), y un poco hacia la pared.
    const margen = Math.min(0.6, s.ancho / 2 - 0.1);
    const mitad = (s.ancho / 2 - margen) / RADIO_CAMINO;
    const delante = Math.atan2(Math.sin(Math.atan2(e.z, e.x) - s.angulo), Math.cos(Math.atan2(e.z, e.x) - s.angulo));
    const angulo = s.angulo + Math.min(Math.max(delante, -mitad), mitad);
    return { ...puntoEnAngulo(angulo, RADIO_PARED - Math.min(0.9, s.fondo - 0.4)), y: s.y };
  }
  // El rellano da la vuelta entera a la pared: el punto que tiene delante.
  return { ...puntoEnAngulo(Math.atan2(e.z, e.x), RADIO_PARED - 1), y: tramo.rellano };
}

/** Lo mismo en la ladera: el punto más cercano del siguiente saliente, o la cima. */
export function siguienteObjetivoLadera(e: Escalador, l: Ladera, apoyo: number): Objetivo {
  const yo = aLocal(l, e.x, e.z);
  const s = l.salientes.find((x) => x.y > apoyo + 0.3);
  if (s) {
    const margen = Math.min(0.6, s.ancho / 2 - 0.1);
    const u = Math.min(Math.max(yo.u, s.u - s.ancho / 2 + margen), s.u + s.ancho / 2 - margen);
    return { ...aMundo(l, dCara(s.y) - Math.min(0.9, s.fondo - 0.4), u), y: s.y };
  }
  const u = Math.min(Math.max(yo.u, -ANCHO_CIMA / 2 + 1), ANCHO_CIMA / 2 - 1);
  // Justo pasado el borde: desde la pared del último saliente queda a menos de DISTANCIA_SALTO.
  return { ...aMundo(l, dCara(l.rellano) + 0.5, u), y: l.rellano };
}

/** Lo mismo en el Palau (Valencia): el punto más cercano del siguiente saliente, o el mirador. */
export function siguienteObjetivoPalau(e: Escalador, p: Palau, apoyo: number): Objetivo {
  const yo = aLocalValencia(e.x, e.z);
  const s = p.salientes.find((x) => x.y > apoyo + 0.3);
  if (s) {
    const margen = Math.min(0.6, s.ancho / 2 - 0.1);
    const u = Math.min(Math.max(yo.x, s.u - s.ancho / 2 + margen), s.u + s.ancho / 2 - margen);
    // También hacia fuera, el punto más cercano: arriba la cáscara se mete
    // mucho y, tras un giro, el siguiente saliente queda ENCIMA del
    // descansillo; apuntando siempre a su parte de dentro (pegada a la
    // cáscara) se quedaba empujando contra ella sin saltar nunca.
    const dentro = zInterior(s) - 0.4;
    const fuera = zInterior(s) - s.fondo + Math.min(0.6, s.fondo / 2 - 0.1);
    const z = Math.min(Math.max(yo.z, fuera), dentro);
    return { ...aMundoValencia(u, z), y: s.y };
  }
  const u = Math.min(Math.max(yo.x, PALAU.x - MIRADOR.largo / 2 + 1), PALAU.x + MIRADOR.largo / 2 - 1);
  // Justo pasado el borde del mirador (por el lado de la subida).
  return { ...aMundoValencia(u, -Z_MIRADOR + 0.6), y: p.rellano };
}

/** Lo mismo en la torre de la Puerta de Europa (Madrid): el punto más cercano del siguiente saliente, o la azotea. */
export function siguienteObjetivoPuerta(e: Escalador, p: Puerta, apoyo: number): Objetivo {
  const yo = aLocalMadrid(e.x, e.z);
  const s = p.salientes.find((x) => x.y > apoyo + 0.3);
  if (s) {
    const margen = Math.min(0.6, s.ancho / 2 - 0.1);
    const u = Math.min(Math.max(yo.x, s.u - s.ancho / 2 + margen), s.u + s.ancho / 2 - margen);
    const z = Math.min(Math.max(yo.z, Z_CARA - s.fondo + Math.min(0.6, s.fondo / 2 - 0.1)), Z_CARA - 0.4);
    return { ...aMundoMadrid(u, z), y: s.y };
  }
  // Justo pasado el borde de la azotea (por el lado de la subida).
  const u = Math.min(Math.max(yo.x, AZOTEA.x0 + 1), AZOTEA.x1 - 1);
  return { ...aMundoMadrid(u, Z_CARA + 0.6), y: p.rellano };
}

/**
 * Lo mismo en la Torre Eiffel (París, decisión 059): el punto más cercano
 * del siguiente saliente o, si antes toca una plataforma (o la terraza), un
 * sitio de su franja que sobresale de la cara, a la altura de donde va.
 */
export function siguienteObjetivoEiffel(e: Escalador, t: Eiffel, apoyo: number): Objetivo {
  const yo = aLocalParis(e.x, e.z);
  const s = t.salientes.find((x) => x.y > apoyo + 0.3);
  const plataforma = [...PLATAFORMAS.map((p) => p.y), CIMA_PARIS].find((y) => y > apoyo + 0.3)!;
  if (s && s.y < plataforma) {
    const zc = zCaraSaliente(s);
    const margen = Math.min(0.6, s.ancho / 2 - 0.1);
    const u = Math.min(Math.max(yo.x, s.u - s.ancho / 2 + margen), s.u + s.ancho / 2 - margen);
    const z = Math.min(Math.max(yo.z, zc - s.fondo + Math.min(0.6, s.fondo / 2 - 0.1)), zc - 0.4);
    return { ...aMundoParis(u, z), y: s.y };
  }
  // La franja de la plataforma (o de la terraza) que sobresale por delante de la cara, donde está.
  const c = caraEiffel(plataforma);
  const u = Math.min(Math.max(yo.x, c.x0 + 1), c.x1 - 1);
  return { ...aMundoParis(u, c.z - SOBRE_LA_CARA / 2), y: plataforma };
}

/**
 * En The Shard (decisión 065): como en la Torre Eiffel, el siguiente saliente
 * o, si no queda ninguno antes del balcón (o del mirador), la franja de éste
 * que sobresale por delante de la cara.
 */
export function siguienteObjetivoShard(e: Escalador, t: Shard, apoyo: number): Objetivo {
  const yo = aLocalLondres(e.x, e.z);
  const s = t.salientes.find((x) => x.y > apoyo + 0.3);
  const parada = [...BALCONES.map((b) => b.y), CIMA_LONDRES].find((y) => y > apoyo + 0.3)!;
  if (s && s.y < parada) {
    const zc = zCaraSalienteShard(s);
    const margen = Math.min(0.6, s.ancho / 2 - 0.1);
    const u = Math.min(Math.max(yo.x, s.u - s.ancho / 2 + margen), s.u + s.ancho / 2 - margen);
    const z = Math.min(Math.max(yo.z, zc - s.fondo + Math.min(0.6, s.fondo / 2 - 0.1)), zc - 0.4);
    return { ...aMundoLondres(u, z), y: s.y };
  }
  const c = caraShard(parada);
  const sobra = parada >= CIMA_LONDRES ? SOBRE_EL_MIRADOR : SOBRE_LA_CARA_SHARD;
  const u = Math.min(Math.max(yo.x, c.x0 + 1), c.x1 - 1);
  return { ...aMundoLondres(u, c.z - sobra / 2), y: parada };
}

/**
 * En el Empire State (decisión 073): como en The Shard, el siguiente saliente
 * de la fachada sur y, cuando ya no quedan en el trozo, la terraza de encima
 * (por el medio de su franja) o, arriba, el mirador.
 */
export function siguienteObjetivoEmpire(e: Escalador, t: Empire, apoyo: number): Objetivo {
  const yo = aLocalNuevaYork(e.x, e.z);
  const s = t.salientes.find((x) => x.y > apoyo + 0.3);
  const parada = [...TERRAZAS.map((b) => b.y), CIMA_NUEVA_YORK].find((y) => y > apoyo + 0.3)!;
  if (s && s.y < parada) {
    const zc = zCaraSalienteEmpire(s);
    const margen = Math.min(0.6, s.ancho / 2 - 0.1);
    const u = Math.min(Math.max(yo.x, s.u - s.ancho / 2 + margen), s.u + s.ancho / 2 - margen);
    const z = Math.min(Math.max(yo.z, zc - s.fondo + Math.min(0.6, s.fondo / 2 - 0.1)), zc - 0.4);
    return { ...aMundoNuevaYork(u, z), y: s.y };
  }
  // Justo detrás del borde (la fachada de abajo): el medio de la franja queda a más de lo que se salta.
  const c = caraEmpire(parada - 1);
  const u = Math.min(Math.max(yo.x, c.x0 + 1), c.x1 - 1);
  return { ...aMundoNuevaYork(u, c.z + 1.2), y: parada };
}

/**
 * En el Coliseo (decisión 077): como en el Empire State, el siguiente
 * saliente y, al acabar cada trozo, la parada de encima: la cornisa o la
 * plataforma (por el medio de su franja, delante de la cara), lo alto del muro
 * o la plataforma de arriba (justo detrás del borde).
 */
export function siguienteObjetivoColiseo(e: Escalador, t: Coliseo, apoyo: number): Objetivo {
  const yo = aLocalRoma(e.x, e.z);
  const s = t.salientes.find((x) => x.y > apoyo + 0.3);
  const parada = PARADAS_ROMA.find((p) => p.y > apoyo + 0.3) ?? PARADAS_ROMA[PARADAS_ROMA.length - 1]!;
  if (s && s.y < parada.y) {
    const zc = zCaraSalienteRoma(s);
    const margen = Math.min(0.6, s.ancho / 2 - 0.1);
    const u = Math.min(Math.max(yo.x, s.u - s.ancho / 2 + margen), s.u + s.ancho / 2 - margen);
    const z = Math.min(Math.max(yo.z, zc - s.fondo + Math.min(0.6, s.fondo / 2 - 0.1)), zc - 0.4);
    return { ...aMundoRoma(u, z), y: s.y };
  }
  const c = caraRoma(parada.y - 1);
  const u = Math.min(Math.max(yo.x, c.x0 + 1), c.x1 - 1);
  return { ...aMundoRoma(Math.min(Math.max(u, -14), 14), puntoEnParada(parada)), y: parada.y === CIMA_ROMA ? CIMA_ROMA : parada.y };
}

/**
 * En la Gran Pirámide (decisión 079): como en el Coliseo, el siguiente
 * saliente y, al acabar cada trozo, la parada de encima: la terraza (cerca de
 * la cara, por donde no pasan los camellos) o la cúspide (justo detrás del borde).
 */
export function siguienteObjetivoPiramide(e: Escalador, t: Piramide, apoyo: number): Objetivo {
  const yo = aLocalElCairo(e.x, e.z);
  const s = t.salientes.find((x) => x.y > apoyo + 0.3);
  const parada = PARADAS_EL_CAIRO.find((y) => y > apoyo + 0.3) ?? CIMA_EL_CAIRO;
  if (s && s.y < parada) {
    const zc = zCaraSalientePiramide(s);
    const margen = Math.min(0.6, s.ancho / 2 - 0.1);
    const u = Math.min(Math.max(yo.x, s.u - s.ancho / 2 + margen), s.u + s.ancho / 2 - margen);
    const z = Math.min(Math.max(yo.z, zc - s.fondo + Math.min(0.6, s.fondo / 2 - 0.1)), zc - 0.4);
    return { ...aMundoElCairo(u, z), y: s.y };
  }
  return { ...aMundoElCairo(Math.min(Math.max(yo.x, -12), 12), puntoEnParadaElCairo(parada)), y: parada };
}

/** En el Corcovado (decisión 130): igual, y al acabar cada trozo, su mirador o la terraza. */
export function siguienteObjetivoCorcovado(e: Escalador, t: Corcovado, apoyo: number): Objetivo {
  const yo = aLocalRio(e.x, e.z);
  const s = t.salientes.find((x) => x.y > apoyo + 0.3);
  const parada = PARADAS_RIO.find((y) => y > apoyo + 0.3) ?? CIMA_RIO;
  if (s && s.y < parada) {
    const zc = zCaraSalienteCorcovado(s);
    const margen = Math.min(0.6, s.ancho / 2 - 0.1);
    const u = Math.min(Math.max(yo.x, s.u - s.ancho / 2 + margen), s.u + s.ancho / 2 - margen);
    const z = Math.min(Math.max(yo.z, zc - s.fondo + Math.min(0.6, s.fondo / 2 - 0.1)), zc - 0.4);
    return { ...aMundoRio(u, z), y: s.y };
  }
  return { ...aMundoRio(Math.min(Math.max(yo.x, -12), 12), puntoEnParadaRio(parada)), y: parada };
}

/** En la Ópera (decisión 140): igual, y al acabar cada trozo, su mirador o la terraza. */
export function siguienteObjetivoOpera(e: Escalador, t: Opera, apoyo: number): Objetivo {
  const yo = aLocalSidney(e.x, e.z);
  const s = t.salientes.find((x) => x.y > apoyo + 0.3);
  const parada = PARADAS_SIDNEY.find((y) => y > apoyo + 0.3) ?? CIMA_SIDNEY;
  if (s && s.y < parada) {
    const zc = zCaraSalienteOpera(s);
    const margen = Math.min(0.6, s.ancho / 2 - 0.1);
    const u = Math.min(Math.max(yo.x, s.u - s.ancho / 2 + margen), s.u + s.ancho / 2 - margen);
    const z = Math.min(Math.max(yo.z, zc - s.fondo + Math.min(0.6, s.fondo / 2 - 0.1)), zc - 0.4);
    return { ...aMundoSidney(u, z), y: s.y };
  }
  return { ...aMundoSidney(Math.min(Math.max(yo.x, -12), 12), puntoEnParadaSidney(parada)), y: parada };
}

/** En la Koutoubia (decisión 144): igual, y al acabar cada trozo, su balcón o la terraza. */
export function siguienteObjetivoKoutoubia(e: Escalador, t: Koutoubia, apoyo: number): Objetivo {
  const yo = aLocalMarrakech(e.x, e.z);
  const s = t.salientes.find((x) => x.y > apoyo + 0.3);
  const parada = PARADAS_MARRAKECH.find((y) => y > apoyo + 0.3) ?? CIMA_MARRAKECH;
  if (s && s.y < parada) {
    const zc = zCaraSalienteKoutoubia(s);
    const margen = Math.min(0.6, s.ancho / 2 - 0.1);
    const u = Math.min(Math.max(yo.x, s.u - s.ancho / 2 + margen), s.u + s.ancho / 2 - margen);
    const z = Math.min(Math.max(yo.z, zc - s.fondo + Math.min(0.6, s.fondo / 2 - 0.1)), zc - 0.4);
    return { ...aMundoMarrakech(u, z), y: s.y };
  }
  return { ...aMundoMarrakech(Math.min(Math.max(yo.x, -12), 12), puntoEnParadaMarrakech(parada)), y: parada };
}

/** En el Huayna Picchu (decisión 145): igual, y al acabar cada trozo, su andén o la cumbre. */
export function siguienteObjetivoHuayna(e: Escalador, t: Huayna, apoyo: number): Objetivo {
  const yo = aLocalMachuPicchu(e.x, e.z);
  const s = t.salientes.find((x) => x.y > apoyo + 0.3);
  const parada = PARADAS_MACHU_PICCHU.find((y) => y > apoyo + 0.3) ?? CIMA_MACHU_PICCHU;
  if (s && s.y < parada) {
    const zc = zCaraSalienteHuayna(s);
    const margen = Math.min(0.6, s.ancho / 2 - 0.1);
    const u = Math.min(Math.max(yo.x, s.u - s.ancho / 2 + margen), s.u + s.ancho / 2 - margen);
    const z = Math.min(Math.max(yo.z, zc - s.fondo + Math.min(0.6, s.fondo / 2 - 0.1)), zc - 0.4);
    return { ...aMundoMachuPicchu(u, z), y: s.y };
  }
  return { ...aMundoMachuPicchu(Math.min(Math.max(yo.x, -12), 12), puntoEnParadaMachuPicchu(parada)), y: parada };
}

/** En San Basilio (decisión 146): igual, y al acabar cada trozo, su galería o la cumbre (lejos de las cúpulas de las puntas). */
export function siguienteObjetivoSanBasilio(e: Escalador, t: SanBasilio, apoyo: number): Objetivo {
  const yo = aLocalRusia(e.x, e.z);
  const s = t.salientes.find((x) => x.y > apoyo + 0.3);
  const parada = PARADAS_RUSIA.find((y) => y > apoyo + 0.3) ?? CIMA_RUSIA;
  if (s && s.y < parada) {
    const zc = zCaraSalienteSanBasilio(s);
    const margen = Math.min(0.6, s.ancho / 2 - 0.1);
    const u = Math.min(Math.max(yo.x, s.u - s.ancho / 2 + margen), s.u + s.ancho / 2 - margen);
    const z = Math.min(Math.max(yo.z, zc - s.fondo + Math.min(0.6, s.fondo / 2 - 0.1)), zc - 0.4);
    return { ...aMundoRusia(u, z), y: s.y };
  }
  return { ...aMundoRusia(Math.min(Math.max(yo.x, -6), 6), puntoEnParadaRusia(parada)), y: parada };
}

/** En la Acrópolis (decisión 150): igual, y al acabar cada trozo, su terraza o la cumbre (por el medio, lejos del frontón). */
export function siguienteObjetivoAcropolis(e: Escalador, t: Acropolis, apoyo: number): Objetivo {
  const yo = aLocalGrecia(e.x, e.z);
  const s = t.salientes.find((x) => x.y > apoyo + 0.3);
  const parada = PARADAS_GRECIA.find((y) => y > apoyo + 0.3) ?? CIMA_GRECIA;
  if (s && s.y < parada) {
    const zc = zCaraSalienteAcropolis(s);
    const margen = Math.min(0.6, s.ancho / 2 - 0.1);
    const u = Math.min(Math.max(yo.x, s.u - s.ancho / 2 + margen), s.u + s.ancho / 2 - margen);
    const z = Math.min(Math.max(yo.z, zc - s.fondo + Math.min(0.6, s.fondo / 2 - 0.1)), zc - 0.4);
    return { ...aMundoGrecia(u, z), y: s.y };
  }
  return { ...aMundoGrecia(Math.min(Math.max(yo.x, -9), 9), puntoEnParadaGrecia(parada)), y: parada };
}

/** En la Gran Muralla (decisión 151): igual, y al acabar cada trozo, su adarve o la cumbre (por el medio, entre las almenas). */
export function siguienteObjetivoMuralla(e: Escalador, t: Muralla, apoyo: number): Objetivo {
  const yo = aLocalChina(e.x, e.z);
  const s = t.salientes.find((x) => x.y > apoyo + 0.3);
  const parada = PARADAS_CHINA.find((y) => y > apoyo + 0.3) ?? CIMA_CHINA;
  if (s && s.y < parada) {
    const zc = zCaraSalienteMuralla(s);
    const margen = Math.min(0.6, s.ancho / 2 - 0.1);
    const u = Math.min(Math.max(yo.x, s.u - s.ancho / 2 + margen), s.u + s.ancho / 2 - margen);
    const z = Math.min(Math.max(yo.z, zc - s.fondo + Math.min(0.6, s.fondo / 2 - 0.1)), zc - 0.4);
    return { ...aMundoChina(u, z), y: s.y };
  }
  return { ...aMundoChina(Math.min(Math.max(yo.x, -9), 9), puntoEnParadaChina(parada)), y: parada };
}

/** En la fachada del Hawa Mahal (decisión 152): igual, y al acabar cada trozo, su terraza o la cumbre (por el medio, entre los antepechos). */
export function siguienteObjetivoHawa(e: Escalador, t: HawaMahal, apoyo: number): Objetivo {
  const yo = aLocalIndia(e.x, e.z);
  const s = t.salientes.find((x) => x.y > apoyo + 0.3);
  const parada = PARADAS_INDIA.find((y) => y > apoyo + 0.3) ?? CIMA_INDIA;
  if (s && s.y < parada) {
    const zc = zCaraSalienteHawa(s);
    const margen = Math.min(0.6, s.ancho / 2 - 0.1);
    const u = Math.min(Math.max(yo.x, s.u - s.ancho / 2 + margen), s.u + s.ancho / 2 - margen);
    const z = Math.min(Math.max(yo.z, zc - s.fondo + Math.min(0.6, s.fondo / 2 - 0.1)), zc - 0.4);
    return { ...aMundoIndia(u, z), y: s.y };
  }
  return { ...aMundoIndia(Math.min(Math.max(yo.x, -9), 9), puntoEnParadaIndia(parada)), y: parada };
}

/** En la pirámide de Kukulcán (decisión 153): igual, y al acabar cada trozo, su terraza o la cumbre (por el medio, entre las alfardas). */
export function siguienteObjetivoKukulcan(e: Escalador, t: Kukulcan, apoyo: number): Objetivo {
  const yo = aLocalMexico(e.x, e.z);
  const s = t.salientes.find((x) => x.y > apoyo + 0.3);
  const parada = PARADAS_MEXICO.find((y) => y > apoyo + 0.3) ?? CIMA_MEXICO;
  if (s && s.y < parada) {
    const zc = zCaraSalienteKukulcan(s);
    const margen = Math.min(0.6, s.ancho / 2 - 0.1);
    const u = Math.min(Math.max(yo.x, s.u - s.ancho / 2 + margen), s.u + s.ancho / 2 - margen);
    const z = Math.min(Math.max(yo.z, zc - s.fondo + Math.min(0.6, s.fondo / 2 - 0.1)), zc - 0.4);
    return { ...aMundoMexico(u, z), y: s.y };
  }
  return { ...aMundoMexico(Math.min(Math.max(yo.x, -9), 9), puntoEnParadaMexico(parada)), y: parada };
}

/**
 * En la pagoda de Asakusa (decisión 128): igual, y al acabar cada piso, su
 * tejado (cerca del borde, a la altura que tiene ahí: está inclinado) o la terraza.
 */
export function siguienteObjetivoPagoda(e: Escalador, t: Pagoda, apoyo: number): Objetivo {
  const yo = aLocalTokio(e.x, e.z);
  const s = t.salientes.find((x) => x.y > apoyo + 0.3);
  const parada = PARADAS_TOKIO.find((y) => y > apoyo + 0.3) ?? CIMA_TOKIO;
  if (s && s.y < parada) {
    const zc = zCaraSalientePagoda(s);
    const margen = Math.min(0.6, s.ancho / 2 - 0.1);
    const u = Math.min(Math.max(yo.x, s.u - s.ancho / 2 + margen), s.u + s.ancho / 2 - margen);
    const z = Math.min(Math.max(yo.z, zc - s.fondo + Math.min(0.6, s.fondo / 2 - 0.1)), zc - 0.4);
    return { ...aMundoTokio(u, z), y: s.y };
  }
  return { ...aMundoTokio(Math.min(Math.max(yo.x, -12), 12), puntoEnParadaTokio(parada)), y: alturaEnParadaTokio(parada) };
}

/** Dónde ir a continuación (según dónde está y el último sitio pisado). */
export type Rumbo = (e: Escalador, apoyo: number) => Objetivo;

export interface Cerebro {
  /**
   * Las órdenes de este paso (`paso` = lo que dura el paso, para las pausas).
   * Con `suelo`, mira si tiene un saliente encima antes de saltar y, si no le
   * deja, se aparta primero (como haría una persona; decisión 085). Con
   * `limite`, no busca dónde apartarse dentro de las paredes.
   */
  pensar(e: Escalador, paso?: number, suelo?: Suelo, limite?: Limite): Ordenes;
}

export interface OpcionesCerebro {
  /**
   * Pausa al azar (0 a `pausaMax` s) cada vez que aterriza en un saliente
   * nuevo, antes de seguir. Da a cada rival del ordenador su ritmo: sin
   * pausas todos subirían igual y llegarían casi juntos.
   */
  pausaMax?: number;
  /** El azar de las pausas (con semilla: todos los navegadores ven lo mismo). */
  azar?: Azar;
}

const QUIETO: Ordenes = { moverX: 0, moverY: 0, saltar: false, giroCamara: 0 };

/** `donde`: un tramo del pozo, o directamente cómo elegir el siguiente sitio (p. ej. en la ladera). */
export function crearCerebro(donde: Tramo | Rumbo, opciones: OpcionesCerebro = {}): Cerebro {
  const { pausaMax = 0, azar } = opciones;
  const rumbo: Rumbo = typeof donde === 'function' ? donde : (e, apoyo) => siguienteObjetivo(e, donde, apoyo);
  let apoyo = -Infinity;
  let espera = 0;
  let atascado = 0;
  /** Adónde se aparta para saltar (null: no hace falta). */
  let aparte: { x: number; z: number } | null = null;
  return {
    pensar(e, paso = PASO, suelo, limite) {
      if (e.enSuelo) {
        // Acaba de aterrizar en otro sitio: pausa antes de seguir.
        if (Math.abs(e.y - apoyo) > 0.3 && azar && pausaMax > 0) {
          const pausa = azar() * pausaMax;
          // En un bloque que se cae (decisión 141), sin pararse.
          espera = suelo?.tiembla?.(e.x, e.z, e.y) ? 0 : pausa;
        }
        apoyo = e.y;
      }
      if (espera > 0) {
        espera -= paso;
        return QUIETO;
      }
      const objetivo = rumbo(e, apoyo);
      // El siguiente es un bloque que se ha caído (decisión 141): espera a que vuelva.
      if (e.enSuelo && suelo?.falta?.(objetivo.x, objetivo.z, objetivo.y)) return QUIETO;
      // Con un saliente encima que no deja saltar: primero, apartarse (decisión 085).
      if (suelo && e.enSuelo && e.postura !== 'colgado') {
        if (!aparte && techoBajo(suelo, e.x, e.z, e.y, objetivo.y)) aparte = sitioParaSaltar(suelo, e, objetivo, limite);
        if (aparte && Math.hypot(aparte.x - e.x, aparte.z - e.z) < 0.15) {
          // Ya está fuera: salta desde aquí, hacia el objetivo (si anduviera hacia él, se volvería a meter debajo).
          aparte = null;
          return { ...decidir(e, objetivo), saltar: true };
        }
        if (aparte) {
          // Si no avanza hacia allí (algo se lo impide), lo deja y sigue como siempre.
          atascado = Math.hypot(e.vx, e.vz) < 0.5 ? atascado + paso : 0;
          if (atascado < ATASCADO_SALTA) return { ...decidir(e, { ...aparte, y: e.y }), saltar: false };
          aparte = null;
          atascado = 0;
          return { ...decidir(e, objetivo), saltar: true };
        }
      } else if (!e.enSuelo) aparte = null;
      const o = decidir(e, objetivo);
      // Quiere avanzar por el suelo y no avanza: algo le corta el paso. Salta.
      const quiere = Math.hypot(o.moverX, o.moverY) > 0.5;
      atascado = e.enSuelo && quiere && Math.hypot(e.vx, e.vz) < 0.5 ? atascado + paso : 0;
      if (atascado >= ATASCADO_SALTA) {
        atascado = 0;
        return { ...o, saltar: true };
      }
      return o;
    },
  };
}

function decidir(e: Escalador, o: Objetivo): Ordenes {
  const dx = o.x - e.x;
  const dz = o.z - e.z;
  const d = Math.hypot(dx, dz);

  // Con la cámara en giro 0, adelante es −z y derecha es +x.
  // Cerca del objetivo afloja para no pasarse.
  const fuerza = Math.min(d / 0.8, 1);
  const moverX = d > 0.05 ? (dx / d) * fuerza : 0;
  const moverY = d > 0.05 ? (-dz / d) * fuerza : 0;

  let saltar = false;
  if (e.postura === 'colgado') {
    // Colgado de un borde: trepar siempre (subir nunca es ir hacia atrás).
    saltar = true;
  } else if (e.enSuelo) {
    saltar = d < DISTANCIA_SALTO;
  } else if (e.saltosAereos > 0 && e.vy < 0 && e.y < o.y) {
    // Se queda corto: doble salto. Aunque ya esté justo debajo (d ≈ 0): en
    // un saliente alto llega a su sitio antes que a su altura.
    saltar = true;
  }
  return { moverX, moverY, saltar, giroCamara: 0 };
}
