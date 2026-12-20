/*
 * Los CANGUROS de Sídney (decisión 140; como en el 2D, donde quitan 20:
 * «no basta con saltar: hay que pillarles el ritmo»). LÓGICA PURA: sin
 * Three.js, sin DOM y sin red.
 *
 * Como los camellos de El Cairo, cada uno va y viene por su recta: unos por el
 * muelle y uno por cada mirador de la Ópera. Pero A SALTOS: un brinco largo y
 * alto y, al caer, una PAUSA agazapado. En el aire no se pasa por debajo (el
 * brinco es más bajo que el escalador) ni, casi, por encima; agazapados son
 * bajos: ahí, de un salto, se les pasa por encima. Salen solo de la semilla y
 * del tiempo: en una sala todos ven los mismos y también golpean a los rivales
 * del ordenador.
 */
import { CONFIG } from '../config.ts';
import { ACECHO, conDesvio, type Desvios, type ManeraDeAcechar } from './acecho.ts';
import { crearAzar, derivarSemilla, entre } from './azar.ts';
import { rectaQueCabe, trozoLibre, type Cuerpo, type Entorno } from './caminos.ts';
import { grosorOpera } from './grosores.ts';
import { MIRADORES_SIDNEY, PORTAL_LLEGADA_SIDNEY, SALA_GRANDE, alturaSueloSidneyLocal, limiteSidneyLocal, type Opera } from './sidney.ts';
import { SUELO_SIDNEY, aMundoSidney } from './sidneyMarco.ts';

export const CANGUROS = {
  /** Cuántos andan por el muelle (en cada mirador, uno). */
  enElMuelle: 6,
  /** Vida que quitan (como en el 2D). */
  danio: 20,
  /** Distancia (m, en horizontal) para que golpee y lo alto que es. */
  radioGolpe: 1.1,
  alto: 1.6,
  /** El brinco: más o menos lo largo que es (m; se ajusta a su recta), lo alto, lo que dura en el aire y la pausa agazapado (s). */
  salto: { largo: 4.2, alto: 1.4, vuelo: 0.7, pausa: 0.75 },
  /** A cuánto va su recta del borde de fuera del mirador (m): pegado a la vela o en el borde, pasa sin tocar. */
  delBorde: 2,
} as const;

/** Por dónde andan los del muelle: entre el Portal de llegada y la Ópera. */
export const MUELLE_CANGUROS = { x0: -80, x1: 80, z0: PORTAL_LLEGADA_SIDNEY.z + 25, z1: SALA_GRANDE.velas[0]!.z - 10 } as const;

/** Lo que ocupa un canguro (m), para no cruzar nada (decisión 086). */
export const CUERPO_CANGURO: Cuerpo = { radio: 0.7, alto: CANGUROS.alto + CANGUROS.salto.alto };

type Punto = { x: number; z: number };

export interface Canguro {
  id: number;
  /** El suelo por el que anda (m del juego). */
  y: number;
  /** Su recta, de un extremo a otro (marco de Sídney). */
  desde: Punto;
  hasta: Punto;
  /** En qué momento de su ida y vuelta está al empezar (0-1). */
  fase: number;
}

/** Dónde está el canguro (en el mundo): `y` es el suelo; `salto`, lo que está de alto en el aire (m). Y hacia dónde mira (rad, 0 = +z). */
export interface PosicionCanguro {
  x: number;
  y: number;
  z: number;
  rumbo: number;
  salto: number;
  /** Cómo va el brinco (0-1) o, si está en el suelo, −1. */
  brinco: number;
}

/** El suelo y los límites de Sídney, en su marco (para las rectas). */
export function entornoSidney(t: Opera): Entorno {
  const suelo = Object.assign((x: number, z: number, techo: number) => alturaSueloSidneyLocal(t, x, z, techo), {
    grosor: (x: number, z: number, arriba: number) => {
      const w = aMundoSidney(x, z);
      return grosorOpera(t, w.x, w.z, arriba);
    },
  });
  return { suelo, limite: (p, y) => limiteSidneyLocal(p, y) };
}

