import { describe, expect, it } from 'vitest';
import { crearEscalador, pasoEscalador, type Ordenes } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { crearMundo } from './mundo.ts';
import { GROSOR_PLATAFORMA, PLATAFORMAS, zCaraSaliente } from './eiffel.ts';
import { aMundoParis } from './paris.ts';
import { ASOMA_BAJO_PARADA, GROSOR_RELLANO, RADIO_RELLANO, puntoEnAngulo } from './torre.ts';

/** Salta (y hace el doble salto al caer) con esas órdenes; devuelve lo más alto que llegan los pies. */
function saltar(e: ReturnType<typeof crearEscalador>, o: Ordenes, m: ReturnType<typeof crearMundo>, pasos = 150): number {
  let alto = e.y;
  pasoEscalador(e, { ...o, saltar: true }, m.suelo, PASO, m.limite);
  let doble = false;
  for (let i = 0; i < pasos; i++) {
    const s = !doble && e.vy < 0;
    if (s) doble = true;
    pasoEscalador(e, { ...o, saltar: s }, m.suelo, PASO, m.limite);
    alto = Math.max(alto, e.y);
  }
  return alto;
}

describe('las paradas tienen grosor: no se atraviesan desde abajo (decisión 088)', () => {
  const m = crearMundo(1);
  const QUIETO: Ordenes = { moverX: 0, moverY: 0, saltar: false, giroCamara: 0 };

  it('el rellano de la cueva: saltando debajo, la cabeza se da con él y no se sube', () => {
    const t = m.tramos[0]!;
    const ultimo = t.salientes[t.salientes.length - 1]!;
    // Pegado a la pared, encima del último saliente: justo debajo del rellano.
    const p = puntoEnAngulo(ultimo.angulo, RADIO_RELLANO + 1.2);
    expect(m.suelo.grosor!(p.x, p.z, t.rellano)).toBeCloseTo(GROSOR_RELLANO, 9);
    const e = crearEscalador(p.x, ultimo.y, p.z);
    e.enSuelo = true;
    const alto = saltar(e, QUIETO, m);
    expect(alto).toBeLessThan(t.rellano - GROSOR_RELLANO);
    expect(e.y).toBeCloseTo(ultimo.y, 6);
  });

  it('…pero desde la punta del último saliente, que asoma, se sube al rellano', () => {
    const t = m.tramos[0]!;
    const ultimo = t.salientes[t.salientes.length - 1]!;
    expect(ultimo.fondo).toBeGreaterThanOrEqual(3 + ASOMA_BAJO_PARADA - 1e-9);
    const p = puntoEnAngulo(ultimo.angulo, RADIO_RELLANO - ASOMA_BAJO_PARADA + 0.4);
    const e = crearEscalador(p.x, ultimo.y, p.z);
    e.enSuelo = true;
    // Hacia la pared: adelante es −(sen g, cos g).
    const hacia: Ordenes = { ...QUIETO, moverY: 1, giroCamara: Math.atan2(-p.x, -p.z) };
    saltar(e, hacia, m);
    expect(e.enSuelo).toBe(true);
    expect(e.y).toBeCloseTo(t.rellano, 6);
  });

  it('las plataformas de la Torre Eiffel: debajo, saltando, no se pasa a través', () => {
    const t = m.eiffel;
    const p = PLATAFORMAS[0]!;
    const ultimo = t.salientes.filter((s) => s.y < p.y).at(-1)!;
    // En el último saliente, pegado a la cara: debajo de la plataforma.
    const w = aMundoParis(ultimo.u, zCaraSaliente(ultimo) - 0.5);
    expect(m.suelo.grosor!(w.x, w.z, p.y)).toBeCloseTo(GROSOR_PLATAFORMA, 9);
    const e = crearEscalador(w.x, ultimo.y, w.z);
    e.enSuelo = true;
    const alto = saltar(e, { ...QUIETO, moverY: 1, giroCamara: Math.PI }, m);
    expect(alto).toBeLessThan(p.y - GROSOR_PLATAFORMA);
  });
});
