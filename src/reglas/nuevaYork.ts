/*
 * NUEVA YORK, el tramo 8 (1540-1760 m), y la subida del EMPIRE STATE
 * (decisión 073; Gabi eligió: «el Empire State», «ratas, como el 2D» y «el
 * atardecer dorado»). LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Se llega por el Portal del mirador de The Shard y se sale por otro igual
 * (el de Madrid, girado de cara a la torre) en la avenida de delante del
 * Empire State, al atardecer. El suelo de Nueva York está a 1540 m, lo alto
 * de The Shard: el contador no salta.
 *
 * EL EMPIRE STATE: escalonado como el de verdad, un zócalo y cinco cuerpos,
 * cada uno más estrecho que el de abajo (los retranqueos). Se sube por su
 * FACHADA SUR, por salientes en zigzag (subidaCara.ts) con el canto amarillo
 * taxi (como los salientes del 2D), y en cada retranqueo queda una TERRAZA
 * para descansar (a 15, 55, 80, 175 y 200 m). Se acaba en el MIRADOR de la
 * planta 86 (220 m, la meta), la azotea alrededor de la torre de arriba, que
 * sigue hasta la antena. En el mirador, a un lado, el PORTAL HACIA ROMA (el
 * de Madrid, 660 m más alto).
 *
 * Nueva York está lejos de todo lo demás (CENTRO_NUEVA_YORK). Marco propio
 * con el origen en el medio de la torre: X de lado, Z hacia el norte.
 */
import { CONFIG } from '../config.ts';
import { crearAzar, derivarSemilla, type Azar } from './azar.ts';
import { SUELO_NUEVA_YORK, aLocalNuevaYork, aMundoNuevaYork, enNuevaYork } from './nuevaYorkMarco.ts';
import type { Limite } from './ladera.ts';
import { CIMA_PUERTA, PORTAL, RAMPA, alturaRampaPortal, barandillaPortal } from './puerta.ts';
import { trozoEnCara, type SalienteCara } from './subidaCara.ts';
import { fueraDeRectangulo, type Rectangulo } from './valencia.ts';
import { cajaDeEsquinas, colocar, fueraDeObstaculos, sueloObstaculos, type Caja, type Obstaculos, type Poste } from './obstaculos.ts';

/** El tramo de Nueva York es el octavo (índice 7). */
export const INDICE_NUEVA_YORK = 7;
// Dónde está Nueva York (su centro, su suelo y su marco): en nuevaYorkMarco.ts, sin dependencias.
export { CENTRO_NUEVA_YORK, SUELO_NUEVA_YORK, aLocalNuevaYork, aMundoNuevaYork, enNuevaYork } from './nuevaYorkMarco.ts';

const RADIO_CUERPO = CONFIG.escalador.radio;

/* ---------- La forma del Empire State ---------- */

/** Un cuerpo de la torre: hasta qué altura llega (m sobre el suelo), su medio ancho (x) y sus fachadas sur y norte (z). */
export interface CuerpoEmpire {
  hasta: number;
  mx: number;
  zs: number;
  zn: number;
}

/**
 * Los cuerpos, de abajo arriba: el zócalo, los tres retranqueos de abajo, el
 * fuste (la parte larga), dos retranqueos más hasta la planta 86 (cuya
 * azotea es el mirador) y la torre de arriba. Encima, la antena. Las
 * medidas de verdad, a escala para que el mirador quede a 150 m (decisión 097).
 */
const CUERPOS: readonly CuerpoEmpire[] = [
  { hasta: 10, mx: 44, zs: -30, zn: 26 },
  { hasta: 37, mx: 34, zs: -25, zn: 22 },
  { hasta: 55, mx: 30, zs: -21, zn: 19 },
  { hasta: 119, mx: 26, zs: -17, zn: 17 },
  { hasta: 136, mx: 22, zs: -13.5, zn: 14 },
  { hasta: 150, mx: 20, zs: -10, zn: 12 },
  { hasta: 175, mx: 7, zs: -4, zn: 4 },
];
export const EMPIRE = { cuerpos: CUERPOS, mirador: 150, antena: { hasta: 205, radio: 1.2 } } as const;

