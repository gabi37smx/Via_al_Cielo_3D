import { describe, expect, it } from 'vitest';
import { ESPANTO } from '../reglas/espanto.ts';
import { ONDAS, estadoOnda } from './ondasAullido.ts';

describe('las ondas del aullido (decisión 118)', () => {
  it('nacen pequeñas, se abren hasta donde llega el aullido y se apagan', () => {
    expect(estadoOnda(-0.1)).toBeNull();
    expect(estadoOnda(0)!.radio).toBeCloseTo(ONDAS.desde);
    expect(estadoOnda(ONDAS.dura * 0.999)!.radio).toBeCloseTo(ESPANTO.radio, 1);
    expect(estadoOnda(ONDAS.dura)).toBeNull();
    // Siempre crecen y, pasado el principio, se ven cada vez menos.
    let antes = estadoOnda(0)!;
    for (let t = 0.1; t < ONDAS.dura; t += 0.1) {
      const e = estadoOnda(t)!;
      expect(e.radio).toBeGreaterThan(antes.radio);
      if (t > 0.2) expect(e.opacidad).toBeLessThan(antes.opacidad);
      antes = e;
    }
  });
});
