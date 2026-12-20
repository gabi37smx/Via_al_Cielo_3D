/*
 * LA CUERDA Y LOS PIOLETS (decisión 143; idea I20 de Gabi): lo caro de la
 * tienda. Solo ayudan en La Expedición. LÓGICA PURA: envuelve al paso del
 * escalador (`pasoConEquipo`), cada jugador con lo suyo.
 *
 * - La CUERDA funciona sola: cayendo `caida` m se engancha al último saliente
 *   que se pisó (nunca a uno de los que se caen) y se queda uno colgando de
 *   su borde. Con adelante se trepa y arriba se sale como de un borde
 *   cualquiera (`Agarre`); con saltar, se suelta. `usos` veces por ciudad.
 *   Si justo debajo hay donde caer, no se gasta.
 * - Los PIOLETS: con su tecla mantenida junto a la pared de una subida se
 *   trepa en recto (y, si los salientes se van de lado, un poco hacia ellos:
 *   así siempre hay una repisa a mano). Si un saliente tapa el camino, se pasa por su lado; si es
 *   una parada que ocupa toda la pared, se le da la vuelta por el borde y se
 *   sube a ella. Cada `metros` se acaba la fuerza: solo, va a la repisa más
 *   cercana y ahí se descansa `descanso` s. De pie se recupera poco a poco.
 *
 * Nada de esto mete el cuerpo en algo macizo (decisión 126): cada paso se
 * mira con lo mismo que la física (`hayPared` y `limite`).
 */
import { CONFIG } from '../config.ts';
import { hayPared, macizoEnElCentro, pasoEscalador, type Agarre, type Escalador, type Ordenes, type Suelo, type Sucesos } from '../jugador/control.ts';
import { GROSOR_MAX } from './torre.ts';
import type { Limite } from './ladera.ts';

const C = CONFIG.escalador;

export const CUERDA = {
  /** Las veces que aguanta en cada ciudad. */
  usos: 3,
  /** Los metros que se cae (desde lo más alto) antes de que se tense. */
  caida: 6,
  /** Si hay donde caer a menos de esto por debajo de los pies (m), no se gasta. */
  suelo: 3,
  /** Lo que cede al tensarse (m) y lo que tarda en dejarle colgando (s). */
  cede: 0.8,
  tiempoTensar: 0.45,
  /** Lo rápido que se trepa por ella (m/s). */
  velocidad: 2.6,
  /** Lo lejos que puede quedar el saliente, de lado y hacia arriba (m). */
  largo: 14,
} as const;

export const PIOLETS = {
  /** Lo que cansa cada metro de lado, respecto a uno hacia arriba. */
  cansaDeLado: 0.2,
  /** Lo que se trepa con toda la fuerza (m). */
  metros: 50,
  /** Lo que se descansa en la repisa para recuperarla entera (s). */
  descanso: 4,
  /** Lo rápido que se trepa (m/s): con el descanso sale como quien salta bien (se gana seguridad, no velocidad). */
  velocidad: 3.5,
  /** De pie, con la tecla mantenida, anda solo hasta la pared que tenga delante a menos de esto (m). */
  acercarse: 3.2,
  /** Los salientes que vienen, a más de esto de lado (m): trepa en diagonal hacia ellos; y a más de `lejos`, solo de lado. */
  seguir: 3,
  lejos: 8,
  /** Solo se trepa donde haya un saliente de la subida a menos de esto, de lado y de alto (m). */
  deLado: 12,
  deAlto: 9,
  /** Sin fuerza, lo lejos que busca la repisa (m) y lo que aguanta buscándola (m). */
  repisaLado: 16,
  repisaAlto: 6,
  reserva: 25,
  /** Al soltarse, lo que tarda en poder volver a clavarlos (s). */
  espera: 0.5,
} as const;

interface Punto3 {
  x: number;
  y: number;
  z: number;
}

/** Colgando de la cuerda: de qué borde, y lo que falta para que se tense. */
export interface EnLaCuerda {
  borde: Agarre;
  /** Dónde está atada (para dibujarla). */
  nudo: Punto3;
  desde: Punto3;
  colgarY: number;
  tensar: number;
  /** Por dónde va hasta quedar colgado: 0, derecho; 1, primero hacia fuera; 2, primero hacia abajo (sin cruzar nada). */
  camino: 0 | 1 | 2;
}

/** Trepando con los piolets: hacia dónde está la pared y lo que le queda de rodeo. */
export interface ConPiolets {
  nx: number;
  nz: number;
  /** `subir` en recto; `lado`: rodeando un saliente; `salir`: hacia el borde de una parada; `repisa`: sin fuerza, a descansar. */
  fase: 'subir' | 'lado' | 'salir' | 'repisa';
  /** De lado: cuánto falta (m; el signo, hacia dónde). */
  lado: number;
  /** Hacia el borde de la parada. */
  borde: Agarre | null;
  /** Yendo a la repisa: la altura a la que hay que estar para pasar de lado; y los metros de más que lleva. */
  alto: number;
  demas: number;
  /** Se va a la repisa (sin fuerza o lejos de la subida): después de un rodeo, se sigue buscándola. */
  aDescansar: boolean;
  /** Hacia dónde se va de lado mientras sube (siguiendo los salientes): de −1 a 1. */
  deriva: number;
  /** Lo que sube antes de volver a buscar repisa (m): buscarla cuesta. */
  espera: number;
}

