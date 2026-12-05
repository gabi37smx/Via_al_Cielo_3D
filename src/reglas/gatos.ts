/*
 * Los GATOS de Roma (decisión 077; Gabi eligió «gatos romanos, como el 2D»:
 * los gatos callejeros que viven de verdad entre las ruinas). LÓGICA PURA:
 * sin Three.js, sin DOM y sin red.
 *
 * Como las ratas de Nueva York: corren de un lado a otro, cada uno por su
 * recta, por la plaza de delante del Coliseo, por sus CORNISAS, por lo alto
 * del muro y por las plataformas del andamio (justo por donde se descansa).
 * Si tocan al escalador le arañan (−10, con los 1,5 s sin golpes de siempre);
 * son bajitos: saltando, se les pasa por encima. Salen solo de la semilla y
 * del tiempo: en una sala todos ven los mismos y también arañan a los rivales
 * del ordenador.
 */
import { conDesvio, type Desvios } from './acecho.ts';
import { crearAzar, derivarSemilla, entre } from './azar.ts';
import { ANDAMIO, COLISEO, DESCANSOS_ROMA, PORTAL_LLEGADA_ROMA, aMundoRoma, alturaSueloRomaLocal, limiteRomaLocal, puntoEnParada, type Coliseo } from './roma.ts';
import { grosorColiseo } from './grosores.ts';
import { rectaQueCabe, trozoLibre, type Cuerpo, type Entorno } from './caminos.ts';
import { SUELO_ROMA } from './romaMarco.ts';

export const GATOS = {
  /** Cuántos corren por la plaza (en cada cornisa, en lo alto del muro y en cada plataforma, uno). */
  enLaPlaza: 6,
  /** Vida que quitan. */
  danio: 10,
  /** Distancia (m, en horizontal) a los pies para que arañe, y lo alto que llega (saltando más, se esquiva). */
  radioGolpe: 0.8,
  alto: 0.5,
  /** Velocidad (m/s): algo más rápidos que las ratas. */
  rapidez: [4, 6] as const,
} as const;

/** Por dónde corren los de la plaza: entre el Portal de llegada y el Coliseo. */
const PLAZA = { x0: -70, x1: 70, z0: PORTAL_LLEGADA_ROMA.z + 20, z1: -COLISEO.b - 12 } as const;

export interface Gato {
  id: number;
  /** El suelo por el que corre (m del juego). */
  y: number;
  /** Su carrera, de un extremo a otro (marco de Roma). */
  desde: { x: number; z: number };
  hasta: { x: number; z: number };
  rapidez: number;
  /** Dónde está de su ida y vuelta al empezar (0-1). */
  fase: number;
}

/** Dónde está el gato (en el mundo) y hacia dónde corre (rad, 0 = +z). */
export interface PosicionGato {
  x: number;
  y: number;
  z: number;
  rumbo: number;
}

