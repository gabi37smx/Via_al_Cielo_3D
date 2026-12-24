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
const presa = (y: number, mas: Partial<Presa> = {}): Presa => ({ y, enSuelo: true, protegido: false, ...mas });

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
    const todos = [9, 10, 11, 12, 13, 14, 15].map((i) => GRANDES[i]!);
    expect(new Set(todos.map((g) => g.especie)).size).toBe(todos.length);
    for (let i = 1; i < todos.length; i++) expect(todos[i]!.rapidez).toBeGreaterThan(todos[i - 1]!.rapidez);
  });
});

describe('la persecución', () => {
  /** Sube `porSegundo` m/s de 2 en 2 m desde `y0`, y cuenta lo que pasa. */
  function subir(porSegundo: number, segundos = 60) {
    const g = crearEstadoGrande([tramo]);
    const pasa: string[] = [];
    let quita = 0;
    for (let t = 0; t < segundos; t += PASO) {
      const r = pasoGrande(g, presa(Math.min(100 + Math.floor((porSegundo * t) / 2) * 2, 122)), 9, PASO);
      for (const k of ['aparece', 'aSalvo', 'tePierde'] as const) if (r[k]) pasa.push(k);
      if (r.golpea) pasa.push('golpea');
      quita += r.golpea;
    }
    return { pasa, quita };
  }

  it('a quien se para le da, retrocede y vuelve a por él: no se va', () => {
    const { pasa, quita } = subir(0, 20);
    expect(pasa.slice(0, 3)).toEqual(['aparece', 'golpea', 'golpea']);
    expect(pasa).not.toContain('tePierde');
    expect(quita).toBe(GRANDE.danio + (pasa.length - 2) * GRANDE.danioOtra);
  });

  it('a quien sube deprisa no le alcanza, pero va detrás hasta la parada', () => {
    expect(subir(2).pasa).toEqual(['aparece', 'aSalvo']);
    const g = crearEstadoGrande([tramo]);
    for (let t = 0; t < 10; t += PASO) pasoGrande(g, presa(100 + Math.floor(t) * 2), 9, PASO);
    expect(g.fase).toBe('persigue');
    expect(ventajaGrande(g)!).toBeLessThanOrEqual(GRANDE.atras);
  });

  it('saltar arriba y abajo en el sitio no le aleja', () => {
    const g = crearEstadoGrande([tramo]);
    let golpes = 0;
    for (let t = 0; t < 12; t += PASO) if (pasoGrande(g, presa(101 + Math.abs(Math.sin(t * 3)) * 2, { enSuelo: Math.sin(t * 3) ** 2 < 0.001 }), 9, PASO).golpea) golpes++;
    expect(golpes).toBeGreaterThan(0);
  });

  it('durante el aviso no golpea', () => {
    const g = crearEstadoGrande([tramo]);
    for (let t = 0; t < GRANDE.aviso - 0.1; t += PASO) expect(pasoGrande(g, presa(101), 9, PASO).golpea).toBe(0);
  });

  it('si te caes muy abajo te pierde, y al volver a subir sale otra vez', () => {
    const g = crearEstadoGrande([tramo]);
    for (let t = 0; t < 1; t += PASO) pasoGrande(g, presa(101), 9, PASO);
    expect(pasoGrande(g, presa(80), 9, PASO).tePierde).toBe(true);
    for (let t = 0; t < GRANDE.espera + 1; t += PASO) pasoGrande(g, presa(80), 9, PASO);
    expect(pasoGrande(g, presa(101), 9, PASO).aparece).toBe(true);
  });

  it('si te quita toda la vida, no vuelve a salir al reaparecer', () => {
    const g = crearEstadoGrande([tramo]);
    for (let t = 0; t < 12; t += PASO) pasoGrande(g, presa(101), 9, PASO);
    for (let t = 0; t < 10; t += PASO) pasoGrande(g, null, 9, PASO);
    for (let t = 0; t < 5; t += PASO) expect(pasoGrande(g, presa(101), 9, PASO).aparece).toBe(false);
  });

  it('a quien está protegido de otro golpe no le quita vida hasta que se le pasa', () => {
    const g = crearEstadoGrande([tramo]);
    for (let t = 0; t < 10; t += PASO) expect(pasoGrande(g, presa(101, { protegido: true }), 9, PASO).golpea).toBe(0);
    expect(pasoGrande(g, presa(101), 9, PASO).golpea).toBe(GRANDE.danio);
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
    const r = { aparece: 0, quita: 0, llego: false, metros: 0 };
    let y0 = 0;
    for (let t = 0; t < 400 && !r.llego; t += PASO) {
      const antes = c.partida.vida;
      const s = pasoCorredor(c, cerebro.pensar(c.escalador, PASO, d.suelo, m.limite), p, d.suelo, m.peligros, t, PASO, { limite: m.limite, dureza: d });
      if (s.grande?.aparece) {
        r.aparece++;
        y0 = c.escalador.y;
      }
      if (s.grande?.aSalvo) r.metros = c.escalador.y - y0;
      if (s.grande?.golpea) r.quita += antes - c.partida.vida;
      r.llego = s.llego;
    }
    return r;
  }

  it('sale una vez en cada una, va detrás unos 30 o 40 m y quien sube sin pararse se escapa', { timeout: 90_000 }, () => {
    for (const i of [9, 10, 11, 12, 13, 14, 15]) {
      const r = jugar(3, i, 0.5);
      expect(r).toMatchObject({ aparece: 1, quita: 0, llego: true });
      expect(r.metros).toBeGreaterThan(28);
      expect(r.metros).toBeLessThan(40);
    }
  });

  it('a quien se entretiene le da más de una vez', () => {
    expect(jugar(1, 12, 4).quita).toBeGreaterThan(50);
  });
});
