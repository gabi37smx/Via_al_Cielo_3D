/*
 * La subida de la TORRE EIFFEL, el tramo 6 (1100-1320 m) en París (decisión
 * 059; Gabi eligió: «por una pata, las plataformas y la columna», y arriba
 * «otro Portal hacia Londres»). LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Se sube por la CARA SUR de la pata de delante a la izquierda (x < 0) según
 * se llega del Campo de Marte, en tres trozos:
 *   1. la pata, del suelo a la PRIMERA PLATAFORMA (46 m);
 *   2. la pata, de la primera a la SEGUNDA PLATAFORMA (92 m: ahí se juntan
 *      las cuatro patas);
 *   3. la COLUMNA, de la segunda a la TERRAZA de arriba (220 m), la meta.
 * Los SALIENTES (vigas de hierro) van en zigzag por el medio de la cara, que
 * se mete hacia dentro al subir (la torre se estrecha): cada uno sale de la
 * cara lo que ésta se ha metido desde el anterior, como en el Palau, así se
 * sube «a plomo». Las plataformas son rellanos: sobresalen 2,5 m por el lado
 * de la subida (para poder subirse a ellas) y se atraviesan desde abajo.
 *
 * Arriba, la TERRAZA (más grande que la torre, hacia el norte) con la
 * linterna y la aguja en el medio y, a un lado, el PORTAL HACIA LONDRES: el
 * mismo que el de Madrid (sus reglas de rampa, pasarela y barandillas), pero
 * 220 m más alto. Marco de París (x de lado, z al norte; y en metros del juego).
 */
import { CONFIG } from '../config.ts';
import { crearAzar, derivarSemilla, entre, type Azar } from './azar.ts';
import type { Limite } from './ladera.ts';
import { EIFFEL, SUELO_PARIS, aLocalParis, aMundoParis, enParis, medioAnchoEiffel } from './paris.ts';
import { CIMA_PUERTA, PORTAL, alturaRampaPortal, barandillaPortal } from './puerta.ts';
import { TIPOS, type TipoSaliente } from './torre.ts';
import { fueraDeRectangulo, type Rectangulo } from './valencia.ts';

/** El tramo de París es el sexto (índice 5). */
export const INDICE_PARIS = 5;
export const BASE_EIFFEL = SUELO_PARIS;
export const CIMA_PARIS = SUELO_PARIS + EIFFEL.tercera;
/** Lo que se sube la terraza de arriba respecto a la azotea de Madrid (para usar las reglas de su Portal). */
const SOBRE_MADRID = CIMA_PARIS - CIMA_PUERTA;

const RADIO_CUERPO = CONFIG.escalador.radio;

/* ---------- La forma de la torre ---------- */

/** Lo que mide de lado una pata a `h` m: 18 abajo y, en la segunda plataforma, justo hasta el medio (ahí se juntan). */
export function ladoPata(h: number): number {
  return EIFFEL.pata + (medioAnchoEiffel(EIFFEL.segunda) - EIFFEL.pata) * Math.min(Math.max(h, 0) / EIFFEL.segunda, 1);
}

/**
 * La cara que se sube a la altura `y` (m del juego): su z (la cara sur, que
 * se mete al subir) y de dónde a dónde llega en x (la pata de la izquierda o,
 * desde la segunda plataforma, la columna entera).
 */
export function caraEiffel(y: number): { z: number; x0: number; x1: number } {
  const h = y - SUELO_PARIS;
  const w = medioAnchoEiffel(h);
  return h < EIFFEL.segunda ? { z: -w, x0: -w, x1: -w + ladoPata(h) } : { z: -w, x0: -w, x1: w };
}

/** Por dónde va el medio del zigzag a la altura `y`, y cuánto se aparta como mucho a cada lado. */
export function centroZigzagEiffel(y: number): { u: number; ancho: number } {
  const c = caraEiffel(y);
  return { u: (c.x0 + c.x1) / 2, ancho: Math.min((c.x1 - c.x0) / 2 - 1, 8) };
}

/* ---------- Las plataformas y la terraza ---------- */

/** Lo que sobresale cada plataforma por el lado de la subida (m): ahí se sube uno. */
export const SOBRE_LA_CARA = 2.5;

export interface Plataforma {
  /** Altura (m del juego) y lo que ocupa (rectángulo en el marco de París). */
  y: number;
  rect: Rectangulo;
}

/** Las dos plataformas de en medio: a 46 y 92 m, más anchas que la torre (y 2,5 m por delante de la cara). */
export const PLATAFORMAS: readonly Plataforma[] = [EIFFEL.primera, EIFFEL.segunda].map((h, i) => {
  const w = medioAnchoEiffel(h);
  const sobra = i === 0 ? 3 : 2.5;
  return { y: SUELO_PARIS + h, rect: { x0: -w - sobra, x1: w + sobra, z0: -w - SOBRE_LA_CARA, z1: w + sobra } };
});

