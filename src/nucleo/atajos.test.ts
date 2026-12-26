import { describe, expect, it } from 'vitest';
import { PARAMETROS_ATAJO, quitarAtajos } from './atajos.ts';

describe('los atajos solo valen desarrollando (decisión 062)', () => {
  it('en el juego publicado se quitan los atajos y se quedan las opciones de verdad', () => {
    const p = new URLSearchParams('?paris=1&altura=1320&portal=1&valencia=1&madrid=1&londres=1&nuevayork=1&roma=1&elcairo=1&tokio=1&rio=1&sidney=1&marrakech=1&machupicchu=1&rusia=1&grecia=1&china=1&india=1&mexico=1&sala=ABCD&nombre=Ana&aspecto=escaladora&semilla=7&solo=1&panel=1');
    quitarAtajos(p, false);
    for (const a of PARAMETROS_ATAJO) expect(p.has(a), a).toBe(false);
    for (const o of ['sala', 'nombre', 'aspecto', 'semilla', 'solo', 'panel']) expect(p.has(o), o).toBe(true);
  });

  it('desarrollando (npm run dev), se quedan todos', () => {
    const p = new URLSearchParams('?paris=1&altura=1320&portal=1');
    quitarAtajos(p, true);
    expect([...p.keys()]).toEqual(['paris', 'altura', 'portal']);
  });
});
