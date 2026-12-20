/*
 * Los MONOS de Marrakech (decisión 144; como en el 2D, donde quitan 15): los
 * macacos de la plaza Jemaa el-Fnaa. LÓGICA PURA: sin Three.js, sin DOM y sin
 * red.
 *
 * Van A CARRERITAS: un tirón a cuatro patas, deprisa, y se sientan un momento a
 * mirar; y otra vez. Unos por la plaza y uno por cada balcón de la Koutoubia.
 * Son bajitos: saltando se les pasa siempre por encima; lo malo es que arrancan
 * de golpe y, si te ven, son los más rápidos en venir a por ti. Salen solo de
 * la semilla y del tiempo: en una sala todos ven los mismos y también golpean
 * a los rivales del ordenador.
 */
import { ACECHO, conDesvio, type Desvios, type ManeraDeAcechar } from './acecho.ts';
import { crearAzar, derivarSemilla, entre } from './azar.ts';
import { rectaQueCabe, trozoLibre, type Cuerpo, type Entorno } from './caminos.ts';
import { grosorKoutoubia } from './grosores.ts';
import { BALCONES_MARRAKECH, KOUTOUBIA, PORTAL_LLEGADA_MARRAKECH, alturaSueloMarrakechLocal, limiteMarrakechLocal, type Koutoubia } from './marrakech.ts';
import { SUELO_MARRAKECH, aMundoMarrakech } from './marrakechMarco.ts';

export const MONOS = {
  /** Cuántos andan por la plaza (en cada balcón, uno). */
  enLaPlaza: 8,
  /** Vida que quitan (como en el 2D). */
  danio: 15,
  /** Distancia (m, en horizontal) para que golpee y lo alto que llega (saltando más, se esquiva). */
  radioGolpe: 0.95,
  alto: 0.95,
  /** La carrerita: más o menos lo larga que es (m; se ajusta a su recta), lo que dura y lo que se queda sentado (s). */
  carrera: { largo: 7, dura: 1.15, pausa: 0.95 },
  /** A cuánto va su recta del borde de fuera del balcón (m): pegado a la pared o en el borde, pasa sin tocar. */
  delBorde: 1.6,
  /** Lo que ocupa uno (m), para no cruzar nada (decisión 086). */
  cuerpo: { radio: 0.5, alto: 0.95 } as Cuerpo,
} as const;

/** Por dónde andan los de la plaza: del paseo de la llegada al pie de la torre. */
export const PLAZA_MONOS = { x0: -66, x1: 66, z0: PORTAL_LLEGADA_MARRAKECH.z + 25, z1: -KOUTOUBIA.medio - 12 } as const;

type Punto = { x: number; z: number };

export interface Mono {
  id: number;
  /** El suelo por el que anda (m del juego). */
  y: number;
  /** Su recta, de un extremo a otro (marco de Marrakech). */
  desde: Punto;
  hasta: Punto;
  /** En qué momento de su ida y vuelta está al empezar (0-1). */
  fase: number;
}

/** Dónde está el mono (en el mundo) y hacia dónde mira (rad, 0 = +z). */
export interface PosicionMono {
  x: number;
  y: number;
  z: number;
  rumbo: number;
  /** Cómo va la carrerita (0-1) o, si está sentado, −1. */
  carrera: number;
}

/** El suelo y los límites de Marrakech, en su marco (para las rectas). */
export function entornoMarrakech(t: Koutoubia): Entorno {
  const suelo = Object.assign((x: number, z: number, techo: number) => alturaSueloMarrakechLocal(t, x, z, techo), {
    grosor: (x: number, z: number, arriba: number) => {
      const w = aMundoMarrakech(x, z);
      return grosorKoutoubia(t, w.x, w.z, arriba);
    },
  });
  return { suelo, limite: (p, y) => limiteMarrakechLocal(p, y) };
}

