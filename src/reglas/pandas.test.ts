import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config.ts';
import { ACECHO } from './acecho.ts';
import { ADARVES_CHINA, SUELO_CHINA, generarMuralla } from './china.ts';
import { crearMundo } from './mundo.ts';
import { PANDAS, crearRodar, generarPandas, golpeaPanda, maneraPanda, pandaCerca, pasoRodar, posicionPanda, reiniciarRodar } from './pandas.ts';
import { crearPartida, pasoPartida } from './partida.ts';

describe('los pandas de China (decisión 151)', () => {
  const t = generarMuralla(7);
  const pandas = generarPandas(7, t);
  const P = PANDAS;

  it('andan por el pueblo y uno por cada adarve, en todas las semillas; quitan 20', () => {
    expect(P.danio).toBe(20);
    for (let s = 1; s <= 10; s++) {
      const lista = generarPandas(s, generarMuralla(s));
      expect(lista.filter((c) => c.y === SUELO_CHINA).length, `semilla ${s}`).toBe(P.enElPueblo);
      for (const a of ADARVES_CHINA) expect(lista.filter((c) => c.y === a.y).length, `semilla ${s}`).toBe(1);
      expect(new Set(lista.map((c) => c.id)).size).toBe(lista.length);
    }
    expect(generarPandas(7, t)).toEqual(pandas);
  });

  it('un trecho andando, se sientan a comer y otro trecho; siempre sobre lo que se pisa y sin girar de golpe', () => {
    const m = crearMundo(7);
    for (const c of pandas) {
      let quieto = 0;
      let antes = posicionPanda(c, 0);
      for (let i = 1; i < 60 * 40; i++) {
        const p = posicionPanda(c, i / 60);
        const d = Math.hypot(p.x - antes.x, p.z - antes.z);
        expect(d * 60).toBeLessThan(CONFIG.escalador.velocidadCorrerSolo);
        if (p.paso < 0 && antes.paso < 0) {
          expect(d).toBeCloseTo(0, 9);
          quieto++;
        }
        const g = p.rumbo - antes.rumbo;
        expect(Math.abs(Math.atan2(Math.sin(g), Math.cos(g)))).toBeLessThan(0.15);
        if (i % 20 === 0) expect(m.suelo(p.x, p.z, c.y + 0.01)).toBeCloseTo(c.y, 6);
        antes = p;
      }
      expect(quieto / (60 * 40)).toBeGreaterThan(0.3);
    }
  });

  it('cuando te ven, vienen despacio (hechos una bola, no); golpean una vez, saltando se les pasa por encima y se les oye cerca', () => {
    const c = pandas[0]!;
    expect(maneraPanda().rapidez).toBe(ACECHO.panda.rapidez);
    expect(maneraPanda(true).rapidez).toBe(0);
    // Más lentos que los zorros: lo suyo es rodar.
    expect(ACECHO.panda.rapidez).toBeLessThan(ACECHO.zorro.rapidez);
    expect(CONFIG.escalador.alturaSalto).toBeGreaterThan(P.alto);
    const p = posicionPanda(c, 3);
    expect(golpeaPanda([c], 3, p.x, c.y, p.z)).toBe(true);
    expect(golpeaPanda([c], 3, p.x, c.y + P.alto + 0.1, p.z)).toBe(false);
    expect(pandaCerca(pandas, 3, p.x + 4, c.y, p.z, 6)).toBe(true);
    const partida = crearPartida();
    partida.tiempo = 3;
    const pies = { x: p.x, y: c.y, z: p.z, aterrizaje: 0 };
    expect(pasoPartida(partida, pies, { fragmentos: [], murcielagos: [], pandas }, 0)).toContainEqual({ tipo: 'golpe', danio: 20, animal: 'panda' });
    expect(partida.vida).toBe(80);
    expect(pasoPartida(partida, pies, { fragmentos: [], murcielagos: [], pandas }, 1 / 60)).toEqual([]);
    // El que rueda golpea rodando, no de cerca.
    const otra = crearPartida();
    otra.tiempo = 3;
    expect(pasoPartida(otra, pies, { fragmentos: [], murcielagos: [], pandas, pandaRodando: c.id }, 0)).toEqual([]);
  });
});