export interface Equipo {
  tieneCuerda: boolean;
  tienePiolets: boolean;
  /** Las veces que le quedan a la cuerda en esta ciudad. */
  usos: number;
  cuerda: EnLaCuerda | null;
  /** Donde se pisó por última vez (algo que no se cae). */
  ancla: Punto3 | null;
  /** Se ha soltado a propósito: no vuelve a engancharse hasta pisar algo. */
  suelta: boolean;
  piolets: ConPiolets | null;
  /** La fuerza que queda (m). */
  fuerza: number;
  /** Se acabó: hasta recuperarla entera no se vuelve a trepar. */
  agotado: boolean;
  /** Lo que falta para poder volver a clavarlos (s). */
  espera: number;
  /** Los salientes de las subidas: solo se trepa cerca de ellos. */
  apoyos: readonly Punto3[];
  /** Dónde le dejó el último paso (si ya no está ahí, se lo han llevado: un viaje, reaparecer…). */
  ultimo: Punto3 | null;
}

/** Lo que ha pasado con el equipo en el paso (para los avisos y los sonidos). */
export interface PasoEquipo {
  cuerda?: 'engancha' | 'suelta' | 'arriba';
  piolets?: 'empieza' | 'agotado' | 'repisa' | 'listos';
}

export function crearEquipo(apoyos: readonly Punto3[]): Equipo {
  return { tieneCuerda: false, tienePiolets: false, usos: CUERDA.usos, cuerda: null, ancla: null, suelta: false, piolets: null, fuerza: PIOLETS.metros, agotado: false, espera: 0, apoyos, ultimo: null };
}

/** En cada ciudad, la cuerda otra vez entera y los brazos descansados. */
export function ciudadNueva(q: Equipo): void {
  q.usos = CUERDA.usos;
  q.fuerza = PIOLETS.metros;
  q.agotado = false;
  q.ancla = null;
  q.suelta = false;
  soltarEquipo(q);
}

/** Deja la cuerda y los piolets (sin vida, de viaje…). */
export function soltarEquipo(q: Equipo): void {
  q.cuerda = null;
  q.piolets = null;
  q.ultimo = null;
}

const acercar = (a: number, b: number, max: number) => (Math.abs(b - a) <= max ? b : a + Math.sign(b - a) * max);
const suave = (t: number) => t * t * (3 - 2 * t);

/** ¿Está el cuerpo metido en algo? También en lo que asoma menos de un escalón por encima de los pies: andando se sube, trepando hay que subirlo. */
function ocupado(suelo: Suelo, x: number, z: number, y: number): boolean {
  return hayPared(suelo, x, z, y) || macizoEnElCentro(suelo, x, z, y) !== null;
}

/** ¿Cabe el cuerpo aquí, sin meterse en la pared ni en nada macizo? */
function cabe(suelo: Suelo, limite: Limite, x: number, z: number, y: number): boolean {
  const p = { x, z };
  limite(p, y);
  return Math.hypot(p.x - x, p.z - z) < 1e-3 && !ocupado(suelo, x, z, y);
}

/**
 * El borde de lo que se pisa en (x, z, y) saliendo hacia (ux, uz), para
 * colgarse de él por fuera: como los que encuentra la física al agarrarse.
 * null si no hay borde a menos de `max` m o si no se cabe colgado (a `desde` m o más arriba: si ya se viene de ahí).
 */
function bordeHacia(suelo: Suelo, limite: Limite, x: number, z: number, y: number, ux: number, uz: number, max: number, desde = -Infinity): Agarre | null {
  // Lo pisado, siguiéndolo aunque sea una cuesta (los tejados de la pagoda): la altura del trocito de antes.
  let altura = y;
  const encima = (t: number) => {
    const h = suelo(x + ux * t, z + uz * t, altura + 0.5);
    return Math.abs(h - altura) < 0.4 ? h : null;
  };
  let borde = -1;
  for (let t = 0; t <= max; t += 0.1) {
    const h = encima(t);
    if (h === null) {
      borde = t - 0.1;
      break;
    }
    altura = h;
  }
  if (borde < 0) return null;
  for (let t = borde + 0.02; t < borde + 0.1; t += 0.02) if (encima(t) !== null) borde = t;
  // De pie, lo más adentro que se pueda (como al trepar de un borde).
  for (const dentro of [0.6, 0.4, 0.25]) {
    const h = encima(borde - dentro);
    if (h === null) continue;
    const arribaX = x + ux * (borde - dentro);
    const arribaZ = z + uz * (borde - dentro);
    if (!cabe(suelo, limite, arribaX, arribaZ, h + 0.01)) continue;
    const colgadoY = Math.max(h - C.alturaManos, desde);
    // Colgado, y trepando hasta asomar por encima, sin nada que le tape.
    for (const hueco of [0.03, 0.15, 0.3]) {
      const colgadoX = x + ux * (borde + C.radio + hueco);
      const colgadoZ = z + uz * (borde + C.radio + hueco);
      if ([0, 0.5, 1].every((f) => cabe(suelo, limite, colgadoX, colgadoZ, colgadoY + (h - colgadoY) * f))) return { y: h, dx: -ux, dz: -uz, colgadoX, colgadoY, colgadoZ, arribaX, arribaZ };
    }
    return null;
  }
  return null;
}

