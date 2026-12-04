import { describe, expect, it } from 'vitest';
import { crearEscalador, pasoEscalador, type Escalador, type Ordenes } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { CIMA_NUEVA_YORK } from './nuevaYork.ts';
import {
  ANDAMIO,
  CIMA_ROMA,
  COLISEO,
  D_ARENA,
  ESCENARIO,
  HIPOGEO,
  PUERTAS_COLISEO,
  alturaGrada,
  PARADAS_ROMA,
  PORTAL_EL_CAIRO,
  SUELO_ROMA,
  alturaRampaElCairo,
  alturaSueloRomaLocal,
  aMundoRoma,
  caraRoma,
  distanciaElipse,
  generarColiseo,
  generarFragmentosColiseo,
  limiteRoma,
  limiteRomaLocal,
  llegadaPortalRoma,
  puntoEnParada,
  zCaraSalienteRoma,
  ARCO_CONSTANTINO,
  HUECOS_ARCO,
  PINOS_ROMA,
  alturaSueloRoma,
} from './roma.ts';
import { GATOS, aranaGato, gatoCerca, generarGatos, posicionGato } from './gatos.ts';
import { aLocalRoma } from './romaMarco.ts';
import { lugarEn } from './madrid.ts';
import { crearMundo } from './mundo.ts';
import { crearPartida, pasoPartida } from './partida.ts';
import { ALTURA_PASARELA, PORTAL, CIMA_PUERTA } from './puerta.ts';

const SEMILLAS = [1, 7, 42, 777, 2026];
const paradas = [SUELO_ROMA, ...PARADAS_ROMA.map((p) => p.y)];

