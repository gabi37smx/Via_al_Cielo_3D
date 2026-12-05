import { describe, expect, it } from 'vitest';
import { crearEscalador, pasoEscalador, type Escalador, type Ordenes } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { CIMA_ROMA } from './roma.ts';
import {
  CIMA_EL_CAIRO,
  CUSPIDE,
  ESFINGE,
  PALMERAS_EL_CAIRO,
  PARADAS_EL_CAIRO,
  PATAS_ESFINGE,
  PIRAMIDE,
  PORTAL_TOKIO,
  PUESTOS_EL_CAIRO,
  SUELO_EL_CAIRO,
  TERRAZAS,
  alturaRampaTokio,
  alturaSueloElCairo,
  alturaSueloElCairoLocal,
  aMundoElCairo,
  caraPiramide,
  generarFragmentosPiramide,
  generarPiramide,
  limiteElCairo,
  limiteElCairoLocal,
  llegadaPortalElCairo,
  medioLadoPiramide,
  puntoEnParada,
  zCaraSalientePiramide,
} from './elCairo.ts';
import { CAMELLOS, DESIERTO_CAMELLOS, camelloCerca, generarCamellos, golpeaCamello, posicionCamello } from './camellos.ts';
import { aLocalElCairo } from './elCairoMarco.ts';
import { lugarEn } from './madrid.ts';
import { crearMundo } from './mundo.ts';
import { crearPartida, pasoPartida } from './partida.ts';
import { ALTURA_PASARELA, PORTAL, CIMA_PUERTA } from './puerta.ts';

const SEMILLAS = [1, 7, 42, 777, 2026];
const paradas = [SUELO_EL_CAIRO, ...PARADAS_EL_CAIRO];