/** Dónde está al tensarse la cuerda, con `f` (0-1) del camino hecho. */
function alTensar(c: Pick<EnLaCuerda, 'borde' | 'desde' | 'colgarY' | 'camino'>, f: number): Punto3 {
  const lado = suave(c.camino === 0 ? f : Math.min(Math.max(c.camino === 1 ? f * 2 : f * 2 - 1, 0), 1));
  const alto = suave(c.camino === 0 ? f : Math.min(Math.max(c.camino === 2 ? f * 2 : f * 2 - 1, 0), 1));
  return {
    x: c.desde.x + (c.borde.colgadoX - c.desde.x) * lado,
    y: c.desde.y + (c.colgarY - c.desde.y) * alto,
    z: c.desde.z + (c.borde.colgadoZ - c.desde.z) * lado,
  };
}

const DIRECCIONES = Array.from({ length: 16 }, (_, k) => [Math.cos((k * Math.PI) / 8), Math.sin((k * Math.PI) / 8)] as const);

/** De qué borde del saliente pisado se cuelga y a qué altura: el más a mano desde donde va cayendo, con la cuerda libre. */
function dondeColgarse(suelo: Suelo, limite: Limite, ancla: Punto3, e: Escalador): EnLaCuerda | null {
  let mejor: EnLaCuerda | null = null;
  let menos = Infinity;
  for (const [ux, uz] of DIRECCIONES) {
    const b = bordeHacia(suelo, limite, ancla.x, ancla.z, ancla.y, ux, uz, 6);
    if (!b) continue;
    // Hasta dónde se puede colgar sin meterse en nada de lo que hay debajo.
    const quiere = Math.min(e.y - CUERDA.cede, b.colgadoY);
    let y = b.colgadoY;
    while (y > quiere) {
      const sig = Math.max(y - 0.3, quiere);
      if (!cabe(suelo, limite, b.colgadoX, b.colgadoZ, sig)) break;
      y = sig;
    }
    let coste = Math.hypot(b.colgadoX - e.x, b.colgadoZ - e.z) + (y - quiere) * 2;
    if (coste >= menos) continue;
    // Que hasta ahí no se cruce nada: derecho, o primero hacia fuera o hacia abajo.
    const ida = { borde: b, desde: { x: e.x, y: e.y, z: e.z }, colgarY: y };
    const cruces = ([0, 1, 2] as const).map((camino) => {
      let n = 0;
      for (let f = 0.1; f < 1; f += 0.1) {
        const p = alTensar({ ...ida, camino }, f);
        if (!cabe(suelo, limite, p.x, p.z, p.y)) n++;
      }
      return n;
    });
    const camino = cruces.indexOf(Math.min(...cruces)) as 0 | 1 | 2;
    coste += cruces[camino]! * 2;
    if (coste >= menos) continue;
    menos = coste;
    mejor = { ...ida, nudo: { x: b.arribaX, y: b.y, z: b.arribaZ }, tensar: CUERDA.tiempoTensar, camino };
  }
  return mejor;
}

/** Agarrado a un borde y trepando a él: desde aquí sigue la física de siempre. */
function subirAlBorde(e: Escalador, b: Agarre): void {
  e.agarre = b;
  e.trepar = C.trepar;
  e.x = b.colgadoX;
  e.y = b.colgadoY;
  e.z = b.colgadoZ;
  e.postura = 'trepando';
}

/** En el aire por su cuenta, desde donde está. */
function soltarse(e: Escalador, saltosAereos: number): void {
  e.vx = e.vy = e.vz = 0;
  e.enSuelo = false;
  e.saltosAereos = saltosAereos;
  e.coyote = 0;
  e.bufferSalto = 0;
  e.alturaMaxima = e.y;
  e.postura = 'cayendo';
}

