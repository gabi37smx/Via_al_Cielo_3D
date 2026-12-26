/*
 * La INDIA y la subida del HAWA MAHAL (decisión 152): la pantalla 19, una
 * mañana dorada de la fiesta de Holi, en Jaipur. LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Se llega por el Portal al BAZAR (la puerta rosa, el estanque de escalones,
 * el templete, el elefante pintado, los puestos, las mesas de polvos de
 * colores), y se sube por la cara de −z del Palacio de los Vientos, en zigzag:
 *
 *   0-38 m    el ZÓCALO, con sus grandes arcos;
 *   38-76 m   la planta de los ARCOS;
 *   76-114 m  la de los MIRADORES;
 *   114-150 m la CORONA, con sus cúpulas.
 *
 * Cada parte está 5 m más metida que la de abajo: lo alto de cada una es una
 * TERRAZA con su antepecho, donde se descansa. Entre dos de ellas sopla el
 * VIENTO (vientoCiudad.ts), lo nuevo de esta pantalla. A los lados, los
 * miradores (chocan) y las repisas de los pavos reales. Arriba, el mástil, el
 * templete y el PORTAL HACIA MÉXICO (el de Madrid, 2100 m más alto).
 *
 * Todo lo macizo son cajas y postes (reglas/obstaculos.ts), y el dibujo
 * (mundo/india.ts) sale de estas mismas medidas: lo que se ve es lo que
 * choca (decisión 126).
 *
 * Marco de la India: el origen, bajo el palacio; se sube por −z; h = 0 el suelo (2910 m).
 */
import { CONFIG } from '../config.ts';
import { crearAzar, derivarSemilla, entre, type Azar } from './azar.ts';
import type { Limite } from './ladera.ts';
import { SUELO_INDIA, aLocalIndia, aMundoIndia, enIndia } from './indiaMarco.ts';
import { cajaDeEsquinas, fueraDeObstaculos, grosorObstaculos, sueloObstaculos, type Caja, type Obstaculos, type Poste } from './obstaculos.ts';
import { CIMA_PUERTA, PORTAL, RAMPA, alturaRampaPortal, barandillaPortal } from './puerta.ts';
import { trozoEnCara, type SalienteCara } from './subidaCara.ts';
import { paradaEnPlanta, type Losa } from './techos.ts';
import { GROSOR_MAX } from './torre.ts';
import type { Rectangulo } from './valencia.ts';
import { tramoViento, type TramoViento } from './vientoCiudad.ts';

/** El tramo de la India es el decimonoveno (índice 18). */
export const INDICE_INDIA = 18;
export { CENTRO_INDIA, SUELO_INDIA, aLocalIndia, aMundoIndia, enIndia } from './indiaMarco.ts';

const RADIO_CUERPO = CONFIG.escalador.radio;

/* ---------- El Hawa Mahal: sus cuatro partes ---------- */

export interface ParteHawa {
  /** Desde qué altura y hasta cuál (m sobre el suelo). */
  h0: number;
  h1: number;
  /** Medio ancho (m) y dónde está su cara de delante (z). */
  w: number;
  z: number;
}

/** El zócalo, la planta de los arcos, la de los miradores y la corona, de abajo arriba. */
export const PARTES_HAWA: readonly ParteHawa[] = [
  { h0: 0, h1: 38, w: 48, z: -39.5 },
  { h0: 38, h1: 76, w: 38, z: -34.5 },
  { h0: 76, h1: 114, w: 30, z: -29.5 },
  { h0: 114, h1: 150, w: 24, z: -24.5 },
];
/** Hasta dónde llega todo por detrás (z). */
export const FONDO_HAWA = 20;
export const ALTO_HAWA = 150;
export const BASE_INDIA = SUELO_INDIA;
export const CIMA_INDIA = SUELO_INDIA + ALTO_HAWA;

/** La parte a la altura `h` (m sobre el suelo); por encima de todo, la de arriba. */
export function parteHawaEn(h: number): ParteHawa {
  return PARTES_HAWA.find((p) => h < p.h1) ?? PARTES_HAWA[PARTES_HAWA.length - 1]!;
}

/** Dónde está la cara (z) por la que se sube a la altura `y` (m del juego). */
export function caraHawa(y: number): { z: number } {
  return { z: parteHawaEn(y - SUELO_INDIA).z };
}

