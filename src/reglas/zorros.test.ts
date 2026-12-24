import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config.ts';
import { ACECHO } from './acecho.ts';
import { crearMundo } from './mundo.ts';
import { crearPartida, pasoPartida } from './partida.ts';
import { GALERIAS_RUSIA, SAN_BASILIO, SUELO_RUSIA, aLocalRusia, aMundoRusia, generarSanBasilio } from './rusia.ts';
import { ZORROS, crearSalto, generarZorros, golpeaZorro, maneraZorro, pasoSalto, posicionZorro, reiniciarSalto, zorroCerca } from './zorros.ts';

describe('los zorros de Rusia (decisión 146)', () => {
  const t = generarSanBasilio(7);
  const zorros = generarZorros(7, t);
  const Z = ZORROS;

  it('van por la plaza y uno por cada galería, en todas las semillas; quitan 20', () => {
    expect(Z.danio).toBe(20);
    for (let s = 1; s <= 10; s++) {
      const lista = generarZorros(s, generarSanBasilio(s));
      expect(lista.filter((c) => c.y === SUELO_RUSIA).length, `semilla ${s}`).toBe(Z.enLaPlaza);
      for (const g of GALERIAS_RUSIA) expect(lista.filter((c) => c.y === g.y).length, `semilla ${s}`).toBe(1);
      expect(new Set(lista.map((c) => c.id)).size).toBe(lista.length);
    }
    expect(generarZorros(7, t)).toEqual(zorros);
  });

  it('van al trote: un trecho trotando, se paran a escuchar y otro trecho; siempre sobre lo que se pisa', () => {
    const m = crearMundo(7);
    for (const c of zorros) {
      let quieto = 0;
      let antes = posicionZorro(c, 0);
      for (let i = 1; i < 60 * 40; i++) {
        const p = posicionZorro(c, i / 60);
        const d = Math.hypot(p.x - antes.x, p.z - antes.z);
        // Al trote: más despacio que el escalador corriendo.
        expect(d * 60).toBeLessThan(CONFIG.escalador.velocidadCorrerSolo);
        if (p.paso < 0 && antes.paso < 0) {
          expect(d).toBeCloseTo(0, 9);
          quieto++;
        }
        if (i % 20 === 0) expect(m.suelo(p.x, p.z, c.y + 0.01)).toBeCloseTo(c.y, 6);
        if (c.y === SUELO_RUSIA && i % 20 === 0) expect(aLocalRusia(p.x, p.z).z).toBeLessThan(-SAN_BASILIO.abajo - 5);
        antes = p;
      }
      expect(quieto / (60 * 40)).toBeGreaterThan(0.25);
    }
  });

  it('en cada punta se dan la vuelta escuchando, sin girar de golpe', () => {
    const c = zorros[0]!;
    for (let i = 1; i < 60 * 60; i++) {
      const g = posicionZorro(c, i / 60).rumbo - posicionZorro(c, (i - 1) / 60).rumbo;
      expect(Math.abs(Math.atan2(Math.sin(g), Math.cos(g)))).toBeLessThan(0.15);
    }
  });

  it('saltando se les pasa por encima; en la galería, también por el borde y pegado a la pared', () => {
    expect(CONFIG.escalador.alturaSalto).toBeGreaterThan(Z.alto);
    for (const c of zorros.filter((q) => q.y !== SUELO_RUSIA)) {
      const g = GALERIAS_RUSIA.find((q) => q.y === c.y)!;
      for (let s = 0; s < 40; s += 0.1) {
        const p = posicionZorro(c, s);
        expect(golpeaZorro([c], s, p.x, c.y, p.z)).toBe(true);
        expect(golpeaZorro([c], s, p.x, c.y + Z.alto + 0.1, p.z)).toBe(false);
        const x = aLocalRusia(p.x, p.z).x;
        const w = aMundoRusia(x, g.rect.z1 - 0.3);
        expect(golpeaZorro([c], s, w.x, c.y, w.z), `a ${c.y} m`).toBe(false);
      }
    }
  });

  it('cuando te ven, vienen a por ti al trote (escuchando o saltando, no); golpean una vez y se les oye cerca', () => {
    const c = zorros[0]!;
    for (let s = 0; s < 10; s += 0.05) {
      const p = posicionZorro(c, s);
      expect(maneraZorro(p).rapidez).toBe(p.paso < 0 ? 0 : ACECHO.zorro.rapidez);
      expect(maneraZorro(p, true).rapidez).toBe(0);
    }
    // Más rápidos que las llamas, pero se les deja atrás corriendo.
    expect(ACECHO.zorro.rapidez).toBeGreaterThan(ACECHO.llama.rapidez);
    expect(ACECHO.zorro.rapidez).toBeLessThan(CONFIG.escalador.velocidadCorrerSolo);
    const p = posicionZorro(c, 3);
    expect(zorroCerca(zorros, 3, p.x + 4, c.y, p.z, 6)).toBe(true);
    const partida = crearPartida();
    partida.tiempo = 3;
    const jugadas = pasoPartida(partida, { x: p.x, y: c.y, z: p.z, aterrizaje: 0 }, { fragmentos: [], murcielagos: [], zorros }, 0);
    expect(jugadas).toContainEqual({ tipo: 'golpe', danio: 20, animal: 'zorro' });
    expect(partida.vida).toBe(80);
    expect(pasoPartida(partida, { x: p.x, y: c.y, z: p.z, aterrizaje: 0 }, { fragmentos: [], murcielagos: [], zorros }, 1 / 60)).toEqual([]);
    // El que está en el aire golpea con su salto, no de cerca.
    const otra = crearPartida();
    otra.tiempo = 3;
    expect(pasoPartida(otra, { x: p.x, y: c.y, z: p.z, aterrizaje: 0 }, { fragmentos: [], murcielagos: [], zorros, zorroEnElAire: c.id }, 0)).toEqual([]);
  });
});

