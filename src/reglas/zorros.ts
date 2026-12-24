/*
 * Los ZORROS de Rusia (decisión 146; como en el 2D, el animal que anda por la
 * pantalla de Rusia). LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Van AL TROTE, a trechos: un trecho trotando y se paran a escuchar, con las
 * orejas tiesas; y otra vez. Unos por la Plaza Roja y uno por cada galería de
 * San Basilio. Si te ven, vienen a por ti… y a unos metros SE AGACHAN (el
 * aviso: el lomo abajo y la cola tiesa) y SALTAN EN ARCO hacia donde estabas,
 * como cuando cazan en la nieve. Se esquiva apartándose a tiempo: caen donde
 * estabas, no donde estás. Si te pillan (en el salto o de cerca), quitan 20.
 *
 * Por dónde andan sale de la semilla y del tiempo: en una sala todos ven los
 * mismos y también golpean a los rivales del ordenador (de cerca: saltar solo
 * saltan sobre ti, que su acecho es tuyo, decisión 112).
 */
import { ACECHO, conDesvio, type Desvios, type ManeraDeAcechar } from './acecho.ts';
import { crearAzar, derivarSemilla, entre } from './azar.ts';
import { rectaQueCabe, trozoLibre, type Cuerpo, type Entorno } from './caminos.ts';
import { grosorSanBasilio } from './grosores.ts';
import { GALERIAS_RUSIA, PORTAL_LLEGADA_RUSIA, SAN_BASILIO, alturaSueloRusiaLocal, limiteRusiaLocal, type SanBasilio } from './rusia.ts';
import { SUELO_RUSIA, aMundoRusia } from './rusiaMarco.ts';

export const ZORROS = {
  /** Cuántos andan por la plaza (en cada galería, uno). */
  enLaPlaza: 7,
  /** Vida que quitan (como en el 2D, algo más: decisión 146). */
  danio: 20,
  /** Distancia (m, en horizontal) para que golpee y lo alto que llega (son bajitos: se les salta por encima). */
  radioGolpe: 0.8,
  alto: 0.7,
  /** El paseo: lo largo de cada trecho (m; se ajusta a su recta), lo que tarda en trotarlo y lo que se para a escuchar (s). */
  paseo: { largo: 6, dura: 2.2, escucha: 1.8 },
  /** A cuánto va su recta del borde de fuera de la galería (m). */
  delBorde: 1.1,
  /** Lo que ocupa uno (m), para no cruzar nada (decisión 086). */
  cuerpo: { radio: 0.5, alto: 0.8 } as Cuerpo,
  /**
   * EL SALTO: desde dónde salta (m, en horizontal) y desde cuánto se acerca,
   * lo que avisa agachado (s), lo rápido que vuela (m/s, en horizontal), lo
   * más lejos que llega (m), lo alto que sube el arco (m), lo gordo que es al
   * chocar con el cuerpo (m) y lo que espera para volver a saltar (s).
   */
  salto: { desde: 5, cerca: 1.6, amago: 0.7, rapidez: 8, llega: 5.5, alto: 1.4, radio: 0.6, espera: 3 },
} as const;

/** Por dónde andan los de la plaza: de la rampa del Portal de llegada al pie de la catedral, entre las casetas. */
export const PLAZA_ZORROS = { x0: -24, x1: 24, z0: PORTAL_LLEGADA_RUSIA.z + 24, z1: -SAN_BASILIO.abajo - 8 } as const;

type Punto = { x: number; z: number };

export interface Zorro {
  id: number;
  /** El suelo por el que anda (m del juego). */
  y: number;
  /** Su recta, de un extremo a otro (marco de Rusia). */
  desde: Punto;
  hasta: Punto;
  /** En qué momento de su ida y vuelta está al empezar (0-1). */
  fase: number;
}

/** Dónde está el zorro (en el mundo) y hacia dónde mira (rad, 0 = +z). */
export interface PosicionZorro {
  x: number;
  y: number;
  z: number;
  rumbo: number;
  /** Cómo va el trecho que trota (0-1) o, si está parado escuchando, −1. */
  paso: number;
}

/** El suelo y los límites de Rusia, en su marco (para las rectas). */
export function entornoRusia(t: SanBasilio): Entorno {
  const suelo = Object.assign((x: number, z: number, techo: number) => alturaSueloRusiaLocal(t, x, z, techo), {
    grosor: (x: number, z: number, arriba: number) => {
      const w = aMundoRusia(x, z);
      return grosorSanBasilio(t, w.x, w.z, arriba);
    },
  });
  return { suelo, limite: (p, y) => limiteRusiaLocal(t, p, y) };
}