/** Por dónde va el medio del zigzag y cuánto se aparta. */
export const centroZigzagHawa = (): { u: number; ancho: number } => ({ u: 0, ancho: 6.5 });

/* ---------- Las terrazas (los descansos) y la cumbre ---------- */

const loAlto = (p: ParteHawa): Rectangulo => ({ x0: -p.w, x1: p.w, z0: p.z, z1: FONDO_HAWA });
export const TERRAZAS_INDIA: readonly { y: number; rect: Rectangulo }[] = PARTES_HAWA.slice(0, -1).map((p) => ({ y: SUELO_INDIA + p.h1, rect: loAlto(p) }));
export const CUMBRE_INDIA: Rectangulo = loAlto(PARTES_HAWA[PARTES_HAWA.length - 1]!);
/** Lo hondo que es lo que se ve de una terraza (m), hasta la cara de la parte de encima. */
export const FONDO_TERRAZA = 5;
/** Lo grueso de la losa de las terrazas y de la cumbre (m); debajo, todo es macizo. */
const GROSOR_TERRAZA = 1.2;

/** Donde se para al subir, de abajo arriba: las tres terrazas y la cumbre. */
export const PARADAS_INDIA: readonly number[] = [...TERRAZAS_INDIA.map((t) => t.y), CIMA_INDIA];
/** Las paradas con su grosor (decisión 088). Marco de la India. */
export const PARADAS_HAWA: readonly Losa[] = [...TERRAZAS_INDIA.map((t) => paradaEnPlanta(t.rect, t.y, GROSOR_TERRAZA)), paradaEnPlanta(CUMBRE_INDIA, CIMA_INDIA, GROSOR_TERRAZA)];

/** Dónde pisar en una parada (z en el eje): a 2,5 m del borde, a medio camino de la pared siguiente. */
export function puntoEnParada(y: number): number {
  const t = TERRAZAS_INDIA.find((q) => Math.abs(q.y - y) < 1e-6);
  return (t ? t.rect.z0 : CUMBRE_INDIA.z0) + FONDO_TERRAZA / 2;
}

/**
 * Los ANTEPECHOS: un murete en el borde de cada terraza y de la cumbre, con sus
 * dientes encima. Por delante, solo a los lados (`desde`: por el medio se sube).
 */
export const ANTEPECHO = { grueso: 0.5, murete: 1, alto: 1.8, ancho: 1.4, paso: 2.4, desde: 13.5 } as const;

/** Un trozo de murete: de (x0, z0) a (x1, z1) en planta y la altura del suelo del que sale. */
interface Murete {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  h: number;
}
/** Los muretes de una parte: los dos trozos de delante, los de los lados y, en la cumbre, el de detrás. */
export const MURETES: readonly Murete[] = PARTES_HAWA.flatMap((p, i) => {
  const g = ANTEPECHO.grueso;
  const h = p.h1;
  const m: Murete[] = [];
  for (const s of [-1, 1]) {
    const [a, b] = [s * ANTEPECHO.desde, s * p.w];
    m.push({ x0: Math.min(a, b), x1: Math.max(a, b), z0: p.z, z1: p.z + g, h });
    m.push({ x0: s > 0 ? p.w - g : -p.w, x1: s > 0 ? p.w : -p.w + g, z0: p.z + g, z1: FONDO_HAWA, h });
  }
  if (i === PARTES_HAWA.length - 1) m.push({ x0: -p.w + g, x1: p.w - g, z0: FONDO_HAWA - g, z1: FONDO_HAWA, h });
  return m;
});
/** Los dientes de un murete: sus rectángulos en planta, repartidos a lo largo. */
export function dientes(m: Murete): Rectangulo[] {
  const alLargo = m.x1 - m.x0 > m.z1 - m.z0;
  const largo = alLargo ? m.x1 - m.x0 : m.z1 - m.z0;
  const n = Math.max(Math.floor(largo / ANTEPECHO.paso), 1);
  return Array.from({ length: n }, (_, k) => {
    const c = ((k + 0.5) * largo) / n;
    const [a, b] = [c - ANTEPECHO.ancho / 2, c + ANTEPECHO.ancho / 2];
    return alLargo ? { x0: m.x0 + a, x1: m.x0 + b, z0: m.z0, z1: m.z1 } : { x0: m.x0, x1: m.x1, z0: m.z0 + a, z1: m.z0 + b };
  });
}

