import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { prendaLobo } from '../mundo/prendasLobo.ts';
import { CATALOGO } from '../nucleo/tienda.ts';
import { pegarDibujo, prenda } from './prendas.ts';

describe('las prendas con forma (decisión 138)', () => {
  it('todo lo que se vende con forma tiene su dibujo en 3D, en su sitio, pequeño y barato', () => {
    for (const a of CATALOGO.filter((x) => !x.color && x.parte !== 'dibujo')) {
      const g = a.parte === 'lobo' ? prendaLobo(a.id)?.malla.geometry : prenda(a.id)?.geometria;
      expect(g, a.id).toBeDefined();
      g!.computeBoundingBox();
      const caja = g!.boundingBox!;
      const tam = caja.getSize(new Vector3());
      expect(Math.max(tam.x, tam.y, tam.z), a.id).toBeLessThan(0.8);
      expect(g!.attributes.position!.count / 3, `${a.id}: triángulos`).toBeLessThan(2500);
      if (a.parte === 'gorro') expect(caja.min.y, `${a.id}: por encima de los ojos`).toBeGreaterThan(0.42);
    }
    expect(prenda('gorro-inventado')).toBeUndefined();
    expect(prenda('constructor')).toBeUndefined();
    expect(prendaLobo(undefined)).toBeNull();
  });

  it('el dibujo se pega delante y detrás (no en los costados) y en la espalda se lee bien', () => {
    const cara = (z: number, s: number) => [new Vector3(-0.1 * s, 0.2, z), new Vector3(0.1 * s, 0.2, z), new Vector3(0.1 * s, 0.35, z)];
    const costado = [new Vector3(0.1, 0.2, 0.1), new Vector3(0.1, 0.2, -0.1), new Vector3(0.1, 0.35, 0.1)];
    const g = pegarDibujo([...cara(0.1, 1), ...cara(-0.1, -1), ...costado]);
    expect(g.attributes.position!.count).toBe(6);
    const uv = g.attributes.uv!;
    // Mirando cada cara de frente, la izquierda del dibujo queda a la izquierda.
    expect(uv.getX(0)).toBeLessThan(uv.getX(1));
    expect(uv.getX(3)).toBeLessThan(uv.getX(4));
    expect(g.attributes.position!.getZ(0)).toBeGreaterThan(0.1);
    expect(g.attributes.position!.getZ(3)).toBeLessThan(-0.1);
  });
});