export const BASE_NUEVA_YORK = SUELO_NUEVA_YORK;
export const CIMA_NUEVA_YORK = SUELO_NUEVA_YORK + EMPIRE.mirador;

/** El cuerpo de la torre a `h` m del suelo (por debajo del suelo, el zócalo; por encima de todo, la torre de arriba). */
export function cuerpoEmpire(h: number): CuerpoEmpire {
  return CUERPOS.find((c) => h < c.hasta) ?? TORRE_ARRIBA;
}

/** La fachada sur a la altura `y` (m del juego): su z y de dónde a dónde llega en x. Justo en una terraza, la del cuerpo de encima. */
export function caraEmpire(y: number): { z: number; x0: number; x1: number } {
  const c = cuerpoEmpire(y - SUELO_NUEVA_YORK);
  return { z: c.zs, x0: -c.mx, x1: c.mx };
}

/** Por dónde va el medio del zigzag (el centro de la fachada) y cuánto se aparta. */
export function centroZigzagEmpire(y: number): { u: number; ancho: number } {
  return { u: 0, ancho: Math.min(cuerpoEmpire(y - SUELO_NUEVA_YORK).mx - 4.5, 7) };
}

/* ---------- Las terrazas y el mirador ---------- */

export interface Terraza {
  /** Altura (m del juego). */
  y: number;
  /** La franja de delante de la fachada de encima: entre la fachada de abajo y la de encima, de lado a lado. */
  franja: Rectangulo;
}

/** Las terrazas de los retranqueos (las azoteas de los cuerpos de abajo, antes del mirador): 15, 55, 80, 175 y 200 m. */
export const TERRAZAS: readonly Terraza[] = CUERPOS.slice(0, 5).map((c, i) => {
  const encima = CUERPOS[i + 1]!;
  return { y: SUELO_NUEVA_YORK + c.hasta, franja: { x0: -c.mx, x1: c.mx, z0: c.zs, z1: encima.zs } };
});

/** El medio (z) de la franja que queda delante de la fachada de encima, en una terraza o en el mirador (a la altura `y`). */
export function puntoEnTerraza(y: number): number {
  return (caraEmpire(y - 1).z + caraEmpire(y).z) / 2;
}

/** El cuerpo de la planta 86 (su azotea es el mirador) y la torre de arriba. */
const PLANTA_86 = CUERPOS[5]!;
const TORRE_ARRIBA = CUERPOS[6]!;

/**
 * El Portal hacia Roma, en el mirador: a un lado (+x) de la torre de arriba,
 * con la rampa de sur a norte (como en Madrid), que empieza 6 m dentro desde
 * el borde de la subida.
 */
export const PORTAL_ROMA = { x: 13.5, z: PLANTA_86.zs + 6 + PORTAL.rampa.largo + PORTAL.grueso / 2 } as const;

/** El mirador de la planta 86: toda la azotea de su cuerpo (la torre de arriba, en medio, no se atraviesa). */
export const MIRADOR_NUEVA_YORK: Rectangulo = { x0: -PLANTA_86.mx, x1: PLANTA_86.mx, z0: PLANTA_86.zs, z1: PLANTA_86.zn };

/** Lo que se sube el mirador respecto a la azotea de Madrid (para usar las reglas de su Portal). */
const MIRADOR_SOBRE_MADRID = CIMA_NUEVA_YORK - CIMA_PUERTA;

function dentro(r: Rectangulo, x: number, z: number, margen = 0): boolean {
  return x >= r.x0 - margen && x <= r.x1 + margen && z >= r.z0 - margen && z <= r.z1 + margen;
}

/** Del marco de Nueva York (en el mirador) al del Portal de Madrid: solo se desplaza. */
export function aMarcoDeRoma(x: number, z: number): { x: number; z: number } {
  return { x: x - PORTAL_ROMA.x + PORTAL.x, z: z - PORTAL_ROMA.z + PORTAL.z };
}
function deMarcoDeRoma(x: number, z: number): { x: number; z: number } {
  return { x: x + PORTAL_ROMA.x - PORTAL.x, z: z + PORTAL_ROMA.z - PORTAL.z };
}

