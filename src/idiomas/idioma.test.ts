import { describe, expect, it } from 'vitest';
import { IDIOMAS, elegirIdioma, ordinalEn, textoEn, textosDe, type Clave } from './idioma.ts';

/** Los huecos `{así}` de un texto, ordenados. */
const huecos = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('los idiomas', () => {
  const es = textosDe('es');
  const claves = Object.keys(es) as Clave[];

  it('los tres tienen todas las claves, sin textos vacíos', () => {
    for (const i of IDIOMAS) {
      const textos = textosDe(i);
      expect(Object.keys(textos).sort()).toEqual([...claves].sort());
      for (const c of claves) expect(textos[c].trim(), `${i}.${c}`).not.toBe('');
    }
  });

  it('cada traducción tiene los mismos huecos que el castellano (si no, saldría «{n}» en pantalla)', () => {
    for (const i of IDIOMAS) for (const c of claves) expect(huecos(textosDe(i)[c]), `${i}.${c}`).toEqual(huecos(es[c]));
  });

  it('el valencià y el inglés están traducidos (no son el castellano copiado)', () => {
    for (const i of ['val', 'en'] as const) {
      const iguales = claves.filter((c) => textosDe(i)[c] === es[c] && /[a-záéíóúñ]{4,}/i.test(es[c]));
      // Algunos son iguales de verdad (nombres propios, «Vida», «Menú», «Pausa»…), pero pocos:
      // en valencià, menos de 1 de cada 5; en inglés, menos de 1 de cada 10.
      expect(iguales.length / claves.length, `${i}: ${iguales.join(', ')}`).toBeLessThan(i === 'val' ? 0.2 : 0.1);
    }
  });

  it('rellena los huecos y deja los que no se dan', () => {
    expect(textoEn('es', 'tramo', { n: 3, nombre: 'La cueva' })).toBe('Tramo 3 · La cueva');
    expect(textoEn('en', 'tramo', { n: 3, nombre: 'The cave' })).toBe('Stage 3 · The cave');
    expect(textoEn('val', 'salaLlena', { codigo: 'ABCD' })).toBe('La sala ABCD està plena (màxim {max})');
  });

  it('elige el idioma: el forzado, el guardado (clave «language», como el 2D) o el del navegador', () => {
    expect(elegirIdioma('en', 'val', ['es-ES'])).toBe('en');
    expect(elegirIdioma(null, 'val', ['en-GB'])).toBe('val');
    expect(elegirIdioma('xx', 'yy', ['ca-ES'])).toBe('val');
    expect(elegirIdioma(null, null, ['en-US', 'es'])).toBe('en');
    expect(elegirIdioma(null, null, ['fr-FR', 'es-ES'])).toBe('es');
    expect(elegirIdioma(null, null, ['de-DE'])).toBe('es');
    expect(elegirIdioma(null, null, [])).toBe('es');
  });

  it('los puestos: 3.º, 3r, 3rd', () => {
    expect([1, 2, 3, 10].map((n) => ordinalEn('es', n))).toEqual(['1.º', '2.º', '3.º', '10.º']);
    expect([1, 2, 3, 4, 5, 10].map((n) => ordinalEn('val', n))).toEqual(['1r', '2n', '3r', '4t', '5é', '10é']);
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23].map((n) => ordinalEn('en', n))).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '23rd']);
  });
});

describe('los nombres por número', async () => {
  const { nombreEscenario, nombreBloque, nombreTipoPartida } = await import('./idioma.ts');
  it('pantallas, bloques y tipos de partida (en castellano, el de las pruebas)', () => {
    expect(nombreEscenario(0)).toBe('La cueva');
    expect(nombreEscenario(6)).toBe('Londres');
    expect(nombreEscenario(20)).toBe('21');
    expect(nombreBloque(1)).toBe('España y París');
    expect(nombreBloque(12)).toBe('Bloque 13');
    expect(nombreTipoPartida('rapida-1', '?')).toBe('Rápida · España y París');
    expect(nombreTipoPartida('copa-continentes', '?')).toBe('Copa Cinco Continentes');
    expect(nombreTipoPartida('maraton', '?')).toBe('Maratón');
    expect(nombreTipoPartida('otra', 'Otra')).toBe('Otra');
  });
});
