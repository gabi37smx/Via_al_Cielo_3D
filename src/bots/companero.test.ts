import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config.ts';
import { crearEscalador } from '../jugador/control.ts';
import type { Limite } from '../reglas/ladera.ts';
import { crearMundo } from '../reglas/mundo.ts';
import { limitePozo } from '../reglas/ladera.ts';
import { simularSubida } from './simulacion.ts';
import { SUELO_NUEVA_YORK, aMundoNuevaYork } from '../reglas/nuevaYorkMarco.ts';
import { crearCompanero, pasoCompanero, sitioDetras, type Companero } from './companero.ts';

// Un sitio de prueba: suelo plano a 0, con una pared (x de 4 a 6, z de -1 a 1) de 3 m que choca y se pisa arriba.
const PARED = { x0: 4, x1: 6, z0: -1, z1: 1 };
const dentro = (x: number, z: number) => x >= PARED.x0 && x <= PARED.x1 && z >= PARED.z0 && z <= PARED.z1;
const suelo = Object.assign((x: number, z: number, techo: number) => (dentro(x, z) && techo >= 3 ? 3 : 0), { grosor: () => 0 });
const r = CONFIG.escalador.radio;
const limite: Limite = (p, y) => {
  if (y >= 3 || p.x < PARED.x0 - r || p.x > PARED.x1 + r || p.z < PARED.z0 - r || p.z > PARED.z1 + r) return null;
  const opciones = [
    { d: p.x - (PARED.x0 - r), x: PARED.x0 - r, z: p.z, n: { nx: 1, nz: 0 } },
    { d: PARED.x1 + r - p.x, x: PARED.x1 + r, z: p.z, n: { nx: -1, nz: 0 } },
    { d: p.z - (PARED.z0 - r), x: p.x, z: PARED.z0 - r, n: { nx: 0, nz: 1 } },
    { d: PARED.z1 + r - p.z, x: p.x, z: PARED.z1 + r, n: { nx: 0, nz: -1 } },
  ].sort((a, b) => a.d - b.d)[0]!;
  p.x = opciones.x;
  p.z = opciones.z;
  return opciones.n;
};
const PASO = 1 / 60;
const pasos = (c: Companero, j: ReturnType<typeof crearEscalador>, n: number, fragmentos = [] as { id: number; x: number; y: number; z: number }[]) => {
  const todos = [];
  for (let i = 0; i < n; i++) todos.push(pasoCompanero(c, j, suelo, limite, PASO, fragmentos));
  return todos;
};

