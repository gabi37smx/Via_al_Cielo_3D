import { describe, expect, it } from 'vitest';
import { ESCENARIOS, GROSOR_MAX } from './torre.ts';
import { subidaEnPlanta } from './subidas.ts';
import { libreParaSaltar, salientesBajoLosQueSeCabe, techosQueTapan, type Losa } from './techos.ts';

const losa = (u0: number, y: number, grosor = 0.5): Losa => ({ u0, u1: u0 + 2, z0: -2, z1: 0, y, grosor });

describe('los techos de la subida (decisión 085)', () => {
  it('un saliente encima de otro, demasiado cerca, tapa el salto', () => {
    // Del 0 se salta al 1 (al lado, 2,5 m más arriba); el 2 queda encima del 0, con su cara de abajo a 3 m.
    const subida = [losa(0, 0), losa(2.4, 2.5), losa(-0.5, 3.5)];
    const t = techosQueTapan(subida);
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ desde: 0, techo: 2 });
    expect(t[0]!.falta).toBeCloseTo(libreParaSaltar(2.5));
  });

  it('con sitio de sobra encima, o si el siguiente está al lado (aunque sea a un palmo), no tapa', () => {
    expect(techosQueTapan([losa(0, 0), losa(2.3, 2.5), losa(-0.5, 5)])).toEqual([]);
    expect(techosQueTapan([losa(0, 0), losa(2.1, 2.5)])).toEqual([]);
  });

  it('el siguiente encima de verdad (solapado) sí tapa', () => {
    expect(techosQueTapan([losa(0, 0), losa(1.5, 3.5)])).toHaveLength(1);
  });

  it('REGLA DE DISEÑO: en las 10 pantallas, con 100 semillas, ningún saliente tapa el salto de otro (las nuevas, también)', () => {
    for (let indice = 0; indice < ESCENARIOS.length; indice++) {
      for (let semilla = 1; semilla <= 100; semilla++) {
        const s = subidaEnPlanta(indice, semilla);
        const tapones = s.trozos.flatMap((t) => techosQueTapan(t, 3, s.vuelta));
        expect(tapones, `${ESCENARIOS[indice]}, semilla ${semilla}`).toEqual([]);
      }
    }
  });
});

describe('el escalador ve entero el canto de todo lo que se pisa (decisión 121)', () => {
  it('REGLA DE DISEÑO: en las 10 pantallas, con 100 semillas, ningún saliente ni parada es más grueso que GROSOR_MAX (las nuevas, también)', () => {
    for (let indice = 0; indice < ESCENARIOS.length; indice++) {
      for (let semilla = 1; semilla <= 100; semilla++) {
        const gruesos = subidaEnPlanta(indice, semilla).trozos.flat().filter((l) => l.grosor > GROSOR_MAX);
        expect(gruesos.map((l) => `${l.y.toFixed(1)} m: ${l.grosor.toFixed(2)}`), `${ESCENARIOS[indice]}, semilla ${semilla}`).toEqual([]);
      }
    }
  });
});

describe('no se cabe debajo del siguiente saliente (decisión 117)', () => {
  it('un saliente fino que sube mucho deja caber el cuerpo debajo; uno grueso, no', () => {
    expect(salientesBajoLosQueSeCabe([losa(0, 0), losa(2.2, 4, 0.6)])).toEqual([{ a: 1, debajo: 3.4 }]);
    expect(salientesBajoLosQueSeCabe([losa(0, 0), losa(2.2, 4, 1.8)])).toEqual([]);
    expect(salientesBajoLosQueSeCabe([losa(0, 0), losa(2.2, 2.5, 0.4)])).toEqual([]);
  });

  it('REGLA DE DISEÑO: en las 10 pantallas, con 100 semillas, desde ningún saliente se cabe debajo del siguiente (las nuevas, también)', () => {
    for (let indice = 0; indice < ESCENARIOS.length; indice++) {
      for (let semilla = 1; semilla <= 100; semilla++) {
        const s = subidaEnPlanta(indice, semilla);
        const huecos = s.trozos.flatMap((t) => salientesBajoLosQueSeCabe(t));
        expect(huecos, `${ESCENARIOS[indice]}, semilla ${semilla}`).toEqual([]);
      }
    }
  });
});