function pasoCuerda(q: Equipo, c: EnLaCuerda, e: Escalador, o: Ordenes, paso: number, r: PasoEquipo): void {
  e.vx = e.vy = e.vz = 0;
  e.enSuelo = false;
  e.voltereta = 0;
  e.alturaMaxima = e.y;
  e.postura = 'cuerda';
  e.orientacion = Math.atan2(c.borde.dx, c.borde.dz);
  if (c.tensar > 0) {
    c.tensar = Math.max(c.tensar - paso, 0);
    Object.assign(e, alTensar(c, 1 - c.tensar / CUERDA.tiempoTensar));
    return;
  }
  if (o.saltar) {
    q.cuerda = null;
    q.suelta = true;
    soltarse(e, 1);
    r.cuerda = 'suelta';
    return;
  }
  if (o.moverY > 0.3) {
    e.y = Math.min(e.y + CUERDA.velocidad * paso, c.borde.colgadoY);
    e.vy = CUERDA.velocidad;
  }
  if (e.y >= c.borde.colgadoY - 1e-6) {
    q.cuerda = null;
    subirAlBorde(e, c.borde);
    r.cuerda = 'arriba';
  }
}

/* ---------- Los piolets ---------- */

/** ¿Hay una subida aquí? Solo se trepa cerca de sus salientes (no por las casas ni por el borde del mundo). */
function hayRepisasCerca(q: Equipo, x: number, y: number, z: number): boolean {
  return q.apoyos.some((a) => Math.abs(a.y - y) < PIOLETS.deAlto && Math.hypot(a.x - x, a.z - z) < PIOLETS.deLado);
}

/** La pared que se tiene delante (hacia donde se mira, ±60°) a menos de `max` m: hacia dónde está y a cuánto; null si no hay. */
export function paredDelante(limite: Limite, e: { x: number; y: number; z: number; orientacion: number }, max: number): { nx: number; nz: number; d: number } | null {
  let mejor: { nx: number; nz: number; d: number } | null = null;
  for (const giro of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05]) {
    const dx = Math.sin(e.orientacion + giro);
    const dz = Math.cos(e.orientacion + giro);
    for (let d = 0.1; d <= max + 1e-9 && (!mejor || d < mejor.d - 0.05); d += 0.1) {
      const choque = limite({ x: e.x + dx * d, z: e.z + dz * d }, e.y + 0.1);
      if (!choque) continue;
      // Tiene que ser alta: ni una barandilla ni un bordillo (y si se inclina, como la montaña, un poco más adentro).
      if ([0.3, 1, 1.7].some((mas) => limite({ x: e.x + dx * (d + mas), z: e.z + dz * (d + mas) }, e.y + C.alto + 0.3))) mejor = { nx: choque.nx, nz: choque.nz, d };
      break;
    }
  }
  return mejor;
}

/** Pega el cuerpo a la pared que tiene hacia (nx, nz), a la altura `y`; null si ahí no hay pared a menos de 0,7 m. */
function pegado(limite: Limite, x: number, z: number, y: number, nx: number, nz: number): { x: number; z: number; nx: number; nz: number } | null {
  for (const d of [0.05, 0.15, 0.3, 0.5, 0.7]) {
    const p = { x: x + nx * d, z: z + nz * d };
    const choque = limite(p, y);
    if (!choque) continue;
    // Que no le lleve de lado: hay paredes que sacan el cuerpo en diagonal (la cáscara del Palau, desde su centro),
    // y trepando por ellas se resbalaba sin avanzar.
    for (let i = 0; i < 3; i++) {
      const resbala = (x - p.x) * -nz + (z - p.z) * nx;
      if (Math.abs(resbala) < 0.01) break;
      p.x -= nz * resbala;
      p.z += nx * resbala;
      limite(p, y);
    }
    // Rozando dos a la vez (una esquina), otra vez: que quede fuera de las dos.
    limite(p, y);
    const l = Math.hypot(choque.nx, choque.nz);
    if (l < 1e-6 || Math.hypot(p.x - x, p.z - z) > 1) return null;
    // La pared se puede girar (el pozo, las esquinas), pero no darse la vuelta.
    const giraBien = (choque.nx * nx + choque.nz * nz) / l > 0.3;
    return { x: p.x, z: p.z, nx: giraBien ? choque.nx / l : nx, nz: giraBien ? choque.nz / l : nz };
  }
  return null;
}

/** Lo que se avanza en cada prueba al buscar por dónde (m): el cuerpo mide 70 cm de ancho, no se le escapa nada. */
const TROZO = 0.4;

/** Trozos de `TROZO` m de lado pegado a la pared desde (x, z), a la altura `y`, mientras se quepa. */
function* deLado(suelo: Suelo, limite: Limite, x: number, z: number, y: number, nx: number, nz: number, sentido: number, max: number) {
  let p = { x, z, nx, nz };
  for (let s = TROZO; s <= max + 1e-9; s += TROZO) {
    const sig = pegado(limite, p.x - p.nz * TROZO * sentido - p.nx * 0.1, p.z + p.nx * TROZO * sentido - p.nz * 0.1, y, p.nx, p.nz);
    if (!sig || ocupado(suelo, sig.x, sig.z, y)) return;
    p = sig;
    yield { s, ...p };
  }
}

