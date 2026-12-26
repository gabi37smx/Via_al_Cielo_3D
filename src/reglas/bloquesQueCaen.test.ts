import { describe, expect, it } from 'vitest';
import { crearEscalador, hayPared, pasoEscalador, type Ordenes, type Suelo } from '../jugador/control.ts';
import { BLOQUES, DUREZA_BLOQUES, crearEstadoBloques, faseBloque, pasoBloques, sueloSinCaidos, type Bloque } from './bloquesQueCaen.ts';
import { crearDureza } from './dureza.ts';
import { PARADAS_EL_CAIRO } from './elCairo.ts';
import { PARADAS_MACHU_PICCHU } from './machuPicchu.ts';
import { PARADAS_RUSIA } from './rusia.ts';
import { PARADAS_GRECIA } from './grecia.ts';
import { PARADAS_CHINA } from './china.ts';
import { PARADAS_INDIA } from './india.ts';
import { PARADAS_MEXICO } from './mexico.ts';
import { PARADAS_MARRAKECH } from './marrakech.ts';
import { crearMundo } from './mundo.ts';
import { crearPantallas, sitioDeReaparicion } from './pantallas.ts';
import { PARADAS_RIO } from './rio.ts';
import { PARADAS_SIDNEY } from './sidney.ts';
import { PARADAS_TOKIO } from './tokio.ts';

const PASO = 1 / 60;
const QUIETO: Ordenes = { moverX: 0, moverY: 0, saltar: false, giroCamara: 0 };
const PARADAS: Record<number, readonly number[]> = { 9: PARADAS_EL_CAIRO, 10: PARADAS_TOKIO, 11: PARADAS_RIO, 12: PARADAS_SIDNEY, 13: PARADAS_MARRAKECH, 14: PARADAS_MACHU_PICCHU, 15: PARADAS_RUSIA, 16: PARADAS_GRECIA, 17: PARADAS_CHINA, 18: PARADAS_INDIA, 19: PARADAS_MEXICO };
const mundos = [1, 2, 3, 4, 5].map(crearMundo);
const subida = (m: (typeof mundos)[number], i: number) => [m.piramide, m.pagoda, m.corcovado, m.opera, m.koutoubia, m.huayna, m.sanBasilio, m.acropolis, m.muralla, m.hawa, m.kukulcan][i - 9]!.salientes;

describe('qué bloques se caen', () => {
  it('los mismos para todos los de la misma torre, y solo desde El Cairo', () => {
    expect(crearMundo(1).dificil).toEqual(mundos[0]!.dificil);
    for (const m of mundos) expect(new Set(m.dificil.bloques.map((b) => b.indice))).toEqual(new Set([9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]));
  });

  it('más o menos los que tocan en cada pantalla, y cada pantalla tiembla menos tiempo', () => {
    for (const m of mundos)
      for (const i of [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]) {
        const parte = m.dificil.bloques.filter((b) => b.indice === i).length / subida(m, i).length;
        expect(parte).toBeGreaterThan(DUREZA_BLOQUES[i]!.parte - 0.06);
        expect(parte).toBeLessThan(DUREZA_BLOQUES[i]!.parte + 0.03);
      }
    expect([9, 10, 11, 12, 13, 14, 15, 16, 17, 18].every((i) => DUREZA_BLOQUES[i]!.tiembla > DUREZA_BLOQUES[i + 1]!.tiembla)).toBe(true);
  });

  it('nunca dos seguidos, ni un descansillo, ni el primero o el último de un trozo', () => {
    for (const m of mundos)
      for (const i of [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]) {
        const s = subida(m, i);
        const trozo = (y: number) => PARADAS[i]!.findIndex((p) => y < p);
        const caen = new Set(m.dificil.bloques.filter((b) => b.indice === i).map((b) => b.id % 1000));
        for (const k of caen) {
          expect(caen.has(k + 1)).toBe(false);
          expect(s[k]!.tipo).not.toBe('descansillo');
          expect(trozo(s[k - 1]!.y)).toBe(trozo(s[k]!.y));
          expect(trozo(s[k + 1]!.y)).toBe(trozo(s[k]!.y));
        }
      }
  });

  it('ninguno en el tramo del animal grande, ni debajo de un fragmento', () => {
    for (const m of mundos) {
      for (const g of m.dificil.grandes) expect(m.dificil.bloques.some((b) => b.indice === g.indice && b.y > g.y0 && b.y <= g.y1)).toBe(false);
      for (const f of m.peligros.fragmentos) expect(m.dificil.bloques.some((b) => f.x > b.x0 && f.x < b.x1 && f.z > b.z0 && f.z < b.z1 && f.y > b.y && f.y < b.y + 2)).toBe(false);
    }
  });

  it('la caja de cada bloque es la del saliente que se pisa, y en ellos no se reaparece', () => {
    for (const m of mundos) {
      for (const b of m.dificil.bloques) {
        const [x, z] = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2];
        expect(m.suelo(x, z, b.y + 0.1)).toBeCloseTo(b.y, 6);
        expect(m.suelo.grosor!(x, z, b.y)).toBeCloseTo(b.grosor, 6);
      }
      for (const p of crearPantallas(m).slice(9))
        for (let y = p.base; y < p.meta; y += 10) {
          const s = sitioDeReaparicion(p, y, 0);
          expect(m.dificil.bloques.some((b) => Math.abs(b.y - s.y) < 1e-6)).toBe(false);
        }
    }
  });
});

