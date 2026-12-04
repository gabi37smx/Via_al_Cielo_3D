/*
 * Los CUERVOS de Londres (decisión 065; Gabi eligió «los cuervos de la
 * Torre»: vuelan y se lanzan en picado, −10). LÓGICA PURA: sin Three.js, sin
 * DOM y sin red.
 *
 * Como los gallos de la Torre Eiffel, van de lado a lado por delante de la
 * cara de The Shard que se sube, pero al pasar por el medio (por donde va el
 * zigzag de los salientes) SE LANZAN EN PICADO: bajan unos metros y se
 * acercan a la cara hasta pasar por encima de un peldaño, a la altura del
 * cuerpo (decisión 099), y luego remontan. Si tocan al escalador, le quitan 10
 * (con los 1,5 s sin golpes de siempre). Salen solo de la semilla y del
 * tiempo: en una sala todos ven los mismos y también tocan a los rivales del
 * ordenador.
 */
import { crearAzar, derivarSemilla, entre } from './azar.ts';
import { BALCONES, CIMA_LONDRES, aMundoLondres, caraShard, zCaraSalienteShard, type Shard } from './londres.ts';
import { carrilSobre, idaYVuelta, tocaAlgo, type Estorbo } from './esquivar.ts';

export const CUERVOS = {
  /**
   * Cuántos hay en la torre. Eran 16, pero desde la decisión 099 cada picado
   * acaba sobre un peldaño, a la altura del cuerpo: con 16, el escalador del
   * ordenador recibía 5,6 golpes por subida. Con 9, unos 3,4.
   */
  cantidad: 9,
  /** Vida que quitan. */
  danio: 10,
  /** Distancia (m) al centro del cuerpo para que golpee. */
  radioGolpe: 0.9,
  /** Lo que ocupa uno con las alas (m): de ahí lo que se aparta de salientes y balcones (decisión 086). */
  radio: 0.5,
} as const;

export interface Cuervo {
  id: number;
  /** Altura de vuelo, arriba (m del juego): desde ahí se lanza. */
  y: number;
  /** Lo que baja en el picado (m): abajo del todo, a la altura del cuerpo sobre su peldaño (decisión 099). */
  picado: number;
  /** Por dónde pasa abajo del todo (z del marco de Londres): encima del peldaño, a media profundidad. */
  z: number;
  /** Lo que se aleja de ahí hacia fuera cuando va arriba (m). */
  separacion: number;
  /** El medio de su pasada (x del marco de Londres: su peldaño) y lo que se aparta a cada lado (m). */
  u: number;
  R: number;
  /** Velocidad de lado (m/s). */
  rapidez: number;
  /** Dónde está de su ida y vuelta al empezar (0-1). */
  fase: number;
}

/** Dónde está el cuervo (en el mundo), hacia qué lado vuela y si va en picado (0-1). */
export interface PosicionCuervo {
  x: number;
  y: number;
  z: number;
  sentido: 1 | -1;
  /** Lo metido que está en el picado: 0 arriba, 1 en lo más bajo. */
  picado: number;
}

/** Lo que mide una pasada como mucho y como poco (m a cada lado de su peldaño). */
const PASADA = { max: 12, min: 3 } as const;

/** Dónde va el cuervo en el punto `d` de su pasada (de −R a R): arriba y fuera en los extremos; abajo, sobre su peldaño. */
function puntoPasada(c: Pick<Cuervo, 'y' | 'picado' | 'z' | 'separacion' | 'R'>, d: number): { y: number; z: number; hondo: number } {
  const hondo = hondura((d + c.R) / (2 * c.R));
  return { y: c.y - c.picado * hondo, z: c.z - c.separacion * (1 - hondo), hondo };
}

/**
 * Cuervos repartidos por la altura de la torre, ni junto al suelo ni pegados
 * a los balcones. Cada uno se lanza en picado sobre un peldaño: abajo del
 * todo pasa por encima de él a la altura del cuerpo (decisión 099: así toca a
 * quien sube) y arriba va más alto y más fuera. Su pasada se acorta hasta que
 * no toca nada en todo el recorrido.
 */
