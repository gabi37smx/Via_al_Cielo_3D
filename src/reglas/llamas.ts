/*
 * Las LLAMAS de Machu Picchu (decisión 145; como en el 2D, donde quitan 20).
 * LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Van AL PASO, tranquilas: un trecho andando y se paran a pastar con la cabeza
 * abajo; y otra vez. Unas por el camino inca y la plaza, y una por cada andén
 * del Huayna Picchu. Son altas: para pasarles por encima hay que saltar
 * a tiempo. Si te ven, vienen a por ti despacio (se las deja atrás andando)… pero
 * a unos metros SE PLANTAN, echan la cabeza atrás y te ESCUPEN: el escupitajo
 * va recto hacia donde estabas y se esquiva apartándose a tiempo.
 *
 * Por dónde andan sale de la semilla y del tiempo: en una sala todos ven las
 * mismas y también golpean a los rivales del ordenador (de cerca: escupir solo
 * escupen a ti, que su acecho es tuyo, decisión 112).
 */
import { ACECHO, conDesvio, type Desvios, type ManeraDeAcechar } from './acecho.ts';
import { crearAzar, derivarSemilla, entre } from './azar.ts';
import { rectaQueCabe, trozoLibre, type Cuerpo, type Entorno } from './caminos.ts';
import { grosorHuayna } from './grosores.ts';
import { ANDENES_MACHU_PICCHU, HUAYNA, PORTADA, PORTAL_LLEGADA_MACHU_PICCHU, alturaSueloMachuPicchuLocal, limiteMachuPicchuLocal, type Huayna } from './machuPicchu.ts';
import { SUELO_MACHU_PICCHU, aMundoMachuPicchu } from './machuPicchuMarco.ts';

export const LLAMAS = {
  /** Cuántas andan por el camino y por la plaza (en cada andén, una). */
  enElCamino: 4,
  enLaPlaza: 5,
  /** Vida que quitan de cerca (como en el 2D). */
  danio: 20,
  /** Distancia (m, en horizontal) para que golpee y lo alto que llega (son altas: hay que saltar a tiempo). */
  radioGolpe: 1,
  alto: 1.7,
  /** El paseo: lo largo de cada trecho (m; se ajusta a su recta), lo que tarda en andarlo y lo que pasta (s). */
  paseo: { largo: 5, dura: 4.2, pasta: 2.6 },
  /** A cuánto va su recta del borde de fuera del andén (m): pegado a la pared o en el borde, pasa sin tocar. */
  delBorde: 1.7,
  /** Lo que ocupa una (m), para no cruzar nada (decisión 086). */
  cuerpo: { radio: 0.65, alto: 1.7 } as Cuerpo,
  /**
   * EL ESCUPITAJO: desde dónde escupe (m, en horizontal) y desde cuánto se
   * acerca, lo que avisa con la cabeza atrás (s), lo rápido que va (m/s), lo
   * más lejos que llega (m), lo que quita, lo gordo que es al chocar con el
   * cuerpo (m) y lo que espera para volver a escupir (s).
   */
  escupe: { desde: 5.5, cerca: 1.4, amago: 0.75, rapidez: 13, llega: 8, danio: 20, radio: 0.5, espera: 3.2 },
  /** A qué altura le sale el escupitajo de la boca (m, sobre sus patas) y lo que se adelanta del centro. */
  boca: { alto: 1.75, delante: 0.8 },
} as const;

/** Por dónde andan las del camino (del Portal de llegada a la portada) y las de la plaza (de la portada al pie del pico). */
export const CAMINO_LLAMAS = { x0: -12, x1: 12, z0: PORTAL_LLEGADA_MACHU_PICCHU.z + 22, z1: PORTADA.z - 4 } as const;
export const PLAZA_LLAMAS = { x0: -18, x1: 18, z0: PORTADA.z + 4, z1: -HUAYNA.abajo - 8 } as const;

type Punto = { x: number; z: number };

export interface Llama {
  id: number;
  /** El suelo por el que anda (m del juego). */
  y: number;
  /** Su recta, de un extremo a otro (marco de Machu Picchu). */
  desde: Punto;
  hasta: Punto;
  /** En qué momento de su ida y vuelta está al empezar (0-1). */
  fase: number;
}

/** Dónde está la llama (en el mundo) y hacia dónde mira (rad, 0 = +z). */
export interface PosicionLlama {
  x: number;
  y: number;
  z: number;
  rumbo: number;
  /** Cómo va el trecho que anda (0-1) o, si está pastando, −1. */
  paso: number;
}

/** El suelo y los límites de Machu Picchu, en su marco (para las rectas). */
export function entornoMachuPicchu(t: Huayna): Entorno {
  const suelo = Object.assign((x: number, z: number, techo: number) => alturaSueloMachuPicchuLocal(t, x, z, techo), {
    grosor: (x: number, z: number, arriba: number) => {
      const w = aMundoMachuPicchu(x, z);
      return grosorHuayna(t, w.x, w.z, arriba);
    },
  });
  return { suelo, limite: (p, y) => limiteMachuPicchuLocal(p, y) };
}