describe('Roma y la subida del Coliseo y su andamio (decisión 077)', () => {
  it('Roma empieza donde acaba Nueva York (1410 m) y es otro sitio del mundo', () => {
    expect(SUELO_ROMA).toBe(CIMA_NUEVA_YORK);
    expect(CIMA_ROMA - SUELO_ROMA).toBe(150);
    expect(lugarEn(aMundoRoma(0, 0).x, aMundoRoma(0, 0).z)).toBe('roma');
  });

  it('el muro del Coliseo es una elipse: fuera, en él y en la arena', () => {
    expect(distanciaElipse(0, -COLISEO.b)).toBeCloseTo(0, 6);
    expect(distanciaElipse(COLISEO.a, 0)).toBeCloseTo(0, 6);
    expect(distanciaElipse(0, -COLISEO.b - 3)).toBeCloseTo(3, 6);
    expect(distanciaElipse(0, -COLISEO.b + 4)).toBeCloseTo(-4, 6);
    expect(distanciaElipse(0, 0)).toBeLessThan(-COLISEO.muro);
  });

  it('las paradas: tres cornisas, lo alto del muro, dos plataformas del andamio y la de arriba', () => {
    expect(PARADAS_ROMA.map((p) => [p.y - SUELO_ROMA, p.tipo])).toEqual([
      [18, 'cornisa'],
      [38, 'cornisa'],
      [58, 'cornisa'],
      [82, 'muro'],
      [106, 'plataforma'],
      [129, 'plataforma'],
      [150, 'arriba'],
    ]);
  });

  it('va de la plaza (1410 m) a lo alto del andamio (1560 m) en siete trozos, con saltos que se pueden dar', () => {
    for (const semilla of SEMILLAS) {
      const t = generarColiseo(semilla);
      expect(t.base).toBe(SUELO_ROMA);
      expect(t.rellano).toBe(CIMA_ROMA);
      expect(t.salientes.length).toBeGreaterThan(38);
      for (let k = 0; k < paradas.length - 1; k++) {
        const deEste = t.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
        expect(deEste.length, `trozo ${k}`).toBeGreaterThan(3);
        let antes = paradas[k]!;
        for (const s of deEste) {
          expect(s.y - antes).toBeGreaterThan(0.9);
          expect(s.y - antes).toBeLessThanOrEqual(4.2 + 1e-9);
          antes = s.y;
        }
        const hueco = paradas[k + 1]! - antes;
        expect(hueco, `trozo ${k}`).toBeGreaterThanOrEqual(2.5 - 1e-9);
        expect(hueco, `trozo ${k}`).toBeLessThanOrEqual(3.4 + 1e-9); // bajo una parada gruesa, algo más (decisión 088)
      }
    }
  });

  it('los salientes salen de la fachada del Coliseo y, por encima del ático, de la cara del andamio', () => {
    const t = generarColiseo(7);
    for (const s of t.salientes) {
      const c = caraRoma(s.y);
      expect(zCaraSalienteRoma(s)).toBe(c.z);
      expect(s.u).toBeGreaterThan(c.x0);
      expect(s.u).toBeLessThan(c.x1);
      if (s.y - SUELO_ROMA > COLISEO.atico) expect(c.z).toBe(ANDAMIO.z0);
    }
  });

  it('se pisan los salientes y cada parada; desde abajo se atraviesan', () => {
    const t = generarColiseo(7);
    const s = t.salientes[10]!;
    expect(alturaSueloRomaLocal(t, s.u, zCaraSalienteRoma(s) - s.fondo / 2, s.y + 0.01)).toBeCloseTo(s.y, 9);
    for (const p of PARADAS_ROMA) {
      const z = puntoEnParada(p);
      expect(alturaSueloRomaLocal(t, -3, z, p.y + 0.01), p.tipo).toBe(p.y);
      expect(alturaSueloRomaLocal(t, -3, z, p.y - 0.5), p.tipo).toBeLessThan(p.y);
    }
  });

  it('desde el último saliente de cada trozo se sube a su parada de un salto (y a lo alto del andamio, arriba)', () => {
    const m = crearMundo(1);
    for (let k = 0; k < paradas.length - 1; k++) {
      const deEste = m.coliseo.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
      const s = deEste[deEste.length - 1]!;
      const w = aMundoRoma(s.u, zCaraSalienteRoma(s) - s.fondo + 0.4);
      const esc: Escalador = crearEscalador(w.x, s.y, w.z);
      esc.enSuelo = true;
      const o: Ordenes = { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI };
      pasoEscalador(esc, { ...o, saltar: true }, m.suelo, PASO, limiteRoma);
      let doble = false;
      for (let i = 0; i < 300 && !(esc.enSuelo && esc.y >= paradas[k + 1]! - 1e-6); i++) {
        const saltar = !doble && esc.vy < 0;
        if (saltar) doble = true;
        pasoEscalador(esc, { ...o, saltar }, m.suelo, PASO, limiteRoma);
      }
      expect(esc.y, `trozo ${k}`).toBeGreaterThanOrEqual(paradas[k + 1]! - 1e-6);
    }
  });

  it('el muro no se atraviesa (ni desde la plaza ni desde la arena), tampoco el andamio; arriba, pretil menos por la subida', () => {
    expect(limiteRomaLocal({ x: 0, z: -COLISEO.b + 3 }, SUELO_ROMA + 20)).not.toBeNull();
    // Desde la arena hacia el muro: devuelve a la arena.
    const p = { x: 0, z: -COLISEO.b + COLISEO.muro - 0.1 };
    expect(limiteRomaLocal(p, SUELO_ROMA + 5)).not.toBeNull();
    expect(distanciaElipse(p.x, p.z)).toBeLessThan(-COLISEO.muro);
    // En la arena y en la plaza, libre.
    // (En una celda del hipogeo: en (0, 0) se cruzan dos de sus muros.)
    expect(limiteRomaLocal({ x: 5, z: 6 }, SUELO_ROMA)).toBeNull();
    expect(limiteRomaLocal({ x: 0, z: -COLISEO.b - 10 }, SUELO_ROMA)).toBeNull();
    // El andamio, por encima del ático.
    expect(limiteRomaLocal({ x: 0, z: (ANDAMIO.z0 + ANDAMIO.z1) / 2 }, SUELO_ROMA + 100)).not.toBeNull();
    // Arriba: por detrás, el pretil; en la franja de la subida, libre.
    expect(limiteRomaLocal({ x: -6, z: ANDAMIO.arriba.z1 + 0.3 }, CIMA_ROMA)).not.toBeNull();
    expect(limiteRomaLocal({ x: -6, z: ANDAMIO.arriba.z0 + 2.5 }, CIMA_ROMA)).toBeNull();
  });

  it('arriba, el Portal hacia El Cairo: el de Madrid 600 m más alto, dentro de la plataforma', () => {
    const pie = PORTAL_EL_CAIRO.z - PORTAL.grueso / 2 - PORTAL.rampa.largo + 0.1;
    expect(alturaRampaElCairo(PORTAL_EL_CAIRO.x, pie)).toBeCloseTo(CIMA_ROMA, 1);
    expect(alturaRampaElCairo(PORTAL_EL_CAIRO.x, PORTAL_EL_CAIRO.z)).toBeCloseTo(ALTURA_PASARELA + CIMA_ROMA - CIMA_PUERTA, 9);
    const A = ANDAMIO.arriba;
    expect(pie).toBeGreaterThan(A.z0);
    expect(PORTAL_EL_CAIRO.z + PORTAL.grueso / 2 + PORTAL.pasarela.detras).toBeLessThan(A.z1);
    expect(PORTAL_EL_CAIRO.x + PORTAL.radio + PORTAL.aro).toBeLessThan(A.x1);
  });

  it('se llega por el Portal de la plaza, de pie y mirando al Coliseo, sin chocar con nada', () => {
    const l = llegadaPortalRoma();
    expect(l.y).toBe(SUELO_ROMA);
    expect(l.z).toBeLessThan(-COLISEO.b - 40);
    const m = crearMundo(1);
    const w = aMundoRoma(l.x, l.z);
    expect(m.suelo(w.x, w.z, l.y + 0.05)).toBeCloseTo(SUELO_ROMA, 6);
    expect(m.limite({ ...w }, l.y)).toBeNull();
  });

  it('los tres fragmentos (80-82) flotan sobre salientes, uno por tercio', () => {
    const t = generarColiseo(7);
    const f = generarFragmentosColiseo(7, t, 3);
    expect(f.map((x) => x.id)).toEqual([80, 81, 82]);
    for (let i = 0; i < 3; i++) {
      expect(f[i]!.y).toBeGreaterThan(SUELO_ROMA + (150 * i) / 3);
      expect(f[i]!.y).toBeLessThan(SUELO_ROMA + (150 * (i + 1)) / 3 + 2);
    }
  });
});

