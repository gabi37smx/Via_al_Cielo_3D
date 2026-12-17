import { describe, expect, it } from 'vitest';
import { crearForma, SEMILLAS_FORMA } from './torre.ts';

describe('las rocas de los salientes (decisión 126)', () => {
  // La roca se escala a lo que choca (ancho × grosor × fondo): si se sale de su caja de 1×1×1,
  // se ve roca donde el cuerpo no choca y parece que la atraviesa (la cabeza, por debajo).
  it.each(SEMILLAS_FORMA)('la roca %i es irregular pero cabe entera en la caja que choca', (semilla) => {
    const g = crearForma(semilla);
    g.computeBoundingBox();
    const b = g.boundingBox!;
    expect(b.min.x).toBeGreaterThanOrEqual(-0.5 - 1e-6);
    expect(b.max.x).toBeLessThanOrEqual(0.5 + 1e-6);
    expect(b.min.y).toBeGreaterThanOrEqual(-1 - 1e-6);
    expect(b.max.y).toBeLessThanOrEqual(1e-6);
    expect(b.min.z).toBeGreaterThanOrEqual(-0.5 - 1e-6);
    expect(b.max.z).toBeLessThanOrEqual(0.5 + 1e-6);
    // Y sigue siendo irregular: no es la caja tal cual (la parte de abajo se estrecha).
    const p = g.attributes.position!;
    let abajoMasAncho = 0;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.95) abajoMasAncho = Math.max(abajoMasAncho, Math.abs(p.getX(i)));
    expect(abajoMasAncho).toBeLessThan(0.45);
  });

  it('la cara de arriba queda plana y del tamaño de lo que se pisa', () => {
    const g = crearForma(SEMILLAS_FORMA[0]!);
    const p = g.attributes.position!;
    const arriba: number[] = [];
    for (let i = 0; i < p.count; i++) if (p.getY(i) > -1e-6) arriba.push(p.getX(i));
    expect(Math.min(...arriba)).toBeCloseTo(-0.5, 6);
    expect(Math.max(...arriba)).toBeCloseTo(0.5, 6);
  });
});