/** Lo alto de la rampa o la pasarela del Portal hacia Roma en (x, z) (o −∞). */
export function alturaRampaRoma(x: number, z: number): number {
  const m = aMarcoDeRoma(x, z);
  return alturaRampaPortal(m.x, m.z) + MIRADOR_SOBRE_MADRID;
}

/* ---------- El Portal de llegada (en la avenida) ---------- */

/** El Portal de llegada: el de Madrid, en la avenida de delante de la torre y girado media vuelta, de cara a ella. */
export const PORTAL_LLEGADA_NUEVA_YORK = { x: 0, z: -125 } as const;
const LLEGADA_SOBRE_MADRID = SUELO_NUEVA_YORK - CIMA_PUERTA;

/** De Nueva York (marco local) al marco del Portal de Madrid: media vuelta alrededor del anillo. */
function aMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL.x - (x - PORTAL_LLEGADA_NUEVA_YORK.x), z: PORTAL.z - (z - PORTAL_LLEGADA_NUEVA_YORK.z) };
}
function deMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL_LLEGADA_NUEVA_YORK.x - (x - PORTAL.x), z: PORTAL_LLEGADA_NUEVA_YORK.z - (z - PORTAL.z) };
}

/** Dónde se aparece al llegar: al pie de la rampa del Portal de llegada, mirando a la torre (+z), con el Portal a la espalda. */
export function llegadaPortalNuevaYork(): { x: number; y: number; z: number; orientacion: number } {
  const p = deMarcoDeLlegada(PORTAL.x, RAMPA.z0 - 1.5);
  return { x: p.x, y: SUELO_NUEVA_YORK, z: p.z, orientacion: 0 };
}

/* ---------- Lo que hay por la avenida (decisión 083): se dibuja aquí mismo y choca ---------- */

/** Los taxis amarillos: [x, z, giro]; aparcados a lo largo de la acera de la torre y por la avenida. */
export const TAXIS_NUEVA_YORK: readonly (readonly [number, number, number])[] = [[-40, -42, 0], [-28, -42, 0], [32, -42, 0], [-95, -150, 0], [80, -175, 0], [-60, -205, 0], [110, -120, Math.PI / 2], [-120, -90, Math.PI / 2]];
/** Un taxi en el marco del coche: la carrocería (con las ruedas) y la cabina (se puede subir encima). */
const PIEZAS_TAXI: readonly Caja[] = [cajaDeEsquinas(-2.3, 2.3, -0.95, 0.95, 1.2, { pisable: true }), cajaDeEsquinas(-1.2, 1.1, -0.85, 0.85, 1.85, { pisable: true })];
/** El toro de Wall Street: junto al Portal de llegada, embistiendo hacia la avenida, sobre su peana. */
export const TORO_NUEVA_YORK = { x: 13, z: PORTAL_LLEGADA_NUEVA_YORK.z + 24, giro: Math.PI * 0.85, escala: 1.25 } as const;
export const PEANA_TORO = { x0: 9, x1: 17, z0: PORTAL_LLEGADA_NUEVA_YORK.z + 21, z1: PORTAL_LLEGADA_NUEVA_YORK.z + 27, alto: 0.25 } as const;
/**
 * El cuerpo del toro por secciones (decisión 089; Gabi: «que no parezca una
 * hormiga roja»), en el marco del toro sin escalar (+x hacia delante, la
 * altura desde sus pezuñas): en cada `x`, una elipse con su centro (`y`), su
 * medio alto y su medio ancho. De la grupa al cuello: la grupa, la cintura,
 * el lomo abultado en los hombros y el cuello que baja hacia la cabeza
 * agachada. El dibujo lo suaviza con `seccionToro` y las reglas sacan de ahí
 * lo alto del lomo: se ve y se pisa lo mismo.
 */
