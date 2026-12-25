import { describe, expect, it } from 'vitest';
import { BUHOS, aireDeLaAcropolis, crearPicado, enElArco, espantarBuhos, generarBuhos, arcoLibre, pasoPicado, type Buho, type Picado } from './buhos.ts';
import { PARADAS_GRECIA, SUELO_GRECIA, aLocalGrecia, aMundoGrecia, caraAcropolis, generarAcropolis, zCaraSalienteAcropolis, type Acropolis } from './grecia.ts';

const PASO = 1 / 60;
/** De pie en cada saliente (mundo). */
const pies = (t: Acropolis) => t.salientes.map((s) => ({ ...aMundoGrecia(s.u, zCaraSalienteAcropolis(s) - s.fondo / 2), y: s.y }));
/** El primer saliente al que se le lanza un búho, con todo hasta que se lanza. */
function hastaQuePica(t: Acropolis, buhos: Buho[]) {
  const aire = aireDeLaAcropolis(t);
  for (const j of pies(t)) {
    const e = crearPicado();
    if (!pasoPicado(e, buhos, aire, j, PASO).avisa) continue;
    let s = 0;
    while (e.fase === 'avisa') {
      const r = pasoPicado(e, buhos, aire, j, PASO);
      s += PASO;
      if (r.pica) return { e, j, aire, s };
    }
  }
  throw new Error('ningún búho se lanza');
}
const seguir = (e: Picado, buhos: Buho[], aire: ReturnType<typeof aireDeLaAcropolis>, j: { x: number; y: number; z: number }, segundos: number) => {
  let golpes = 0;
  for (let i = 0; i < segundos * 60 && e.fase !== 'nada'; i++) if (pasoPicado(e, buhos, aire, j, PASO).acierta) golpes++;
  return golpes;
};

describe('los búhos de Grecia (decisión 150)', () => {
  const t = generarAcropolis(7);
  const buhos = generarBuhos(t);

  it('hay uno en cada repisa, fuera de la pared, repartidos por toda la subida; la misma semilla, los mismos; quitan 20', () => {
    expect(BUHOS.danio).toBe(20);
    expect(buhos.length).toBe(t.repisas.length);
    expect(buhos.length).toBeGreaterThanOrEqual(8);
    for (const b of buhos) expect(aLocalGrecia(b.x, b.z).z).toBeLessThan(caraAcropolis(b.y).z);
    const ys = buhos.map((b) => b.y);
    expect(Math.min(...ys)).toBeLessThan(SUELO_GRECIA + 40);
    expect(Math.max(...ys)).toBeGreaterThan(SUELO_GRECIA + 110);
    expect(generarBuhos(generarAcropolis(7))).toEqual(buhos);
  });

  it('avisa antes de lanzarse (0,9 s); si te quedas quieto te da, una sola vez, y se vuelve a su repisa', () => {
    const { e, j, aire, s } = hastaQuePica(t, buhos);
    expect(s).toBeGreaterThanOrEqual(BUHOS.aviso - PASO * 1.5);
    const b = buhos.find((x) => x.id === e.buho)!;
    expect(seguir(e, buhos, aire, j, 10)).toBe(1);
    expect(e.fase).toBe('nada');
    expect(e.descansan.has(b.id)).toBe(true);
    expect(Math.hypot(e.x - b.x, e.y - b.y - BUHOS.alto, e.z - b.z)).toBeLessThan(1e-6);
  });

  it('al principio te sigue, pero luego ya no tuerce: si te mueves en ese momento, llega a donde estabas y no te da', () => {
    const { e, j, aire } = hastaQuePica(t, buhos);
    // Se aparta un poco nada más lanzarse: lo sigue.
    const otro = { ...j, x: j.x + 0.4 };
    while ((e.t * BUHOS.rapidez) / e.largo < BUHOS.sigue) expect(pasoPicado(e, buhos, aire, otro, PASO).acierta).toBe(false);
    expect(e.c.x).toBeCloseTo(otro.x, 6);
    // Y ahora, a un lado de un salto: ya no.
    expect(seguir(e, buhos, aire, { ...j, x: j.x + 2.6 }, 10)).toBe(0);
    expect(e.c.x).toBeCloseTo(otro.x, 6);
  });

  it('por donde vuela no toca nada (decisión 086): ni la pared ni ningún saliente, en ninguna semilla', () => {
    for (const semilla of [1, 7, 42]) {
      const a = generarAcropolis(semilla);
      const aire = aireDeLaAcropolis(a);
      let arcos = 0;
      for (const j of pies(a))
        for (const b of generarBuhos(a)) {
          if (Math.hypot(b.x - j.x, b.z - j.z) > BUHOS.vista || Math.abs(b.y - j.y) > BUHOS.desnivel) continue;
          const arco = arcoLibre(b, j, aire);
          if (!arco) continue;
          arcos++;
          for (let i = 8; i <= 60; i++) {
            const p = enElArco(arco.a, arco.b, arco.c, i / 60);
            const l = aLocalGrecia(p.x, p.z);
            expect(l.z).toBeLessThan(caraAcropolis(p.y).z);
            for (const s of a.salientes) {
              const dentro = Math.abs(l.x - s.u) < s.ancho / 2 && p.y < s.y && p.y > s.y - s.grosor && l.z > zCaraSalienteAcropolis(s) - s.fondo;
              expect(dentro, `semilla ${semilla}, saliente a ${s.y.toFixed(1)} m`).toBe(false);
            }
          }
        }
      expect(arcos, `semilla ${semilla}`).toBeGreaterThan(8);
    }
  });

  it('a quien descansa en una terraza, a quien está en Plaka y con el Minotauro detrás (null), no se le lanza ninguno', () => {
    const aire = aireDeLaAcropolis(t);
    for (const y of [SUELO_GRECIA, ...PARADAS_GRECIA]) {
      const e = crearPicado();
      for (const b of buhos) expect(pasoPicado(e, buhos, aire, { x: b.x, y, z: b.z - 2 }, PASO).avisa).toBe(false);
    }
    const e = crearPicado();
    for (let i = 0; i < 60; i++) expect(pasoPicado(e, buhos, aire, null, PASO).avisa).toBe(false);
  });

  it('el lobo lo espanta: el que se iba a lanzar no golpea, y todos se quedan quietos un rato', () => {
    const { e, j, aire } = hastaQuePica(t, buhos);
    espantarBuhos(e, 8);
    expect(e.fase).toBe('vuelve');
    expect(seguir(e, buhos, aire, j, 5)).toBe(0);
    expect(pasoPicado(e, buhos, aire, j, PASO).avisa).toBe(false);
  });
});
