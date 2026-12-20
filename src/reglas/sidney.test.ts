import { describe, expect, it } from 'vitest';
import { crearEscalador, pasoEscalador, type Escalador, type Ordenes } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { lugarEn } from './madrid.ts';
import { crearMundo } from './mundo.ts';
import { ALTURA_PASARELA, CIMA_PUERTA, PORTAL } from './puerta.ts';
import { CIMA_RIO } from './rio.ts';
import {
  ALTOS_OPERA,
  CIMA_SIDNEY,
  EUCALIPTOS,
  FARO,
  FURGONETA,
  JACARANDAS,
  MIRADORES_SIDNEY,
  OBSTACULOS_SIDNEY,
  PARADAS_SIDNEY,
  PORTAL_MARRAKECH,
  SALAS_SIDNEY,
  SALA_GRANDE,
  SOCORRISTA,
  SUELO_SIDNEY,
  TERRAZA_SIDNEY,
  aLocalSidney,
  aMundoSidney,
  alturaRampaMarrakech,
  alturaSueloSidney,
  alturaSueloSidneyLocal,
  caraOpera,
  detrasVela,
  frenteOpera,
  frenteVela,
  fueraDeSala,
  generarFragmentosOpera,
  generarOpera,
  limiteSidney,
  limiteSidneyLocal,
  llegadaPortalSidney,
  lomoVela,
  medioAnchoVela,
  puntoEnParada,
  topeVela,
  zCaraSalienteOpera,
  zDetrasSalienteOpera,
} from './sidney.ts';

const SEMILLAS = [1, 7, 42, 777, 2026];
const paradas = [SUELO_SIDNEY, ...PARADAS_SIDNEY];

