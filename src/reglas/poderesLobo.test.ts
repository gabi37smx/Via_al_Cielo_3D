import { describe, expect, it } from 'vitest';
import { ACECHO, ahuyentarAcecho, cazadorAcecho, crearAcecho, pasoAcecho, type AnimalAcecho } from './acecho.ts';
import { PODERES_LOBO, comprarHueso, nivelLobo, poderesLobo, subeDeNivel, tocaAhuyentar } from './poderesLobo.ts';

describe('los poderes del lobo en La Expedición (decisión 113)', () => {
  it('sube de nivel con las piezas del Sello: 1, 2 (2 piezas), 3 (5) y 4 (8)', () => {
    expect([0, 1, 2, 4, 5, 7, 8, 10].map(nivelLobo)).toEqual([1, 1, 2, 2, 3, 3, 4, 4]);
    expect(subeDeNivel(1, 2)).toBe(2);
    expect(subeDeNivel(2, 3)).toBeNull();
    expect(subeDeNivel(4, 5)).toBe(3);
    expect(subeDeNivel(7, 8)).toBe(4);
  });

  it('cada nivel sabe más: ahuyenta desde el 2, rescata desde el 3 y el veterano, el doble', () => {
    expect(poderesLobo(1)).toMatchObject({ ahuyenta: false, rescates: 0 });
    expect(poderesLobo(2)).toMatchObject({ ahuyenta: true, rescates: 0, recarga: PODERES_LOBO.recarga });
    expect(poderesLobo(3)).toMatchObject({ ahuyenta: true, rescates: 1 });
    expect(poderesLobo(4)).toMatchObject({ ahuyenta: true, rescates: 2, recarga: PODERES_LOBO.recargaVeterano });
  });

  it('con el hueso (decisión 137) espanta el doble de a menudo y rescata una vez más, en cualquier nivel', () => {
    for (const n of [2, 3, 4] as const) {
      expect(poderesLobo(n, true).recarga).toBe(poderesLobo(n).recarga / 2);
      expect(poderesLobo(n, true).rescates).toBe(poderesLobo(n).rescates + 1);
    }
    // El de nivel 1 no sabía: se atreve, sin prisa.
    expect(poderesLobo(1, true)).toEqual({ nivel: 1, ahuyenta: true, recarga: PODERES_LOBO.recarga, rescates: 1 });
  });

  it('el hueso: uno por ciudad; si ya ha comido o faltan monedas, no gasta', () => {
    expect(comprarHueso(25, false)).toEqual({ resultado: 'comido', monedas: 25 - PODERES_LOBO.precioHueso });
    expect(comprarHueso(25, true)).toEqual({ resultado: 'lleno', monedas: 25 });
    expect(comprarHueso(PODERES_LOBO.precioHueso - 1, false)).toEqual({ resultado: 'faltan', monedas: PODERES_LOBO.precioHueso - 1 });
  });

  it('espanta solo si sabe, ya puede, está cerca de ti y a tu altura, y el animal se te echa encima', () => {
    const yo = { x: 0, y: 0, z: 0 };
    const lobo = { x: 2, y: 0, z: 0 };
    const encima = { x: 3, z: 0 };
    const p = poderesLobo(2);
    expect(tocaAhuyentar(p, 0, lobo, yo, encima)).toBe(true);
    expect(tocaAhuyentar(poderesLobo(1), 0, lobo, yo, encima), 'nivel 1').toBe(false);
    expect(tocaAhuyentar(p, 3, lobo, yo, encima), 'recargando').toBe(false);
    expect(tocaAhuyentar(p, 0, lobo, yo, null), 'nadie te persigue').toBe(false);
    expect(tocaAhuyentar(p, 0, lobo, yo, { x: 8, z: 0 }), 'aún lejos').toBe(false);
    expect(tocaAhuyentar(p, 0, { x: 15, y: 0, z: 0 }, yo, encima), 'lobo lejos').toBe(false);
    expect(tocaAhuyentar(p, 0, { x: 2, y: 4, z: 0 }, yo, encima), 'lobo en otra altura').toBe(false);
  });

  it('el animal espantado vuelve a su recta y no repite hasta pasada la espera', () => {
    const a = crearAcecho();
    const rata: AnimalAcecho = { id: 701, x: 0, y: 0, z: 0, manera: ACECHO.rata };
    const yo = { x: 4, y: 0, z: 0 };
    const libre = () => true;
    for (let i = 0; i < 30; i++) pasoAcecho(a, [rata], yo, 1 / 60, libre);
    const c = cazadorAcecho(a, [rata]);
    expect(c?.id).toBe(701);
    expect(c!.x).toBeGreaterThan(0);
    ahuyentarAcecho(a, PODERES_LOBO.esperaEspantado);
    expect(cazadorAcecho(a, [rata])).toBeNull();
    // Durante la espera no vuelve a por ti, aunque sigas cerca, y regresa a su recta.
    for (let i = 0; i < 60 * (PODERES_LOBO.esperaEspantado - 1); i++) pasoAcecho(a, [rata], yo, 1 / 60, libre);
    expect(a.cazador).toBeNull();
    expect(a.desvios.has(701)).toBe(false);
    // Pasada la espera, sí.
    for (let i = 0; i < 120; i++) pasoAcecho(a, [rata], yo, 1 / 60, libre);
    expect(a.cazador).toBe(701);
  });
});
