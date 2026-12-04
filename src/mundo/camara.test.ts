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

describe('con el paracaídas, si la cámara se metería en un edificio, sube (decisión 091)', () => {
  it('mira desde más arriba en vez de meterse', () => {
    const tres = new THREE.PerspectiveCamera();
    const c = crearCamaraTerceraPersona(tres, 0, 0.22);
    // Un «edificio» que tapa todo lo que queda a menos de 8 m por encima de la mira.
    const acortar = (m: THREE.Vector3Like, p: THREE.Vector3Like) => (p.y < m.y + 8 ? 0.3 : 1);
    c.seguir(0, 0, 0, 1 / 60, acortar, true);
    for (let i = 0; i < 240; i++) c.seguir(0, 0, 0, 1 / 60, acortar, true);
    expect(tres.position.y).toBeGreaterThan(8);
    // Y sin nada que tape, se queda a su altura de siempre.
    const libre = new THREE.PerspectiveCamera();
    const d = crearCamaraTerceraPersona(libre, 0, 0.22);
    for (let i = 0; i < 240; i++) d.seguir(0, 0, 0, 1 / 60, () => 1, true);
    expect(libre.position.y).toBeLessThan(8);
  });
});

describe('trepando, la cámara vuelve detrás y se aleja (decisión 102)', () => {
  it('girada a mano, en el suelo se queda; trepando vuelve sola detrás tras un rato sin tocarla', () => {
    const c = crearCamaraTerceraPersona(new THREE.PerspectiveCamera(), 0, 0.3);
    c.girar(2, 0);
    for (let i = 0; i < 600; i++) c.recolocar(0, 5, 1 / 60, 1); // en el suelo
    expect(c.giro).toBe(2);
    // Trepando: mientras se mueve el ratón, no la toca; al dejarlo, vuelve.
    for (let i = 0; i < 30; i++) {
      c.girar(0.001, 0);
      c.recolocar(0, 5, 1 / 60, 1, undefined, true);
    }
    expect(c.giro).toBeCloseTo(2.03, 3);
    for (let i = 0; i < 600; i++) c.recolocar(0, 5, 1 / 60, 1, undefined, true);
    expect(c.giro).toBeCloseTo(1, 3);
  });

  it('trepando se aleja un poco y mira más arriba: se ven los salientes de alrededor', () => {
    const suelo = new THREE.PerspectiveCamera();
    const trepa = new THREE.PerspectiveCamera();
    const a = crearCamaraTerceraPersona(suelo, 0, 0.3);
    const b = crearCamaraTerceraPersona(trepa, 0, 0.3);
    for (let i = 0; i < 600; i++) {
      a.seguir(0, 50, 0, 1 / 60, () => 1);
      b.seguir(0, 50, 0, 1 / 60, () => 1, false, true);
    }
    const lejosA = Math.hypot(suelo.position.x, suelo.position.z);
    const lejosB = Math.hypot(trepa.position.x, trepa.position.z);
    expect(lejosB).toBeGreaterThan(lejosA + 2);
    expect(trepa.position.y).toBeGreaterThan(suelo.position.y);
  });
});
