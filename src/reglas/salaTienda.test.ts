import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config.ts';
import { crearEscalador, pasoEscalador } from '../jugador/control.ts';
import { CATALOGO, aLaVista } from '../nucleo/tienda.ts';
import { ANDABLE, ENTRADA, SALA, acortarEnSala, enElMostrador, enLaPuerta, expositorCerca, expositores, limiteSala, sueloSala } from './salaTienda.ts';

describe('la tienda como una pantalla (decisión 115)', () => {
  const lista = expositores();

  it('todo lo que se vende está expuesto, una vez, dentro de la sala y sin pisarse', () => {
    expect(lista.map((e) => e.articulo.id).sort()).toEqual(CATALOGO.map((a) => a.id).sort());
    for (const e of lista) {
      expect(e.x > SALA.x0 && e.x < SALA.x1 && e.z > SALA.z0 && e.z < SALA.z1, e.articulo.id).toBe(true);
      // Fuera de donde se anda (en su expositor, pegado a la pared).
      expect(e.x < ANDABLE.x0 || e.x > ANDABLE.x1 || e.z < ANDABLE.z0 || e.z > ANDABLE.z1, `${e.articulo.id}: en la pared`).toBe(true);
      for (const o of lista) if (o !== e) expect(Math.hypot(o.x - e.x, o.z - e.z), `${e.articulo.id} y ${o.articulo.id}`).toBeGreaterThan(0.7);
    }
  });

  it('fuera de las fechas de los eventos, las filas no dejan huecos (decisión 138)', () => {
    const menos = expositores(aLaVista([], new Date('2027-02-10T12:00')));
    expect(menos.length).toBeLessThan(lista.length);
    // Cada cosa está en el mismo sitio que con todo: lo de los eventos va al final de su fila.
    for (const e of menos) expect(lista).toContainEqual(e);
  });

  it('a cada cosa se llega: hay un sitio donde se anda desde el que es la más cercana', () => {
    for (const e of lista) {
      // Lo más cerca que se puede estar: delante de ella, en el borde de lo andable.
      const x = Math.min(Math.max(e.x, ANDABLE.x0), ANDABLE.x1);
      const z = Math.min(Math.max(e.z, ANDABLE.z0), ANDABLE.z1);
      expect(expositorCerca(lista, x, z)?.articulo.id, e.articulo.id).toBe(e.articulo.id);
    }
    // En medio de la sala no hay nada cerca.
    expect(expositorCerca(lista, 0, 0)).toBeNull();
  });

  it('se entra delante de la puerta; ahí se puede salir; la tendera habla en el mostrador', () => {
    expect(enLaPuerta(ENTRADA.x, ENTRADA.z)).toBe(false);
    expect(enLaPuerta(0, ANDABLE.z0)).toBe(true);
    expect(enLaPuerta(4, ANDABLE.z0)).toBe(false);
    expect(enElMostrador(0, ANDABLE.z1)).toBe(true);
    expect(enElMostrador(0, 0)).toBe(false);
  });

  it('andando y corriendo en todas direcciones no se sale de la sala ni se mete en los expositores', () => {
    const r = CONFIG.escalador.radio;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const e = crearEscalador(ENTRADA.x, 0, ENTRADA.z + 4);
      e.enSuelo = true;
      for (let k = 0; k < 60 * 4; k++) {
        pasoEscalador(e, { moverX: 0, moverY: 1, saltar: k % 40 === 0, giroCamara: a, correrSolo: true }, sueloSala, 1 / 60, limiteSala);
        expect(e.x >= ANDABLE.x0 - 1e-9 && e.x <= ANDABLE.x1 + 1e-9 && e.z >= ANDABLE.z0 - 1e-9 && e.z <= ANDABLE.z1 + 1e-9, `${i}, ${k}`).toBe(true);
        expect(e.x - r).toBeGreaterThan(SALA.x0);
      }
    }
  });

  it('la cámara no se sale de la sala: se acerca', () => {
    expect(acortarEnSala({ x: 0, y: 1, z: 0 }, { x: 0, y: 2, z: -3 })).toBe(1);
    const f = acortarEnSala({ x: 0, y: 1, z: -4 }, { x: 0, y: 2, z: -10 });
    expect(-4 + (-10 + 4) * f).toBeGreaterThanOrEqual(SALA.z0);
    expect(f).toBeLessThan(1);
  });
});
