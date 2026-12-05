import { describe, expect, it } from 'vitest';
import { crearMundo } from './mundo.ts';
import { muestrearChoques, VER_CHOQUES } from './verChoques.ts';
import { aMundoMadrid, SUELO_MADRID } from './madrid.ts';

describe('ver los choques (decisión 104)', () => {
  const mundo = crearMundo(1);

  it('en el fondo de la cueva: el suelo se pisa y la pared del pozo no deja pasar', () => {
    const { pisables, prohibidos } = muestrearChoques(mundo.suelo, mundo.limite, 0, 0, 0);
    const lado = 2 * Math.round(VER_CHOQUES.radio / VER_CHOQUES.paso) + 1;
    // Casi todas las casillas tienen algo que pisar, y el suelo del centro está a los pies.
    expect(pisables.length).toBeGreaterThan(lado * lado * 0.5);
    const centro = pisables.filter((p) => p.x === 0 && p.z === 0);
    expect(Math.min(...centro.map((p) => Math.abs(p.y)))).toBeLessThan(0.5);
    // Lejos del centro está la roca del pozo: el límite no deja ir.
    expect(prohibidos.length).toBeGreaterThan(0);
    expect(prohibidos.every((p) => Math.hypot(p.x, p.z) > 2)).toBe(true);
  });

  it('cada cosa aparece una sola vez por casilla y de arriba abajo', () => {
    const m = aMundoMadrid(-40, 0);
    const { pisables } = muestrearChoques(mundo.suelo, mundo.limite, m.x, SUELO_MADRID, m.z);
    const porCasilla = new Map<string, number[]>();
    for (const p of pisables) porCasilla.set(`${p.x},${p.z}`, [...(porCasilla.get(`${p.x},${p.z}`) ?? []), p.y]);
    for (const ys of porCasilla.values()) {
      expect(ys.length).toBeLessThanOrEqual(VER_CHOQUES.capas);
      for (let k = 1; k < ys.length; k++) expect(ys[k]!).toBeLessThan(ys[k - 1]!);
    }
  });

  it('es rápido: se puede repetir varias veces por segundo', () => {
    const t = performance.now();
    for (let i = 0; i < 5; i++) muestrearChoques(mundo.suelo, mundo.limite, 3, 40 + i, 2);
    expect((performance.now() - t) / 5).toBeLessThan(60);
  });
});