describe('El Cairo y la subida de la Gran Pirámide (decisión 079)', () => {
  it('El Cairo empieza donde acaba Roma (1560 m) y es otro sitio del mundo', () => {
    expect(SUELO_EL_CAIRO).toBe(CIMA_ROMA);
    expect(CIMA_EL_CAIRO - SUELO_EL_CAIRO).toBe(150);
    expect(lugarEn(aMundoElCairo(0, 0).x, aMundoElCairo(0, 0).z)).toBe('elcairo');
  });

  it('la pirámide: la pendiente de la de verdad (51,8°), 268 m de lado abajo y 32 en la cúspide; la cara sur se mete al subir', () => {
    expect(Math.atan(PIRAMIDE.pendiente) * (180 / Math.PI)).toBeCloseTo(51.84, 1);
    expect(medioLadoPiramide(0)).toBeCloseTo(133.9, 1);
    expect(medioLadoPiramide(PIRAMIDE.alto)).toBe(PIRAMIDE.arriba);
    expect(caraPiramide(SUELO_EL_CAIRO + 100).z).toBeGreaterThan(caraPiramide(SUELO_EL_CAIRO).z);
  });

  it('va del desierto (1560 m) a la cúspide (1710 m) en cuatro trozos, con saltos que se pueden dar', () => {
    for (const semilla of SEMILLAS) {
      const t = generarPiramide(semilla);
      expect(t.base).toBe(SUELO_EL_CAIRO);
      expect(t.rellano).toBe(CIMA_EL_CAIRO);
      for (let k = 0; k < paradas.length - 1; k++) {
        const deEste = t.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
        expect(deEste.length, `trozo ${k}`).toBeGreaterThan(10);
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

  it('cada saliente sale de la cara lo que ésta se ha metido desde el de abajo (se sube a plomo), sin pasar de 6 m', () => {
    const t = generarPiramide(7);
    for (const s of t.salientes) {
      expect(zCaraSalientePiramide(s)).toBe(caraPiramide(s.y).z);
      expect(s.fondo).toBeLessThanOrEqual(6);
      expect(Math.abs(s.u)).toBeLessThan(medioLadoPiramide(s.y - SUELO_EL_CAIRO));
    }
  });

  it('se pisan los salientes, las terrazas y la cúspide; desde abajo se atraviesan', () => {
    const t = generarPiramide(7);
    const s = t.salientes[10]!;
    expect(alturaSueloElCairoLocal(t, s.u, zCaraSalientePiramide(s) - s.fondo / 2, s.y + 0.01)).toBeCloseTo(s.y, 9);
    for (const y of PARADAS_EL_CAIRO) {
      const z = puntoEnParada(y);
      expect(alturaSueloElCairoLocal(t, -3, z, y + 0.01)).toBe(y);
      expect(alturaSueloElCairoLocal(t, -3, z, y - 0.5)).toBeLessThan(y);
    }
  });

  it('desde el último saliente de cada trozo se sube a su parada de un salto (y a la cúspide, arriba)', () => {
    const m = crearMundo(1);
    for (let k = 0; k < paradas.length - 1; k++) {
      const deEste = m.piramide.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
      const s = deEste[deEste.length - 1]!;
      const w = aMundoElCairo(s.u, zCaraSalientePiramide(s) - s.fondo + 0.4);
      const esc: Escalador = crearEscalador(w.x, s.y, w.z);
      esc.enSuelo = true;
      const o: Ordenes = { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI };
      pasoEscalador(esc, { ...o, saltar: true }, m.suelo, PASO, limiteElCairo);
      let doble = false;
      for (let i = 0; i < 300 && !(esc.enSuelo && esc.y >= paradas[k + 1]! - 1e-6); i++) {
        const saltar = !doble && esc.vy < 0;
        if (saltar) doble = true;
        pasoEscalador(esc, { ...o, saltar }, m.suelo, PASO, limiteElCairo);
      }
      expect(esc.y, `trozo ${k}`).toBeGreaterThanOrEqual(paradas[k + 1]! - 1e-6);
    }
  });

  it('la pirámide no se atraviesa (a cada altura, un cuadrado más estrecho); la Esfinge y sus patas, tampoco; arriba, pretil menos por la subida', () => {
    expect(limiteElCairoLocal({ x: 0, z: -medioLadoPiramide(0) + 2 }, SUELO_EL_CAIRO)).not.toBeNull();
    // A 100 m, delante de donde estaría la cara a ras de suelo: libre (la cara se ha metido).
    expect(limiteElCairoLocal({ x: 0, z: -medioLadoPiramide(0) + 2 }, SUELO_EL_CAIRO + 100)).toBeNull();
    expect(limiteElCairoLocal({ x: (ESFINGE.x0 + ESFINGE.x1) / 2, z: ESFINGE.z1 - 1 }, SUELO_EL_CAIRO)).not.toBeNull();
    for (const pata of PATAS_ESFINGE) expect(limiteElCairoLocal({ x: pata.x0 + 2, z: (pata.z0 + pata.z1) / 2 }, SUELO_EL_CAIRO)).not.toBeNull();
    // Entre las patas, un pasillo: se entra andando, rodeando la estela, hasta el pecho (decisión 111).
    const cz = (ESFINGE.z0 + ESFINGE.z1) / 2;
    expect(limiteElCairoLocal({ x: ESFINGE.x0 - 12, z: cz }, SUELO_EL_CAIRO)).toBeNull();
    expect(limiteElCairoLocal({ x: ESFINGE.x0 - 7.5, z: cz }, SUELO_EL_CAIRO)).not.toBeNull();
    expect(limiteElCairoLocal({ x: ESFINGE.x0 - 7.5, z: cz + 1.75 }, SUELO_EL_CAIRO)).toBeNull();
    expect(limiteElCairoLocal({ x: ESFINGE.x0 - 3, z: cz }, SUELO_EL_CAIRO)).toBeNull();
    expect(limiteElCairoLocal({ x: 0, z: -medioLadoPiramide(0) - 20 }, SUELO_EL_CAIRO)).toBeNull();
    expect(limiteElCairoLocal({ x: -6, z: CUSPIDE.z1 - 0.1 }, CIMA_EL_CAIRO)).not.toBeNull();
    expect(limiteElCairoLocal({ x: -6, z: CUSPIDE.z0 + 2.5 }, CIMA_EL_CAIRO)).toBeNull();
  });

  it('en la cúspide, el Portal hacia Tokio: el de Madrid 750 m más alto, dentro de ella', () => {
    const pie = PORTAL_TOKIO.z - PORTAL.grueso / 2 - PORTAL.rampa.largo + 0.1;
    expect(alturaRampaTokio(PORTAL_TOKIO.x, pie)).toBeCloseTo(CIMA_EL_CAIRO, 1);
    expect(alturaRampaTokio(PORTAL_TOKIO.x, PORTAL_TOKIO.z)).toBeCloseTo(ALTURA_PASARELA + CIMA_EL_CAIRO - CIMA_PUERTA, 9);
    expect(pie).toBeGreaterThan(CUSPIDE.z0);
    expect(PORTAL_TOKIO.z + PORTAL.grueso / 2 + PORTAL.pasarela.detras).toBeLessThan(CUSPIDE.z1);
    expect(PORTAL_TOKIO.x + PORTAL.radio + PORTAL.aro).toBeLessThan(CUSPIDE.x1);
  });

  it('se llega por el Portal del desierto, de pie y mirando a la pirámide, sin chocar con nada', () => {
    const l = llegadaPortalElCairo();
    expect(l.y).toBe(SUELO_EL_CAIRO);
    expect(l.z).toBeLessThan(-medioLadoPiramide(0) - 60);
    const m = crearMundo(1);
    const w = aMundoElCairo(l.x, l.z);
    expect(m.suelo(w.x, w.z, l.y + 0.05)).toBeCloseTo(SUELO_EL_CAIRO, 6);
    expect(m.limite({ ...w }, l.y)).toBeNull();
  });

  it('los tres fragmentos (90-92) flotan sobre la parte de fuera de un saliente, uno por tercio', () => {
    const t = generarPiramide(7);
    const f = generarFragmentosPiramide(7, t, 3);
    expect(f.map((x) => x.id)).toEqual([90, 91, 92]);
    for (let i = 0; i < 3; i++) {
      expect(f[i]!.y).toBeGreaterThan(SUELO_EL_CAIRO + (150 * i) / 3);
      expect(f[i]!.y).toBeLessThan(SUELO_EL_CAIRO + (150 * (i + 1)) / 3 + 2);
      expect(alturaSueloElCairoLocal(t, f[i]!.x, f[i]!.z, f[i]!.y)).toBeCloseTo(f[i]!.y - 1.2, 9);
    }
  });
});

describe('los camellos de El Cairo (decisión 079)', () => {
  const t = generarPiramide(7);
  const camellos = generarCamellos(7, t);

  it('andan por el desierto (sin llegar a la Esfinge) y uno por cada terraza; dan coces de 20', () => {
    expect(CAMELLOS.danio).toBe(20);
    expect(camellos.filter((c) => c.y === SUELO_EL_CAIRO).length).toBe(CAMELLOS.enElDesierto);
    for (const tz of TERRAZAS) expect(camellos.filter((c) => c.y === tz.y).length).toBe(1);
    expect(DESIERTO_CAMELLOS.x0).toBeGreaterThan(ESFINGE.x1);
  });

  it('van y vienen sin salirse de lo que se pisa: los de las terrazas, siempre sobre su terraza', () => {
    const m = crearMundo(7);
    for (const c of camellos) {
      for (let s = 0; s < 60; s += 0.5) {
        const p = posicionCamello(c, s);
        if (c.y === SUELO_EL_CAIRO) {
          expect(aLocalElCairo(p.x, p.z).z).toBeLessThan(-medioLadoPiramide(0) - 5);
        } else {
          expect(m.suelo(p.x, p.z, c.y + 0.01), `camello a ${c.y - SUELO_EL_CAIRO} m`).toBeCloseTo(c.y, 6);
        }
      }
    }
  });

  it('golpean a quien está en su suelo, pero no con el doble salto por encima; pegado a la cara de la terraza, pasan sin tocar', () => {
    expect(generarCamellos(7, t)).toEqual(camellos);
    const c = camellos[CAMELLOS.enElDesierto]!; // el de la primera terraza
    const p = posicionCamello(c, 3);
    expect(golpeaCamello(camellos, 3, p.x + 0.5, c.y, p.z)).toBe(true);
    expect(golpeaCamello(camellos, 3, p.x + 0.5, c.y + 2, p.z)).toBe(true);
    expect(golpeaCamello(camellos, 3, p.x + 0.5, c.y + 3, p.z)).toBe(false);
    // Donde se para el escalador del ordenador (cerca de la cara): a más de lo que alcanzan.
    const local = aLocalElCairo(p.x, p.z);
    const zSeguro = aMundoElCairo(local.x, puntoEnParada(c.y)).z;
    expect(golpeaCamello(camellos, 3, p.x, c.y, zSeguro)).toBe(false);
    expect(camelloCerca(camellos, 3, p.x + 4, c.y, p.z, 6)).toBe(true);
    const partida = crearPartida();
    partida.tiempo = 3; // (pasoPartida suma el paso, que aquí es 0)
    const jugadas = pasoPartida(partida, { x: p.x, y: c.y, z: p.z, aterrizaje: 0 }, { fragmentos: [], murcielagos: [], camellos }, 0);
    expect(jugadas).toContainEqual({ tipo: 'golpe', danio: 20, animal: 'camello' });
    expect(partida.vida).toBe(80);
  });
});

describe('lo de junto a la llegada choca (decisión 083)', () => {
  const t = generarPiramide(1);
  const suelo = (x: number, z: number, techo: number) => alturaSueloElCairo(t, x, z, techo);
  function andar(x: number, z: number, giroCamara: number, pasos: number, saltoEn = -1, pararEn = Infinity) {
    const p = aMundoElCairo(x, z);
    const e = crearEscalador(p.x, SUELO_EL_CAIRO, p.z);
    for (let i = 0; i < pasos; i++) pasoEscalador(e, { moverX: 0, moverY: i < pararEn ? 1 : 0, saltar: i === saltoEn, giroCamara }, suelo, PASO, limiteElCairo);
    return { ...aLocalElCairo(e.x, e.z), y: e.y - SUELO_EL_CAIRO, enSuelo: e.enSuelo };
  }
  const NORTE = Math.PI;
  const ESTE = -Math.PI / 2;

  it('las palmeras no se atraviesan', () => {
    const [x, z] = PALMERAS_EL_CAIRO[0]!;
    expect(andar(x - 4, z, ESTE, 120).x).toBeLessThan(x);
  });

  it('la mesa de un puesto tampoco, pero de un salto se sube a ella', () => {
    const [x, z] = PUESTOS_EL_CAIRO[0]!;
    // Por el hueco entre los postes de delante, hacia la mesa.
    expect(andar(x, z - 5, NORTE, 120).z).toBeLessThan(z - 1.4);
    const encima = andar(x, z - 2.5, NORTE, 150, 1, 20);
    expect(encima.enSuelo).toBe(true);
    expect(encima.y).toBeCloseTo(0.95);
  });
});