/** ¿Se puede subir pegado a la pared `metros` m desde aquí? */
function libreHaciaArriba(suelo: Suelo, limite: Limite, x: number, z: number, y: number, nx: number, nz: number, metros: number): boolean {
  let p = { x, z, nx, nz };
  for (let d = TROZO; d <= metros + 1e-9; d += TROZO) {
    const sig = pegado(limite, p.x, p.z, y + d, p.nx, p.nz);
    if (!sig || ocupado(suelo, sig.x, sig.z, y + d) || y + d + C.alto > (suelo.techo?.(sig.x, sig.z) ?? Infinity)) return false;
    p = sig;
  }
  return true;
}

/** Cuánto hay que ir de lado para rodear lo que tapa el camino (m, con signo); null si ocupa toda la pared. */
function rodeo(suelo: Suelo, limite: Limite, e: Escalador, p: ConPiolets): number | null {
  let mejor: number | null = null;
  for (const sentido of [1, -1]) {
    for (const t of deLado(suelo, limite, e.x, e.z, e.y, p.nx, p.nz, sentido, 9)) {
      if (mejor !== null && t.s >= Math.abs(mejor)) break;
      if (!libreHaciaArriba(suelo, limite, t.x, t.z, e.y, t.nx, t.nz, GROSOR_MAX + 1)) continue;
      mejor = t.s * sentido;
      break;
    }
  }
  return mejor;
}

/** El borde de la parada que tapa el camino, para darle la vuelta por fuera y subirse a ella. */
function salidaPorElBorde(suelo: Suelo, limite: Limite, e: Escalador, p: ConPiolets): Agarre | null {
  for (const giro of [0, 0.4, -0.4, 0.8, -0.8]) {
    const ux = -(p.nx * Math.cos(giro) - p.nz * Math.sin(giro));
    const uz = -(p.nz * Math.cos(giro) + p.nx * Math.sin(giro));
    // Lo que hay encima de la cabeza: su cara de arriba.
    for (const t of [0, -0.4, -0.8, 0.4, 0.8, 1.3]) {
      const h = suelo(e.x + ux * t, e.z + uz * t, e.y + C.alto + GROSOR_MAX + 0.6);
      if (h < e.y + 0.3) continue;
      const b = bordeHacia(suelo, limite, e.x + ux * t, e.z + uz * t, h, ux, uz, 10, e.y);
      if (!b) continue;
      // Por debajo hasta el borde y hacia arriba, libre. Si el alero baja hacia fuera (la pagoda), antes hay que bajar un poco.
      for (const baja of [0, 0.5, 1, 1.5, 2, 2.5, 3]) {
        const y0 = e.y - baja;
        if (!cabe(suelo, limite, e.x, e.z, y0)) break;
        let libre = true;
        for (let f = 0.1; f <= 1.001 && libre; f += 0.1) libre = cabe(suelo, limite, e.x + (b.colgadoX - e.x) * f, e.z + (b.colgadoZ - e.z) * f, y0);
        for (let y = y0; y < b.colgadoY && libre; y += 0.25) libre = cabe(suelo, limite, b.colgadoX, b.colgadoZ, y);
        if (libre) {
          p.alto = y0;
          return b;
        }
      }
    }
  }
  return null;
}

/** La repisa más cercana: lo que hay que ir de lado y a qué altura; null si desde aquí no se llega a ninguna. */
function repisaCercana(suelo: Suelo, limite: Limite, e: Escalador, p: ConPiolets): { lado: number; alto: number } | null {
  // ¿Ya se está encima de una?
  const debajo = e.y - suelo(e.x, e.z, e.y + 0.05);
  if (debajo < 1.5) return { lado: 0, alto: e.y };
  let mejor: { lado: number; alto: number } | null = null;
  let menos = Infinity;
  for (let alto = e.y; alto <= e.y + PIOLETS.repisaAlto + 1e-9; alto += TROZO) {
    const aqui = alto === e.y ? { x: e.x, z: e.z, nx: p.nx, nz: p.nz } : pegado(limite, e.x, e.z, alto, p.nx, p.nz);
    // Subir hasta esa altura, si no hay nada en medio.
    if (!aqui || ocupado(suelo, aqui.x, aqui.z, alto) || alto - e.y >= menos) break;
    for (const sentido of [1, -1]) {
      for (const t of deLado(suelo, limite, aqui.x, aqui.z, alto, aqui.nx, aqui.nz, sentido, PIOLETS.repisaLado)) {
        const coste = alto - e.y + t.s;
        if (coste >= menos) break;
        const h = suelo(t.x, t.z, alto + C.escalon);
        const baja = alto - h;
        if (baja > 1.5 || baja < -C.escalon) continue;
        menos = coste;
        // Un poco más adentro, que no quede en el canto.
        mejor = { lado: (t.s + 0.35) * sentido, alto: Math.max(alto, h + 0.03) };
        break;
      }
    }
  }
  return mejor;
}

