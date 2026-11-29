import { describe, expect, it } from 'vitest';
import { RECETAS, crearEnjambre, emitir, pasoEnjambre, vivas } from './particulas.ts';

/** Un azar con semilla, para que las pruebas den siempre lo mismo. */
function azarFijo(semilla = 1) {
  let s = semilla;
  return () => {
    s = (s * 1103515245 + 12345) >>> 0;
    return s / 0xffffffff;
  };
}

describe('las partículas (decisión 063)', () => {
  it('nacen donde se sueltan, con su receta, y se apagan al acabar su vida', () => {
    const e = crearEnjambre(100);
    emitir(e, RECETAS.chispa, 5, 10, -2, azarFijo());
    expect(vivas(e)).toBe(RECETAS.chispa.cuantas);
    for (let i = 0; i < RECETAS.chispa.cuantas; i++) {
      expect(Math.abs(e.pos[i * 3]! - 5)).toBeLessThanOrEqual(RECETAS.chispa.reparto + 1e-6);
      expect(e.vida[i]!).toBeGreaterThanOrEqual(RECETAS.chispa.vida[0] - 1e-6);
      expect(e.vida[i]!).toBeLessThanOrEqual(RECETAS.chispa.vida[1] + 1e-6);
    }
    for (let t = 0; t < 2; t += 1 / 60) pasoEnjambre(e, 1 / 60);
    expect(vivas(e)).toBe(0);
  });

  it('la gravedad las hace caer (las chispas) y el frenado las para (el polvo se queda flotando)', () => {
    const e = crearEnjambre(50);
    emitir(e, RECETAS.chispa, 0, 10, 0, azarFijo(3));
    for (let t = 0; t < 0.3; t += 1 / 60) pasoEnjambre(e, 1 / 60);
    let media = 0;
    for (let i = 0; i < RECETAS.chispa.cuantas; i++) media += e.vel[i * 3 + 1]!;
    expect(media / RECETAS.chispa.cuantas).toBeLessThan(0); // caen
    const p = crearEnjambre(50);
    emitir(p, RECETAS.polvo, 0, 0, 0, azarFijo(4));
    for (let t = 0; t < 0.5; t += 1 / 60) pasoEnjambre(p, 1 / 60);
    for (let i = 0; i < RECETAS.polvo.cuantas; i++) expect(Math.hypot(p.vel[i * 3]!, p.vel[i * 3 + 2]!)).toBeLessThan(1); // casi paradas
  });

  it('el confeti sube primero y luego cae; los destellos y la estrella suben', () => {
    const e = crearEnjambre(200);
    emitir(e, RECETAS.confeti, 0, 0, 0, azarFijo(5));
    let arriba = 0;
    for (let i = 0; i < RECETAS.confeti.cuantas; i++) arriba += e.vel[i * 3 + 1]!;
    expect(arriba).toBeGreaterThan(0);
    for (const r of [RECETAS.destello, RECETAS.estrella]) {
      const d = crearEnjambre(100);
      emitir(d, r, 0, 0, 0, azarFijo(6));
      let s = 0;
      for (let i = 0; i < r.cuantas; i++) s += d.vel[i * 3 + 1]!;
      expect(s).toBeGreaterThan(0);
    }
  });

  it('nunca pasan del máximo: las nuevas sustituyen a las más viejas', () => {
    const e = crearEnjambre(30);
    for (let k = 0; k < 10; k++) emitir(e, RECETAS.confeti, 0, 0, 0, azarFijo(k + 1));
    expect(vivas(e)).toBe(30);
    expect(e.siguiente).toBeLessThan(30);
  });

  it('el polvo puede llevar los colores del sitio (gris en la cueva, blanco en la nieve…)', () => {
    const e = crearEnjambre(20);
    emitir(e, RECETAS.polvo, 0, 0, 0, azarFijo(), 5, [0xffffff]);
    for (let i = 0; i < 5; i++) expect([e.color[i * 3], e.color[i * 3 + 1], e.color[i * 3 + 2]]).toEqual([1, 1, 1]);
  });
});