describe('la arena del Coliseo por dentro (decisión 078)', () => {
  const t = generarColiseo(7);
  const pisa = (x: number, z: number, y = SUELO_ROMA + 50) => alturaSueloRomaLocal(t, x, z, y);

  it('por las dos puertas de los extremos se sale andando de la arena a la plaza (y se entra)', () => {
    for (const lado of [1, -1]) {
      for (let x = 175; x <= COLISEO.a + 20; x += 0.5) {
        const p = { x: lado * x, z: 2 };
        expect(limiteRomaLocal(p, SUELO_ROMA), `x = ${p.x}`).toBeNull();
        expect(pisa(p.x, p.z, SUELO_ROMA + 0.05)).toBe(SUELO_ROMA);
      }
    }
    // Por encima del túnel, el muro sigue; y a los lados del túnel, también.
    expect(limiteRomaLocal({ x: COLISEO.a - 3, z: 0 }, SUELO_ROMA + PUERTAS_COLISEO.alto + 1)).not.toBeNull();
    const lado = { x: COLISEO.a - 3, z: PUERTAS_COLISEO.ancho / 2 - 0.1 };
    expect(limiteRomaLocal(lado, SUELO_ROMA)).not.toBeNull();
    expect(lado.z).toBeLessThan(PUERTAS_COLISEO.ancho / 2);
  });

  it('las gradas: 6 escalones de 5 m que se pisan; desde la arena no se mete uno en el podio', () => {
    expect(alturaGrada(-COLISEO.muro - 1)).toBe(30);
    expect(alturaGrada(D_ARENA + 1)).toBe(5);
    expect(alturaGrada(D_ARENA - 1)).toBe(-Infinity);
    // En el podio (0,1 m dentro de las gradas) se pisan sus 5 m; en la arena, junto a él, el cuerpo no entra.
    expect(pisa(0, -(COLISEO.b + D_ARENA + 0.1))).toBe(SUELO_ROMA + 5);
    const p = { x: 0, z: -(COLISEO.b + D_ARENA - 0.1) };
    expect(limiteRomaLocal(p, SUELO_ROMA)).not.toBeNull();
    expect(distanciaElipse(p.x, p.z)).toBeLessThanOrEqual(D_ARENA - 0.3);
    // De pie en un escalón, no choca; andando hacia el de encima, sí.
    expect(limiteRomaLocal({ x: 0, z: -(COLISEO.b + D_ARENA + 2) }, SUELO_ROMA + 5)).toBeNull();
    expect(limiteRomaLocal({ x: 0, z: -(COLISEO.b + D_ARENA + 3.9) }, SUELO_ROMA + 5)).not.toBeNull();
  });

  it('el hipogeo: sus muros chocan y se pisan por arriba; el escenario y su rampa se pisan', () => {
    const xm = HIPOGEO.x0 + 3 * HIPOGEO.pasoX;
    const zc = HIPOGEO.z0 + HIPOGEO.pasoZ / 2;
    expect(pisa(xm, zc)).toBe(SUELO_ROMA + HIPOGEO.alto);
    expect(pisa(xm + HIPOGEO.pasoX / 2, zc)).toBe(SUELO_ROMA);
    const p = { x: xm + 0.7, z: zc };
    expect(limiteRomaLocal(p, SUELO_ROMA)).not.toBeNull();
    expect(p.x).toBeGreaterThanOrEqual(xm + HIPOGEO.grueso / 2 + 0.35 - 1e-9);
    expect(limiteRomaLocal({ x: xm, z: zc }, SUELO_ROMA + HIPOGEO.alto)).toBeNull();
    expect(pisa(100, 0)).toBe(SUELO_ROMA + ESCENARIO.alto);
    expect(pisa(ESCENARIO.x1 + ESCENARIO.rampa.largo / 2, 0)).toBeCloseTo(SUELO_ROMA + ESCENARIO.alto / 2, 9);
    expect(limiteRomaLocal({ x: 100, z: ESCENARIO.z1 + 0.1 }, SUELO_ROMA)).not.toBeNull();
  });

  it('nadie se queda encerrado: desde la arena se sube de un salto a un muro del hipogeo, y del podio a la arena se baja', () => {
    const m = crearMundo(7);
    const xm = HIPOGEO.x0 + 3 * HIPOGEO.pasoX;
    const zc = HIPOGEO.z0 + HIPOGEO.pasoZ / 2;
    const w = aMundoRoma(xm - 1.6, zc);
    const esc: Escalador = crearEscalador(w.x, SUELO_ROMA, w.z);
    esc.enSuelo = true;
    // Mirando a +x (el muro): con la cámara en −x, adelante es +x.
    const o: Ordenes = { moverX: 0, moverY: 1, saltar: false, giroCamara: -Math.PI / 2 };
    pasoEscalador(esc, { ...o, saltar: true }, m.suelo, PASO, limiteRoma);
    for (let i = 0; i < 120 && !(esc.enSuelo && esc.y > SUELO_ROMA + 1); i++) pasoEscalador(esc, { ...o, moverY: i < 40 ? 1 : 0 }, m.suelo, PASO, limiteRoma);
    expect(esc.y).toBeCloseTo(SUELO_ROMA + HIPOGEO.alto, 6);
  });
});

