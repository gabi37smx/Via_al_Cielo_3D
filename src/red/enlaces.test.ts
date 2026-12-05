import { describe, expect, it } from 'vitest';
import { ENVIOS_DIRECTOS, PRESUPUESTO_RESERVA, enviosPorReserva, leerSenal, llamoYo } from './enlaces.ts';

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