export const SECCIONES_TORO: readonly { x: number; y: number; alto: number; ancho: number }[] = [
  { x: -2.8, y: 2.0, alto: 0.12, ancho: 0.12 },
  { x: -2.6, y: 2.0, alto: 0.62, ancho: 0.58 },
  { x: -2.15, y: 1.95, alto: 0.84, ancho: 0.82 },
  { x: -1.2, y: 1.83, alto: 0.88, ancho: 0.84 },
  { x: -0.2, y: 1.95, alto: 0.98, ancho: 0.92 },
  { x: 0.75, y: 2.17, alto: 1.1, ancho: 1.02 },
  { x: 1.55, y: 2.0, alto: 0.95, ancho: 0.9 },
  { x: 2.15, y: 1.6, alto: 0.72, ancho: 0.66 },
  { x: 2.6, y: 1.25, alto: 0.52, ancho: 0.5 },
];
/** La sección del cuerpo en `x` (suavizada entre las de la lista; fuera de ella, nada). */
export function seccionToro(x: number): { y: number; alto: number; ancho: number } | null {
  const S = SECCIONES_TORO;
  if (x < S[0]!.x - 1e-9 || x > S[S.length - 1]!.x + 1e-9) return null;
  x = Math.min(Math.max(x, S[0]!.x), S[S.length - 1]!.x);
  let i = 0;
  while (i < S.length - 2 && x > S[i + 1]!.x) i++;
  const a = S[i]!;
  const b = S[i + 1]!;
  const t = (1 - Math.cos((Math.PI * (x - a.x)) / (b.x - a.x))) / 2;
  return { y: a.y + (b.y - a.y) * t, alto: a.alto + (b.alto - a.alto) * t, ancho: a.ancho + (b.ancho - a.ancho) * t };
}
/** La cabeza agachada (marco del toro): de dónde a dónde llega en x, su medio ancho y lo alto de su testuz (los cuernos, finos, no se pisan). */
export const CABEZA_TORO = { x0: 2.45, x1: 3.8, ancho: 0.5, alto: 1.7 } as const;
/**
 * El toro para las reglas: el cuerpo en trozos (cada uno, tan alto como lo
 * más alto del lomo en su trozo) y la cabeza. Todo se pisa: de un salto a la
 * cabeza, al cuello, al lomo y la grupa (andando, de un trozo al de al lado).
 */
const PIEZAS_TORO: readonly Caja[] = (() => {
  const trozos: [number, number][] = [[-2.8, -1.6], [-1.6, -0.5], [-0.5, 0.3], [0.3, 1.2], [1.2, 1.9], [1.9, CABEZA_TORO.x0]];
  const piezas = trozos.map(([x0, x1]) => {
    let arriba = 0;
    let ancho = 0;
    for (let k = 0; k <= 20; k++) {
      const s = seccionToro(x0 + ((x1 - x0) * k) / 20);
      if (s) [arriba, ancho] = [Math.max(arriba, s.y + s.alto), Math.max(ancho, s.ancho)];
    }
    return cajaDeEsquinas(x0, x1, -ancho, ancho, arriba, { pisable: true });
  });
  const C = CABEZA_TORO;
  return [...piezas, cajaDeEsquinas(C.x0, C.x1, -C.ancho, C.ancho, C.alto, { pisable: true })];
})();
/** El carrito de perritos (su centro) y el autobús escolar (el centro de su caja grande). */
export const CARRITO_NUEVA_YORK = { x: -24, z: -44 } as const;
export const AUTOBUS_NUEVA_YORK = { x: 70, z: -47 } as const;
/** Los semáforos (en las esquinas de los pasos de cebra), las bocas de incendio y las farolas de la acera. */
export const SEMAFOROS_NUEVA_YORK: readonly (readonly [number, number])[] = [-76, 76].flatMap((x) => [-48, -230].map((z) => [x, z] as const));
export const BOCAS_NUEVA_YORK: readonly (readonly [number, number])[] = [[-50, -40], [50, -40], [-90, -40], [90, -40]];
export const FAROLAS_NUEVA_YORK: readonly (readonly [number, number])[] = Array.from({ length: 11 }, (_, i) => -140 + i * 28).filter((x) => Math.abs(x) >= 10).map((x) => [x, -40] as const);

