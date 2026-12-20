/*
 * Lo que hay POR EL SUELO de la cueva oscura (decisión 088): los cofres de los
 * descansillos y las estalagmitas del suelo. Antes solo se dibujaban
 * (mundo/adornos.ts: «solo se ve») y se atravesaban; ahora sus sitios salen de
 * aquí y los usan A LA VEZ el dibujo y las reglas, como los obstáculos de las
 * ciudades (decisión 083): lo que se ve y lo que choca no se pueden separar.
 *
 * - Un COFRE es una caja que se pisa (de un salto se sube uno encima).
 * - Una ESTALAGMITA es un poste (las que no llegan a un escalón se pisan sin más).
 *
 * Los fósiles y los esqueletos van metidos en la pared y los cráneos son más
 * bajos que un escalón: esos siguen siendo solo dibujo. LÓGICA PURA.
 */
import { crearAzar, entre } from './azar.ts';
import { colocar, type Caja, type Obstaculos } from './obstaculos.ts';
import { PUESTOS, RADIO_PARED, puntoDeSalida, sobreSaliente, type Saliente, type Tramo } from './torre.ts';

/** La semilla fija de los adornos de la cueva: todos los jugadores de una sala los ven en el mismo sitio. */
export const SEMILLA_ADORNOS_CUEVA = 5101;

/** Las medidas de un cofre abierto (m): largo (a lo largo de la pared), fondo de la caja y alto; detrás, la tapa levantada. */
export const COFRE = { largo: 1, fondo: 0.6, alto: 0.6, tapa: { fondo: 0.2, alto: 1 } } as const;
/** Los que hay como mucho en la cueva (decisión 142: uno o dos por pantalla). */
const MAX_COFRES = 2;

export interface Cofre {
  x: number;
  z: number;
  /** La cara de arriba del descansillo donde está (m). */
  y: number;
  /** Giro (rad, como `rotation.y` de Three.js): mirando al centro del pozo. */
  giro: number;
}

export interface Estalagmita {
  x: number;
  z: number;
  alto: number;
  /** El radio de la base (m): se estrecha hasta la punta. */
  radio: number;
}

export interface AdornosDelSuelo {
  cofres: Cofre[];
  estalagmitas: Estalagmita[];
}

/** Punto encima de un saliente, junto a la pared y hacia un extremo (`lado` −1 o 1), mirando al centro del pozo. */
export function rinconDe(s: Saliente, lado: number, separacion: number): { x: number; z: number; giro: number } {
  const radio = RADIO_PARED - separacion;
  const a = s.angulo + (lado * (s.ancho / 2 - 0.45)) / RADIO_PARED;
  return { x: Math.cos(a) * radio, z: Math.sin(a) * radio, giro: -Math.PI / 2 - a };
}

/**
 * Los cofres (en algunos descansillos, en un extremo contra la pared) y las
 * estalagmitas (cerca de la pared, lejos de las salidas y de los primeros
 * salientes) del tramo, con la semilla de los adornos.
 */
export function adornosDelSuelo(tramo: Tramo, semilla = SEMILLA_ADORNOS_CUEVA): AdornosDelSuelo {
  const azar = crearAzar(semilla);
  const cofres: Cofre[] = [];
  for (const s of tramo.salientes.filter((x) => x.tipo === 'descansillo' && azar() < 0.6)) {
    const r = rinconDe(s, azar() < 0.5 ? -1 : 1, 0.45);
    cofres.push({ x: r.x, z: r.z, y: s.y, giro: r.giro });
  }
  // Si salen más, el más bajo y el más alto.
  if (cofres.length > MAX_COFRES) cofres.splice(1, cofres.length - MAX_COFRES);
  const estalagmitas: Estalagmita[] = [];
  const salidas = Array.from({ length: PUESTOS }, (_, p) => puntoDeSalida(tramo, p));
  const primeros = tramo.salientes.slice(0, 3);
  for (let i = 0; i < 200 && estalagmitas.length < 34; i++) {
    const a = azar() * Math.PI * 2;
    const radio = RADIO_PARED - entre(azar, 0.3, 2.2);
    const x = Math.cos(a) * radio;
    const z = Math.sin(a) * radio;
    if (salidas.some((s) => Math.hypot(s.x - x, s.z - z) < 2.5)) continue;
    if (primeros.some((s) => sobreSaliente(s, x, z, 1))) continue;
    estalagmitas.push({ x, z, alto: entre(azar, 0.4, 2.6), radio: entre(azar, 0.15, 0.4) });
  }
  return { cofres, estalagmitas };
}

/** Lo que choca de un cofre: la caja, llena de monedas, y la tapa levantada detrás. Se pisan. */
export function cajasDeCofre(c: Cofre, suelo = 0): Caja[] {
  const { largo, fondo, alto, tapa } = COFRE;
  const y0 = c.y - suelo;
  const pieza = (z: number, mz: number, y1: number): Caja => colocar({ x: 0, z, mx: largo / 2, mz, y0, y1: y0 + y1, pisable: true }, c.x, c.z, c.giro);
  // El conjunto, centrado en (x, z): la caja delante (+z) y la tapa detrás.
  return [pieza(tapa.fondo / 2, fondo / 2, alto), pieza(-fondo / 2, tapa.fondo / 2, tapa.alto)];
}

/**
 * Lo que choca de los adornos del suelo (alturas sobre el suelo de la cueva,
 * que está a 0): los cofres, que se pisan, y las estalagmitas, con el radio
 * de su mitad (es un cono: arriba es más fino).
 */
export function obstaculosCueva(a: AdornosDelSuelo, suelo = 0): Obstaculos {
  return {
    cajas: a.cofres.flatMap((c) => cajasDeCofre(c, suelo)),
    postes: a.estalagmitas.map((e) => ({ x: e.x, z: e.z, r: e.radio * 0.6, y1: e.alto })),
  };
}
