import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config.ts';
import { crearEscalador, macizoEnElCentro, pasoEscalador } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { generarLadera } from '../reglas/ladera.ts';
import { crearMundo } from '../reglas/mundo.ts';
import { crearPantallas } from '../reglas/pantallas.ts';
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

/**
 * Y SI POR LO QUE SEA SE ACABA DENTRO, SE SALE EN UN PASO (decisión 126): la foto de Gabi en el Palau,
 * medio cuerpo dentro de un bloque. En cada saliente de cada pantalla (por `crearPantallas`: las nuevas
 * entran solas), el cuerpo metido a mano (los pies a un escalón, a 0,6 y a 1,2 m por debajo de la cara de arriba)
 * no sigue dentro tras un paso de la física, empujando hacia donde sea.
 */
describe('nunca dentro de algo macizo: se sale en un paso (decisión 126)', () => {
  const m = crearMundo(1);
  const pantallas = crearPantallas(m);
  it.each(pantallas.map((p, i) => [i + 1, ESCENARIOS[i] ?? p.lugar, i] as const))('pantalla %i (%s)', (_, __, i) => {
    let metidos = 0;
    const siguen: string[] = [];
    for (const a of pantallas[i]!.apoyos) {
      for (const bajo of [CONFIG.escalador.escalon, 0.6, 1.2]) {
        for (const giroCamara of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
          const e = crearEscalador(a.x, a.y - bajo, a.z);
          e.enSuelo = false;
          if (macizoEnElCentro(m.suelo, e.x, e.z, e.y) === null) continue;
          metidos++;
          pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara }, m.suelo, PASO, m.limite);
          if (macizoEnElCentro(m.suelo, e.x, e.z, e.y) !== null) siguen.push(`(${a.x.toFixed(2)}, ${(a.y - bajo).toFixed(2)}, ${a.z.toFixed(2)})`);
        }
      }
    }
    expect(metidos).toBeGreaterThan(0);
    expect(siguen).toEqual([]);
  });
});