/** Escala una pieza `k` veces y la sube `encima` m (el toro está de pie sobre su peana). */
function escalarCaja(c: Caja, k: number, encima = 0): Caja {
  return { ...c, x: c.x * k, z: c.z * k, mx: c.mx * k, mz: c.mz * k, y1: c.y1 * k + encima };
}

/** Todo lo que choca por la avenida (en el marco de Nueva York, con las alturas sobre la avenida). */
export const OBSTACULOS_NUEVA_YORK: Obstaculos = (() => {
  const C = CARRITO_NUEVA_YORK;
  const B = AUTOBUS_NUEVA_YORK;
  const T = TORO_NUEVA_YORK;
  const P = PEANA_TORO;
  const cajas: Caja[] = [
    ...TAXIS_NUEVA_YORK.flatMap(([x, z, giro]) => PIEZAS_TAXI.map((c) => colocar(c, x, z, giro))),
    cajaDeEsquinas(P.x0, P.x1, P.z0, P.z1, P.alto, { pisable: true }),
    ...PIEZAS_TORO.map((c) => colocar(escalarCaja(c, T.escala, P.alto), T.x, T.z, T.giro)),
    cajaDeEsquinas(C.x - 1.1, C.x + 1.1, C.z - 0.65, C.z + 0.75, 1.45, { pisable: true }),
    cajaDeEsquinas(B.x - 5.75, B.x + 4.2, B.z - 1.28, B.z + 1.28, 3.2, { pisable: true }),
    cajaDeEsquinas(B.x + 4.2, B.x + 6.15, B.z - 1.2, B.z + 1.2, 1.9, { pisable: true }),
  ];
  const postes: Poste[] = [
    { x: C.x, z: C.z, r: 0.05, y0: 1.45, y1: 3.6 }, // el palo de la sombrilla
    ...SEMAFOROS_NUEVA_YORK.map(([x, z]) => ({ x, z, r: 0.15, y1: 5.2 })),
    ...BOCAS_NUEVA_YORK.map(([x, z]) => ({ x, z, r: 0.24, y1: 0.9 })),
    ...FAROLAS_NUEVA_YORK.map(([x, z]) => ({ x, z, r: 0.14, y1: 6.5 })),
  ];
  return { cajas, postes };
})();

/** Hasta dónde se puede andar (m): la avenida de delante de la torre y alrededor de ella. */
export const BORDES_NUEVA_YORK: Rectangulo = { x0: -110, x1: 110, z0: -235, z1: 70 };

/* ---------- La subida ---------- */

export type SalienteEmpire = SalienteCara;

export interface Empire {
  indice: number;
  base: number;
  /** El mirador de arriba (m): el «rellano» de este tramo. */
  rellano: number;
  salientes: SalienteEmpire[];
}

/** La fachada (z) a la altura de un saliente: sale hacia −z desde ahí. */
export function zCaraSalienteEmpire(s: SalienteEmpire): number {
  return caraEmpire(s.y).z;
}

/** La subida de la torre para una semilla (la misma para todos los de una sala): un trozo entre cada dos terrazas. */
export function generarEmpire(semilla: number): Empire {
  const azar: Azar = crearAzar(derivarSemilla(semilla, INDICE_NUEVA_YORK));
  const paradas = [BASE_NUEVA_YORK, ...TERRAZAS.map((t) => t.y), CIMA_NUEVA_YORK];
  const salientes: SalienteEmpire[] = [];
  for (let i = 0; i < paradas.length - 1; i++) salientes.push(...trozoEnCara(azar, paradas[i]!, paradas[i + 1]!, caraEmpire, centroZigzagEmpire));
  return { indice: INDICE_NUEVA_YORK, base: BASE_NUEVA_YORK, rellano: CIMA_NUEVA_YORK, salientes };
}

