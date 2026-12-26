/*
 * Los PANDAS de China (decisión 151). LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Andan despacio, a trechos, y se SIENTAN a comer bambú. Unos por el pueblo y
 * uno por cada adarve de la Muralla. Si te ven, vienen a por ti… y a unos
 * metros SE HACEN UNA BOLA (el aviso) y RUEDAN en línea recta hacia donde
 * estabas, y más allá: echarse atrás no vale. Se esquiva apartándose de lado o
 * saltando por encima. Si te pillan (rodando o de cerca), quitan 20.
 *
 * Por dónde andan sale de la semilla y del tiempo: en una sala todos ven los
 * mismos y también golpean a los rivales del ordenador (de cerca: rodar solo
 * ruedan hacia ti, que su acecho es tuyo, decisión 112).
 */
import { ACECHO, conDesvio, type Desvios, type ManeraDeAcechar } from './acecho.ts';
import { crearAzar, derivarSemilla, entre } from './azar.ts';
import { rectaQueCabe, trozoLibre, type Cuerpo, type Entorno } from './caminos.ts';
import { ADARVES_CHINA, PORTAL_LLEGADA_CHINA, alturaSueloChinaLocal, limiteChinaLocal, type Muralla } from './china.ts';
import { SUELO_CHINA, aMundoChina } from './chinaMarco.ts';
import { grosorMuralla } from './grosores.ts';

export const PANDAS = {
  /** Cuántos andan por el pueblo (en cada adarve, uno). */
  enElPueblo: 7,
  /** Vida que quitan. */
  danio: 20,
  /** Distancia (m, en horizontal) para que golpee de cerca y lo alto que llega (saltando se le pasa por encima). */
  radioGolpe: 0.95,
  alto: 1.1,
  /** El paseo: lo largo de cada trecho (m; se ajusta a su recta), lo que tarda en andarlo y lo que se sienta a comer (s). */
  paseo: { largo: 4.5, dura: 3, come: 3.2 },
  /** A cuánto va su recta del borde de fuera del adarve (m): por dentro de las almenas. */
  delBorde: 1.75,
  /** Lo que ocupa uno (m), para no cruzar nada (decisión 086). */
  cuerpo: { radio: 0.65, alto: 1.1 } as Cuerpo,
  /**
   * RODAR: desde dónde (m, en horizontal) y desde cuánto se acerca, lo que
   * avisa hecho una bola (s), lo rápido que rueda (m/s), lo lejos que llega
   * (m), lo alta que es la bola (con los pies por encima, no te da), lo gorda
   * que es al chocar con el cuerpo (m) y lo que se queda mareado (s).
   */
  rueda: { desde: 7, cerca: 2, amago: 0.75, rapidez: 9, llega: 10, alto: 0.95, radio: 0.85, espera: 3.2 },
} as const;

/** Por dónde andan los del pueblo: de la rampa del Portal de llegada al pie de la montaña. */
export const ZONA_PANDAS = { x0: -30, x1: 30, z0: PORTAL_LLEGADA_CHINA.z + 24, z1: -47 } as const;

type Punto = { x: number; z: number };

export interface Panda {
  id: number;
  /** El suelo por el que anda (m del juego). */
  y: number;
  /** Su recta, de un extremo a otro (marco de China). */
  desde: Punto;
  hasta: Punto;
  /** En qué momento de su ida y vuelta está al empezar (0-1). */
  fase: number;
}

/** Dónde está el panda (en el mundo) y hacia dónde mira (rad, 0 = +z). */
export interface PosicionPanda {
  x: number;
  y: number;
  z: number;
  rumbo: number;
  /** Cómo va el trecho que anda (0-1) o, si está sentado comiendo, −1. */
  paso: number;
}

/** El suelo y los límites de China, en su marco (para las rectas). */
export function entornoChina(t: Muralla): Entorno {
  const suelo = Object.assign((x: number, z: number, techo: number) => alturaSueloChinaLocal(t, x, z, techo), {
    grosor: (x: number, z: number, arriba: number) => {
      const w = aMundoChina(x, z);
      return grosorMuralla(t, w.x, w.z, arriba);
    },
  });
  return { suelo, limite: (p, y) => limiteChinaLocal(p, y) };
}

