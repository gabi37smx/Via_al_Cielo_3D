import { describe, expect, it } from 'vitest';
import { ESTILOS, componer, duracionCancion, estiloDelTramo, frecuencia } from './musica.ts';
import { ESCENARIOS } from '../reglas/torre.ts';

describe('la música de cada escena (decisión 057)', () => {
  it('hay un estilo por escena, en el mismo orden que los tramos', () => {
    expect(ESTILOS.length).toBe(ESCENARIOS.length);
    expect(estiloDelTramo(0)).toBe('cueva');
    expect(estiloDelTramo(3)).toBe('valencia');
    expect(estiloDelTramo(4)).toBe('madrid');
    expect(estiloDelTramo(5)).toBe('paris');
    expect(estiloDelTramo(99)).toBe('paris');
  });

  it('cada estilo, con sus instrumentos y su compás: el de la ciudad', () => {
    const instrumentos = (e: (typeof ESTILOS)[number]) => new Set(componer(e, 1).notas.map((n) => n.instrumento));
    expect(instrumentos('valencia')).toContain('dolcaina');
    expect(instrumentos('valencia')).toContain('tabal');
    expect(instrumentos('valencia')).toContain('guitarra');
    expect(instrumentos('madrid')).toContain('organillo');
    expect(instrumentos('paris')).toContain('acordeon');
    expect(componer('paris', 1).pulsosPorCompas).toBe(3); // vals
    expect(componer('montana', 1).pulsosPorCompas).toBe(6); // 6/8
    expect(instrumentos('montana')).toContain('flauta');
    expect(instrumentos('cueva')).toContain('marimba');
    expect(instrumentos('grieta')).toContain('arpa');
    // Sin voces: solo instrumentos.
    for (const e of ESTILOS) for (const i of instrumentos(e)) expect(i).not.toMatch(/voz|coro/);
  });

  it('la misma semilla da la misma canción; otra semilla (otra partida), otra melodía', () => {
    for (const e of ESTILOS) {
      expect(componer(e, 7)).toEqual(componer(e, 7));
      const melodia = (s: number) => componer(e, s).notas.filter((n) => n.vol >= 0.4 && n.instrumento !== 'tabal' && n.instrumento !== 'bajo').map((n) => n.midi);
      expect(melodia(7)).not.toEqual(melodia(8));
    }
  });

  it('las notas caben en la canción (vuelve a empezar sin cortes) y suenan en un registro razonable', () => {
    for (const e of ESTILOS) {
      for (const s of [1, 2, 3]) {
        const c = componer(e, s);
        const total = c.compases * c.pulsosPorCompas;
        expect(c.notas.length).toBeGreaterThan(100);
        for (const n of c.notas) {
          expect(n.pulso).toBeGreaterThanOrEqual(0);
          expect(n.pulso + n.dur).toBeLessThanOrEqual(total + 1e-9);
          expect(n.dur).toBeGreaterThan(0);
          expect(n.vol).toBeGreaterThan(0);
          expect(n.vol).toBeLessThanOrEqual(1);
          if (n.instrumento !== 'tabal') {
            expect(n.midi).toBeGreaterThanOrEqual(33);
            expect(n.midi).toBeLessThanOrEqual(90);
          }
        }
        // Entre 1 y 3 minutos: no se repite enseguida ni es eterna.
        expect(duracionCancion(c)).toBeGreaterThan(50);
        expect(duracionCancion(c)).toBeLessThan(180);
      }
    }
  });

  it('frecuencias: el la de 440 y las octavas', () => {
    expect(frecuencia(69)).toBeCloseTo(440, 9);
    expect(frecuencia(81)).toBeCloseTo(880, 9);
    expect(frecuencia(60)).toBeCloseTo(261.63, 1);
  });
});
