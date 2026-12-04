import { describe, expect, it } from 'vitest';
import { crearEscalador, pasoEscalador, type Escalador, type Ordenes } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import {
  CIMA_PARIS,
  LINTERNA,
  PLATAFORMAS,
  PORTAL_LONDRES,
  TERRAZA,
  alturaRampaLondres,
  alturaSueloEiffel,
  caraEiffel,
  generarEiffel,
  generarFragmentosEiffel,
  limiteEiffel,
  limiteEiffelMundo,
  sobreSalienteEiffel,
  zCaraSaliente,
} from './eiffel.ts';
import { crearMundo } from './mundo.ts';
import { EIFFEL, SUELO_PARIS, aMundoParis, medioAnchoEiffel } from './paris.ts';
import { ALTURA_PASARELA, CIMA_PUERTA, PORTAL } from './puerta.ts';

const SEMILLAS = [1, 7, 42, 777, 2026];
const paradas = [SUELO_PARIS, ...PLATAFORMAS.map((p) => p.y), CIMA_PARIS];

describe('la subida de la Torre Eiffel (decisión 059)', () => {
  it('va del suelo (1100 m) a la terraza (1320 m) en tres trozos, con saltos que se pueden dar', () => {
    for (const semilla of SEMILLAS) {
      const e = generarEiffel(semilla);
      expect(e.base).toBe(SUELO_PARIS);
      expect(e.rellano).toBe(CIMA_PARIS);
      expect(e.salientes.length).toBeGreaterThan(55);
      for (let t = 0; t < 3; t++) {
        const deEste = e.salientes.filter((s) => s.y > paradas[t]! && s.y < paradas[t + 1]!);
        expect(deEste.length, `trozo ${t}`).toBeGreaterThan(8);
        let antes = paradas[t]!;
        for (const s of deEste) {
          expect(s.y - antes).toBeGreaterThan(0.9);
          expect(s.y - antes).toBeLessThanOrEqual(4.2 + 1e-9);
          antes = s.y;
        }
        // El último deja la plataforma a 2,5-3 m: se sube de un salto y no se mete la cabeza en ella.
        const hueco = paradas[t + 1]! - antes;
        expect(hueco, `trozo ${t}`).toBeGreaterThanOrEqual(2.5 - 1e-9);
        expect(hueco, `trozo ${t}`).toBeLessThanOrEqual(3.4 + 1e-9); // bajo una parada gruesa, algo más (decisión 088)
      }
    }
  });

  it('los salientes salen de la cara de la pata (abajo) o de la columna (arriba), por el medio del zigzag', () => {
    const e = generarEiffel(7);
    for (const s of e.salientes) {
      const c = caraEiffel(s.y);
      expect(s.u, `${s.y}`).toBeGreaterThan(c.x0 - 4);
      expect(s.u, `${s.y}`).toBeLessThan(c.x1 + 4);
      expect(zCaraSaliente(s)).toBeCloseTo(-medioAnchoEiffel(s.y - SUELO_PARIS), 9);
      expect(s.fondo).toBeGreaterThan(1);
    }
    // Abajo, en la pata de la izquierda (x < 0); arriba, por toda la columna.
    expect(e.salientes.filter((s) => s.y < PLATAFORMAS[1]!.y).every((s) => s.u < 0)).toBe(true);
  });

  it('se pisan los salientes, las plataformas (que sobresalen por la cara) y la terraza; desde abajo se atraviesan', () => {
    const e = generarEiffel(7);
    const s = e.salientes[10]!;
    const z = zCaraSaliente(s) - s.fondo / 2;
    expect(sobreSalienteEiffel(s, s.u, z)).toBe(true);
    expect(alturaSueloEiffel(e, s.u, z, s.y + 0.01)).toBeCloseTo(s.y, 9);
    for (const p of PLATAFORMAS) {
      // Sobre la franja que sobresale de la cara, en la pata que se sube.
      const c = caraEiffel(p.y);
      const x = (c.x0 + c.x1) / 2;
      expect(alturaSueloEiffel(e, x, c.z - 1, p.y + 0.01)).toBe(p.y);
      expect(alturaSueloEiffel(e, x, c.z - 1, p.y - 0.5)).toBeLessThan(p.y); // desde abajo, no
    }
    expect(alturaSueloEiffel(e, -3, -5, CIMA_PARIS + 0.01)).toBe(CIMA_PARIS);
  });

  it('desde el último saliente de cada trozo se sube a su plataforma de un salto (y a la terraza, arriba)', () => {
    const suelo = crearMundo(1).suelo;
    for (const semilla of [1]) {
      const e = crearMundo(semilla).eiffel;
      for (let t = 0; t < 3; t++) {
        const deEste = e.salientes.filter((s) => s.y > paradas[t]! && s.y < paradas[t + 1]!);
        const s = deEste[deEste.length - 1]!;
        // De pie en su punta, por fuera de la plataforma (asoma; decisión 088), mirando a la torre (+z).
        const w = aMundoParis(s.u, zCaraSaliente(s) - s.fondo + 0.4);
        const esc: Escalador = crearEscalador(w.x, s.y, w.z);
        esc.enSuelo = true;
        const o: Ordenes = { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI };
        pasoEscalador(esc, { ...o, saltar: true }, suelo, PASO, limiteEiffelMundo);
        let doble = false;
        for (let i = 0; i < 300 && !(esc.enSuelo && esc.y >= paradas[t + 1]! - 1e-6); i++) {
          const saltar = !doble && esc.vy < 0;
          if (saltar) doble = true;
          pasoEscalador(esc, { ...o, saltar }, suelo, PASO, limiteEiffelMundo);
        }
        expect(esc.y, `semilla ${semilla}, trozo ${t}`).toBeGreaterThanOrEqual(paradas[t + 1]! - 1e-6);
      }
    }
  });

  it('la torre no se atraviesa (las patas, la columna y la linterna) y en las plataformas hay pretil (menos por la cara)', () => {
    // Dentro de una pata a 20 m, dentro de la columna a 150 m.
    const w20 = medioAnchoEiffel(20);
    expect(limiteEiffel({ x: -w20 + 3, z: -w20 + 3 }, SUELO_PARIS + 20)).not.toBeNull();
    expect(limiteEiffel({ x: 0, z: 0 }, SUELO_PARIS + 150)).not.toBeNull();
    // Entre las patas, abajo, se pasa (bajo los arcos).
    expect(limiteEiffel({ x: 0, z: 0 }, SUELO_PARIS)).toBeNull();
    // La linterna de la terraza.
    expect(limiteEiffel({ x: LINTERNA.x + 1, z: LINTERNA.z }, CIMA_PARIS)).not.toBeNull();
    // El pretil de la primera plataforma, por el norte; por el sur (la cara), se puede bajar.
    const p = PLATAFORMAS[0]!;
    expect(limiteEiffel({ x: 0, z: p.rect.z1 + 0.3 }, p.y)).not.toBeNull();
    expect(limiteEiffel({ x: (p.rect.x0 + p.rect.x1) / 2 - 20, z: p.rect.z0 - 0.3 }, p.y)).toBeNull();
  });

  it('arriba, el Portal hacia Londres: el de Madrid 220 m más alto, con su rampa dentro de la terraza y lejos de la linterna', () => {
    expect(CIMA_PARIS - CIMA_PUERTA).toBe(EIFFEL.tercera);
    // La rampa: empieza en la terraza y sube a la pasarela.
    const pie = PORTAL_LONDRES.z - PORTAL.grueso / 2 - PORTAL.rampa.largo + 0.1;
    expect(alturaRampaLondres(PORTAL_LONDRES.x, pie)).toBeCloseTo(CIMA_PARIS, 1);
    expect(alturaRampaLondres(PORTAL_LONDRES.x, PORTAL_LONDRES.z)).toBeCloseTo(ALTURA_PASARELA + EIFFEL.tercera, 9);
    // Todo dentro de la terraza.
    for (const x of [PORTAL_LONDRES.x - PORTAL.radio - PORTAL.aro, PORTAL_LONDRES.x + PORTAL.radio + PORTAL.aro]) {
      expect(x).toBeGreaterThan(TERRAZA.x0);
      expect(x).toBeLessThan(TERRAZA.x1);
    }
    expect(pie).toBeGreaterThan(TERRAZA.z0);
    // La rampa (y sus barandillas) no pasa por la linterna.
    expect(PORTAL_LONDRES.x - PORTAL.pasarela.ancho / 2 - 0.5).toBeGreaterThan(LINTERNA.x + LINTERNA.radio);
  });

  it('los tres fragmentos (50-52) flotan sobre salientes, uno por tercio', () => {
    const e = generarEiffel(7);
    const f = generarFragmentosEiffel(7, e, 3);
    expect(f.map((x) => x.id)).toEqual([50, 51, 52]);
    for (const x of f) expect(e.salientes.some((s) => Math.abs(s.y + 1.2 - x.y) < 1e-9 && sobreSalienteEiffel(s, x.x, x.z, 0.01))).toBe(true);
  });
});
