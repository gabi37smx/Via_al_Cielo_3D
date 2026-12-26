import { describe, expect, it } from 'vitest';
import { arcoLibre, crearPicado, enElArco, espantarBuhos, pasoPicado } from './buhos.ts';
import { MIRADOR, MIRADORES, PARADAS_INDIA, SUELO_INDIA, aLocalIndia, aMundoIndia, caraHawa, generarHawa, zCaraSalienteHawa, type HawaMahal } from './india.ts';
import { EN_LA_INDIA, PAVOS, aireDelHawa, generarPavos } from './pavos.ts';

const PASO = 1 / 60;
const pies = (t: HawaMahal) => t.salientes.map((s) => ({ ...aMundoIndia(s.u, zCaraSalienteHawa(s) - s.fondo / 2), y: s.y }));

describe('los pavos reales de la India (decisión 152)', () => {
  it('uno en cada repisa, fuera de la pared, repartidos y siempre los mismos; quitan 20', () => {
    expect(PAVOS.danio).toBe(20);
    for (const semilla of [1, 2, 7, 42, 777]) {
      const t = generarHawa(semilla);
      const pavos = generarPavos(t);
      expect(pavos.length, `semilla ${semilla}`).toBeGreaterThanOrEqual(6);
      for (const p of pavos) expect(aLocalIndia(p.x, p.z).z).toBeLessThan(caraHawa(p.y).z);
      expect(generarPavos(generarHawa(semilla))).toEqual(pavos);
    }
  });

  it('abre la cola un segundo antes de lanzarse; quieto, te da una vez; apartándote, no; y vuelve a su repisa', () => {
    const t = generarHawa(7);
    const pavos = generarPavos(t);
    const aire = aireDelHawa(t);
    let lanzados = 0;
    for (const j of pies(t)) {
      for (const aparta of [0, 2.6]) {
        const e = crearPicado();
        if (!pasoPicado(e, pavos, aire, j, PASO, EN_LA_INDIA).avisa) continue;
        let s = 0;
        while (e.fase === 'avisa') {
          pasoPicado(e, pavos, aire, j, PASO, EN_LA_INDIA);
          s += PASO;
        }
        if ((e.fase as string) !== 'pica') continue;
        expect(s).toBeGreaterThanOrEqual(1 - PASO * 1.5);
        lanzados++;
        while ((e.t * PAVOS.rapidez) / e.largo < PAVOS.sigue) pasoPicado(e, pavos, aire, j, PASO, EN_LA_INDIA);
        let golpes = 0;
        for (let i = 0; i < 900 && e.fase !== 'nada'; i++) if (pasoPicado(e, pavos, aire, { ...j, x: j.x + aparta }, PASO, EN_LA_INDIA).acierta) golpes++;
        expect(golpes).toBe(aparta ? 0 : 1);
        expect(e.fase).toBe('nada');
        const b = pavos.find((x) => e.descansan.has(x.id))!;
        expect(Math.hypot(e.x - b.x, e.y - b.y - PAVOS.alto, e.z - b.z)).toBeLessThan(1e-6);
      }
    }
    expect(lanzados).toBeGreaterThan(5);
  });

  it('por donde vuela no toca nada (decisión 086): ni la pared, ni un saliente, ni un mirador', () => {
    for (const semilla of [1, 7, 42]) {
      const t = generarHawa(semilla);
      const aire = aireDelHawa(t);
      let arcos = 0;
      for (const j of pies(t))
        for (const b of generarPavos(t)) {
          if (Math.hypot(b.x - j.x, b.y - j.y, b.z - j.z) > PAVOS.vista) continue;
          const arco = arcoLibre(b, j, aire, EN_LA_INDIA);
          if (!arco) continue;
          arcos++;
          for (let i = 8; i <= 60; i++) {
            const p = enElArco(arco.a, arco.b, arco.c, i / 60);
            const l = aLocalIndia(p.x, p.z);
            const h = p.y - SUELO_INDIA;
            expect(l.z).toBeLessThan(caraHawa(p.y).z);
            expect(t.salientes.some((s) => Math.abs(l.x - s.u) < s.ancho / 2 && p.y < s.y && p.y > s.y - s.grosor && l.z > zCaraSalienteHawa(s) - s.fondo), `semilla ${semilla}, a ${h.toFixed(1)} m`).toBe(false);
            expect(MIRADORES.some((m) => Math.abs(l.x - m.x) < MIRADOR.medio && h > m.h && h < m.h + MIRADOR.alto + MIRADOR.cupula && l.z > m.z - MIRADOR.sale)).toBe(false);
          }
        }
      expect(arcos).toBeGreaterThan(5);
    }
  });

  it('a quien está en una terraza o en el bazar, ni caso; y si el lobo lo espanta, se vuelve', () => {
    const t = generarHawa(7);
    const pavos = generarPavos(t);
    const aire = aireDelHawa(t);
    for (const y of [SUELO_INDIA, ...PARADAS_INDIA]) for (const x of [-10, 0, 10]) expect(pasoPicado(crearPicado(), pavos, aire, { ...aMundoIndia(x, caraHawa(y - 0.1).z + 2), y }, PASO, EN_LA_INDIA).avisa).toBe(false);
    for (const j of pies(t)) {
      const e = crearPicado();
      if (!pasoPicado(e, pavos, aire, j, PASO, EN_LA_INDIA).avisa) continue;
      espantarBuhos(e, 5);
      let golpes = 0;
      for (let i = 0; i < 60 * 4; i++) if (pasoPicado(e, pavos, aire, j, PASO, EN_LA_INDIA).acierta) golpes++;
      expect(golpes).toBe(0);
    }
  });
});
