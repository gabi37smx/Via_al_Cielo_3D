/*
 * Las MONEDAS (Fase 3, paso 1; decisión 109): flotan sobre algunos salientes
 * de cada pantalla y se cogen al pasar cerca, como los fragmentos. Se guardan
 * en el navegador y se gastan en la TIENDA de aspectos (nucleo/tienda.ts).
 *
 * Solo cambian el aspecto: no dan vida, ni tiempo, ni puntos. Por eso valen
 * en todos los modos (solo, carrera) sin tocar el ranking ni la carrera
 * (Gabi, 6-dic: las ayudas, solo en la Expedición; las monedas, en todos).
 * En la carrera cada uno coge las suyas: no viajan por la red.
 *
 * Dónde van lo decide la semilla: todos los que juegan la misma torre ven
 * las mismas monedas. LÓGICA PURA, con pruebas en monedas.test.ts.
 */
import { crearAzar, derivarSemilla } from './azar.ts';
import type { Pantalla } from './pantallas.ts';

export interface Moneda {
  /** pantalla × 1000 + orden: único en la torre. */
  id: number;
  x: number;
  y: number;
  z: number;
}

export const MONEDAS = {
  /** Cuántas hay más o menos en cada pantalla. */
  porPantalla: 20,
  /** A qué altura sobre el saliente flotan (m): a la del pecho, se cogen andando por encima. */
  altura: 1,
  /** A qué distancia del centro del cuerpo se cogen (m). */
  radio: 1.1,
  /** Ni en el primer saliente ni en el último de cada pantalla (la salida y la meta ya tienen lo suyo). */
  margen: 1,
  /** Lejos de los fragmentos (m): que no se tapen. */
  separacion: 1.5,
} as const;

type Punto = { x: number; y: number; z: number };

/**
 * Las monedas de la torre: unas `porPantalla` en cada pantalla, sobre
 * salientes elegidos al azar con la semilla (más o menos repartidas de abajo
 * arriba) y lejos de `apartadoDe` (los fragmentos).
 */
export function generarMonedas(semilla: number, pantallas: readonly Pick<Pantalla, 'indice' | 'apoyos'>[], apartadoDe: readonly Punto[] = []): Moneda[] {
  const monedas: Moneda[] = [];
  for (const p of pantallas) {
    const azar = crearAzar(derivarSemilla(semilla, 5000 + p.indice));
    const posibles = p.apoyos.slice(MONEDAS.margen, Math.max(MONEDAS.margen, p.apoyos.length - MONEDAS.margen));
    const prob = Math.min(1, MONEDAS.porPantalla / Math.max(posibles.length, 1));
    let orden = 0;
    for (const a of posibles) {
      if (azar() >= prob) continue;
      const m = { x: a.x, y: a.y + MONEDAS.altura, z: a.z };
      if (apartadoDe.some((f) => Math.hypot(f.x - m.x, f.y - m.y, f.z - m.z) < MONEDAS.separacion)) continue;
      monedas.push({ id: p.indice * 1000 + orden++, ...m });
    }
  }
  return monedas;
}

/**
 * Las monedas que se cogen ahora: las que están a menos de `radio` del centro
 * del cuerpo (`cuerpo`) y no estaban ya en `cogidas` (las apunta ahí).
 */
export function cogerMonedas(monedas: readonly Moneda[], cogidas: Set<number>, cuerpo: Punto): Moneda[] {
  const nuevas: Moneda[] = [];
  for (const m of monedas) {
    if (cogidas.has(m.id) || Math.hypot(m.x - cuerpo.x, m.y - cuerpo.y, m.z - cuerpo.z) > MONEDAS.radio) continue;
    cogidas.add(m.id);
    nuevas.push(m);
  }
  return nuevas;
}
