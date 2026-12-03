/*
 * Las SUBIDAS de las 10 pantallas vistas desde arriba (decisión 085): los
 * salientes de cada trozo (de una parada a la siguiente) como losas en planta,
 * para revisar con `techosQueTapan` que ninguno tapa el salto de otro. Lo usan
 * las pruebas y el lobo probador. LÓGICA PURA.
 */
import type { Losa } from './techos.ts';
import { RADIO_PARED, fondoCaja, generarTramo, type Saliente } from './torre.ts';
import { INDICE_LADERA, dCara, generarLadera } from './ladera.ts';
import { INDICE_PALAU, generarPalau, zInterior } from './palau.ts';
import { INDICE_PUERTA, Z_CARA, generarPuerta } from './puerta.ts';
import { INDICE_PARIS, PLATAFORMAS, generarEiffel, zCaraSaliente } from './eiffel.ts';
import { BALCONES, INDICE_LONDRES, generarShard, zCaraSalienteShard } from './londres.ts';
import { INDICE_NUEVA_YORK, TERRAZAS, generarEmpire, zCaraSalienteEmpire } from './nuevaYork.ts';
import { INDICE_ROMA, PARADAS_ROMA, generarColiseo, zCaraSalienteRoma } from './roma.ts';
import { INDICE_EL_CAIRO, PARADAS_EL_CAIRO, generarPiramide, zCaraSalientePiramide } from './elCairo.ts';
import type { SalienteCara } from './subidaCara.ts';

/** Una subida: sus trozos (cada uno, de abajo arriba) y, en el pozo, cuánto mide la vuelta (m). */
export interface SubidaEnPlanta {
  trozos: Losa[][];
  vuelta?: number;
}

/** Corta la lista de salientes en trozos, uno por cada tramo entre paradas. */
function enTrozos<T extends { y: number }>(salientes: readonly T[], paradas: readonly number[], losa: (s: T) => Losa): Losa[][] {
  // Un trozo por debajo de cada parada y otro por encima de la última.
  const trozos: Losa[][] = [...paradas, Infinity].map(() => []);
  for (const s of salientes) {
    const i = paradas.findIndex((p) => s.y < p);
    trozos[i < 0 ? paradas.length : i]!.push(losa(s));
  }
  return trozos.filter((t) => t.length > 0);
}

function losaCara(zc: (s: SalienteCara) => number) {
  return (s: SalienteCara): Losa => ({ u0: s.u - s.ancho / 2, u1: s.u + s.ancho / 2, z0: zc(s) - s.fondo, z1: zc(s), y: s.y, grosor: s.grosor });
}

function losaPozo(s: Saliente): Losa {
  const u = s.angulo * RADIO_PARED;
  return { u0: u - s.ancho / 2, u1: u + s.ancho / 2, z0: RADIO_PARED - fondoCaja(s), z1: RADIO_PARED, y: s.y, grosor: s.grosor };
}

/** La subida de la pantalla `indice` (0-9) para una semilla, en planta. */
export function subidaEnPlanta(indice: number, semilla: number): SubidaEnPlanta {
  if (indice === INDICE_LADERA) {
    const l = generarLadera(semilla);
    return { trozos: [l.salientes.map((s) => ({ u0: s.u - s.ancho / 2, u1: s.u + s.ancho / 2, z0: dCara(s.y) - s.fondo, z1: dCara(s.y), y: s.y, grosor: s.grosor }))] };
  }
  if (indice === INDICE_PALAU) {
    const p = generarPalau(semilla);
    return { trozos: [p.salientes.map((s) => ({ u0: s.u - s.ancho / 2, u1: s.u + s.ancho / 2, z0: zInterior(s) - s.fondo, z1: zInterior(s), y: s.y, grosor: s.grosor }))] };
  }
  if (indice === INDICE_PUERTA) {
    const p = generarPuerta(semilla);
    return { trozos: [p.salientes.map((s) => ({ u0: s.u - s.ancho / 2, u1: s.u + s.ancho / 2, z0: Z_CARA - s.fondo, z1: Z_CARA, y: s.y, grosor: s.grosor }))] };
  }
  if (indice === INDICE_PARIS) return { trozos: enTrozos(generarEiffel(semilla).salientes, PLATAFORMAS.map((p) => p.y), losaCara(zCaraSaliente)) };
  if (indice === INDICE_LONDRES) return { trozos: enTrozos(generarShard(semilla).salientes, BALCONES.map((b) => b.y), losaCara(zCaraSalienteShard)) };
  if (indice === INDICE_NUEVA_YORK) return { trozos: enTrozos(generarEmpire(semilla).salientes, TERRAZAS.map((t) => t.y), losaCara(zCaraSalienteEmpire)) };
  if (indice === INDICE_ROMA) return { trozos: enTrozos(generarColiseo(semilla).salientes, PARADAS_ROMA.map((p) => p.y), losaCara(zCaraSalienteRoma)) };
  if (indice === INDICE_EL_CAIRO) return { trozos: enTrozos(generarPiramide(semilla).salientes, PARADAS_EL_CAIRO, losaCara(zCaraSalientePiramide)) };
  // El pozo (la cueva y la grieta): la pared da la vuelta.
  return { trozos: [generarTramo(semilla, indice).salientes.map(losaPozo)], vuelta: 2 * Math.PI * RADIO_PARED };
}
