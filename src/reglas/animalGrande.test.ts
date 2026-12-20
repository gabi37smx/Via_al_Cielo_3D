import { describe, expect, it } from 'vitest';
import { crearCerebro } from '../bots/cerebro.ts';
import { crearAzar } from './azar.ts';
import { GRANDE, GRANDES, crearEstadoGrande, pasoGrande, tramoGrande, ventajaGrande, type Presa, type TramoGrande } from './animalGrande.ts';
import { crearCorredor, pasoCorredor } from './carrera.ts';
import { crearDureza } from './dureza.ts';
import { crearMundo } from './mundo.ts';
import { crearPantallas } from './pantallas.ts';

const PASO = 1 / 60;
const tramo: TramoGrande = { indice: 9, especie: 'halconGigante', rapidez: 1.5, y0: 100, y1: 122 };
const presa = (y: number, mas: Partial<Presa> = {}): Presa => ({ x: 0, y, z: 0, enSuelo: true, protegido: false, ...mas });

describe('dónde sale', () => {
  it('un tramo corto antes de una parada, ni la primera ni la de arriba; el mismo para toda la sala', () => {
    const paradas = [38, 76, 114, 150];
    for (let s = 1; s < 30; s++) {
      const t = tramoGrande(s, 9, paradas)!;
      expect([76, 114]).toContain(t.y1);
      expect(t.y1 - t.y0).toBe(GRANDE.tramo);
      expect(tramoGrande(s, 9, paradas)).toEqual(t);
    }
    expect(tramoGrande(1, 8, paradas)).toBeNull();
  });

  it('uno distinto en cada pantalla, y cada uno más rápido', () => {
    const todos = [9, 10, 11, 12].map((i) => GRANDES[i]!);
    expect(new Set(todos.map((g) => g.especie)).size).toBe(4);
    for (let i = 1; i < 4; i++) expect(todos[i]!.rapidez).toBeGreaterThan(todos[i - 1]!.rapidez);
  });
});

describe('la persecución', () => {
  /** Sube `porSegundo` m/s de 2 en 2 m desde `y0`, y cuenta lo que pasa. */
  function subir(porSegundo: number, segundos = 60) {
    const g = crearEstadoGrande([tramo]);
    const pasa: string[] = [];
    for (let t = 0; t < segundos; t += PASO) {
      const r = pasoGrande(g, presa(100 + Math.floor((porSegundo * t) / 2) * 2), 9, PASO);
      for (const k of ['aparece', 'persigue', 'golpea', 'aSalvo', 'tePierde'] as const) if (r[k]) pasa.push(k);
    }
    return pasa;
  }

  it('avisa, persigue y alcanza a quien se para; una sola vez', () => {
    expect(subir(0)).toEqual(['aparece', 'persigue', 'golpea']);
  });

  it('quien sube deprisa llega a la parada, a salvo, y ya no vuelve', () => {
    expect(subir(2.2)).toEqual(['aparece', 'persigue', 'aSalvo']);
  });

  it('durante el aviso no golpea, aunque esté al lado', () => {
    const g = crearEstadoGrande([tramo]);
    for (let t = 0; t < GRANDE.aviso - 0.1; t += PASO) expect(pasoGrande(g, presa(101), 9, PASO).golpea).toBe(false);
  });

  it('si te caes muy abajo te pierde, y al volver a subir sale otra vez', () => {
    const g = crearEstadoGrande([tramo]);
    for (let t = 0; t < 1; t += PASO) pasoGrande(g, presa(101), 9, PASO);
    expect(pasoGrande(g, presa(80), 9, PASO).tePierde).toBe(true);
    for (let t = 0; t < GRANDE.espera + 1; t += PASO) pasoGrande(g, presa(80), 9, PASO);
    expect(pasoGrande(g, presa(101), 9, PASO).aparece).toBe(true);
  });

  it('a quien está protegido de otro golpe no le quita vida hasta que se le pasa', () => {
    const g = crearEstadoGrande([tramo]);
    for (let t = 0; t < 10; t += PASO) expect(pasoGrande(g, presa(101, { protegido: true }), 9, PASO).golpea).toBe(false);
    expect(pasoGrande(g, presa(101), 9, PASO).golpea).toBe(true);
  });

  it('la ventaja cuenta los metros por el rastro', () => {
    const g = crearEstadoGrande([tramo]);
    expect(ventajaGrande(g, presa(100))).toBeNull();
    for (let t = 0; t < GRANDE.aviso + 0.1; t += PASO) pasoGrande(g, presa(100 + Math.min(Math.floor(t), 2) * 2), 9, PASO);
    const v = ventajaGrande(g, presa(104))!;
    expect(v).toBeGreaterThan(GRANDE.ventaja + 3.5);
    expect(v).toBeLessThan(GRANDE.ventaja + 4.1);
  });
});

describe('en las pantallas de verdad', () => {
  /** Sube la pantalla con un cerebro que se para hasta `pausaMax` s en cada saliente. */
  function jugar(semilla: number, indice: number, pausaMax: number) {
    const m = crearMundo(semilla);
    const p = crearPantallas(m)[indice]!;
    const c = crearCorredor(p, 0);
    const d = crearDureza(m);
    const cerebro = crearCerebro((e, a) => p.objetivo(e, a), { pausaMax, azar: crearAzar(semilla * 31 + indice) });
    const r = { aparece: 0, quita: 0, llego: false };
    for (let t = 0; t < 400 && !r.llego; t += PASO) {
      const antes = c.partida.vida;
      const s = pasoCorredor(c, cerebro.pensar(c.escalador, PASO, d.suelo, m.limite), p, d.suelo, m.peligros, t, PASO, { limite: m.limite, dureza: d });
      if (s.grande?.aparece) r.aparece++;
      if (s.grande?.golpea) r.quita += antes - c.partida.vida;
      r.llego = s.llego;
    }
    return r;
  }

  it('sale una vez en cada una, y quien sube sin pararse se escapa', () => {
    for (const i of [9, 10, 11, 12]) expect(jugar(3, i, 0.5)).toEqual({ aparece: 1, quita: 0, llego: true });
  });

  it('a quien se entretiene le quita la mitad de la vida', () => {
    expect(jugar(1, 12, 4).quita).toBe(50);
  });
});
