/*
 * EL ACECHO de los animales del suelo (decisión 112; Gabi, 5-dic: «solo los
 * osos y los cuervos van a por ti; los demás están por ahí y si no los buscas
 * tú no te quitan vida. Deberían ir todos a por ti cuando pasas cerca, no en
 * plan horda: las ratas, pasas al lado y como si nada; los gatos, igual»).
 *
 * Las ratas, los gatos, los camellos, los canguros, los monos, las llamas, los zorros, los pandas y los jaguares siguen yendo y viniendo por su recta
 * (salen de la semilla y del tiempo: en una sala todos los ven igual). Encima
 * de eso, cada jugador lleva su ACECHO: un desvío de cada animal respecto a
 * su recta.
 * - Si pasas cerca (a menos de `vista` m) y a su altura, el MÁS CERCANO sale
 *   de su recta a por ti, más despacio de lo que corres: se le puede dejar
 *   atrás. Solo uno a la vez: nada de manadas.
 * - No se aleja más de `alcance` m de su recta, ni se sale de su suelo (ni se
 *   tira de una cornisa ni atraviesa nada); al rato (`dura` s), si te pierde
 *   o si te golpea, vuelve a su recta y no repite hasta pasado `espera` s.
 *
 * Como los osos (decisión 053), cada jugador tiene el suyo y solo le persigue
 * a él: a los rivales del ordenador los animales les siguen pasando por su
 * recta, igual en todos los ordenadores. LÓGICA PURA: sin Three.js, sin DOM y
 * sin red.
 */

/** Cómo acecha un tipo de animal. */
export interface ManeraDeAcechar {
  /** A cuánto te ve (m, en horizontal) y a cuánto te pierde. */
  vista: number;
  pierde: number;
  /** Lo rápido que va a por ti y que vuelve (m/s; el jugador anda a 6 y corre a 10). */
  rapidez: number;
  /** Lo más que se aparta de su recta (m). */
  alcance: number;
  /** Lo más que te persigue de una vez (s) y lo que espera después para volver a hacerlo (s). */
  dura: number;
  espera: number;
}

export const ACECHO = {
  rata: { vista: 7, pierde: 11, rapidez: 5, alcance: 9, dura: 4, espera: 4 },
  gato: { vista: 7, pierde: 11, rapidez: 5.5, alcance: 9, dura: 3.5, espera: 4 },
  camello: { vista: 8, pierde: 12, rapidez: 3, alcance: 10, dura: 5, espera: 5 },
  /** (decisión 140) Solo en el aire, en el brinco: agazapado no avanza (`maneraCanguro`). */
  canguro: { vista: 8, pierde: 12, rapidez: 5, alcance: 9, dura: 5, espera: 5 },
  /** (decisión 144) El más rápido, pero a carreritas: sentado no avanza (`maneraMono`). */
  mono: { vista: 9, pierde: 13, rapidez: 6.5, alcance: 10, dura: 5, espera: 4.5 },
  /** (decisión 145) Al paso, despacio; pastando o escupiendo no avanza (`maneraLlama`): de cerca, escupe (reglas/llamas.ts). */
  llama: { vista: 10, pierde: 14, rapidez: 2.6, alcance: 9, dura: 7, espera: 5 },
  /** (decisión 146) Al trote, a trechos; escuchando, agachado o en el aire no avanza (`maneraZorro`): de cerca, salta (reglas/zorros.ts). */
  zorro: { vista: 9, pierde: 13, rapidez: 4.5, alcance: 10, dura: 6, espera: 5 },
  /** (decisión 151) Despacio y con cabezonería; hecho una bola no avanza (`maneraPanda`): de cerca, rueda (reglas/pandas.ts). */
  panda: { vista: 10, pierde: 14, rapidez: 3.2, alcance: 12, dura: 7, espera: 5 },
  /** (decisión 153) Sigiloso: solo avanza si no lo miras (`maneraJaguar`); mirado, se queda clavado, y al rato se cansa (reglas/jaguares.ts). */
  jaguar: { vista: 13, pierde: 18, rapidez: 4.8, alcance: 16, dura: 10, espera: 6 },
  /** Hasta qué desnivel (m) te ve: en otra terraza u otra cornisa, no. */
  desnivel: 0.6,
} as const satisfies Record<string, ManeraDeAcechar | number>;

