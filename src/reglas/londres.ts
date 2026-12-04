/*
 * LONDRES, el tramo 7 (1320-1540 m), y la subida de THE SHARD (decisión 065;
 * Gabi eligió: «The Shard», «los cuervos de la Torre» y «lluvia, con un
 * Portal a Nueva York arriba»). LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Se llega por el Portal de la terraza de la Torre Eiffel y se sale por otro
 * igual (el de Madrid, girado de cara a la torre) en la plaza de delante de
 * The Shard, bajo la llovizna. El suelo de Londres está a 1320 m, lo alto de
 * la Torre Eiffel: el contador no salta.
 *
 * THE SHARD: una pirámide de cristal (aquí de 64 m de lado abajo y la punta
 * a 300 m) que se estrecha al subir. Se sube por su CARA SUR, que se mete
 * hacia dentro, por salientes de acero en zigzag (como la Torre Eiffel:
 * subidaCara.ts), en tres trozos separados por dos BALCONES (a 75 y 150 m) y
 * se acaba en el MIRADOR de cristal de 220 m (la meta del tramo), que vuela
 * alrededor de la aguja. En el mirador, a un lado de la aguja, el PORTAL
 * HACIA NUEVA YORK (el de Madrid, 440 m más alto).
 *
 * Londres está lejos de todo lo demás (CENTRO_LONDRES). Marco propio con el
 * origen en el medio de la torre: X de lado, Z hacia el norte (el Támesis).
 */
import { CONFIG } from '../config.ts';
import { crearAzar, derivarSemilla, type Azar } from './azar.ts';
import { SUELO_LONDRES, aLocalLondres, aMundoLondres, enLondres } from './londresMarco.ts';
import type { Limite } from './ladera.ts';
import { CIMA_PUERTA, PORTAL, RAMPA, alturaRampaPortal, barandillaPortal } from './puerta.ts';
import { trozoEnCara, type SalienteCara } from './subidaCara.ts';
import { paradaEnPlanta, type Losa } from './techos.ts';
import { fueraDeRectangulo, type Rectangulo } from './valencia.ts';
import { cajaDeEsquinas, fueraDeObstaculos, sueloObstaculos, type Obstaculos } from './obstaculos.ts';

/** El tramo de Londres es el séptimo (índice 6). */
export const INDICE_LONDRES = 6;
// Dónde está Londres (su centro, su suelo y su marco): en londresMarco.ts, sin dependencias.
export { CENTRO_LONDRES, SUELO_LONDRES, aLocalLondres, aMundoLondres, enLondres } from './londresMarco.ts';

const RADIO_CUERPO = CONFIG.escalador.radio;

/* ---------- La forma de The Shard ---------- */

/** La torre (m sobre el suelo de Londres): el medio lado abajo, los balcones, el mirador (la meta) y la punta. */
export const SHARD = { base: 32, balcones: [51, 102], mirador: 150, punta: 205 } as const;
/**
 * Hasta dónde llega el cristal de la torre (m sobre el suelo); encima, las
 * astillas de la punta. Tiene que quedar POR DEBAJO de la punta: más arriba,
 * `medioAnchoShard` ya no estrecha, y el cristal dibujado (de abajo a aquí,
 * en línea recta) quedaba varios metros por delante de la cara que se pisa.
 * Pasó al bajar la torre a 150 m (decisión 097: el cristal seguía a 268 m) y
 * los salientes se veían cortos, con el escalador y los cuervos metidos en el
 * cristal (decisión 100).
 */
export const CRISTAL_SHARD = Math.round(SHARD.punta * 0.89);
export const BASE_LONDRES = SUELO_LONDRES;
export const CIMA_LONDRES = SUELO_LONDRES + SHARD.mirador;

/** Medio lado de la pirámide (m) a `h` m del suelo: 32 abajo, 10 en el mirador y 2 en la punta. */
export function medioAnchoShard(h: number): number {
  return SHARD.base - ((SHARD.base - 2) * Math.min(Math.max(h, 0), SHARD.punta)) / SHARD.punta;
}