/** ¿(x, z) cae encima del saliente? (marco de Nueva York) */
export function sobreSalienteEmpire(s: SalienteEmpire, x: number, z: number, margen = 0): boolean {
  const zc = zCaraSalienteEmpire(s);
  return Math.abs(x - s.u) <= s.ancho / 2 + margen && z <= zc + margen && z >= zc - s.fondo - margen;
}

/**
 * Lo más alto que se pisa debajo de (x, z) sin pasar de `techo` (marco de
 * Nueva York): la avenida, la rampa del Portal de llegada, las azoteas de los
 * cuerpos (las terrazas y el mirador), los salientes y la rampa del Portal
 * hacia Roma. Todo lo de la torre se atraviesa desde abajo.
 */
export function alturaSueloNuevaYorkLocal(t: Empire, x: number, z: number, techo: number): number {
  let mejor = techo >= SUELO_NUEVA_YORK ? SUELO_NUEVA_YORK : -Infinity;
  // Encima de un taxi, del autobús, del carrito o del toro (decisión 083).
  mejor = Math.max(mejor, SUELO_NUEVA_YORK + sueloObstaculos(OBSTACULOS_NUEVA_YORK, x, z, techo - SUELO_NUEVA_YORK));
  const ml = aMarcoDeLlegada(x, z);
  const rampaLlegada = alturaRampaPortal(ml.x, ml.z) + LLEGADA_SOBRE_MADRID;
  if (rampaLlegada <= techo && rampaLlegada > mejor) mejor = rampaLlegada;
  // Las azoteas de los cuerpos (la torre de arriba y la antena no se pisan: se acaba en el mirador).
  for (const c of CUERPOS) {
    const y = SUELO_NUEVA_YORK + c.hasta;
    if (c === TORRE_ARRIBA || y > techo || y <= mejor) continue;
    if (dentro({ x0: -c.mx, x1: c.mx, z0: c.zs, z1: c.zn }, x, z)) mejor = y;
  }
  if (CIMA_NUEVA_YORK <= techo && dentro(MIRADOR_NUEVA_YORK, x, z)) {
    const rampa = alturaRampaRoma(x, z);
    if (rampa <= techo && rampa > mejor) mejor = rampa;
  }
  for (const s of t.salientes) if (s.y <= techo && s.y > mejor && sobreSalienteEmpire(s, x, z)) mejor = s.y;
  return mejor;
}

/**
 * Por dónde no se pasa (marco de Nueva York): el cuerpo de la torre a cada
 * altura (también la torre de arriba y la antena, por encima del mirador), el
 * pretil del mirador (norte, este y oeste: el sur, el de la subida, queda
 * abierto; las terrazas no tienen), las barandillas de los dos Portales y los
 * bordes de la avenida.
 */
