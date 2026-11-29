import { describe, expect, it } from 'vitest';
import { TORRES, plantaTorre } from './madrid.ts';
import { ALTO_PLANTA, PRIMERA_PLANTA, ULTIMA_PLANTA, generarOficinas, posicionCaminante } from './oficinas.ts';

describe('las oficinas de la Puerta de Europa (decisión 052)', () => {
  const plantas = generarOficinas(6601);

  it('hay plantas de arriba abajo en las dos torres, entre el zócalo y la corona', () => {
    for (const lado of [-1, 1] as const) {
      const ys = plantas.filter((p) => p.lado === lado).map((p) => p.y);
      expect(ys[0]).toBe(PRIMERA_PLANTA);
      expect(ys.length).toBeGreaterThan(50);
      expect(Math.max(...ys) + ALTO_PLANTA).toBeLessThanOrEqual(TORRES.alto - 7 + 1e-6);
      expect(Math.max(...ys)).toBeCloseTo(ULTIMA_PLANTA, 6);
    }
  });

  it('las mesas, las macetas y quien camina quedan dentro de la torre en su planta (aunque esté inclinada)', () => {
    for (const p of plantas) {
      for (const h of [p.y, p.y + ALTO_PLANTA]) {
        const t = plantaTorre(p.lado, h);
        for (const x of [...p.puestos.map((s) => s.x), ...p.macetas, ...(p.caminante ? [p.caminante.desde, p.caminante.hasta] : [])]) {
          expect(x).toBeGreaterThan(t.x0 + 0.5);
          expect(x).toBeLessThan(t.x1 - 0.5);
        }
      }
    }
  });

  it('hay gente trabajando solo en algunas plantas (no en todas: para no gastar tanto)', () => {
    const conGente = plantas.filter((p) => p.puestos.length > 0).length / plantas.length;
    expect(conGente).toBeGreaterThan(0.18);
    expect(conGente).toBeLessThan(0.45);
    const personas = plantas.reduce((n, p) => n + p.puestos.filter((s) => s.persona !== null).length, 0);
    const mesas = plantas.reduce((n, p) => n + p.puestos.length, 0);
    const caminantes = plantas.filter((p) => p.caminante).length;
    expect(personas).toBeGreaterThan(60);
    expect(mesas).toBeLessThan(350);
    expect(caminantes).toBeGreaterThan(2);
    expect(caminantes).toBeLessThan(20);
    // Las vacías, del todo vacías (ni macetas ni nadie andando).
    for (const p of plantas.filter((q) => q.puestos.length === 0)) expect(p.caminante).toBeNull();
  });

  it('la misma semilla da las mismas oficinas', () => {
    expect(generarOficinas(6601)).toEqual(plantas);
    expect(generarOficinas(6602)).not.toEqual(plantas);
  });

  it('quien camina va y vuelve por el pasillo, sin salirse', () => {
    const c = { desde: 0, hasta: 10, velocidad: 1, fase: 0, ropa: 0 };
    expect(posicionCaminante(c, 3)).toEqual({ x: 3, sentido: 1 });
    expect(posicionCaminante(c, 13)).toEqual({ x: 7, sentido: -1 });
    expect(posicionCaminante(c, 20).x).toBeCloseTo(0, 9);
    for (let t = 0; t < 60; t += 0.37) {
      const { x } = posicionCaminante(c, t);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(10);
    }
  });
});
