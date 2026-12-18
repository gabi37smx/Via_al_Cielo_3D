import { describe, expect, it } from 'vitest';
import { crearEscalador, pasoEscalador, type Escalador, type Ordenes } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { CIMA_EL_CAIRO } from './elCairo.ts';
import { lugarEn } from './madrid.ts';
import { crearMundo } from './mundo.ts';
import { ALTURA_PASARELA, CIMA_PUERTA, PORTAL } from './puerta.ts';
import {
  CEREZOS,
  CIMA_TOKIO,
  GROSOR_TEJADO,
  HONDO,
  KAMINARIMON,
  NAKAMISE,
  PAGODA,
  PARADAS_TOKIO,
  PORTAL_RIO,
  REMATE,
  SUELO_TOKIO,
  TEJADOS,
  TERRAZA_PAGODA,
  TORII,
  aLocalTokio,
  aMundoTokio,
  alturaEnParada,
  alturaRampaRio,
  alturaSueloTokio,
  alturaSueloTokioLocal,
  alturaTejado,
  caraPagoda,
  generarFragmentosPagoda,
  generarPagoda,
  grosorParadaTokio,
  limiteTokio,
  limiteTokioLocal,
  llegadaPortalTokio,
  medioLadoPagoda,
  puntoEnParada,
  zCaraSalientePagoda,
} from './tokio.ts';

const SEMILLAS = [1, 7, 42, 777, 2026];
const paradas = [SUELO_TOKIO, ...PARADAS_TOKIO];

