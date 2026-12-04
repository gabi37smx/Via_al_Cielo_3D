import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config.ts';
import { crearEscalador, pasoEscalador, type Suelo } from '../jugador/control.ts';
import { ASCENSOR, PASARELA_ASCENSOR, alturaCabina, crearAscensor, dentroDeCabina, limiteAscensor, llevarEnAscensor, pasoAscensor, sueloAscensor, type Ascensor } from './ascensor.ts';
import type { Limite } from './ladera.ts';
import { crearMundo } from './mundo.ts';
import { EIFFEL, PATAS_EIFFEL, SUELO_PARIS, aMundoParis, medioAnchoEiffel } from './paris.ts';

const PASO = 1 / 60;
const m = crearMundo(1);

/** El mundo con el ascensor, como lo une main.ts. */
function conAscensor(a: Ascensor): { suelo: Suelo; limite: Limite } {
  const suelo: Suelo = Object.assign((x: number, z: number, techo: number) => Math.max(m.suelo(x, z, techo), sueloAscensor(a, x, z, techo)), { grosor: m.suelo.grosor });
  const limite: Limite = (p, y) => {
    const b = m.limite(p, y);
    return limiteAscensor(a, p, y) ?? b;
  };
  return { suelo, limite };
}

/** Anda hacia (x, z) del marco de París durante `segundos`, con el ascensor funcionando. */
function andar(a: Ascensor, e: ReturnType<typeof crearEscalador>, hacia: { x: number; z: number } | null, segundos: number) {
  const { suelo, limite } = conAscensor(a);
  for (let i = 0; i < segundos * 60; i++) {
    const { sube } = pasoAscensor(a, PASO, [e]);
    llevarEnAscensor(a, e, sube);
    let ordenes = { moverX: 0, moverY: 0, saltar: false, giroCamara: 0 };
    if (hacia) {
      const w = aMundoParis(hacia.x, hacia.z);
      const dx = w.x - e.x;
      const dz = w.z - e.z;
      if (Math.hypot(dx, dz) > 0.2) ordenes = { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.atan2(-dx, -dz) };
    }
    pasoEscalador(e, ordenes, suelo, PASO, limite);
  }
}

describe('el ascensor de prueba de la Torre Eiffel (decisión 095)', () => {
  it('va por fuera de la torre: no toca las patas ni la primera plataforma', () => {
    for (const p of PATAS_EIFFEL) expect(ASCENSOR.fuera.x0 > p.x1 || ASCENSOR.fuera.x1 < p.x0 || ASCENSOR.fuera.z1 < p.z0 || ASCENSOR.fuera.z0 > p.z1).toBe(true);
    expect(ASCENSOR.fuera.z1).toBeLessThan(-medioAnchoEiffel(EIFFEL.primera) - 2.5);
  });

  it('entras por abajo, cierra, sube 92 m y sales por la pasarela a la segunda plataforma', () => {
    const a = crearAscensor();
    const inicio = aMundoParis(ASCENSOR.x, ASCENSOR.z - 8);
    const e = crearEscalador(inicio.x, SUELO_PARIS, inicio.z);
    andar(a, e, { x: ASCENSOR.x, z: ASCENSOR.z }, 3);
    expect(dentroDeCabina(a, e.x, e.y, e.z) || a.fase !== 'abierto').toBe(true);
    // Espera dentro: el viaje entero.
    andar(a, e, null, CONFIG.ascensor.espera + 2 * CONFIG.ascensor.puertas + CONFIG.ascensor.viaje + 0.5);
    expect(a.parada).toBe(1);
    expect(a.fase).toBe('abierto');
    expect(e.y).toBeCloseTo(ASCENSOR.arriba, 3);
    // Si te quedas dentro, no vuelve a bajar contigo.
    andar(a, e, null, 3);
    expect(a.fase).toBe('abierto');
    // Sale al norte por la pasarela, hasta la plataforma.
    const plataforma = { x: ASCENSOR.x, z: -medioAnchoEiffel(EIFFEL.segunda) - 1 };
    andar(a, e, plataforma, 4);
    expect(e.y).toBeCloseTo(SUELO_PARIS + EIFFEL.segunda, 3);
    const l = { x: e.x - aMundoParis(0, 0).x, z: e.z - aMundoParis(0, 0).z };
    expect(Math.hypot(l.x - plataforma.x, l.z - plataforma.z)).toBeLessThan(0.5);
  });

  it('subiendo, las paredes no te dejan salir y vas pegado al suelo de la cabina (también bajando)', () => {
    const a = crearAscensor();
    const c = aMundoParis(ASCENSOR.x, ASCENSOR.z);
    const e = crearEscalador(c.x, SUELO_PARIS, c.z);
    const { suelo, limite } = conAscensor(a);
    let arriba = false;
    for (let i = 0; i < 60 * 30; i++) {
      const { sube } = pasoAscensor(a, PASO, [e]);
      llevarEnAscensor(a, e, sube);
      // Empuja hacia el este (contra el cristal) todo el rato.
      pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara: -Math.PI / 2 }, suelo, PASO, limite);
      if (a.fase === 'moviendo') {
        expect(e.y).toBeCloseTo(alturaCabina(a), 2);
        expect(e.enSuelo).toBe(true);
      }
      if (a.parada === 1) arriba = true;
    }
    expect(arriba).toBe(true);
  });

  it('arriba, sin la cabina, la puerta del rellano no deja caer por el hueco; desde abajo, al acercarte, la llamas', () => {
    const a = crearAscensor();
    Object.assign(a, { parada: 0, fase: 'abierto' });
    // En la pasarela, andando hacia el hueco (al sur).
    const p = aMundoParis(ASCENSOR.x, PASARELA_ASCENSOR.rect.z0 + 1.5);
    const e = crearEscalador(p.x, ASCENSOR.arriba, p.z);
    andar(a, e, { x: ASCENSOR.x, z: ASCENSOR.z - 5 }, 1);
    expect(e.y).toBeCloseTo(ASCENSOR.arriba, 3);
    // Esperando ahí, la cabina sube a por ti.
    andar(a, e, null, CONFIG.ascensor.puertas + CONFIG.ascensor.viaje + CONFIG.ascensor.puertas + 0.5);
    expect(a.parada).toBe(1);
    expect(a.fase).toBe('abierto');
  });

  it('en la carrera no funciona: se queda abajo, cerrado', () => {
    const a = crearAscensor(false);
    const c = aMundoParis(ASCENSOR.x, ASCENSOR.z - 5);
    const e = crearEscalador(c.x, SUELO_PARIS, c.z);
    andar(a, e, { x: ASCENSOR.x, z: ASCENSOR.z }, 4);
    expect(a.parada).toBe(0);
    expect(dentroDeCabina(a, e.x, e.y, e.z)).toBe(false);
  });
});
