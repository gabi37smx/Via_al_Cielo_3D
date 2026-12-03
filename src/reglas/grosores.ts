/*
 * EL GROSOR de lo que se pisa (decisión 084). El suelo solo sabía la cara de
 * arriba de cada cosa; para que los salientes respeten la física (no se
 * atraviesan de lado ni con la cabeza, aunque su cara de arriba quede por
 * encima de ella) hace falta saber dónde está su cara de abajo. Esto dice,
 * para la cara de arriba `arriba` que el suelo ha encontrado en (x, z), cuánto
 * mide de grueso lo que hay debajo: el de su saliente, o 0 si no es un
 * saliente (no se sabe: se trata como hasta ahora, solo por arriba).
 * LÓGICA PURA, en las coordenadas del mundo.
 */
import { alturaEnSaliente, aLocal, sobreSalienteLadera, type Ladera } from './ladera.ts';
import { sobreSaliente, type Tramo } from './torre.ts';
import { sobreSalientePalau, type Palau } from './palau.ts';
import { aLocalValencia, enValencia } from './valencia.ts';
import { aLocalMadrid, enMadrid } from './madrid.ts';
import { sobreSalientePuerta, type Puerta } from './puerta.ts';
import { aLocalParis, enParis } from './paris.ts';
import { sobreSalienteEiffel, type Eiffel } from './eiffel.ts';
import { aLocalLondres, enLondres, sobreSalienteShard, type Shard } from './londres.ts';
import { aLocalNuevaYork, enNuevaYork, sobreSalienteEmpire, type Empire } from './nuevaYork.ts';
import { aLocalRoma, enRoma, sobreSalienteRoma, type Coliseo } from './roma.ts';
import { aLocalElCairo, enElCairo, sobreSalientePiramide, type Piramide } from './elCairo.ts';

/** El grosor del primer saliente con la cara de arriba en `arriba` que esté bajo el punto (`sobre`); 0 si ninguno. */
export function grosorEnSalientes<S extends { y: number; grosor: number }>(salientes: readonly S[], arriba: number, sobre: (s: S) => boolean, alto: (s: S) => number = (s) => s.y): number {
  for (const s of salientes) if (Math.abs(alto(s) - arriba) < 1e-6 && sobre(s)) return s.grosor;
  return 0;
}

/** En el pozo (la cueva y la grieta). */
export function grosorTorre(tramos: readonly Tramo[], x: number, z: number, arriba: number): number {
  for (const t of tramos) {
    const g = grosorEnSalientes(t.salientes, arriba, (s) => sobreSaliente(s, x, z));
    if (g > 0) return g;
  }
  return 0;
}

/** En la ladera de la montaña (sus salientes de hielo tienen la cara de arriba inclinada). */
export function grosorLadera(l: Ladera, x: number, z: number, arriba: number): number {
  const { d, u } = aLocal(l, x, z);
  return grosorEnSalientes(l.salientes, arriba, (s) => sobreSalienteLadera(s, d, u), (s) => alturaEnSaliente(s, d));
}

/** En el Palau de les Arts (Valencia). */
export function grosorPalau(p: Palau, x: number, z: number, arriba: number): number {
  if (!enValencia(x, z)) return 0;
  const l = aLocalValencia(x, z);
  return grosorEnSalientes(p.salientes, arriba, (s) => sobreSalientePalau(s, l.x, l.z));
}

/** En la Puerta de Europa (Madrid). */
export function grosorPuerta(p: Puerta, x: number, z: number, arriba: number): number {
  if (!enMadrid(x, z)) return 0;
  const l = aLocalMadrid(x, z);
  return grosorEnSalientes(p.salientes, arriba, (s) => sobreSalientePuerta(s, l.x, l.z));
}

/** Las torres de las ciudades del Portal: cada una con su marco y sus salientes. */
export function grosorEiffel(t: Eiffel, x: number, z: number, arriba: number): number {
  if (!enParis(x, z)) return 0;
  const l = aLocalParis(x, z);
  return grosorEnSalientes(t.salientes, arriba, (s) => sobreSalienteEiffel(s, l.x, l.z));
}
export function grosorShard(t: Shard, x: number, z: number, arriba: number): number {
  if (!enLondres(x, z)) return 0;
  const l = aLocalLondres(x, z);
  return grosorEnSalientes(t.salientes, arriba, (s) => sobreSalienteShard(s, l.x, l.z));
}
export function grosorEmpire(t: Empire, x: number, z: number, arriba: number): number {
  if (!enNuevaYork(x, z)) return 0;
  const l = aLocalNuevaYork(x, z);
  return grosorEnSalientes(t.salientes, arriba, (s) => sobreSalienteEmpire(s, l.x, l.z));
}
export function grosorColiseo(t: Coliseo, x: number, z: number, arriba: number): number {
  if (!enRoma(x, z)) return 0;
  const l = aLocalRoma(x, z);
  return grosorEnSalientes(t.salientes, arriba, (s) => sobreSalienteRoma(s, l.x, l.z));
}
export function grosorPiramide(t: Piramide, x: number, z: number, arriba: number): number {
  if (!enElCairo(x, z)) return 0;
  const l = aLocalElCairo(x, z);
  return grosorEnSalientes(t.salientes, arriba, (s) => sobreSalientePiramide(s, l.x, l.z));
}
