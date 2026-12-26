/*
 * Los JAGUARES de México (decisión 153; como en el 2D, el animal que anda por
 * Chichén Itzá). LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Rondan despacio y se echan a descansar: unos por la explanada y uno por cada
 * terraza de la pirámide. Si te ven, te acechan, y lo hacen como los de verdad:
 * SOLO SE ACERCAN CUANDO NO LOS MIRAS. Si giras la cámara y lo tienes delante,
 * se queda quieto, agachado (y así no te hace nada: ni al pasar a su lado); si
 * le das la espalda, vuelve a venir. Si le aguantas la mirada un rato, se
 * cansa y se va. Si te pillan, quitan 20.
 *
 * Por dónde rondan sale de la semilla y del tiempo: en una sala todos ven los
 * mismos y también golpean a los rivales del ordenador (el acecho es tuyo,
 * decisión 112).
 */
import { ACECHO, conDesvio, type Desvios, type ManeraDeAcechar } from './acecho.ts';
import { crearAzar, derivarSemilla, entre } from './azar.ts';
import { rectaQueCabe, trozoLibre, type Cuerpo, type Entorno } from './caminos.ts';
import { grosorKukulcan } from './grosores.ts';
import { PARTES_KUKULCAN, PORTAL_LLEGADA_MEXICO, TERRAZAS_MEXICO, alturaSueloMexicoLocal, limiteMexicoLocal, type Kukulcan } from './mexico.ts';
import { SUELO_MEXICO, aMundoMexico } from './mexicoMarco.ts';

export const JAGUARES = {
  /** Cuántos rondan por la explanada (en cada terraza, uno). */
  enLaExplanada: 6,
  /** Vida que quitan (como en el 2D). */
  danio: 20,
  /** Distancia (m, en horizontal) para que golpee y lo alto que llega (saltando se le pasa por encima). */
  radioGolpe: 1.05,
  alto: 1,
  /** La ronda: lo largo de cada trecho (m; se ajusta a su recta), lo que tarda en andarlo y lo que se echa a descansar (s). */
  paseo: { largo: 6, dura: 3.4, descansa: 2.6 },
  /** En la terraza: a cuánto va su recta del borde y hasta dónde llega a cada lado (m). */
  delBorde: 11.5,
  enTerraza: 15,
  /** Lo que ocupa uno (m), para no cruzar nada (decisión 086). */
  cuerpo: { radio: 0.75, alto: 1 } as Cuerpo,
  /** Lo que cuenta como mirarlo: a menos de esto (rad) de hacia donde apunta la cámara, a cada lado. */
  mirada: 1.05,
} as const;

/** Por dónde rondan los de la explanada: de la rampa del Portal de llegada al pie de la pirámide. */
export const ZONA_JAGUARES = { x0: -30, x1: 26, z0: PORTAL_LLEGADA_MEXICO.z + 26, z1: PARTES_KUKULCAN[0]!.z - 8 } as const;

type Punto = { x: number; z: number };

export interface Jaguar {
  id: number;
  /** El suelo por el que anda (m del juego). */
  y: number;
  /** Su recta, de un extremo a otro (marco de México). */
  desde: Punto;
  hasta: Punto;
  /** En qué momento de su ida y vuelta está al empezar (0-1). */
  fase: number;
}

/** Dónde está el jaguar (en el mundo) y hacia dónde mira (rad, 0 = +z). */
export interface PosicionJaguar {
  x: number;
  y: number;
  z: number;
  rumbo: number;
  /** Cómo va el trecho que anda (0-1) o, si está echado, descansando, −1. */
  paso: number;
}

/** El suelo y los límites de México, en su marco (para las rectas). */
export function entornoMexico(t: Kukulcan): Entorno {
  const suelo = Object.assign((x: number, z: number, techo: number) => alturaSueloMexicoLocal(t, x, z, techo), {
    grosor: (x: number, z: number, arriba: number) => {
      const w = aMundoMexico(x, z);
      return grosorKukulcan(t, w.x, w.z, arriba);
    },
  });
  return { suelo, limite: (p, y) => limiteMexicoLocal(p, y) };
}

