/*
 * La gente de RUSIA (decisión 148): por dónde anda la Plaza Roja, qué mira,
 * dónde se sienta y dónde compra. LÓGICA PURA.
 */
import { CONFIG } from '../config.ts';
import type { SitioGente } from './gente.ts';
import { ABETO, BANCO_RUSIA, BANCOS_RUSIA, BASE_RUSIA, CASETA, CASETAS, INDICE_RUSIA, KAZAN, LOBNOYE, MAUSOLEO, MONUMENTO, PISTA_RUSIA, PORTAL_LLEGADA_RUSIA, SAN_BASILIO, SPASSKAYA, SUELO_RUSIA, aLocalRusia, aMundoRusia, enPistaRusia, type SanBasilio } from './rusia.ts';
import { VENDEDORES, chocaPuesto, vendedorDe } from './vendedores.ts';
import { entornoRusia } from './zorros.ts';

/** Por dónde anda la gente: la plaza, de la rampa del Portal de llegada a antes del pie de la catedral (la subida queda libre). */
export const ZONA_GENTE_RUSIA = { x0: -44, x1: 44, z0: PORTAL_LLEGADA_RUSIA.z - 24, z1: -SAN_BASILIO.abajo - 12 } as const;

export function sitioGenteRusia(t: SanBasilio): SitioGente {
  const en = entornoRusia(t);
  const v = vendedorDe(INDICE_RUSIA, BASE_RUSIA)!;
  const l = aLocalRusia(v.x, v.z);
  const medio = (a: number, b: number) => (a + b) / 2;
  /** El mostrador de una caseta: da al medio de la plaza. */
  const mostrador = (n: number) => ({ x: CASETAS[n]![0], z: CASETAS[n]![1], orientacion: CASETAS[n]![0] < 0 ? Math.PI / 2 : -Math.PI / 2 });
  return {
    indice: INDICE_RUSIA,
    y: SUELO_RUSIA,
    zona: ZONA_GENTE_RUSIA,
    entorno: {
      suelo: en.suelo,
      // El puesto de la vendedora está solo en La Expedición, pero no se cruza nunca. Y por el hielo no se pasea.
      limite: (p, y) => {
        if (enPistaRusia(p.x, p.z)) return { nx: 1, nz: 0 };
        return en.limite!(p, y) ?? chocaPuesto(v, aMundoRusia(p.x, p.z), y);
      },
    },
    miradores: [
      { x: -4, z: -68, mira: { x: 0, z: 0 } },
      { x: 9, z: -82, mira: { x: 0, z: 0 } },
      { x: 0, z: -98, mira: { x: 0, z: 0 } },
      { x: 26, z: -56, mira: { x: SPASSKAYA.x0 + 5, z: medio(SPASSKAYA.z0, SPASSKAYA.z1) } },
      { x: MONUMENTO.x + 8, z: MONUMENTO.z - 5, mira: MONUMENTO },
      { x: ABETO.x + 8, z: ABETO.z - 5, mira: ABETO },
      { x: ABETO.x - 2, z: ABETO.z + 9, mira: ABETO },
      { x: MAUSOLEO.x0 - 9, z: medio(MAUSOLEO.z0, MAUSOLEO.z1), mira: { x: MAUSOLEO.x1, z: medio(MAUSOLEO.z0, MAUSOLEO.z1) } },
      { x: KAZAN.x1 + 7, z: medio(KAZAN.z0, KAZAN.z1) + 4, mira: { x: KAZAN.x0, z: medio(KAZAN.z0, KAZAN.z1) } },
      { x: PISTA_RUSIA.x1 + 3.5, z: -158, mira: { x: medio(PISTA_RUSIA.x0, PISTA_RUSIA.x1), z: -166 } },
      { x: LOBNOYE.x + 8, z: LOBNOYE.z - 6, mira: LOBNOYE },
      { x: -37, z: -76, mira: { x: -46, z: -80 } },
      { x: 36, z: -141, mira: { x: 46, z: -141 } },
    ],
    bancos: BANCOS_RUSIA.map(([x, z]) => ({ x: x + Math.sign(-x) * 0.06, z, rumbo: x < 0 ? Math.PI / 2 : -Math.PI / 2, medio: BANCO_RUSIA.mz, alto: BANCO_RUSIA.asiento })),
    corrillos: [
      { x: 13, z: -128 },
      { x: -20, z: -94 },
      { x: 12, z: -178 },
    ],
    // Una caseta del lado del GUM y otra del lado del Kremlin; y, en La Expedición, el puesto de Masha.
    puestos: [2, 9].map((n) => ({ ...mostrador(n), delante: CASETA.mx + CONFIG.escalador.radio + 0.45 })),
    // Asomados a la ventana (de cintura para arriba): en las de las colas y en alguna más.
    puesteros: [2, 9, 0, 4, 7, 11].map((n) => {
      const m = mostrador(n);
      return { x: m.x + Math.sign(-m.x) * (CASETA.mx - 0.1), z: m.z, rumbo: m.orientacion, alza: 0.5 };
    }),
    vendedor: { ...l, orientacion: v.orientacion, delante: VENDEDORES.puesto.delante + CONFIG.escalador.radio + 0.45 },
    gorros: 0.85,
  };
}