describe('el lobo compañero (decisión 094)', () => {
  it('te sigue andando y se queda detrás de ti; quieto un rato, se sienta', () => {
    const j = crearEscalador(0, 0, -10);
    j.orientacion = Math.PI / 2; // mira a +x: detrás es -x
    const c = crearCompanero(-8, 0, -10);
    c.estado = 'sigue';
    pasos(c, j, 240);
    const d = sitioDetras(j, suelo);
    expect(Math.hypot(c.cuerpo.x - d.x, c.cuerpo.z - d.z)).toBeLessThan(CONFIG.companero.cerca + 0.2);
    expect(c.estado).toBe('sentado');
  });

  it('no atraviesa las paredes: andando hacia ti con una pared en medio, choca', () => {
    const j = crearEscalador(9, 0, 0);
    j.orientacion = Math.PI / 2;
    const c = crearCompanero(1, 0, 0);
    for (let i = 0; i < 120; i++) {
      pasoCompanero(c, j, suelo, limite, PASO, []);
      expect(dentro(c.cuerpo.x, c.cuerpo.z) && c.cuerpo.y < 3).toBe(false);
    }
  });

  it('si subes a algo alto (3 m), salta hasta ti en un arco y cae a tu lado', () => {
    const j = crearEscalador(5, 3, 0);
    j.orientacion = Math.PI / 2;
    const c = crearCompanero(0, 0, 0);
    const sucesos = pasos(c, j, 90);
    expect(sucesos.some((s) => s.salta)).toBe(true);
    expect(sucesos.some((s) => s.aterriza)).toBe(true);
    expect(c.cuerpo.y).toBeCloseTo(3, 5);
    expect(Math.hypot(c.cuerpo.x - j.x, c.cuerpo.z - j.z)).toBeLessThan(CONFIG.companero.detras + 0.5);
  });

  it('colgado de un borde o en el aire, te espera: salta cuando ya estás de pie', () => {
    const j = crearEscalador(5, 3, 0);
    j.enSuelo = false;
    const c = crearCompanero(0, 0, 0);
    expect(pasos(c, j, 30).some((s) => s.salta)).toBe(false);
    j.enSuelo = true;
    expect(pasos(c, j, 2).some((s) => s.salta)).toBe(true);
  });

  it('sigue tu rastro por una escalera: un saltito en cada escalón, sin meterse en ellos ni dar saltos de golpe hasta ti', () => {
    // Escalones de 1 m cada 2 m (x de 2 a 4 a 1 m, de 4 a 6 a 2 m, de 6 en adelante a 3 m), con su pared.
    const altoEn = (x: number) => Math.min(Math.max(Math.floor(x / 2), 0), 3);
    const sueloEscalera = Object.assign((x: number, z: number, techo: number) => {
      let h = Math.abs(z) < 3 ? altoEn(x) : 0;
      while (h > 0 && h > techo) h--;
      return h;
    }, { grosor: () => 0 });
    const limiteEscalera: Limite = (p, y) => {
      for (let k = 1; k <= 3; k++) {
        if (Math.abs(p.z) < 3 && y < k - 0.01 && p.x > 2 * k - r && p.x < 2 * k + r) {
          p.x = 2 * k - r;
          return { nx: 1, nz: 0 };
        }
      }
      return null;
    };
    const j = crearEscalador(0.5, 0, 0);
    j.orientacion = Math.PI / 2;
    const c = crearCompanero(-3, 0, 0, Math.PI / 2);
    let saltos = 0;
    for (let i = 0; i < 60 * 8; i++) {
      // El jugador sube la escalera a 2 m/s (de pie en cada escalón) y luego se queda arriba.
      const x = Math.min(0.5 + (i / 60) * 2, 8.5);
      Object.assign(j, { x, y: altoEn(x) });
      const suc = pasoCompanero(c, j, sueloEscalera, limiteEscalera, PASO, []);
      if (suc.salta) {
        saltos++;
        // Cada saltito, corto: de un escalón al siguiente, no de golpe hasta ti.
        expect(c.salto!.hasta.y - c.salto!.desde.y).toBeLessThanOrEqual(1.01);
      }
      if (!c.salto) expect(c.cuerpo.y).toBeGreaterThanOrEqual(altoEn(c.cuerpo.x) - 0.05);
    }
    expect(saltos).toBeGreaterThanOrEqual(3);
    expect(c.cuerpo.y).toBeCloseTo(3, 3);
    expect(Math.hypot(c.cuerpo.x - j.x, c.cuerpo.z - j.z)).toBeLessThan(CONFIG.companero.arrancar + 0.5);
  });

  it('cerca de ti no va a trompicones: si te mueves un poco, no arranca', () => {
    const j = crearEscalador(0, 0, 0);
    const c = crearCompanero(0, 0, -CONFIG.companero.detras);
    pasos(c, j, 60);
    const antes = { x: c.cuerpo.x, z: c.cuerpo.z };
    j.z += 0.8; // un pasito
    pasos(c, j, 60);
    expect(Math.hypot(c.cuerpo.x - antes.x, c.cuerpo.z - antes.z)).toBeLessThan(0.05);
  });

  it('muy lejos (un viaje, un Portal), aparece detrás de ti', () => {
    const j = crearEscalador(300, 0, -200);
    const c = crearCompanero(0, 0, 0);
    const [s] = pasos(c, j, 1);
    expect(s!.aparece).toBe(true);
    expect(Math.hypot(c.cuerpo.x - j.x, c.cuerpo.z - j.z)).toBeLessThan(CONFIG.companero.detras + 0.01);
  });

  it('huele un fragmento cerca que no has cogido: se para mirando hacia él, y solo avisa una vez', () => {
    const j = crearEscalador(0, 0, -10);
    const c = crearCompanero(0, 0, -12);
    const fragmentos = [{ id: 7, x: 10, y: 1, z: -10 }, { id: 8, x: 100, y: 1, z: -10 }];
    const sucesos = pasos(c, j, 200, fragmentos);
    expect(sucesos.filter((s) => s.huele !== undefined).map((s) => s.huele)).toEqual([7]);
    expect(c.olidos.has(8)).toBe(false);
    const c2 = crearCompanero(0, 0, -12);
    pasos(c2, j, 5, fragmentos);
    expect(c2.estado).toBe('olfatea');
    expect(Math.cos(c2.cuerpo.orientacion - Math.atan2(10 - c2.cuerpo.x, -10 - c2.cuerpo.z))).toBeGreaterThan(0.99);
  });

  it('en el mundo de verdad: sigue al jugador por la plaza de Nueva York sin meterse en nada', () => {
    const m = crearMundo(1);
    const p = aMundoNuevaYork(0, -60);
    const j = crearEscalador(p.x, SUELO_NUEVA_YORK, p.z);
    const c = crearCompanero(p.x + 3, SUELO_NUEVA_YORK, p.z);
    for (let i = 0; i < 600; i++) {
      // El jugador anda en círculo por la plaza.
      const a = i / 120;
      const q = aMundoNuevaYork(Math.sin(a) * 8, -60 + Math.cos(a) * 8);
      Object.assign(j, { x: q.x, z: q.z, orientacion: a + Math.PI / 2 });
      pasoCompanero(c, j, m.suelo, m.limite, PASO, []);
      const p2 = { x: c.cuerpo.x, z: c.cuerpo.z };
      m.limite(p2, c.cuerpo.y);
      expect(Math.hypot(p2.x - c.cuerpo.x, p2.z - c.cuerpo.z)).toBeLessThan(0.1);
    }
    expect(Math.hypot(c.cuerpo.x - j.x, c.cuerpo.z - j.z)).toBeLessThan(6);
  });

  // Gabi (4-dic): «va muy a saltos, es muy brusco». Detrás de un escalador del ordenador que sube de verdad (decisión 096).
  for (const tramo of [0, 5]) {
    it(`sube detrás de ti la pantalla ${tramo + 1} entera: cerca, sin meterse en nada y casi sin aparecer de golpe`, () => {
      let c: Companero | null = null;
      let aparece = 0;
      let dentro = 0;
      let seguidos = 0;
      let lejos = 0;
      let n = 0;
      const r = simularSubida(1, {
        tramo,
        traza: (e, _t, sitio) => {
          const lim = sitio.limite ?? limitePozo;
          c ??= crearCompanero(e.x, e.y, e.z - 2, e.orientacion);
          if (pasoCompanero(c, e, sitio.suelo, lim, PASO, []).aparece) aparece++;
          if (!c.salto) {
            const p = { x: c.cuerpo.x, z: c.cuerpo.z };
            lim(p, c.cuerpo.y);
            seguidos = Math.hypot(p.x - c.cuerpo.x, p.z - c.cuerpo.z) > 0.1 ? seguidos + 1 : 0;
            if (seguidos >= 3) dentro++;
          }
          lejos += Math.hypot(c.cuerpo.x - e.x, c.cuerpo.y - e.y, c.cuerpo.z - e.z);
          n++;
        },
      });
      expect(r.llego).toBe(true);
      expect(dentro).toBe(0);
      expect(aparece).toBeLessThanOrEqual(1);
      expect(lejos / n).toBeLessThan(5);
    });
  }

  it('en La Expedición te lleva a la pieza rodeando lo que le corta el paso, y allí la olfatea (decisión 111)', () => {
    const j = crearEscalador(7, 0, 3);
    const c = crearCompanero(0, 0, 0);
    c.guia = { x: 10, y: 1, z: 0 };
    const sucesos = pasos(c, j, 60 * 12);
    const e = c.cuerpo;
    expect(Math.hypot(e.x - 10, e.z)).toBeLessThan(CONFIG.companero.guiaLlega + 0.2);
    expect(e.y).toBeCloseTo(0, 5); // por el suelo, no por encima de la pared
    expect(c.estado).toBe('olfatea');
    expect(sucesos.filter((s) => s.enLaGuia).length).toBe(1);
  });

  it('si te quedas atrás, te espera', () => {
    const j = crearEscalador(-3, 0, 0);
    const c = crearCompanero(0, 0, 4);
    c.guia = { x: 40, y: 1, z: 4 };
    pasos(c, j, 60 * 10);
    expect(Math.hypot(c.cuerpo.x - j.x, c.cuerpo.z - j.z)).toBeLessThan(CONFIG.companero.guiaEspera + 1);
    expect(c.estado).toBe('sentado');
  });
});