describe('el rodar de los pandas (decisión 151)', () => {
  const S = PANDAS.rueda;
  const panda = { id: 1700, x: 0, y: 0, z: 0 };
  type Pies = { x: number; y: number; z: number };
  /** Pasos hasta que pase algo (o `max`). */
  function hasta(e: ReturnType<typeof crearRodar>, cazador: typeof panda | null, jugador: (i: number) => Pies | null, max = 300, puedeIr?: (x: number, z: number, y: number) => boolean) {
    for (let i = 0; i < max; i++) {
      const r = pasoRodar(e, cazador, jugador(i), 1 / 60, puedeIr);
      if (r.avisa || r.rueda || r.acierta || r.para) return { ...r, i };
    }
    return null;
  }
  const yo = { x: 0, y: 0, z: 5 };
  /** Un panda que ya ha echado a rodar hacia `yo`. */
  const rodando = (puedeIr?: (x: number, z: number, y: number) => boolean) => {
    const e = crearRodar();
    hasta(e, panda, () => yo, 300, puedeIr);
    hasta(e, panda, () => yo, 300, puedeIr);
    return e;
  };

  it('a unos metros se hace una bola (el aviso) y, al rato, rueda; quieto, te pilla', () => {
    const e = crearRodar();
    expect(hasta(e, panda, () => yo)?.avisa).toBe(true);
    expect(e.fase).toBe('bola');
    const sale = hasta(e, panda, () => yo)!;
    expect(sale.rueda).toBe(true);
    expect(sale.i / 60).toBeCloseTo(S.amago, 1);
    const da = hasta(e, panda, () => yo)!;
    expect(da.acierta).toBe(true);
    expect(da.queda?.id).toBe(panda.id);
    expect(e.espera).toBe(S.espera);
  });

  it('se esquiva apartándose de lado o saltando por encima; echándose atrás, no: rueda recto y pasa de largo', () => {
    // De lado, corriendo en cuanto rueda.
    const lado = hasta(rodando(), panda, (i) => ({ x: (6 * i) / 60 + 0.7, y: 0, z: 5 }))!;
    expect(lado.para).toBe(true);
    expect(lado.queda!.z).toBeCloseTo(S.llega, 6);
    // De un salto: con los pies por encima de la bola cuando llega.
    const salta = hasta(rodando(), panda, (i) => ({ x: 0, y: Math.max(1.9 - 12 * (i / 60 - 0.55) ** 2, 0), z: 5 }))!;
    expect(salta.para).toBe(true);
    // Atrás, corriendo a 5 m/s: te alcanza.
    expect(hasta(rodando(), panda, (i) => ({ x: 0, y: 0, z: 4 + (4 * i) / 60 }))?.acierta).toBe(true);
  });

  it('rueda como mucho hasta donde puede (no se tira de un adarve ni atraviesa nada)', () => {
    const e = rodando((_x, z) => z < 3);
    expect(e.z1).toBeLessThan(3);
    // Con algo pegado delante, ni lo intenta.
    expect(rodando((_x, z) => z < 0.3).fase).not.toBe('rueda');
  });

  it('ni muy lejos, ni pegado, ni en otra altura, ni si espera, ni si no te persigue', () => {
    for (const p of [{ x: 0, y: 0, z: S.desde + 0.5 }, { x: 0, y: 0, z: S.cerca - 0.2 }, { x: 0, y: 2, z: 4 }]) expect(hasta(crearRodar(), panda, () => p, 60)).toBeNull();
    expect(hasta(crearRodar(), null, () => yo, 60)).toBeNull();
    const e = crearRodar();
    e.espera = 2;
    expect(hasta(e, panda, () => yo, 60)).toBeNull();
  });

  it('si deja de perseguirte hecho una bola, no rueda; y al volver a empezar, todo a su sitio', () => {
    const e = crearRodar();
    hasta(e, panda, () => yo);
    pasoRodar(e, null, yo, 1 / 60);
    expect(e.fase).toBe('nada');
    e.espera = 3;
    reiniciarRodar(e);
    expect(e).toEqual(crearRodar());
  });
});
