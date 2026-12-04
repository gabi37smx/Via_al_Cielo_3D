/*
 * El ASCENSOR DE PRUEBA de la Torre Eiffel (decisión 095). Gabi, 4-dic: «no sé
 * si sería mejor recortar los metros que el ascensor, por si queda raro; crea
 * uno de prueba, lo probamos y decidimos». Es el ascensor panorámico de la
 * opción A del plan (subir la primera mitad de cada torre viendo las vistas,
 * sin tocar los 220 m ni la API): aquí, solo en la Eiffel y solo jugando solo.
 *
 * Una cabina de cristal en una torre de hierro aparte, al SUR de la Eiffel
 * (entre sus dos patas de delante, sin tocarlas), que sube del suelo a la
 * altura de la SEGUNDA PLATAFORMA (92 m); de allí, una PASARELA lleva a la
 * plataforma, y se sigue subiendo por la columna. Tiene dos puertas: la de
 * abajo mira al sur (por donde se llega del Portal) y la de arriba, al norte
 * (a la pasarela). Entras, espera un segundo, cierra, sube 11 s y abre (si
 * te quedas dentro, no vuelve a bajar contigo hasta que sales y entras). Si
 * estás abajo y está arriba (o al revés), al acercarte a su puerta la llamas.
 *
 * La cabina es un SUELO QUE SE MUEVE: lo que hay dentro sube con ella
 * (`llevarEnAscensor`), sus paredes chocan (`limiteAscensor`) y su suelo, su
 * techo y la pasarela se pisan (`sueloAscensor`). LÓGICA PURA. Marco de París
 * para las medidas; las funciones de fuera, en coordenadas del mundo.
 */
import { CONFIG } from '../config.ts';
import { EIFFEL, SUELO_PARIS, aLocalParis, medioAnchoEiffel } from './paris.ts';
import { fueraDeRectangulo, type Rectangulo } from './valencia.ts';

/** Dónde está y lo que mide (marco de París). */
export const ASCENSOR = (() => {
  /** Medio lado de dentro de la cabina y lo grueso de sus paredes (m). */
  const medio = 1.3;
  const pared = 0.2;
  /** El borde sur de la primera plataforma: la torre del ascensor va justo por fuera. */
  const surPrimera = -medioAnchoEiffel(EIFFEL.primera) - 2.5;
  const z = surPrimera - 0.6 - pared - medio;
  const x = 8;
  return {
    x,
    z,
    medio,
    pared,
    /** Lo alto de dentro de la cabina (m). */
    alto: 2.9,
    abajo: SUELO_PARIS,
    arriba: SUELO_PARIS + EIFFEL.segunda,
    /** Dentro de la cabina. */
    dentro: { x0: x - medio, x1: x + medio, z0: z - medio, z1: z + medio } as Rectangulo,
    /** La cabina por fuera (con las paredes). */
    fuera: { x0: x - medio - pared, x1: x + medio + pared, z0: z - medio - pared, z1: z + medio + pared } as Rectangulo,
  };
})();

/** El borde sur de la segunda plataforma (z, marco de París). */
const BORDE_PLATAFORMA = -medioAnchoEiffel(EIFFEL.segunda) - 2.5;

/** La pasarela de arriba: de la puerta norte de la cabina al borde sur de la segunda plataforma. */
export const PASARELA_ASCENSOR = {
  rect: { x0: ASCENSOR.x - ASCENSOR.medio, x1: ASCENSOR.x + ASCENSOR.medio, z0: ASCENSOR.fuera.z1, z1: BORDE_PLATAFORMA + 0.4 } as Rectangulo,
  y: ASCENSOR.arriba,
  /** Lo alto de su barandilla (m). */
  barandilla: 1.1,
};

/** Las cuatro columnas de la torre del ascensor (en las esquinas, por fuera de la cabina): no se atraviesan. */
export const COLUMNAS_ASCENSOR: readonly Rectangulo[] = [-1, 1].flatMap((sx) =>
  [-1, 1].map((sz) => {
    const cx = ASCENSOR.x + sx * (ASCENSOR.medio + ASCENSOR.pared + 0.2);
    const cz = ASCENSOR.z + sz * (ASCENSOR.medio + ASCENSOR.pared + 0.2);
    return { x0: cx - 0.18, x1: cx + 0.18, z0: cz - 0.18, z1: cz + 0.18 };
  }),
);
/** Hasta dónde llegan las columnas (encima, la caseta de las máquinas). */
export const ALTO_TORRE_ASCENSOR = ASCENSOR.arriba + ASCENSOR.alto + 2.5;

export type FaseAscensor = 'abierto' | 'cerrando' | 'moviendo' | 'abriendo';

export interface Ascensor {
  /** Abajo (0) o arriba (1): donde está, o de donde sale si se mueve. */
  parada: 0 | 1;
  fase: FaseAscensor;
  /** Lo que lleva en la fase (s). */
  t: number;
  /** Lo que lleva alguien dentro, de pie, con las puertas abiertas (s). */
  dentro: number;
  /** Se ha quedado vacía desde que llegó (si sigues dentro al llegar, no te vuelve a llevar). */
  vacia: boolean;
  /** Funciona (jugando solo); si no, se queda abajo, cerrado. */
  activo: boolean;
}

