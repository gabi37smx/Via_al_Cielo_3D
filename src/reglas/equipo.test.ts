import { describe, expect, it } from 'vitest';
import { crearEscalador, macizoEnElCentro, type Escalador, type Ordenes, type Suelo } from '../jugador/control.ts';
import { CUERDA, PIOLETS, ciudadNueva, crearEquipo, pasoConEquipo, puedeTrepar, soltarEquipo, type Equipo, type PasoEquipo } from './equipo.ts';
import type { Limite } from './ladera.ts';
import { crearMundo } from './mundo.ts';
import { crearPantallas } from './pantallas.ts';

const PASO = 1 / 60;
const QUIETO: Ordenes = { moverX: 0, moverY: 0, saltar: false, giroCamara: 0 };
const TREPANDO: Ordenes = { ...QUIETO, escalar: true };

// Una pared lisa en z = 0 (la roca, hacia +z) con un saliente a 30 m; el suelo, a 0.
const SALIENTE = { x: 0, y: 30, z: -1 };
const enSaliente = (x: number, z: number) => Math.abs(x) <= 1.2 && z >= -2 && z <= 0;
const suelo: Suelo = Object.assign((x: number, z: number, techo: number) => (enSaliente(x, z) && SALIENTE.y <= techo ? SALIENTE.y : 0), {
  grosor: (x: number, z: number, arriba: number) => (enSaliente(x, z) && Math.abs(arriba - SALIENTE.y) < 0.01 ? 0.5 : 0),
});
const pared: Limite = (p) => {
  if (p.z <= -0.4) return null;
  p.z = -0.4;
  return { nx: 0, nz: 1 };
};

function enElSaliente(con: 'cuerda' | 'piolets', donde: Suelo = suelo): { q: Equipo; e: Escalador; paso: (o?: Ordenes) => PasoEquipo } {
  const q = crearEquipo([SALIENTE]);
  q.tieneCuerda = con === 'cuerda';
  q.tienePiolets = con === 'piolets';
  const e = crearEscalador(SALIENTE.x, SALIENTE.y, SALIENTE.z);
  const paso = (o: Ordenes = QUIETO) => pasoConEquipo(q, e, o, donde, PASO, pared).equipo;
  for (let i = 0; i < 5; i++) paso();
  return { q, e, paso };
}
/** Se tira del saliente hacia fuera, de espaldas a él (si no, se agarraría a su borde). */
function tirarse(e: Escalador) {
  Object.assign(e, { z: -3, vy: 1, enSuelo: false, orientacion: Math.PI });
}
function hasta(paso: (o?: Ordenes) => PasoEquipo, o: Ordenes, ok: (r: PasoEquipo) => boolean, segundos = 12): number {
  for (let t = 0; t < segundos; t += PASO) if (ok(paso(o))) return t;
  return Infinity;
}