describe('Sídney y la subida de la Ópera (decisión 140)', () => {
  it('Sídney empieza donde acaba Río (2010 m) y es otro sitio del mundo', () => {
    expect(SUELO_SIDNEY).toBe(CIMA_RIO);
    expect(CIMA_SIDNEY - SUELO_SIDNEY).toBe(150);
    expect(lugarEn(aMundoSidney(0, 0).x, aMundoSidney(0, 0).z)).toBe('sidney');
  });

  it('cada vela es un arco apuntado: su ancho en el suelo, cero en la punta, y se inclina hacia el norte', () => {
    for (const s of SALAS_SIDNEY)
      for (const v of s.velas) {
        expect(medioAnchoVela(v, 0)).toBeCloseTo(v.ancho, 9);
        expect(medioAnchoVela(v, v.alto)).toBeCloseTo(0, 9);
        for (let h = 1; h < v.alto; h++) {
          expect(medioAnchoVela(v, h)).toBeLessThan(medioAnchoVela(v, h - 1));
          expect(lomoVela(v, h)).toBeGreaterThan(lomoVela(v, h - 1));
        }
        expect(lomoVela(v, v.alto)).toBeCloseTo(v.z + v.inclina, 9);
      }
  });

  it('las velas van encajadas: a cada altura, la de detrás es más ancha, queda más atrás y tapa el final de la de delante', () => {
    for (const s of SALAS_SIDNEY)
      for (let i = 0; i < s.velas.length - 1; i++) {
        const [a, b] = [s.velas[i]!, s.velas[i + 1]!];
        for (let h = 0; h < topeVela(a); h++) {
          expect(medioAnchoVela(b, h), `vela ${i} a ${h} m`).toBeGreaterThan(medioAnchoVela(a, h));
          expect(lomoVela(b, h), `vela ${i} a ${h} m`).toBeGreaterThan(lomoVela(a, h));
          expect(detrasVela(s, i, h), `vela ${i} a ${h} m`).toBeGreaterThan(lomoVela(a, h));
        }
      }
  });

  it('de una vela se sale por el lado más cercano; por las esquinas, redondas, sin engancharse', () => {
    const v = SALA_GRANDE.velas[0]!;
    const p = { x: 0, z: v.z + 1 };
    expect(fueraDeSala(SALA_GRANDE, p, 0, 0)).toEqual({ nx: 0, nz: 1 });
    expect(p.z).toBeCloseTo(v.z, 9);
    for (const dx of [0, 10, 24, 28, 31]) {
      const z = frenteVela(v, dx, 0);
      expect(fueraDeSala(SALA_GRANDE, { x: dx, z: z - 0.01 }, 0, 0), `x ${dx}`).toBeNull();
      const q = { x: dx, z: z + 0.2 };
      const n = fueraDeSala(SALA_GRANDE, q, 0, 0)!;
      expect(Math.hypot(n.nx, n.nz)).toBeCloseTo(1, 9);
      expect(fueraDeSala(SALA_GRANDE, { x: q.x, z: q.z - 1e-6 }, 0, 0), `x ${dx}`).toBeNull();
    }
    // A 20 m de alto, por donde abajo estaba la vela ya se pasa.
    expect(fueraDeSala(SALA_GRANDE, { x: 32, z: v.z + 5 }, 30, 0)).toBeNull();
  });

  it('va del muelle (2010 m) a la terraza (2160 m) en cuatro trozos, uno por vela, con saltos que se pueden dar', () => {
    for (const semilla of SEMILLAS) {
      const t = generarOpera(semilla);
      expect(t.base).toBe(SUELO_SIDNEY);
      expect(t.rellano).toBe(CIMA_SIDNEY);
      for (let k = 0; k < paradas.length - 1; k++) {
        const deEste = t.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
        expect(deEste.length, `trozo ${k}`).toBeGreaterThan(8);
        let antes = paradas[k]!;
        for (const s of deEste) {
          expect(s.y - antes).toBeGreaterThan(0.9);
          expect(s.y - antes).toBeLessThanOrEqual(4.2 + 1e-9);
          antes = s.y;
        }
        const hueco = paradas[k + 1]! - antes;
        expect(hueco, `trozo ${k}`).toBeGreaterThanOrEqual(2.5 - 1e-9);
        expect(hueco, `trozo ${k}`).toBeLessThanOrEqual(3.4 + 1e-9);
      }
    }
  });

  it('cada saliente sale de una vela: por detrás llega hasta ella de lado a lado (sin hueco por el que colarse)', () => {
    for (const semilla of SEMILLAS)
      for (const s of generarOpera(semilla).salientes) {
        const h = s.y - SUELO_SIDNEY;
        for (const x of [s.u - s.ancho / 2, s.u, s.u + s.ancho / 2]) {
          const z = frenteOpera(x, h);
          expect(Number.isFinite(z), `a ${h.toFixed(1)} m, x ${x.toFixed(1)}`).toBe(true);
          expect(zDetrasSalienteOpera(s)).toBeGreaterThanOrEqual(z - 1e-9);
          // Y por delante asoma: la vela no se lo come.
          expect(z).toBeGreaterThan(zCaraSalienteOpera(s) - s.fondo + 1);
        }
      }
  });

  it('se pisan los salientes, los miradores y la terraza; desde abajo se atraviesan', () => {
    const t = generarOpera(7);
    const s = t.salientes[10]!;
    expect(alturaSueloSidneyLocal(t, s.u, zCaraSalienteOpera(s) - s.fondo / 2, s.y + 0.01)).toBeCloseTo(s.y, 9);
    for (const y of PARADAS_SIDNEY) {
      const z = puntoEnParada(y);
      expect(alturaSueloSidneyLocal(t, 6, z, y + 0.01)).toBeCloseTo(y, 9);
      expect(alturaSueloSidneyLocal(t, 6, z, y - 0.5)).toBeLessThan(y);
    }
  });

  it('desde el último saliente de cada trozo se sube a su mirador de un salto (y a la terraza, arriba)', () => {
    const m = crearMundo(1);
    for (let k = 0; k < paradas.length - 1; k++) {
      const deEste = m.opera.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
      const s = deEste[deEste.length - 1]!;
      const w = aMundoSidney(s.u, zCaraSalienteOpera(s) - s.fondo + 0.4);
      const esc: Escalador = crearEscalador(w.x, s.y, w.z);
      esc.enSuelo = true;
      const o: Ordenes = { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI };
      pasoEscalador(esc, { ...o, saltar: true }, m.suelo, PASO, limiteSidney);
      let doble = false;
      for (let i = 0; i < 300 && !(esc.enSuelo && esc.y >= paradas[k + 1]! - 1e-6); i++) {
        const saltar = !doble && esc.vy < 0;
        if (saltar) doble = true;
        pasoEscalador(esc, { ...o, saltar }, m.suelo, PASO, limiteSidney);
      }
      expect(esc.y, `trozo ${k}`).toBeGreaterThanOrEqual(paradas[k + 1]! - 1e-6);
    }
  });

  it('no se atraviesan las velas; los miradores y la terraza tienen barandilla, menos por la subida', () => {
    expect(limiteSidneyLocal({ x: 0, z: SALA_GRANDE.velas[0]!.z + 1 }, SUELO_SIDNEY)).not.toBeNull();
    for (const s of SALAS_SIDNEY) expect(limiteSidneyLocal({ x: s.x, z: s.velas[0]!.z + 1 }, SUELO_SIDNEY)).not.toBeNull();
    const C = TERRAZA_SIDNEY;
    expect(limiteSidneyLocal({ x: C.x0 + 0.1, z: 10 }, CIMA_SIDNEY)).not.toBeNull();
    expect(limiteSidneyLocal({ x: 22, z: C.z1 - 0.1 }, CIMA_SIDNEY)).not.toBeNull();
    expect(limiteSidneyLocal({ x: 8, z: C.z0 + 0.2 }, CIMA_SIDNEY)).toBeNull();
    // Por el medio de la terraza sigue subiendo la quinta vela.
    expect(limiteSidneyLocal({ x: 0, z: C.z1 - 3 }, CIMA_SIDNEY)).not.toBeNull();
    for (const m of MIRADORES_SIDNEY) {
      expect(limiteSidneyLocal({ x: m.rect.x1 - 0.1, z: (m.rect.z0 + m.rect.z1) / 2 }, m.y)).not.toBeNull();
      expect(limiteSidneyLocal({ x: 4, z: m.rect.z0 + 0.2 }, m.y)).toBeNull();
    }
  });

  it('en la terraza, el Portal hacia Marrakech: el de Madrid 1200 m más alto, dentro de la terraza y sin tocar la quinta vela', () => {
    const pie = PORTAL_MARRAKECH.z - PORTAL.grueso / 2 - PORTAL.rampa.largo + 0.1;
    expect(alturaRampaMarrakech(PORTAL_MARRAKECH.x, pie)).toBeCloseTo(CIMA_SIDNEY, 1);
    expect(alturaRampaMarrakech(PORTAL_MARRAKECH.x, PORTAL_MARRAKECH.z)).toBeCloseTo(ALTURA_PASARELA + CIMA_SIDNEY - CIMA_PUERTA, 9);
    const final = PORTAL_MARRAKECH.z + PORTAL.grueso / 2 + PORTAL.pasarela.detras;
    expect(pie).toBeGreaterThan(TERRAZA_SIDNEY.z0);
    expect(final).toBeLessThan(TERRAZA_SIDNEY.z1);
    const medio = PORTAL.radio + PORTAL.aro;
    expect(PORTAL_MARRAKECH.x - medio).toBeGreaterThan(TERRAZA_SIDNEY.x0);
    const quinta = SALA_GRANDE.velas[4]!;
    for (let y = ALTOS_OPERA[3]; y < ALTOS_OPERA[3] + 12; y++) expect(frenteVela(quinta, PORTAL_MARRAKECH.x + medio, y)).toBeGreaterThan(PORTAL_MARRAKECH.z + PORTAL.grueso / 2);
    expect(frenteVela(quinta, PORTAL_MARRAKECH.x + 1.5, ALTOS_OPERA[3])).toBeGreaterThan(final);
  });

  it('se llega por el Portal del muelle, de pie y mirando a la Ópera; y se anda todo recto hasta ella', () => {
    const l = llegadaPortalSidney();
    expect(l.y).toBe(SUELO_SIDNEY);
    const m = crearMundo(1);
    const w = aMundoSidney(l.x, l.z);
    expect(m.suelo(w.x, w.z, l.y + 0.05)).toBeCloseTo(SUELO_SIDNEY, 6);
    expect(m.limite({ ...w }, l.y)).toBeNull();
    const e = crearEscalador(w.x, l.y, w.z);
    e.enSuelo = true;
    for (let i = 0; i < 60 * 60; i++) pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI }, m.suelo, PASO, m.limite);
    expect(aLocalSidney(e.x, e.z).z).toBeGreaterThan(caraOpera(SUELO_SIDNEY).z - 1.5);
    expect(e.y).toBeCloseTo(SUELO_SIDNEY, 6);
  });

  it('los tres fragmentos (120-122) flotan sobre la parte de fuera de un saliente, uno por tercio', () => {
    const t = generarOpera(7);
    const f = generarFragmentosOpera(7, t, 3);
    expect(f.map((x) => x.id)).toEqual([120, 121, 122]);
    for (let i = 0; i < 3; i++) {
      expect(f[i]!.y).toBeGreaterThan(SUELO_SIDNEY + (150 * i) / 3);
      expect(f[i]!.y).toBeLessThan(SUELO_SIDNEY + (150 * (i + 1)) / 3 + 2);
      expect(alturaSueloSidneyLocal(t, f[i]!.x, f[i]!.z, f[i]!.y)).toBeCloseTo(f[i]!.y - 1.2, 9);
    }
  });
});