/** Los monos de una semilla: unos por la plaza (cada uno por su recta) y uno por cada balcón. */
export function generarMonos(semilla: number, t: Koutoubia): Mono[] {
  const azar = crearAzar(derivarSemilla(semilla, 5000 + t.indice));
  const monos: Mono[] = [];
  const nuevo = (y: number, r: { desde: Punto; hasta: Punto } | null) => {
    if (r) monos.push({ id: t.indice * 100 + monos.length, y, ...r, fase: azar() });
  };
  const en = entornoMarrakech(t);
  const P = PLAZA_MONOS;
  for (let i = 0; i < MONOS.enLaPlaza; i++) {
    const r = rectaQueCabe(en, SUELO_MARRAKECH, MONOS.cuerpo, () => {
      const largo = entre(azar, 18, 34);
      const angulo = azar() * Math.PI;
      const dx = (Math.cos(angulo) * largo) / 2;
      const dz = (Math.sin(angulo) * largo) / 2;
      const cx = entre(azar, P.x0 + Math.abs(dx), P.x1 - Math.abs(dx));
      const cz = entre(azar, P.z0 + Math.abs(dz), P.z1 - Math.abs(dz));
      return { desde: { x: cx - dx, z: cz - dz }, hasta: { x: cx + dx, z: cz + dz } };
    });
    nuevo(SUELO_MARRAKECH, r);
  }
  for (const b of BALCONES_MARRAKECH) {
    const z = b.rect.z0 + MONOS.delBorde;
    nuevo(b.y, trozoLibre(en, { x: b.rect.x0 + 1, z }, { x: b.rect.x1 - 1, z }, b.y, MONOS.cuerpo, 6));
  }
  return monos;
}

/** Dónde está el mono en `tiempo` (s): carrerita, sentado, carrerita…; en cada punta, sentado, se da la vuelta. */
export function posicionMono(c: Mono, tiempo: number): PosicionMono {
  const S = MONOS.carrera;
  const dx = c.hasta.x - c.desde.x;
  const dz = c.hasta.z - c.desde.z;
  const n = Math.max(Math.round(Math.hypot(dx, dz) / S.largo), 1);
  const ciclo = S.dura + S.pausa;
  const vuelta = 2 * n * ciclo;
  const t = (((tiempo + c.fase * vuelta) % vuelta) + vuelta) % vuelta;
  const k = Math.min(Math.floor(t / ciclo), 2 * n - 1);
  const enCiclo = t - k * ciclo;
  const corriendo = enCiclo < S.dura;
  const carrera = corriendo ? enCiclo / S.dura : -1;
  // Arranca y frena en un momento (sin tirones): por el medio, a toda velocidad.
  const avance = corriendo ? suave(carrera) : 1;
  const hecho = k + avance;
  const s = (hecho <= n ? hecho : 2 * n - hecho) / n;
  const w = aMundoMarrakech(c.desde.x + dx * s, c.desde.z + dz * s);
  // Sentado en cada punta se gira, de ida a vuelta o al revés.
  const giro = !corriendo && (k === n - 1 || k === 2 * n - 1) ? (enCiclo - S.dura) / S.pausa : 0;
  const rumbo = Math.atan2(dx, dz) + (k < n ? 0 : Math.PI) + Math.PI * giro * giro * (3 - 2 * giro);
  return { x: w.x, y: c.y, z: w.z, rumbo, carrera };
}
/** De 0 a 1 acelerando en el primer 15 % y frenando en el último 15 %. */
function suave(q: number): number {
  const a = 0.15;
  const v = 1 / (1 - a);
  if (q < a) return (v * q * q) / (2 * a);
  if (q > 1 - a) return 1 - (v * (1 - q) ** 2) / (2 * a);
  return v * (q - a / 2);
}

/** Cómo acecha en este momento (decisión 112): a por ti, corriendo; sentado, se queda donde está. */
const SENTADO: ManeraDeAcechar = { ...ACECHO.mono, rapidez: 0 };
export function maneraMono(p: PosicionMono): ManeraDeAcechar {
  return p.carrera < 0 ? SENTADO : ACECHO.mono;
}

/** ¿Golpea algún mono a quien tiene los pies en (x, y, z)? Solo a su altura (saltando, se le pasa por encima) y cerca. */
export function golpeaMono(monos: readonly Mono[], tiempo: number, x: number, y: number, z: number, desvios?: Desvios): boolean {
  for (const c of monos) {
    if (y < c.y - 0.3 || y > c.y + MONOS.alto) continue;
    const p = conDesvio(posicionMono(c, tiempo), desvios?.get(c.id));
    if (Math.hypot(p.x - x, p.z - z) <= MONOS.radioGolpe) return true;
  }
  return false;
}

/** ¿Anda algún mono a menos de `radio` m de (x, y, z)? Para que se le oiga. */
export function monoCerca(monos: readonly Mono[], tiempo: number, x: number, y: number, z: number, radio: number): boolean {
  for (const c of monos) {
    if (Math.abs(c.y - y) > 3) continue;
    const p = posicionMono(c, tiempo);
    if (Math.hypot(p.x - x, p.z - z) < radio) return true;
  }
  return false;
}
