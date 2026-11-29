import { describe, expect, it } from 'vitest';
import { ABIERTO_AL_LLEGAR, VIAJE_PORTAL, faseLlegadaParis, faseViajePortal } from './viajePortal.ts';

describe('el viaje por el Portal a París (decisión 055)', () => {
  it('se tapa con el túnel, se cambia de sitio ya tapado del todo y se destapa al final', () => {
    expect(faseViajePortal(0)).toEqual({ lugar: 'madrid', tunel: 0 });
    expect(faseViajePortal(VIAJE_PORTAL.entrada).tunel).toBeCloseTo(1, 9);
    // El cambio, con el túnel tapándolo todo (no se ve el salto).
    expect(faseViajePortal(VIAJE_PORTAL.cambio - 0.01)).toEqual({ lugar: 'madrid', tunel: 1 });
    expect(faseViajePortal(VIAJE_PORTAL.cambio)).toEqual({ lugar: 'paris', tunel: 1 });
    expect(faseViajePortal(VIAJE_PORTAL.duracion)).toEqual({ lugar: 'paris', tunel: 0 });
    expect(VIAJE_PORTAL.cambio).toBeGreaterThan(VIAJE_PORTAL.entrada);
    expect(VIAJE_PORTAL.cambio).toBeLessThan(VIAJE_PORTAL.duracion - VIAJE_PORTAL.salida);
  });

  it('el Portal de París: abierto al llegar (se ve de dónde se sale) y luego se cierra', () => {
    expect(faseLlegadaParis(-1).iris).toBe(0);
    const recien = faseLlegadaParis(0);
    expect(recien.iris).toBe(1);
    expect(recien.remolino).toBe(1);
    // Aún abierto cuando se destapa el túnel.
    const alVerse = faseLlegadaParis(VIAJE_PORTAL.duracion - VIAJE_PORTAL.cambio);
    expect(alVerse.iris).toBe(1);
    expect(alVerse.remolino).toBe(1);
    const cerrado = faseLlegadaParis(ABIERTO_AL_LLEGAR + 5);
    expect(cerrado.iris).toBe(0);
    expect(cerrado.remolino).toBe(0);
    // Nunca se cruza de vuelta.
    for (let t = 0; t < 10; t += 0.5) expect(faseLlegadaParis(t).abierto).toBe(false);
  });
});
