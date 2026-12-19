/*
 * El tramo 4: VALENCIA, la Ciudad de las Artes y las Ciencias (idea I9).
 * LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * De la cima de la montaña (660 m) se llega en avioneta (reglas/vuelo.ts).
 * Aterriza en una pista del Jardín del Turia, se baja y se camina por un
 * paseo entre dos estanques (en uno, el Hemisfèric) hasta el pie del PALAU DE
 * LES ARTS, agrandado hasta 220 m: lo que se sube en este tramo (660-880 m).
 *
 * El contador de altura sigue la escala del juego (220 m por tramo) y no la
 * del mapa: el suelo de Valencia está a la misma altura que la cima (660 m),
 * así el contador se queda quieto en el vuelo y sigue subiendo en el Palau.
 *
 * De lo alto del Palau se baja EN PARACAÍDAS (decisión 046) hasta la
 * ESTACIÓN de tren, en el costado de la subida, pasado el Umbracle: de ahí
 * sale el tren a Madrid (idea I10, decisión 047; ver tren.ts).
 *
 * Valencia está lejos de la montaña (CENTRO_VALENCIA): no se ven la una
 * desde la otra. Todo se mide en un marco propio con el origen en el pie del
 * Palau: X hacia el Palau (la pista y el paseo van en esa dirección), Z de lado.
 */
import { CIMA, type Limite } from './ladera.ts';
import { CONFIG } from '../config.ts';
import { PALAU, PIE_PALAU, Z_MIRADOR, alturaSueloPalau, dentroDelPalau, fueraDeElipse, fueraDelPalau, type Palau } from './palau.ts';
import { cajaDeEsquinas, fueraDeObstaculos, grosorObstaculos, sueloObstaculos, type Obstaculos } from './obstaculos.ts';
import { AVIONETA, obstaculosAvioneta } from './avioneta.ts';

// Las medidas del Palau y su subida están en palau.ts.
export { PALAU, PIE_PALAU, fueraDeElipse };

/** Dónde está el origen de Valencia en el mundo (m). Lejísimos de la montaña. */
export const CENTRO_VALENCIA = { x: 6000, z: 0 } as const;
/** El suelo de Valencia (m): a la altura de la cima, el contador no salta. */
export const SUELO_VALENCIA = CIMA;
/** Hasta dónde llega Valencia alrededor de su centro (m): más allá es la montaña. */
const RADIO_CIUDAD = 1500;

/** La pista del Jardín del Turia (X, en m): se aterriza hacia +X, hacia el Palau. */
export const PISTA_VALENCIA = { desde: -360, hasta: -84, ancho: 14, parada: -96 } as const;

