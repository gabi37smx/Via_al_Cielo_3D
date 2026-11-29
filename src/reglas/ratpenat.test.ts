import { describe, expect, it } from 'vitest';
import { generarPalau, SUELO_PALAU, zCara, zInterior } from './palau.ts';
import { posicionMurcielago, rumboMurcielago, REGLAS } from './partida.ts';
import { RAT_PENAT, generarRatPenats } from './ratpenat.ts';
import { aLocalValencia } from './valencia.ts';

const SEMILLAS = [1, 7, 42, 777, 2026];

describe('los rat penats del Palau (decisión 054)', () => {
  it('son 16 (como en el 2D), repartidos a lo alto de la subida y quitan 10', () => {
    for (const semilla of SEMILLAS) {
      const p = generarPalau(semilla);
      const r = generarRatPenats(semilla, p);
      expect(r.length).toBe(RAT_PENAT.cantidad);
      const ys = r.map((m) => m.y).sort((a, b) => a - b);
      expect(ys[0]!).toBeLessThan(p.base + 50);
      expect(ys[ys.length - 1]!).toBeGreaterThan(p.rellano - 60);
      for (const m of r) expect(m.recta!.x1 - m.recta!.x0).toBeGreaterThanOrEqual(RAT_PENAT.recorridoMinimo);
    }
    expect(REGLAS.danioMurcielago).toBe(10);
  });

  it('en todo su vuelo no atraviesan ningún saliente ni se meten en la cáscara', () => {
    const fallos: string[] = [];
    for (const semilla of SEMILLAS) {
      const p = generarPalau(semilla);
      for (const m of generarRatPenats(semilla, p)) {
        const L = m.recta!.x1 - m.recta!.x0;
        // Una vuelta entera (ida y vuelta), a pasos de 1/30 s.
        for (let t = 0; t <= (2 * L) / m.velocidad + 0.1; t += 1 / 30) {
          const w = posicionMurcielago(m, t);
          const l = aLocalValencia(w.x, w.z);
          const r = RAT_PENAT.radio * 0.95;
          for (const s of p.salientes) {
            if (Math.abs(s.y - w.y) > 3) continue; // lejos en altura: ni se mira
            const dentro = zInterior(s);
            const toca =
              Math.abs(l.x - s.u) <= s.ancho / 2 + r && l.z <= dentro + r && l.z >= dentro - s.fondo - r && w.y + r >= s.y - s.grosor && w.y - r <= s.y;
            if (toca) fallos.push(`semilla ${semilla}, murciélago ${m.id}, t ${t.toFixed(2)}: saliente en ${s.y.toFixed(1)} m`);
          }
          if (l.z + r > -zCara(l.x, w.y - SUELO_PALAU) + 1e-6) fallos.push(`semilla ${semilla}, murciélago ${m.id}: en la cáscara`);
        }
      }
    }
    expect(fallos.slice(0, 5)).toEqual([]);
  });

  it('vuelan a la altura del cuerpo de quien está de pie en un saliente (por donde se pasa)', () => {
    const p = generarPalau(7);
    for (const m of generarRatPenats(7, p)) {
      const l = aLocalValencia((m.recta!.x0 + m.recta!.x1) / 2, m.recta!.z);
      // Hay un saliente justo debajo de su recorrido, a menos de 1,5 m.
      const debajo = p.salientes.some((s) => m.y - s.y > 0.5 && m.y - s.y < 1.5 && Math.abs(l.x - s.u) < 10);
      expect(debajo).toBe(true);
    }
  });

  it('van y vuelven de lado, mirando hacia donde van; la misma semilla, los mismos', () => {
    const p = generarPalau(7);
    const m = generarRatPenats(7, p)[0]!;
    const L = m.recta!.x1 - m.recta!.x0;
    for (let t = 0; t < 20; t += 0.1) {
      const x = posicionMurcielago(m, t).x;
      expect(x).toBeGreaterThanOrEqual(m.recta!.x0 - 1e-9);
      expect(x).toBeLessThanOrEqual(m.recta!.x1 + 1e-9);
      const despues = posicionMurcielago(m, t + 0.01).x;
      // Justo al dar la vuelta (en los extremos) no se mira.
      const enUnExtremo = Math.min(x - m.recta!.x0, m.recta!.x1 - x) < m.velocidad * 0.02;
      if (!enUnExtremo && Math.abs(despues - x) > 1e-6) expect(Math.sign(despues - x)).toBe(Math.sign(Math.sin(rumboMurcielago(m, t))));
    }
    expect(L).toBeGreaterThan(0);
    expect(generarRatPenats(7, p)).toEqual(generarRatPenats(7, p));
  });
});