/** Los zorros de una semilla: unos por la plaza (cada uno por su recta) y uno por cada galería. */
export function generarZorros(semilla: number, t: SanBasilio): Zorro[] {
  const azar = crearAzar(derivarSemilla(semilla, 5000 + t.indice));
  const zorros: Zorro[] = [];
  const nuevo = (y: number, r: { desde: Punto; hasta: Punto } | null) => {
    if (r) zorros.push({ id: t.indice * 100 + zorros.length, y, ...r, fase: azar() });
  };
  const en = entornoRusia(t);
  const Z = PLAZA_ZORROS;
  for (let i = 0; i < ZORROS.enLaPlaza; i++) {
    const r = rectaQueCabe(en, SUELO_RUSIA, ZORROS.cuerpo, () => {
      const l = entre(azar, 14, 28);
      // Más bien a lo largo de la plaza (la recta, cerca de la dirección de z).
      const angulo = Math.PI / 2 + entre(azar, -0.8, 0.8);
      const dx = (Math.cos(angulo) * l) / 2;
      const dz = (Math.sin(angulo) * l) / 2;
      const cx = entre(azar, Z.x0 + Math.abs(dx), Z.x1 - Math.abs(dx));
      const cz = entre(azar, Z.z0 + Math.abs(dz), Z.z1 - Math.abs(dz));
      return { desde: { x: cx - dx, z: cz - dz }, hasta: { x: cx + dx, z: cz + dz } };
    });
    nuevo(SUELO_RUSIA, r);
  }
  for (const g of GALERIAS_RUSIA) {
    const z = g.rect.z0 + ZORROS.delBorde;
    nuevo(g.y, trozoLibre(en, { x: g.rect.x0 + 1, z }, { x: g.rect.x1 - 1, z }, g.y, ZORROS.cuerpo, 6));
  }
  return zorros;
}

/** Dónde está el zorro en `tiempo` (s): trotando, escuchando, trotando…; en cada punta, mientras escucha, se da la vuelta. */
export function posicionZorro(c: Zorro, tiempo: number): PosicionZorro {
  const S = ZORROS.paseo;
  const dx = c.hasta.x - c.desde.x;
  const dz = c.hasta.z - c.desde.z;
  const n = Math.max(Math.round(Math.hypot(dx, dz) / S.largo), 1);
  const ciclo = S.dura + S.escucha;
  const vuelta = 2 * n * ciclo;
  const t = (((tiempo + c.fase * vuelta) % vuelta) + vuelta) % vuelta;
  const k = Math.min(Math.floor(t / ciclo), 2 * n - 1);
  const enCiclo = t - k * ciclo;
  const trota = enCiclo < S.dura;
  const paso = trota ? enCiclo / S.dura : -1;
  const avance = trota ? suave(paso) : 1;
  const hecho = k + avance;
  const s = (hecho <= n ? hecho : 2 * n - hecho) / n;
  const w = aMundoRusia(c.desde.x + dx * s, c.desde.z + dz * s);
  const giro = !trota && (k === n - 1 || k === 2 * n - 1) ? (enCiclo - S.dura) / S.escucha : 0;
  const rumbo = Math.atan2(dx, dz) + (k < n ? 0 : Math.PI) + Math.PI * giro * giro * (3 - 2 * giro);
  return { x: w.x, y: c.y, z: w.z, rumbo, paso };
}
/** De 0 a 1 acelerando en el primer 10 % y frenando en el último 10 %. */
function suave(q: number): number {
  const a = 0.1;
  const v = 1 / (1 - a);
  if (q < a) return (v * q * q) / (2 * a);
  if (q > 1 - a) return 1 - (v * (1 - q) ** 2) / (2 * a);
  return v * (q - a / 2);
}

/** Cómo acecha en este momento (decisión 112): escuchando, agachado o en el aire, no avanza por su cuenta (el salto lo mueve aparte). */
const QUIETO: ManeraDeAcechar = { ...ACECHO.zorro, rapidez: 0 };
export function maneraZorro(p: PosicionZorro, saltando = false): ManeraDeAcechar {
  return p.paso < 0 || saltando ? QUIETO : ACECHO.zorro;
}

/** ¿Golpea algún zorro a quien tiene los pies en (x, y, z)? Solo a su altura (saltando a tiempo, se le pasa por encima) y cerca. */
export function golpeaZorro(zorros: readonly Zorro[], tiempo: number, x: number, y: number, z: number, desvios?: Desvios, enElAire?: number | null): boolean {
  for (const c of zorros) {
    if (c.id === enElAire) continue; // el que salta golpea con el salto (pasoSalto)
    if (y < c.y - 0.3 || y > c.y + ZORROS.alto) continue;
    const p = conDesvio(posicionZorro(c, tiempo), desvios?.get(c.id));
    if (Math.hypot(p.x - x, p.z - z) <= ZORROS.radioGolpe) return true;
  }
  return false;
}

/** ¿Anda algún zorro a menos de `radio` m de (x, y, z)? Para que se le oiga. */
export function zorroCerca(zorros: readonly Zorro[], tiempo: number, x: number, y: number, z: number, radio: number): boolean {
  for (const c of zorros) {
    if (Math.abs(c.y - y) > 3) continue;
    const p = posicionZorro(c, tiempo);
    if (Math.hypot(p.x - x, p.z - z) < radio) return true;
  }
  return false;
}

/* ---------- El salto ---------- */

