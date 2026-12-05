import { describe, expect, it } from 'vitest';
import { PASO } from '../nucleo/bucle.ts';
import { ESTACION_MADRID, HUECO_ESCALERA, OBELISCO, SUELO_MADRID, TORRES, plantaTorre } from './madrid.ts';
import { OSOS, ZONA_OSOS, ahuyentarOso, crearOsos, golpeOso, osoCazandoCerca, pasoOsos, type Manada, type Presa } from './osos.ts';

/** Avanza los osos `segundos` con el jugador quieto en `presa` (o moviéndose con `mover`). */
function avanzar(m: Manada, segundos: number, presa: Presa | null, mover?: (p: Presa, t: number) => void) {
  let caza = false;
  for (let i = 0; i < segundos * 60; i++) {
    if (presa && mover) mover(presa, i * PASO);
    caza = pasoOsos(m, presa, PASO).empiezaCaza || caza;
  }
  return caza;
}

const enLaPlazaEn = (x: number, z: number): Presa => ({ x, y: SUELO_MADRID, z, apoyado: true });

describe('los osos de Madrid (decisión 053)', () => {
  it('empiezan repartidos por la plaza, paseando, lejos del pie de la torre', () => {
    const m = crearOsos(7);
    expect(m.osos).toHaveLength(OSOS.cantidad);
    for (const o of m.osos) {
      expect(o.estado).toBe('paseo');
      expect(o.z).toBeLessThan(-30 - OSOS.vista); // el pie de la cara está en z = −24
    }
  });

  it('si el jugador está en la plaza cerca, van a por él y le alcanzan; quitan 20 (como en el 2D)', () => {
    const m = crearOsos(7);
    const o = m.osos[0]!;
    const presa = enLaPlazaEn(o.x + 15, o.z);
    expect(avanzar(m, 0.1, presa)).toBe(true);
    expect(o.estado).toBe('caza');
    avanzar(m, 5, presa);
    expect(Math.hypot(o.x - presa.x, o.z - presa.z)).toBeLessThan(OSOS.radioGolpe + 0.5);
    expect(golpeOso(m, presa)).toBe(o);
    expect(o.estado).toBe('retirada'); // después de golpear, se aparta
    expect(OSOS.danio).toBe(20);
  });

  it('corriendo (10 m/s) o andando (6 m/s) se les deja atrás: van más despacio', () => {
    expect(OSOS.caza).toBeLessThan(6);
    const m = crearOsos(7);
    const o = m.osos[0]!;
    const presa = enLaPlazaEn(o.x + 10, o.z);
    avanzar(m, 0.1, presa);
    // Se aleja andando a 6 m/s en línea recta (por la plaza, hacia +x).
    const inicio = presa.x;
    avanzar(m, 3, presa, (p, t) => (p.x = inicio + 6 * t));
    expect(Math.hypot(o.x - presa.x, o.z - presa.z)).toBeGreaterThan(10);
  });

  it('el lobo lo espanta (decisión 113): se aparta más rato que tras un golpe y luego vuelve', () => {
    const m = crearOsos(7);
    const o = m.osos[0]!;
    const presa = enLaPlazaEn(o.x + 8, o.z);
    avanzar(m, 0.5, presa);
    expect(osoCazandoCerca(m, presa, 10)).toBe(o);
    expect(osoCazandoCerca(m, presa, 1)).toBeNull();
    const antes = Math.hypot(o.x - presa.x, o.z - presa.z);
    ahuyentarOso(o, 6);
    avanzar(m, 4, presa);
    expect(o.estado).toBe('retirada');
    expect(Math.hypot(o.x - presa.x, o.z - presa.z)).toBeGreaterThan(antes);
    avanzar(m, 2.5, presa);
    expect(o.estado).not.toBe('retirada');
  });

  it('saltando por encima no golpean; desde la trinchera tampoco', () => {
    const m = crearOsos(7);
    const o = m.osos[0]!;
    o.estado = 'caza';
    expect(golpeOso(m, { x: o.x, y: SUELO_MADRID + OSOS.alto + 0.2, z: o.z, apoyado: false })).toBeNull();
    expect(golpeOso(m, { x: o.x, y: ESTACION_MADRID.alturaAnden, z: o.z, apoyado: true })).toBeNull();
  });

  it('cuando el jugador sube a la torre, se van a la fuente del obelisco y dan vueltas por allí', () => {
    const m = crearOsos(7);
    const o = m.osos[0]!;
    const presa = enLaPlazaEn(o.x + 15, o.z);
    avanzar(m, 1, presa);
    expect(o.estado).toBe('caza');
    // Sube a un saliente (apoyado, 6 m por encima de la plaza).
    presa.y = SUELO_MADRID + 6;
    avanzar(m, 60, presa);
    for (const x of m.osos) {
      expect(x.estado).toBe('fuente');
      expect(Math.hypot(x.x - OBELISCO.x, x.z - OBELISCO.z)).toBeLessThan(OSOS.alrededorFuente + 2);
    }
  });

  it('un salto en la plaza no les hace irse: siguen persiguiendo', () => {
    const m = crearOsos(7);
    const o = m.osos[0]!;
    const presa = enLaPlazaEn(o.x + 15, o.z);
    avanzar(m, 0.5, presa);
    presa.y = SUELO_MADRID + 3; // en el aire, saltando
    presa.apoyado = false;
    avanzar(m, 0.5, presa);
    expect(o.estado).toBe('caza');
  });

  it('no se meten en las torres, la fuente, la trinchera ni la escalera, ni se salen de la plaza', () => {
    for (const semilla of [1, 7, 42]) {
      const m = crearOsos(semilla, 6);
      // Un jugador que da vueltas por toda la plaza (para que vayan a todas partes), y luego sube.
      const presa = enLaPlazaEn(0, -100);
      avanzar(m, 120, presa, (p, t) => {
        p.x = Math.cos(t * 0.3) * 120;
        p.z = -100 + Math.sin(t * 0.5) * 70;
        p.y = t > 90 ? SUELO_MADRID + 10 : SUELO_MADRID;
      });
      for (let i = 0; i < 600; i++) {
        pasoOsos(m, presa, PASO);
        for (const o of m.osos) {
          expect(Math.hypot(o.x - OBELISCO.x, o.z - OBELISCO.z)).toBeGreaterThanOrEqual(OOBELISCO_DENTRO);
          for (const lado of [-1, 1] as const) {
            const t = plantaTorre(lado, 0);
            expect(o.x > t.x0 && o.x < t.x1 && o.z > t.z0 && o.z < t.z1).toBe(false);
          }
          const tr = ESTACION_MADRID.trinchera;
          expect(o.x > tr.x0 && o.x < tr.x1 && o.z > tr.z0 && o.z < tr.z1).toBe(false);
          const h = HUECO_ESCALERA;
          expect(o.x > h.x0 && o.x < h.x1 && o.z > h.z0 && o.z < h.z1).toBe(false);
          expect(o.x).toBeGreaterThanOrEqual(ZONA_OSOS.x0);
          expect(o.x).toBeLessThanOrEqual(ZONA_OSOS.x1);
          expect(o.z).toBeGreaterThanOrEqual(ZONA_OSOS.z0);
          expect(o.z).toBeLessThanOrEqual(ZONA_OSOS.z1);
        }
      }
    }
    expect(TORRES.fondo).toBe(48);
  }, 20000); // muchos pasos de 6 osos: con todas las pruebas a la vez a veces pasaba de 5 s (sola, ~1 s)

  it('fuera de Madrid (jugador null) solo pasean; con la misma semilla, hacen lo mismo', () => {
    const a = crearOsos(3);
    const b = crearOsos(3);
    avanzar(a, 20, null);
    avanzar(b, 20, null);
    expect(a.osos.map((o) => o.estado)).toEqual(['paseo', 'paseo', 'paseo', 'paseo']);
    expect(a.osos.map((o) => [o.x, o.z])).toEqual(b.osos.map((o) => [o.x, o.z]));
  });
});

/** Lo más que puede meterse un oso en la fuente: su pilón (el cuerpo lo deja fuera). */
const OOBELISCO_DENTRO = OBELISCO.radioFuente;
