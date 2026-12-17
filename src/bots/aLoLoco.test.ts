import { describe, expect, it } from 'vitest';
import { generarLadera } from '../reglas/ladera.ts';
import { ESCENARIOS } from '../reglas/torre.ts';
import { crearVigilante, type Incidencia, type Vigilante } from './lobo.ts';
import { jugarALoLoco } from './simulacion.ts';

/**
 * NADA SE ATRAVIESA, EN TODAS LAS PANTALLAS (decisión 126). Una regla de diseño, como las de
 * techos.test.ts: va por `ESCENARIOS`, así que una pantalla nueva entra sola. El lobo juega a lo
 * loco desde cada saliente (teclas al azar, como una persona) y no puede acabar con el centro
 * del cuerpo dentro de un bloque ni atravesar el suelo. `npm run lobo` lo hace con más partidas.
 */
describe('a lo loco, nada se atraviesa (decisión 126)', () => {
  const ladera = generarLadera(1);
  it.each(ESCENARIOS.map((nombre, i) => [i + 1, nombre, i] as const))('pantalla %i (%s)', (_, __, pantalla) => {
    const fallos: Incidencia[] = [];
    let enCurso = -1;
    let v: Vigilante | null = null;
    const recoger = () => fallos.push(...(v?.incidencias() ?? []).filter((i) => i.tipo === 'atravesado' || i.tipo === 'caida'));
    const partidas = jugarALoLoco(1, pantalla, 1, (e, t, sitio, partida) => {
      if (partida !== enCurso) {
        recoger();
        enCurso = partida;
        v = crearVigilante({ ...sitio, ladera, sinAtascos: true });
      }
      v!.mirar(e, t);
    });
    recoger();
    expect(partidas).toBeGreaterThan(20);
    expect(fallos.map((f) => `${f.tipo} en (${f.x.toFixed(2)}, ${f.y.toFixed(2)}, ${f.z.toFixed(2)})`)).toEqual([]);
  }, 120_000);
});
