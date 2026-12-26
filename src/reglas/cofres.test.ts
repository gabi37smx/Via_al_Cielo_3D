import { describe, expect, it } from 'vitest';
import { crearEscalador, pasoEscalador } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { COFRE, cajasDeCofre } from './adornosCueva.ts';
import { crearAzar } from './azar.ts';
import { COFRES, cogerCofres, conCofres, generarCofres } from './cofres.ts';
import { crearMundo } from './mundo.ts';
import { sobreCaja } from './obstaculos.ts';
import { crearPantallas } from './pantallas.ts';
import { recorrerAndando } from './sello.ts';

const torres = [1, 4, 9, 42, 2026].map((s) => {
  const m = crearMundo(s);
  const pantallas = crearPantallas(m);
  const cofres = generarCofres(m, pantallas);
  return { s, m, pantallas, cofres, ...conCofres(m, cofres) };
});

describe('los cofres con monedas (decisión 142)', () => {
  it('uno o dos en cada pantalla, con 15-25 monedas y id único; la misma torre, los mismos', () => {
    for (const { m, pantallas, cofres } of torres) {
      for (const p of pantallas) {
        const n = cofres.filter((c) => c.pantalla === p.indice).length;
        expect(n, p.nombre).toBeGreaterThanOrEqual(1);
        expect(n, p.nombre).toBeLessThanOrEqual(2);
      }
      expect(new Set(cofres.map((c) => c.id)).size).toBe(cofres.length);
      for (const c of cofres) {
        expect(c.monedas).toBeGreaterThanOrEqual(COFRES.min);
        expect(c.monedas).toBeLessThanOrEqual(COFRES.max);
      }
      expect(generarCofres(m, pantallas)).toEqual(cofres);
    }
  });

  it('subiendo (nunca en la salida) y, salvo en la cueva, apartados de los salientes', () => {
    for (const { s, pantallas, cofres } of torres) {
      for (const c of cofres) {
        const p = pantallas[c.pantalla]!;
        expect(c.y, `${s}: ${p.nombre}`).toBeGreaterThan(p.base + COFRES.sobreLaSalida);
        if (c.pantalla === 0) continue;
        // El saliente por el que se llega y el que sigue.
        const vecinos = [p.apoyos.filter((a) => a.y < c.y - 0.8).at(-1), p.apoyos.find((a) => a.y > c.y + 0.8)];
        for (const a of vecinos) if (a) expect(Math.hypot(a.x - c.x, a.z - c.z), `${s}: ${p.nombre}`).toBeGreaterThanOrEqual(COFRES.apartado - 1);
      }
    }
  });

  it('se llega andando desde el descanso, y se pasa por delante', () => {
    for (const { s, pantallas, cofres, suelo, limite } of torres) {
      for (const c of cofres.filter((x) => x.pantalla > 0)) {
        const p = pantallas[c.pantalla]!;
        const desde = [...p.apoyos, p.puntoDeMeta].filter((a) => Math.abs(a.y - c.y) < 0.7);
        const x = c.x + Math.sin(c.giro) * 1.4;
        const z = c.z + Math.cos(c.giro) * 1.4;
        expect(desde.some((d) => recorrerAndando(d, d.y, suelo, limite, 20).llega(x, z)), `${s}: ${p.nombre}`).toBe(true);
      }
    }
  });

  it('andando hacia él se coge y se queda uno delante', () => {
    for (const { s, cofres, suelo, limite } of torres) {
      for (const c of cofres) {
        const e = crearEscalador(c.x + Math.sin(c.giro) * 1.3, c.y, c.z + Math.cos(c.giro) * 1.3);
        e.enSuelo = true;
        const cogidos = new Set<number>();
        let n = 0;
        for (let i = 0; i < 60; i++) {
          pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara: c.giro }, suelo, PASO, limite);
          n += cogerCofres(cofres, cogidos, e).length;
        }
        expect(n, `${s}: cofre ${c.id}`).toBe(1);
        expect(cajasDeCofre(c).some((k) => sobreCaja(k, e.x, e.z)), `${s}: cofre ${c.id}`).toBe(false);
      }
    }
  });

  it('jugando a lo loco encima y alrededor, nunca se queda uno dentro', () => {
    const azar = crearAzar(5);
    for (const { s, cofres, suelo, limite } of torres.slice(0, 2)) {
      for (const c of cofres) {
        const e = crearEscalador(c.x + Math.sin(c.giro) * 1.3, c.y, c.z + Math.cos(c.giro) * 1.3);
        e.enSuelo = true;
        let seguidos = 0;
        let o = { moverX: 0, moverY: 0, saltar: false, giroCamara: 0 };
        for (let i = 0; i < 600; i++) {
          // Casi siempre, hacia el cofre.
          if (i % 12 === 0) o = { moverX: azar() - 0.5, moverY: 1, saltar: azar() < 0.4, giroCamara: Math.atan2(e.x - c.x, e.z - c.z) };
          pasoEscalador(e, o, suelo, PASO, limite);
          o = { ...o, saltar: false };
          // Cayendo muy deprisa por el borde entra un paso, y al siguiente está fuera (decisión 126).
          const dentro = cajasDeCofre(c).some((k) => sobreCaja(k, e.x, e.z, -0.02) && e.y < k.y1 - 0.05 && e.y > k.y0! - 0.05);
          seguidos = dentro ? seguidos + 1 : 0;
          expect(seguidos, `${s}: cofre ${c.id}`).toBeLessThanOrEqual(1);
        }
      }
    }
    // Con 20 pantallas son muchos cofres: con todas las pruebas a la vez pasa de los 30 s.
  }, 90_000);

  it('uno cogido no se vuelve a coger, ni desde otro piso', () => {
    const c = torres[0]!.cofres[0]!;
    const cogidos = new Set<number>();
    expect(cogerCofres([c], cogidos, { x: c.x, y: c.y + 3, z: c.z })).toEqual([]);
    expect(cogerCofres([c], cogidos, { x: c.x + 1, y: c.y, z: c.z })).toEqual([c]);
    expect(cogerCofres([c], cogidos, { x: c.x + 1, y: c.y, z: c.z })).toEqual([]);
    expect(COFRE.tapa.alto).toBeGreaterThan(COFRE.alto);
  });
});
