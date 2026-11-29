import { describe, expect, it } from 'vitest';
import { crearEscalador, pasoEscalador, type Escalador, type Ordenes } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { aMundoMadrid, plantaTorre, SUELO_MADRID, TORRES } from './madrid.ts';
import {
  ANCHO_ZIGZAG_PUERTA,
  AZOTEA,
  CIMA_PUERTA,
  PORTAL,
  TARIMA,
  Z_CARA,
  alturaSueloMadridConPuerta,
  alturaSueloPuerta,
  centroCara,
  enCaraPuerta,
  generarFragmentosPuerta,
  generarPuerta,
  limiteMadridConPuerta,
  sobreSalientePuerta,
  tocaPortal,
} from './puerta.ts';
import { generarPalau } from './palau.ts';

const SEMILLAS = [1, 7, 42, 777, 2026];

describe('la subida de la Puerta de Europa (decisión 049)', () => {
  it('va de la plaza (880 m) a la azotea (1100 m), con saltos de saliente a saliente que se pueden dar', () => {
    for (const s of SEMILLAS) {
      const p = generarPuerta(s);
      expect(p.base).toBe(SUELO_MADRID);
      expect(p.rellano).toBe(CIMA_PUERTA);
      expect(p.salientes.length).toBeGreaterThan(60);
      let antes = p.base;
      for (const x of p.salientes) {
        expect(x.y - antes).toBeGreaterThan(0.9);
        expect(x.y - antes).toBeLessThanOrEqual(4.2 + 1e-9);
        antes = x.y;
      }
      // El último deja la azotea a 2-3 m.
      expect(p.rellano - antes).toBeGreaterThanOrEqual(2 - 1e-9);
      expect(p.rellano - antes).toBeLessThanOrEqual(3 + 1e-9);
    }
  });

  it('el zigzag sigue el medio de la cara, que se mueve con la inclinación, y no se sale de ella', () => {
    for (const s of SEMILLAS) {
      for (const x of generarPuerta(s).salientes) {
        const cara = plantaTorre(-1, x.y - SUELO_MADRID);
        expect(x.u - x.ancho / 2).toBeGreaterThan(cara.x0 + 1);
        expect(x.u + x.ancho / 2).toBeLessThan(cara.x1 - 1);
        expect(Math.abs(x.u - centroCara(x.y))).toBeLessThan(ANCHO_ZIGZAG_PUERTA + 4);
      }
    }
    // Arriba, la cara está 59 m más hacia la otra torre que abajo.
    expect(centroCara(CIMA_PUERTA) - centroCara(SUELO_MADRID)).toBeCloseTo(TORRES.alto * Math.tan(TORRES.inclinacion));
  });

  it('es la misma para la misma semilla y otra para otra (y no es la del Palau)', () => {
    expect(generarPuerta(42)).toEqual(generarPuerta(42));
    expect(generarPuerta(42).salientes[5]).not.toEqual(generarPuerta(43).salientes[5]);
    expect(generarPuerta(42).salientes.map((x) => x.y)).not.toEqual(generarPalau(42).salientes.map((x) => x.y));
  });

  it('los salientes se pisan delante de la cara; la azotea y la tarima del Portal, arriba', () => {
    const p = generarPuerta(7);
    const s = p.salientes[10]!;
    expect(sobreSalientePuerta(s, s.u, Z_CARA - s.fondo / 2)).toBe(true);
    expect(alturaSueloPuerta(p, s.u, Z_CARA - s.fondo / 2, s.y + 0.01)).toBe(s.y);
    expect(alturaSueloPuerta(p, s.u, Z_CARA + 1, s.y + 0.01)).toBe(-Infinity); // dentro de la torre, nada
    const cx = (AZOTEA.x0 + AZOTEA.x1) / 2;
    expect(alturaSueloPuerta(p, cx, -10, CIMA_PUERTA + 1)).toBe(CIMA_PUERTA);
    expect(alturaSueloPuerta(p, PORTAL.x, PORTAL.z, CIMA_PUERTA + 1)).toBe(CIMA_PUERTA + PORTAL.tarima.alto);
  });

  it('en la azotea el pretil no deja caerse por el norte ni por los lados; por el sur (la subida) sí se puede bajar', () => {
    const cx = (AZOTEA.x0 + AZOTEA.x1) / 2;
    const norte = aMundoMadrid(cx, AZOTEA.z1 + 0.5);
    expect(limiteMadridConPuerta(norte, CIMA_PUERTA)).not.toBeNull();
    const oeste = aMundoMadrid(AZOTEA.x0 - 0.2, 0);
    expect(limiteMadridConPuerta(oeste, CIMA_PUERTA)).not.toBeNull();
    const sur = aMundoMadrid(cx, AZOTEA.z0 - 0.5);
    expect(limiteMadridConPuerta(sur, CIMA_PUERTA)).toBeNull();
  });

  it('desde el último saliente se sube a la azotea de un salto (y de ahí, andando, a la tarima del Portal)', () => {
    for (const semilla of SEMILLAS) {
      const p = generarPuerta(semilla);
      const s = p.salientes[p.salientes.length - 1]!;
      const suelo = (x: number, z: number, techo: number) => alturaSueloMadridConPuerta(p, x, z, techo);
      const w = aMundoMadrid(s.u, Z_CARA - 0.5);
      const e: Escalador = crearEscalador(w.x, s.y, w.z);
      e.enSuelo = true;
      // Hacia +z (la cara): con giro π, adelante es +z.
      const o: Ordenes = { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI };
      pasoEscalador(e, { ...o, saltar: true }, suelo, PASO, limiteMadridConPuerta);
      let doble = false;
      for (let i = 0; i < 600 && !(e.enSuelo && e.y >= CIMA_PUERTA - 1e-6); i++) {
        const saltar = !doble && e.vy < 0;
        if (saltar) doble = true;
        pasoEscalador(e, { ...o, saltar }, suelo, PASO, limiteMadridConPuerta);
      }
      expect(e.y, `semilla ${semilla}`).toBeGreaterThanOrEqual(CIMA_PUERTA - 1e-6);
    }
  });

  it('el Portal: se entra cruzando el anillo de pie en la tarima; al lado o abajo, no', () => {
    const arriba = CIMA_PUERTA + PORTAL.tarima.alto;
    expect(tocaPortal(PORTAL.x, arriba, PORTAL.z)).toBe(true);
    expect(tocaPortal(PORTAL.x + PORTAL.radio + 1, arriba, PORTAL.z)).toBe(false);
    expect(tocaPortal(PORTAL.x, arriba, PORTAL.z - 2)).toBe(false);
    expect(tocaPortal(PORTAL.x, SUELO_MADRID, PORTAL.z)).toBe(false);
    // La tarima, dentro de la azotea.
    expect(TARIMA.x0).toBeGreaterThan(AZOTEA.x0);
    expect(TARIMA.x1).toBeLessThan(AZOTEA.x1);
    expect(TARIMA.z1).toBeLessThan(AZOTEA.z1);
  });

  it('junto a la cara (y subiéndola) la cámara mira a la torre; en la plaza lejos, no', () => {
    const p = generarPuerta(7);
    const s = p.salientes[30]!;
    expect(enCaraPuerta(s.u, Z_CARA - 2, s.y)).toBe(true);
    expect(enCaraPuerta(0, -150, SUELO_MADRID)).toBe(false);
  });

  it('un fragmento por tercio (ids 40-42), sobre un saliente', () => {
    const p = generarPuerta(7);
    const f = generarFragmentosPuerta(7, p, 3);
    expect(f.map((x) => x.id)).toEqual([40, 41, 42]);
    for (const x of f) expect(p.salientes.some((s) => Math.abs(s.y + 1.2 - x.y) < 1e-9 && Math.abs(s.u - x.x) < 1e-9)).toBe(true);
  });
});