export interface SucesosAscensor {
  cierra?: boolean;
  sale?: boolean;
  llega?: boolean;
}

export function crearAscensor(activo = true): Ascensor {
  return { parada: 0, fase: activo ? 'abierto' : 'cerrando', t: activo ? 0 : CONFIG.ascensor.puertas, dentro: 0, vacia: true, activo };
}

const suave = (f: number) => f * f * (3 - 2 * f);

/** La altura del suelo de la cabina (m del juego). */
export function alturaCabina(a: Ascensor): number {
  const A = ASCENSOR;
  const desde = a.parada === 0 ? A.abajo : A.arriba;
  if (a.fase !== 'moviendo') return desde;
  const hasta = a.parada === 0 ? A.arriba : A.abajo;
  return desde + (hasta - desde) * suave(Math.min(a.t / CONFIG.ascensor.viaje, 1));
}

/** Lo abiertas que están las puertas (0 cerradas, 1 abiertas): las de la parada donde está. */
export function puertasAscensor(a: Ascensor): number {
  const P = CONFIG.ascensor.puertas;
  if (a.fase === 'abierto') return 1;
  if (a.fase === 'cerrando') return 1 - Math.min(a.t / P, 1);
  if (a.fase === 'abriendo') return Math.min(a.t / P, 1);
  return 0;
}

/** ¿Se puede pasar por la puerta de la parada `parada`? (la cabina allí y las puertas casi abiertas) */
function puertaAbierta(a: Ascensor, parada: 0 | 1): boolean {
  return a.parada === parada && a.fase !== 'moviendo' && puertasAscensor(a) > 0.8;
}

function enRect(r: Rectangulo, x: number, z: number, margen = 0): boolean {
  return x >= r.x0 - margen && x <= r.x1 + margen && z >= r.z0 - margen && z <= r.z1 + margen;
}

/** ¿(x, y, z) del mundo está de pie dentro de la cabina? */
export function dentroDeCabina(a: Ascensor, x: number, y: number, z: number): boolean {
  const l = aLocalParis(x, z);
  return enRect(ASCENSOR.dentro, l.x, l.z) && Math.abs(y - alturaCabina(a)) < 0.06;
}

/** ¿Espera delante de la puerta de la parada donde NO está la cabina? (la llama) */
function llamando(a: Ascensor, x: number, y: number, z: number): boolean {
  const l = aLocalParis(x, z);
  const A = ASCENSOR;
  const otra = a.parada === 0 ? 1 : 0;
  const yParada = otra === 0 ? A.abajo : A.arriba;
  if (Math.abs(y - yParada) > 0.5 || Math.abs(l.x - A.x) > A.medio + 0.5) return false;
  // Abajo, delante de la puerta sur; arriba, en la pasarela, delante de la puerta norte.
  return otra === 0 ? l.z < A.fuera.z0 && l.z > A.fuera.z0 - 3.5 : l.z > A.fuera.z1 && l.z < A.fuera.z1 + 3.5;
}

/**
 * Un paso del ascensor. `quienes`: los que pueden usarlo (el jugador y su
 * lobo). Devuelve lo que ha subido o bajado la cabina (para llevar lo de
 * dentro) y lo que ha pasado (para los sonidos y los avisos).
 */
export function pasoAscensor(a: Ascensor, paso: number, quienes: readonly { x: number; y: number; z: number; enSuelo: boolean }[]): { sube: number; sucesos: SucesosAscensor } {
  const C = CONFIG.ascensor;
  const antes = alturaCabina(a);
  const sucesos: SucesosAscensor = {};
  a.t += paso;
  if (!a.activo) {
    a.fase = 'cerrando';
    return { sube: 0, sucesos };
  }
  if (a.fase === 'abierto') {
    const hayDentro = quienes.some((q) => q.enSuelo && dentroDeCabina(a, q.x, q.y, q.z));
    if (!hayDentro) a.vacia = true;
    a.dentro = hayDentro && a.vacia ? a.dentro + paso : 0;
    const llaman = !hayDentro && quienes.some((q) => q.enSuelo && llamando(a, q.x, q.y, q.z));
    if (a.dentro >= C.espera || llaman) {
      a.fase = 'cerrando';
      a.t = 0;
      a.dentro = 0;
      sucesos.cierra = true;
    }
  } else if (a.fase === 'cerrando' && a.t >= C.puertas) {
    a.fase = 'moviendo';
    a.t = 0;
    sucesos.sale = true;
  } else if (a.fase === 'moviendo' && a.t >= C.viaje) {
    a.parada = a.parada === 0 ? 1 : 0;
    a.fase = 'abriendo';
    a.t = 0;
    a.vacia = false;
    sucesos.llega = true;
  } else if (a.fase === 'abriendo' && a.t >= C.puertas) {
    a.fase = 'abierto';
    a.t = 0;
  }
  return { sube: alturaCabina(a) - antes, sucesos };
}