export function limiteNuevaYorkLocal(p: { x: number; z: number }, y: number, salidaAbierta = false): { nx: number; nz: number } | null {
  const h = y - SUELO_NUEVA_YORK;
  let choque: { nx: number; nz: number } | null = null;
  if (h >= -1 && h < TORRE_ARRIBA.hasta) {
    const c = cuerpoEmpire(Math.max(h, 0));
    choque = fueraDeRectangulo(p, { x0: -c.mx, x1: c.mx, z0: c.zs, z1: c.zn }) ?? choque;
  } else if (h >= TORRE_ARRIBA.hasta && h < EMPIRE.antena.hasta) {
    const r = EMPIRE.antena.radio;
    choque = fueraDeRectangulo(p, { x0: -r, x1: r, z0: -r, z1: r }) ?? choque;
  }
  // Los taxis, el autobús, el carrito, el toro, los semáforos, las bocas de incendio y las farolas (decisión 083).
  if (h < 8) choque = fueraDeObstaculos(OBSTACULOS_NUEVA_YORK, p, h) ?? choque;
  // El pretil del mirador (por los lados y por detrás).
  const M = MIRADOR_NUEVA_YORK;
  if (y >= CIMA_NUEVA_YORK - 0.3 && y <= CIMA_NUEVA_YORK + 1.1 && dentro(M, p.x, p.z, 1)) {
    if (p.x < M.x0 + RADIO_CUERPO) [p.x, choque] = [M.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
    if (p.x > M.x1 - RADIO_CUERPO) [p.x, choque] = [M.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
    if (p.z > M.z1 - RADIO_CUERPO) [p.z, choque] = [M.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  }
  // Las barandillas y zapatas de los dos Portales.
  const portales: [(x: number, z: number) => { x: number; z: number }, (x: number, z: number) => { x: number; z: number }, number, number][] = [
    [aMarcoDeRoma, deMarcoDeRoma, MIRADOR_SOBRE_MADRID, 1],
    [aMarcoDeLlegada, deMarcoDeLlegada, LLEGADA_SOBRE_MADRID, -1],
  ];
  for (const [ida, vuelta, sobre, signo] of portales) {
    const m = ida(p.x, p.z);
    // El ojo del Portal de salida, solo abierto se pasa; el de llegada queda cerrado (decisión 089).
    const c = barandillaPortal(m, y - sobre, !(signo === 1 && salidaAbierta));
    if (!c) continue;
    const v = vuelta(m.x, m.z);
    p.x = v.x;
    p.z = v.z;
    // La media vuelta (el de llegada) también gira hacia dónde queda.
    choque = { nx: signo * c.nx, nz: signo * c.nz };
  }
  const b = BORDES_NUEVA_YORK;
  if (p.x < b.x0 + RADIO_CUERPO) [p.x, choque] = [b.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
  if (p.x > b.x1 - RADIO_CUERPO) [p.x, choque] = [b.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
  if (p.z < b.z0 + RADIO_CUERPO) [p.z, choque] = [b.z0 + RADIO_CUERPO, { nx: 0, nz: -1 }];
  if (p.z > b.z1 - RADIO_CUERPO) [p.z, choque] = [b.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  return choque;
}

/* ---------- En el mundo ---------- */

/** Lo que se pisa en Nueva York (o −∞ fuera). */
export function alturaSueloNuevaYork(t: Empire, x: number, z: number, techo: number): number {
  if (!enNuevaYork(x, z)) return -Infinity;
  const l = aLocalNuevaYork(x, z);
  return alturaSueloNuevaYorkLocal(t, l.x, l.z, techo);
}

/** El límite de Nueva York en el mundo. */
export const limiteNuevaYork: Limite = (p, y, abiertos) => {
  const l = aLocalNuevaYork(p.x, p.z);
  const choque = limiteNuevaYorkLocal(l, y, abiertos?.nuevaYork);
  if (!choque) return null;
  const v = aMundoNuevaYork(l.x, l.z);
  p.x = v.x;
  p.z = v.z;
  return choque;
};

/* ---------- Fragmentos ---------- */

/** Un fragmento por tercio, flotando sobre un saliente (ids 70, 71, 72), en el marco de Nueva York. */
export function generarFragmentosEmpire(semilla: number, t: Empire, fragmentosPorTramo: number): { id: number; x: number; y: number; z: number }[] {
  const azar = crearAzar(derivarSemilla(semilla, 1000 + t.indice));
  const alto = t.rellano - t.base;
  const fragmentos: { id: number; x: number; y: number; z: number }[] = [];
  for (let i = 0; i < fragmentosPorTramo; i++) {
    const desde = t.base + (alto * i) / fragmentosPorTramo;
    const hasta = t.base + (alto * (i + 1)) / fragmentosPorTramo;
    const candidatos = t.salientes.filter((s) => s.y > desde + 5 && s.y < hasta && s.tipo !== 'descansillo');
    if (candidatos.length === 0) continue;
    const s = candidatos[Math.floor(azar() * candidatos.length)]!;
    fragmentos.push({ id: t.indice * 10 + i, x: s.u, y: s.y + 1.2, z: zCaraSalienteEmpire(s) - Math.min(0.8, s.fondo / 2) });
  }
  return fragmentos;
}
