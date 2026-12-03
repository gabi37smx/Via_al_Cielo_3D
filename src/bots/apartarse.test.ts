import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config.ts';
import { crearEscalador, pasoEscalador, type Suelo } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { crearCerebro, sitioParaSaltar, techoBajo } from './cerebro.ts';

const C = CONFIG.escalador;
/** Un suelo llano (a 0) y, encima, un saliente de x, z = −1 a 1 con la cara de arriba a 2,5 m y 0,5 de grueso. */
const suelo = ((x: number, z: number, t: number) => (Math.abs(x) < 1 && Math.abs(z) < 1 && t >= 2.5 ? 2.5 : t >= 0 ? 0 : -Infinity)) as Suelo;
suelo.grosor = (x, z, a) => (Math.abs(x) < 1 && Math.abs(z) < 1 && a === 2.5 ? 0.5 : 0);
const objetivo = { x: 0, z: 0, y: 2.5 };

describe('el escalador del ordenador, debajo de un saliente (decisión 085)', () => {
  it('sabe que debajo no puede saltar, ni pegado al borde (también en diagonal); lejos, sí', () => {
    expect(techoBajo(suelo, 0, 0, 0, 2.5)).toBe(true);
    expect(techoBajo(suelo, 1.2, 0, 0, 2.5)).toBe(true);
    expect(techoBajo(suelo, 1.2, 1.2, 0, 2.5)).toBe(true);
    expect(techoBajo(suelo, 1 + C.radio + 0.4, 0, 0, 2.5)).toBe(false);
  });

  it('elige un sitio del mismo suelo, sin nada encima, lo más cerca posible del saliente', () => {
    const e = crearEscalador(0.3, 0, 0);
    const sitio = sitioParaSaltar(suelo, e, objetivo)!;
    expect(sitio).not.toBeNull();
    expect(techoBajo(suelo, sitio.x, sitio.z, 0, 2.5)).toBe(false);
    expect(Math.hypot(sitio.x, sitio.z)).toBeLessThan(2.5);
  });

  it('y no lo elige dentro de una pared (el límite)', () => {
    // Una pared en x > 1,5: solo queda apartarse hacia −x.
    const limite = (p: { x: number; z: number }) => (p.x > 1.5 - C.radio ? { nx: 1, nz: 0 } : null);
    const sitio = sitioParaSaltar(suelo, crearEscalador(0.3, 0, 0), objetivo, limite)!;
    expect(sitio.x).toBeLessThan(0);
  });

  it('jugando: se aparta, salta desde fuera y acaba encima, sin atravesarlo', () => {
    const e = crearEscalador(0, 0, 0);
    const cerebro = crearCerebro(() => objetivo);
    let atraveso = false;
    for (let i = 0; i < 600 && !(e.enSuelo && e.y === 2.5); i++) {
      const yAntes = e.y;
      pasoEscalador(e, cerebro.pensar(e, PASO, suelo), suelo, PASO, () => null);
      // Por dentro del saliente (entre sus caras, con el cuerpo debajo) no pasa nunca.
      if (Math.abs(e.x) < 1 && Math.abs(e.z) < 1 && yAntes + C.alto <= 2 && e.y + C.alto > 2 + 1e-6) atraveso = true;
    }
    expect(atraveso).toBe(false);
    expect(e.y).toBe(2.5);
    expect(e.enSuelo).toBe(true);
  });
});