/** Sin fuerza: a buscar la repisa más cercana. */
function cansarse(q: Equipo, p: ConPiolets, r: PasoEquipo): void {
  Object.assign(p, { fase: 'repisa', aDescansar: true, lado: 0, espera: 0 });
  q.agotado = true;
  r.piolets = 'agotado';
}

/** Hacia qué lado de la pared quedan los salientes que vienen: 0 si están a mano; ±0,7 en diagonal; ±1, solo de lado. */
function haciaLosSalientes(q: Equipo, e: Escalador, p: ConPiolets): number {
  let cerca: Punto3 | null = null;
  let menos = Infinity;
  for (const a of q.apoyos) {
    if (a.y < e.y + 0.5 || a.y > e.y + 7) continue;
    const d = Math.hypot(a.x - e.x, a.z - e.z) + (a.y - e.y) * 0.5;
    if (d < menos && d < 40) {
      menos = d;
      cerca = a;
    }
  }
  if (!cerca) return 0;
  const s = (cerca.x - e.x) * -p.nz + (cerca.z - e.z) * p.nx;
  const lejos = Math.hypot(cerca.x - e.x, cerca.z - e.z);
  if (lejos < PIOLETS.seguir + 1.5 || Math.abs(s) < PIOLETS.seguir) return 0;
  return Math.sign(s) * (lejos > PIOLETS.lejos ? 1 : 0.7);
}