describe('la cuerda (decisión 143)', () => {
  it('te engancha al caer del saliente, te deja colgando y con adelante se vuelve arriba', () => {
    const { q, e, paso } = enElSaliente('cuerda');
    tirarse(e);
    expect(hasta(paso, QUIETO, (r) => r.cuerda === 'engancha')).toBeLessThan(3);
    expect(q.usos).toBe(CUERDA.usos - 1);
    for (let i = 0; i < 120; i++) paso();
    expect(e.postura).toBe('cuerda');
    const y = e.y;
    for (let i = 0; i < 60; i++) paso();
    expect(e.y).toBeCloseTo(y, 5);
    expect(hasta(paso, { ...QUIETO, moverY: 1 }, (r) => r.cuerda === 'arriba')).toBeLessThan(12);
    for (let i = 0; i < 120; i++) paso();
    expect(e.enSuelo).toBe(true);
    expect(e.y).toBe(SALIENTE.y);
  });

  it('con saltar te sueltas, y no vuelve a engancharte hasta pisar algo', () => {
    const { q, e, paso } = enElSaliente('cuerda');
    tirarse(e);
    hasta(paso, QUIETO, (r) => r.cuerda === 'engancha');
    for (let i = 0; i < 60; i++) paso();
    expect(paso({ ...QUIETO, saltar: true }).cuerda).toBe('suelta');
    expect(hasta(paso, QUIETO, (r) => r.cuerda === 'engancha')).toBe(Infinity);
    expect(e.enSuelo).toBe(true);
    expect(e.y).toBe(0);
    expect(q.usos).toBe(CUERDA.usos - 1);
  });

  it('aguanta 3 caídas en cada ciudad; en la siguiente, otras 3', () => {
    const { q, e, paso } = enElSaliente('cuerda');
    const caer = () => {
      Object.assign(e, { ...SALIENTE, vx: 0, vy: 0, vz: 0, enSuelo: true, agarre: null });
      paso();
      paso();
      tirarse(e);
      return hasta(paso, QUIETO, (r) => r.cuerda === 'engancha', 4) < Infinity;
    };
    expect([caer(), caer(), caer(), caer()]).toEqual([true, true, true, false]);
    ciudadNueva(q);
    expect(q.usos).toBe(CUERDA.usos);
    expect(caer()).toBe(true);
  });

  it('sin comprarla no hace nada, y no se ata a un bloque que se está cayendo', () => {
    const sin = enElSaliente('piolets');
    tirarse(sin.e);
    expect(hasta(sin.paso, QUIETO, (r) => r.cuerda === 'engancha', 5)).toBe(Infinity);
    const tiembla: Suelo = Object.assign((x: number, z: number, techo: number) => suelo(x, z, techo), { grosor: suelo.grosor!, tiembla: (_x: number, _z: number, y: number) => y === SALIENTE.y });
    const con = enElSaliente('cuerda', tiembla);
    tirarse(con.e);
    expect(hasta(con.paso, QUIETO, (r) => r.cuerda === 'engancha', 5)).toBe(Infinity);
  });

  it('si te llevan a otro sitio (un viaje, reaparecer) te suelta', () => {
    const { q, e, paso } = enElSaliente('cuerda');
    tirarse(e);
    hasta(paso, QUIETO, (r) => r.cuerda === 'engancha');
    Object.assign(e, { x: 500, y: 0, z: -50 });
    paso();
    expect(q.cuerda).toBeNull();
    expect(hasta(paso, QUIETO, (r) => r.cuerda === 'engancha', 3)).toBe(Infinity);
    expect(e.x).toBeCloseTo(500, 0);
  });
});

describe('los piolets (decisión 143)', () => {
  // La misma pared, pero muy alta y con un saliente cada 8 m, en zigzag.
  const apoyos = Array.from({ length: 30 }, (_, i) => ({ x: i % 2 ? 3 : 0, y: i * 8, z: -1 }));
  const en = (a: { x: number; z: number }, x: number, z: number) => Math.abs(x - a.x) <= 1 && z >= -2 && z <= 0;
  const torre: Suelo = Object.assign((x: number, z: number, techo: number) => apoyos.reduce((s, a) => (en(a, x, z) && a.y <= techo ? Math.max(s, a.y) : s), 0), {
    grosor: (x: number, z: number, arriba: number) => (apoyos.some((a) => en(a, x, z) && Math.abs(a.y - arriba) < 0.01) ? 0.5 : 0),
  });
  const nuevo = () => {
    const q = crearEquipo(apoyos);
    q.tienePiolets = true;
    const e = crearEscalador(0, 0, -1);
    e.orientacion = 0; // mirando a la pared
    return { q, e, paso: (o: Ordenes = TREPANDO) => pasoConEquipo(q, e, o, torre, PASO, pared).equipo };
  };

  it('manteniendo la tecla trepa unos 50 m, acaba en una repisa y en 4 s está listo', () => {
    const { q, e, paso } = nuevo();
    const subiendo = hasta(paso, TREPANDO, (r) => r.piolets === 'agotado', 60);
    expect(e.y).toBeGreaterThan(PIOLETS.metros * 0.7);
    expect(e.y).toBeLessThan(PIOLETS.metros * 1.2);
    // Aunque se suelte la tecla, va solo a la repisa.
    expect(hasta(paso, QUIETO, () => e.enSuelo && !q.piolets, 15)).toBeLessThan(15);
    expect(apoyos.some((a) => a.y === e.y)).toBe(true);
    expect(e.y).toBeGreaterThan(PIOLETS.metros * 0.6);
    // Cansado, no trepa; y descansa lo que pidió Gabi: unos 4 s, nunca más de 5.
    expect(puedeTrepar(q, e, pared)).toBe(false);
    const descanso = hasta(paso, QUIETO, (r) => r.piolets === 'listos', 10);
    expect(descanso).toBeGreaterThan(PIOLETS.descanso - 0.5);
    expect(descanso).toBeLessThan(5);
    // Se gana seguridad, no velocidad: con el descanso, no más deprisa que quien salta bien.
    expect(e.y / (subiendo + descanso)).toBeLessThan(3.3);
  });

  it('soltando la tecla a medias, o saltando, se suelta', () => {
    for (const o of [QUIETO, { ...TREPANDO, saltar: true }]) {
      const { q, e, paso } = nuevo();
      for (let i = 0; i < 150; i++) paso();
      expect(q.piolets).not.toBeNull();
      expect(e.postura).toBe('piolets');
      paso(o);
      expect(q.piolets).toBeNull();
    }
  });

  it('sin comprarlos, o lejos de la subida, no se trepa', () => {
    const sin = nuevo();
    sin.q.tienePiolets = false;
    for (let i = 0; i < 200; i++) sin.paso();
    expect(sin.e.y).toBe(0);
    const lejos = nuevo();
    lejos.e.x = 60;
    expect(puedeTrepar(lejos.q, lejos.e, pared)).toBe(false);
    for (let i = 0; i < 200; i++) lejos.paso();
    expect(lejos.e.y).toBe(0);
  });
});

