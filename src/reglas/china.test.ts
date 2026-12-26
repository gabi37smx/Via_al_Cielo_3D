import { describe, expect, it } from 'vitest';
import { crearEscalador, pasoEscalador, type Escalador, type Ordenes } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import {
  ADARVES_CHINA,
  ALMENAS,
  ALTO_MURALLA,
  BALUARTE,
  BORDES_CHINA,
  CIMA_CHINA,
  CUMBRE_CHINA,
  ESTANQUE_CHINA,
  LEON,
  LEONES,
  MACIZO_MURALLA,
  MURETES,
  OBSTACULOS_CHINA,
  PABELLON_CHINA,
  PAIFANG,
  PARADAS_CHINA,
  PARTES_MURALLA,
  PORTAL_INDIA,
  PUENTE_CHINA,
  PUESTOS_CHINA,
  PUESTO_CHINA,
  SUELO_CHINA,
  TORRE_TAMBOR,
  aLocalChina,
  aMundoChina,
  alturaRampaIndia,
  alturaSueloChina,
  alturaSueloChinaLocal,
  caraMuralla,
  generarFragmentosMuralla,
  generarMuralla,
  limiteChina,
  limiteChinaLocal,
  llegadaPortalChina,
  puntoEnParada,
  zCaraSalienteMuralla,
} from './china.ts';
import { CIMA_GRECIA } from './grecia.ts';
import { lugarEn } from './madrid.ts';
import { crearMundo } from './mundo.ts';
import { ALTURA_PASARELA, CIMA_PUERTA, PORTAL } from './puerta.ts';

const SEMILLAS = [1, 7, 42, 777, 2026];
const paradas = [SUELO_CHINA, ...PARADAS_CHINA];
const QUIETO: Ordenes = { moverX: 0, moverY: 0, saltar: false, giroCamara: Math.PI };

