import { describe, expect, it } from 'vitest';
import { crearEscalador, pasoEscalador, type Ordenes } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { lugarEn } from './madrid.ts';
import { crearMundo } from './mundo.ts';
import { ARBOLES_PARIS, BORDES_PARIS, CENTRO_PARIS, EIFFEL, PATAS_EIFFEL, PORTAL_PARIS, SUELO_PARIS, aLocalParis, aMundoParis, enParis, medioAnchoEiffel } from './paris.ts';
import { alturaSueloParisConPortal, aMarcoDelPortal, deMarcoDelPortal, limiteParisConPortal, llegadaPortalParis } from './portalParis.ts';
import { CIMA_PUERTA, ALTURA_PASARELA, PORTAL } from './puerta.ts';
import { METROS_POR_TRAMO, tramoEnAltura } from './torre.ts';

describe('París (decisión 055)', () => {
  it('está lejos de todo, con el suelo a la altura de la azotea de Madrid (el contador no salta)', () => {
    expect(SUELO_PARIS).toBe(CIMA_PUERTA);
    expect(lugarEn(CENTRO_PARIS.x, CENTRO_PARIS.z)).toBe('paris');
    expect(enParis(12000, 0)).toBe(false); // Madrid
    expect(tramoEnAltura(SUELO_PARIS, 'paris')).toBe(5);
    expect(tramoEnAltura(SUELO_PARIS + 100, 'paris')).toBe(5);
    expect(tramoEnAltura(SUELO_PARIS, 'madrid')).toBe(4); // en la azotea de Madrid aún es Madrid
    expect(SUELO_PARIS + EIFFEL.tercera).toBe(SUELO_PARIS + METROS_POR_TRAMO);
  });

  it('la Torre Eiffel: ancha abajo y cada vez más estrecha; sus patas, dentro de su planta', () => {
    expect(medioAnchoEiffel(0)).toBeCloseTo(50, 5);
    let antes = Infinity;
    for (let h = 0; h <= EIFFEL.aguja; h += 10) {
      const w = medioAnchoEiffel(h);
      expect(w).toBeLessThan(antes);
      antes = w;
    }
    expect(medioAnchoEiffel(EIFFEL.tercera)).toBeLessThan(8);
    for (const p of PATAS_EIFFEL) {
      expect(Math.max(Math.abs(p.x0), Math.abs(p.x1))).toBeLessThanOrEqual(medioAnchoEiffel(0) + 1e-9);
      expect(p.x1 - p.x0).toBeCloseTo(EIFFEL.pata, 9);
    }
  });

  it('el Portal de llegada es el de Madrid girado media vuelta: ida y vuelta da lo mismo', () => {
    const m = aMarcoDelPortal(PORTAL_PARIS.x + 3, PORTAL_PARIS.z - 5);
    expect(m.x).toBeCloseTo(PORTAL.x - 3, 9);
    expect(m.z).toBeCloseTo(PORTAL.z + 5, 9);
    const v = deMarcoDelPortal(m.x, m.z);
    expect(v.x).toBeCloseTo(PORTAL_PARIS.x + 3, 9);
    expect(v.z).toBeCloseTo(PORTAL_PARIS.z - 5, 9);
  });

  it('se llega al pie de la rampa, mirando a la torre y con el Portal a la espalda', () => {
    const l = llegadaPortalParis();
    expect(l.y).toBe(SUELO_PARIS);
    expect(l.orientacion).toBe(0);
    // Al norte del anillo (del lado de la torre) y pasada la rampa: la cámara, 7 m por detrás, queda delante del anillo.
    expect(l.z - PORTAL_PARIS.z).toBeGreaterThan(PORTAL.grueso / 2 + PORTAL.rampa.largo);
    expect(l.z - 7).toBeGreaterThan(PORTAL_PARIS.z + PORTAL.grueso);
  });

  it('desde la pasarela del Portal de París se baja la rampa hacia la torre y se llega al Campo de Marte sin caerse', () => {
    const suelo = crearMundo(7).suelo;
    const { limite } = crearMundo(7);
    // En la pasarela, del lado de la rampa (al norte del anillo).
    const l = { x: PORTAL_PARIS.x, y: ALTURA_PASARELA, z: PORTAL_PARIS.z + PORTAL.grueso / 2 + 0.3 };
    const w = aMundoParis(l.x, l.z);
    expect(alturaSueloParisConPortal(w.x, w.z, l.y + 0.1)).toBeGreaterThan(SUELO_PARIS + 2); // en lo alto de la rampa
    const e = crearEscalador(w.x, alturaSueloParisConPortal(w.x, w.z, l.y + 0.1), w.z);
    e.enSuelo = true;
    const o: Ordenes = { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI }; // adelante = +z, hacia la torre
    for (let i = 0; i < 60 * 4; i++) {
      pasoEscalador(e, o, suelo, PASO, limite);
      expect(e.enSuelo, `paso ${i}`).toBe(true);
    }
    expect(e.y).toBeCloseTo(SUELO_PARIS, 6);
    expect(aLocalParis(e.x, e.z).z).toBeGreaterThan(l.z + 10);
  });

  it('las patas de la torre y los bordes no se atraviesan', () => {
    const p = PATAS_EIFFEL[0]!;
    const dentro = aMundoParis((p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2);
    expect(limiteParisConPortal(dentro, SUELO_PARIS)).not.toBeNull();
    const fuera = aMundoParis(BORDES_PARIS.x1 + 5, 0);
    expect(limiteParisConPortal(fuera, SUELO_PARIS)).not.toBeNull();
    expect(aLocalParis(fuera.x, fuera.z).x).toBeLessThan(BORDES_PARIS.x1);
  });
});

describe('los árboles del Campo de Marte no se atraviesan (decisión 088)', () => {
  it('andando hacia un tronco, se queda delante; a 2 m de él no hay nada', () => {
    const { suelo, limite } = crearMundo(7);
    for (const [x, z] of [ARBOLES_PARIS[0]!, ARBOLES_PARIS[60]!]) {
      expect(x > BORDES_PARIS.x0 && x < BORDES_PARIS.x1 && z > BORDES_PARIS.z0 && z < BORDES_PARIS.z1).toBe(true);
      const w = aMundoParis(x - 4, z);
      const e = crearEscalador(w.x, SUELO_PARIS, w.z);
      e.enSuelo = true;
      const al_este: Ordenes = { moverX: 0, moverY: 1, saltar: false, giroCamara: -Math.PI / 2 }; // adelante = +x
      for (let i = 0; i < 120; i++) pasoEscalador(e, al_este, suelo, PASO, limite);
      expect(aLocalParis(e.x, e.z).x).toBeLessThan(x - 0.5);
      const libre = aMundoParis(x - 2, z);
      expect(limiteParisConPortal({ ...libre }, SUELO_PARIS)).toBeNull();
    }
  });
});