/**
 * Los MIRADORES (jharokhas): balcones cerrados que salen de la fachada, con su
 * cupulita. Solo a los lados: por el medio se sube. `x`, sus centros en +x (y
 * los mismos en −x); en cada parte caben los que dejan libre la esquina.
 */
export const MIRADOR = { medio: 1.6, sale: 1.1, alto: 5.2, cupula: 1.8, xs: [17.2, 22, 26.8, 31.6, 36.4, 41.2], alturas: [7, 22] } as const;
/** Cada mirador: su centro (x), la cara de la que sale (z) y desde qué altura (m sobre el suelo). */
export const MIRADORES: readonly { x: number; z: number; h: number }[] = PARTES_HAWA.flatMap((p) =>
  MIRADOR.xs.filter((x) => x + MIRADOR.medio < p.w - 0.6).flatMap((x) => [-1, 1].flatMap((s) => MIRADOR.alturas.map((h) => ({ x: s * x, z: p.z, h: p.h0 + h })))),
);

/** El MÁSTIL de la cumbre, con su bandera larga: enseña hacia dónde sopla. */
export const MASTIL = { x: -16, z: -13, r: 0.4, alto: 9 } as const;
/**
 * Un tejado que choca. «Pisable»: saltando debajo se da con la cabeza, no te
 * aparta de golpe (087). En capas, porque la cabeza solo mira lo que mide
 * como mucho `GROSOR_MAX`.
 */
function tejado(x0: number, x1: number, z0: number, z1: number, abajo: number, arriba: number): Caja[] {
  const capas = Math.ceil((arriba - abajo) / GROSOR_MAX);
  const g = (arriba - abajo) / capas;
  return Array.from({ length: capas }, (_, k) => cajaDeEsquinas(x0, x1, z0, z1, k === capas - 1 ? arriba : abajo + g * (k + 1), { y0: abajo + g * k, pisable: true }));
}

/** El TEMPLETE (chhatri) de la cumbre, al fondo a la derecha: medio lado, sus cuatro columnas y su cúpula (desde y hasta dónde). */
export const TEMPLETE_CUMBRE = { x: -13, z: 8, medio: 3.6, r: 0.3, techo: 4.2, alto: 8.4 } as const;

/** Lo macizo de la subida y de la cumbre, con las alturas sobre el suelo de la India. */
export const MACIZO_HAWA: Obstaculos = (() => {
  const cajas: Caja[] = PARTES_HAWA.map((p) => cajaDeEsquinas(-p.w, p.w, p.z, FONDO_HAWA, p.h1, { y0: p.h0 }));
  const postes: Poste[] = [];
  for (const m of MURETES) {
    cajas.push(cajaDeEsquinas(m.x0, m.x1, m.z0, m.z1, m.h + ANTEPECHO.murete, { y0: m.h, pisable: true }));
    for (const d of dientes(m)) cajas.push(cajaDeEsquinas(d.x0, d.x1, d.z0, d.z1, m.h + ANTEPECHO.alto, { y0: m.h, pisable: true }));
  }
  for (const m of MIRADORES) {
    const [x0, x1, z0, z1] = [m.x - MIRADOR.medio, m.x + MIRADOR.medio, m.z - MIRADOR.sale, m.z];
    cajas.push(cajaDeEsquinas(x0, x1, z0, z1, m.h + MIRADOR.alto, { y0: m.h }), ...tejado(x0, x1, z0, z1, m.h + MIRADOR.alto, m.h + MIRADOR.alto + MIRADOR.cupula));
  }
  const a = ALTO_HAWA;
  postes.push({ x: MASTIL.x, z: MASTIL.z, r: MASTIL.r, y0: a, y1: a + MASTIL.alto });
  const P = TEMPLETE_CUMBRE;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) postes.push({ x: P.x + sx * (P.medio - 0.6), z: P.z + sz * (P.medio - 0.6), r: P.r, y0: a, y1: a + P.techo });
  cajas.push(...tejado(P.x - P.medio, P.x + P.medio, P.z - P.medio, P.z + P.medio, a + P.techo, a + P.alto));
  return { cajas, postes };
})();

/* ---------- Los Portales ---------- */