describe('China y la subida de la Gran Muralla (decisión 151)', () => {
  it('China empieza donde acaba Grecia (2760 m) y es otro sitio del mundo', () => {
    expect(SUELO_CHINA).toBe(CIMA_GRECIA);
    expect(CIMA_CHINA - SUELO_CHINA).toBe(150);
    expect(ALTO_MURALLA).toBe(150);
    expect(lugarEn(aMundoChina(0, 0).x, aMundoChina(0, 0).z)).toBe('china');
  });

  it('va del pueblo (2760 m) a la torre más alta (2910 m) por la roca, la puerta y la muralla, con saltos que se pueden dar', () => {
    for (const semilla of SEMILLAS) {
      const t = generarMuralla(semilla);
      expect(t.base).toBe(SUELO_CHINA);
      expect(t.rellano).toBe(CIMA_CHINA);
      for (let k = 0; k < paradas.length - 1; k++) {
        const suyos = t.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
        expect(suyos.length, `trozo ${k}`).toBeGreaterThan(6);
        let antes = paradas[k]!;
        for (const s of suyos) {
          expect(s.y - antes).toBeGreaterThan(0.9);
          expect(s.y - antes).toBeLessThanOrEqual(4.2 + 1e-9);
          antes = s.y;
        }
        const hueco = paradas[k + 1]! - antes;
        expect(hueco, `trozo ${k}`).toBeGreaterThan(0.9);
        expect(hueco, `trozo ${k}`).toBeLessThanOrEqual(3.4 + 1e-9);
      }
    }
  });

  it('los salientes van por el medio: ninguno toca un baluarte ni sube debajo de las almenas', () => {
    for (const semilla of SEMILLAS) for (const s of generarMuralla(semilla).salientes) expect(Math.abs(s.u) + s.ancho / 2, `semilla ${semilla}: a ${s.y.toFixed(1)} m`).toBeLessThan(Math.min(ALMENAS.desde, BALUARTE.x0));
  });

  it('se pisan los salientes, los adarves y la cumbre; desde abajo se atraviesan', () => {
    const t = generarMuralla(7);
    const s = t.salientes[10]!;
    expect(alturaSueloChinaLocal(t, s.u, zCaraSalienteMuralla(s) - s.fondo / 2, s.y + 0.01)).toBeCloseTo(s.y, 9);
    for (const y of PARADAS_CHINA) {
      const z = puntoEnParada(y);
      expect(alturaSueloChinaLocal(t, -3, z, y + 0.01)).toBeCloseTo(y, 9);
      expect(alturaSueloChinaLocal(t, -3, z, y - 0.5)).toBeLessThan(y);
    }
  });

  it('las almenas se pisan: si caes encima, te quedas de pie (no te aparta de golpe); y andando no se cae nadie por los lados', () => {
    const m = crearMundo(1);
    for (const q of MURETES) {
      const x = (q.x0 + q.x1) / 2;
      const z = q.z1 - q.z0 > 1 ? 2 : (q.z0 + q.z1) / 2;
      const w = aMundoChina(x, z);
      const e = crearEscalador(w.x, SUELO_CHINA + q.h + 3, w.z);
      for (let i = 0; i < 90; i++) pasoEscalador(e, QUIETO, m.suelo, PASO, m.limite);
      expect(e.y, `murete en (${x}, ${z})`).toBeGreaterThanOrEqual(SUELO_CHINA + q.h + ALMENAS.murete - 1e-6);
      expect(e.enSuelo).toBe(true);
      expect(Math.hypot(e.x - w.x, e.z - w.z)).toBeLessThan(0.3);
    }
    // Andando hacia el borde de un lado de cada adarve y de la cumbre: el murete para.
    for (const p of PARTES_MURALLA) {
      const w = aMundoChina(p.w - 4, p.z + 2.5);
      const e = crearEscalador(w.x, SUELO_CHINA + p.h1, w.z);
      e.enSuelo = true;
      for (let i = 0; i < 240; i++) pasoEscalador(e, { ...QUIETO, moverY: 1, giroCamara: -Math.PI / 2 }, m.suelo, PASO, m.limite);
      expect(e.y, `a ${p.h1} m`).toBeCloseTo(SUELO_CHINA + p.h1, 6);
      expect(aLocalChina(e.x, e.z).x).toBeLessThan(p.w - ALMENAS.grueso);
    }
  });

  it('desde el último saliente de cada trozo se sube a su adarve de un salto (y a la cumbre, arriba)', () => {
    const m = crearMundo(1);
    for (let k = 0; k < paradas.length - 1; k++) {
      const suyos = m.muralla.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
      const s = suyos[suyos.length - 1]!;
      const w = aMundoChina(s.u, zCaraSalienteMuralla(s) - s.fondo + 0.4);
      const esc: Escalador = crearEscalador(w.x, s.y, w.z);
      esc.enSuelo = true;
      const o: Ordenes = { ...QUIETO, moverY: 1 };
      pasoEscalador(esc, { ...o, saltar: true }, m.suelo, PASO, limiteChina);
      let doble = false;
      for (let i = 0; i < 300 && !(esc.enSuelo && esc.y >= paradas[k + 1]! - 1e-6); i++) {
        const saltar = !doble && esc.vy < 0;
        if (saltar) doble = true;
        pasoEscalador(esc, { ...o, saltar }, m.suelo, PASO, limiteChina);
      }
      expect(esc.y, `trozo ${k}`).toBeGreaterThanOrEqual(paradas[k + 1]! - 1e-6);
    }
  });

  it('no se atraviesa la roca, ni la muralla, ni los baluartes', () => {
    const lim = (x: number, z: number, h: number) => limiteChinaLocal({ x, z }, SUELO_CHINA + h, false);
    for (const p of PARTES_MURALLA) {
      const h = (p.h0 + p.h1) / 2;
      expect(lim(0, caraMuralla(SUELO_CHINA + h).z + 1, h), `a ${h} m`).not.toBeNull();
      expect(lim(0, caraMuralla(SUELO_CHINA + h).z - 1.5, h), `a ${h} m`).toBeNull();
    }
    for (const s of [-1, 1]) expect(lim((s * (BALUARTE.x0 + BALUARTE.x1)) / 2, BALUARTE.z0 + 0.5, BALUARTE.h0 + 4)).not.toBeNull();
    // Y por delante de los baluartes se pasa.
    expect(lim(25, ADARVES_CHINA[0]!.rect.z0 + 1.5, BALUARTE.h0)).toBeNull();
  });

  it('en la cumbre, el Portal hacia la India: dentro de ella y sin tocar la almenara, el pabellón ni las almenas', () => {
    const pie = PORTAL_INDIA.z - PORTAL.grueso / 2 - PORTAL.rampa.largo + 0.1;
    expect(alturaRampaIndia(PORTAL_INDIA.x, pie)).toBeCloseTo(CIMA_CHINA, 1);
    expect(alturaRampaIndia(PORTAL_INDIA.x, PORTAL_INDIA.z)).toBeCloseTo(ALTURA_PASARELA + CIMA_CHINA - CIMA_PUERTA, 9);
    expect(pie).toBeGreaterThan(CUMBRE_CHINA.z0);
    const medio = PORTAL.radio + PORTAL.aro;
    const [z0, z1] = [PORTAL_INDIA.z - PORTAL.grueso / 2 - PORTAL.rampa.largo, PORTAL_INDIA.z + PORTAL.grueso / 2 + PORTAL.pasarela.detras];
    expect(z1).toBeLessThan(CUMBRE_CHINA.z1);
    expect(PORTAL_INDIA.x + medio).toBeLessThan(CUMBRE_CHINA.x1);
    for (const c of [...MACIZO_MURALLA.cajas.map((c) => ({ x: c.x, z: c.z, mx: c.mx, mz: c.mz, y1: c.y1 })), ...MACIZO_MURALLA.postes.map((p) => ({ x: p.x, z: p.z, mx: p.r, mz: p.r, y1: p.y1 }))]) {
      if (c.y1 <= ALTO_MURALLA + 0.1) continue;
      expect(Math.abs(c.x - PORTAL_INDIA.x) >= c.mx + medio || c.z - c.mz >= z1 || c.z + c.mz <= z0, `(${c.x}, ${c.z})`).toBe(true);
    }
  });

  it('los tres fragmentos (170-172) flotan sobre un saliente, uno por tercio', () => {
    const t = generarMuralla(7);
    const f = generarFragmentosMuralla(7, t, 3);
    expect(f.map((x) => x.id)).toEqual([170, 171, 172]);
    for (let i = 0; i < 3; i++) {
      expect(f[i]!.y).toBeGreaterThan(SUELO_CHINA + (150 * i) / 3);
      expect(f[i]!.y).toBeLessThan(SUELO_CHINA + (150 * (i + 1)) / 3 + 2);
      expect(alturaSueloChinaLocal(t, f[i]!.x, f[i]!.z, f[i]!.y)).toBeCloseTo(f[i]!.y - 1.2, 6);
    }
  });
});