/** Los pandas de una semilla: unos por el pueblo (cada uno por su recta) y uno por cada adarve. */
export function generarPandas(semilla: number, t: Muralla): Panda[] {
  const azar = crearAzar(derivarSemilla(semilla, 5000 + t.indice));
  const pandas: Panda[] = [];
  const nuevo = (y: number, r: { desde: Punto; hasta: Punto } | null) => {
    if (r) pandas.push({ id: t.indice * 100 + pandas.length, y, ...r, fase: azar() });
  };
  const en = entornoChina(t);
  const Z = ZONA_PANDAS;
  for (let i = 0; i < PANDAS.enElPueblo; i++) {
    const r = rectaQueCabe(en, SUELO_CHINA, PANDAS.cuerpo, () => {
      const l = entre(azar, 10, 20);
      const angulo = entre(azar, 0, Math.PI);
      const dx = (Math.cos(angulo) * l) / 2;
      const dz = (Math.sin(angulo) * l) / 2;
      const cx = entre(azar, Z.x0 + Math.abs(dx), Z.x1 - Math.abs(dx));
      // Repartidos: cada uno, en su trozo del pueblo.
      const trozo = (Z.z1 - Z.z0 - 2 * Math.abs(dz)) / PANDAS.enElPueblo;
      const cz = Z.z0 + Math.abs(dz) + (i + azar()) * trozo;
      return { desde: { x: cx - dx, z: cz - dz }, hasta: { x: cx + dx, z: cz + dz } };
    }, 60);
    nuevo(SUELO_CHINA, r);
  }
  for (const a of ADARVES_CHINA) {
    const z = a.rect.z0 + PANDAS.delBorde;
    nuevo(a.y, trozoLibre(en, { x: a.rect.x0 + 1.5, z }, { x: a.rect.x1 - 1.5, z }, a.y, PANDAS.cuerpo, 6));
  }
  return pandas;
}

/** Dónde está el panda en `tiempo` (s): andando, comiendo, andando…; en cada punta, al levantarse, se da la vuelta. */
export function posicionPanda(c: Panda, tiempo: number): PosicionPanda {
  const S = PANDAS.paseo;
  const dx = c.hasta.x - c.desde.x;
  const dz = c.hasta.z - c.desde.z;
  const n = Math.max(Math.round(Math.hypot(dx, dz) / S.largo), 1);
  const ciclo = S.dura + S.come;
  const vuelta = 2 * n * ciclo;
  const t = (((tiempo + c.fase * vuelta) % vuelta) + vuelta) % vuelta;
  const k = Math.min(Math.floor(t / ciclo), 2 * n - 1);
  const enCiclo = t - k * ciclo;
  const anda = enCiclo < S.dura;
  const paso = anda ? enCiclo / S.dura : -1;
  const hecho = k + (anda ? paso * paso * (3 - 2 * paso) : 1);
  const s = (hecho <= n ? hecho : 2 * n - hecho) / n;
  const w = aMundoChina(c.desde.x + dx * s, c.desde.z + dz * s);
  const giro = !anda && (k === n - 1 || k === 2 * n - 1) ? (enCiclo - S.dura) / S.come : 0;
  const rumbo = Math.atan2(dx, dz) + (k < n ? 0 : Math.PI) + Math.PI * giro * giro * (3 - 2 * giro);
  return { x: w.x, y: c.y, z: w.z, rumbo, paso };
}

/** Cómo acecha en este momento (decisión 112): hecho una bola, no avanza por su cuenta (rodando lo mueve `pasoRodar`). Sentado sí: se levanta y viene. */
const QUIETO: ManeraDeAcechar = { ...ACECHO.panda, rapidez: 0 };
export function maneraPanda(rodando = false): ManeraDeAcechar {
  return rodando ? QUIETO : ACECHO.panda;
}

/** ¿Golpea algún panda a quien tiene los pies en (x, y, z)? Solo a su altura y cerca. `rodando`: el que rueda golpea con `pasoRodar`. */
export function golpeaPanda(pandas: readonly Panda[], tiempo: number, x: number, y: number, z: number, desvios?: Desvios, rodando?: number | null): boolean {
  for (const c of pandas) {
    if (c.id === rodando) continue;
    if (y < c.y - 0.3 || y > c.y + PANDAS.alto) continue;
    const p = conDesvio(posicionPanda(c, tiempo), desvios?.get(c.id));
    if (Math.hypot(p.x - x, p.z - z) <= PANDAS.radioGolpe) return true;
  }
  return false;
}

/** ¿Hay algún panda a menos de `radio` m de (x, y, z)? Para que se le oiga masticar. */
export function pandaCerca(pandas: readonly Panda[], tiempo: number, x: number, y: number, z: number, radio: number): boolean {
  for (const c of pandas) {
    if (Math.abs(c.y - y) > 3) continue;
    const p = posicionPanda(c, tiempo);
    if (Math.hypot(p.x - x, p.z - z) < radio) return true;
  }
  return false;
}

/* ---------- Rodar ---------- */

