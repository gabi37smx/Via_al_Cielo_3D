import { describe, expect, it } from 'vitest';
import { ENVIOS_DIRECTOS, PRESUPUESTO_RESERVA, enviosPorReserva, esperaReintento, leerSenal, llamoYo, respondeA } from './enlaces.ts';

describe('los enlaces directos (decisión 107)', () => {
  it('de cada pareja llama uno solo: el de id más pequeño', () => {
    expect(llamoYo('a', 'b')).toBe(true);
    expect(llamoYo('b', 'a')).toBe(false);
    // Siempre uno y solo uno de los dos.
    for (const [x, y] of [
      ['5f2c', '9a01'],
      ['zz', 'zy'],
    ]) expect(llamoYo(x!, y!)).not.toBe(llamoYo(y!, x!));
  });

  it('lee las señales buenas y tira las raras', () => {
    const buena = { de: 'a', para: 'b', tipo: 'oferta', sdp: 'v=0…' };
    expect(leerSenal(buena)).toEqual(buena);
    expect(leerSenal({ ...buena, tipo: 'respuesta' })?.tipo).toBe('respuesta');
    for (const mala of [null, 'hola', 7, { ...buena, tipo: 'candidato' }, { ...buena, de: 'b' }, { ...buena, sdp: '' }, { ...buena, sdp: 'x'.repeat(20_000) }, { ...buena, para: 3 }, { ...buena, de: 'x'.repeat(65) }]) {
      expect(leerSenal(mala)).toBeNull();
    }
  });

  it('una respuesta atrasada no vale para la llamada siguiente (decisión 136)', () => {
    const respuesta = leerSenal({ de: 'b', para: 'a', tipo: 'respuesta', sdp: 'v=0…', llamada: 1 })!;
    expect(respondeA(respuesta, 1)).toBe(true);
    expect(respondeA(respuesta, 2)).toBe(false);
    // Una versión de antes no pone el número: se acepta. Y uno raro, como si no lo pusiera.
    const { llamada: _, ...deAntes } = respuesta;
    expect(respondeA(deAntes, 2)).toBe(true);
    expect(leerSenal({ ...respuesta, llamada: 'dos' })).toEqual(deAntes);
  });

  it('si un enlace falla se vuelve a llamar siempre, cada vez más espaciado (decisión 136)', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 50].map((n) => esperaReintento(n) / 1000)).toEqual([4, 4, 8, 16, 32, 60, 60, 60]);
  });

  it('por Supabase (la reserva), menos envíos cuantos más jugadores, sin pasar del presupuesto', () => {
    expect(enviosPorReserva(2)).toBe(ENVIOS_DIRECTOS); // 2 · 2 · 10 = 40: cabe, como antes
    let antes = Infinity;
    for (let n = 2; n <= 8; n++) {
      const r = enviosPorReserva(n);
      expect(r).toBeLessThanOrEqual(antes);
      expect(r).toBeGreaterThanOrEqual(1); // al menos 1 por segundo: el rival no se queda quieto
      // Aunque fueran todos por reserva, no se pasa (con 1 por segundo como mínimo, desde 8 se pasa un poco).
      if (n < 8) expect(n * n * r).toBeLessThanOrEqual(PRESUPUESTO_RESERVA);
      antes = r;
    }
    expect(enviosPorReserva(4)).toBe(3);
  });
});
