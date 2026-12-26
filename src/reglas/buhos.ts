/*
 * Los BÚHOS de Grecia (decisión 150; el búho de Atenea, el animal de Atenas).
 * LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Están POSADOS en sus repisas de mármol, a los lados de la subida, quietos.
 * Cuando pasas cerca, uno te clava los ojos: ULULA y GIRA LA CABEZA del todo
 * (el aviso) y se lanza EN PICADO, sin hacer ruido, hacia donde estabas al
 * acabar de girarla. Al empezar a bajar aún te sigue; luego ya no puede torcer:
 * se esquiva moviéndose en ese momento, y llega a donde estabas, no a donde estás. Si te pilla, quita 20. Luego vuelve a su repisa, y tarda
 * en volver a lanzarse. Nunca se lanzan dos a la vez, ni sobre quien descansa
 * en una terraza, ni mientras te persigue el Minotauro.
 *
 * Vuela por un ARCO que sale hacia fuera y entra de frente: solo se lanza si
 * por ese arco no toca nada (decisión 086). Dónde está posado cada uno sale
 * de la semilla; el picado es de cada jugador (como el salto de los zorros).
 */
import { PARADAS_GRECIA, SUELO_GRECIA, aLocalGrecia, aMundoGrecia, caraAcropolis, parteEn, zCaraSalienteAcropolis, type Acropolis } from './grecia.ts';

export const BUHOS = {
  /** Vida que quita. */
  danio: 20,
  /** Desde cuánto te ve (m, de lado y de alto). */
  vista: 11,
  desnivel: 4.5,
  /** Lo que tarda en girar la cabeza (s): el aviso. */
  aviso: 0.9,
  /** Lo rápido que baja en picado y lo rápido que vuelve (m/s, de media). */
  rapidez: 12,
  vuelta: 6,
  /** Hasta qué parte del vuelo (0-1) te sigue: desde ahí ya no tuerce. */
  sigue: 0.6,
  /** Lo que ocupa (m): lo que no toca al volar; y a cuánto del eje del cuerpo golpea. */
  radio: 0.35,
  golpea: 0.75,
  /** Lo que falta para que se lance otro (s) y para que vuelva a lanzarse el mismo. */
  espera: 2.2,
  descansa: 6,
  /** Lo alto que tiene el cuerpo (m) sobre su repisa: desde ahí sale. */
  alto: 0.4,
} as const;

/** Un búho en su repisa (mundo): `x`, `y`, `z`, sus patas; `lado`, a qué lado de la subida está. */
export interface Buho {
  id: number;
  x: number;
  y: number;
  z: number;
  lado: 1 | -1;
}

type Punto3 = { x: number; y: number; z: number };

/** Los números de un ave que se lanza en picado: los de los búhos o los de los pavos reales (pavos.ts). */
export type ComoPica = Readonly<Record<'vista' | 'desnivel' | 'aviso' | 'rapidez' | 'vuelta' | 'sigue' | 'radio' | 'golpea' | 'espera' | 'descansa' | 'alto', number>>;
/** La subida por la que se lanzan: su suelo, sus terrazas, dónde está la pared (z del mundo) a cada altura y en qué parte se está. */
export interface SitioPicado {
  como: ComoPica;
  suelo: number;
  paradas: readonly number[];
  pared(y: number): number;
  parte(y: number): unknown;
}
const EN_GRECIA: SitioPicado = { como: BUHOS, suelo: SUELO_GRECIA, paradas: PARADAS_GRECIA, pared: (y) => aMundoGrecia(0, caraAcropolis(y).z).z, parte: (y) => parteEn(y - SUELO_GRECIA) };

/** Los búhos: uno en cada repisa. */
export function generarBuhos(t: Acropolis): Buho[] {
  return t.repisas.map((r, i) => {
    const w = aMundoGrecia(r.x, r.z - 0.38);
    return { id: t.indice * 100 + i, x: w.x, y: r.y, z: w.z, lado: r.x > 0 ? 1 : -1 };
  });
}

/** ¿Puede estar ahí un búho volando (mundo)? Ni dentro de la pared ni tocando ningún saliente (con su tamaño). */
export type Aire = (x: number, y: number, z: number) => boolean;
export function aireDeLaAcropolis(t: Acropolis): Aire {
  const r = BUHOS.radio;
  return (x, y, z) => {
    const l = aLocalGrecia(x, z);
    if (l.z + r > caraAcropolis(y).z || l.z + r > caraAcropolis(y - r).z) return false;
    return t.salientes.every((s) => {
      if (Math.abs(l.x - s.u) >= s.ancho / 2 + r || y - r >= s.y || y + r <= s.y - s.grosor) return true;
      return l.z + r <= zCaraSalienteAcropolis(s) - s.fondo;
    });
  };
}

