import { describe, expect, it } from 'vitest';
import { crearEscalador, pasoEscalador, type Ordenes } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { COFRE, adornosDelSuelo, obstaculosCueva } from './adornosCueva.ts';
import { crearMundo } from './mundo.ts';
import { PUESTOS, puntoDeSalida, sobreSaliente } from './torre.ts';
import { CONFIG } from '../config.ts';

const C = CONFIG.escalador;

describe('los cofres y las estalagmitas de la cueva (decisión 088)', () => {
  const mundo = crearMundo(1);
  const tramo = mundo.tramos[0]!;
  const a = adornosDelSuelo(tramo);

  it('salen siempre igual (todos los de una sala los ven en el mismo sitio) y donde toca', () => {
    expect(adornosDelSuelo(tramo)).toEqual(a);
    expect(a.cofres.length).toBeGreaterThan(0);
    expect(a.estalagmitas.length).toBeGreaterThan(10);
    // Cada cofre, encima de un descansillo.
    for (const c of a.cofres) expect(tramo.salientes.some((s) => s.tipo === 'descansillo' && s.y === c.y && sobreSaliente(s, c.x, c.z))).toBe(true);
    // Ninguna estalagmita en una salida.
    for (const e of a.estalagmitas) for (let p = 0; p < PUESTOS; p++) expect(Math.hypot(puntoDeSalida(tramo, p).x - e.x, puntoDeSalida(tramo, p).z - e.z)).toBeGreaterThanOrEqual(2.5);
  });

  it('un cofre se pisa: su tapa es suelo y, saltando por debajo, tiene su grosor', () => {
    // En el centro de su caja (detrás, levantada, está la tapa: más alta).
    const k = a.cofres[0]!;
    const c = { x: k.x + Math.sin(k.giro) * 0.1, y: k.y, z: k.z + Math.cos(k.giro) * 0.1 };
    expect(mundo.suelo(c.x, c.z, c.y + 2)).toBeCloseTo(c.y + COFRE.alto, 6);
    expect(mundo.suelo.grosor!(c.x, c.z, c.y + COFRE.alto)).toBeCloseTo(COFRE.alto, 6);
    // Con los pies en el descansillo, choca con el cuerpo.
    const p = { x: c.x, z: c.z };
    expect(mundo.limite(p, c.y)).not.toBeNull();
  });

  it('andando hacia una estalagmita alta, se queda delante', () => {
    const o = obstaculosCueva(a, tramo.base);
    const alta = a.estalagmitas.find((e) => e.alto > 1.5)!;
    const poste = o.postes.find((t) => t.x === alta.x && t.z === alta.z)!;
    // Desde 3 m más cerca del centro, hacia fuera (hacia la estalagmita).
    const d = Math.hypot(alta.x, alta.z);
    const ux = alta.x / d;
    const uz = alta.z / d;
    const e = crearEscalador(alta.x - ux * 3, tramo.base, alta.z - uz * 3);
    e.enSuelo = true;
    // Adelante es −(sen g, cos g): para ir hacia (ux, uz), g = atan2(−ux, −uz).
    const hacia: Ordenes = { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.atan2(-ux, -uz) };
    for (let i = 0; i < 90; i++) pasoEscalador(e, hacia, mundo.suelo, PASO, mundo.limite);
    expect(Math.hypot(e.x - alta.x, e.z - alta.z)).toBeGreaterThanOrEqual(poste.r + C.radio - 0.01);
  });
});