describe('lo del muelle de Sídney choca (decisión 083)', () => {
  const t = generarOpera(1);
  const suelo = (x: number, z: number, techo: number) => alturaSueloSidney(t, x, z, techo);
  function andar(x: number, z: number, giroCamara: number, pasos: number) {
    const p = aMundoSidney(x, z);
    const e = crearEscalador(p.x, SUELO_SIDNEY, p.z);
    for (let i = 0; i < pasos; i++) pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara }, suelo, PASO, limiteSidney);
    return aLocalSidney(e.x, e.z);
  }
  const OESTE = -Math.PI / 2; // hacia +x
  const NORTE = Math.PI;

  it('las jacarandas, los eucaliptos, el faro, la furgoneta y la caseta no se atraviesan', () => {
    for (const [x, z] of [JACARANDAS[0]!, EUCALIPTOS[0]!]) expect(andar(x - 4, z, OESTE, 120).x).toBeLessThan(x);
    expect(andar(FARO.x, FARO.z - 8, NORTE, 250).z).toBeLessThan(FARO.z - FARO.radio);
    expect(andar(FURGONETA.x - 6, FURGONETA.z, OESTE, 250).x).toBeLessThan(FURGONETA.x - FURGONETA.mx);
    expect(andar(SOCORRISTA.x, SOCORRISTA.z - 8, NORTE, 250).z).toBeLessThan(SOCORRISTA.z - SOCORRISTA.m);
  });

  it('nada del muelle se pisa entre sí ni con las velas (ni un árbol dentro de la caseta)', () => {
    // (El faro va pegado a su caseta: es lo mismo.)
    for (const p of OBSTACULOS_SIDNEY.postes.filter((q) => q.x !== FARO.x || q.z !== FARO.z)) {
      for (const c of OBSTACULOS_SIDNEY.cajas) expect(Math.abs(p.x - c.x) < c.mx + p.r && Math.abs(p.z - c.z) < c.mz + p.r, `(${p.x}, ${p.z})`).toBe(false);
      for (const s of SALAS_SIDNEY) expect(fueraDeSala(s, { x: p.x, z: p.z }, 0, p.r), `(${p.x}, ${p.z})`).toBeNull();
    }
  });
});
