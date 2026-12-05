import { describe, expect, it } from 'vitest';
import { crearTemblor, TEMBLOR, traumaDeDanio } from './temblor.ts';

describe('el temblor de la cámara (decisión 105)', () => {
  it('quieto, no tiembla', () => {
    const t = crearTemblor();
    t.avanzar(0.3);
    const d = t.desvio();
    expect(Math.abs(d.giro) + Math.abs(d.inclinacion) + Math.abs(d.ladeo)).toBe(0);
  });

  it('un golpe la hace temblar y se apaga sola en menos de un segundo', () => {
    const t = crearTemblor();
    t.golpear(traumaDeDanio(20));
    let mayor = 0;
    for (let i = 0; i < 12; i++) {
      t.avanzar(1 / 60);
      mayor = Math.max(mayor, Math.abs(t.desvio().giro));
    }
    expect(mayor).toBeGreaterThan(0.01);
    expect(mayor).toBeLessThanOrEqual(TEMBLOR.giro);
    for (let i = 0; i < 60; i++) t.avanzar(1 / 60);
    expect(t.trauma).toBe(0);
    expect(Math.abs(t.desvio().giro)).toBe(0);
  });

  it('más daño, más trauma (con tope), y los golpes seguidos no pasan de 1', () => {
    expect(traumaDeDanio(0)).toBe(0);
    expect(traumaDeDanio(10)).toBeLessThan(traumaDeDanio(30));
    expect(traumaDeDanio(500)).toBe(0.8);
    const t = crearTemblor();
    for (let i = 0; i < 5; i++) t.golpear(0.8);
    expect(t.trauma).toBe(1);
  });

  it('es suave: de un fotograma al siguiente no salta', () => {
    const t = crearTemblor();
    t.golpear(1);
    let antes = t.desvio().giro;
    for (let i = 0; i < 30; i++) {
      t.avanzar(1 / 60);
      const ahora = t.desvio().giro;
      expect(Math.abs(ahora - antes)).toBeLessThan(TEMBLOR.giro);
      antes = ahora;
    }
  });
});
