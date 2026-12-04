import { describe, expect, it } from 'vitest';
import { AVIONETA } from './avioneta.ts';
import { crearMundo } from './mundo.ts';
import { avionetaEnCima, tocaAvioneta } from './vuelo.ts';
import { CIMA } from './ladera.ts';
import { PISTA_VALENCIA, SUELO_VALENCIA, aMundoValencia } from './valencia.ts';
import { crearEscalador, pasoEscalador } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { CONFIG } from '../config.ts';

const C = CONFIG.escalador;
const mundo = crearMundo(1);
const ALA = AVIONETA.ala;
const BAJO_ALA = ALA.y - ALA.grueso / 2;
const SOBRE_ALA = ALA.y + ALA.grueso / 2;

/** Una avioneta aparcada: su sitio, su rumbo y la altura de su suelo. */
interface Aparcada {
  nombre: string;
  x: number;
  z: number;
  rumbo: number;
  suelo: number;
}

const valencia = aMundoValencia(PISTA_VALENCIA.parada, 0);
const cima = avionetaEnCima(mundo.ladera);
const AVIONETAS: Aparcada[] = [
  { nombre: 'Valencia', x: valencia.x, z: valencia.z, rumbo: Math.PI / 2, suelo: SUELO_VALENCIA },
  { nombre: 'la cima', x: cima.x, z: cima.z, rumbo: cima.rumbo, suelo: CIMA },
];

/** Del marco de la avioneta (x de lado, z hacia el morro) al mundo. */
function enMundo(a: Aparcada, x: number, z: number): { x: number; z: number } {
  const cos = Math.cos(a.rumbo);
  const sin = Math.sin(a.rumbo);
  return { x: a.x + x * cos + z * sin, z: a.z - x * sin + z * cos };
}

/** Del mundo al marco de la avioneta. */
function enAvioneta(a: Aparcada, x: number, z: number): { x: number; z: number } {
  const dx = x - a.x;
  const dz = z - a.z;
  const cos = Math.cos(a.rumbo);
  const sin = Math.sin(a.rumbo);
  return { x: dx * cos - dz * sin, z: dx * sin + dz * cos };
}

/**
 * Anda bajo el ala, de lado (desde `desde` m del fuselaje, por el lado que
 * tenga suelo llano), hacia el fuselaje; salta en los pasos de `saltos`.
 */
function andarHaciaElFuselaje(a: Aparcada, desde: number, saltos: number[], pasos = 240, pararEn = pasos) {
  const zAla = ALA.z;
  // El lado de la avioneta con suelo llano (en la cima, uno de los dos da al borde).
  const lado = [-1, 1].find((s) => [desde, desde + 1.5].every((d) => { const p = enMundo(a, s * d, zAla); return mundo.suelo(p.x, p.z, a.suelo + 0.1) === a.suelo; })) ?? -1;
  const p = enMundo(a, lado * desde, zAla);
  const e = crearEscalador(p.x, a.suelo, p.z);
  // Hacia el fuselaje: la dirección −lado del eje x de la avioneta. Adelante = −(sen g, cos g).
  const dx = -lado * Math.cos(a.rumbo);
  const dz = lado * Math.sin(a.rumbo);
  const giroCamara = Math.atan2(-dx, -dz);
  let maximo = -Infinity;
  for (let i = 0; i < pasos; i++) {
    pasoEscalador(e, { moverX: 0, moverY: i < pararEn ? 1 : 0, saltar: saltos.includes(i), giroCamara }, mundo.suelo, PASO, mundo.limite);
    maximo = Math.max(maximo, e.y - a.suelo);
  }
  const l = enAvioneta(a, e.x, e.z);
  return { lado: Math.abs(l.x), adelante: l.z, y: e.y - a.suelo, enSuelo: e.enSuelo, maximo };
}

describe('la avioneta choca pieza a pieza (decisión 087)', () => {
  for (const a of AVIONETAS) {
    describe(`en ${a.nombre}`, () => {
      it('debajo del ala se anda de pie; el fuselaje no se atraviesa', () => {
        const fin = andarHaciaElFuselaje(a, 7, []);
        expect(fin.y).toBe(0);
        expect(fin.lado).toBeGreaterThan(AVIONETA.ancho / 2);
        expect(fin.lado).toBeLessThan(AVIONETA.ancho / 2 + C.radio + 0.2);
      });

      it('saltando debajo del ala, la cabeza se da con ella', () => {
        const fin = andarHaciaElFuselaje(a, 3, [0], 90, 0);
        expect(fin.maximo).toBeLessThanOrEqual(BAJO_ALA - C.alto + 0.02);
        expect(fin.y).toBe(0);
      });

      it('desde la punta del ala, de un salto se sube encima y se anda por ella', () => {
        const fin = andarHaciaElFuselaje(a, AVIONETA.envergadura / 2 + 0.9, [0], 200, 40);
        expect(fin.enSuelo).toBe(true);
        expect(fin.y).toBeCloseTo(SOBRE_ALA);
        expect(fin.lado).toBeLessThan(AVIONETA.envergadura / 2);
      });
    });
  }

  it('en la cima, de pie en el ala no se sube a la avioneta; junto a la puerta, sí', () => {
    const a = AVIONETAS[1]!;
    const ala = enMundo(a, 2.5, ALA.z);
    expect(tocaAvioneta(mundo.ladera, ala.x, CIMA + SOBRE_ALA, ala.z)).toBe(false);
    const puerta = enMundo(a, AVIONETA.ancho / 2 + 0.5, 1);
    expect(tocaAvioneta(mundo.ladera, puerta.x, CIMA, puerta.z)).toBe(true);
  });
});