/** La cara sur a la altura `y` (m del juego): su z (se mete al subir) y de dónde a dónde llega en x. */
export function caraShard(y: number): { z: number; x0: number; x1: number } {
  const w = medioAnchoShard(y - SUELO_LONDRES);
  return { z: -w, x0: -w, x1: w };
}

/** Por dónde va el medio del zigzag (el centro de la cara) y cuánto se aparta. */
export function centroZigzagShard(y: number): { u: number; ancho: number } {
  return { u: 0, ancho: Math.min(medioAnchoShard(y - SUELO_LONDRES) - 4.5, 7) };
}

/* ---------- Los balcones y el mirador ---------- */

/** Lo que sobresalen los balcones por delante de la cara (m) y lo que sobresale el mirador. */
export const SOBRE_LA_CARA = 2.5;
export const SOBRE_EL_MIRADOR = 4;

export interface Balcon {
  y: number;
  rect: Rectangulo;
}

/** Los dos balcones de en medio (a 51 y 102 m; decisión 097): una franja delante de la cara sur, de lado a lado. */
export const BALCONES: readonly Balcon[] = SHARD.balcones.map((h) => {
  const w = medioAnchoShard(h);
  return { y: SUELO_LONDRES + h, rect: { x0: -w - 1, x1: w + 1, z0: -w - SOBRE_LA_CARA, z1: -w } };
});

/**
 * El Portal hacia Nueva York, en el mirador: a un lado (+x) de la aguja, con
 * la rampa de sur a norte (como en Madrid), que empieza 6 m dentro desde el
 * borde de la subida.
 */
export const PORTAL_NUEVA_YORK = (() => {
  const borde = -medioAnchoShard(SHARD.mirador) - SOBRE_EL_MIRADOR;
  return { x: 17, z: borde + 6 + PORTAL.rampa.largo + PORTAL.grueso / 2 };
})();

/** El mirador de 150 m (decisión 097): vuela alrededor de la aguja, 4 m por delante de la cara y, hacia +x, hasta detrás del Portal. */
export const MIRADOR: Rectangulo = (() => {
  const w = medioAnchoShard(SHARD.mirador);
  return { x0: -w - 4, x1: PORTAL_NUEVA_YORK.x + 7, z0: -w - SOBRE_EL_MIRADOR, z1: PORTAL_NUEVA_YORK.z + PORTAL.grueso / 2 + PORTAL.pasarela.detras + 1.5 };
})();

/** Lo que se sube el mirador respecto a la azotea de Madrid (para usar las reglas de su Portal). */
const MIRADOR_SOBRE_MADRID = CIMA_LONDRES - CIMA_PUERTA;

function dentro(r: Rectangulo, x: number, z: number, margen = 0): boolean {
  return x >= r.x0 - margen && x <= r.x1 + margen && z >= r.z0 - margen && z <= r.z1 + margen;
}

/** Del marco de Londres (en el mirador) al del Portal de Madrid: solo se desplaza. */
export function aMarcoDeNuevaYork(x: number, z: number): { x: number; z: number } {
  return { x: x - PORTAL_NUEVA_YORK.x + PORTAL.x, z: z - PORTAL_NUEVA_YORK.z + PORTAL.z };
}
function deMarcoDeNuevaYork(x: number, z: number): { x: number; z: number } {
  return { x: x + PORTAL_NUEVA_YORK.x - PORTAL.x, z: z + PORTAL_NUEVA_YORK.z - PORTAL.z };
}

/** Lo alto de la rampa o la pasarela del Portal hacia Nueva York en (x, z) (o −∞). */
export function alturaRampaNuevaYork(x: number, z: number): number {
  const m = aMarcoDeNuevaYork(x, z);
  return alturaRampaPortal(m.x, m.z) + MIRADOR_SOBRE_MADRID;
}

/* ---------- El Portal de llegada (en la plaza) ---------- */

/** El Portal de llegada: el de Madrid, en la plaza de delante de la torre y girado media vuelta, de cara a ella. */
export const PORTAL_LLEGADA_LONDRES = { x: 0, z: -120 } as const;
const LLEGADA_SOBRE_MADRID = SUELO_LONDRES - CIMA_PUERTA;