/** Las llamas de una semilla: unas por el camino, otras por la plaza (cada una por su recta) y una por cada andén. */
export function generarLlamas(semilla: number, t: Huayna): Llama[] {
  const azar = crearAzar(derivarSemilla(semilla, 5000 + t.indice));
  const llamas: Llama[] = [];
  const nueva = (y: number, r: { desde: Punto; hasta: Punto } | null) => {
    if (r) llamas.push({ id: t.indice * 100 + llamas.length, y, ...r, fase: azar() });
  };
  const en = entornoMachuPicchu(t);
  const poner = (zona: { x0: number; x1: number; z0: number; z1: number }, cuantas: number, largo: readonly [number, number]) => {
    for (let i = 0; i < cuantas; i++) {
      const r = rectaQueCabe(en, SUELO_MACHU_PICCHU, LLAMAS.cuerpo, () => {
        const l = Math.min(entre(azar, largo[0], largo[1]), zona.z1 - zona.z0 - 1);
        // Más bien a lo largo del camino (la recta, cerca de la dirección de z).
        const angulo = Math.PI / 2 + entre(azar, -0.9, 0.9);
        const dx = (Math.cos(angulo) * l) / 2;
        const dz = (Math.sin(angulo) * l) / 2;
        const cx = entre(azar, zona.x0 + Math.abs(dx), zona.x1 - Math.abs(dx));
        const cz = entre(azar, zona.z0 + Math.abs(dz), zona.z1 - Math.abs(dz));
        return { desde: { x: cx - dx, z: cz - dz }, hasta: { x: cx + dx, z: cz + dz } };
      });
      nueva(SUELO_MACHU_PICCHU, r);
    }
  };
  poner(CAMINO_LLAMAS, LLAMAS.enElCamino, [14, 26]);
  poner(PLAZA_LLAMAS, LLAMAS.enLaPlaza, [12, 22]);
  for (const b of ANDENES_MACHU_PICCHU) {
    const z = b.rect.z0 + LLAMAS.delBorde;
    nueva(b.y, trozoLibre(en, { x: b.rect.x0 + 1, z }, { x: b.rect.x1 - 1, z }, b.y, LLAMAS.cuerpo, 6));
  }
  return llamas;
}

