/*
 * POR DÓNDE PUEDEN IR LOS ANIMALES QUE ANDAN (decisión 086; Gabi: «que los
 * animales no los atraviesen sino que los esquiven»). Las ratas, los gatos y
 * los camellos van y vienen por su recta; antes la recta salía al azar y
 * cruzaba taxis, farolas, palmeras, puestos… Ahora, al crearlos, su recta se
 * comprueba con el MISMO suelo y los mismos límites que el jugador: si cruza
 * algo, se busca otra o se acorta por lo libre. Su posición sigue saliendo
 * solo de la semilla y del tiempo (en una sala, todos los ven igual).
 * LÓGICA PURA.
 */
import { CONFIG } from '../config.ts';
import type { Suelo } from '../jugador/control.ts';
import type { Limite } from './ladera.ts';

const C = CONFIG.escalador;

/** El suelo y los límites de un sitio (en el marco que sea, con las alturas del juego). */
export interface Entorno {
  suelo: Suelo;
  limite?: Limite;
}

/** Lo que ocupa un animal: su radio (m, desde el centro) y su alto. */
export interface Cuerpo {
  radio: number;
  alto: number;
}

/**
 * Cada cuánto se mira una recta (m). Lo más fino que choca (una farola: su
 * radio más el del cuerpo del jugador, que ya cuentan los límites) ocupa casi
 * 1 m: a medio metro no se salta nada.
 */
const PASO = 0.5;

/**
 * ¿Cabe el animal con las patas en `y` en (x, z)? En su mismo suelo (ni un
 * hoyo ni un escalón), fuera de lo que choca y sin nada más bajo que él encima.
 */
export function cabeAnimal(en: Entorno, x: number, z: number, y: number, c: Cuerpo): boolean {
  if (Math.abs(en.suelo(x, z, y + 0.3) - y) > 0.06) return false;
  // Encima: lo que tenga su cara de abajo por debajo de su lomo.
  let techo = y + c.alto + 2;
  for (let k = 0; k < 4; k++) {
    const arriba = en.suelo(x, z, techo);
    if (arriba <= y + 0.06) break;
    const g = en.suelo.grosor?.(x, z, arriba) ?? 0;
    if (arriba <= y + c.alto || (g > 0 && arriba - g < y + c.alto)) return false;
    techo = arriba - 1e-3;
  }
  if (!en.limite) return true;
  // Los límites ya cuentan con el radio del cuerpo del jugador: alrededor, lo que el animal tenga de más.
  const extra = Math.max(c.radio - C.radio, 0);
  const puntos: readonly (readonly [number, number])[] = extra > 0 ? [[0, 0], ...Array.from({ length: 8 }, (_, k) => [Math.cos((k * Math.PI) / 4) * extra, Math.sin((k * Math.PI) / 4) * extra] as const)] : [[0, 0]];
  return puntos.every(([dx, dz]) => en.limite!({ x: x + dx, z: z + dz }, y) === null);
}

type Punto = { x: number; z: number };

/** Los puntos de la recta, cada `PASO` m, y si el animal cabe en cada uno. */
function muestras(en: Entorno, a: Punto, b: Punto, y: number, c: Cuerpo): { p: Punto; cabe: boolean }[] {
  const largo = Math.hypot(b.x - a.x, b.z - a.z);
  const n = Math.max(Math.ceil(largo / PASO), 1);
  return Array.from({ length: n + 1 }, (_, i) => {
    const p = { x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n };
    return { p, cabe: cabeAnimal(en, p.x, p.z, y, c) };
  });
}

/** ¿Puede ir y venir por toda la recta de `a` a `b` sin tocar nada? */
export function rectaLibre(en: Entorno, a: Punto, b: Punto, y: number, c: Cuerpo): boolean {
  return muestras(en, a, b, y, c).every((m) => m.cabe);
}

/** El trozo libre más largo de la recta (o null si ninguno llega a `minimo` m). */
export function trozoLibre(en: Entorno, a: Punto, b: Punto, y: number, c: Cuerpo, minimo: number): { desde: Punto; hasta: Punto } | null {
  const m = muestras(en, a, b, y, c);
  let mejor: { desde: Punto; hasta: Punto; largo: number } | null = null;
  let inicio = -1;
  for (let i = 0; i <= m.length; i++) {
    const cabe = i < m.length && m[i]!.cabe;
    if (cabe && inicio < 0) inicio = i;
    if (!cabe && inicio >= 0) {
      const desde = m[inicio]!.p;
      const hasta = m[i - 1]!.p;
      const largo = Math.hypot(hasta.x - desde.x, hasta.z - desde.z);
      if (largo >= minimo && (!mejor || largo > mejor.largo)) mejor = { desde, hasta, largo };
      inicio = -1;
    }
  }
  return mejor ? { desde: mejor.desde, hasta: mejor.hasta } : null;
}

/**
 * Una recta al azar por la que quepa entera (`proponer` da una nueva cada
 * vez); si en `intentos` no sale ninguna, el trozo libre más largo de la
 * última (o null si ni eso llega a `minimo` m).
 */
export function rectaQueCabe(en: Entorno, y: number, c: Cuerpo, proponer: () => { desde: Punto; hasta: Punto }, intentos = 30, minimo = 8): { desde: Punto; hasta: Punto } | null {
  let ultima = proponer();
  for (let i = 0; i < intentos; i++) {
    if (rectaLibre(en, ultima.desde, ultima.hasta, y, c)) return ultima;
    if (i < intentos - 1) ultima = proponer();
  }
  return trozoLibre(en, ultima.desde, ultima.hasta, y, c, minimo);
}