describe('el salto de los zorros (decisión 146)', () => {
  const S = ZORROS.salto;
  const zorro = { id: 1500, x: 0, y: 0, z: 0 };
  /** Pasos hasta que pase algo (o `max`). */
  function hasta(e: ReturnType<typeof crearSalto>, cazador: typeof zorro | null, jugador: (i: number) => { x: number; y: number; z: number } | null, max = 300, puedeIr?: (x: number, z: number, y: number) => boolean) {
    for (let i = 0; i < max; i++) {
      const r = pasoSalto(e, cazador, jugador(i), 1 / 60, puedeIr);
      if (r.agacha || r.salta || r.acierta || r.cae) return { ...r, i };
    }
    return null;
  }

  it('si el zorro que te persigue está a unos metros, se agacha (el aviso) y, al rato, salta en arco', () => {
    const e = crearSalto();
    const yo = { x: 0, y: 0, z: 4 };
    expect(hasta(e, zorro, () => yo)?.agacha).toBe(true);
    expect(e.fase).toBe('agacha');
    const sale = hasta(e, zorro, () => yo)!;
    expect(sale.salta).toBe(true);
    expect(sale.i / 60).toBeCloseTo(S.amago, 1);
    expect(e.fase).toBe('vuela');
    // Sube y baja: en medio del salto va por el aire.
    let alto = 0;
    const da = hasta(e, zorro, () => {
      alto = Math.max(alto, e.y);
      return yo;
    })!;
    // Quieto: te pilla (al llegar a ti, antes de acabar el arco).
    expect(da.acierta).toBe(true);
    expect(da.queda?.id).toBe(zorro.id);
    expect(alto).toBeGreaterThan(0.3);
    expect(e.espera).toBe(S.espera);
  });

  it('se esquiva apartándose a tiempo: cae donde estabas, no donde estás', () => {
    const e = crearSalto();
    hasta(e, zorro, () => ({ x: 0, y: 0, z: 4 }));
    hasta(e, zorro, () => ({ x: 0, y: 0, z: 4 }));
    // Corriendo de lado (6 m/s) en cuanto salta.
    const r = hasta(e, zorro, (i) => ({ x: (6 * i) / 60 + 0.8, y: 0, z: 4 }))!;
    expect(r.cae).toBe(true);
    expect(r.queda!.z).toBeCloseTo(4, 1);
    expect(r.queda!.x).toBeCloseTo(0, 1);
  });

  it('salta como mucho hasta donde llega y hasta donde puede caer (no se tira de una galería)', () => {
    const e = crearSalto();
    hasta(e, zorro, () => ({ x: 0, y: 0, z: 4.5 }));
    // Mientras se agacha, te alejas: salta como mucho `llega` m.
    hasta(e, zorro, () => ({ x: 0, y: 0, z: 9 }));
    expect(Math.hypot(e.x1 - e.x0, e.z1 - e.z0)).toBeCloseTo(S.llega, 6);
    const f = crearSalto();
    const borde = (_x: number, z: number) => z < 2;
    hasta(f, zorro, () => ({ x: 0, y: 0, z: 4 }), 300, borde);
    hasta(f, zorro, () => ({ x: 0, y: 0, z: 4 }), 300, borde);
    expect(f.z1).toBeLessThan(2);
  });

  it('ni muy lejos, ni pegado, ni en otra altura, ni si espera, ni si no te persigue', () => {
    for (const yo of [{ x: 0, y: 0, z: S.desde + 0.5 }, { x: 0, y: 0, z: S.cerca - 0.2 }, { x: 0, y: 2, z: 4 }]) expect(hasta(crearSalto(), zorro, () => yo, 60)).toBeNull();
    expect(hasta(crearSalto(), null, () => ({ x: 0, y: 0, z: 4 }), 60)).toBeNull();
    const e = crearSalto();
    e.espera = 2;
    expect(hasta(e, zorro, () => ({ x: 0, y: 0, z: 4 }), 60)).toBeNull();
  });

  it('si deja de perseguirte mientras se agacha, no salta; y al volver a empezar, todo a su sitio', () => {
    const e = crearSalto();
    hasta(e, zorro, () => ({ x: 0, y: 0, z: 4 }));
    expect(e.fase).toBe('agacha');
    pasoSalto(e, null, { x: 0, y: 0, z: 4 }, 1 / 60);
    expect(e.fase).toBe('nada');
    e.espera = 3;
    reiniciarSalto(e);
    expect(e).toEqual(crearSalto());
  });
});
