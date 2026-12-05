import { describe, expect, it } from 'vitest';
import { PATA_DELANTERA as DELANTERA, PATA_TRASERA as TRASERA, doblarPata, pasoDeLaPata, pataAndando, puntosPata } from './patasLobo.ts';

/** ¿A qué lado de la línea a → b (hacia abajo) queda q? (− = delante, en z). */
function lado(a: { y: number; z: number }, b: { y: number; z: number }, q: { y: number; z: number }) {
  return (b.y - a.y) * (q.z - a.z) - (b.z - a.z) * (q.y - a.y);
}

describe('las patas del lobo (decisión 116)', () => {
  it('de pie, las cuatro zarpas en el suelo (a 2-3 cm, lo que mide la zarpa) y bajo el lobo', () => {
    for (const p of [TRASERA, DELANTERA]) {
      const pie = puntosPata(p, p.dePie)[2];
      expect(pie.y).toBeGreaterThan(0.015);
      expect(pie.y).toBeLessThan(0.035);
      expect(Math.abs(pie.z - p.cadera.z)).toBeLessThan(0.06);
    }
  });

  it('la rodilla de atrás queda DELANTE de la línea cadera-corvejón y el codo de delante, DETRÁS (no como una persona)', () => {
    for (let u = 0; u < 1; u += 0.05) {
      for (const p of [TRASERA, DELANTERA]) {
        const [rodilla, corvejon] = puntosPata(p, pataAndando(p, u, 0.36, 0.09));
        const s = lado(p.cadera, corvejon, rodilla);
        if (p.delante) expect(s).toBeGreaterThan(0);
        else expect(s).toBeLessThan(0);
      }
    }
  });

  it('apoyada, la zarpa va pegada al suelo de delante hacia atrás; en el aire sube al menos 6 cm', () => {
    for (const p of [TRASERA, DELANTERA]) {
      const neutro = puntosPata(p, p.dePie)[2];
      let zAntes = Infinity;
      let alto = 0;
      for (let u = 0; u < 1; u += 0.02) {
        const pie = puntosPata(p, pataAndando(p, u, 0.36, 0.09))[2];
        if (u < 0.5) {
          expect(Math.abs(pie.y - neutro.y)).toBeLessThan(0.02);
          expect(pie.z).toBeLessThan(zAntes + 1e-9);
          zAntes = pie.z;
        } else alto = Math.max(alto, pie.y - neutro.y);
      }
      expect(alto).toBeGreaterThan(0.06);
    }
  });

  it('doblarPata llega a donde se le pide (si se puede) y sin zancada vuelve a como está de pie', () => {
    const pie = { y: 0.08, z: -0.3 };
    const rel = doblarPata(TRASERA, pie, 0.2);
    const llegada = puntosPata(TRASERA, rel)[2];
    expect(llegada.y).toBeCloseTo(pie.y, 5);
    expect(llegada.z).toBeCloseTo(pie.z, 5);
    for (const p of [TRASERA, DELANTERA]) {
      const quieto = pataAndando(p, 0.25, 0, 0);
      quieto.forEach((a, k) => expect(a).toBeCloseTo(p.dePie[k]!, 1));
    }
  });

  it('el paso: media vuelta apoyada (de +zancada/2 a −zancada/2) y media en el aire', () => {
    const n = { y: 0, z: 0 };
    expect(pasoDeLaPata(n, 0, 0.4, 0.1).pie.z).toBeCloseTo(0.2);
    expect(pasoDeLaPata(n, 0.49999, 0.4, 0.1).pie.z).toBeCloseTo(-0.2, 3);
    expect(pasoDeLaPata(n, 0.75, 0.4, 0.1).pie.y).toBeCloseTo(0.1);
    expect(pasoDeLaPata(n, 1.25, 0.4, 0.1).levanta).toBe(0);
  });
});