/**
 * El rodar de los pandas hacia un jugador (cada jugador el suyo, como su
 * acecho): `nada`; `bola`, haciéndose una bola (`t` s); o `rueda`, de
 * (x0, z0) a (x1, z1), que tarda `dura` s; (x, y, z) es dónde va.
 */
export interface Rodar {
  fase: 'nada' | 'bola' | 'rueda';
  t: number;
  /** El panda que rueda (su id). */
  panda: number | null;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  dura: number;
  x: number;
  y: number;
  z: number;
  /** Lo que falta para poder volver a rodar (s). */
  espera: number;
}

export function crearRodar(): Rodar {
  return { fase: 'nada', t: 0, panda: null, x0: 0, z0: 0, x1: 0, z1: 0, dura: 0, x: 0, y: 0, z: 0, espera: 0 };
}

/** Lo que ha pasado en un paso: se hace una bola, echa a rodar, te pilla o se para sin pillarte (y dónde). */
export interface PasoRodar {
  avisa: boolean;
  rueda: boolean;
  acierta: boolean;
  para: boolean;
  /** Al acabar (te pilla o se para): qué panda y dónde se queda (en el mundo). */
  queda?: { id: number; x: number; z: number };
}

/**
 * Un paso. `cazador`: el panda que te persigue ahora (donde está, con su
 * desvío), o null si no es un panda. `jugador`: dónde tiene los pies (null si
 * no se le puede golpear). `puedeIr(x, z, y)`: si el panda puede estar ahí (su
 * mismo suelo y nada que choque): rueda como mucho hasta donde puede.
 */
export function pasoRodar(
  e: Rodar,
  cazador: { id: number; x: number; y: number; z: number } | null,
  jugador: { x: number; y: number; z: number } | null,
  paso: number,
  puedeIr: (x: number, z: number, y: number) => boolean = () => true,
): PasoRodar {
  const r: PasoRodar = { avisa: false, rueda: false, acierta: false, para: false };
  const S = PANDAS.rueda;
  e.espera = Math.max(e.espera - paso, 0);
  if (e.fase === 'nada') {
    if (!cazador || !jugador || e.espera > 0 || Math.abs(jugador.y - cazador.y) > ACECHO.desnivel) return r;
    const d = Math.hypot(jugador.x - cazador.x, jugador.z - cazador.z);
    if (d > S.desde || d < S.cerca) return r;
    Object.assign(e, { fase: 'bola', t: 0, panda: cazador.id });
    r.avisa = true;
    return r;
  }
  if (e.fase === 'bola') {
    // Si deja de perseguirte (te ha perdido, lo ha espantado el lobo…), se estira y ya está.
    if (!cazador || cazador.id !== e.panda || !jugador) {
      Object.assign(e, { fase: 'nada', panda: null, espera: S.espera / 2 });
      return r;
    }
    e.t += paso;
    if (e.t < S.amago) return r;
    // ¡Rueda! Recto hacia donde estás ahora y más allá, hasta donde llegue o hasta que algo le pare.
    const hx = jugador.x - cazador.x;
    const hz = jugador.z - cazador.z;
    const h = Math.hypot(hx, hz) || 1;
    let largo = 0;
    while (largo < S.llega && puedeIr(cazador.x + (hx / h) * (largo + 0.25), cazador.z + (hz / h) * (largo + 0.25), cazador.y)) largo += 0.25;
    if (largo < 0.5) {
      // Con algo pegado delante no puede rodar.
      Object.assign(e, { fase: 'nada', panda: null, espera: S.espera / 2 });
      return r;
    }
    Object.assign(e, { fase: 'rueda', t: 0, x0: cazador.x, z0: cazador.z, x1: cazador.x + (hx / h) * largo, z1: cazador.z + (hz / h) * largo, dura: largo / S.rapidez, x: cazador.x, y: cazador.y, z: cazador.z });
    r.rueda = true;
    return r;
  }
  e.t += paso;
  const q = Math.min(e.t / e.dura, 1);
  e.x = e.x0 + (e.x1 - e.x0) * q;
  e.z = e.z0 + (e.z1 - e.z0) * q;
  const acierta = jugador !== null && jugador.y >= e.y - 0.5 && jugador.y < e.y + S.alto && Math.hypot(e.x - jugador.x, e.z - jugador.z) <= S.radio;
  if (acierta || q >= 1) {
    r.queda = { id: e.panda!, x: e.x, z: e.z };
    Object.assign(e, { fase: 'nada', panda: null, espera: S.espera });
    if (acierta) r.acierta = true;
    else r.para = true;
  }
  return r;
}

/** Todo a su sitio (al volver a empezar o al cambiar de pantalla). */
export function reiniciarRodar(e: Rodar): void {
  Object.assign(e, crearRodar());
}
