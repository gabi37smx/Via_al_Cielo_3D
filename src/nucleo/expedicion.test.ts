import { describe, expect, it } from 'vitest';
import { encontrarPieza, leerExpedicion, llegarACapitulo, nuevaExpedicion, selloCompleto, tienePieza } from './expedicion.ts';

describe('el progreso de la Expedición (decisión 110)', () => {
  it('empieza en la cueva, sin piezas', () => {
    expect(nuevaExpedicion(42)).toEqual({ semilla: 42, alcanzada: 0, piezas: [], completada: false });
  });

  it('se llega a capítulos más altos (nunca baja) y se encuentran piezas sin repetir', () => {
    let e = nuevaExpedicion(1);
    e = llegarACapitulo(e, 3);
    e = llegarACapitulo(e, 1);
    expect(e.alcanzada).toBe(3);
    e = encontrarPieza(e, 2);
    e = encontrarPieza(e, 0);
    e = encontrarPieza(e, 2);
    expect(e.piezas).toEqual([0, 2]);
    expect(tienePieza(e, 2)).toBe(true);
    expect(tienePieza(e, 1)).toBe(false);
    expect(llegarACapitulo(e, 25).alcanzada).toBe(10);
  });

  it('el Sello está completo con las 11', () => {
    let e = llegarACapitulo(nuevaExpedicion(1), 10);
    for (let i = 0; i < 10; i++) e = encontrarPieza(e, i);
    expect(selloCompleto(e)).toBe(false);
    expect(selloCompleto(encontrarPieza(e, 10))).toBe(true);
  });

  it('lo guardado se lee y se limpia; si no vale, no hay Expedición', () => {
    expect(leerExpedicion(null)).toBeNull();
    expect(leerExpedicion('{roto')).toBeNull();
    expect(leerExpedicion('{"alcanzada":3}')).toBeNull(); // sin torre
    const e = leerExpedicion(JSON.stringify({ semilla: 5, alcanzada: 4.7, piezas: [1, 1, 3, 7, -1, 'x'], completada: true }));
    // Las piezas de capítulos a los que no se ha llegado, fuera; completada, solo con las 11.
    expect(e).toEqual({ semilla: 5, alcanzada: 4, piezas: [1, 3], completada: false });
  });
});