export type FaseBuho = 'nada' | 'avisa' | 'pica' | 'vuelve';

/** El picado (de cada jugador): qué búho, en qué fase, y dónde va. */
export interface Picado {
  fase: FaseBuho;
  t: number;
  buho: number | null;
  /** El arco: de la repisa (a), por fuera (b), a donde estabas (c). */
  a: Punto3;
  b: Punto3;
  c: Punto3;
  largo: number;
  /** Por dónde va del arco (0, la repisa; 1, donde estabas) y dónde está. */
  q: number;
  x: number;
  y: number;
  z: number;
  /** Ya te ha dado en este picado. */
  dio: boolean;
  /** Lo que falta para que se lance otro (s), y cada búho, para volver a lanzarse. */
  espera: number;
  descansan: Map<number, number>;
}

const CERO = (): Punto3 => ({ x: 0, y: 0, z: 0 });
export function crearPicado(): Picado {
  return { fase: 'nada', t: 0, buho: null, a: CERO(), b: CERO(), c: CERO(), largo: 1, q: 0, x: 0, y: 0, z: 0, dio: false, espera: 0, descansan: new Map() };
}

/** Todo a su sitio (al volver a empezar o al cambiar de pantalla). */
export function reiniciarPicado(e: Picado): void {
  Object.assign(e, crearPicado());
}

/** El punto `q` (0-1) del arco. */
export function enElArco(a: Punto3, b: Punto3, c: Punto3, q: number): Punto3 {
  const [u, v, w] = [(1 - q) ** 2, 2 * q * (1 - q), q * q];
  return { x: a.x * u + b.x * v + c.x * w, y: a.y * u + b.y * v + c.y * w, z: a.z * u + b.z * v + c.z * w };
}

/** Por dónde sale el arco: lo que se abre hacia fuera y lo que sube, del más corto al más amplio. */
const ARCOS = [[5, 1], [6.5, 2], [6.5, 0], [8, 3], [8, -1], [10, 1]] as const;
/** En cuántos trozos se mira que no toque nada. */
const MIRAS = 28;

/** A dónde apunta: al pecho de quien tiene los pies en `j`, sin meterse en la pared. */
function alPecho(j: Punto3, s: SitioPicado): Punto3 {
  return { x: j.x, y: j.y + 1, z: Math.min(j.z, s.pared(j.y) - s.como.radio - 0.05) };
}

/** Lo largo que es un arco (m); null si toca algo. (El principio, saliendo de su repisa, no se mira.) */
function largoLibre(a: Punto3, m: Punto3, c: Punto3, aire: Aire): number | null {
  let largo = 0;
  let antes = a;
  for (let i = 1; i <= MIRAS; i++) {
    const p = enElArco(a, m, c, i / MIRAS);
    largo += Math.hypot(p.x - antes.x, p.y - antes.y, p.z - antes.z);
    antes = p;
    if (i > 2 && !aire(p.x, p.y, p.z)) return null;
  }
  return largo;
}

/** Un arco libre de la repisa de `b` al cuerpo de quien está en `j` (los pies); null si no hay ninguno. */
export function arcoLibre(b: Buho, j: Punto3, aire: Aire, s: SitioPicado = EN_GRECIA): { a: Punto3; b: Punto3; c: Punto3; largo: number } | null {
  const a = { x: b.x, y: b.y + s.como.alto, z: b.z };
  const c = alPecho(j, s);
  for (const [fuera, sube] of ARCOS) {
    const m = { x: (a.x + c.x) / 2, y: Math.max(a.y, c.y) + sube, z: Math.min(a.z, c.z) - fuera };
    const largo = largoLibre(a, m, c, aire);
    if (largo !== null) return { a, b: m, c, largo };
  }
  return null;
}

/** ¿Está descansando en una terraza (o en la cumbre), o abajo, en Plaka? Ahí no se le lanzan. */
function aSalvo(j: Punto3, s: SitioPicado): boolean {
  return j.y < s.suelo + 0.5 || s.paradas.some((p) => Math.abs(j.y - p) < 0.6);
}

export interface PasoPicado {
  /** Uno se ha fijado en ti: ulula y gira la cabeza. */
  avisa: boolean;
  /** Se lanza. */
  pica: boolean;
  /** Te ha dado. */
  acierta: boolean;
}

/**
 * Un paso. `jugador`: dónde tiene los pies (null si no se le puede lanzar
 * ninguno: sin vida, en un viaje, con el Minotauro detrás…).
 */