/** El Portal hacia México, en la cumbre: a la izquierda según se llega (+x), con la rampa como en Madrid, que empieza 6 m dentro desde el borde de la subida. */
export const PORTAL_MEXICO = { x: 5.5, z: CUMBRE_INDIA.z0 + 6 + PORTAL.rampa.largo + PORTAL.grueso / 2 } as const;
/** Lo que se sube la cumbre respecto a la azotea de Madrid (para usar las reglas de su Portal). */
const CUMBRE_SOBRE_MADRID = CIMA_INDIA - CIMA_PUERTA;

function dentro(r: Rectangulo, x: number, z: number, margen = 0): boolean {
  return x >= r.x0 - margen && x <= r.x1 + margen && z >= r.z0 - margen && z <= r.z1 + margen;
}

/** Del marco de la India (en la cumbre) al del Portal de Madrid: solo se desplaza. */
export function aMarcoDeMexico(x: number, z: number): { x: number; z: number } {
  return { x: x - PORTAL_MEXICO.x + PORTAL.x, z: z - PORTAL_MEXICO.z + PORTAL.z };
}
function deMarcoDeMexico(x: number, z: number): { x: number; z: number } {
  return { x: x + PORTAL_MEXICO.x - PORTAL.x, z: z + PORTAL_MEXICO.z - PORTAL.z };
}

/** Lo alto de la rampa o la pasarela del Portal hacia México en (x, z) (o −∞). */
export function alturaRampaMexico(x: number, z: number): number {
  const m = aMarcoDeMexico(x, z);
  return alturaRampaPortal(m.x, m.z) + CUMBRE_SOBRE_MADRID;
}

/** El Portal de llegada: el de Madrid, al fondo del bazar y girado media vuelta, de cara al palacio. */
export const PORTAL_LLEGADA_INDIA = { x: 0, z: -196 } as const;
const LLEGADA_SOBRE_MADRID = SUELO_INDIA - CIMA_PUERTA;

/** De India (marco local) al marco del Portal de Madrid: media vuelta alrededor del anillo. */
function aMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL.x - (x - PORTAL_LLEGADA_INDIA.x), z: PORTAL.z - (z - PORTAL_LLEGADA_INDIA.z) };
}
function deMarcoDeLlegada(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL_LLEGADA_INDIA.x - (x - PORTAL.x), z: PORTAL_LLEGADA_INDIA.z - (z - PORTAL.z) };
}

/** Dónde se aparece al llegar: al pie de la rampa del Portal de llegada, mirando al palacio (+z), con el Portal a la espalda. */
export function llegadaPortalIndia(): { x: number; y: number; z: number; orientacion: number } {
  const p = deMarcoDeLlegada(PORTAL.x, RAMPA.z0 - 1.5);
  return { x: p.x, y: SUELO_INDIA, z: p.z, orientacion: 0 };
}

/** Hasta dónde se puede andar (m): el bazar, entre las casas de los dos lados, y lo alto del palacio hasta el fondo. */
export const BORDES_INDIA: Rectangulo = { x0: -48, x1: 48, z0: -246, z1: FONDO_HAWA };

/* ---------- El bazar: se dibuja aquí mismo y choca (decisión 083) ---------- */