/** De Londres (marco local) al marco del Portal de Madrid: media vuelta alrededor del anillo. */
function aMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL.x - (x - PORTAL_LLEGADA_LONDRES.x), z: PORTAL.z - (z - PORTAL_LLEGADA_LONDRES.z) };
}
function deMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL_LLEGADA_LONDRES.x - (x - PORTAL.x), z: PORTAL_LLEGADA_LONDRES.z - (z - PORTAL.z) };
}

/** Dónde se aparece al llegar: al pie de la rampa del Portal, mirando a la torre (+z), con el Portal a la espalda. */
export function llegadaPortalLondres(): { x: number; y: number; z: number; orientacion: number } {
  const p = deMarcoDeLlegada(PORTAL.x, RAMPA.z0 - 1.5);
  return { x: p.x, y: SUELO_LONDRES, z: p.z, orientacion: 0 };
}

/** Hasta dónde se puede andar (m): la plaza de delante de la torre y alrededor de ella. */
export const BORDES_LONDRES: Rectangulo = { x0: -110, x1: 110, z0: -230, z1: 70 };

/* ---------- Lo que hay por la plaza (decisión 083): se dibuja aquí mismo y choca ---------- */

/** Las cabinas rojas: a los lados del Portal de llegada y, en fila de tres, a cada lado de la plaza. */
export const CABINAS_LONDRES: readonly (readonly [number, number])[] = [
  [-14, PORTAL_LLEGADA_LONDRES.z - 8],
  [14, PORTAL_LLEGADA_LONDRES.z - 8],
  ...[-34, 34].flatMap((x) => [-1.4, 0, 1.4].map((dx) => [x + dx, -70] as const)),
];
/** Los buzones rojos. */
export const BUZONES_LONDRES: readonly (readonly [number, number])[] = [[-24, -150], [24, -150], [-50, -40], [50, -40]];
/** El autobús de dos pisos (parado en el lado oeste, a lo largo de z) y el taxi negro, detrás. */
export const AUTOBUS_LONDRES = { x: BORDES_LONDRES.x0 - 12, z: -60 } as const;
export const TAXI_LONDRES = { x: AUTOBUS_LONDRES.x, z: AUTOBUS_LONDRES.z + 12 } as const;
/** Las farolas, a los dos lados de la plaza. */
export const FAROLAS_LONDRES: readonly (readonly [number, number])[] = [-40, 40].flatMap((x) => Array.from({ length: 7 }, (_, k) => [x, -250 + k * 30] as const));

/** Todo lo que choca por la plaza (en el marco de Londres, con las alturas sobre la plaza). */
export const OBSTACULOS_LONDRES: Obstaculos = (() => {
  const B = AUTOBUS_LONDRES;
  const T = TAXI_LONDRES;
  return {
    cajas: [
      ...CABINAS_LONDRES.map(([x, z]) => cajaDeEsquinas(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 2.75, { pisable: true })),
      cajaDeEsquinas(B.x - 1.27, B.x + 1.27, B.z - 5.5, B.z + 5.5, 4.4, { pisable: true }),
      cajaDeEsquinas(T.x - 0.9, T.x + 0.9, T.z - 2.2, T.z + 2.2, 1.2, { pisable: true }),
      cajaDeEsquinas(T.x - 0.8, T.x + 0.8, T.z - 1.2, T.z + 1, 1.9, { pisable: true }),
    ],
    postes: [...BUZONES_LONDRES.map(([x, z]) => ({ x, z, r: 0.36, y1: 1.52 })), ...FAROLAS_LONDRES.map(([x, z]) => ({ x, z, r: 0.14, y1: 5 }))],
  };
})();

/* ---------- La subida ---------- */

export type SalienteShard = SalienteCara;

export interface Shard {
  indice: number;
  base: number;
  /** El mirador de arriba (m): el «rellano» de este tramo. */
  rellano: number;
  salientes: SalienteShard[];
}

/** La cara (z) a la altura de un saliente: sale hacia −z desde ahí. */
export function zCaraSalienteShard(s: SalienteShard): number {
  return caraShard(s.y).z;
}