/**
 * Lleva lo que está de pie en la cabina lo que ha subido (o bajado) ella en
 * este paso, ANTES de moverlo: así no se queda atrás ni cae a trompicones al
 * bajar. Y que no salte a través del techo.
 */
export function llevarEnAscensor(a: Ascensor, e: { x: number; y: number; z: number; vy: number; enSuelo: boolean }, sube: number): void {
  const l = aLocalParis(e.x, e.z);
  if (!enRect(ASCENSOR.dentro, l.x, l.z, CONFIG.escalador.radio)) return;
  const suelo = alturaCabina(a);
  if (sube !== 0 && e.enSuelo && Math.abs(e.y - (suelo - sube)) < 0.06) e.y = suelo;
  const techo = suelo + ASCENSOR.alto - CONFIG.escalador.alto;
  if (e.y > techo && e.y < suelo + ASCENSOR.alto + 0.5) {
    e.y = techo;
    e.vy = Math.min(e.vy, 0);
  }
}

/** Lo más alto que se pisa del ascensor bajo (x, z) del mundo sin pasar de `techo`: el suelo y el techo de la cabina y la pasarela. */
export function sueloAscensor(a: Ascensor, x: number, z: number, techo: number): number {
  const l = aLocalParis(x, z);
  let mejor = -Infinity;
  if (enRect(PASARELA_ASCENSOR.rect, l.x, l.z) && PASARELA_ASCENSOR.y <= techo) mejor = PASARELA_ASCENSOR.y;
  if (enRect(ASCENSOR.fuera, l.x, l.z)) {
    const s = alturaCabina(a);
    if (s <= techo) mejor = Math.max(mejor, s);
    if (s + ASCENSOR.alto + 0.15 <= techo) mejor = Math.max(mejor, s + ASCENSOR.alto + 0.15);
  }
  return mejor;
}

/**
 * Por dónde no se pasa (cuerpo con los pies a `y`, en coordenadas del mundo):
 * las paredes de cristal de la cabina (las puertas, solo abiertas en su
 * parada), las columnas de la torre, la barandilla de la pasarela y, en la
 * pasarela, la puerta del rellano (cerrada si la cabina no está arriba: si no,
 * se caería por el hueco).
 */
export function limiteAscensor(a: Ascensor, p: { x: number; z: number }, y: number): { nx: number; nz: number } | null {
  const A = ASCENSOR;
  const l = aLocalParis(p.x, p.z);
  const dx = l.x - p.x;
  const dz = l.z - p.z;
  const q = { x: l.x, z: l.z };
  const alto = CONFIG.escalador.alto;
  const toca = (y0: number, y1: number) => y < y1 && y + alto > y0;
  let choque: { nx: number; nz: number } | null = null;
  const s = alturaCabina(a);
  if (toca(s - 0.15, s + A.alto + 0.15)) {
    const { x0, x1, z0, z1 } = A.dentro;
    const w = A.pared;
    const paredes: Rectangulo[] = [
      { x0: x0 - w, x1: x0, z0: z0 - w, z1: z1 + w },
      { x0: x1, x1: x1 + w, z0: z0 - w, z1: z1 + w },
    ];
    if (!puertaAbierta(a, 0)) paredes.push({ x0, x1, z0: z0 - w, z1: z0 });
    if (!puertaAbierta(a, 1)) paredes.push({ x0, x1, z0: z1, z1: z1 + w });
    for (const r of paredes) choque = fueraDeRectangulo(q, r) ?? choque;
  }
  if (toca(A.abajo - 1, ALTO_TORRE_ASCENSOR)) for (const r of COLUMNAS_ASCENSOR) choque = fueraDeRectangulo(q, r) ?? choque;
  const P = PASARELA_ASCENSOR;
  // (solo en el tramo al aire: lo último de la pasarela ya está encima de la plataforma)
  if (toca(P.y - 0.3, P.y + P.barandilla) && q.z >= P.rect.z0 && q.z <= BORDE_PLATAFORMA && q.x > P.rect.x0 - 1 && q.x < P.rect.x1 + 1) {
    const r = CONFIG.escalador.radio;
    // La barandilla, a los dos lados.
    if (q.x < P.rect.x0 + r) [q.x, choque] = [P.rect.x0 + r, { nx: -1, nz: 0 }];
    if (q.x > P.rect.x1 - r) [q.x, choque] = [P.rect.x1 - r, { nx: 1, nz: 0 }];
  }
  // La puerta del rellano, arriba: sin la cabina allí, cerrada.
  if (toca(P.y - 0.3, P.y + 2.5) && !puertaAbierta(a, 1)) {
    choque = fueraDeRectangulo(q, { x0: P.rect.x0, x1: P.rect.x1, z0: P.rect.z0, z1: P.rect.z0 + 0.12 }) ?? choque;
  }
  if (choque) {
    p.x = q.x - dx;
    p.z = q.z - dz;
  }
  return choque;
}