describe('la cuerda y los piolets en las pantallas de verdad', () => {
  const mundo = crearMundo(1);
  const pantallas = crearPantallas(mundo);
  const apoyos = pantallas.flatMap((p) => p.apoyos);
  it.each(pantallas.map((p, i) => [i + 1, p] as const))('pantalla %i: se trepa hasta una repisa y la cuerda devuelve arriba, sin meterse en la roca', (_, p) => {
    const lista = p.apoyos.filter((a, i) => a.y < p.meta - 12 && i % 8 === 2);
    let trepadas = 0;
    let llegan = 0;
    let enganches = 0;
    for (const a of lista) {
      // Los piolets, hacia la pared más cercana.
      let cerca = { d: Infinity, o: 0 };
      for (let k = 0; k < 16; k++) {
        const o = (k * Math.PI) / 8;
        for (let d = 0.1; d < Math.min(3, cerca.d); d += 0.1) if (mundo.limite({ x: a.x + Math.sin(o) * d, z: a.z + Math.cos(o) * d }, a.y + 0.1)) cerca = { d, o };
      }
      const q = crearEquipo(apoyos);
      q.tienePiolets = q.tieneCuerda = true;
      let e = crearEscalador(a.x, a.y, a.z);
      e.orientacion = cerca.o;
      let empezo = false;
      for (let t = 0; t < 30; t += PASO) {
        const r = pasoConEquipo(q, e, TREPANDO, mundo.suelo, PASO, mundo.limite).equipo;
        if (r.piolets === 'empieza') empezo = true;
        if (q.piolets) expect(macizoEnElCentro(mundo.suelo, e.x, e.z, e.y)).toBeNull();
        if (r.piolets === 'repisa') {
          llegan++;
          break;
        }
      }
      if (empezo) trepadas++;
      // La cuerda: un empujón hacia fuera.
      soltarEquipo(q);
      e = crearEscalador(a.x, a.y, a.z);
      for (let i = 0; i < 5; i++) pasoConEquipo(q, e, QUIETO, mundo.suelo, PASO, mundo.limite);
      const o = cerca.o + Math.PI;
      Object.assign(e, { vx: Math.sin(o) * 6, vz: Math.cos(o) * 6, vy: 5, enSuelo: false, orientacion: o });
      const fuera: Ordenes = { ...QUIETO, moverY: 1, giroCamara: o + Math.PI };
      let colgado = false;
      for (let t = 0; t < 14; t += PASO) {
        const r = pasoConEquipo(q, e, fuera, mundo.suelo, PASO, mundo.limite).equipo;
        if (r.cuerda === 'engancha') colgado = true;
        if (r.cuerda === 'arriba') {
          enganches++;
          colgado = false;
          break;
        }
      }
      expect(colgado, `colgado sin llegar arriba desde ${a.y.toFixed(1)} m`).toBe(false);
    }
    // Quien empieza a trepar, casi siempre llega (alguna vez no hay pared, como entre los arcos de la Eiffel).
    expect(llegan).toBeGreaterThanOrEqual(trepadas - 1);
    expect(trepadas).toBeGreaterThan(lista.length / 2);
    expect(enganches).toBeGreaterThan(0);
  });
});