function pasoPiolets(q: Equipo, p: ConPiolets, e: Escalador, o: Ordenes, suelo: Suelo, limite: Limite, paso: number, r: PasoEquipo): void {
  const v = PIOLETS.velocidad * paso;
  e.vx = e.vy = e.vz = 0;
  e.enSuelo = false;
  e.voltereta = 0;
  e.alturaMaxima = e.y;
  e.postura = 'piolets';
  const solo = p.aDescansar || p.fase === 'salir';
  // Saltar, o soltar la tecla (menos cuando ya va solo a la repisa), es soltarse.
  if (o.saltar || (!o.escalar && !solo)) {
    q.piolets = null;
    soltarse(e, 1);
    return;
  }

  // Hacia el borde de la parada, por debajo, y luego hacia arriba hasta agarrarse.
  if (p.fase === 'salir' && p.borde) {
    const b = p.borde;
    const dx = b.colgadoX - e.x;
    const dz = b.colgadoZ - e.z;
    const d = Math.hypot(dx, dz);
    if (d > 1e-6 && e.y > p.alto + 1e-6) e.y = Math.max(e.y - v, p.alto);
    else if (d > 1e-6) {
      const f = Math.min(v / d, 1);
      e.x += dx * f;
      e.z += dz * f;
    } else {
      e.y = Math.min(e.y + v, Math.max(b.colgadoY, e.y));
      e.vy = PIOLETS.velocidad;
      e.orientacion = Math.atan2(b.dx, b.dz);
    }
    if (d <= 1e-6 && e.y >= b.colgadoY - 1e-6) {
      q.piolets = null;
      subirAlBorde(e, { ...b, colgadoY: e.y });
      r.piolets = 'repisa';
    }
    return;
  }
  e.orientacion = Math.atan2(p.nx, p.nz);

  // De lado: rodeando un saliente o hacia la repisa (primero, a su altura).
  if (p.lado !== 0 && (p.fase !== 'repisa' || e.y >= p.alto - 1e-6)) {
    const s = Math.sign(p.lado);
    const d = Math.min(v, Math.abs(p.lado));
    const sig = pegado(limite, e.x - p.nz * d * s - p.nx * 0.02, e.z + p.nx * d * s - p.nz * 0.02, e.y, p.nx, p.nz);
    const fin = !sig || ocupado(suelo, sig.x, sig.z, e.y);
    if (!fin) {
      Object.assign(e, { x: sig.x, z: sig.z });
      Object.assign(p, { nx: sig.nx, nz: sig.nz });
      p.lado -= d * s;
      if (Math.abs(p.lado) < 1e-6) p.lado = 0;
    } else p.lado = 0;
    if (p.lado !== 0) return;
    if (p.fase === 'lado') p.fase = p.aDescansar ? 'repisa' : 'subir';
    else {
      // Encima de la repisa: de pie en ella (o a un paso, que cae).
      q.piolets = null;
      soltarse(e, 1);
      r.piolets = 'repisa';
    }
    return;
  }

  // Sin fuerza: a la repisa más cercana (mientras no la encuentre, sigue un poco).
  if (p.fase === 'repisa' && p.lado === 0) {
    const a = p.espera > 0 ? null : repisaCercana(suelo, limite, e, p);
    if (p.espera <= 0) p.espera = 0.6;
    if (a && a.lado === 0) {
      q.piolets = null;
      soltarse(e, 1);
      r.piolets = 'repisa';
      return;
    }
    if (a) {
      p.lado = a.lado;
      p.alto = a.alto;
      return;
    }
    if (p.demas > PIOLETS.reserva) {
      q.piolets = null;
      soltarse(e, 1);
      return;
    }
  }

  // Siguiendo los salientes: en diagonal, o solo de lado si se han ido lejos (mientras se quepa).
  if (p.fase === 'subir') {
    p.espera -= v;
    if (p.espera <= 0) {
      p.deriva = haciaLosSalientes(q, e, p);
      p.espera = 0.5;
    }
    if (p.deriva !== 0) {
      const d = v * p.deriva;
      const y = e.y + v * Math.sqrt(Math.max(1 - p.deriva * p.deriva, 0));
      const sig = pegado(limite, e.x - p.nz * d, e.z + p.nx * d, y, p.nx, p.nz);
      if (sig && !ocupado(suelo, sig.x, sig.z, y) && y + C.alto <= (suelo.techo?.(sig.x, sig.z) ?? Infinity)) {
        e.vy = (y - e.y) / paso;
        // Cansa lo que se sube; ir de lado, mucho menos (si no, en la espiral de la cueva se quedaba en 25 m).
        q.fuerza = Math.max(q.fuerza - (y - e.y) - (v - (y - e.y)) * PIOLETS.cansaDeLado, 0);
        Object.assign(e, { x: sig.x, y, z: sig.z });
        Object.assign(p, { nx: sig.nx, nz: sig.nz });
        if (q.fuerza === 0) cansarse(q, p, r);
        return;
      }
    }
  }

  // Hacia arriba, pegado a la pared.
  const y = p.fase === 'repisa' && p.lado !== 0 ? acercar(e.y, p.alto, v) : e.y + v;
  const sig = pegado(limite, e.x, e.z, y, p.nx, p.nz);
  const tapa = sig !== null && (ocupado(suelo, sig.x, sig.z, y) || y + C.alto > (suelo.techo?.(sig.x, sig.z) ?? Infinity));
  if (sig && !tapa) {
    e.vy = PIOLETS.velocidad;
    if (p.fase === 'repisa') {
      p.demas += y - e.y;
      p.espera -= y - e.y;
    } else q.fuerza = Math.max(q.fuerza - (y - e.y), 0);
    Object.assign(e, { x: sig.x, y, z: sig.z });
    Object.assign(p, { nx: sig.nx, nz: sig.nz });
    if (p.fase === 'subir' && q.fuerza === 0) cansarse(q, p, r);
    return;
  }
  if (!sig) {
    // Se acaba la pared: arriba hay donde ponerse de pie, o no hay por dónde seguir.
    const x = e.x + p.nx * (C.radio + 0.5);
    const z = e.z + p.nz * (C.radio + 0.5);
    const h = suelo(x, z, e.y + C.alto);
    if (h > e.y - 0.5 && cabe(suelo, limite, x, z, h + 0.01)) {
      q.piolets = null;
      subirAlBorde(e, { y: h, dx: p.nx, dz: p.nz, colgadoX: e.x, colgadoY: e.y, colgadoZ: e.z, arribaX: x, arribaZ: z });
      r.piolets = 'repisa';
      return;
    }
    // Sin pared por arriba (los arcos de la Torre Eiffel): desde aquí, de lado a la repisa más cercana.
    const a = p.fase === 'repisa' && p.espera > 0 ? null : repisaCercana(suelo, limite, e, p);
    if (a && a.lado !== 0) Object.assign(p, { fase: 'repisa', aDescansar: true, lado: a.lado, alto: a.alto });
    else {
      q.piolets = null;
      soltarse(e, 1);
    }
    return;
  }
  // Algo tapa: por el lado o, si ocupa toda la pared, por fuera.
  const lado = rodeo(suelo, limite, e, p);
  if (lado !== null) {
    p.lado = lado;
    p.fase = 'lado';
    return;
  }
  const b = salidaPorElBorde(suelo, limite, e, p);
  if (b) {
    p.fase = 'salir';
    p.borde = b;
    return;
  }
  q.piolets = null;
  soltarse(e, 1);
}

/** ¿Puede trepar ahora con los piolets por la pared que tiene delante? (para el botón y el aviso) */
export function puedeTrepar(q: Equipo, e: Escalador, limite: Limite): boolean {
  return q.tienePiolets && !q.agotado && !q.cuerda && !e.agarre && e.paracaidas !== 'abierto' && hayRepisasCerca(q, e.x, e.y, e.z) && paredDelante(limite, e, e.enSuelo ? PIOLETS.acercarse : 0.8) !== null;
}

