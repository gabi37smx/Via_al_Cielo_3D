/*
 * Nada te cambia de sitio de golpe (decisión 134): ni entrando entre la
 * cáscara y el cristal del Palau (12,6 m en un paso), ni cayendo en paracaídas
 * encima de un edificio, del tren o del agua (hasta 27 m).
 */
import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config.ts';
import { crearEscalador, pasoEscalador } from '../jugador/control.ts';
import { BASE_LADERA, aMundo, pinosLadera } from './ladera.ts';
import { ESTACION_MADRID, SUELO_MADRID, TREN_MADRID, acortarTorres, aMundoMadrid, plantaTorre } from './madrid.ts';
import { crearMundo } from './mundo.ts';
import { SUELO_PALAU, fueraDelPalau, frenteCascaras } from './palau.ts';
import { BORDILLO, ESTACION, ESTANQUES, HEMISFERIC, MARQUESINA, MUSEU, SUELO_VALENCIA, TEJADO_ESTACION, TEJADO_MUSEU, TREN, aMundoValencia, alturaHemisferic, libreEnValencia } from './valencia.ts';

const mundo = crearMundo(1);
const PASO = 1 / 60;

/** Cae en vertical desde `alto` m sobre `y0`: dónde queda y lo más que se ha movido de lado en un paso. */
function caer(x: number, z: number, y0: number, alto: number, segundos = 12) {
  const e = crearEscalador(x, y0 + alto, z);
  e.enSuelo = false;
  e.saltosAereos = 0;
  let tiron = 0;
  for (let t = 0; t < segundos; t += PASO) {
    const antes = { x: e.x, z: e.z };
    pasoEscalador(e, { moverX: 0, moverY: 0, saltar: false, giroCamara: 0 }, mundo.suelo, PASO, mundo.limite);
    tiron = Math.max(tiron, Math.hypot(e.x - antes.x, e.z - antes.z));
  }
  return { e, tiron };
}

describe('el frente del Palau', () => {
  it('rozar la vidriera, la cáscara o el casco no mueve más de lo que se ha metido', () => {
    const paso = 0.1;
    let peor = 0;
    for (const h of [0, 1.2, 5, 20]) {
      for (let x = 24; x <= 40; x += 0.2) {
        for (let z = 24; z <= 46; z += 0.2) {
          for (const lado of [-1, 1]) {
            if (fueraDelPalau({ x, z: z * lado }, SUELO_PALAU + h)) continue;
            for (let a = 0; a < 8; a++) {
              const p = { x: x + Math.cos((a * Math.PI) / 4) * paso, z: z * lado + Math.sin((a * Math.PI) / 4) * paso };
              const antes = { ...p };
              fueraDelPalau(p, SUELO_PALAU + h);
              peor = Math.max(peor, Math.hypot(p.x - antes.x, p.z - antes.z));
            }
          }
        }
      }
    }
    expect(peor).toBeLessThan(0.35);
  });

  it('entre la cáscara y el casco se para en la vidriera', () => {
    const f = frenteCascaras(1.2);
    const p = { x: f.x + 0.05, z: -(f.zCascara + f.zCasco) / 2 };
    expect(fueraDelPalau(p, SUELO_PALAU + 1.2)).toEqual({ nx: 1, nz: 0 });
    expect(p.x).toBeCloseTo(f.x - CONFIG.escalador.radio);
  });
});

describe('caer encima de algo en Valencia', () => {
  const medio = (r: { x0: number; x1: number; z0: number; z1: number }) => aMundoValencia((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2);
  const sitios = [
    ['el Museu', medio(MUSEU), TEJADO_MUSEU.alto],
    ['el edificio de la estación', medio(ESTACION.edificio), TEJADO_ESTACION.alto],
    ['la marquesina', medio(MARQUESINA), ESTACION.altoMarquesina + MARQUESINA.grosor],
    ['el techo del tren', aMundoValencia((ESTACION.tren.x0 + ESTACION.tren.x1) / 2, ESTACION.tren.z0 + 0.5), TREN.alto],
  ] as const;
  for (const [nombre, { x, z }, alto] of sitios) {
    it(`${nombre}: se queda de pie en su tejado`, () => {
      const { e, tiron } = caer(x, z, SUELO_VALENCIA, alto + 8);
      expect(e.enSuelo).toBe(true);
      expect(e.y - SUELO_VALENCIA).toBeCloseTo(alto, 3);
      expect(tiron).toBeLessThan(0.3);
    });
  }

  it('el Hemisfèric: se queda en lo alto de la cúpula, que es como se dibuja', () => {
    const { x, z } = aMundoValencia(HEMISFERIC.x, HEMISFERIC.z);
    expect(alturaHemisferic(HEMISFERIC.x, HEMISFERIC.z)).toBeCloseTo(HEMISFERIC.base + HEMISFERIC.alto);
    const { e } = caer(x, z, SUELO_VALENCIA, 25);
    expect(e.y - SUELO_VALENCIA).toBeCloseTo(HEMISFERIC.base + HEMISFERIC.alto, 1);
  });

  it('al agua: llega a la orilla, arrastrado y no de golpe', () => {
    const r = ESTANQUES[1]!;
    const { x, z } = medio(r);
    const { e, tiron } = caer(x, z, SUELO_VALENCIA, 20);
    expect(tiron).toBeLessThan(0.35);
    expect(libreEnValencia(e.x, e.z)).toBe(true);
    expect(e.y - SUELO_VALENCIA).toBeCloseTo(BORDILLO.alto);
  });
});

describe('en Madrid y en la montaña', () => {
  it('cayendo sobre el tren de Madrid, se queda en su techo', () => {
    const { x, z } = aMundoMadrid(30, (TREN_MADRID.z0 + TREN_MADRID.z1) / 2);
    const { e, tiron } = caer(x, z, SUELO_MADRID, 6);
    expect(e.y).toBeCloseTo(ESTACION_MADRID.fondo + TREN.alto, 3);
    expect(tiron).toBeLessThan(0.3);
  });

  it('pegado a la torre que se echa encima, la cámara no queda en la fachada', () => {
    const h = 4.5;
    const x = plantaTorre(-1, h).x1 + 0.2;
    const m = { ...aMundoMadrid(x, 0), y: SUELO_MADRID + h };
    const c = { ...aMundoMadrid(x, -9.5), y: SUELO_MADRID + h + 1.2 };
    const t = acortarTorres(m, c);
    expect(t).toBeGreaterThan(0);
    expect(t).toBeLessThan(1);
    expect(x - plantaTorre(-1, h + 1.2 * t).x1).toBeGreaterThan(0.1);
    // Lejos de la torre, entera.
    expect(acortarTorres({ ...m, ...aMundoMadrid(0, 0) }, { ...c, ...aMundoMadrid(0, -9.5) })).toBe(1);
  });

  it('encima de un pino, resbala por la copa', () => {
    const l = mundo.ladera;
    expect(aMundo(l, 0, 0)).toBeDefined();
    for (const p of pinosLadera(l).slice(0, 10)) expect(caer(p.x + 0.05, p.z, BASE_LADERA, 14).tiron).toBeLessThan(1);
  });
});