describe('Tokio y la subida de la pagoda de Asakusa (decisión 128)', () => {
  it('Tokio empieza donde acaba El Cairo (1710 m) y es otro sitio del mundo', () => {
    expect(SUELO_TOKIO).toBe(CIMA_EL_CAIRO);
    expect(CIMA_TOKIO - SUELO_TOKIO).toBe(150);
    expect(lugarEn(aMundoTokio(0, 0).x, aMundoTokio(0, 0).z)).toBe('tokio');
  });

  it('la pagoda: cinco pisos, cada uno más estrecho; cuatro tejados que vuelan 4 m por delante de la pared', () => {
    expect([0, 30, 60, 90, 120].map(medioLadoPagoda)).toEqual([24, 22, 20, 18, 16]);
    expect(TEJADOS.map((t) => t.y - SUELO_TOKIO)).toEqual([30, 60, 90, 120]);
    for (const t of TEJADOS) expect(-t.fuera).toBeCloseTo(caraPagoda(t.y - 1).z - PAGODA.vuelo, 9);
  });

  it('los tejados están inclinados: suben hacia la pared y en las esquinas; por debajo, llanos', () => {
    const t = TEJADOS[0]!;
    expect(alturaTejado(t, 0, -t.fuera)).toBeCloseTo(t.y, 9);
    expect(alturaTejado(t, 0, -t.dentro)).toBeCloseTo(t.y + (t.fuera - t.dentro) * PAGODA.pendiente, 9);
    expect(alturaTejado(t, t.fuera, -t.fuera)).toBeCloseTo(t.y + PAGODA.esquina.alto, 9);
    expect(alturaTejado(t, 0, -t.fuera - 0.1)).toBe(-Infinity);
    const arriba = alturaTejado(t, 3, -t.fuera + 2);
    expect(grosorParadaTokio(3, -t.fuera + 2, arriba)).toBeCloseTo(arriba - (t.y - GROSOR_TEJADO), 9);
  });

  it('se anda por el tejado hasta la pared sin dar saltos ni despegarse, también por la esquina', () => {
    const m = crearMundo(1);
    const t = TEJADOS[1]!;
    for (const [x, z, giro] of [[0, -t.fuera + 0.5, Math.PI], [t.fuera - 6, -t.fuera + 1, -Math.PI / 2]] as const) {
      const w = aMundoTokio(x, z);
      const e = crearEscalador(w.x, alturaTejado(t, x, z), w.z);
      e.enSuelo = true;
      for (let i = 0; i < 70; i++) {
        pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara: giro }, m.suelo, PASO, limiteTokio);
        const l = aLocalTokio(e.x, e.z);
        if (alturaTejado(t, l.x, l.z) === -Infinity) break; // ya fuera, por el borde
        expect(e.enSuelo, `paso ${i}`).toBe(true);
        expect(e.y, `paso ${i}`).toBeCloseTo(alturaTejado(t, l.x, l.z), 5);
      }
    }
  });

  it('va del recinto (1710 m) a la terraza (1860 m) en cinco trozos, con saltos que se pueden dar', () => {
    for (const semilla of SEMILLAS) {
      const t = generarPagoda(semilla);
      expect(t.base).toBe(SUELO_TOKIO);
      expect(t.rellano).toBe(CIMA_TOKIO);
      for (let k = 0; k < paradas.length - 1; k++) {
        const deEste = t.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
        expect(deEste.length, `trozo ${k}`).toBeGreaterThan(7);
        let antes = paradas[k]!;
        for (const s of deEste) {
          expect(s.y - antes).toBeGreaterThan(0.9);
          expect(s.y - antes).toBeLessThanOrEqual(5 + 1e-9); // el primero de cada piso cuenta con lo que sube el tejado
          antes = s.y;
        }
        const hueco = paradas[k + 1]! - antes;
        expect(hueco, `trozo ${k}`).toBeGreaterThanOrEqual(2.5 - 1e-9);
        expect(hueco, `trozo ${k}`).toBeLessThanOrEqual(3.4 + 1e-9);
      }
    }
  });

  it('se pisan los salientes, los tejados y la terraza; desde abajo se atraviesan', () => {
    const t = generarPagoda(7);
    const s = t.salientes[10]!;
    expect(alturaSueloTokioLocal(t, s.u, zCaraSalientePagoda(s) - s.fondo / 2, s.y + 0.01)).toBeCloseTo(s.y, 9);
    for (const y of PARADAS_TOKIO) {
      const z = puntoEnParada(y);
      const h = alturaEnParada(y);
      expect(alturaSueloTokioLocal(t, -9, z, h + 0.01)).toBeCloseTo(h, 9);
      expect(alturaSueloTokioLocal(t, -9, z, y - 0.5)).toBeLessThan(y);
    }
  });

  it('desde el último saliente de cada trozo se sube a su tejado de un salto (y a la terraza, arriba)', () => {
    const m = crearMundo(1);
    for (let k = 0; k < paradas.length - 1; k++) {
      const deEste = m.pagoda.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
      const s = deEste[deEste.length - 1]!;
      const w = aMundoTokio(s.u, zCaraSalientePagoda(s) - s.fondo + 0.4);
      const esc: Escalador = crearEscalador(w.x, s.y, w.z);
      esc.enSuelo = true;
      const o: Ordenes = { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI };
      pasoEscalador(esc, { ...o, saltar: true }, m.suelo, PASO, limiteTokio);
      let doble = false;
      for (let i = 0; i < 300 && !(esc.enSuelo && esc.y >= paradas[k + 1]! - 1e-6); i++) {
        const saltar = !doble && esc.vy < 0;
        if (saltar) doble = true;
        pasoEscalador(esc, { ...o, saltar }, m.suelo, PASO, limiteTokio);
      }
      expect(esc.y, `trozo ${k}`).toBeGreaterThanOrEqual(paradas[k + 1]! - 1e-6);
    }
  });

  it('no se atraviesan la pagoda, el templo ni el remate; la terraza tiene barandilla menos por la subida', () => {
    expect(limiteTokioLocal({ x: 0, z: -23 }, SUELO_TOKIO)).not.toBeNull();
    // A 130 m, delante de donde estaría la pared de abajo: libre (la pagoda se ha estrechado).
    expect(limiteTokioLocal({ x: 0, z: -23 }, SUELO_TOKIO + 130)).toBeNull();
    const H = HONDO.cuerpo;
    expect(limiteTokioLocal({ x: H.x0 + 1, z: (H.z0 + H.z1) / 2 }, SUELO_TOKIO)).not.toBeNull();
    expect(limiteTokioLocal({ x: REMATE.x, z: REMATE.z - REMATE.medio + 0.5 }, CIMA_TOKIO)).not.toBeNull();
    const C = TERRAZA_PAGODA;
    expect(limiteTokioLocal({ x: C.x0 + 0.1, z: -12 }, CIMA_TOKIO)).not.toBeNull();
    expect(limiteTokioLocal({ x: -14, z: C.z1 - 0.1 }, CIMA_TOKIO)).not.toBeNull();
    expect(limiteTokioLocal({ x: -6, z: C.z0 + 0.2 }, CIMA_TOKIO)).toBeNull();
  });

  it('en la terraza, el Portal hacia Río: el de Madrid 900 m más alto, dentro de ella y sin tocar el remate', () => {
    const pie = PORTAL_RIO.z - PORTAL.grueso / 2 - PORTAL.rampa.largo + 0.1;
    expect(alturaRampaRio(PORTAL_RIO.x, pie)).toBeCloseTo(CIMA_TOKIO, 1);
    expect(alturaRampaRio(PORTAL_RIO.x, PORTAL_RIO.z)).toBeCloseTo(ALTURA_PASARELA + CIMA_TOKIO - CIMA_PUERTA, 9);
    expect(pie).toBeGreaterThan(TERRAZA_PAGODA.z0);
    expect(PORTAL_RIO.z + PORTAL.grueso / 2 + PORTAL.pasarela.detras).toBeLessThan(TERRAZA_PAGODA.z1);
    expect(PORTAL_RIO.x + PORTAL.radio + PORTAL.aro).toBeLessThan(TERRAZA_PAGODA.x1);
  });

  it('se llega por el Portal del recinto, de pie y mirando a la pagoda, sin chocar con nada; y se anda hasta ella', () => {
    const l = llegadaPortalTokio();
    expect(l.y).toBe(SUELO_TOKIO);
    expect(l.z).toBeLessThan(KAMINARIMON.z - 20);
    const m = crearMundo(1);
    const w = aMundoTokio(l.x, l.z);
    expect(m.suelo(w.x, w.z, l.y + 0.05)).toBeCloseTo(SUELO_TOKIO, 6);
    expect(m.limite({ ...w }, l.y)).toBeNull();
    // Todo recto: por debajo del farol, por la calle Nakamise, hasta la pared.
    const e = crearEscalador(w.x, l.y, w.z);
    e.enSuelo = true;
    for (let i = 0; i < 60 * 60; i++) pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI }, m.suelo, PASO, m.limite);
    expect(aLocalTokio(e.x, e.z).z).toBeGreaterThan(-PAGODA.pisos[0] - 1.5);
    expect(e.y).toBeCloseTo(SUELO_TOKIO, 6);
  });

  it('los tres fragmentos (100-102) flotan sobre la parte de fuera de un saliente, uno por tercio', () => {
    const t = generarPagoda(7);
    const f = generarFragmentosPagoda(7, t, 3);
    expect(f.map((x) => x.id)).toEqual([100, 101, 102]);
    for (let i = 0; i < 3; i++) {
      expect(f[i]!.y).toBeGreaterThan(SUELO_TOKIO + (150 * i) / 3);
      expect(f[i]!.y).toBeLessThan(SUELO_TOKIO + (150 * (i + 1)) / 3 + 2);
      expect(alturaSueloTokioLocal(t, f[i]!.x, f[i]!.z, f[i]!.y)).toBeCloseTo(f[i]!.y - 1.2, 9);
    }
  });
});