export function generarCuervos(semilla: number, t: Shard, cantidad: number = CUERVOS.cantidad): Cuervo[] {
  const azar = crearAzar(derivarSemilla(semilla, 3000 + t.indice));
  const estorbos = estorbosShard(t);
  const cara = (_u: number, y: number) => caraShard(y).z;
  const r = CUERVOS.radio;
  const peldanos = t.salientes
    .filter((s) => s.tipo !== 'descansillo' && s.y > t.base + 9 && s.y < CIMA_LONDRES - 8 && BALCONES.every((b) => s.y + 1 < b.y - 1 || s.y + 1 >= b.y + 3))
    .map((s) => estorbos[t.salientes.indexOf(s)]!);
  const cuervos: Cuervo[] = [];
  for (let i = 0; i < cantidad; i++) {
    const franja = Math.floor((peldanos.length * (i + azar())) / cantidad);
    const picado = entre(azar, 2, 3.5);
    const separacion = entre(azar, 2.5, 4.5);
    const rapidez = entre(azar, 3, 5);
    const fase = azar();
    for (let k = 0; k < 10; k++) {
      const p = peldanos[(franja + k) % peldanos.length];
      if (!p) break;
      const carril = carrilSobre(p, estorbos, cara, r, azar, 2 * PASADA.min);
      if (!carril) continue;
      // La pasada más larga (hasta PASADA.max a cada lado) que no toca nada en todo el picado.
      const base = { y: carril.y + picado, picado, z: carril.z, separacion };
      let R = 0;
      for (let rr = PASADA.max; rr >= PASADA.min; rr -= 0.5) {
        let libre = true;
        for (let d = -rr; d <= rr + 1e-9 && libre; d += 0.25) {
          const q = puntoPasada({ ...base, R: rr }, d);
          if (tocaAlgo(estorbos, cara, carril.u + d, q.y, q.z, r)) libre = false;
        }
        if (libre) {
          R = rr;
          break;
        }
      }
      if (R === 0) continue;
      cuervos.push({ id: t.indice * 100 + i, ...base, u: carril.u, R, rapidez, fase });
      break;
    }
  }
  return cuervos;
}

/** Lo hondo del picado (0-1) en cada punto de la pasada (0 en un extremo, 1 en el otro): lo más hondo, en el medio. */
function hondura(s: number): number {
  return Math.sin(Math.PI * s) ** 2;
}

/** Lo que sale de la cara de la torre: los salientes y los balcones (decisión 086). */
function estorbosShard(t: Shard): Estorbo[] {
  return [
    ...t.salientes.map((s) => ({ u0: s.u - s.ancho / 2, u1: s.u + s.ancho / 2, y0: s.y - s.grosor, y1: s.y, fuera: zCaraSalienteShard(s) - s.fondo })),
    ...BALCONES.map((b) => ({ u0: b.rect.x0, u1: b.rect.x1, y0: b.y - 1, y1: b.y + 0.1, fuera: b.rect.z0 })),
  ];
}

export function posicionCuervo(c: Cuervo, tiempo: number): PosicionCuervo {
  // De lado a lado; en el medio de cada pasada, el picado: baja y se acerca a la cara hasta pasar por encima de su peldaño.
  const { u, sentido } = idaYVuelta(c.u - c.R, c.u + c.R, c.fase, c.rapidez, tiempo);
  const q = puntoPasada(c, u - c.u);
  const w = aMundoLondres(u, q.z);
  return { x: w.x, y: q.y, z: w.z, sentido, picado: q.hondo };
}

/** ¿Pasa algún cuervo a menos de `radio` m de (x, y, z)? Para que se le oiga graznar. */
export function cuervoCerca(cuervos: Cuervo[], tiempo: number, x: number, y: number, z: number, radio: number): boolean {
  for (const c of cuervos) {
    if (c.y - y > radio + 4 || y - c.y > radio + 1) continue;
    const p = posicionCuervo(c, tiempo);
    if (Math.hypot(p.x - x, p.y - y, p.z - z) < radio) return true;
  }
  return false;
}