/** La PUERTA ROSA de la entrada: dos torres cuadradas (de `x0` a `x1`, a cada lado) y, por encima de la cabeza, el arco con sus templetes. Se pasa por debajo. */
export const PUERTA_ROSA = { z: -160, x0: 4.6, x1: 9, medio: 1.7, hueco: 7, alto: 12.5 } as const;
/** El ESTANQUE de escalones: dos escalones de piedra alrededor (se sube andando) y el agua, que cubre los tobillos. */
export const ESTANQUE_INDIA = { x0: -36, x1: -14, z0: -131, z1: -109, huella: 0.9, bajo: 0.3, alto: 0.6, agua: 0.42, fondo: 0.25 } as const;
/** El TEMPLETE (chhatri) del bazar: seis columnas y su cúpula, por encima de la cabeza. */
export const TEMPLETE_INDIA = { x: 31, z: -121, r: 4.4, columnas: 3.7, gordo: 0.26, techo: 4, alto: 8.4 } as const;
/** El ELEFANTE pintado de fiesta, parado de cara a quien llega: lo que ocupa. No hace nada: es amigo. */
export const ELEFANTE = { x: 21, z: -92, mx: 1.35, mz: 2.6, alto: 3.4 } as const;
/** La VACA tumbada a la sombra. */
export const VACA = { x: -29, z: -148, mx: 0.6, mz: 1.25, alto: 1.15 } as const;
/** Los TUK-TUKS, aparcados. */
export const TUKTUK = { mx: 0.75, mz: 1.4, alto: 1.95 } as const;
export const TUKTUKS: readonly (readonly [number, number])[] = [[14, -181], [-38, -96], [38, -146]];
/** Los puestos del bazar (telas, especias, pulseras): su centro; el mostrador, hacia el medio de la calle. */
export const PUESTO_INDIA = { mx: 1.1, mz: 1.7, alto: 2.9, mostrador: 1 } as const;
export const PUESTOS_INDIA: readonly (readonly [number, number])[] = [[-33, -182], [-33, -171], [-33, -160], [33, -182], [33, -171], [33, -160]];
/** Las mesas con montones de POLVOS DE COLORES (gulal), los de la fiesta de Holi. */
export const MESA_GULAL = { mx: 1.3, mz: 0.55, alto: 0.72, monton: 0.42 } as const;
export const MESAS_GULAL: readonly (readonly [number, number])[] = [[-16, -150], [17, -146], [-20, -88], [14, -72], [-13, -70]];
/** El BANIANO del medio de la plaza: el tronco choca; la copa y las raíces que cuelgan quedan por encima de la cabeza. */
export const BANIANO = { x: -24, z: -74, r: 1.3, desde: 3.6 } as const;
/** Las PALMERAS. */
export const PALMERA_INDIA = { r: 0.34, alto: 9 } as const;
export const PALMERAS_INDIA: readonly (readonly [number, number])[] = [[-42, -132], [-42, -108], [42, -130], [42, -108], [-14, -190], [16, -192], [36, -66], [-41, -62], [30, -56]];
/** Los faroles de latón y los bancos, sin respaldo. */
export const FAROLES_INDIA: readonly (readonly [number, number])[] = [[-8, -180], [8, -180], [-9, -146], [9, -146], [-9, -116], [9, -116], [-9, -84], [9, -84], [-9, -58], [9, -58]];
export const BANCO_INDIA = { mx: 0.35, mz: 1.1, alto: 0.46 } as const;
export const BANCOS_INDIA: readonly (readonly [number, number])[] = [[20, -128], [-20, -140], [27, -78]];

/** Todo lo que choca por el bazar (en el marco de la India, con las alturas sobre el suelo). */
export const OBSTACULOS_INDIA: Obstaculos = (() => {
  const P = PUERTA_ROSA;
  const E = ESTANQUE_INDIA;
  const Q = TEMPLETE_INDIA;
  const S = PUESTO_INDIA;
  const G = MESA_GULAL;
  const B = BANCO_INDIA;
  const T = TUKTUK;
  /** Un marco de piedra alrededor del estanque, `mete` m hacia dentro y de alto `alto`. */
  const marco = (mete: number, alto: number): Caja[] => {
    const [x0, x1, z0, z1, g] = [E.x0 + mete, E.x1 - mete, E.z0 + mete, E.z1 - mete, E.huella];
    return [
      cajaDeEsquinas(x0, x1, z0, z0 + g, alto, { pisable: true }),
      cajaDeEsquinas(x0, x1, z1 - g, z1, alto, { pisable: true }),
      cajaDeEsquinas(x0, x0 + g, z0, z1, alto, { pisable: true }),
      cajaDeEsquinas(x1 - g, x1, z0, z1, alto, { pisable: true }),
    ];
  };
  const en = (c: { x: number; z: number; mx: number; mz: number; alto: number }) => cajaDeEsquinas(c.x - c.mx, c.x + c.mx, c.z - c.mz, c.z + c.mz, c.alto, { pisable: true });
  const cajas: Caja[] = [
    ...[-1, 1].map((s) => cajaDeEsquinas(Math.min(s * P.x0, s * P.x1), Math.max(s * P.x0, s * P.x1), P.z - P.medio, P.z + P.medio, P.alto)),
    ...tejado(-P.x0, P.x0, P.z - P.medio, P.z + P.medio, P.hueco, P.alto),
    ...marco(0, E.bajo),
    ...marco(E.huella, E.alto),
    // El fondo, para que el agua cubra solo los tobillos.
    cajaDeEsquinas(E.x0 + 2 * E.huella, E.x1 - 2 * E.huella, E.z0 + 2 * E.huella, E.z1 - 2 * E.huella, E.fondo, { pisable: true }),
    ...tejado(Q.x - Q.r, Q.x + Q.r, Q.z - Q.r * 0.87, Q.z + Q.r * 0.87, Q.techo, Q.alto),
    en(ELEFANTE),
    en(VACA),
    ...TUKTUKS.map(([x, z]) => en({ x, z, ...T })),
    ...PUESTOS_INDIA.map(([x, z]) => en({ x, z, ...S })),
    ...MESAS_GULAL.map(([x, z]) => en({ x, z, mx: G.mx, mz: G.mz, alto: G.alto + G.monton })),
    ...BANCOS_INDIA.map(([x, z]) => en({ x, z, ...B })),
  ];
  const postes: Poste[] = [
    ...Array.from({ length: 6 }, (_, k) => ({ x: Q.x + Math.cos((k * Math.PI) / 3) * Q.columnas, z: Q.z + Math.sin((k * Math.PI) / 3) * Q.columnas, r: Q.gordo, y1: Q.techo })),
    { x: BANIANO.x, z: BANIANO.z, r: BANIANO.r, y1: BANIANO.desde },
    ...PALMERAS_INDIA.map(([x, z]) => ({ x, z, r: PALMERA_INDIA.r, y1: PALMERA_INDIA.alto })),
    ...FAROLES_INDIA.map(([x, z]) => ({ x, z, r: 0.18, y1: 4.4 })),
  ];
  return { cajas, postes };
})();
/** Por encima de esto (m) ya no hay nada del bazar. */
const ALTO_BAZAR = PUERTA_ROSA.alto + 0.5;