/** El desvío de un animal respecto a su recta (m, en el mundo) y hacia dónde mira mientras dura (rad, 0 = +z). */
export interface Desvio {
  dx: number;
  dz: number;
  rumbo?: number;
}

/** Los desvíos de los animales (por su id): lo que se suma a donde estaría en su recta. */
export type Desvios = ReadonlyMap<number, Desvio>;

/** Un animal en este paso: su id, dónde estaría en su recta y cómo acecha. */
export interface AnimalAcecho {
  id: number;
  x: number;
  y: number;
  z: number;
  manera: ManeraDeAcechar;
  /** Dónde estaba su recta en el paso anterior: con esto, mientras te persigue no le arrastra su paseo (los jaguares: clavados, ni un pelo). */
  antes?: { x: number; z: number };
}

export interface Acecho {
  desvios: Map<number, Desvio>;
  /** El que te persigue ahora (su id) y lo que lleva (s); null, ninguno. */
  cazador: number | null;
  tiempo: number;
  /** Lo que le falta a cada uno para poder volver a perseguirte (s). */
  esperas: Map<number, number>;
}

export function crearAcecho(): Acecho {
  return { desvios: new Map(), cazador: null, tiempo: 0, esperas: new Map() };
}

/** Dónde está el animal con su desvío. */
export function conDesvio<T extends { x: number; z: number; rumbo: number }>(p: T, d: Desvio | undefined): T {
  if (!d) return p;
  return { ...p, x: p.x + d.dx, z: p.z + d.dz, rumbo: d.rumbo ?? p.rumbo };
}

/**
 * Un paso del acecho. `animales`: los de la pantalla en este paso (dónde
 * estarían en su recta). `jugador`: dónde está (null: no persiguen, p. ej.
 * en un viaje). `puedeIr(x, z, y)`: si el animal puede estar ahí (su suelo, a
 * su altura, y nada que choque).
 */
