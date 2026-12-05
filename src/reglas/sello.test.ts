import { describe, expect, it } from 'vitest';
import { crearMundo } from './mundo.ts';
import { crearPantallas } from './pantallas.ts';
import { SELLO, sitioDePieza, tocaPieza } from './sello.ts';

const SEMILLAS = [1, 42, 2026];

describe('las piezas del Sello (decisión 110)', () => {
  it('hay una en cada una de las 10 pantallas: en su suelo de abajo, lejos de la salida', () => {
    for (const s of SEMILLAS) {
      const m = crearMundo(s);
      const pantallas = crearPantallas(m);
      expect(pantallas.length).toBe(SELLO.piezas);
      for (const p of pantallas) {
        const pieza = sitioDePieza(s, p, m.suelo, m.limite);
        const salida = p.salida(0);
        const suelo = m.suelo(pieza.x, pieza.z, pieza.y);
        expect(suelo, `${p.nombre}: se pisa debajo`).toBeCloseTo(pieza.y - SELLO.altura, 5);
        expect(Math.abs(suelo - p.base), `${p.nombre}: en el suelo de abajo`).toBeLessThanOrEqual(SELLO.margenAltura);
        expect(m.limite({ x: pieza.x, z: pieza.z }, suelo + 0.1), `${p.nombre}: no está dentro de nada`).toBeNull();
        // El rellano de la grieta es un anillo estrecho: ahí basta con estar a la vuelta.
        expect(Math.hypot(pieza.x - salida.x, pieza.z - salida.z), `${p.nombre}: lejos de la salida`).toBeGreaterThan(p.indice === 1 ? 5 : 10);
      }
    }
  });

  it('la misma torre, el mismo sitio; otra torre, otro', () => {
    const a = crearMundo(7);
    const pa = crearPantallas(a)[5]!;
    const b = crearMundo(7);
    expect(sitioDePieza(7, crearPantallas(b)[5]!, b.suelo, b.limite)).toEqual(sitioDePieza(7, pa, a.suelo, a.limite));
    const c = crearMundo(8);
    expect(sitioDePieza(8, crearPantallas(c)[5]!, c.suelo, c.limite)).not.toEqual(sitioDePieza(7, pa, a.suelo, a.limite));
  });

  it('se coge al pasar cerca', () => {
    const pieza = { pantalla: 0, x: 0, y: 1, z: 0 };
    expect(tocaPieza(pieza, { x: 0.5, y: 0.9, z: 0 })).toBe(true);
    expect(tocaPieza(pieza, { x: 2, y: 0.9, z: 0 })).toBe(false);
  });
});