/* ---------- La subida ---------- */

export type SalienteHawa = SalienteCara;

export interface HawaMahal {
  indice: number;
  base: number;
  /** La cumbre (m): el «rellano» de este tramo. */
  rellano: number;
  salientes: SalienteHawa[];
  /** Las repisas de los pavos reales, a los lados del zigzag. */
  repisas: Repisa[];
  /** Dónde sopla el viento (m del juego): entre dos terrazas, nunca donde sale la cobra. */
  viento: TramoViento | null;
}

/** Una REPISA de piedra donde se posa un pavo real (marco de la India): su centro (x), su cara de arriba (m del juego) y la pared de la que sale. */
export interface Repisa {
  x: number;
  y: number;
  z: number;
}
/** Lo que mide una repisa: medio ancho, lo que sale de la pared y lo gruesa que es (m). */
export const REPISA_INDIA = { medio: 0.55, sale: 0.8, grosor: 0.35, x: 11.6 } as const;
/** Cuántas franjas de altura tienen repisa (menos donde sopla el viento). */
export const CUANTAS_REPISAS_INDIA = 13;

/** Las repisas: una por franja de altura, a un lado o al otro, donde no hay ningún saliente cerca, lejos de las terrazas (ahí se descansa) y fuera del viento (nunca dos peligros a la vez). */
function ponerRepisas(azar: Azar, salientes: readonly SalienteHawa[], viento: TramoViento | null): Repisa[] {
  const R = REPISA_INDIA;
  const repisas: Repisa[] = [];
  const cabe = (x: number, y: number) =>
    !(viento && y > viento.y0 - 3 && y < viento.y1 + 1) && PARADAS_INDIA.every((p) => y < p - 4 || y > p + 5) && salientes.every((s) => Math.abs(s.u - x) > s.ancho / 2 + R.medio + 0.5 || Math.abs(s.y - y) > 2.6);
  const franja = (ALTO_HAWA - 14) / CUANTAS_REPISAS_INDIA;
  for (let i = 0; i < CUANTAS_REPISAS_INDIA; i++) {
    const lado = azar() < 0.5 ? -1 : 1;
    for (let k = 0; k < 14; k++) {
      const y = SUELO_INDIA + 9 + (i + entre(azar, 0.05, 0.95)) * franja;
      const x = R.x * (k % 2 === 0 ? lado : -lado);
      if (!cabe(x, y)) continue;
      repisas.push({ x, y, z: caraHawa(y).z });
      break;
    }
  }
  return repisas;
}

