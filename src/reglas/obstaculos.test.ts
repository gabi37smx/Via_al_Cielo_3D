import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config.ts';
import { cajaDeEsquinas, fueraDeObstaculos, sobreCaja, sueloObstaculos, type Obstaculos } from './obstaculos.ts';

const R = CONFIG.escalador.radio;
const taxi = { x: 0, z: 0, mx: 2.3, mz: 0.95, y1: 1.85, pisable: true };

describe('los obstáculos de las calles (decisión 083)', () => {
  it('una caja pisable es suelo hasta su cara de arriba; fuera de ella o por debajo del techo, no', () => {
    const o: Obstaculos = { cajas: [taxi], postes: [] };
    expect(sueloObstaculos(o, 1, 0.5, 3)).toBe(1.85);
    expect(sueloObstaculos(o, 1, 0.5, 1.5)).toBe(-Infinity);
    expect(sueloObstaculos(o, 3, 0, 3)).toBe(-Infinity);
    expect(sueloObstaculos({ cajas: [{ ...taxi, pisable: false }], postes: [] }, 1, 0.5, 3)).toBe(-Infinity);
  });

  it('saca al cuerpo por el lado más cercano y dice hacia dónde queda la caja', () => {
    const o: Obstaculos = { cajas: [taxi], postes: [] };
    const p = { x: 0.5, z: -0.8 };
    const n = fueraDeObstaculos(o, p, 0);
    expect(p.z).toBeCloseTo(-0.95 - R);
    expect(p.x).toBe(0.5);
    expect(n).toEqual({ nx: 0, nz: 1 });
  });

  it('con los pies por encima de la caja, o si la caja es más baja que un escalón, no choca', () => {
    const o: Obstaculos = { cajas: [taxi, cajaDeEsquinas(5, 9, -3, 3, 0.25, { pisable: true })], postes: [] };
    expect(fueraDeObstaculos(o, { x: 0, z: 0 }, 1.85)).toBeNull();
    expect(fueraDeObstaculos(o, { x: 7, z: 0 }, 0)).toBeNull();
  });

  it('lo que queda por encima de la cabeza no estorba (una sombrilla, un toldo)', () => {
    const toldo: Obstaculos = { cajas: [{ x: 0, z: 0, mx: 2, mz: 2, y0: 2.4, y1: 2.6 }], postes: [] };
    expect(fueraDeObstaculos(toldo, { x: 0.5, z: 0 }, 0)).toBeNull();
  });

  it('una caja girada choca por sus lados de verdad, no por los del rectángulo que la envuelve', () => {
    const girada = { x: 0, z: 0, mx: 4, mz: 1, giro: Math.PI / 4, y1: 3 };
    const o: Obstaculos = { cajas: [girada], postes: [] };
    // En la esquina del rectángulo envolvente (fuera de la caja girada): libre.
    expect(fueraDeObstaculos(o, { x: 2.6, z: 2.6 }, 0)).toBeNull();
    // Sobre su eje largo (girado 45°: hacia +x −z, como Three.js), dentro: choca y sale.
    const p = { x: 2, z: -2 };
    expect(sobreCaja(girada, p.x, p.z)).toBe(true);
    expect(fueraDeObstaculos(o, p, 0)).not.toBeNull();
    expect(sobreCaja(girada, p.x, p.z, R - 1e-6)).toBe(false);
  });

  it('un poste (una farola) saca al cuerpo hacia fuera, a su radio más el del cuerpo', () => {
    const o: Obstaculos = { cajas: [], postes: [{ x: 10, z: 0, r: 0.14, y1: 6 }] };
    const p = { x: 10.2, z: 0 };
    const n = fueraDeObstaculos(o, p, 0);
    expect(p.x).toBeCloseTo(10 + 0.14 + R);
    expect(n?.nx).toBe(-1);
    // Saltando muy por encima, no.
    expect(fueraDeObstaculos(o, { x: 10.2, z: 0 }, 6)).toBeNull();
  });
});
