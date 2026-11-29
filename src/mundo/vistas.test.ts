import { describe, expect, it } from 'vitest';
import { BORDES_MADRID, TORRES } from '../reglas/madrid.ts';
import { BORDES_VALENCIA, PALAU } from '../reglas/valencia.ts';
import { MONUMENTOS_MADRID, RETIRO, ocupadoPorVistasMadrid } from './madridLejos.ts';
import { MONUMENTOS_VALENCIA, TURIA, ocupadoPorVistasValencia } from './valenciaLejos.ts';
import { MONUMENTOS_LONDRES, RIO_LONDRES, ocupadoPorVistasLondres } from './londresLejos.ts';
import { BORDES_LONDRES, SHARD } from '../reglas/londres.ts';

/** Lo que ve la cámara (m): los monumentos tienen que quedar más cerca desde lo alto de la subida. */
const VE_LA_CAMARA = 1000;

const fuera = (b: { x0: number; x1: number; z0: number; z1: number }, x: number, z: number, margen: number) =>
  x < b.x0 - margen || x > b.x1 + margen || z < b.z0 - margen || z > b.z1 + margen;

describe('las vistas de Valencia y Madrid (decisión 064)', () => {
  it('los monumentos de Valencia quedan fuera de lo que se juega y se ven desde lo alto del Palau', () => {
    for (const [nombre, m] of Object.entries(MONUMENTOS_VALENCIA)) {
      expect(fuera(BORDES_VALENCIA, m.x, m.z, 30), nombre).toBe(true);
      expect(Math.hypot(m.x - PALAU.x, PALAU.alto, m.z - PALAU.z), nombre).toBeLessThan(VE_LA_CAMARA * 0.95);
      expect(ocupadoPorVistasValencia(m.x, m.z), nombre).toBe(true);
    }
  });

  it('los monumentos de Madrid quedan fuera de la plaza y se ven desde lo alto de la Puerta de Europa', () => {
    for (const [nombre, m] of Object.entries(MONUMENTOS_MADRID)) {
      expect(fuera(BORDES_MADRID, m.x, m.z, 30), nombre).toBe(true);
      expect(Math.hypot(m.x, TORRES.alto, m.z), nombre).toBeLessThan(VE_LA_CAMARA * 0.95);
      expect(ocupadoPorVistasMadrid(m.x, m.z), nombre).toBe(true);
    }
    expect(fuera(BORDES_MADRID, RETIRO.x1, RETIRO.z1, 30)).toBe(true);
  });

  it('los monumentos de Londres (decisión 066) quedan fuera de la plaza, se ven desde el mirador de The Shard y no les caen bloques', () => {
    for (const [nombre, m] of Object.entries(MONUMENTOS_LONDRES)) {
      expect(fuera(BORDES_LONDRES, m.x, m.z, 30), nombre).toBe(true);
      expect(Math.hypot(m.x, SHARD.mirador, m.z), nombre).toBeLessThan(VE_LA_CAMARA * 0.95);
      expect(ocupadoPorVistasLondres(m.x, m.z), nombre).toBe(true);
    }
    // El London Bridge y el Tower Bridge cruzan el río.
    for (const p of [MONUMENTOS_LONDRES.londonBridge, MONUMENTOS_LONDRES.towerBridge]) {
      expect(p.z).toBeGreaterThan(RIO_LONDRES.z0);
      expect(p.z).toBeLessThan(RIO_LONDRES.z1);
    }
  });

  it('no caen bloques de pisos en el cauce del Turia ni en la Castellana, y sí en el resto de la ciudad', () => {
    for (let x = TURIA.x0; x < TURIA.x1; x += 50) expect(ocupadoPorVistasValencia(x, 0)).toBe(true);
    for (let z = -300; z > -800; z -= 50) expect(ocupadoPorVistasMadrid(0, z)).toBe(true);
    expect(ocupadoPorVistasValencia(400, 400)).toBe(false);
    expect(ocupadoPorVistasMadrid(300, 300)).toBe(false);
  });
});
