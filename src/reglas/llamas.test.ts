import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config.ts';
import { ACECHO } from './acecho.ts';
import { LLAMAS, crearEscupitajo, generarLlamas, golpeaLlama, llamaCerca, maneraLlama, pasoEscupitajo, posicionLlama, reiniciarEscupitajo } from './llamas.ts';
import { ANDENES_MACHU_PICCHU, HUAYNA, SUELO_MACHU_PICCHU, aLocalMachuPicchu, aMundoMachuPicchu, generarHuayna } from './machuPicchu.ts';
import { crearMundo } from './mundo.ts';
import { crearPartida, pasoPartida } from './partida.ts';

describe('las llamas de Machu Picchu (decisión 145)', () => {
  const t = generarHuayna(7);
  const llamas = generarLlamas(7, t);
  const L = LLAMAS;

  it('van por el camino, por la plaza y una por cada andén, en todas las semillas; quitan 20 (como en el 2D)', () => {
    expect(L.danio).toBe(20);
    expect(L.escupe.danio).toBe(20);
    for (let s = 1; s <= 10; s++) {
      const lista = generarLlamas(s, generarHuayna(s));
      expect(lista.filter((c) => c.y === SUELO_MACHU_PICCHU).length, `semilla ${s}`).toBe(L.enElCamino + L.enLaPlaza);
      for (const b of ANDENES_MACHU_PICCHU) expect(lista.filter((c) => c.y === b.y).length, `semilla ${s}`).toBe(1);
      expect(new Set(lista.map((c) => c.id)).size).toBe(lista.length);
    }
    expect(generarLlamas(7, t)).toEqual(llamas);
  });

  it('van al paso: un trecho andando, se paran a pastar y otro trecho; siempre sobre lo que se pisa', () => {
    const m = crearMundo(7);
    for (const c of llamas) {
      let quieta = 0;
      let antes = posicionLlama(c, 0);
      for (let i = 1; i < 60 * 40; i++) {
        const p = posicionLlama(c, i / 60);
        const d = Math.hypot(p.x - antes.x, p.z - antes.z);
        // Al paso: más despacio que el escalador andando.
        expect(d * 60).toBeLessThan(CONFIG.escalador.velocidadCorrerSolo / 3);
        if (p.paso < 0 && antes.paso < 0) {
          expect(d).toBeCloseTo(0, 9);
          quieta++;
        }
        if (i % 20 === 0) expect(m.suelo(p.x, p.z, c.y + 0.01)).toBeCloseTo(c.y, 6);
        if (c.y === SUELO_MACHU_PICCHU && i % 20 === 0) expect(aLocalMachuPicchu(p.x, p.z).z).toBeLessThan(-HUAYNA.abajo - 5);
        antes = p;
      }
      expect(quieta / (60 * 40)).toBeGreaterThan(0.25);
    }
  });

  it('en cada punta se dan la vuelta pastando, sin girar de golpe', () => {
    const c = llamas[0]!;
    for (let i = 1; i < 60 * 60; i++) {
      const g = posicionLlama(c, i / 60).rumbo - posicionLlama(c, (i - 1) / 60).rumbo;
      expect(Math.abs(Math.atan2(Math.sin(g), Math.cos(g)))).toBeLessThan(0.15);
    }
  });

  it('saltando a tiempo se les pasa por encima; en el andén, también por el borde y pegado a la pared', () => {
    expect(CONFIG.escalador.alturaSalto).toBeGreaterThan(L.alto);
    for (const c of llamas.filter((q) => q.y !== SUELO_MACHU_PICCHU)) {
      const b = ANDENES_MACHU_PICCHU.find((q) => q.y === c.y)!;
      for (let s = 0; s < 40; s += 0.1) {
        const p = posicionLlama(c, s);
        expect(golpeaLlama([c], s, p.x, c.y, p.z)).toBe(true);
        expect(golpeaLlama([c], s, p.x, c.y + L.alto + 0.1, p.z)).toBe(false);
        const x = aLocalMachuPicchu(p.x, p.z).x;
        for (const z of [b.rect.z0 + 0.3, b.rect.z1 - 0.3]) {
          const w = aMundoMachuPicchu(x, z);
          expect(golpeaLlama([c], s, w.x, c.y, w.z), `a ${c.y} m, z ${z.toFixed(1)}`).toBe(false);
        }
      }
    }
  });

  it('cuando te ven, vienen a por ti al paso (pastando o escupiendo, no); golpean una vez y se las oye cerca', () => {
    const c = llamas[0]!;
    for (let s = 0; s < 10; s += 0.05) {
      const p = posicionLlama(c, s);
      expect(maneraLlama(p).rapidez).toBe(p.paso < 0 ? 0 : ACECHO.llama.rapidez);
      expect(maneraLlama(p, true).rapidez).toBe(0);
    }
    // Las más lentas: se las deja atrás andando.
    expect(ACECHO.llama.rapidez).toBeLessThan(ACECHO.camello.rapidez);
    const p = posicionLlama(c, 3);
    expect(llamaCerca(llamas, 3, p.x + 4, c.y, p.z, 6)).toBe(true);
    const partida = crearPartida();
    partida.tiempo = 3;
    const jugadas = pasoPartida(partida, { x: p.x, y: c.y, z: p.z, aterrizaje: 0 }, { fragmentos: [], murcielagos: [], llamas }, 0);
    expect(jugadas).toContainEqual({ tipo: 'golpe', danio: 20, animal: 'llama' });
    expect(partida.vida).toBe(80);
    expect(pasoPartida(partida, { x: p.x, y: c.y, z: p.z, aterrizaje: 0 }, { fragmentos: [], murcielagos: [], llamas }, 1 / 60)).toEqual([]);
  });
});