/** La linterna de arriba (en el medio de la terraza): no se atraviesa. */
export const LINTERNA = { x: 0, z: 0, radio: 3.6, alto: 18 } as const;

/**
 * El Portal hacia Londres, en la terraza: su anillo a un lado (+x) de la
 * linterna, con la rampa que sube de sur a norte (como en Madrid). Su rampa
 * empieza 6 m dentro desde el borde de la subida.
 */
export const PORTAL_LONDRES = (() => {
  const borde = -medioAnchoEiffel(EIFFEL.tercera) - SOBRE_LA_CARA;
  return { x: 6.5, z: borde + 6 + PORTAL.rampa.largo + PORTAL.grueso / 2 };
})();

/** La terraza de arriba: de la cara de la subida (2,5 m por delante) hasta detrás del Portal, y a los lados de la torre y del Portal. */
export const TERRAZA: Rectangulo = (() => {
  const w = medioAnchoEiffel(EIFFEL.tercera);
  return { x0: -w - 4, x1: PORTAL_LONDRES.x + 7, z0: -w - SOBRE_LA_CARA, z1: PORTAL_LONDRES.z + PORTAL.grueso / 2 + PORTAL.pasarela.detras + 1.5 };
})();

function dentro(r: Rectangulo, x: number, z: number, margen = 0): boolean {
  return x >= r.x0 - margen && x <= r.x1 + margen && z >= r.z0 - margen && z <= r.z1 + margen;
}

/** Del marco de París (en la terraza) al del Portal de Madrid: solo se desplaza. */
export function aMarcoDeLondres(x: number, z: number): { x: number; z: number } {
  return { x: x - PORTAL_LONDRES.x + PORTAL.x, z: z - PORTAL_LONDRES.z + PORTAL.z };
}
function deMarcoDeLondres(x: number, z: number): { x: number; z: number } {
  return { x: x + PORTAL_LONDRES.x - PORTAL.x, z: z + PORTAL_LONDRES.z - PORTAL.z };
}

/** Lo alto de la rampa o la pasarela del Portal hacia Londres en (x, z) (o −∞). */
export function alturaRampaLondres(x: number, z: number): number {
  const m = aMarcoDeLondres(x, z);
  return alturaRampaPortal(m.x, m.z) + SOBRE_MADRID;
}

/* ---------- Los salientes ---------- */

