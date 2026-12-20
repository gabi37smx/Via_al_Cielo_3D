import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config.ts';
import { ACECHO } from './acecho.ts';
import { CANGUROS, canguroCerca, generarCanguros, golpeaCanguro, maneraCanguro, posicionCanguro } from './canguros.ts';
import { crearMundo } from './mundo.ts';
import { crearPartida, pasoPartida } from './partida.ts';
import { MIRADORES_SIDNEY, SALA_GRANDE, SUELO_SIDNEY, aLocalSidney, aMundoSidney, generarOpera } from './sidney.ts';

describe('los canguros de Sídney (decisión 140)', () => {
  const t = generarOpera(7);
  const canguros = generarCanguros(7, t);
  const C = CANGUROS;
  const ciclo = C.salto.vuelo + C.salto.pausa;

  it('saltan por el muelle y uno por cada mirador, en todas las semillas; quitan 20 (como en el 2D)', () => {
    expect(C.danio).toBe(20);
    for (let s = 1; s <= 10; s++) {
      const lista = generarCanguros(s, generarOpera(s));
      expect(lista.filter((c) => c.y === SUELO_SIDNEY).length, `semilla ${s}`).toBe(C.enElMuelle);
      for (const m of MIRADORES_SIDNEY) expect(lista.filter((c) => c.y === m.y).length, `semilla ${s}`).toBe(1);
      expect(new Set(lista.map((c) => c.id)).size).toBe(lista.length);
    }
    expect(generarCanguros(7, t)).toEqual(canguros);
  });

  it('van a saltos: en el aire avanzan; en la pausa, quietos en el suelo, y siempre sobre lo que se pisa', () => {
    const m = crearMundo(7);
    for (const c of canguros) {
      let alto = 0;
      let quieto = 0;
      let antes = posicionCanguro(c, 0);
      for (let i = 1; i < 60 * 40; i++) {
        const p = posicionCanguro(c, i / 60);
        const d = Math.hypot(p.x - antes.x, p.z - antes.z);
        // Ni tirones ni teletransportes: lo más deprisa, un brinco de largo en lo que dura el vuelo (con su ajuste a la recta).
        expect(d).toBeLessThan(((C.salto.largo * 1.5) / C.salto.vuelo) / 60 + 1e-6);
        if (p.brinco < 0 && antes.brinco < 0) {
          expect(d).toBeCloseTo(0, 9);
          expect(p.salto).toBe(0);
          quieto++;
        }
        alto = Math.max(alto, p.salto);
        if (i % 20 === 0) expect(m.suelo(p.x, p.z, c.y + 0.01)).toBeCloseTo(c.y, 6);
        if (c.y === SUELO_SIDNEY && i % 20 === 0) expect(aLocalSidney(p.x, p.z).z).toBeLessThan(SALA_GRANDE.velas[0]!.z - 5);
        antes = p;
      }
      expect(alto).toBeCloseTo(C.salto.alto, 1);
      expect(quieto / (60 * 40)).toBeGreaterThan(0.4);
    }
  });

  it('en cada punta se dan la vuelta en la pausa, sin girar de golpe', () => {
    const c = canguros[0]!;
    for (let i = 1; i < 60 * 60; i++) {
      const g = posicionCanguro(c, i / 60).rumbo - posicionCanguro(c, (i - 1) / 60).rumbo;
      expect(Math.abs(Math.atan2(Math.sin(g), Math.cos(g)))).toBeLessThan(0.15);
    }
  });

  it('hay que pillarles el ritmo: en lo alto del brinco no se pasa por debajo; agazapados, de un salto se pasa por encima', () => {
    const c = canguros.find((q) => q.y !== SUELO_SIDNEY)!;
    const n = Math.max(Math.round(Math.hypot(c.hasta.x - c.desde.x, c.hasta.z - c.desde.z) / C.salto.largo), 1);
    const inicio = (1 - c.fase) * 2 * n * ciclo; // aquí empieza la ida
    const arriba = inicio + C.salto.vuelo / 2;
    const agachado = inicio + C.salto.vuelo + 0.2;
    const p = posicionCanguro(c, arriba);
    expect(p.salto).toBeCloseTo(C.salto.alto, 6);
    expect(golpeaCanguro(canguros, arriba, p.x, c.y, p.z)).toBe(true);
    expect(golpeaCanguro(canguros, arriba, p.x, c.y + 2.2, p.z)).toBe(true);
    const q = posicionCanguro(c, agachado);
    expect(q.brinco).toBe(-1);
    expect(golpeaCanguro(canguros, agachado, q.x, c.y, q.z)).toBe(true);
    expect(golpeaCanguro(canguros, agachado, q.x, c.y + 2.2, q.z)).toBe(false);
    // El salto normal del escalador llega de sobra.
    expect(CONFIG.escalador.alturaSalto).toBeGreaterThan(C.alto);
  });

  it('en el mirador se puede pasar sin que te toquen: por el borde y pegado a la vela', () => {
    for (const c of canguros.filter((q) => q.y !== SUELO_SIDNEY)) {
      const m = MIRADORES_SIDNEY.find((q) => q.y === c.y)!;
      for (let s = 0; s < 40; s += 0.1) {
        const p = posicionCanguro(c, s);
        const x = aLocalSidney(p.x, p.z).x;
        for (const z of [m.rect.z0 + 0.4, m.rect.z1 - 0.4]) {
          const w = aMundoSidney(x, z);
          expect(golpeaCanguro([c], s, w.x, c.y, w.z), `a ${c.y} m, z ${z.toFixed(1)}`).toBe(false);
        }
      }
    }
  });

  it('cuando te ven, solo avanzan a por ti en el aire; golpean una vez y se les oye cerca', () => {
    const c = canguros[0]!;
    for (let s = 0; s < 10; s += 0.05) {
      const p = posicionCanguro(c, s);
      expect(maneraCanguro(p).rapidez).toBe(p.brinco < 0 ? 0 : ACECHO.canguro.rapidez);
    }
    const p = posicionCanguro(c, 3);
    expect(canguroCerca(canguros, 3, p.x + 4, c.y, p.z, 6)).toBe(true);
    const partida = crearPartida();
    partida.tiempo = 3;
    const jugadas = pasoPartida(partida, { x: p.x, y: c.y, z: p.z, aterrizaje: 0 }, { fragmentos: [], murcielagos: [], canguros }, 0);
    expect(jugadas).toContainEqual({ tipo: 'golpe', danio: 20, animal: 'canguro' });
    expect(partida.vida).toBe(80);
    expect(pasoPartida(partida, { x: p.x, y: c.y, z: p.z, aterrizaje: 0 }, { fragmentos: [], murcielagos: [], canguros }, 1 / 60)).toEqual([]);
  });
});