/** Lo que choca de una repisa (alturas sobre el suelo). */
function cajaDeRepisa(r: Repisa): Caja {
  const h = r.y - SUELO_INDIA;
  const R = REPISA_INDIA;
  return cajaDeEsquinas(r.x - R.medio, r.x + R.medio, r.z - R.sale, r.z + 0.2, h, { y0: h - R.grosor });
}

/** ¿Está (x, z) sobre la repisa de un pavo real? (se pisa y tiene techo, como un saliente) */
export function sobreRepisaIndia(r: Repisa, x: number, z: number): boolean {
  return Math.abs(x - r.x) <= REPISA_INDIA.medio && z >= r.z - REPISA_INDIA.sale && z <= r.z;
}

/** La cara (z) de la que sale un saliente: hacia −z desde ahí. */
export function zCaraSalienteHawa(s: SalienteHawa): number {
  return caraHawa(s.y).z;
}

/** La subida para una semilla (la misma para todos los de una sala): un trozo hasta cada terraza y el de la cumbre. */
export function generarHawa(semilla: number): HawaMahal {
  const azar: Azar = crearAzar(derivarSemilla(semilla, INDICE_INDIA));
  const salientes: SalienteHawa[] = [];
  PARADAS_HAWA.forEach((p, i) => {
    const desde = i === 0 ? BASE_INDIA : PARADAS_HAWA[i - 1]!.y;
    salientes.push(...trozoEnCara(azar, desde, p.y, () => ({ z: PARTES_HAWA[i]!.z }), centroZigzagHawa, { borde: p.z0, grosor: p.grosor }));
  });
  const viento = tramoViento(semilla, INDICE_INDIA, PARADAS_INDIA);
  return { indice: INDICE_INDIA, base: BASE_INDIA, rellano: CIMA_INDIA, salientes, repisas: ponerRepisas(azar, salientes, viento), viento };
}

/** ¿(x, z) cae encima del saliente? (marco de la India) */
export function sobreSalienteHawa(s: SalienteHawa, x: number, z: number, margen = 0): boolean {
  const zc = zCaraSalienteHawa(s);
  return Math.abs(x - s.u) <= s.ancho / 2 + margen && z <= zc + margen && z >= zc - s.fondo - margen;
}

/** Lo grueso de la terraza, de los antepechos, de lo del bazar o nada, con la cara de arriba en `arriba` en (x, z). */
export function grosorParadaIndia(x: number, z: number, arriba: number): number {
  const h = arriba - SUELO_INDIA;
  if (PARTES_HAWA.some((p) => Math.abs(p.h1 - h) < 1e-6 && Math.abs(x) <= p.w && z >= p.z && z <= FONDO_HAWA)) return GROSOR_TERRAZA;
  return grosorObstaculos(MACIZO_HAWA, x, z, h) || (h < ALTO_BAZAR ? grosorObstaculos(OBSTACULOS_INDIA, x, z, h) : 0);
}

/**
 * Lo más alto que se pisa debajo de (x, z) sin pasar de `techo` (marco de la
 * India): el suelo, la rampa del Portal de llegada, lo del bazar, las terrazas y sus antepechos, la cumbre con la rampa del Portal hacia
 * México y los salientes.
 */
export function alturaSueloIndiaLocal(t: HawaMahal, x: number, z: number, techo: number): number {
  let mejor = techo >= SUELO_INDIA ? SUELO_INDIA : -Infinity;
  const tomar = (y: number) => {
    if (y <= techo && y > mejor) mejor = y;
  };
  const ml = aMarcoDeLlegada(x, z);
  tomar(alturaRampaPortal(ml.x, ml.z) + LLEGADA_SOBRE_MADRID);
  const h = techo - SUELO_INDIA;
  tomar(SUELO_INDIA + sueloObstaculos(OBSTACULOS_INDIA, x, z, h));
  if (z >= PARTES_HAWA[0]!.z) tomar(SUELO_INDIA + sueloObstaculos(MACIZO_HAWA, x, z, h));
  for (const q of TERRAZAS_INDIA) if (dentro(q.rect, x, z)) tomar(q.y);
  if (dentro(CUMBRE_INDIA, x, z)) {
    tomar(CIMA_INDIA);
    tomar(alturaRampaMexico(x, z));
  }
  for (const s of t.salientes) if (s.y > mejor && s.y <= techo && sobreSalienteHawa(s, x, z)) tomar(s.y);
  for (const q of t.repisas) if (sobreRepisaIndia(q, x, z)) tomar(q.y);
  return mejor;
}

