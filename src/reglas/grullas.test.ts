import { describe, expect, it } from 'vitest';
import { GRULLAS, generarGrullas, grullaCerca, posicionGrulla } from './grullas.ts';
import { crearPartida, pasoPartida } from './partida.ts';
import { PARADAS_TOKIO, aLocalTokio, caraPagoda, generarPagoda } from './tokio.ts';

describe('las grullas de Tokio (decisión 128)', () => {
  const t = generarPagoda(7);
  const grullas = generarGrullas(7, t);

  it('son 11, quitan 15 (como en el 2D) y están repartidas por la pagoda, lejos de los tejados (donde se descansa)', () => {
    expect(grullas).toHaveLength(GRULLAS.cantidad);
    expect(GRULLAS.danio).toBe(15);
    const ys = grullas.map((g) => g.y).sort((a, b) => a - b);
    expect(ys[0]!).toBeLessThan(t.base + 35);
    expect(ys[ys.length - 1]!).toBeGreaterThan(t.rellano - 35);
    for (const g of grullas) for (const p of PARADAS_TOKIO) expect(g.y < p - 2.9 || g.y > p + 3.9, `a ${g.y} m`).toBe(true);
  });

  it('planean por la cara que se sube (no dentro de la pagoda), de lado a lado y despacio', () => {
    for (const g of grullas) {
      expect(g.rapidez).toBeLessThan(3);
      let minX = Infinity;
      let maxX = -Infinity;
      for (let s = 0; s < 60; s += 0.25) {
        const p = posicionGrulla(g, s);
        const l = aLocalTokio(p.x, p.z);
        expect(l.z).toBeLessThan(caraPagoda(p.y).z - GRULLAS.radio);
        minX = Math.min(minX, l.x);
        maxX = Math.max(maxX, l.x);
      }
      expect(maxX - minX).toBeGreaterThanOrEqual(6 - 1e-9);
    }
  });

  it('golpean a quien tocan; se las oye venir de cerca; la misma semilla, las mismas', () => {
    const p = posicionGrulla(grullas[0]!, 3);
    expect(grullaCerca(grullas, 3, p.x + 1, p.y, p.z, 2)).toBe(true);
    expect(grullaCerca(grullas, 3, p.x + 50, p.y, p.z, 2)).toBe(false);
    expect(generarGrullas(7, t)).toEqual(grullas);
    const partida = crearPartida();
    partida.tiempo = 3; // (pasoPartida suma el paso, que aquí es 0)
    const jugadas = pasoPartida(partida, { x: p.x, y: p.y - 0.9, z: p.z, aterrizaje: 0 }, { fragmentos: [], murcielagos: [], grullas }, 0);
    expect(jugadas).toContainEqual({ tipo: 'golpe', danio: 15, animal: 'grulla' });
    expect(partida.vida).toBe(85);
  });
});
