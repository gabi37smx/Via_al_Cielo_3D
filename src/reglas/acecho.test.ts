import { describe, expect, it } from 'vitest';
import { ACECHO, crearAcecho, golpeoAcecho, pasoAcecho, type AnimalAcecho } from './acecho.ts';

const PASO = 1 / 60;
const rata = (id: number, x: number, z: number, y = 0): AnimalAcecho => ({ id, x, y, z, manera: ACECHO.rata });
const siempre = () => true;
const pasos = (n: number, f: () => void) => {
  for (let i = 0; i < n; i++) f();
};

describe('el acecho de los animales del suelo (decisión 112)', () => {
  it('si pasas cerca, el más cercano sale a por ti (solo uno: nada de manadas), sin apartarse más de su alcance', () => {
    const a = crearAcecho();
    const animales = [rata(1, 5, 0), rata(2, -6, 0)];
    const jugador = { x: 0, y: 0, z: 0 };
    pasoAcecho(a, animales, jugador, PASO, siempre);
    expect(a.cazador).toBe(1);
    pasos(30, () => pasoAcecho(a, animales, jugador, PASO, siempre));
    expect(a.desvios.get(1)!.dx).toBeLessThan(0); // va hacia ti
    expect(a.desvios.has(2)).toBe(false); // el otro sigue a lo suyo
    // Te alejas: no se aparta de su recta más de su alcance (y al rato te pierde).
    const lejos = { x: 14, y: 0, z: 8 };
    pasos(60, () => pasoAcecho(a, animales, lejos, PASO, siempre));
    const d = a.desvios.get(1);
    if (d) expect(Math.hypot(d.dx, d.dz)).toBeLessThanOrEqual(ACECHO.rata.alcance + 1e-9);
  });

  it('a otra altura (otra terraza, otra cornisa) no te ve; y no se sale de su suelo', () => {
    const a = crearAcecho();
    pasoAcecho(a, [rata(1, 3, 0, 4)], { x: 0, y: 0, z: 0 }, PASO, siempre);
    expect(a.cazador).toBeNull();
    const b = crearAcecho();
    pasos(60, () => pasoAcecho(b, [rata(1, 3, 0)], { x: 0, y: 0, z: 0 }, PASO, () => false));
    expect(b.cazador).toBe(1);
    expect(b.desvios.has(1)).toBe(false); // quería ir, pero no puede
  });

  it('al rato, o si te golpea, vuelve a su recta y espera antes de repetir', () => {
    const a = crearAcecho();
    const animales = [rata(1, 4, 0)];
    // Te ve (a 6,5 m) y va a por ti; pasado `dura`, lo deja.
    const jugador = { x: -2.5, y: 0, z: 0 };
    pasoAcecho(a, animales, jugador, PASO, siempre);
    expect(a.cazador).toBe(1);
    pasos(60 * (ACECHO.rata.dura + 0.2), () => pasoAcecho(a, animales, jugador, PASO, siempre));
    expect(a.cazador).toBeNull();
    pasos(60 * 3, () => pasoAcecho(a, animales, jugador, PASO, siempre));
    expect(a.desvios.has(1)).toBe(false); // ya en su recta
    expect(a.cazador).toBeNull(); // y aún esperando
    pasos(60 * 2, () => pasoAcecho(a, animales, jugador, PASO, siempre));
    expect(a.cazador).toBe(1); // pasada la espera, otra vez
    golpeoAcecho(a, ACECHO.rata.espera);
    expect(a.cazador).toBeNull();
  });
});
