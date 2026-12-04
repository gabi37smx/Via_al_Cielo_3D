/*
 * Los GALLOS VOLADORES de París (decisión 059; en el 2D, «gallos voladores»
 * que quitan 10). LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Como las águilas de la montaña: vuelan de lado a lado por delante de la
 * cara de la Torre Eiffel que se sube (a la altura de los salientes, a entre
 * 1 y 3,5 m de la cara), subiendo y bajando un poco. Si tocan al escalador,
 * le quitan 10 (con los 1,5 s sin golpes de siempre). Salen solo de la
 * semilla y del tiempo: en una sala todos ven los mismos y también tocan a
 * los rivales del ordenador (la simulación los lleva).
 */
import { crearAzar, derivarSemilla, entre } from './azar.ts';
import { CIMA_PARIS, PLATAFORMAS, caraEiffel, centroZigzagEiffel, zCaraSaliente, type Eiffel } from './eiffel.ts';
import { perfilEsquiva, zEsquiva, type Estorbo, type Perfil } from './esquivar.ts';
import { aMundoParis } from './paris.ts';

export const GALLOS = {
  /** Cuántos hay en la torre. */
  cantidad: 16,
  /** Vida que quita (como en el 2D). */
  danio: 10,
  /** Distancia (m) al centro del cuerpo para que golpee. */
  radioGolpe: 0.9,
  /** Lo que se pasan del zigzag a cada lado (m). */
  margen: 5,
  /** Lo que ocupa uno con las alas (m): de ahí lo que se aparta de salientes y plataformas (decisión 086). */
  radio: 0.5,
} as const;

export interface Gallo {
  id: number;
  /** Altura media de vuelo (m del juego). */
  y: number;
  /** A cuánto vuela de la cara (m): por delante, donde están los salientes. */
  separacion: number;
  /** Velocidad de lado (m/s). */
  rapidez: number;
  /** Dónde está de su ida y vuelta al empezar (0-1). */
  fase: number;
  /** Cuánto sube y baja mientras vuela (m). */
  vaiven: number;
  /** Para rodear los salientes y las plataformas por delante (decisión 086); sin él, nada que esquivar. */
  esquiva?: Perfil;
}

/** Dónde está el gallo (en el mundo) y hacia qué lado vuela (+1 hacia +x, −1 hacia −x). */
export interface PosicionGallo {
  x: number;
  y: number;
  z: number;
  sentido: 1 | -1;
}

/** Gallos repartidos por la altura de la torre, cada uno en su franja; ni junto al suelo ni pegados a las plataformas. */
export function generarGallos(semilla: number, e: Eiffel, cantidad: number = GALLOS.cantidad): Gallo[] {
  const azar = crearAzar(derivarSemilla(semilla, 3000 + e.indice));
  const desde = e.base + 10;
  const hasta = CIMA_PARIS - 6;
  const gallos: Gallo[] = [];
  for (let i = 0; i < cantidad; i++) {
    let y = desde + ((hasta - desde) * (i + azar())) / cantidad;
    // Lejos de las plataformas (ahí se descansa).
    for (const p of PLATAFORMAS) if (Math.abs(y - p.y) < 3) y = p.y + (y < p.y ? -3 : 3);
    const g: Gallo = { id: e.indice * 100 + i, y, separacion: entre(azar, 1, 3.5), rapidez: entre(azar, 2.5, 4.5), fase: azar(), vaiven: entre(azar, 0.3, 0.8) };
    const { u, ancho } = centroZigzagEiffel(y);
    const R = ancho + GALLOS.margen;
    const r = GALLOS.radio;
    g.esquiva = perfilEsquiva(estorbosEiffel(e), u - R, u + R, () => [g.y - g.vaiven - r, g.y + g.vaiven + r], r);
    gallos.push(g);
  }
  return gallos;
}

/** Lo que sale de la cara de la torre: los salientes y las plataformas (decisión 086). */
function estorbosEiffel(e: Eiffel): Estorbo[] {
  return [
    ...e.salientes.map((s) => ({ u0: s.u - s.ancho / 2, u1: s.u + s.ancho / 2, y0: s.y - s.grosor, y1: s.y, fuera: zCaraSaliente(s) - s.fondo })),
    ...PLATAFORMAS.map((p) => ({ u0: p.rect.x0, u1: p.rect.x1, y0: p.y - 1, y1: p.y + 0.1, fuera: p.rect.z0 })),
  ];
}

export function posicionGallo(g: Gallo, tiempo: number): PosicionGallo {
  const { u, ancho } = centroZigzagEiffel(g.y);
  const R = ancho + GALLOS.margen;
  // Ida y vuelta: un recorrido de 4R (de −R a +R y de vuelta).
  const vuelta = 4 * R;
  const p = (((g.fase * vuelta + g.rapidez * tiempo) % vuelta) + vuelta) % vuelta;
  const ida = p < 2 * R;
  const desplazado = ida ? -R + p : R - (p - 2 * R);
  const y = g.y + Math.sin(tiempo * 1.7 + g.fase * Math.PI * 2) * g.vaiven;
  // A su distancia de la cara o, si hay algo que sale más, rodeándolo por delante (decisión 086).
  const w = aMundoParis(u + desplazado, Math.min(caraEiffel(y).z - g.separacion, zEsquiva(g.esquiva, u + desplazado)));
  return { x: w.x, y, z: w.z, sentido: ida ? 1 : -1 };
}

/** ¿Pasa algún gallo a menos de `radio` m de (x, y, z)? Para que se le oiga venir. */
export function galloCerca(gallos: Gallo[], tiempo: number, x: number, y: number, z: number, radio: number): boolean {
  for (const g of gallos) {
    if (Math.abs(g.y - y) > radio + 1) continue;
    const p = posicionGallo(g, tiempo);
    if (Math.hypot(p.x - x, p.y - y, p.z - z) < radio) return true;
  }
  return false;
}
