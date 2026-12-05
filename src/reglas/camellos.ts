/*
 * Los CAMELLOS de El Cairo (decisión 079; Gabi eligió «camellos, como el
 * 2D»: allí hacen −20 y andan despacio). LÓGICA PURA: sin Three.js, sin DOM
 * y sin red.
 *
 * Como los gatos de Roma, cada uno va y viene por su recta, sin parar: por el
 * desierto de delante de la pirámide y por el medio de cada TERRAZA (justo
 * por donde se descansa). Son grandes y lentos: si tocan al escalador le dan
 * una coz (−20, el doble que los gatos, con los 1,5 s sin golpes de siempre),
 * y son altos: solo se les pasa por encima con el doble salto. En una
 * terraza, pegado a la cara o en el borde, pasan sin tocar. Salen solo de la
 * semilla y del tiempo: en una sala todos ven los mismos y también golpean a
 * los rivales del ordenador.
 */
import { conDesvio, type Desvios } from './acecho.ts';
import { crearAzar, derivarSemilla, entre } from './azar.ts';
import { PORTAL_LLEGADA_EL_CAIRO, SOBRE_LA_CARA, TERRAZAS, aMundoElCairo, alturaSueloElCairoLocal, limiteElCairoLocal, medioLadoPiramide, type Piramide } from './elCairo.ts';
import { grosorPiramide } from './grosores.ts';
import { rectaQueCabe, trozoLibre, type Cuerpo, type Entorno } from './caminos.ts';
import { SUELO_EL_CAIRO } from './elCairoMarco.ts';

export const CAMELLOS = {
  /** Cuántos andan por el desierto (en cada terraza, uno). */
  enElDesierto: 6,
  /** Vida que quitan (como en el 2D). */
  danio: 20,
  /** Distancia (m, en horizontal) a los pies para que golpee, y lo alto que llega (por encima, solo con el doble salto). */
  radioGolpe: 1.4,
  alto: 2.6,
  /** Velocidad (m/s): despacio, al paso. */
  rapidez: [1.2, 1.9] as const,
  /** Lo largo de su recta en las terrazas (m, a cada lado del medio de la cara). */
  enTerraza: 22,
} as const;

/** Por dónde andan los del desierto: entre el Portal de llegada y la pirámide, sin llegar a la Esfinge. */
const DESIERTO = { x0: -85, x1: 85, z0: PORTAL_LLEGADA_EL_CAIRO.z + 25, z1: -medioLadoPiramide(0) - 10 } as const;

export interface Camello {
  id: number;
  /** El suelo por el que anda (m del juego). */
  y: number;
  /** Su recta, de un extremo a otro (marco de El Cairo). */
  desde: { x: number; z: number };
  hasta: { x: number; z: number };
  rapidez: number;
  /** Dónde está de su ida y vuelta al empezar (0-1). */
  fase: number;
}

/** Dónde está el camello (en el mundo) y hacia dónde va (rad, 0 = +z). */
export interface PosicionCamello {
  x: number;
  y: number;
  z: number;
  rumbo: number;
}