describe('los gatos de Roma (decisión 077)', () => {
  const t = generarColiseo(7);
  const gatos = generarGatos(7, t);

  it('corren por la plaza y uno por cada descanso de la subida; arañan 10', () => {
    expect(GATOS.danio).toBe(10);
    expect(gatos.filter((g) => g.y === SUELO_ROMA).length).toBe(GATOS.enLaPlaza);
    for (const p of PARADAS_ROMA.slice(0, -1)) expect(gatos.filter((g) => g.y === p.y).length, p.tipo).toBe(1);
  });

  it('van y vuelven sin salirse de lo que se pisa: los de arriba, siempre sobre su parada', () => {
    const m = crearMundo(7);
    for (const g of gatos) {
      for (let s = 0; s < 40; s += 0.5) {
        const p = posicionGato(g, s);
        if (g.y === SUELO_ROMA) {
          expect(aLocalRoma(p.x, p.z).z).toBeLessThan(-COLISEO.b - 5);
        } else {
          expect(m.suelo(p.x, p.z, g.y + 0.01), `gato a ${g.y - SUELO_ROMA} m`).toBeCloseTo(g.y, 6);
        }
      }
    }
  });

  it('arañan a quien está en su suelo, pero no a quien salta por encima; la misma semilla, los mismos', () => {
    expect(generarGatos(7, t)).toEqual(gatos);
    const g = gatos[GATOS.enLaPlaza]!; // el de la primera cornisa
    const p = posicionGato(g, 3);
    expect(aranaGato(gatos, 3, p.x + 0.3, g.y, p.z)).toBe(true);
    expect(aranaGato(gatos, 3, p.x + 0.3, g.y + 1.2, p.z)).toBe(false);
    expect(gatoCerca(gatos, 3, p.x + 3, g.y, p.z, 5)).toBe(true);
    const partida = crearPartida();
    partida.tiempo = 3; // (pasoPartida suma el paso, que aquí es 0)
    const jugadas = pasoPartida(partida, { x: p.x, y: g.y, z: p.z, aterrizaje: 0 }, { fragmentos: [], murcielagos: [], gatos }, 0);
    expect(jugadas).toContainEqual({ tipo: 'golpe', danio: 10, animal: 'gato' });
    expect(partida.vida).toBe(90);
  });
});

