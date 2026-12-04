import { describe, expect, it } from 'vitest';
import { PLATAFORMAS, caraEiffel, generarEiffel } from './eiffel.ts';
import { GALLOS, galloCerca, generarGallos, posicionGallo } from './gallos.ts';
import { aLocalParis } from './paris.ts';

describe('los gallos voladores de la Torre Eiffel (decisión 059)', () => {
  const e = generarEiffel(7);
  const gallos = generarGallos(7, e);

  it('son 16, quitan 10 (como en el 2D) y están repartidos por la torre, lejos de las plataformas', () => {
    expect(gallos).toHaveLength(GALLOS.cantidad);
    expect(GALLOS.danio).toBe(10);
    const ys = gallos.map((g) => g.y).sort((a, b) => a - b);
    expect(ys[0]!).toBeLessThan(e.base + 30);
    expect(ys[ys.length - 1]!).toBeGreaterThan(e.rellano - 40);
    for (const g of gallos) for (const p of PLATAFORMAS) expect(Math.abs(g.y - p.y)).toBeGreaterThanOrEqual(3 - 1e-9);
  });

  it('vuelan por la cara que se sube (no dentro de la torre), de lado a lado', () => {
    for (const g of gallos) {
      let minX = Infinity;
      let maxX = -Infinity;
      for (let t = 0; t < 60; t += 0.25) {
        const p = posicionGallo(g, t);
        const l = aLocalParis(p.x, p.z);
        expect(l.z).toBeLessThan(caraEiffel(p.y).z - GALLOS.radio);
        minX = Math.min(minX, l.x);
        maxX = Math.max(maxX, l.x);
      }
      expect(maxX - minX).toBeGreaterThanOrEqual(6 - 1e-9);
    }
  });

  it('se les oye venir de cerca; la misma semilla, los mismos', () => {
    const p = posicionGallo(gallos[0]!, 3);
    expect(galloCerca(gallos, 3, p.x + 1, p.y, p.z, 2)).toBe(true);
    expect(galloCerca(gallos, 3, p.x + 50, p.y, p.z, 2)).toBe(false);
    expect(generarGallos(7, e)).toEqual(gallos);
  });
});
