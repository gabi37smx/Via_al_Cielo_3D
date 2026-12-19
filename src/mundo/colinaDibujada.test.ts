/*
 * A la salida de la cueva (440 m), lo que se ve es lo que choca (decisión
 * 133): la pared de la colina se dibujaba hasta 1,5 m por fuera de donde
 * frena, y entre ella y el pasillo quedaba un hueco. Y los pinos chocan.
 */
import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config.ts';
import { ALTO_COLINA, BASE_LADERA, COPA_PINO, RADIO_COLINA, TUNEL, aLocal, generarLadera, pinosLadera } from '../reglas/ladera.ts';
import { crearMundo } from '../reglas/mundo.ts';
import { RADIO_PARED } from '../reglas/torre.ts';
import { geometriaPasillo, trozosColina } from './montana.ts';

const l = generarLadera(1);
const TECHO = BASE_LADERA + TUNEL.alto;

describe('la salida de la cueva, dibujada donde choca (decisión 133)', () => {
  it('la pared de la colina es recta y está justo en su radio', () => {
    for (const { geometria } of trozosColina(l)) {
      const p = geometria.attributes.position!;
      for (let i = 0; i < p.count; i++) expect(Math.hypot(p.getX(i), p.getZ(i))).toBeCloseTo(RADIO_COLINA, 3);
    }
  });

  it('el hueco de la pared queda tapado por las paredes del pasillo, y encima no hay ninguno', () => {
    const [abajo, arriba] = trozosColina(l);
    const p = abajo!.geometria.attributes.position!;
    let cerca = Infinity;
    for (let i = 0; i < p.count; i++) {
      const { d, u } = aLocal(l, p.getX(i), p.getZ(i));
      if (d > 0) cerca = Math.min(cerca, Math.abs(u));
    }
    // El borde cae sobre el canto de la pared del pasillo (de ancho/2 a ancho/2 + 0,6).
    expect(cerca).toBeGreaterThan(TUNEL.ancho / 2);
    expect(cerca).toBeLessThan(TUNEL.ancho / 2 + 0.1);
    expect(abajo!.abajo + abajo!.alto).toBeCloseTo(TECHO);
    expect(arriba!.largo).toBeCloseTo(Math.PI * 2);
    expect(arriba!.abajo + arriba!.alto).toBeCloseTo(ALTO_COLINA);
  });

  it('el pasillo no sobresale por ninguna de las dos bocas ni las deja abiertas', () => {
    const p = geometriaPasillo(l).attributes.position!;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) < BASE_LADERA) continue; // el suelo, que se mete debajo de la nieve
      const r = Math.hypot(p.getX(i), p.getZ(i));
      const boca = r < (RADIO_PARED + RADIO_COLINA) / 2 ? RADIO_PARED : RADIO_COLINA;
      expect(Math.abs(r - boca)).toBeLessThan(0.05);
      expect(r).toBeGreaterThan(RADIO_PARED);
      expect(r).toBeLessThan(RADIO_COLINA);
    }
  });

  it('los pinos no se atraviesan', () => {
    const mundo = crearMundo(1);
    for (const pino of pinosLadera(l)) {
      const p = { x: pino.x + 0.1, z: pino.z };
      expect(mundo.limite(p, BASE_LADERA)).not.toBeNull();
      expect(Math.hypot(p.x - pino.x, p.z - pino.z)).toBeCloseTo(COPA_PINO.radio * pino.talla + CONFIG.escalador.radio, 1);
    }
  });
});
