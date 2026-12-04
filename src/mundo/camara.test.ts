import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { acortarPorPared, crearCamaraTerceraPersona, giroHaciaPared } from './camara.ts';

describe('giroHaciaPared', () => {
  it('pone la cámara entre el escalador y el centro del pozo', () => {
    // La cámara está en (sin giro, cos giro) respecto al escalador.
    for (const [x, z] of [[10, 0], [0, 10], [-7, 7], [3, -9]] as const) {
      const g = giroHaciaPared(x, z);
      const r = Math.hypot(x, z);
      expect(Math.sin(g)).toBeCloseTo(-x / r, 9);
      expect(Math.cos(g)).toBeCloseTo(-z / r, 9);
    }
  });
});

describe('acortarPorPared', () => {
  it('si la cámara queda dentro del pozo, se queda donde está', () => {
    // Escalador en (10, 0) y cámara hacia el centro, en (3, 0).
    expect(acortarPorPared(10, 0, 3, 0, 11.7)).toBe(1);
  });

  it('si la cámara se saldría por la pared, se acerca hasta ella', () => {
    // Escalador en (10, 0) y cámara detrás, en (17, 0): la pared está en x = 11,7.
    const t = acortarPorPared(10, 0, 17, 0, 11.7);
    expect(t).toBeCloseTo(1.7 / 7, 9);
  });

  it('en diagonal también para justo en la pared', () => {
    const t = acortarPorPared(8, 0, 8, 10, 11.7);
    const z = 10 * t;
    expect(Math.hypot(8, z)).toBeCloseTo(11.7, 9);
  });
});

// Gabi (4-dic): «giro, miro a un sitio, empiezo a correr y el personaje corre hacia donde estaba antes enfocado» (decisión 090).
describe('la cámara girada a mano se queda donde se deja', () => {
  const nueva = () => crearCamaraTerceraPersona(new THREE.PerspectiveCamera(), 0, 0.3);
  it('sin girarla, vuelve sola a su sitio (la pared, o lo que se le diga)', () => {
    const c = nueva();
    for (let i = 0; i < 600; i++) c.recolocar(0, 5, 1 / 60, 1);
    expect(c.giro).toBeCloseTo(1, 3);
  });
  it('girada a mano, no vuelve aunque pase el rato (adelante sigue siendo hacia donde se mira)', () => {
    const c = nueva();
    c.girar(2, 0);
    for (let i = 0; i < 600; i++) c.recolocar(0, 5, 1 / 60, 1);
    expect(c.giro).toBe(2);
    expect(c.girada).toBe(true);
  });
  it('con el paracaídas abierto sí vuelve detrás; y al colocarla en otro sitio vuelve a ir sola', () => {
    const c = nueva();
    c.girar(2, 0);
    for (let i = 0; i < 600; i++) c.recolocar(0, 5, 1 / 60, 1, undefined, true);
    expect(c.giro).toBeCloseTo(1, 3);
    c.girar(2, 0);
    c.colocar(0, 0.3);
    expect(c.girada).toBe(false);
    for (let i = 0; i < 600; i++) c.recolocar(0, 5, 1 / 60, 1);
    expect(c.giro).toBeCloseTo(1, 3);
  });
});
