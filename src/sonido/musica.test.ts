import { describe, expect, it } from 'vitest';
import { ARCHIVO_MUSICA, ESTILOS, PERCUSION, RECETAS, componer, duracionCancion, estiloDelTramo, frecuencia } from './musica.ts';
import { ESCENARIOS } from '../reglas/torre.ts';

describe('la música de cada escena (decisión 057)', () => {
  it('hay un estilo por escena, en el mismo orden que los tramos', () => {
    expect(ESTILOS.length).toBe(ESCENARIOS.length);
    expect(estiloDelTramo(0)).toBe('cueva');
    expect(estiloDelTramo(3)).toBe('valencia');
    expect(estiloDelTramo(4)).toBe('madrid');
    expect(estiloDelTramo(5)).toBe('paris');
    expect(estiloDelTramo(6)).toBe('londres');
    expect(estiloDelTramo(7)).toBe('nuevayork');
    expect(estiloDelTramo(8)).toBe('roma');
    expect(estiloDelTramo(9)).toBe('elcairo');
    expect(estiloDelTramo(10)).toBe('tokio');
    expect(estiloDelTramo(11)).toBe('rio');
    expect(estiloDelTramo(12)).toBe('sidney');
    expect(estiloDelTramo(13)).toBe('marrakech');
    expect(estiloDelTramo(14)).toBe('machupicchu');
    expect(estiloDelTramo(15)).toBe('rusia');
    expect(estiloDelTramo(16)).toBe('grecia');
    expect(estiloDelTramo(17)).toBe('china');
    expect(estiloDelTramo(18)).toBe('india');
    expect(estiloDelTramo(19)).toBe('mexico');
    expect(estiloDelTramo(99)).toBe('mexico');
  });

  it('cada estilo, con sus instrumentos y su compás: el de la ciudad', () => {
    const instrumentos = (e: (typeof ESTILOS)[number]) => new Set(componer(e, 1).notas.map((n) => n.instrumento));
    expect(instrumentos('valencia')).toContain('dolcaina');
    expect(instrumentos('valencia')).toContain('tabal');
    expect(instrumentos('valencia')).toContain('guitarra');
    expect(instrumentos('madrid')).toContain('organillo');
    expect(instrumentos('paris')).toContain('acordeon');
    // París: electro-swing (4/4 con swing) y Madrid: electro-chotis (bombo a negras).
    expect(componer('paris', 1).pulsosPorCompas).toBe(4);
    expect(instrumentos('paris')).toContain('caja');
    const madrid = componer('madrid', 1);
    const bombos = madrid.notas.filter((n) => n.instrumento === 'bombo' && n.pulso < 4).map((n) => n.pulso);
    expect(bombos).toEqual([0, 1, 2, 3]);
    // Todas, con batería (más animadas que antes).
    for (const e of ESTILOS) expect(instrumentos(e)).toContain('bombo');
    expect(componer('montana', 1).pulsosPorCompas).toBe(6); // 6/8
    expect(instrumentos('montana')).toContain('flauta');
    expect(instrumentos('cueva')).toContain('marimba');
    expect(instrumentos('grieta')).toContain('arpa');
    // Sin voces: solo instrumentos.
    for (const e of ESTILOS) for (const i of instrumentos(e)) expect(i).not.toMatch(/voz|coro/);
  });

  it('la misma semilla da la misma canción; otra semilla (otra partida), otra melodía', () => {
    for (const e of ESTILOS) {
      expect(componer(e, 7)).toEqual(componer(e, 7));
      const melodia = (s: number) => componer(e, s).notas.filter((n) => n.vol >= 0.4 && !PERCUSION.includes(n.instrumento) && n.instrumento !== 'bajo' && n.instrumento !== 'bajoSinte').map((n) => n.midi);
      expect(melodia(7)).not.toEqual(melodia(8));
    }
  });

  it('las notas caben en la canción (vuelve a empezar sin cortes) y suenan en un registro razonable', () => {
    for (const e of ESTILOS) {
      for (const s of [1, 2, 3]) {
        const c = componer(e, s);
        const total = c.compases * c.pulsosPorCompas;
        expect(c.notas.length).toBeGreaterThan(100);
        for (const n of c.notas) {
          expect(n.pulso).toBeGreaterThanOrEqual(0);
          expect(n.pulso + n.dur).toBeLessThanOrEqual(total + 1e-9);
          expect(n.dur).toBeGreaterThan(0);
          expect(n.vol).toBeGreaterThan(0);
          expect(n.vol).toBeLessThanOrEqual(1);
          if (!PERCUSION.includes(n.instrumento)) {
            expect(n.midi).toBeGreaterThanOrEqual(33);
            expect(n.midi).toBeLessThanOrEqual(90);
          }
        }
        // Entre 1 y 3 minutos: no se repite enseguida ni es eterna.
        expect(duracionCancion(c)).toBeGreaterThan(50);
        expect(duracionCancion(c)).toBeLessThan(180);
      }
    }
  }, 20000);

  it('la música de Gabi: un archivo por zona (cuevas, montaña, Valencia y Madrid, París y Londres, Nueva York y Roma, El Cairo y Tokio, Río y Sídney, Marrakech y Machu Picchu, Rusia y Grecia, China y la India, México)', () => {
    // Que existan y se decodifiquen lo comprueba `npm run sonidos` (en el navegador).
    expect(ARCHIVO_MUSICA.cueva).toBe(ARCHIVO_MUSICA.grieta);
    expect(ARCHIVO_MUSICA.valencia).toBe(ARCHIVO_MUSICA.madrid);
    expect(ARCHIVO_MUSICA.paris).toBe(ARCHIVO_MUSICA.londres);
    expect(ARCHIVO_MUSICA.nuevayork).toBe('musica/nuevayork-roma.mp3');
    expect(ARCHIVO_MUSICA.roma).toBe(ARCHIVO_MUSICA.nuevayork);
    expect(ARCHIVO_MUSICA.elcairo).toBe('musica/elcairo-tokio.mp3');
    expect(ARCHIVO_MUSICA.tokio).toBe(ARCHIVO_MUSICA.elcairo);
    expect(ARCHIVO_MUSICA.rio).toBe('musica/rio-sidney.mp3');
    expect(ARCHIVO_MUSICA.sidney).toBe(ARCHIVO_MUSICA.rio);
    expect(ARCHIVO_MUSICA.marrakech).toBe('musica/marrakech-machupicchu.mp3');
    expect(ARCHIVO_MUSICA.machupicchu).toBe(ARCHIVO_MUSICA.marrakech);
    expect(ARCHIVO_MUSICA.rusia).toBe('musica/rusia-grecia.mp3');
    expect(ARCHIVO_MUSICA.grecia).toBe(ARCHIVO_MUSICA.rusia);
    expect(ARCHIVO_MUSICA.china).toBe('musica/china-india.mp3');
    expect(ARCHIVO_MUSICA.india).toBe('musica/china-india.mp3');
    expect(ARCHIVO_MUSICA.mexico).toBe('musica/mexico-canada.mp3');
    const archivos = Object.values(ARCHIVO_MUSICA).filter((a) => a !== null);
    expect(new Set(archivos).size).toBe(11);
    for (const a of archivos) expect(a).toMatch(/^musica\/[a-z-]+\.mp3$/);
  });

  it('frecuencias: el la de 440 y las octavas', () => {
    expect(frecuencia(69)).toBeCloseTo(440, 9);
    expect(frecuencia(81)).toBeCloseTo(880, 9);
    expect(frecuencia(60)).toBeCloseTo(261.63, 1);
  });

  it('los ritmos de cada motivo suman sus 2 compases, en todos los estilos (la tarantela de Roma, en 6/8, no los sumaba)', () => {
    for (const estilo of ESTILOS) {
      const r = RECETAS[estilo];
      for (const m of r.motivos) expect(m.reduce((a, b) => a + b, 0), `${estilo}: ${m.join(' ')}`).toBeCloseTo(2 * r.pulsosPorCompas, 9);
    }
  });
});