export function pasoPicado(e: Picado, buhos: readonly Buho[], aire: Aire, jugador: Punto3 | null, paso: number, sitio: SitioPicado = EN_GRECIA): PasoPicado {
  const como = sitio.como;
  const r: PasoPicado = { avisa: false, pica: false, acierta: false };
  e.espera = Math.max(e.espera - paso, 0);
  for (const [id, s] of e.descansan) {
    if (s <= paso) e.descansan.delete(id);
    else e.descansan.set(id, s - paso);
  }
  if (e.fase === 'nada') {
    if (!jugador || e.espera > 0 || aSalvo(jugador, sitio)) return r;
    let mejor: Buho | null = null;
    let cerca: number = como.vista;
    for (const b of buhos) {
      const d = Math.hypot(b.x - jugador.x, b.z - jugador.z);
      if (d >= cerca || Math.abs(b.y - jugador.y) > como.desnivel || e.descansan.has(b.id)) continue;
      // Solo a quien está en su misma parte (la roca, los Propileos…): entre los dos no hay ninguna terraza.
      if (sitio.parte(b.y) !== sitio.parte(jugador.y) || !arcoLibre(b, jugador, aire, sitio)) continue;
      mejor = b;
      cerca = d;
    }
    if (!mejor) return r;
    Object.assign(e, { fase: 'avisa', t: 0, buho: mejor.id, q: 0, dio: false, x: mejor.x, y: mejor.y + como.alto, z: mejor.z });
    r.avisa = true;
    return r;
  }
  e.t += paso;
  if (e.fase === 'avisa') {
    const b = buhos.find((x) => x.id === e.buho);
    if (!b || !jugador) return desistir(e, r, como);
    if (e.t < como.aviso) return r;
    // ¡Se lanza! A donde estás ahora; si te has ido lejos, has llegado a una terraza o ya no hay por dónde, se queda.
    const arco = Math.hypot(b.x - jugador.x, b.z - jugador.z) < como.vista + 2 && Math.abs(b.y - jugador.y) < como.desnivel + 2 && !aSalvo(jugador, sitio) && sitio.parte(b.y) === sitio.parte(jugador.y) ? arcoLibre(b, jugador, aire, sitio) : null;
    if (!arco) return desistir(e, r, como);
    Object.assign(e, { fase: 'pica', t: 0, ...arco });
    r.pica = true;
    return r;
  }
  if (e.fase === 'pica') {
    // Cada vez más deprisa.
    const u = Math.min((e.t * como.rapidez) / e.largo, 1);
    e.q = 0.45 * u + 0.55 * u * u;
    // Al principio te sigue (si por ahí no toca nada); luego ya no puede torcer.
    if (u < como.sigue && jugador) {
      const c = alPecho(jugador, sitio);
      if (largoLibre(e.a, e.b, c, aire) !== null) e.c = c;
    }
    Object.assign(e, enElArco(e.a, e.b, e.c, e.q));
    if (!e.dio && jugador && toca(e, jugador, como)) e.dio = r.acierta = true;
    if (u >= 1 || e.dio) Object.assign(e, { fase: 'vuelve', t: 0 });
    return r;
  }
  // Vuelve a su repisa por el mismo arco (que está libre).
  e.q = Math.max(e.q - (como.vuelta * paso) / e.largo, 0);
  Object.assign(e, enElArco(e.a, e.b, e.c, e.q));
  if (e.q === 0) desistir(e, r, como);
  return r;
}

/** Se acabó (ha vuelto, o no se lanza): el búho descansa, y los demás esperan un poco. */
function desistir(e: Picado, r: PasoPicado, como: ComoPica): PasoPicado {
  if (e.buho !== null) e.descansan.set(e.buho, como.descansa);
  Object.assign(e, { fase: 'nada', t: 0, buho: null, q: 0, espera: como.espera });
  return r;
}

/** El lobo lo ha espantado (decisión 118): deja de avisar o se da la vuelta, sin golpear, y todos se quedan quietos un rato. */
export function espantarBuhos(e: Picado, dura: number, como: ComoPica = BUHOS): void {
  if (e.fase === 'avisa') desistir(e, { avisa: false, pica: false, acierta: false }, como);
  else if (e.fase === 'pica') Object.assign(e, { fase: 'vuelve', t: 0 });
  e.espera = Math.max(e.espera, dura);
}

/** ¿Toca el cuerpo de quien tiene los pies en `j`? */
function toca(p: Punto3, j: Punto3, como: ComoPica): boolean {
  return p.y > j.y - 0.2 && p.y < j.y + 2 && Math.hypot(p.x - j.x, p.z - j.z) <= como.golpea;
}