/** Los gatos de una semilla: unos por la plaza (cada uno por su recta) y uno por cada sitio de descanso de la subida. */
export function generarGatos(semilla: number, t: Coliseo): Gato[] {
  const azar = crearAzar(derivarSemilla(semilla, 5000 + t.indice));
  const gatos: Gato[] = [];
  const nuevo = (y: number, desde: { x: number; z: number }, hasta: { x: number; z: number }) =>
    gatos.push({ id: t.indice * 100 + gatos.length, y, desde, hasta, rapidez: entre(azar, GATOS.rapidez[0], GATOS.rapidez[1]), fase: azar() });
  const P = PLAZA;
  // Las rectas, sin cruzar nada que choque: las Vespas, los pinos, el arco, las ánforas… (decisión 086).
  const en = entornoRoma(t);
  const c = CUERPO_GATO;
  for (let i = 0; i < GATOS.enLaPlaza; i++) {
    const r = rectaQueCabe(en, SUELO_ROMA, c, () => {
      const largo = entre(azar, 25, 45);
      const angulo = azar() * Math.PI;
      const cx = entre(azar, P.x0 + largo / 2, P.x1 - largo / 2);
      const medio = (P.z1 - P.z0) / 2 - 6;
      const cz = entre(azar, P.z0 + 6, P.z1 - 6);
      const dx = (Math.cos(angulo) * largo) / 2;
      const dz = Math.max(Math.min((Math.sin(angulo) * largo) / 2, medio), -medio);
      return { desde: { x: cx - dx, z: Math.max(cz - dz, P.z0) }, hasta: { x: cx + dx, z: Math.min(cz + dz, P.z1) } };
    });
    if (r) nuevo(SUELO_ROMA, r.desde, r.hasta);
  }
  for (const parada of DESCANSOS_ROMA) {
    // Por el medio de su franja, de lado a lado de lo que se pisa cerca de la subida (en el andamio, más corto), por lo libre.
    const ancho = parada.tipo === 'plataforma' ? ANDAMIO.x1 - 1 : 18;
    const z = puntoEnParada(parada);
    const r = trozoLibre(en, { x: -ancho, z }, { x: ancho, z }, parada.y, c, 6);
    if (r) nuevo(parada.y, r.desde, r.hasta);
  }
  return gatos;
}

/** Lo que ocupa un gato (m), para no cruzar nada (decisión 086). */
export const CUERPO_GATO: Cuerpo = { radio: 0.3, alto: 0.5 };

/** El suelo y los límites de Roma, en su marco (para las rectas). */
export function entornoRoma(t: Coliseo): Entorno {
  const suelo = Object.assign((x: number, z: number, techo: number) => alturaSueloRomaLocal(t, x, z, techo), {
    grosor: (x: number, z: number, arriba: number) => {
      const w = aMundoRoma(x, z);
      return grosorColiseo(t, w.x, w.z, arriba);
    },
  });
  return { suelo, limite: (p, y) => limiteRomaLocal(p, y) };
}

/** Dónde está el gato en `tiempo` (s): va y vuelve por su recta sin parar. */
export function posicionGato(g: Gato, tiempo: number): PosicionGato {
  const largo = Math.hypot(g.hasta.x - g.desde.x, g.hasta.z - g.desde.z);
  const vuelta = 2 * largo;
  const p = (((g.fase * vuelta + g.rapidez * tiempo) % vuelta) + vuelta) % vuelta;
  const ida = p < largo;
  const s = (ida ? p : vuelta - p) / largo;
  const w = aMundoRoma(g.desde.x + (g.hasta.x - g.desde.x) * s, g.desde.z + (g.hasta.z - g.desde.z) * s);
  const rumbo = Math.atan2(g.hasta.x - g.desde.x, g.hasta.z - g.desde.z) + (ida ? 0 : Math.PI);
  return { x: w.x, y: g.y, z: w.z, rumbo };
}

/** ¿Araña algún gato a quien tiene los pies en (x, y, z)? Solo si está a su altura (saltando, se le pasa por encima) y cerca. */
export function aranaGato(gatos: readonly Gato[], tiempo: number, x: number, y: number, z: number, desvios?: Desvios): boolean {
  for (const g of gatos) {
    if (y < g.y - 0.3 || y > g.y + GATOS.alto) continue;
    const p = conDesvio(posicionGato(g, tiempo), desvios?.get(g.id));
    if (Math.hypot(p.x - x, p.z - z) <= GATOS.radioGolpe) return true;
  }
  return false;
}

/** ¿Corre algún gato a menos de `radio` m de (x, y, z)? Para que se le oiga maullar. */
export function gatoCerca(gatos: readonly Gato[], tiempo: number, x: number, y: number, z: number, radio: number): boolean {
  for (const g of gatos) {
    if (Math.abs(g.y - y) > 2) continue;
    const p = posicionGato(g, tiempo);
    if (Math.hypot(p.x - x, p.z - z) < radio) return true;
  }
  return false;
}
