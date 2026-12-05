/*
 * Los SALIENTES en zigzag por una CARA que se mete hacia dentro al subir (la
 * Torre Eiffel, decisión 059, y The Shard, decisión 065). LÓGICA PURA.
 *
 * Cada saliente sale de la cara lo que ésta se ha metido desde el anterior,
 * como en el Palau: se sube «a plomo». El último de cada trozo queda entre
 * 2,5 y 3 m por debajo de la plataforma siguiente (no se mete la cabeza).
 */
import { entre, type Azar } from './azar.ts';
import { ASOMA_BAJO_PARADA, huecoBajoParada, TIPOS, type TipoSaliente, HUECO_GIRO, LIBRE_SOBRE_GIRO, SUBIDA_TRAS_GIRO, grosorSinCaberDebajo } from './torre.ts';

export interface SalienteCara {
  tipo: TipoSaliente;
  /** Centro a lo largo de la cara (x, m). */
  u: number;
  /** Altura de la cara de arriba (m del juego). */
  y: number;
  ancho: number;
  /** Cuánto sale de la cara hacia −z (m). */
  fondo: number;
  grosor: number;
}

/** Lo más que sale un saliente (m). */
const FONDO_MAX = 6;
/** El último saliente de cada trozo queda al menos tanto por debajo de la plataforma (m): no se mete la cabeza en ella. */
const HUECO_FINAL = [2.5, 3] as const;

const PROBABILIDAD = { bajo: 0.18, alto: 0.12 } as const;

function elegirTipo(azar: Azar, anterior: TipoSaliente | undefined): TipoSaliente {
  const n = azar();
  const tipo: TipoSaliente = n < PROBABILIDAD.bajo ? 'bajo' : n < PROBABILIDAD.bajo + PROBABILIDAD.alto ? 'alto' : 'normal';
  return tipo === 'alto' && anterior === 'alto' ? 'normal' : tipo;
}

/**
 * Los salientes de un trozo, de `desde` (el suelo o una plataforma) a `hasta`
 * (la plataforma siguiente), en zigzag por la cara: `cara(y)` dice dónde está
 * la cara a cada altura (z: sale hacia −z) y `zigzag(y)`, por dónde va el
 * medio del zigzag y cuánto se aparta como mucho. `parada`: si la de
 * `hasta` sobresale de la cara, la z de su borde de delante (el último
 * saliente asoma por delante de él) y su grosor (el último queda más abajo:
 * desde el penúltimo se salta sin darse con ella; decisión 088).
 */
