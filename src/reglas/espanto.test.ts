import { describe, expect, it } from 'vitest';
import { ESPANTO, claveAve, desvioHuida, espantar, huyendo, olvidarHuidas, progresoHuida, rumboHuida, type Espantadas } from './espanto.ts';
import { REGLAS, avesCerca, crearPartida, pasoPartida, type Murcielago, type Peligros } from './partida.ts';

const PASO = 1 / 60;
/** Un murciélago quieto en (5, 10, 0) y otro en (5, 10, 6). */
const quieto: Murcielago = { id: 1, y: 10, radio: 5, fase: 0, velocidad: 0, vaiven: 0 };
const otro: Murcielago = { id: 2, y: 10, radio: 0, fase: 0, velocidad: 0, vaiven: 0, recta: { x0: 5, x1: 5.0001, z: 6 } };
const en = (x: number, y: number, z: number) => ({ x, y: y - REGLAS.centroCuerpo, z, aterrizaje: 0 });

describe('el lobo espanta a las aves (decisión 118)', () => {
  it('la huida dura ESPANTO.dura: antes y después, nada', () => {
    const h = { desde: 10, dx: 1, dz: 0 };
    expect(progresoHuida(h, 9.9)).toBe(-1);
    expect(progresoHuida(h, 10)).toBe(0);
    expect(progresoHuida(h, 10 + ESPANTO.dura / 2)).toBeCloseTo(0.5);
    expect(progresoHuida(h, 10 + ESPANTO.dura)).toBe(-1);
    expect(progresoHuida(undefined, 10)).toBe(-1);
  });

  it('huye lejos de ti y hacia arriba, y vuelve a su vuelo sin saltos', () => {
    const e: Espantadas = new Map();
    espantar(e, 'a', 0, { x: 3, z: 4 }, { x: 0, z: 0 });
    expect(e.get('a')).toEqual({ desde: 0, dx: 0.6, dz: 0.8 });
    // Al empezar y al acabar no se aparta (no da saltos); en medio, lo más.
    expect(desvioHuida(e, 'a', 0)!.y).toBeCloseTo(0);
    expect(desvioHuida(e, 'a', ESPANTO.dura * 0.999)!.y).toBeCloseTo(0, 2);
    const medio = desvioHuida(e, 'a', ESPANTO.dura * 0.4)!;
    expect(medio.y).toBeCloseTo(ESPANTO.sube);
    expect(medio.x).toBeCloseTo(0.6 * ESPANTO.aleja);
    expect(medio.z).toBeCloseTo(0.8 * ESPANTO.aleja);
    expect(desvioHuida(e, 'a', ESPANTO.dura + 1)).toBeNull();
    expect(desvioHuida(e, 'b', 1)).toBeNull();
    // Se va mirando hacia donde huye y vuelve de frente.
    expect(rumboHuida(e, 'a', 0.1)).toBeCloseTo(Math.atan2(0.6, 0.8));
    expect(rumboHuida(e, 'a', ESPANTO.dura * 0.8)).toBeCloseTo(Math.atan2(0.6, 0.8) + Math.PI);
  });

  it('un ave que huye no golpea; al acabar la huida, sí', () => {
    const p = crearPartida();
    const espantadas: Espantadas = new Map([[claveAve('murcielago', 0), { desde: 0, dx: 1, dz: 0 }]]);
    const mundo: Peligros = { fragmentos: [], murcielagos: [quieto], espantadas };
    expect(pasoPartida(p, en(5, 10, 0), mundo, PASO)).toEqual([]);
    expect(huyendo(espantadas, claveAve('murcielago', 0), p.tiempo)).toBe(true);
    p.tiempo = ESPANTO.dura;
    expect(pasoPartida(p, en(5, 10, 0), mundo, PASO)).toEqual([{ tipo: 'golpe', danio: 10, animal: 'murcielago' }]);
  });

  it('avesCerca: las de alrededor, de la más cerca a la más lejos, sin las que ya huyen', () => {
    const mundo: Peligros = { fragmentos: [], murcielagos: [quieto, otro] };
    expect(avesCerca(mundo, 0, { x: 5, y: 10, z: 1 }, 9).map((a) => a.clave)).toEqual(['murcielago:0', 'murcielago:1']);
    expect(avesCerca(mundo, 0, { x: 5, y: 10, z: 1 }, 2).map((a) => a.clave)).toEqual(['murcielago:0']);
    mundo.espantadas = new Map([['murcielago:0', { desde: 0, dx: 1, dz: 0 }]]);
    expect(avesCerca(mundo, 1, { x: 5, y: 10, z: 1 }, 9).map((a) => a.clave)).toEqual(['murcielago:1']);
  });

  it('olvidarHuidas quita las que ya han acabado', () => {
    const e: Espantadas = new Map([
      ['a', { desde: 0, dx: 1, dz: 0 }],
      ['b', { desde: 5, dx: 1, dz: 0 }],
    ]);
    olvidarHuidas(e, ESPANTO.dura + 0.1);
    expect([...e.keys()]).toEqual(['b']);
  });
});
