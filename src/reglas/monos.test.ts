import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config.ts';
import { ACECHO } from './acecho.ts';
import { BALCONES_MARRAKECH, KOUTOUBIA, SUELO_MARRAKECH, aLocalMarrakech, aMundoMarrakech, generarKoutoubia } from './marrakech.ts';
import { MONOS, generarMonos, golpeaMono, maneraMono, monoCerca, posicionMono } from './monos.ts';
import { crearMundo } from './mundo.ts';
import { crearPartida, pasoPartida } from './partida.ts';

describe('los monos de Marrakech (decisión 144)', () => {
  const t = generarKoutoubia(7);
  const monos = generarMonos(7, t);
  const M = MONOS;

  it('van por la plaza y uno por cada balcón, en todas las semillas; quitan 15 (como en el 2D)', () => {
    expect(M.danio).toBe(15);
    for (let s = 1; s <= 10; s++) {
      const lista = generarMonos(s, generarKoutoubia(s));
      expect(lista.filter((c) => c.y === SUELO_MARRAKECH).length, `semilla ${s}`).toBe(M.enLaPlaza);
      for (const b of BALCONES_MARRAKECH) expect(lista.filter((c) => c.y === b.y).length, `semilla ${s}`).toBe(1);
      expect(new Set(lista.map((c) => c.id)).size).toBe(lista.length);
    }
    expect(generarMonos(7, t)).toEqual(monos);
  });

  it('van a carreritas: un tirón, sentado un momento y otro tirón; siempre sobre lo que se pisa', () => {
    const m = crearMundo(7);
    for (const c of monos) {
      let quieto = 0;
      let antes = posicionMono(c, 0);
      for (let i = 1; i < 60 * 40; i++) {
        const p = posicionMono(c, i / 60);
        const d = Math.hypot(p.x - antes.x, p.z - antes.z);
        // Ni teletransportes ni más deprisa que el escalador corriendo.
        expect(d * 60).toBeLessThan(CONFIG.escalador.velocidadCorrerSolo);
        if (p.carrera < 0 && antes.carrera < 0) {
          expect(d).toBeCloseTo(0, 9);
          quieto++;
        }
        if (i % 20 === 0) expect(m.suelo(p.x, p.z, c.y + 0.01)).toBeCloseTo(c.y, 6);
        if (c.y === SUELO_MARRAKECH && i % 20 === 0) expect(aLocalMarrakech(p.x, p.z).z).toBeLessThan(-KOUTOUBIA.medio - 5);
        antes = p;
      }
      expect(quieto / (60 * 40)).toBeGreaterThan(0.35);
    }
  });

  it('en cada punta se dan la vuelta sentados, sin girar de golpe', () => {
    const c = monos[0]!;
    for (let i = 1; i < 60 * 60; i++) {
      const g = posicionMono(c, i / 60).rumbo - posicionMono(c, (i - 1) / 60).rumbo;
      expect(Math.abs(Math.atan2(Math.sin(g), Math.cos(g)))).toBeLessThan(0.15);
    }
  });

  it('saltando se les pasa por encima; en el balcón, también por el borde y pegado a la pared', () => {
    expect(CONFIG.escalador.alturaSalto).toBeGreaterThan(M.alto);
    for (const c of monos.filter((q) => q.y !== SUELO_MARRAKECH)) {
      const b = BALCONES_MARRAKECH.find((q) => q.y === c.y)!;
      for (let s = 0; s < 40; s += 0.1) {
        const p = posicionMono(c, s);
        expect(golpeaMono([c], s, p.x, c.y, p.z)).toBe(true);
        expect(golpeaMono([c], s, p.x, c.y + 1.1, p.z)).toBe(false);
        const x = aLocalMarrakech(p.x, p.z).x;
        for (const z of [b.rect.z0 + 0.4, b.rect.z1 - 0.4]) {
          const w = aMundoMarrakech(x, z);
          expect(golpeaMono([c], s, w.x, c.y, w.z), `a ${c.y} m, z ${z.toFixed(1)}`).toBe(false);
        }
      }
    }
  });

  it('cuando te ven, vienen a por ti corriendo (y sentados, no); golpean una vez y se les oye cerca', () => {
    const c = monos[0]!;
    for (let s = 0; s < 10; s += 0.05) {
      const p = posicionMono(c, s);
      expect(maneraMono(p).rapidez).toBe(p.carrera < 0 ? 0 : ACECHO.mono.rapidez);
    }
    // Más rápidos que los demás, pero se les deja atrás corriendo.
    expect(ACECHO.mono.rapidez).toBeGreaterThan(ACECHO.canguro.rapidez);
    expect(ACECHO.mono.rapidez).toBeLessThan(CONFIG.escalador.velocidadCorrerSolo);
    const p = posicionMono(c, 3);
    expect(monoCerca(monos, 3, p.x + 4, c.y, p.z, 6)).toBe(true);
    const partida = crearPartida();
    partida.tiempo = 3;
    const jugadas = pasoPartida(partida, { x: p.x, y: c.y, z: p.z, aterrizaje: 0 }, { fragmentos: [], murcielagos: [], monos }, 0);
    expect(jugadas).toContainEqual({ tipo: 'golpe', danio: 15, animal: 'mono' });
    expect(partida.vida).toBe(85);
    expect(pasoPartida(partida, { x: p.x, y: c.y, z: p.z, aterrizaje: 0 }, { fragmentos: [], murcielagos: [], monos }, 1 / 60)).toEqual([]);
  });
});