export function pasoAcecho(a: Acecho, animales: readonly AnimalAcecho[], jugador: { x: number; y: number; z: number } | null, paso: number, puedeIr: (x: number, z: number, y: number) => boolean): void {
  for (const [id, t] of a.esperas) {
    if (t <= paso) a.esperas.delete(id);
    else a.esperas.set(id, t - paso);
  }
  const donde = (b: AnimalAcecho) => {
    const d = a.desvios.get(b.id);
    return { x: b.x + (d?.dx ?? 0), z: b.z + (d?.dz ?? 0) };
  };
  const aSuAltura = (b: AnimalAcecho) => jugador !== null && Math.abs(jugador.y - b.y) <= ACECHO.desnivel;

  // ¿Sigue persiguiendo? Si te pierde, te has ido de su altura o ya lleva mucho, lo deja.
  const cazador = a.cazador === null ? undefined : animales.find((b) => b.id === a.cazador);
  if (a.cazador !== null) {
    a.tiempo += paso;
    const p = cazador && donde(cazador);
    if (!cazador || !jugador || !p || !aSuAltura(cazador) || a.tiempo > cazador.manera.dura || Math.hypot(jugador.x - p.x, jugador.z - p.z) > cazador.manera.pierde) dejar(a, cazador?.manera.espera);
  }
  // Si no persigue ninguno, el más cercano que te ve (a tu altura y sin esperar) sale a por ti.
  if (a.cazador === null && jugador) {
    let mejor: AnimalAcecho | null = null;
    let cerca = Infinity;
    for (const b of animales) {
      if (a.esperas.has(b.id) || !aSuAltura(b)) continue;
      const p = donde(b);
      const d = Math.hypot(jugador.x - p.x, jugador.z - p.z);
      if (d < b.manera.vista && d < cerca) {
        mejor = b;
        cerca = d;
      }
    }
    if (mejor) {
      a.cazador = mejor.id;
      a.tiempo = 0;
    }
  }

  for (const b of animales) {
    const d = a.desvios.get(b.id) ?? { dx: 0, dz: 0 };
    let { dx, dz } = d;
    let rumbo: number | undefined;
    const paso1 = b.manera.rapidez * paso;
    if (b.id === a.cazador && jugador) {
      if (b.antes) {
        dx += b.antes.x - b.x;
        dz += b.antes.z - b.z;
      }
      // A por ti: hacia donde estás, sin apartarse más de `alcance` de su recta ni salirse de su suelo.
      const hx = jugador.x - (b.x + dx);
      const hz = jugador.z - (b.z + dz);
      const largo = Math.hypot(hx, hz);
      rumbo = Math.atan2(hx, hz);
      if (largo > 0.3) {
        let nx = dx + (hx / largo) * Math.min(paso1, largo);
        let nz = dz + (hz / largo) * Math.min(paso1, largo);
        const lejos = Math.hypot(nx, nz);
        // (Si su recta se ha ido más lejos, no se aparta más: nunca de un tirón.)
        const tope = Math.max(b.manera.alcance, Math.hypot(dx, dz));
        if (lejos > tope) {
          nx *= tope / lejos;
          nz *= tope / lejos;
        }
        if (puedeIr(b.x + nx, b.z + nz, b.y)) {
          dx = nx;
          dz = nz;
        }
      }
    } else if (dx !== 0 || dz !== 0) {
      // De vuelta a su recta, mirando hacia ella.
      const largo = Math.hypot(dx, dz);
      rumbo = Math.atan2(-dx, -dz);
      if (largo <= paso1) dx = dz = 0;
      else {
        dx -= (dx / largo) * paso1;
        dz -= (dz / largo) * paso1;
      }
    }
    if (dx === 0 && dz === 0) a.desvios.delete(b.id);
    else a.desvios.set(b.id, { dx, dz, rumbo });
  }
}

/** Deja de perseguir (te ha perdido o te ha golpeado): vuelve a su recta y espera antes de repetir. */
function dejar(a: Acecho, espera?: number): void {
  if (a.cazador === null) return;
  a.esperas.set(a.cazador, espera ?? ESPERA_POR_DEFECTO);
  a.cazador = null;
  a.tiempo = 0;
}
const ESPERA_POR_DEFECTO = 4;

/** El que te persigue ahora, donde está (con su desvío); null si ninguno. */
export function cazadorAcecho(a: Acecho, animales: readonly AnimalAcecho[]): (AnimalAcecho & { x: number; z: number }) | null {
  if (a.cazador === null) return null;
  const b = animales.find((x) => x.id === a.cazador);
  if (!b) return null;
  const d = a.desvios.get(b.id);
  return { ...b, x: b.x + (d?.dx ?? 0), z: b.z + (d?.dz ?? 0) };
}

/** El lobo lo espanta (decisión 113): el que te perseguía vuelve a su recta y tarda `espera` s en repetir. */
export function ahuyentarAcecho(a: Acecho, espera: number): void {
  dejar(a, espera);
}

/** Te ha golpeado: el que te perseguía se aparta (vuelve a su recta) y espera `espera` s para repetir. */
export function golpeoAcecho(a: Acecho, espera: number): void {
  dejar(a, espera);
}

/** Todo a su sitio (al volver a empezar). */
export function reiniciarAcecho(a: Acecho): void {
  a.desvios.clear();
  a.esperas.clear();
  a.cazador = null;
  a.tiempo = 0;
}
