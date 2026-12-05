import { describe, expect, it } from 'vitest';
import { cogerMonedas, generarMonedas, MONEDAS } from './monedas.ts';
import { crearMundo } from './mundo.ts';
import { crearPantallas } from './pantallas.ts';

const SEMILLAS = [1, 42, 2026];

describe('las monedas (decisión 109)', () => {
  it('hay unas 20 en cada una de las 10 pantallas, con id único', () => {
    for (const s of SEMILLAS) {
      const m = crearMundo(s);
      const monedas = generarMonedas(s, crearPantallas(m), m.peligros.fragmentos);
      expect(new Set(monedas.map((x) => x.id)).size).toBe(monedas.length);
      for (let p = 0; p < 10; p++) {
        const n = monedas.filter((x) => Math.floor(x.id / 1000) === p).length;
        expect(n, `pantalla ${p}`).toBeGreaterThanOrEqual(8);
        expect(n, `pantalla ${p}`).toBeLessThanOrEqual(40);
      }
    }
  });

  it('flotan sobre un saliente (se pisa justo debajo) y lejos de los fragmentos', () => {
    for (const s of SEMILLAS) {
      const m = crearMundo(s);
      const monedas = generarMonedas(s, crearPantallas(m), m.peligros.fragmentos);
      for (const x of monedas) {
        expect(m.suelo(x.x, x.z, x.y), `moneda ${x.id}`).toBeCloseTo(x.y - MONEDAS.altura, 1);
        for (const f of m.peligros.fragmentos) expect(Math.hypot(f.x - x.x, f.y - x.y, f.z - x.z)).toBeGreaterThanOrEqual(MONEDAS.separacion);
      }
    }
  });

  it('la misma torre, las mismas monedas (todos ven las mismas); otra torre, otras', () => {
    const m = crearMundo(7);
    const a = generarMonedas(7, crearPantallas(m));
    expect(generarMonedas(7, crearPantallas(crearMundo(7)))).toEqual(a);
    expect(generarMonedas(8, crearPantallas(crearMundo(8)))).not.toEqual(a);
  });

  it('se cogen al pasar cerca, una sola vez', () => {
    const monedas = [
      { id: 1, x: 0, y: 1, z: 0 },
      { id: 2, x: 5, y: 1, z: 0 },
    ];
    const cogidas = new Set<number>();
    expect(cogerMonedas(monedas, cogidas, { x: 0.5, y: 0.9, z: 0 }).map((m) => m.id)).toEqual([1]);
    expect(cogerMonedas(monedas, cogidas, { x: 0.5, y: 0.9, z: 0 })).toEqual([]);
    expect(cogerMonedas(monedas, cogidas, { x: 3, y: 0.9, z: 0 })).toEqual([]);
    expect(cogidas.has(1)).toBe(true);
  });
});