/** Los camellos de una semilla: unos por el desierto (cada uno por su recta) y uno por cada terraza. */
export function generarCamellos(semilla: number, t: Piramide): Camello[] {
  const azar = crearAzar(derivarSemilla(semilla, 5000 + t.indice));
  const camellos: Camello[] = [];
  const nuevo = (y: number, desde: { x: number; z: number }, hasta: { x: number; z: number }) =>
    camellos.push({ id: t.indice * 100 + camellos.length, y, desde, hasta, rapidez: entre(azar, CAMELLOS.rapidez[0], CAMELLOS.rapidez[1]), fase: azar() });
  const D = DESIERTO;
  // Las rectas, sin cruzar nada que choque: las palmeras, los puestos, la Esfinge… (decisión 086).
  const en = entornoElCairo(t);
  const c = CUERPO_CAMELLO;
  for (let i = 0; i < CAMELLOS.enElDesierto; i++) {
    const r = rectaQueCabe(en, SUELO_EL_CAIRO, c, () => {
      const largo = entre(azar, 25, 50);
      const angulo = azar() * Math.PI;
      const dx = (Math.cos(angulo) * largo) / 2;
      const dz = (Math.sin(angulo) * largo) / 2;
      const cx = entre(azar, D.x0 + Math.abs(dx), D.x1 - Math.abs(dx));
      const cz = entre(azar, D.z0 + Math.abs(dz), D.z1 - Math.abs(dz));
      return { desde: { x: cx - dx, z: cz - dz }, hasta: { x: cx + dx, z: cz + dz } };
    });
    if (r) nuevo(SUELO_EL_CAIRO, r.desde, r.hasta);
  }
  for (const tz of TERRAZAS) {
    // Por el medio de la franja (algo hacia fuera), de lado a lado de lo que queda cerca de la subida: pegado a la
    // cara o en el borde de fuera pasan sin tocar (a 1,7 m y a 1,6 m, y alcanzan 1,4). Por lo libre.
    const z = tz.rect.z1 - SOBRE_LA_CARA / 2 - 0.3;
    const r = trozoLibre(en, { x: -CAMELLOS.enTerraza, z }, { x: CAMELLOS.enTerraza, z }, tz.y, c, 6);
    if (r) nuevo(tz.y, r.desde, r.hasta);
  }
  return camellos;
}

/** Lo que ocupa un camello (m), para no cruzar nada (decisión 086): largo, con la cabeza alta. */
export const CUERPO_CAMELLO: Cuerpo = { radio: 0.9, alto: 2.4 };

/** El suelo y los límites de El Cairo, en su marco (para las rectas). */
export function entornoElCairo(t: Piramide): Entorno {
  const suelo = Object.assign((x: number, z: number, techo: number) => alturaSueloElCairoLocal(t, x, z, techo), {
    grosor: (x: number, z: number, arriba: number) => {
      const w = aMundoElCairo(x, z);
      return grosorPiramide(t, w.x, w.z, arriba);
    },
  });
  return { suelo, limite: (p, y) => limiteElCairoLocal(p, y) };
}

/** Dónde está el camello en `tiempo` (s): va y viene por su recta sin parar. */
export function posicionCamello(c: Camello, tiempo: number): PosicionCamello {
  const largo = Math.hypot(c.hasta.x - c.desde.x, c.hasta.z - c.desde.z);
  const vuelta = 2 * largo;
  const p = (((c.fase * vuelta + c.rapidez * tiempo) % vuelta) + vuelta) % vuelta;
  const ida = p < largo;
  const s = (ida ? p : vuelta - p) / largo;
  const w = aMundoElCairo(c.desde.x + (c.hasta.x - c.desde.x) * s, c.desde.z + (c.hasta.z - c.desde.z) * s);
  const rumbo = Math.atan2(c.hasta.x - c.desde.x, c.hasta.z - c.desde.z) + (ida ? 0 : Math.PI);
  return { x: w.x, y: c.y, z: w.z, rumbo };
}

/** ¿Golpea algún camello a quien tiene los pies en (x, y, z)? Solo si está a su altura (con el doble salto se le pasa por encima) y cerca. */
export function golpeaCamello(camellos: readonly Camello[], tiempo: number, x: number, y: number, z: number, desvios?: Desvios): boolean {
  for (const c of camellos) {
    if (y < c.y - 0.3 || y > c.y + CAMELLOS.alto) continue;
    const p = conDesvio(posicionCamello(c, tiempo), desvios?.get(c.id));
    if (Math.hypot(p.x - x, p.z - z) <= CAMELLOS.radioGolpe) return true;
  }
  return false;
}

/** ¿Anda algún camello a menos de `radio` m de (x, y, z)? Para que se le oiga gruñir. */
export function camelloCerca(camellos: readonly Camello[], tiempo: number, x: number, y: number, z: number, radio: number): boolean {
  for (const c of camellos) {
    if (Math.abs(c.y - y) > 3) continue;
    const p = posicionCamello(c, tiempo);
    if (Math.hypot(p.x - x, p.z - z) < radio) return true;
  }
  return false;
}

/** Por dónde andan los del desierto (para las pruebas: la Esfinge queda fuera). */
export const DESIERTO_CAMELLOS = DESIERTO;