/** Los canguros de una semilla: unos por el muelle (cada uno por su recta) y uno por cada mirador. */
export function generarCanguros(semilla: number, t: Opera): Canguro[] {
  const azar = crearAzar(derivarSemilla(semilla, 5000 + t.indice));
  const canguros: Canguro[] = [];
  const nuevo = (y: number, r: { desde: Punto; hasta: Punto } | null) => {
    if (r) canguros.push({ id: t.indice * 100 + canguros.length, y, ...r, fase: azar() });
  };
  const en = entornoSidney(t);
  const M = MUELLE_CANGUROS;
  for (let i = 0; i < CANGUROS.enElMuelle; i++) {
    const r = rectaQueCabe(en, SUELO_SIDNEY, CUERPO_CANGURO, () => {
      const largo = entre(azar, 18, 36);
      const angulo = azar() * Math.PI;
      const dx = (Math.cos(angulo) * largo) / 2;
      const dz = (Math.sin(angulo) * largo) / 2;
      const cx = entre(azar, M.x0 + Math.abs(dx), M.x1 - Math.abs(dx));
      const cz = entre(azar, M.z0 + Math.abs(dz), M.z1 - Math.abs(dz));
      return { desde: { x: cx - dx, z: cz - dz }, hasta: { x: cx + dx, z: cz + dz } };
    });
    nuevo(SUELO_SIDNEY, r);
  }
  for (const m of MIRADORES_SIDNEY) {
    const z = m.rect.z0 + CANGUROS.delBorde;
    nuevo(m.y, trozoLibre(en, { x: m.rect.x0 + 1, z }, { x: m.rect.x1 - 1, z }, m.y, CUERPO_CANGURO, 6));
  }
  return canguros;
}

/** Dónde está el canguro en `tiempo` (s): brinco, pausa, brinco…; en cada punta, en la pausa, se da la vuelta. */
export function posicionCanguro(c: Canguro, tiempo: number): PosicionCanguro {
  const S = CANGUROS.salto;
  const dx = c.hasta.x - c.desde.x;
  const dz = c.hasta.z - c.desde.z;
  const n = Math.max(Math.round(Math.hypot(dx, dz) / S.largo), 1);
  const ciclo = S.vuelo + S.pausa;
  const vuelta = 2 * n * ciclo;
  const t = (((tiempo + c.fase * vuelta) % vuelta) + vuelta) % vuelta;
  const k = Math.min(Math.floor(t / ciclo), 2 * n - 1);
  const enCiclo = t - k * ciclo;
  const volando = enCiclo < S.vuelo;
  const brinco = volando ? enCiclo / S.vuelo : -1;
  const hecho = k + (volando ? brinco : 1);
  const s = (hecho <= n ? hecho : 2 * n - hecho) / n;
  const w = aMundoSidney(c.desde.x + dx * s, c.desde.z + dz * s);
  // En la pausa de cada punta se gira, de ida a vuelta o al revés.
  const giro = !volando && (k === n - 1 || k === 2 * n - 1) ? (enCiclo - S.vuelo) / S.pausa : 0;
  const rumbo = Math.atan2(dx, dz) + (k < n ? 0 : Math.PI) + Math.PI * giro * giro * (3 - 2 * giro);
  return { x: w.x, y: c.y, z: w.z, rumbo, salto: volando ? S.alto * 4 * brinco * (1 - brinco) : 0, brinco };
}

/** Cómo acecha en este momento (decisión 112): solo avanza a por ti en el aire; agazapado, se queda donde está. */
const EN_EL_SUELO: ManeraDeAcechar = { ...ACECHO.canguro, rapidez: 0 };
export function maneraCanguro(p: PosicionCanguro): ManeraDeAcechar {
  return p.brinco < 0 ? EN_EL_SUELO : ACECHO.canguro;
}

/** ¿Golpea algún canguro a quien tiene los pies en (x, y, z)? Si lo que ocupan de alto se cruza y está cerca. */
export function golpeaCanguro(canguros: readonly Canguro[], tiempo: number, x: number, y: number, z: number, desvios?: Desvios): boolean {
  for (const c of canguros) {
    if (y < c.y - 0.3 || y > c.y + 5) continue;
    const p = conDesvio(posicionCanguro(c, tiempo), desvios?.get(c.id));
    const patas = c.y + p.salto;
    if (y >= patas + CANGUROS.alto || y + CONFIG.escalador.alto <= patas) continue;
    if (Math.hypot(p.x - x, p.z - z) <= CANGUROS.radioGolpe) return true;
  }
  return false;
}

/** ¿Anda algún canguro a menos de `radio` m de (x, y, z)? Para que se le oiga. */
export function canguroCerca(canguros: readonly Canguro[], tiempo: number, x: number, y: number, z: number, radio: number): boolean {
  for (const c of canguros) {
    if (Math.abs(c.y - y) > 3) continue;
    const p = posicionCanguro(c, tiempo);
    if (Math.hypot(p.x - x, p.z - z) < radio) return true;
  }
  return false;
}
