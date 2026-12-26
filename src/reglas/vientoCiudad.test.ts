import { describe, expect, it } from 'vitest';
import { crearDureza, vientoDe } from './dureza.ts';
import { INDICE_INDIA, PARADAS_INDIA, SUELO_INDIA, aMundoIndia } from './india.ts';
import { INDICE_MEXICO, PARADAS_MEXICO } from './mexico.ts';
import { INDICE_CHINA, PARADAS_CHINA } from './china.ts';
import { crearMundo } from './mundo.ts';
import { FUERZA_VIENTO, VIENTO, empiezaRacha, empujeEn, rachaEn, tramoViento, vientoDonde } from './vientoCiudad.ts';

const PASO = 1 / 60;
const SEMILLAS = [1, 2, 3, 7, 42, 777, 2026];

describe('el viento de las ciudades (decisión 152)', () => {
  it('sopla desde la India: en un trozo del medio, entre dos terrazas; antes, en ninguna', () => {
    expect(tramoViento(1, INDICE_CHINA, PARADAS_CHINA)).toBeNull();
    for (const s of SEMILLAS) {
      const t = tramoViento(s, INDICE_INDIA, PARADAS_INDIA)!;
      const k = PARADAS_INDIA.findIndex((p) => p > t.y1);
      expect([1, 2]).toContain(k);
      expect(t.y0).toBeGreaterThan(PARADAS_INDIA[k - 1]!);
      expect(tramoViento(s, INDICE_INDIA, PARADAS_INDIA)).toEqual(t);
    }
  });

  it('nunca dos peligros a la vez: ni la cobra, ni un bloque que se cae, ni un pavo real en su tramo', () => {
    for (const s of SEMILLAS) {
      const m = crearMundo(s);
      const v = m.hawa.viento!;
      expect(m.dificil.vientos).toEqual([v, m.kukulcan.viento]);
      const g = m.dificil.grandes.find((x) => x.indice === INDICE_INDIA)!;
      expect(g.y1 <= v.y0 || g.y0 >= v.y1, `semilla ${s}`).toBe(true);
      expect(m.dificil.bloques.some((b) => b.indice === INDICE_INDIA && b.y > v.y0 && b.y < v.y1)).toBe(false);
      expect(m.hawa.repisas.some((r) => r.y > v.y0 - 1 && r.y < v.y1)).toBe(false);
    }
  });

  it('en México (decisión 153), algo más fuerte, y tampoco donde sale el alebrije ni donde se cae un bloque', () => {
    expect(FUERZA_VIENTO[INDICE_MEXICO]![0]).toBeGreaterThan(FUERZA_VIENTO[INDICE_INDIA]![0]);
    expect(FUERZA_VIENTO[INDICE_MEXICO]![1]).toBeGreaterThan(FUERZA_VIENTO[INDICE_INDIA]![1]);
    for (const s of SEMILLAS) {
      const m = crearMundo(s);
      const v = m.kukulcan.viento!;
      const k = PARADAS_MEXICO.findIndex((p) => p > v.y1);
      expect([1, 2]).toContain(k);
      const g = m.dificil.grandes.find((x) => x.indice === INDICE_MEXICO)!;
      expect(g.y1 <= v.y0 || g.y0 >= v.y1, `semilla ${s}`).toBe(true);
      expect(m.dificil.bloques.some((b) => b.indice === INDICE_MEXICO && b.y > v.y0 && b.y < v.y1)).toBe(false);
    }
  });

  it('cada racha avisa un segundo entero sin empujar, sopla de lado sin pasar de su fuerza y deja un rato de calma', () => {
    const t = tramoViento(7, INDICE_INDIA, PARADAS_INDIA)!;
    const [min, max] = FUERZA_VIENTO[INDICE_INDIA]!;
    const sentidos = new Set<number>();
    for (let k = 0; k < 30; k++) {
      let mayor = 0;
      let calma = 0;
      for (let i = 0; i < VIENTO.ciclo * 60; i++) {
        const s = i * PASO;
        const r = rachaEn(t, k * VIENTO.ciclo + s + 1e-6);
        if (s < VIENTO.aviso - 0.01) expect(r).toMatchObject({ fase: 'avisa', empuje: 0 });
        if (r.fase === 'calma') calma += PASO;
        if (r.fase !== 'sopla') expect(r.empuje).toBe(0);
        mayor = Math.max(mayor, r.empuje);
        sentidos.add(r.sentido);
      }
      expect(mayor).toBeGreaterThanOrEqual(min - 1e-9);
      expect(mayor).toBeLessThanOrEqual(max + 1e-9);
      expect(calma).toBeGreaterThan(1.8);
    }
    expect(sentidos).toEqual(new Set([1, -1]));
  });

  it('empuja a lo largo de la fachada (nunca hacia fuera), solo en su tramo y en su ciudad', () => {
    const m = crearMundo(1);
    const d = crearDureza(m);
    const v = m.hawa.viento!;
    const w = aMundoIndia(0, -40);
    const dentro = { x: w.x, y: (v.y0 + v.y1) / 2, z: w.z };
    let algo = 0;
    for (let s = 0; s < 40; s += 0.1) {
      const e = vientoDe(d, dentro, s);
      expect(e.z).toBe(0);
      algo = Math.max(algo, Math.abs(e.x));
      expect(vientoDe(d, { ...dentro, y: SUELO_INDIA + 1 }, s).x).toBe(0);
      expect(empujeEn(m.dificil.vientos, INDICE_CHINA, dentro.y, s).x).toBe(0);
    }
    expect(algo).toBeGreaterThan(2.9);
    expect(vientoDonde(m.dificil.vientos, INDICE_INDIA, v.y1 + 1)).toBeNull();
  });

  it('el sonido del aviso, una vez por racha', () => {
    let veces = 0;
    for (let i = 1; i <= 60 * 27; i++) if (empiezaRacha(i * PASO, PASO)) veces++;
    expect(veces).toBeGreaterThanOrEqual(4);
    expect(veces).toBeLessThanOrEqual(5);
  });
});