export interface SalienteEiffel {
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

export interface Eiffel {
  indice: number;
  base: number;
  /** La terraza de arriba (m): el «rellano» de este tramo. */
  rellano: number;
  salientes: SalienteEiffel[];
}

/** La cara (z) a la altura de un saliente: sale hacia −z desde ahí. */
export function zCaraSaliente(s: SalienteEiffel): number {
  return caraEiffel(s.y).z;
}

/** Lo más que sale una viga (m). */
const FONDO_MAX = 6;
/** El último saliente de cada trozo queda al menos tanto por debajo de la plataforma (m): no se mete la cabeza en ella. */
const HUECO_FINAL = [2.5, 3] as const;

const PROBABILIDAD = { bajo: 0.18, alto: 0.12 } as const;

function elegirTipo(azar: Azar, anterior: TipoSaliente | undefined): TipoSaliente {
  const n = azar();
  const tipo: TipoSaliente = n < PROBABILIDAD.bajo ? 'bajo' : n < PROBABILIDAD.bajo + PROBABILIDAD.alto ? 'alto' : 'normal';
  return tipo === 'alto' && anterior === 'alto' ? 'normal' : tipo;
}

/** Los salientes de un trozo, de `desde` (el suelo o una plataforma) a `hasta` (la plataforma siguiente). */
function trozo(azar: Azar, desde: number, hasta: number): SalienteEiffel[] {
  const salientes: SalienteEiffel[] = [];
  const NMAX = TIPOS.normal.subida[1];
  let y = desde;
  let sentido = azar() < 0.5 ? -1 : 1;
  let anterior: SalienteEiffel | undefined;
  for (;;) {
    const resto = hasta - y;
    if (resto <= HUECO_FINAL[1]) break;
    let tipo: TipoSaliente;
    const z = centroZigzagEiffel(y + 2.5);
    if (anterior && anterior.tipo !== 'descansillo' && (anterior.u + sentido * (anterior.ancho / 2 + 3) - z.u) * sentido > z.ancho) {
      tipo = 'descansillo';
    } else if (resto <= 9) {
      tipo = 'normal';
    } else {
      tipo = anterior ? elegirTipo(azar, anterior.tipo) : 'normal';
    }
    const girar = anterior?.tipo === 'descansillo';
    let [min, max] = TIPOS[tipo].subida;
    // Los últimos: que el hueco hasta la plataforma quede entre 2,5 y 3 m. Con
    // pasos de 1 a 3 m: si falta poco, uno solo; si falta algo más, dos (el
    // primero deja entre 3,5 y 6 m, que se cierran con otro); y antes, que
    // nunca queden menos de 4,5 m.
    if (resto <= NMAX + HUECO_FINAL[1]) {
      min = Math.max(1, resto - HUECO_FINAL[1]);
      max = resto - HUECO_FINAL[0];
    } else if (resto <= 9) {
      min = Math.max(1, resto - NMAX - HUECO_FINAL[1]);
      max = Math.min(NMAX, resto - 1 - HUECO_FINAL[0]);
    } else {
      max = Math.min(max, resto - 1 - HUECO_FINAL[1] - 0.5);
      min = Math.min(min, max);
    }
    if (max < min) break;
    const m = TIPOS[tipo];
    y += entre(azar, min, max);
    const ancho = tipo === 'descansillo' ? entre(azar, 3, 3.8) : entre(azar, m.ancho[0], m.ancho[1]);
    const grosor = entre(azar, m.grosor[0], m.grosor[1]);
    let u: number;
    if (!anterior) {
      u = centroZigzagEiffel(y).u + entre(azar, -1.5, 1.5);
    } else if (girar) {
      sentido = -sentido;
      u = anterior.u + sentido * (anterior.ancho / 2 + entre(azar, 0.2, 0.9) + ancho / 2) - sentido * anterior.ancho * 0.5;
    } else {
      const hueco = entre(azar, m.hueco[0], m.hueco[1]);
      u = anterior.u + sentido * (anterior.ancho / 2 + hueco + ancho / 2);
    }
    // Sale lo que la cara se ha metido desde el anterior: su borde de fuera queda casi a plomo del de abajo.
    const metido = anterior ? Math.max(caraEiffel(y).z - caraEiffel(anterior.y).z, 0) : 0;
    const fondo = Math.min(Math.max(Math.min(entre(azar, m.fondo[0], m.fondo[1]), 2.6) + metido, m.fondo[0]), FONDO_MAX);
    const s: SalienteEiffel = { tipo, u, y, ancho, fondo, grosor };
    salientes.push(s);
    anterior = s;
  }
  return salientes;
}

/** La subida de la torre para una semilla (la misma para todos los de una sala): los tres trozos. */
export function generarEiffel(semilla: number): Eiffel {
  const azar = crearAzar(derivarSemilla(semilla, INDICE_PARIS));
  const paradas = [BASE_EIFFEL, ...PLATAFORMAS.map((p) => p.y), CIMA_PARIS];
  const salientes: SalienteEiffel[] = [];
  for (let i = 0; i < paradas.length - 1; i++) salientes.push(...trozo(azar, paradas[i]!, paradas[i + 1]!));
  return { indice: INDICE_PARIS, base: BASE_EIFFEL, rellano: CIMA_PARIS, salientes };
}

/* ---------- Dónde se pisa ---------- */

/** ¿(x, z) cae encima del saliente? (marco de París) */
export function sobreSalienteEiffel(s: SalienteEiffel, x: number, z: number, margen = 0): boolean {
  const zc = zCaraSaliente(s);
  return Math.abs(x - s.u) <= s.ancho / 2 + margen && z <= zc + margen && z >= zc - s.fondo - margen;
}

/**
 * Lo más alto que se pisa de la torre debajo de (x, z) sin pasar de `techo`
 * (marco de París): los salientes, las plataformas, la terraza y la rampa del
 * Portal hacia Londres. Todo se atraviesa desde abajo.
 */
export function alturaSueloEiffel(e: Eiffel, x: number, z: number, techo: number): number {
  let mejor = -Infinity;
  for (const p of PLATAFORMAS) if (p.y <= techo && p.y > mejor && dentro(p.rect, x, z)) mejor = p.y;
  if (CIMA_PARIS <= techo && dentro(TERRAZA, x, z)) {
    mejor = Math.max(mejor, CIMA_PARIS);
    const rampa = alturaRampaLondres(x, z);
    if (rampa <= techo && rampa > mejor) mejor = rampa;
  }
  for (const s of e.salientes) {
    if (s.y <= techo && s.y > mejor && sobreSalienteEiffel(s, x, z)) mejor = s.y;
  }
  return mejor;
}

/**
 * Por dónde no se pasa en la torre (marco de París): las patas y la columna
 * a cada altura (lo de dentro de la cara), la linterna de arriba, el pretil
 * de las plataformas y de la terraza (por los lados norte, este y oeste: el
 * sur, el de la subida, queda abierto) y las barandillas del Portal.
 */
export function limiteEiffel(p: { x: number; z: number }, y: number): { nx: number; nz: number } | null {
  const h = y - SUELO_PARIS;
  let choque: { nx: number; nz: number } | null = null;
  if (h >= -1 && h < EIFFEL.tercera - 0.3) {
    const w = medioAnchoEiffel(Math.max(h, 0));
    if (h < EIFFEL.segunda) {
      const s = ladoPata(Math.max(h, 0));
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const r = { x0: sx < 0 ? -w : w - s, x1: sx < 0 ? -w + s : w, z0: sz < 0 ? -w : w - s, z1: sz < 0 ? -w + s : w };
          choque = fueraDeRectangulo(p, r) ?? choque;
        }
      }
    } else choque = fueraDeRectangulo(p, { x0: -w, x1: w, z0: -w, z1: w }) ?? choque;
  }
  // El pretil de las plataformas y de la terraza, de pie en ellas.
  const pretil = (r: Rectangulo, alto: number) => {
    if (y < alto - 0.3 || y > alto + 1.1 || !dentro(r, p.x, p.z, 1)) return;
    if (p.x < r.x0 + RADIO_CUERPO) [p.x, choque] = [r.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
    if (p.x > r.x1 - RADIO_CUERPO) [p.x, choque] = [r.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
    if (p.z > r.z1 - RADIO_CUERPO) [p.z, choque] = [r.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  };
  for (const pl of PLATAFORMAS) pretil(pl.rect, pl.y);
  pretil(TERRAZA, CIMA_PARIS);
  if (y >= CIMA_PARIS - 0.3 && y < CIMA_PARIS + LINTERNA.alto) {
    const dx = p.x - LINTERNA.x;
    const dz = p.z - LINTERNA.z;
    const d = Math.hypot(dx, dz);
    const R = LINTERNA.radio + RADIO_CUERPO;
    if (d < R) {
      const [ux, uz] = d > 1e-9 ? [dx / d, dz / d] : [0, -1];
      p.x = LINTERNA.x + ux * R;
      p.z = LINTERNA.z + uz * R;
      choque = { nx: -ux, nz: -uz };
    }
  }
  // Las barandillas y zapatas del Portal hacia Londres.
  const m = aMarcoDeLondres(p.x, p.z);
  const delPortal = barandillaPortal(m, y - SOBRE_MADRID);
  if (delPortal) {
    const v = deMarcoDeLondres(m.x, m.z);
    p.x = v.x;
    p.z = v.z;
    choque = delPortal;
  }
  return choque;
}

/** ¿Está junto a la cara de la subida (o encima, subiendo)? Ahí la cámara va detrás, mirando a la torre (+z). */
export function enCaraEiffel(x: number, z: number, y: number): boolean {
  if (y < SUELO_PARIS - 1 || y > CIMA_PARIS + 30) return false;
  const c = caraEiffel(Math.min(Math.max(y, SUELO_PARIS), CIMA_PARIS));
  return z < c.z + 3 && z > c.z - 40 && Math.abs(x) < medioAnchoEiffel(0) + 20;
}

/* ---------- En el mundo ---------- */

/** Lo que se pisa de la torre en el mundo (o −∞ fuera de París). */
export function alturaSueloEiffelMundo(e: Eiffel, x: number, z: number, techo: number): number {
  if (!enParis(x, z)) return -Infinity;
  const l = aLocalParis(x, z);
  return alturaSueloEiffel(e, l.x, l.z, techo);
}

/** El límite de la torre en el mundo. */
export const limiteEiffelMundo: Limite = (p, y) => {
  const l = aLocalParis(p.x, p.z);
  const choque = limiteEiffel(l, y);
  if (!choque) return null;
  const v = aMundoParis(l.x, l.z);
  p.x = v.x;
  p.z = v.z;
  return choque;
};

/* ---------- Fragmentos ---------- */

/** Un fragmento por tercio, flotando sobre un saliente (ids 50, 51, 52), en el marco de París. */
export function generarFragmentosEiffel(semilla: number, e: Eiffel, fragmentosPorTramo: number): { id: number; x: number; y: number; z: number }[] {
  const azar = crearAzar(derivarSemilla(semilla, 1000 + e.indice));
  const alto = e.rellano - e.base;
  const fragmentos: { id: number; x: number; y: number; z: number }[] = [];
  for (let i = 0; i < fragmentosPorTramo; i++) {
    const desde = e.base + (alto * i) / fragmentosPorTramo;
    const hasta = e.base + (alto * (i + 1)) / fragmentosPorTramo;
    const candidatos = e.salientes.filter((s) => s.y > desde + 5 && s.y < hasta && s.tipo !== 'descansillo');
    if (candidatos.length === 0) continue;
    const s = candidatos[Math.floor(azar() * candidatos.length)]!;
    fragmentos.push({ id: e.indice * 10 + i, x: s.u, y: s.y + 1.2, z: zCaraSaliente(s) - Math.min(0.8, s.fondo / 2) });
  }
  return fragmentos;
}