/** Lo grueso de los balcones y del mirador (m), como se dibujan: no se atraviesan desde abajo (decisión 088). */
export const GROSOR_BALCON = 0.5;
export const GROSOR_MIRADOR = 0.8;
/** Las paradas con su grosor (decisión 088): los dos balcones y el mirador. Marco de Londres. */
export const PARADAS_LONDRES: readonly Losa[] = [...BALCONES.map((b) => paradaEnPlanta(b.rect, b.y, GROSOR_BALCON)), paradaEnPlanta(MIRADOR, CIMA_LONDRES, GROSOR_MIRADOR)];

/** La subida de la torre para una semilla (la misma para todos los de una sala): los tres trozos. */
export function generarShard(semilla: number): Shard {
  const azar: Azar = crearAzar(derivarSemilla(semilla, INDICE_LONDRES));
  const paradas = [BASE_LONDRES, ...BALCONES.map((b) => b.y), CIMA_LONDRES];
  const salientes: SalienteShard[] = [];
  const borde = (y: number) => {
    const p = PARADAS_LONDRES.find((q) => Math.abs(q.y - y) < 1e-6);
    return p && { borde: p.z0, grosor: p.grosor };
  };
  for (let i = 0; i < paradas.length - 1; i++) salientes.push(...trozoEnCara(azar, paradas[i]!, paradas[i + 1]!, caraShard, centroZigzagShard, borde(paradas[i + 1]!)));
  return { indice: INDICE_LONDRES, base: BASE_LONDRES, rellano: CIMA_LONDRES, salientes };
}

/** ¿(x, z) cae encima del saliente? (marco de Londres) */
export function sobreSalienteShard(s: SalienteShard, x: number, z: number, margen = 0): boolean {
  const zc = zCaraSalienteShard(s);
  return Math.abs(x - s.u) <= s.ancho / 2 + margen && z <= zc + margen && z >= zc - s.fondo - margen;
}

/**
 * Lo más alto que se pisa debajo de (x, z) sin pasar de `techo` (marco de
 * Londres): la plaza, la rampa del Portal de llegada, los salientes, los
 * balcones, el mirador y la rampa del Portal hacia Nueva York. Todo lo de la
 * torre se atraviesa desde abajo.
 */
export function alturaSueloLondresLocal(t: Shard, x: number, z: number, techo: number): number {
  let mejor = techo >= SUELO_LONDRES ? SUELO_LONDRES : -Infinity;
  // Encima de una cabina, del autobús o del taxi (decisión 083).
  mejor = Math.max(mejor, SUELO_LONDRES + sueloObstaculos(OBSTACULOS_LONDRES, x, z, techo - SUELO_LONDRES));
  const ml = aMarcoDeLlegada(x, z);
  const rampaLlegada = alturaRampaPortal(ml.x, ml.z) + LLEGADA_SOBRE_MADRID;
  if (rampaLlegada <= techo && rampaLlegada > mejor) mejor = rampaLlegada;
  for (const b of BALCONES) if (b.y <= techo && b.y > mejor && dentro(b.rect, x, z)) mejor = b.y;
  if (CIMA_LONDRES <= techo && dentro(MIRADOR, x, z)) {
    mejor = Math.max(mejor, CIMA_LONDRES);
    const rampa = alturaRampaNuevaYork(x, z);
    if (rampa <= techo && rampa > mejor) mejor = rampa;
  }
  for (const s of t.salientes) if (s.y <= techo && s.y > mejor && sobreSalienteShard(s, x, z)) mejor = s.y;
  return mejor;
}

/**
 * Por dónde no se pasa (marco de Londres): la pirámide de cristal a cada
 * altura (también la aguja, por encima del mirador), el pretil de los
 * balcones (por los lados) y del mirador (norte, este y oeste: el sur, el de
 * la subida, queda abierto), las barandillas de los dos Portales y los
 * bordes de la plaza.
 */