describe('lo del pueblo choca (decisión 083)', () => {
  const t = generarMuralla(1);
  const suelo = (x: number, z: number, techo: number) => alturaSueloChina(t, x, z, techo);
  function andar(x: number, z: number, giroCamara: number, pasos: number) {
    const p = aMundoChina(x, z);
    const e = crearEscalador(p.x, SUELO_CHINA, p.z);
    e.enSuelo = true;
    let alto = 0;
    for (let i = 0; i < pasos; i++) {
      pasoEscalador(e, { ...QUIETO, moverY: 1, giroCamara }, suelo, PASO, limiteChina);
      alto = Math.max(alto, e.y - SUELO_CHINA);
    }
    return { ...aLocalChina(e.x, e.z), y: e.y, alto };
  }
  const RECTO = Math.PI;

  it('se llega por el Portal, de pie y mirando a la Muralla; y todo recto, por debajo del arco y por encima del puente, se llega a la roca', () => {
    const l = llegadaPortalChina();
    expect(l.y).toBe(SUELO_CHINA);
    const w = aMundoChina(l.x, l.z);
    expect(suelo(w.x, w.z, l.y + 0.05)).toBeCloseTo(SUELO_CHINA, 6);
    expect(limiteChina({ ...w }, l.y)).toBeNull();
    // Hasta el incensario, que está en medio; y rodeándolo, hasta la roca.
    const r = andar(l.x, l.z, RECTO, 60 * 60);
    expect(r.z).toBeGreaterThan(PUENTE_CHINA.z1);
    expect(r.alto).toBeCloseTo(PUENTE_CHINA.escalones * PUENTE_CHINA.sube, 6);
    const f = andar(4, -90, RECTO, 60 * 20);
    expect(f.z).toBeGreaterThan(PARTES_MURALLA[0]!.z - 1.5);
    expect(f.y).toBeCloseTo(SUELO_CHINA, 6);
  });

  it('saltando debajo de un tejado (el pabellón, el arco) se da con la cabeza: no te aparta de golpe', () => {
    const mundo = crearMundo(1);
    for (const [x, z] of [[PABELLON_CHINA.x, PABELLON_CHINA.z], [PABELLON_CHINA.x + 3, PABELLON_CHINA.z + 1.5], [0, PAIFANG.z]] as const) {
      const p = aMundoChina(x, z);
      const e = crearEscalador(p.x, SUELO_CHINA, p.z);
      e.enSuelo = true;
      for (let i = 0; i < 120; i++) pasoEscalador(e, { ...QUIETO, saltar: i === 0 || i === 20 }, mundo.suelo, PASO, mundo.limite);
      expect(Math.hypot(e.x - p.x, e.z - p.z), `en (${x}, ${z})`).toBeLessThan(0.05);
      expect(e.y).toBeCloseTo(SUELO_CHINA, 6);
    }
  });

  it('del estanque se sale andando: su bordillo es un escalón', () => {
    const r = andar(12, (ESTANQUE_CHINA.z0 + ESTANQUE_CHINA.z1) / 2, RECTO, 300);
    expect(r.z).toBeGreaterThan(ESTANQUE_CHINA.z1);
  });

  it('la Torre del Tambor, los leones, los postes del arco y los puestos no se atraviesan', () => {
    expect(andar((TORRE_TAMBOR.x0 + TORRE_TAMBOR.x1) / 2, TORRE_TAMBOR.z0 - 5, RECTO, 250).z).toBeLessThan(TORRE_TAMBOR.z0);
    const [lx, lz] = LEONES[1]!;
    expect(andar(lx, lz - 5, RECTO, 250).z).toBeLessThan(lz - LEON.mz);
    expect(limiteChinaLocal({ x: PAIFANG.postes[1]!, z: PAIFANG.z - 0.2 }, SUELO_CHINA + 1)).not.toBeNull();
    const [px, pz] = PUESTOS_CHINA[0]!;
    expect(andar(px, pz - PUESTO_CHINA.mz - 2, RECTO, 200).z).toBeLessThan(pz - PUESTO_CHINA.mz);
    // Y las casas de los lados.
    expect(andar(BORDES_CHINA.x1 - 6, -152, -Math.PI / 2, 300).x).toBeLessThan(BORDES_CHINA.x1 + 0.01);
  });

  it('ningún poste de la calle se mete en otra cosa, ni nada llega a la roca', () => {
    const { cajas, postes } = OBSTACULOS_CHINA;
    const roca = PARTES_MURALLA[0]!;
    for (const p of postes) {
      expect(p.z + p.r, `(${p.x}, ${p.z})`).toBeLessThan(roca.z);
      for (const c of cajas) if ((p.y0 ?? 0) < c.y1 && (c.y0 ?? 0) < p.y1) expect(Math.abs(p.x - c.x) < c.mx + p.r && Math.abs(p.z - c.z) < c.mz + p.r, `(${p.x}, ${p.z}) con (${c.x}, ${c.z})`).toBe(false);
    }
    for (const c of cajas) expect(c.z + c.mz).toBeLessThan(roca.z);
  });
});