describe('lo de la plaza choca (decisión 083)', () => {
  const t = generarColiseo(1);
  const suelo = (x: number, z: number, techo: number) => alturaSueloRoma(t, x, z, techo);
  function andar(x: number, z: number, giroCamara: number, pasos: number) {
    const p = aMundoRoma(x, z);
    const e = crearEscalador(p.x, SUELO_ROMA, p.z);
    for (let i = 0; i < pasos; i++) pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara }, suelo, PASO, limiteRoma);
    return { ...aLocalRoma(e.x, e.z), y: e.y - SUELO_ROMA };
  }
  const NORTE = Math.PI;
  const ESTE = -Math.PI / 2;

  it('los pinos no se atraviesan', () => {
    const [x, z] = PINOS_ROMA[0]!;
    expect(andar(x - 4, z, ESTE, 120).x).toBeLessThan(x);
  });

  it('el Arco de Constantino: por sus tres arcos se pasa', () => {
    const A = ARCO_CONSTANTINO;
    for (const [dx] of HUECOS_ARCO) expect(andar(A.x + dx * A.escala, A.z - 12, NORTE, 300).z).toBeGreaterThan(A.z + 6);
  });

  it('pero contra un machón (entre dos arcos) se para delante', () => {
    const A = ARCO_CONSTANTINO;
    // Entre el hueco del medio (hasta 4,55 m) y el de un lado (desde 9,66 m), sin tocar las columnas.
    expect(andar(A.x + 7.1, A.z - 12, NORTE, 300).z).toBeLessThan(A.z - 3.7 * A.escala);
  });
});
