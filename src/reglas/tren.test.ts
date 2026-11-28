import { describe, expect, it } from 'vitest';
import { ESTACION_MADRID, aLocalMadrid, aMundoMadrid } from './madrid.ts';
import { DURACION_TREN, T_CAMBIO, T_PARADA, poseTren, sonidosTren, tocaTren } from './tren.ts';
import { ESTACION, SUELO_VALENCIA, TREN, aLocalValencia, aMundoValencia } from './valencia.ts';

const ANDEN = SUELO_VALENCIA + ESTACION.altoAnden;
const enValencia = (x: number, z: number) => aMundoValencia(x, z);

describe('el tren a Madrid (decisión 047)', () => {
  it('se sube tocándolo desde el borde del andén de Valencia; desde lejos, desde abajo o en Madrid, no', () => {
    const borde = enValencia(210, ESTACION.anden.z0 + 0.5);
    expect(tocaTren(borde.x, ANDEN, borde.z)).toBe(true);
    const lejos = enValencia(210, ESTACION.anden.z1 - 0.5);
    expect(tocaTren(lejos.x, ANDEN, lejos.z)).toBe(false);
    expect(tocaTren(borde.x, SUELO_VALENCIA - 0.5, borde.z)).toBe(false);
    const pasado = enValencia(ESTACION.tren.x1 + 5, ESTACION.anden.z0 + 0.5);
    expect(tocaTren(pasado.x, ANDEN, pasado.z)).toBe(false);
    const madrid = aMundoMadrid(0, -199);
    expect(tocaTren(madrid.x, ESTACION_MADRID.alturaAnden, madrid.z)).toBe(false);
  });

  it('el tren queda pegado al andén (a un palmo), en Valencia y en Madrid', () => {
    expect(ESTACION.anden.z0 - ESTACION.tren.z1).toBeCloseTo(0.25);
    expect(ESTACION_MADRID.anden.z0 - (ESTACION_MADRID.zVia + TREN.ancho / 2)).toBeCloseTo(0.25);
  });

  it('empieza parado en Valencia con las puertas abiertas y acaba parado en Madrid con ellas abiertas', () => {
    const a = poseTren(0);
    expect(a.lugar).toBe('valencia');
    expect(aLocalValencia(a.x, a.z).x).toBeCloseTo((ESTACION.tren.x0 + ESTACION.tren.x1) / 2);
    expect(a.velocidad).toBe(0);
    expect(a.puertas).toBe(1);
    expect(a.negro).toBe(0);
    const b = poseTren(DURACION_TREN);
    expect(b.lugar).toBe('madrid');
    expect(aLocalMadrid(b.x, b.z).x).toBeCloseTo(ESTACION_MADRID.xParada);
    expect(b.velocidad).toBeCloseTo(0);
    expect(b.puertas).toBe(1);
    expect(b.negro).toBe(0);
    expect(b.y).toBe(ESTACION_MADRID.fondo);
    // Pasado el final se queda al final (saltar la escena = ir al final).
    expect(poseTren(DURACION_TREN + 50)).toEqual(b);
  });

  it('el cambio de sitio va tapado de negro (el túnel) y no hay saltos en cada parte', () => {
    expect(poseTren(T_CAMBIO - 1e-6).negro).toBeCloseTo(1);
    expect(poseTren(T_CAMBIO).negro).toBeCloseTo(1);
    let antes = poseTren(0);
    for (let t = 1 / 60; t <= DURACION_TREN; t += 1 / 60) {
      const p = poseTren(t);
      if (p.lugar === antes.lugar) {
        expect(Math.abs(p.x - antes.x)).toBeLessThan(1);
        expect(Math.hypot(p.camara.x - antes.camara.x, p.camara.z - antes.camara.z)).toBeLessThan(1);
      } else {
        expect(antes.negro).toBeGreaterThan(0.99);
      }
      antes = p;
    }
  });

  it('en Valencia sale alejándose del edificio, sin salirse de la vía; en Madrid sale del túnel y se para dentro de la trinchera', () => {
    const v = poseTren(T_CAMBIO - 0.01);
    const xv = aLocalValencia(v.x, v.z).x;
    expect(xv).toBeLessThan((ESTACION.tren.x0 + ESTACION.tren.x1) / 2);
    expect(xv - TREN.largo / 2).toBeGreaterThan(ESTACION.anden.x0 - 120);
    const m0 = aLocalMadrid(poseTren(T_CAMBIO).x, 0).x;
    expect(m0 + TREN.largo / 2).toBeLessThanOrEqual(ESTACION_MADRID.trinchera.x0 + 1);
    const m1 = aLocalMadrid(poseTren(T_PARADA).x, 0).x;
    expect(m1 - TREN.largo / 2).toBeGreaterThan(ESTACION_MADRID.trinchera.x0);
    expect(m1 + TREN.largo / 2).toBeLessThan(ESTACION_MADRID.trinchera.x1);
  });

  it('la cámara mira siempre hacia el tren que viene (nunca se le pasa por delante)', () => {
    for (let t = 0; t <= DURACION_TREN; t += 0.1) {
      const p = poseTren(t);
      const sentido = p.lugar === 'valencia' ? -1 : 1; // hacia dónde va el tren (X)
      const morro = p.x + (sentido * TREN.largo) / 2;
      expect((p.camara.x - morro) * sentido).toBeGreaterThan(5);
    }
  });

  it('suenan las puertas al subir y al llegar, y el tren al salir y al llegar', () => {
    const sonidos: string[] = [];
    let antes = 0;
    for (let t = 1 / 60; t <= DURACION_TREN + 0.1; t += 1 / 60) {
      sonidos.push(...sonidosTren(antes, t));
      antes = t;
    }
    expect(sonidos).toEqual(['puerta', 'tren', 'tren', 'puerta']);
  });
});