/**
 * El salto de los zorros a un jugador (cada jugador el suyo, como su
 * acecho): `nada`; `agacha`, el zorro agazapado (`t` s); o `vuela`, en el
 * aire de (x0, z0) a (x1, z1), que tarda `dura` s; (x, y, z) es dónde va.
 */
export interface Salto {
  fase: 'nada' | 'agacha' | 'vuela';
  t: number;
  /** El zorro que salta (su id). */
  zorro: number | null;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  /** El suelo del que sale y al que cae (m del juego). */
  suelo: number;
  dura: number;
  x: number;
  y: number;
  z: number;
  /** Lo que falta para poder volver a saltar (s). */
  espera: number;
}

export function crearSalto(): Salto {
  return { fase: 'nada', t: 0, zorro: null, x0: 0, z0: 0, x1: 0, z1: 0, suelo: 0, dura: 0, x: 0, y: 0, z: 0, espera: 0 };
}

/** Lo que ha pasado en un paso: se agacha, salta, te pilla o cae sin pillarte (y dónde ha caído). */
export interface PasoSalto {
  agacha: boolean;
  salta: boolean;
  acierta: boolean;
  cae: boolean;
  /** Al acabar el salto (acierta o cae): qué zorro y dónde se queda (en el mundo). */
  queda?: { id: number; x: number; z: number };
}

/** El cuerpo del jugador: lo alto desde los pies (m). */
const CUERPO_ALTO = 1.8;

/**
 * Un paso. `cazador`: el zorro que te persigue ahora (donde está, con su
 * desvío), o null si no es un zorro. `jugador`: dónde tiene los pies (null si
 * no se le puede saltar: sin vida, en un viaje…). `puedeIr(x, z, y)`: si el
 * zorro puede estar ahí (su mismo suelo y nada que choque): cae como mucho
 * hasta donde puede.
 */
export function pasoSalto(
  e: Salto,
  cazador: { id: number; x: number; y: number; z: number } | null,
  jugador: { x: number; y: number; z: number } | null,
  paso: number,
  puedeIr: (x: number, z: number, y: number) => boolean = () => true,
): PasoSalto {
  const r: PasoSalto = { agacha: false, salta: false, acierta: false, cae: false };
  const S = ZORROS.salto;
  e.espera = Math.max(e.espera - paso, 0);
  if (e.fase === 'nada') {
    if (!cazador || !jugador || e.espera > 0 || Math.abs(jugador.y - cazador.y) > ACECHO.desnivel) return r;
    const d = Math.hypot(jugador.x - cazador.x, jugador.z - cazador.z);
    if (d > S.desde || d < S.cerca) return r;
    Object.assign(e, { fase: 'agacha', t: 0, zorro: cazador.id });
    r.agacha = true;
    return r;
  }
  if (e.fase === 'agacha') {
    // Si deja de perseguirte (te ha perdido, lo ha espantado el lobo…), no salta.
    if (!cazador || cazador.id !== e.zorro || !jugador) {
      Object.assign(e, { fase: 'nada', zorro: null, espera: S.espera / 2 });
      return r;
    }
    e.t += paso;
    if (e.t < S.amago) return r;
    // ¡Salta! Hacia donde estás ahora (como mucho, `llega` m y hasta donde puede caer): si te apartas, cae en vacío.
    const hx = jugador.x - cazador.x;
    const hz = jugador.z - cazador.z;
    const h = Math.hypot(hx, hz) || 1;
    let largo = Math.min(h, S.llega);
    while (largo > 0.5 && !puedeIr(cazador.x + (hx / h) * largo, cazador.z + (hz / h) * largo, cazador.y)) largo -= 0.25;
    largo = Math.max(largo, 0.5);
    Object.assign(e, {
      fase: 'vuela',
      t: 0,
      x0: cazador.x,
      z0: cazador.z,
      x1: cazador.x + (hx / h) * largo,
      z1: cazador.z + (hz / h) * largo,
      suelo: cazador.y,
      dura: Math.max(largo / S.rapidez, 0.35),
      x: cazador.x,
      y: cazador.y,
      z: cazador.z,
    });
    r.salta = true;
    return r;
  }
  // Vuela en arco: avanza y mira si te da (en el cilindro del cuerpo).
  e.t += paso;
  const q = Math.min(e.t / e.dura, 1);
  e.x = e.x0 + (e.x1 - e.x0) * q;
  e.z = e.z0 + (e.z1 - e.z0) * q;
  e.y = e.suelo + 4 * S.alto * q * (1 - q);
  const acierta = jugador !== null && e.y + 0.3 >= jugador.y && e.y <= jugador.y + CUERPO_ALTO && Math.hypot(e.x - jugador.x, e.z - jugador.z) <= S.radio;
  if (acierta || q >= 1) {
    r.queda = { id: e.zorro!, x: e.x, z: e.z };
    Object.assign(e, { fase: 'nada', zorro: null, espera: S.espera, y: e.suelo });
    if (acierta) r.acierta = true;
    else r.cae = true;
  }
  return r;
}

/** Todo a su sitio (al volver a empezar o al cambiar de pantalla). */
export function reiniciarSalto(e: Salto): void {
  Object.assign(e, crearSalto());
}