export function trozoEnCara(
  azar: Azar,
  desde: number,
  hasta: number,
  cara: (y: number) => { z: number },
  zigzag: (y: number) => { u: number; ancho: number },
  parada?: { borde: number; grosor: number },
): SalienteCara[] {
  const salientes: SalienteCara[] = [];
  const minimo = parada ? huecoBajoParada(parada.grosor, HUECO_FINAL[0]) : HUECO_FINAL[0];
  const HUECO: readonly [number, number] = [minimo, Math.max(HUECO_FINAL[1], minimo + 0.3)];
  const NMAX = TIPOS.normal.subida[1];
  let y = desde;
  let sentido = azar() < 0.5 ? -1 : 1;
  let anterior: SalienteCara | undefined;
  for (;;) {
    const resto = hasta - y;
    if (resto <= HUECO[1]) break;
    let tipo: TipoSaliente;
    const z = zigzag(y + 2.5);
    if (anterior && anterior.tipo !== 'descansillo' && (anterior.u + sentido * (anterior.ancho / 2 + 3) - z.u) * sentido > z.ancho) {
      tipo = 'descansillo';
    } else if (resto <= 9) {
      tipo = 'normal';
    } else {
      // Tras el giro, uno normal: uno bajo quedaría encima del de antes del descansillo (decisión 085).
      tipo = anterior && anterior.tipo !== 'descansillo' ? elegirTipo(azar, anterior.tipo) : 'normal';
    }
    const trasDescansillo = anterior?.tipo === 'descansillo';
    let [min, max] = TIPOS[tipo].subida;
    // Los últimos: que el hueco hasta la plataforma quede entre 2,5 y 3 m. Con
    // pasos de 1 a 3 m: si falta poco, uno solo; si falta algo más, dos (el
    // primero deja entre 3,5 y 6 m, que se cierran con otro); y antes, que
    // nunca queden menos de 4,5 m.
    if (resto <= NMAX + HUECO[1]) {
      min = Math.max(1, resto - HUECO[1]);
      max = resto - HUECO[0];
    } else if (resto <= 9) {
      min = Math.max(1, resto - NMAX - HUECO[1]);
      max = Math.min(NMAX, resto - 1 - HUECO[0]);
    } else {
      max = Math.min(max, resto - 1 - HUECO[1] - 0.5);
      min = Math.min(min, max);
    }
    if (max < min) break;
    // Tras un descansillo se gira… si cabe subir lo suyo; si no (justo debajo de la parada), sigue de
    // largo: girando quedaría encima del de antes del descansillo y le taparía el salto (decisión 088).
    const girar = trasDescansillo && max >= SUBIDA_TRAS_GIRO - 1e-9;
    const m = TIPOS[tipo];
    // El descansillo deja sitio hasta la plataforma para que el siguiente, el
    // del giro, suba lo suyo (si no, quedaría encima del de antes; decisión 085).
    if (tipo === 'descansillo' && resto - HUECO[0] - SUBIDA_TRAS_GIRO >= min) max = Math.min(max, resto - HUECO[0] - SUBIDA_TRAS_GIRO);
    // Tras el giro, más alto: no tapa el salto del de antes al descansillo (decisión 085).
    if (girar) min = Math.min(Math.max(min, SUBIDA_TRAS_GIRO), max);
    const desde = y;
    y += entre(azar, min, max);
    const ancho = tipo === 'descansillo' ? entre(azar, 3, 3.8) : entre(azar, m.ancho[0], m.ancho[1]);
    // Tras el giro, su cara de abajo a más de un cuerpo del descansillo: si no sube bastante, más fino (decisión 085).
    // …y que no se quepa debajo de él (decisión 117): entre las dos cosas, su cara de abajo queda entre 1,85 y 2,3 m sobre el descansillo.
    const grosor = grosorSinCaberDebajo(y - desde, Math.min(entre(azar, m.grosor[0], m.grosor[1]), girar && anterior ? Math.max(y - anterior.y - LIBRE_SOBRE_GIRO, 0.2) : Infinity));
    let u: number;
    if (!anterior) {
      u = zigzag(y).u + entre(azar, -1.5, 1.5);
    } else if (girar) {
      sentido = -sentido;
      u = anterior.u + sentido * (anterior.ancho / 2 + entre(azar, HUECO_GIRO[0], HUECO_GIRO[1]) + ancho / 2);
    } else {
      const hueco = entre(azar, m.hueco[0], m.hueco[1]);
      u = anterior.u + sentido * (anterior.ancho / 2 + hueco + ancho / 2);
    }
    // Sale lo que la cara se ha metido desde el anterior: su borde de fuera queda casi a plomo del de abajo.
    const metido = anterior ? Math.max(cara(y).z - cara(anterior.y).z, 0) : 0;
    const fondo = Math.min(Math.max(Math.min(entre(azar, m.fondo[0], m.fondo[1]), 2.6) + metido, m.fondo[0]), FONDO_MAX);
    const s: SalienteCara = { tipo, u, y, ancho, fondo, grosor };
    salientes.push(s);
    anterior = s;
  }
  // La parada tiene grosor (decisión 088): el último asoma por delante de su borde, para subir a ella por fuera.
  if (anterior && parada) anterior.fondo = Math.max(anterior.fondo, cara(anterior.y).z - parada.borde + ASOMA_BAJO_PARADA);
  return salientes;
}

