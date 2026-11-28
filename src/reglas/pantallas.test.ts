import { describe, expect, it } from 'vitest';
import { crearEscalador } from '../jugador/control.ts';
import { lugarEn } from './madrid.ts';
import { crearMundo } from './mundo.ts';
import { ESCENARIOS, METROS_POR_TRAMO } from './torre.ts';
import {
  PUNTOS_DE_CONTROL,
  alturasDeControl,
  apoyoDeControl,
  bloques,
  crearPantallas,
  debeRescatar,
  haLlegado,
  puntoDeControl,
  sitioDeReaparicion,
} from './pantallas.ts';

const SEMILLAS = [1, 7, 42];

describe('las pantallas de la carrera (decisión 048)', () => {
  it('van seguidas: cada una empieza donde acaba la anterior y sube 220 m', () => {
    for (const s of SEMILLAS) {
      const ps = crearPantallas(crearMundo(s));
      expect(ps.map((p) => p.nombre)).toEqual(ESCENARIOS.slice(0, ps.length));
      ps.forEach((p, i) => {
        expect(p.indice).toBe(i);
        expect(p.meta - p.base).toBeCloseTo(METROS_POR_TRAMO);
        if (i > 0) expect(p.base).toBe(ps[i - 1]!.meta);
      });
      expect(ps.map((p) => p.transicion)).toEqual(['ninguna', 'ninguna', 'avioneta', 'tren']);
    }
  });

  it('cada puesto sale de pie en el suelo de su pantalla, sin chocar con nada y separado de los demás', () => {
    for (const s of SEMILLAS) {
      const m = crearMundo(s);
      for (const p of crearPantallas(m)) {
        const salidas = [0, 1, 2, 3].map((puesto) => p.salida(puesto));
        for (const sal of salidas) {
          expect(m.suelo(sal.x, sal.z, sal.y + 0.05), `${p.nombre}`).toBeCloseTo(sal.y, 6);
          expect(m.limite({ x: sal.x, z: sal.z }, sal.y), `${p.nombre}`).toBeNull();
          expect(lugarEn(sal.x, sal.z)).toBe(p.lugar);
        }
        for (let i = 1; i < salidas.length; i++) expect(Math.hypot(salidas[i]!.x - salidas[i - 1]!.x, salidas[i]!.z - salidas[i - 1]!.z)).toBeGreaterThan(1);
      }
    }
  });

  it('en el punto de meta se está de pie y cuenta como llegada; en la salida, no', () => {
    for (const s of SEMILLAS) {
      const m = crearMundo(s);
      for (const p of crearPantallas(m)) {
        const pm = p.puntoDeMeta;
        expect(m.suelo(pm.x, pm.z, pm.y + 0.05), p.nombre).toBeCloseTo(p.meta, 6);
        const e = crearEscalador(pm.x, pm.y, pm.z);
        expect(haLlegado(p, e)).toBe(true);
        const sal = p.salida(0);
        expect(haLlegado(p, crearEscalador(sal.x, sal.y, sal.z))).toBe(false);
      }
    }
  });

  it('cuatro puntos de control por pantalla, cada 55 m, cada uno en un sitio donde se está de pie', () => {
    for (const s of SEMILLAS) {
      const m = crearMundo(s);
      for (const p of crearPantallas(m)) {
        const alturas = alturasDeControl(p);
        expect(alturas.map((h) => h - p.base)).toEqual([55, 110, 165]);
        for (const h of alturas) {
          const a = apoyoDeControl(p, h)!;
          expect(a, `${p.nombre} ${h}`).toBeDefined();
          expect(a.y).toBeLessThanOrEqual(h + 1e-9);
          expect(a.y).toBeGreaterThan(h - 8);
          expect(m.suelo(a.x, a.z, a.y + 0.01), `${p.nombre} ${h}`).toBeCloseTo(a.y, 6);
        }
      }
    }
  });

  it('el punto de control que cuenta y dónde se reaparece', () => {
    const p = crearPantallas(crearMundo(7))[2]!; // la ladera: de 440 a 660
    expect(puntoDeControl(p, 450)).toBe(440);
    expect(puntoDeControl(p, 495)).toBe(495);
    expect(puntoDeControl(p, 659)).toBe(605);
    // Si no llega ni a la base (venía de una etapa en la que no llegó): la base.
    expect(puntoDeControl(p, 300)).toBe(440);
    expect(sitioDeReaparicion(p, 450, 1)).toEqual({ x: p.salida(1).x, y: p.salida(1).y, z: p.salida(1).z });
    expect(sitioDeReaparicion(p, 560, 1).y).toBeLessThanOrEqual(550);
  });

  it('el rescate: cayendo y más de 20 m por debajo del último control pasado', () => {
    const p = crearPantallas(crearMundo(7))[0]!;
    const e = crearEscalador(0, 120, 0);
    e.enSuelo = false;
    e.vy = -10;
    e.y = 110 - PUNTOS_DE_CONTROL.rescateBajo + 0.5;
    expect(debeRescatar(p, e, 115)).toBe(false);
    e.y = 110 - PUNTOS_DE_CONTROL.rescateBajo - 0.5;
    expect(debeRescatar(p, e, 115)).toBe(true);
    // De pie, o subiendo, no.
    expect(debeRescatar(p, { ...e, vy: 3 }, 115)).toBe(false);
    expect(debeRescatar(p, { ...e, enSuelo: true }, 115)).toBe(false);
    // Sin haber pasado ningún control, no.
    expect(debeRescatar(p, { ...e, y: 10 }, 40)).toBe(false);
  });

  it('las pantallas van en bloques de 3', () => {
    expect(bloques(4)).toEqual([[0, 1, 2], [3]]);
    expect(bloques(6)).toEqual([[0, 1, 2], [3, 4, 5]]);
  });
});