/**
 * Un paso del escalador con su equipo: colgado de la cuerda o trepando con los
 * piolets, lo mueve esto; si no, la física de siempre (`pasoEscalador`).
 */
export function pasoConEquipo(
  q: Equipo,
  e: Escalador,
  o: Ordenes,
  suelo: Suelo,
  paso: number,
  limite: Limite,
  viento?: { x: number; z: number },
): { sucesos: Sucesos; equipo: PasoEquipo } {
  const r: PasoEquipo = {};
  // Si ya no está donde lo dejó (un viaje, reaparecer, un empujón), ni cuerda ni piolets.
  if (q.ultimo && Math.hypot(q.ultimo.x - e.x, q.ultimo.y - e.y, q.ultimo.z - e.z) > 0.5) soltarEquipo(q);
  if (!q.tieneCuerda) q.cuerda = null;
  if (!q.tienePiolets) q.piolets = null;
  const nada: Sucesos = { salto: false, dobleSalto: false, aterrizaje: 0, agarre: false };
  const fin = (sucesos: Sucesos) => {
    q.ultimo = { x: e.x, y: e.y, z: e.z };
    return { sucesos, equipo: r };
  };

  if (q.cuerda) {
    pasoCuerda(q, q.cuerda, e, o, paso, r);
    return fin(nada);
  }
  q.espera = Math.max(q.espera - paso, 0);
  if (q.piolets) {
    pasoPiolets(q, q.piolets, e, o, suelo, limite, paso, r);
    if (!q.piolets) q.espera = PIOLETS.espera;
    return fin(nada);
  }

  // De pie: se recupera la fuerza y se recuerda dónde, para la cuerda.
  if (e.enSuelo) {
    q.suelta = false;
    if (!suelo.tiembla?.(e.x, e.z, e.y)) q.ancla = { x: e.x, y: e.y, z: e.z };
    if (q.fuerza < PIOLETS.metros) {
      q.fuerza = Math.min(q.fuerza + (PIOLETS.metros / PIOLETS.descanso) * paso, PIOLETS.metros);
      if (q.fuerza === PIOLETS.metros && q.agotado) {
        q.agotado = false;
        r.piolets = 'listos';
      }
    }
  }

  // La tecla de los piolets: si la pared está a mano, a trepar; si está un poco más allá, anda hasta ella.
  let ordenes = o;
  if (o.escalar && q.tienePiolets && !q.agotado && q.espera === 0 && !e.agarre && e.paracaidas !== 'abierto' && hayRepisasCerca(q, e.x, e.y, e.z)) {
    const pared = paredDelante(limite, e, e.enSuelo ? PIOLETS.acercarse : 0.8);
    if (pared && pared.d <= 0.5) {
      const p = pegado(limite, e.x, e.z, e.y + 0.05, pared.nx, pared.nz);
      if (p && !hayPared(suelo, p.x, p.z, e.y + 0.05)) {
        q.piolets = { nx: p.nx, nz: p.nz, fase: 'subir', lado: 0, borde: null, alto: 0, demas: 0, aDescansar: false, deriva: 0, espera: 0 };
        Object.assign(e, { x: p.x, y: e.y + 0.05, z: p.z });
        pasoPiolets(q, q.piolets, e, { ...o, saltar: false }, suelo, limite, paso, r);
        if (q.piolets) r.piolets ??= 'empieza';
        else q.espera = PIOLETS.espera;
        return fin(nada);
      }
    } else if (pared && e.enSuelo && !o.saltar) {
      // Hacia la pared: las órdenes van según la cámara (control.ts, paso 1).
      const s = Math.sin(o.giroCamara);
      const c = Math.cos(o.giroCamara);
      ordenes = { ...o, moverX: pared.nx * c - pared.nz * s, moverY: -pared.nx * s - pared.nz * c, correrSolo: false };
    }
  }

  const sucesos = pasoEscalador(e, ordenes, suelo, paso, limite, viento);

  // La cuerda: cayendo de verdad, y sin nada cerca donde caer.
  const a = q.ancla;
  if (q.tieneCuerda && q.usos > 0 && !q.suelta && a && !e.enSuelo && !e.agarre && e.paracaidas === 'sin' && e.vy < 0 && e.alturaMaxima - e.y > CUERDA.caida) {
    const arriba = a.y - e.y;
    if (arriba > C.alturaManos + 1 && arriba < CUERDA.largo && Math.hypot(a.x - e.x, a.z - e.z) < CUERDA.largo && e.y - suelo(e.x, e.z, e.y) > CUERDA.suelo) {
      const c = dondeColgarse(suelo, limite, a, e);
      if (c) {
        q.cuerda = c;
        q.usos--;
        e.vx = e.vy = e.vz = 0;
        e.alturaMaxima = e.y;
        e.postura = 'cuerda';
        r.cuerda = 'engancha';
      }
    }
  }
  return fin(sucesos);
}
