/*
 * Los CUERVOS de Londres (decisión 065; Gabi eligió «los cuervos de la
 * Torre»: vuelan y se lanzan en picado, −10). LÓGICA PURA: sin Three.js, sin
 * DOM y sin red.
 *
 * Como los gallos de la Torre Eiffel, van de lado a lado por delante de la
 * cara de The Shard que se sube, pero al pasar por el medio (por donde va el
 * zigzag de los salientes) SE LANZAN EN PICADO: bajan unos metros y se
 * acercan a la cara, y luego remontan. Si tocan al escalador, le quitan 10
 * (con los 1,5 s sin golpes de siempre). Salen solo de la semilla y del
 * tiempo: en una sala todos ven los mismos y también tocan a los rivales del
 * ordenador.
 */
import { crearAzar, derivarSemilla, entre } from './azar.ts';
import { BALCONES, CIMA_LONDRES, aMundoLondres, caraShard, centroZigzagShard, zCaraSalienteShard, type Shard } from './londres.ts';
import { perfilEsquiva, zEsquiva, type Estorbo, type Perfil } from './esquivar.ts';

export const CUERVOS = {
  /** Cuántos hay en la torre. */
  cantidad: 16,
  /** Vida que quitan. */
  danio: 10,
  /** Distancia (m) al centro del cuerpo para que golpee. */
  radioGolpe: 0.9,
  /** Lo que se pasan del zigzag a cada lado (m). */
  margen: 6,
  /** Lo que ocupa uno con las alas (m): de ahí lo que se aparta de salientes y balcones (decisión 086). */
  radio: 0.5,
} as const;

export interface Cuervo {
  id: number;
  /** Altura de vuelo, arriba (m del juego): desde ahí se lanza. */
  y: number;
  /** A cuánto vuela de la cara (m), arriba. */
  separacion: number;
  /** Velocidad de lado (m/s). */
  rapidez: number;
  /** Dónde está de su ida y vuelta al empezar (0-1). */
  fase: number;
  /** Lo que baja en el picado (m). */
  picado: number;
  /** Para rodear los salientes y los balcones por delante (decisión 086); sin él, nada que esquivar. */
  esquiva?: Perfil;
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

/** Cuervos repartidos por la altura de la torre, cada uno en su franja; ni junto al suelo ni pegados a los balcones. */
export function generarCuervos(semilla: number, t: Shard, cantidad: number = CUERVOS.cantidad): Cuervo[] {
  const azar = crearAzar(derivarSemilla(semilla, 3000 + t.indice));
  const desde = t.base + 12;
  const hasta = CIMA_LONDRES - 5;
  const cuervos: Cuervo[] = [];
  for (let i = 0; i < cantidad; i++) {
    let y = desde + ((hasta - desde) * (i + azar())) / cantidad;
    for (const b of BALCONES) if (y > b.y - 1 && y < b.y + 5) y = b.y + 5;
    const c: Cuervo = { id: t.indice * 100 + i, y, separacion: entre(azar, 2.5, 4.5), rapidez: entre(azar, 3, 5), fase: azar(), picado: entre(azar, 2, 3.5) };
    const { u, ancho } = centroZigzagShard(y);
    const R = ancho + CUERVOS.margen;
    const r = CUERVOS.radio;
    // En el picado baja: a cada punto, a su altura de ese punto.
    c.esquiva = perfilEsquiva(estorbosShard(t), u - R, u + R, (uu) => {
      const yy = c.y - c.picado * hondura((uu - u + R) / (2 * R));
      return [yy - r, yy + r];
    }, r);
    cuervos.push(c);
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
  const { u, ancho } = centroZigzagShard(c.y);
  const R = ancho + CUERVOS.margen;
  const vuelta = 4 * R;
  const p = (((c.fase * vuelta + c.rapidez * tiempo) % vuelta) + vuelta) % vuelta;
  const ida = p < 2 * R;
  const desplazado = ida ? -R + p : R - (p - 2 * R);
  // En el medio de cada pasada, el picado: baja y se acerca a la cara (lo más hondo, en el centro).
  const hondo = hondura((desplazado + R) / (2 * R));
  const y = c.y - c.picado * hondo;
  // A su distancia de la cara o, si hay algo que sale más, rodeándolo por delante (decisión 086).
  const w = aMundoLondres(u + desplazado, Math.min(caraShard(y).z - c.separacion * (1 - 0.55 * hondo), zEsquiva(c.esquiva, u + desplazado)));
  return { x: w.x, y, z: w.z, sentido: ida ? 1 : -1, picado: hondo };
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
