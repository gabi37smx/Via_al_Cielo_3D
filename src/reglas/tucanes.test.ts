import { describe, expect, it } from 'vitest';
import { crearPartida, pasoPartida } from './partida.ts';
import { PARADAS_RIO, aLocalRio, caraCorcovado, generarCorcovado } from './rio.ts';
import { TUCANES, generarTucanes, posicionTucan, tucanCerca } from './tucanes.ts';

describe('los tucanes de Río (decisión 130)', () => {
  const t = generarCorcovado(7);
  const tucanes = generarTucanes(7, t);

  it('van en 8 grupitos de dos o tres, quitan 10 (como en el 2D) y están repartidos por la montaña, lejos de los miradores (donde se descansa)', () => {
    expect(TUCANES.danio).toBe(10);
    const grupos = new Map<number, number>();
    for (const g of tucanes) grupos.set(g.grupo, (grupos.get(g.grupo) ?? 0) + 1);
    expect(grupos.size).toBe(TUCANES.grupos);
    for (const n of grupos.values()) expect([2, 3]).toContain(n);
    const ys = tucanes.map((g) => g.y).sort((a, b) => a - b);
    expect(ys[0]!).toBeLessThan(t.base + 35);
    expect(ys[ys.length - 1]!).toBeGreaterThan(t.rellano - 35);
    for (const g of tucanes) for (const p of PARADAS_RIO) expect(g.y < p - 2 || g.y > p + 2, `a ${g.y} m`).toBe(true);
    expect(new Set(tucanes.map((g) => g.id)).size).toBe(tucanes.length);
  });

  it('vuelan por la cara que se sube (no dentro de la roca), de lado a lado y más deprisa que las grullas', () => {
    for (const g of tucanes) {
      expect(g.rapidez).toBeGreaterThan(3);
      let minX = Infinity;
      let maxX = -Infinity;
      for (let s = 0; s < 40; s += 0.2) {
        const p = posicionTucan(g, s);
        const l = aLocalRio(p.x, p.z);
        expect(l.z).toBeLessThan(caraCorcovado(p.y).z - TUCANES.radio);
        minX = Math.min(minX, l.x);
        maxX = Math.max(maxX, l.x);
      }
      expect(maxX - minX).toBeGreaterThanOrEqual(5);
    }
  });

  it('los de un grupito van en fila: en línea recta, uno a 1,5 m del otro', () => {
    const [a, b] = tucanes.filter((g) => g.grupo === 0);
    let juntos = 0;
    for (let s = 0; s < 20; s += 0.1) {
      const d = Math.abs(posicionTucan(a!, s).x - posicionTucan(b!, s).x);
      expect(d).toBeLessThanOrEqual(TUCANES.separacion + 1e-6);
      if (Math.abs(d - TUCANES.separacion) < 1e-6) juntos++;
    }
    expect(juntos).toBeGreaterThan(100); // (al dar la vuelta, se cruzan)
  });

  it('golpean a quien tocan, y el grupo entero quita una sola vez; se les oye venir; la misma semilla, los mismos', () => {
    const p = posicionTucan(tucanes[0]!, 3);
    expect(tucanCerca(tucanes, 3, p.x + 1, p.y, p.z, 2)).toBe(true);
    expect(tucanCerca(tucanes, 3, p.x + 50, p.y, p.z, 2)).toBe(false);
    expect(generarTucanes(7, t)).toEqual(tucanes);
    const partida = crearPartida();
    partida.tiempo = 3; // (pasoPartida suma el paso, que aquí es 0)
    const quieto = { x: p.x, y: p.y - 0.9, z: p.z, aterrizaje: 0 };
    expect(pasoPartida(partida, quieto, { fragmentos: [], murcielagos: [], tucanes }, 0)).toContainEqual({ tipo: 'golpe', danio: 10, animal: 'tucan' });
    for (let i = 0; i < 40; i++) pasoPartida(partida, quieto, { fragmentos: [], murcielagos: [], tucanes }, 1 / 60);
    expect(partida.vida).toBe(90);
  });
});