/** Dónde está la llama en `tiempo` (s): andando, pastando, andando…; en cada punta, mientras pasta, se da la vuelta. */
export function posicionLlama(c: Llama, tiempo: number): PosicionLlama {
  const S = LLAMAS.paseo;
  const dx = c.hasta.x - c.desde.x;
  const dz = c.hasta.z - c.desde.z;
  const n = Math.max(Math.round(Math.hypot(dx, dz) / S.largo), 1);
  const ciclo = S.dura + S.pasta;
  const vuelta = 2 * n * ciclo;
  const t = (((tiempo + c.fase * vuelta) % vuelta) + vuelta) % vuelta;
  const k = Math.min(Math.floor(t / ciclo), 2 * n - 1);
  const enCiclo = t - k * ciclo;
  const andando = enCiclo < S.dura;
  const paso = andando ? enCiclo / S.dura : -1;
  // Al paso, a la misma marcha: arranca y para en un momento.
  const avance = andando ? suave(paso) : 1;
  const hecho = k + avance;
  const s = (hecho <= n ? hecho : 2 * n - hecho) / n;
  const w = aMundoMachuPicchu(c.desde.x + dx * s, c.desde.z + dz * s);
  const giro = !andando && (k === n - 1 || k === 2 * n - 1) ? (enCiclo - S.dura) / S.pasta : 0;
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

/** Cómo acecha en este momento (decisión 112): pastando o escupiendo, se queda donde está (pero te mira). */
const PLANTADA: ManeraDeAcechar = { ...ACECHO.llama, rapidez: 0 };
export function maneraLlama(p: PosicionLlama, escupiendo = false): ManeraDeAcechar {
  return p.paso < 0 || escupiendo ? PLANTADA : ACECHO.llama;
}

/** ¿Golpea alguna llama a quien tiene los pies en (x, y, z)? Solo a su altura (saltando a tiempo, se le pasa por encima) y cerca. */
export function golpeaLlama(llamas: readonly Llama[], tiempo: number, x: number, y: number, z: number, desvios?: Desvios): boolean {
  for (const c of llamas) {
    if (y < c.y - 0.3 || y > c.y + LLAMAS.alto) continue;
    const p = conDesvio(posicionLlama(c, tiempo), desvios?.get(c.id));
    if (Math.hypot(p.x - x, p.z - z) <= LLAMAS.radioGolpe) return true;
  }
  return false;
}

/** ¿Anda alguna llama a menos de `radio` m de (x, y, z)? Para que se la oiga. */
export function llamaCerca(llamas: readonly Llama[], tiempo: number, x: number, y: number, z: number, radio: number): boolean {
  for (const c of llamas) {
    if (Math.abs(c.y - y) > 3) continue;
    const p = posicionLlama(c, tiempo);
    if (Math.hypot(p.x - x, p.z - z) < radio) return true;
  }
  return false;
}

/* ---------- El escupitajo ---------- */

/**
 * El escupitajo de las llamas a un jugador (cada jugador el suyo, como su
 * acecho): `nada`; `amago`, la llama plantada con la cabeza atrás (`t` s); o
 * `vuela`, el escupitajo en (x, y, z), yendo en (vx, vy, vz) (m/s), con lo que
 * lleva recorrido.
 */
export interface Escupitajo {
  fase: 'nada' | 'amago' | 'vuela';
  t: number;
  /** La llama que escupe (su id). */
  llama: number | null;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  recorrido: number;
  /** Lo que falta para poder volver a escupir (s). */
  espera: number;
}

export function crearEscupitajo(): Escupitajo {
  return { fase: 'nada', t: 0, llama: null, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, recorrido: 0, espera: 0 };
}

/** Lo que ha pasado en un paso: empieza el amago, sale el escupitajo, te da o se pierde. */
export interface PasoEscupitajo {
  amaga: boolean;
  escupe: boolean;
  acierta: boolean;
  falla: boolean;
}

/** El cuerpo del jugador: lo alto desde los pies (m) y, para apuntar, a qué altura (al pecho). */
const CUERPO = { alto: 1.8, pecho: 1.1 } as const;

/**
 * Un paso. `cazadora`: la llama que te persigue ahora (con su desvío y su
 * rumbo), o null si no es una llama. `jugador`: dónde tiene los pies (null si
 * no se le puede escupir: sin vida, en un viaje…).
 */
export function pasoEscupitajo(e: Escupitajo, cazadora: { id: number; x: number; y: number; z: number } | null, jugador: { x: number; y: number; z: number } | null, paso: number): PasoEscupitajo {
  const r: PasoEscupitajo = { amaga: false, escupe: false, acierta: false, falla: false };
  const E = LLAMAS.escupe;
  e.espera = Math.max(e.espera - paso, 0);
  if (e.fase === 'nada') {
    if (!cazadora || !jugador || e.espera > 0 || Math.abs(jugador.y - cazadora.y) > ACECHO.desnivel) return r;
    const d = Math.hypot(jugador.x - cazadora.x, jugador.z - cazadora.z);
    if (d > E.desde || d < E.cerca) return r;
    Object.assign(e, { fase: 'amago', t: 0, llama: cazadora.id });
    r.amaga = true;
    return r;
  }
  if (e.fase === 'amago') {
    // Si deja de perseguirte (te ha perdido, la ha espantado el lobo…), no escupe.
    if (!cazadora || cazadora.id !== e.llama || !jugador) {
      Object.assign(e, { fase: 'nada', llama: null, espera: E.espera / 2 });
      return r;
    }
    e.t += paso;
    if (e.t < E.amago) return r;
    // ¡Escupe! Recto hacia donde estás ahora (al pecho): si te apartas a tiempo, no te da.
    const hx = jugador.x - cazadora.x;
    const hz = jugador.z - cazadora.z;
    const h = Math.hypot(hx, hz) || 1;
    const x = cazadora.x + (hx / h) * LLAMAS.boca.delante;
    const z = cazadora.z + (hz / h) * LLAMAS.boca.delante;
    const y = cazadora.y + LLAMAS.boca.alto;
    const ax = jugador.x - x;
    const ay = jugador.y + CUERPO.pecho - y;
    const az = jugador.z - z;
    const a = Math.hypot(ax, ay, az) || 1;
    Object.assign(e, { fase: 'vuela', t: 0, x, y, z, vx: (ax / a) * E.rapidez, vy: (ay / a) * E.rapidez, vz: (az / a) * E.rapidez, recorrido: 0 });
    r.escupe = true;
    return r;
  }
  // Vuela: avanza y mira si te da (en el cilindro del cuerpo).
  e.t += paso;
  e.x += e.vx * paso;
  e.y += e.vy * paso;
  e.z += e.vz * paso;
  e.recorrido += E.rapidez * paso;
  if (jugador && e.y >= jugador.y - 0.1 && e.y <= jugador.y + CUERPO.alto && Math.hypot(e.x - jugador.x, e.z - jugador.z) <= E.radio) {
    Object.assign(e, { fase: 'nada', llama: null, espera: E.espera });
    r.acierta = true;
  } else if (e.recorrido >= E.llega) {
    Object.assign(e, { fase: 'nada', llama: null, espera: E.espera });
    r.falla = true;
  }
  return r;
}

/** Todo a su sitio (al volver a empezar o al cambiar de pantalla). */
export function reiniciarEscupitajo(e: Escupitajo): void {
  Object.assign(e, crearEscupitajo());
}