describe('un bloque que se cae', () => {
  const bloque: Bloque = { id: 9001, indice: 9, x0: -1, x1: 1, z0: -1, z1: 1, y: 5, grosor: 0.6, tiembla: 1 };
  const mundo: Suelo = Object.assign((x: number, z: number, techo: number) => (Math.abs(x) <= 1 && Math.abs(z) <= 1 && techo >= 5 ? 5 : techo >= 0 ? 0 : -Infinity), { grosor: (_x: number, _z: number, arriba: number) => (arriba === 5 ? 0.6 : 0) });
  const libre = () => null;

  it('al pisarlo tiembla, se cae, y a los 3 s vuelve', () => {
    const st = crearEstadoBloques([bloque]);
    const suelo = sueloSinCaidos(mundo, st);
    const e = crearEscalador(0, 5, 0);
    expect(pasoBloques(st, e, PASO).tiemblan).toEqual([bloque]);
    let cae = 0;
    let vuelve = 0;
    for (let t = 0; t < 6; t += PASO) {
      const r = pasoBloques(st, e, PASO);
      if (r.caen.length) cae = t;
      if (r.vuelven.length) vuelve = t;
      pasoEscalador(e, QUIETO, suelo, PASO, libre);
    }
    expect(cae).toBeCloseTo(1, 1);
    expect(vuelve - cae).toBeCloseTo(BLOQUES.vuelve, 1);
    expect(e.y).toBe(0);
    expect(suelo(0, 0, 6)).toBe(5);
  });

  it('mientras está caído no se pisa ni choca, y el de otro jugador sigue ahí', () => {
    const st = crearEstadoBloques([bloque]);
    const otro = crearEstadoBloques([bloque]);
    st.tocados.set(bloque.id, 2);
    expect(sueloSinCaidos(mundo, st)(0, 0, 6)).toBe(0);
    expect(hayPared(sueloSinCaidos(mundo, st), 0, 0, 4)).toBe(false);
    expect(sueloSinCaidos(mundo, otro)(0, 0, 6)).toBe(5);
    expect(sueloSinCaidos(mundo, st).falta!(0, 0, 5)).toBe(true);
  });

  it('se cae aunque se salte de él, y no vuelve mientras haya alguien en su sitio', () => {
    const st = crearEstadoBloques([bloque]);
    pasoBloques(st, crearEscalador(0, 5, 0), PASO);
    const debajo = crearEscalador(0.2, 4, 0); // (flotando ahí: solo se mira su sitio)
    debajo.enSuelo = false;
    for (let t = 0; t < 8; t += PASO) pasoBloques(st, debajo, PASO);
    expect(faseBloque(st, bloque).fase).toBe('caido');
    debajo.y = 0;
    for (let t = 0; t < 1; t += PASO) pasoBloques(st, debajo, PASO);
    expect(faseBloque(st, bloque).fase).toBe('quieto');
  });

  it('colgado de él también tiembla y, al caerse, se suelta', () => {
    const st = crearEstadoBloques([bloque]);
    const e = crearEscalador(0, 3.3, -1.35);
    e.enSuelo = false;
    e.agarre = { y: 5, dx: 0, dz: 1, colgadoX: 0, colgadoY: 3.3, colgadoZ: -1.35, arribaX: 0, arribaZ: -0.5 };
    expect(pasoBloques(st, e, PASO).tiemblan).toHaveLength(1);
    for (let t = 0; t < 1.1; t += PASO) pasoBloques(st, e, PASO);
    expect(e.agarre).toBeNull();
    expect(e.postura).toBe('cayendo');
  });

  it('sin bloques, el suelo es el mismo del mundo (las 9 primeras pantallas no pagan nada)', () => {
    expect(sueloSinCaidos(mundo, crearEstadoBloques([]))).toBe(mundo);
    expect(crearDureza(mundos[0]!).suelo.resbala).toBeDefined();
  });
});