/** Los jaguares de una semilla: unos por la explanada (cada uno por su recta) y uno por cada terraza. */
export function generarJaguares(semilla: number, t: Kukulcan): Jaguar[] {
  const azar = crearAzar(derivarSemilla(semilla, 5000 + t.indice));
  const jaguares: Jaguar[] = [];
  const nuevo = (y: number, r: { desde: Punto; hasta: Punto } | null) => {
    if (r) jaguares.push({ id: t.indice * 100 + jaguares.length, y, ...r, fase: azar() });
  };
  const en = entornoMexico(t);
  const Z = ZONA_JAGUARES;
  for (let i = 0; i < JAGUARES.enLaExplanada; i++) {
    const r = rectaQueCabe(en, SUELO_MEXICO, JAGUARES.cuerpo, () => {
      const l = entre(azar, 10, 20);
      const angulo = entre(azar, 0, Math.PI);
      const dx = (Math.cos(angulo) * l) / 2;
      const dz = (Math.sin(angulo) * l) / 2;
      const cx = entre(azar, Z.x0 + Math.abs(dx), Z.x1 - Math.abs(dx));
      // Repartidos: cada uno, en su trozo de la explanada.
      const trozo = (Z.z1 - Z.z0 - 2 * Math.abs(dz)) / JAGUARES.enLaExplanada;
      const cz = Z.z0 + Math.abs(dz) + (i + azar()) * trozo;
      return { desde: { x: cx - dx, z: cz - dz }, hasta: { x: cx + dx, z: cz + dz } };
    }, 60);
    nuevo(SUELO_MEXICO, r);
  }
  for (const a of TERRAZAS_MEXICO) {
    // Por el fondo de la terraza, cerca de la pared por la que se sigue subiendo.
    const z = a.rect.z0 + JAGUARES.delBorde;
    nuevo(a.y, trozoLibre(en, { x: -JAGUARES.enTerraza, z }, { x: JAGUARES.enTerraza, z }, a.y, JAGUARES.cuerpo, 6));
  }
  return jaguares;
}

/** Dónde está el jaguar en `tiempo` (s): andando, echado, andando…; en cada punta, al levantarse, se da la vuelta. */
export function posicionJaguar(c: Jaguar, tiempo: number): PosicionJaguar {
  const S = JAGUARES.paseo;
  const dx = c.hasta.x - c.desde.x;
  const dz = c.hasta.z - c.desde.z;
  const n = Math.max(Math.round(Math.hypot(dx, dz) / S.largo), 1);
  const ciclo = S.dura + S.descansa;
  const vuelta = 2 * n * ciclo;
  const t = (((tiempo + c.fase * vuelta) % vuelta) + vuelta) % vuelta;
  const k = Math.min(Math.floor(t / ciclo), 2 * n - 1);
  const enCiclo = t - k * ciclo;
  const anda = enCiclo < S.dura;
  const paso = anda ? enCiclo / S.dura : -1;
  const hecho = k + (anda ? paso * paso * (3 - 2 * paso) : 1);
  const s = (hecho <= n ? hecho : 2 * n - hecho) / n;
  const w = aMundoMexico(c.desde.x + dx * s, c.desde.z + dz * s);
  const giro = !anda && (k === n - 1 || k === 2 * n - 1) ? (enCiclo - S.dura) / S.descansa : 0;
  const rumbo = Math.atan2(dx, dz) + (k < n ? 0 : Math.PI) + Math.PI * giro * giro * (3 - 2 * giro);
  return { x: w.x, y: c.y, z: w.z, rumbo, paso };
}

/**
 * ¿Lo estás mirando? `giro`: el de la cámara (Math.PI mira a +z). Cuenta lo
 * que tienes DELANTE, desde donde estás tú: lo que viene por tu espalda, aunque
 * salga en la pantalla, no lo miras.
 */
export function loMiras(yo: { x: number; z: number }, giro: number, p: { x: number; z: number }): boolean {
  const dx = p.x - yo.x;
  const dz = p.z - yo.z;
  const lejos = Math.hypot(dx, dz);
  if (lejos < 0.01) return true;
  return (-Math.sin(giro) * dx - Math.cos(giro) * dz) / lejos >= Math.cos(JAGUARES.mirada);
}

/** Cómo acecha en este momento (decisión 112): si es el que te persigue y lo miras, no avanza. */
const QUIETO: ManeraDeAcechar = { ...ACECHO.jaguar, rapidez: 0 };
export function maneraJaguar(quieto = false): ManeraDeAcechar {
  return quieto ? QUIETO : ACECHO.jaguar;
}

/** ¿Golpea algún jaguar a quien tiene los pies en (x, y, z)? Solo a su altura y cerca. `quieto`: el que está clavado porque lo miras no hace nada. */
export function golpeaJaguar(jaguares: readonly Jaguar[], tiempo: number, x: number, y: number, z: number, desvios?: Desvios, quieto?: number | null): boolean {
  for (const c of jaguares) {
    if (c.id === quieto) continue;
    if (y < c.y - 0.3 || y > c.y + JAGUARES.alto) continue;
    const p = conDesvio(posicionJaguar(c, tiempo), desvios?.get(c.id));
    if (Math.hypot(p.x - x, p.z - z) <= JAGUARES.radioGolpe) return true;
  }
  return false;
}