/** Un rectángulo en el marco de Valencia (m). */
export interface Rectangulo {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

/** Los dos estanques a los lados del paseo (en el de la izquierda, el Hemisfèric). */
export const ESTANQUES: readonly Rectangulo[] = [
  { x0: -78, x1: -16, z0: -66, z1: -9 },
  { x0: -78, x1: -16, z0: 9, z1: 66 },
];
/**
 * Su bordillo blanco (decisión 083): de `BORDILLO.ancho` m, centrado en el
 * borde del estanque, y `BORDILLO.alto` m (más que un escalón: se sube de un
 * salto). Encima se puede estar; en el agua (por dentro del bordillo), no.
 */
export const BORDILLO = { ancho: 0.7, alto: 0.55 } as const;
/** A qué altura está el agua (m). */
export const NIVEL_AGUA = 0.3;
/** El agua de cada estanque: por dentro del bordillo. */
const AGUA_ESTANQUES: readonly Rectangulo[] = ESTANQUES.map((e) => ({ x0: e.x0 + BORDILLO.ancho / 2, x1: e.x1 - BORDILLO.ancho / 2, z0: e.z0 + BORDILLO.ancho / 2, z1: e.z1 - BORDILLO.ancho / 2 }));
/** ¿(x, z) del marco de Valencia cae encima del bordillo de un estanque? */
function sobreBordillo(x: number, z: number): boolean {
  const m = BORDILLO.ancho / 2;
  return ESTANQUES.some((e) => x >= e.x0 - m && x <= e.x1 + m && z >= e.z0 - m && z <= e.z1 + m && !(x > e.x0 + m && x < e.x1 - m && z > e.z0 + m && z < e.z1 - m));
}

/** El Hemisfèric, dentro del estanque de la izquierda (centro y medidas, m). */
export const HEMISFERIC = { x: -47, z: -37, largo: 50, ancho: 24, alto: 15, base: 0.3 } as const;

/** El Museu de les Ciències: un edificio largo a la derecha de la pista. */
export const MUSEU: Rectangulo = { x0: -340, x1: -40, z0: 76, z1: 116 };
/** Lo alto de su tejado (m) y sus costillas: una cada `cada` m, de `ancho` m, que asoman `asoma` m por delante y por detrás. */
export const TEJADO_MUSEU = { alto: 44.8, costillas: { cada: 6, ancho: 1, alto: 47, asoma: 1 } } as const;

/** La avioneta aparcada al final de la pista: lo que ocupa su fuselaje (el morro hacia +x). */
export const AVIONETA_VALENCIA: Rectangulo = { x0: PISTA_VALENCIA.parada - AVIONETA.cola, x1: PISTA_VALENCIA.parada + AVIONETA.morro, z0: -0.8, z1: 0.8 };
/** Lo que choca de ella, pieza a pieza (decisión 087): el fuselaje, el ala (debajo se anda; encima se puede estar) y la cola. */
export const PIEZAS_AVIONETA_VALENCIA = obstaculosAvioneta(PISTA_VALENCIA.parada, 0, Math.PI / 2);

/**
 * El tren a Madrid (decisión 047): cuatro coches, de punta a punta `largo`
 * m. El mismo tren espera en Valencia y llega a Madrid (reglas/tren.ts).
 */
export const TREN = { largo: 104, ancho: 3.2, alto: 4.2 } as const;
/** Dónde espera el tren en Valencia: el centro, a lo largo de la vía (X). */
const X_TREN_VALENCIA = 210;
/** La vía de la estación de Valencia: pegada al andén, el tren queda a un palmo de su borde. */
const Z_VIA_VALENCIA = -206 - 0.25 - TREN.ancho / 2;

/**
 * La estación de tren (decisión 046), a unos 190 m del mirador del Palau por
 * el costado de la subida (−z): se llega planeando con el paracaídas. Las
 * vías van a lo largo de X; el andén, entre la explanada y el tren.
 */
export const ESTACION = {
  /** El andén: 1 m, como un bordillo alto; se sube de un salto (andando no: decisión 082). */
  anden: { x0: 120, x1: 320, z0: -206, z1: -198 } as Rectangulo,
  altoAnden: 1,
  /** La vía (el centro) y el tren parado en ella, junto al andén (no se atraviesa; se sube tocándolo). */
  zVia: Z_VIA_VALENCIA,
  tren: { x0: X_TREN_VALENCIA - TREN.largo / 2, x1: X_TREN_VALENCIA + TREN.largo / 2, z0: Z_VIA_VALENCIA - TREN.ancho / 2, z1: Z_VIA_VALENCIA + TREN.ancho / 2 } as Rectangulo,
  altoTren: TREN.alto,
  /** El edificio de la estación, al final del andén. */
  edificio: { x0: 322, x1: 366, z0: -232, z1: -192 } as Rectangulo,
  altoEdificio: 15,
  /** La marquesina del andén: a esta altura, con columnas cada `separacion` m por el medio. */
  altoMarquesina: 6.5,
  separacionColumnas: 20,
  /** La diana para aterrizar, en la explanada delante del andén (centro y radio). */
  diana: { x: 220, z: -182, radio: 9 },
} as const;

/** Las columnas de la marquesina (centros), por el medio del andén. */
export const COLUMNAS_ESTACION: readonly { x: number; z: number }[] = (() => {
  const a = ESTACION.anden;
  const columnas: { x: number; z: number }[] = [];
  for (let x = a.x0 + 10; x <= a.x1 - 10 + 1e-9; x += ESTACION.separacionColumnas) columnas.push({ x, z: (a.z0 + a.z1) / 2 });
  return columnas;
})();

/** El tejado de la marquesina: algo más ancho que el andén (cubre medio tren), y lo grueso que es (m). */
export const MARQUESINA: Rectangulo & { grosor: number } = { x0: ESTACION.anden.x0 + 4, x1: ESTACION.anden.x1 - 4, z0: ESTACION.tren.z0 + 1, z1: ESTACION.anden.z1 + 1.5, grosor: 0.35 };
/** El friso blanco del edificio (asoma 30 cm) y las dos torrecillas de su fachada: lo alto de cada cosa (m). */
export const TEJADO_ESTACION = { alto: ESTACION.altoEdificio + 0.4, friso: 1.6, asoma: 0.3, torrecillas: ESTACION.altoEdificio + 3 } as const;

/** Medio lado de las columnas de la marquesina (m). */
const COLUMNA = 0.25;

/**
 * Los edificios de Valencia: no se atraviesan y, bajando en paracaídas, se
 * puede caer en su tejado (decisión 134; antes no lo tenían: al tocarlo, se
 * aparecía de golpe en la calle, hasta 18 m más allá). El Museu, el tren, el
 * edificio de la estación con su friso y sus torrecillas, y la marquesina.
 */
export const EDIFICIOS_VALENCIA: Obstaculos = (() => {
  const de = (r: Rectangulo, y1: number, mas = 0, y0?: number) => cajaDeEsquinas(r.x0 - mas, r.x1 + mas, r.z0 - mas, r.z1 + mas, y1, { pisable: true, ...(y0 === undefined ? {} : { y0 }) });
  const E = ESTACION;
  const e = E.edificio;
  const T = TEJADO_ESTACION;
  return {
    cajas: [
      de(MUSEU, TEJADO_MUSEU.alto),
      de(E.tren, E.altoTren),
      de(e, T.alto),
      de(e, T.alto, T.asoma, T.alto - T.friso),
      ...[e.x0 - 0.5, e.x1 - 2.5].map((x) => cajaDeEsquinas(x, x + 3, e.z1 - 2.5, e.z1 + 0.5, T.torrecillas, { pisable: true })),
      de(MARQUESINA, E.altoMarquesina + MARQUESINA.grosor, 0, E.altoMarquesina),
      ...COLUMNAS_ESTACION.map((c) => cajaDeEsquinas(c.x - COLUMNA, c.x + COLUMNA, c.z - COLUMNA, c.z + COLUMNA, E.altoMarquesina)),
    ],
    postes: [],
  };
})();

/** Las costillas del tejado del Museu: solo se miran allí arriba. */
const COSTILLAS_MUSEU: Obstaculos = (() => {
  const C = TEJADO_MUSEU.costillas;
  const cajas = [];
  for (let x = MUSEU.x0 + 3; x <= MUSEU.x1 - 3; x += C.cada) cajas.push(cajaDeEsquinas(x - C.ancho / 2, x + C.ancho / 2, MUSEU.z0 - C.asoma, MUSEU.z1 + C.asoma, C.alto, { y0: TEJADO_MUSEU.alto - 0.8, pisable: true }));
  return { cajas, postes: [] };
})();
const enLoAltoDelMuseu = (h: number) => h > TEJADO_MUSEU.alto - 4;

/**
 * Lo alto de la cúpula del Hemisfèric (m sobre el suelo) encima de (x, z), o
 * −∞ fuera de ella (decisión 134): la almendra que dibuja mundo/valencia.ts.
 */
export function alturaHemisferic(x: number, z: number): number {
  const H = HEMISFERIC;
  const a = ((x - H.x) / (H.largo / 2)) ** 2;
  if (a >= 1) return -Infinity;
  const f = Math.pow(1 - a, 0.35);
  const resto = 1 - a - ((z - H.z) / ((f * H.ancho) / 2)) ** 2;
  return resto <= 0 ? -Infinity : H.base + H.alto * f * Math.sqrt(resto);
}

/** Hasta dónde se puede andar (m): el jardín no es infinito (por −z llega hasta pasada la estación). */
export const BORDES_VALENCIA: Rectangulo = { x0: -380, x1: 440, z0: -236, z1: 130 };


/** ¿Está en la estación (el andén o la explanada de delante)? Marco de Valencia. */
export function enEstacion(x: number, z: number): boolean {
  const a = ESTACION.anden;
  return x >= a.x0 - 10 && x <= ESTACION.edificio.x1 && z >= a.z0 - 12 && z <= ESTACION.diana.z + ESTACION.diana.radio + 6;
}

/** La senyera, en un mástil en la plaza delante del Palau. */
export const SENYERA = { x: -8, z: -13 } as const;

/* ---------- Lo que hay por los jardines (decisión 083): se dibuja aquí mismo y choca ---------- */

/** Las palmeras: a los dos lados de la pista, bajo el Umbracle y en la plaza del Palau. */
export const PALMERAS_VALENCIA: readonly (readonly [number, number])[] = (() => {
  const P = PISTA_VALENCIA;
  const sitios: [number, number][] = [];
  for (let x = P.desde + 10; x < P.parada - 20; x += 22) sitios.push([x, -P.ancho / 2 - 9], [x + 11, P.ancho / 2 + 9]);
  for (let x = P.desde + 34; x < P.desde + 34 + 31 * 8; x += 16) sitios.push([x, BORDES_VALENCIA.z0 + 9]);
  for (const z of [-26, -40, -54, 26, 40, 54, 70, -70]) sitios.push([-6, z]);
  return sitios;
})();
/** El Umbracle: 32 arcos blancos (cada uno cruza de lado, en z, con una pata a cada lado), uno cada 8 m. */
export const UMBRACLE = { desde: PISTA_VALENCIA.desde + 30, separacion: 8, arcos: 32, z: BORDES_VALENCIA.z0 + 9, radio: 7, grosor: 0.35, alto: 15.4 } as const;
/** Lo alto del mástil de una senyera (m). */
export const MASTIL_SENYERA = 14;

/** Todo lo que choca por los jardines: troncos de palmera, patas del Umbracle y los mástiles de las senyeras (la del paseo y la del mirador del Palau). */
export const ADORNOS_VALENCIA: Obstaculos = {
  cajas: [],
  postes: [
    ...PALMERAS_VALENCIA.map(([x, z]) => ({ x, z, r: 0.32, y1: 9 })),
    ...Array.from({ length: UMBRACLE.arcos }, (_, i) => UMBRACLE.desde + i * UMBRACLE.separacion).flatMap((x) => [-1, 1].map((s) => ({ x, z: UMBRACLE.z + s * UMBRACLE.radio, r: UMBRACLE.grosor, y1: UMBRACLE.alto * 0.8 }))),
    { x: SENYERA.x, z: SENYERA.z, r: 0.14, y1: MASTIL_SENYERA },
    { x: PALAU.x, z: Z_MIRADOR - 1.5, r: 0.14, y0: PALAU.alto, y1: PALAU.alto + MASTIL_SENYERA },
  ],
};

/* ---------- La cámara ---------- */

/**
 * Qué fracción (0-1) del segmento mira → cámara se puede usar sin que la
 * cámara se meta en el Palau (decisión 091; Gabi: «con el paracaídas, al
 * girar, la cámara se mete dentro del edificio y no se ve lo de fuera»).
 * Se recorre a trocitos desde la mira: el primero dentro, y se para antes.
 */
export function acortarValencia(m: { x: number; y: number; z: number }, c: { x: number; y: number; z: number }, margen = 1.5): number {
  const a = aLocalValencia(m.x, m.z);
  const b = aLocalValencia(c.x, c.z);
  const N = 32;
  const dentro = (t: number) => dentroDelPalau(a.x + (b.x - a.x) * t, m.y + (c.y - m.y) * t - SUELO_VALENCIA, a.z + (b.z - a.z) * t, margen);
  // Solo cuenta ENTRAR: pegado a la cáscara (subiendo), la mira ya está cerca y no se le acerca la cámara por eso.
  let antes = dentro(0);
  for (let i = 1; i <= N; i++) {
    const ahora = dentro(i / N);
    if (ahora && !antes) return (i - 1) / N;
    antes = ahora;
  }
  return 1;
}

/* ---------- El marco de Valencia ---------- */

export function enValencia(x: number, z: number): boolean {
  return Math.abs(x - CENTRO_VALENCIA.x) < RADIO_CIUDAD && Math.abs(z - CENTRO_VALENCIA.z) < RADIO_CIUDAD;
}

export function aLocalValencia(x: number, z: number): { x: number; z: number } {
  return { x: x - CENTRO_VALENCIA.x, z: z - CENTRO_VALENCIA.z };
}

export function aMundoValencia(x: number, z: number): { x: number; z: number } {
  return { x: x + CENTRO_VALENCIA.x, z: z + CENTRO_VALENCIA.z };
}

/**
 * Dónde se aparece al bajar de la avioneta: junto a la puerta (lado +Z),
 * mirando al Palau (orientación: 0 = +z, así que +X es π/2).
 */
export function llegadaValencia(): { x: number; y: number; z: number; orientacion: number } {
  const p = aMundoValencia(PISTA_VALENCIA.parada + 0.6, 2.6);
  return { x: p.x, y: SUELO_VALENCIA, z: p.z, orientacion: Math.PI / 2 };
}

/* ---------- Dónde se pisa ---------- */

/** ¿Está en el rectángulo? */
function dentro(r: Rectangulo, x: number, z: number): boolean {
  return x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
}

/**
 * El suelo de Valencia: plano (jardín, pista, paseo y plaza), el andén de la
 * estación y, con el Palau (`palau`), su zócalo, los salientes de la subida y
 * el mirador.
 */
export function alturaSueloValencia(x: number, z: number, techo: number, palau?: Palau): number {
  if (techo < SUELO_VALENCIA || !enValencia(x, z)) return -Infinity;
  const l = aLocalValencia(x, z);
  const anden = SUELO_VALENCIA + ESTACION.altoAnden;
  const bordillo = SUELO_VALENCIA + BORDILLO.alto;
  // Quien cae en un estanque flota: del agua al bordillo hay menos de un escalón y sale solo (decisión 134).
  const agua = SUELO_VALENCIA + NIVEL_AGUA;
  const suelo = techo >= anden && dentro(ESTACION.anden, l.x, l.z) ? anden : techo >= bordillo && sobreBordillo(l.x, l.z) ? bordillo : techo >= agua && AGUA_ESTANQUES.some((r) => dentro(r, l.x, l.z)) ? agua : SUELO_VALENCIA;
  // Encima de la avioneta (el fuselaje, el ala o la cola) también se está de pie.
  const h = techo - SUELO_VALENCIA;
  let base = Math.max(suelo, SUELO_VALENCIA + sueloObstaculos(PIEZAS_AVIONETA_VALENCIA, l.x, l.z, h));
  // Y en los tejados y la cúpula del Hemisfèric, si se cae encima (decisión 134).
  base = Math.max(base, SUELO_VALENCIA + sueloObstaculos(EDIFICIOS_VALENCIA, l.x, l.z, h));
  if (enLoAltoDelMuseu(h)) base = Math.max(base, SUELO_VALENCIA + sueloObstaculos(COSTILLAS_MUSEU, l.x, l.z, h));
  const cupula = alturaHemisferic(l.x, l.z);
  if (cupula <= h) base = Math.max(base, SUELO_VALENCIA + cupula);
  if (!palau) return base;
  return Math.max(base, alturaSueloPalau(palau, l.x, l.z, techo));
}

/** Lo grueso de la pieza de la avioneta que se pisa a `arriba` (decisión 087): el ala, saltando por debajo, da en la cabeza. Y de los edificios (la marquesina, decisión 134). */
export function grosorAvionetaValencia(x: number, z: number, arriba: number): number {
  if (!enValencia(x, z)) return 0;
  const l = aLocalValencia(x, z);
  const h = arriba - SUELO_VALENCIA;
  return grosorObstaculos(PIEZAS_AVIONETA_VALENCIA, l.x, l.z, h) || grosorObstaculos(EDIFICIOS_VALENCIA, l.x, l.z, h);
}

/* ---------- Por dónde no se puede pasar ---------- */

const RADIO_CUERPO = CONFIG.escalador.radio;

/**
 * Saca el punto de un rectángulo (agrandado con el radio del cuerpo) por el
 * lado más cercano. Devuelve hacia dónde queda el obstáculo, como los demás
 * límites (para quitar esa parte de la velocidad), o null si no estaba dentro.
 */
export function fueraDeRectangulo(p: { x: number; z: number }, r: Rectangulo, margen = RADIO_CUERPO): { nx: number; nz: number } | null {
  const x0 = r.x0 - margen, x1 = r.x1 + margen, z0 = r.z0 - margen, z1 = r.z1 + margen;
  if (p.x <= x0 || p.x >= x1 || p.z <= z0 || p.z >= z1) return null;
  const distancias = [p.x - x0, x1 - p.x, p.z - z0, z1 - p.z];
  const menor = distancias.indexOf(Math.min(...distancias));
  if (menor === 0) {
    p.x = x0;
    return { nx: 1, nz: 0 };
  }
  if (menor === 1) {
    p.x = x1;
    return { nx: -1, nz: 0 };
  }
  if (menor === 2) {
    p.z = z0;
    return { nx: 0, nz: 1 };
  }
  p.z = z1;
  return { nx: 0, nz: -1 };
}

/** Hasta qué altura (m) no se entra en el agua de un estanque: más que el doble salto desde su bordillo. */
const ALTO_AGUA = 6;
/** Lo que lleva el agua hacia la orilla en cada paso, como mucho (m): 9 m/s. Andando o saltando desde el bordillo, frena como una pared. */
const ARRASTRE_AGUA = 0.15;

/**
 * El agua de los estanques: no se entra. Quien cae dentro desde arriba (en
 * paracaídas) llega a la orilla arrastrado, no de golpe (decisión 134).
 */
function fueraDelAgua(p: { x: number; z: number }, h: number): { nx: number; nz: number } | null {
  if (h >= ALTO_AGUA) return null;
  for (const r of AGUA_ESTANQUES) {
    const { x, z } = p;
    const choque = fueraDeRectangulo(p, r);
    if (!choque) continue;
    const lejos = Math.hypot(p.x - x, p.z - z);
    if (lejos > ARRASTRE_AGUA) {
      p.x = x + ((p.x - x) / lejos) * ARRASTRE_AGUA;
      p.z = z + ((p.z - z) / lejos) * ARRASTRE_AGUA;
    }
    return choque;
  }
  return null;
}

/**
 * El límite de Valencia, en el mundo: no meterse en los estanques (tienen un
 * bordillo), en el Museu, en la avioneta ni en el Palau (a cada altura, su
 * corte: ver palau.ts), ni salirse del jardín.
 */
export const limiteValencia: Limite = (p, y) => {
  const local = aLocalValencia(p.x, p.z);
  const h = y - SUELO_VALENCIA;
  let choque = fueraDelAgua(local, h);
  choque = fueraDeObstaculos(EDIFICIOS_VALENCIA, local, h) ?? choque;
  if (enLoAltoDelMuseu(h)) choque = fueraDeObstaculos(COSTILLAS_MUSEU, local, h) ?? choque;
  choque = fueraDelPalau(local, y) ?? choque;
  // Las palmeras, el Umbracle y las senyeras (decisión 083).
  choque = fueraDeObstaculos(ADORNOS_VALENCIA, local, y - SUELO_VALENCIA) ?? choque;
  // La avioneta, pieza a pieza (decisión 087).
  choque = fueraDeObstaculos(PIEZAS_AVIONETA_VALENCIA, local, y - SUELO_VALENCIA) ?? choque;
  // Los bordes del jardín: el obstáculo queda por fuera.
  const b = BORDES_VALENCIA;
  if (local.x < b.x0) [local.x, choque] = [b.x0, { nx: -1, nz: 0 }];
  if (local.x > b.x1) [local.x, choque] = [b.x1, { nx: 1, nz: 0 }];
  if (local.z < b.z0) [local.z, choque] = [b.z0, { nx: 0, nz: -1 }];
  if (local.z > b.z1) [local.z, choque] = [b.z1, { nx: 0, nz: 1 }];
  if (!choque) return null;
  const vuelta = aMundoValencia(local.x, local.z);
  p.x = vuelta.x;
  p.z = vuelta.z;
  return choque;
};

/** ¿El punto (en el mundo) choca con algo de Valencia? (para las pruebas y la cámara) */
export function libreEnValencia(x: number, z: number): boolean {
  const p = { x, z };
  return limiteValencia(p, SUELO_VALENCIA) === null;
}