export function limiteLondresLocal(p: { x: number; z: number }, y: number, salidaAbierta = false): { nx: number; nz: number } | null {
  const h = y - SUELO_LONDRES;
  let choque: { nx: number; nz: number } | null = null;
  if (h >= -1 && h < SHARD.punta) {
    const w = medioAnchoShard(Math.max(h, 0));
    choque = fueraDeRectangulo(p, { x0: -w, x1: w, z0: -w, z1: w }) ?? choque;
  }
  // Las cabinas, los buzones, el autobús, el taxi y las farolas (decisión 083).
  if (h < 8) choque = fueraDeObstaculos(OBSTACULOS_LONDRES, p, h) ?? choque;
  const pretil = (r: Rectangulo, alto: number, conNorte: boolean) => {
    if (y < alto - 0.3 || y > alto + 1.1 || !dentro(r, p.x, p.z, 1)) return;
    if (p.x < r.x0 + RADIO_CUERPO) [p.x, choque] = [r.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
    if (p.x > r.x1 - RADIO_CUERPO) [p.x, choque] = [r.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
    if (conNorte && p.z > r.z1 - RADIO_CUERPO) [p.z, choque] = [r.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  };
  for (const b of BALCONES) pretil(b.rect, b.y, false);
  pretil(MIRADOR, CIMA_LONDRES, true);
  // Las barandillas y zapatas de los dos Portales.
  const portales: [(x: number, z: number) => { x: number; z: number }, (x: number, z: number) => { x: number; z: number }, number, number][] = [
    [aMarcoDeNuevaYork, deMarcoDeNuevaYork, MIRADOR_SOBRE_MADRID, 1],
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
  const b = BORDES_LONDRES;
  if (p.x < b.x0 + RADIO_CUERPO) [p.x, choque] = [b.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
  if (p.x > b.x1 - RADIO_CUERPO) [p.x, choque] = [b.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
  if (p.z < b.z0 + RADIO_CUERPO) [p.z, choque] = [b.z0 + RADIO_CUERPO, { nx: 0, nz: -1 }];
  if (p.z > b.z1 - RADIO_CUERPO) [p.z, choque] = [b.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  return choque;
}

/** ¿Está junto a la cara de la subida (o encima, subiendo)? */
export function enCaraShard(x: number, z: number, y: number): boolean {
  if (y < SUELO_LONDRES - 1 || y > CIMA_LONDRES + 30) return false;
  const c = caraShard(Math.min(Math.max(y, SUELO_LONDRES), CIMA_LONDRES));
  return z < c.z + 3 && z > c.z - 40 && Math.abs(x) < SHARD.base + 20;
}

/* ---------- En el mundo ---------- */

/** Lo que se pisa en Londres (o −∞ fuera). */
export function alturaSueloLondres(t: Shard, x: number, z: number, techo: number): number {
  if (!enLondres(x, z)) return -Infinity;
  const l = aLocalLondres(x, z);
  return alturaSueloLondresLocal(t, l.x, l.z, techo);
}

/** El límite de Londres en el mundo. */
export const limiteLondres: Limite = (p, y, abiertos) => {
  const l = aLocalLondres(p.x, p.z);
  const choque = limiteLondresLocal(l, y, abiertos?.londres);
  if (!choque) return null;
  const v = aMundoLondres(l.x, l.z);
  p.x = v.x;
  p.z = v.z;
  return choque;
};

/* ---------- Fragmentos ---------- */

/** Un fragmento por tercio, flotando sobre un saliente (ids 60, 61, 62), en el marco de Londres. */
export function generarFragmentosShard(semilla: number, t: Shard, fragmentosPorTramo: number): { id: number; x: number; y: number; z: number }[] {
  const azar = crearAzar(derivarSemilla(semilla, 1000 + t.indice));
  const alto = t.rellano - t.base;
  const fragmentos: { id: number; x: number; y: number; z: number }[] = [];
  for (let i = 0; i < fragmentosPorTramo; i++) {
    const desde = t.base + (alto * i) / fragmentosPorTramo;
    const hasta = t.base + (alto * (i + 1)) / fragmentosPorTramo;
    const candidatos = t.salientes.filter((s) => s.y > desde + 5 && s.y < hasta && s.tipo !== 'descansillo');
    if (candidatos.length === 0) continue;
    const s = candidatos[Math.floor(azar() * candidatos.length)]!;
    fragmentos.push({ id: t.indice * 10 + i, x: s.u, y: s.y + 1.2, z: zCaraSalienteShard(s) - Math.min(0.8, s.fondo / 2) });
  }
  return fragmentos;
}