describe('lo del recinto del templo choca (decisión 083)', () => {
  const t = generarPagoda(1);
  const suelo = (x: number, z: number, techo: number) => alturaSueloTokio(t, x, z, techo);
  function andar(x: number, z: number, giroCamara: number, pasos: number) {
    const p = aMundoTokio(x, z);
    const e = crearEscalador(p.x, SUELO_TOKIO, p.z);
    for (let i = 0; i < pasos; i++) pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara }, suelo, PASO, limiteTokio);
    return aLocalTokio(e.x, e.z);
  }
  const OESTE = -Math.PI / 2; // hacia +x
  const NORTE = Math.PI;

  it('los cerezos, los postes del torii y las tiendas no se atraviesan', () => {
    const [x, z] = CEREZOS[0]!;
    expect(andar(x - 4, z, OESTE, 120).x).toBeLessThan(x);
    expect(andar(TORII.x - TORII.medio - 4, TORII.z, OESTE, 120).x).toBeLessThan(TORII.x - TORII.medio);
    expect(andar(3, (NAKAMISE.tramos[0][0] + NAKAMISE.tramos[0][1]) / 2, OESTE, 200).x).toBeLessThan(NAKAMISE.x0);
  });

  it('por los lados de la Puerta del Trueno no se pasa; por el medio, por debajo del farol, sí', () => {
    const K = KAMINARIMON;
    expect(andar((K.hueco + K.ancho) / 2, K.z - 8, NORTE, 300).z).toBeLessThan(K.z - K.fondo);
    expect(andar(0, K.z - 8, NORTE, 300).z).toBeGreaterThan(K.z + K.fondo);
  });
});
