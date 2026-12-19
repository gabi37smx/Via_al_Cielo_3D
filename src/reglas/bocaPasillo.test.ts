/*
 * Las dos bocas del pasillo de la montaña (decisión 133): rozar una esquina
 * no teletransporta. La roca saca al escalador como mucho lo que se ha metido
 * en ese paso; antes, en una franja de 80 cm a cada lado, lo ponía de golpe
 * dentro del pasillo.
 */
import { describe, expect, it } from 'vitest';
import { BASE_LADERA, RADIO_COLINA, aLocal, aMundo, generarLadera, limiteMundo } from './ladera.ts';
import { RADIO_PARED } from './torre.ts';

const l = generarLadera(1);
const limite = limiteMundo(l);
const PASO = 0.1;

/** El mayor empujón al dar un paso de 10 cm en cualquier dirección desde cualquier sitio libre cerca de la boca. */
function mayorEmpujon(radio: number, y: number): { empujon: number; d: number; u: number } {
  let peor = { empujon: 0, d: 0, u: 0 };
  for (let d = radio - 1.5; d <= radio + 1.5; d += 0.05) {
    for (let u = -3.5; u <= 3.5; u += 0.05) {
      const libre = aMundo(l, d, u);
      if (limite({ ...libre }, y)) continue;
      for (let a = 0; a < 16; a++) {
        const p = { x: libre.x + Math.cos((a * Math.PI) / 8) * PASO, z: libre.z + Math.sin((a * Math.PI) / 8) * PASO };
        const antes = { ...p };
        limite(p, y);
        const empujon = Math.hypot(p.x - antes.x, p.z - antes.z);
        if (empujon > peor.empujon) peor = { empujon, ...aLocal(l, libre.x, libre.z) };
      }
    }
  }
  return peor;
}

describe('las bocas del pasillo (decisión 133)', () => {
  for (const [nombre, radio] of [['la de la cueva', RADIO_PARED], ['la de la explanada', RADIO_COLINA]] as const) {
    for (const alto of [0, 1.5, 2.5, 3.5]) {
      it(`${nombre}, a ${alto} m: la roca no empuja más de lo que se ha metido`, () => {
        const peor = mayorEmpujon(radio, BASE_LADERA + alto);
        expect(peor.empujon, JSON.stringify(peor)).toBeLessThanOrEqual(PASO * 1.05);
      });
    }
  }
});