describe('el escupitajo de las llamas (decisión 145)', () => {
  const E = LLAMAS.escupe;
  const llama = { id: 1400, x: 0, y: 0, z: 0 };
  /** Pasos hasta que pase algo (o `max`). */
  function hasta(e: ReturnType<typeof crearEscupitajo>, cazadora: typeof llama | null, jugador: (i: number) => { x: number; y: number; z: number } | null, max = 300) {
    for (let i = 0; i < max; i++) {
      const r = pasoEscupitajo(e, cazadora, jugador(i), 1 / 60);
      if (r.amaga || r.escupe || r.acierta || r.falla) return { ...r, i };
    }
    return null;
  }

  it('si la llama que te persigue está a unos metros, se planta con la cabeza atrás y, al rato, escupe', () => {
    const e = crearEscupitajo();
    const yo = { x: 0, y: 0, z: 4 };
    expect(hasta(e, llama, () => yo)?.amaga).toBe(true);
    expect(e.fase).toBe('amago');
    const sale = hasta(e, llama, () => yo)!;
    expect(sale.escupe).toBe(true);
    expect(sale.i / 60).toBeCloseTo(E.amago, 1);
    expect(e.fase).toBe('vuela');
    // Quieto: te da enseguida.
    const da = hasta(e, llama, () => yo)!;
    expect(da.acierta).toBe(true);
    expect(da.i / 60).toBeLessThan(0.5);
    expect(e.espera).toBe(E.espera);
  });

  it('se esquiva apartándose a tiempo: va recto hacia donde estabas', () => {
    const e = crearEscupitajo();
    hasta(e, llama, () => ({ x: 0, y: 0, z: 5 }));
    hasta(e, llama, () => ({ x: 0, y: 0, z: 5 }));
    // Andando de lado (6 m/s) en cuanto sale.
    const r = hasta(e, llama, (i) => ({ x: (6 * i) / 60 + 0.6, y: 0, z: 5 }))!;
    expect(r.falla).toBe(true);
  });

  it('ni muy lejos, ni pegada, ni en otra altura, ni si espera, ni si no te persigue', () => {
    for (const yo of [{ x: 0, y: 0, z: E.desde + 0.5 }, { x: 0, y: 0, z: E.cerca - 0.2 }, { x: 0, y: 2, z: 4 }]) expect(hasta(crearEscupitajo(), llama, () => yo, 60)).toBeNull();
    expect(hasta(crearEscupitajo(), null, () => ({ x: 0, y: 0, z: 4 }), 60)).toBeNull();
    const e = crearEscupitajo();
    e.espera = 2;
    expect(hasta(e, llama, () => ({ x: 0, y: 0, z: 4 }), 60)).toBeNull();
  });

  it('si deja de perseguirte durante el amago, no escupe; y al volver a empezar, todo a su sitio', () => {
    const e = crearEscupitajo();
    hasta(e, llama, () => ({ x: 0, y: 0, z: 4 }));
    expect(e.fase).toBe('amago');
    pasoEscupitajo(e, null, { x: 0, y: 0, z: 4 }, 1 / 60);
    expect(e.fase).toBe('nada');
    e.espera = 3;
    reiniciarEscupitajo(e);
    expect(e).toEqual(crearEscupitajo());
  });
});