/**
 * Por dónde no se pasa (marco de la India): lo macizo (la fachada, los
 * antepechos, los miradores, el mástil y el templete), lo del bazar, las
 * barandillas de los dos Portales y los bordes.
 */
export function limiteIndiaLocal(t: Pick<HawaMahal, 'repisas'>, p: { x: number; z: number }, y: number, salidaAbierta = false): { nx: number; nz: number } | null {
  const h = y - SUELO_INDIA;
  let choque: { nx: number; nz: number } | null = null;
  if (h >= -1 && p.z > PARTES_HAWA[0]!.z - 1) choque = fueraDeObstaculos(MACIZO_HAWA, p, h) ?? choque;
  const repisas = t.repisas.filter((q) => Math.abs(q.y - y) < 2.5);
  if (repisas.length > 0) choque = fueraDeObstaculos({ cajas: repisas.map(cajaDeRepisa), postes: [] }, p, h) ?? choque;
  if (h < ALTO_BAZAR) choque = fueraDeObstaculos(OBSTACULOS_INDIA, p, h) ?? choque;
  // Las barandillas y zapatas de los dos Portales.
  const portales: [(x: number, z: number) => { x: number; z: number }, (x: number, z: number) => { x: number; z: number }, number, number][] = [
    [aMarcoDeMexico, deMarcoDeMexico, CUMBRE_SOBRE_MADRID, 1],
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
    choque = { nx: signo * c.nx, nz: signo * c.nz };
  }
  const b = BORDES_INDIA;
  if (p.x < b.x0 + RADIO_CUERPO) [p.x, choque] = [b.x0 + RADIO_CUERPO, { nx: -1, nz: 0 }];
  if (p.x > b.x1 - RADIO_CUERPO) [p.x, choque] = [b.x1 - RADIO_CUERPO, { nx: 1, nz: 0 }];
  if (p.z < b.z0 + RADIO_CUERPO) [p.z, choque] = [b.z0 + RADIO_CUERPO, { nx: 0, nz: -1 }];
  if (p.z > b.z1 - RADIO_CUERPO) [p.z, choque] = [b.z1 - RADIO_CUERPO, { nx: 0, nz: 1 }];
  return choque;
}

/* ---------- En el mundo ---------- */

/** Lo que se pisa en la India (o −∞ fuera). */
export function alturaSueloIndia(t: HawaMahal, x: number, z: number, techo: number): number {
  if (!enIndia(x, z)) return -Infinity;
  const l = aLocalIndia(x, z);
  return alturaSueloIndiaLocal(t, l.x, l.z, techo);
}

/** El límite de la India en el mundo (con las repisas de esta subida). */
export const crearLimiteIndia = (t: HawaMahal): Limite => (p, y, abiertos) => {
  const l = aLocalIndia(p.x, p.z);
  const choque = limiteIndiaLocal(t, l, y, abiertos?.india);
  if (!choque) return null;
  const v = aMundoIndia(l.x, l.z);
  p.x = v.x;
  p.z = v.z;
  return choque;
};

/* ---------- Fragmentos ---------- */

/** Un fragmento por tercio, flotando sobre un saliente (ids 180, 181, 182), en el marco de la India. */
export function generarFragmentosHawa(semilla: number, t: HawaMahal, fragmentosPorTramo: number): { id: number; x: number; y: number; z: number }[] {
  const azar = crearAzar(derivarSemilla(semilla, 1000 + t.indice));
  const alto = t.rellano - t.base;
  const fragmentos: { id: number; x: number; y: number; z: number }[] = [];
  for (let i = 0; i < fragmentosPorTramo; i++) {
    const desde = t.base + (alto * i) / fragmentosPorTramo;
    const hasta = t.base + (alto * (i + 1)) / fragmentosPorTramo;
    const candidatos = t.salientes.filter((s) => s.y > desde + 5 && s.y < hasta && s.tipo !== 'descansillo');
    if (candidatos.length === 0) continue;
    const s = candidatos[Math.floor(azar() * candidatos.length)]!;
    fragmentos.push({ id: t.indice * 10 + i, x: s.u, y: s.y + 1.2, z: zCaraSalienteHawa(s) - s.fondo + Math.min(1.2, s.fondo / 2) });
  }
  return fragmentos;
}
