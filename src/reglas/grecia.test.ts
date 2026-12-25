import { describe, expect, it } from 'vitest';
import { crearEscalador, pasoEscalador, type Escalador, type Ordenes } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import {
  ADRIANO,
  ALTO_ACROPOLIS,
  BORDES_GRECIA,
  CIMA_GRECIA,
  CUMBRE_GRECIA,
  KAPNIKAREA,
  MACIZO_ACROPOLIS,
  OBSTACULOS_GRECIA,
  PARADAS_GRECIA,
  PARTES,
  PORTAL_CHINA,
  PORTICOS,
  PUESTOS_GRECIA,
  PUESTO_GRECIA,
  REPISA,
  SUELO_GRECIA,
  VIENTOS,
  aLocalGrecia,
  aMundoGrecia,
  alturaRampaChina,
  alturaSueloGrecia,
  alturaSueloGreciaLocal,
  caraAcropolis,
  crearLimiteGrecia,
  generarAcropolis,
  generarFragmentosAcropolis,
  limiteGreciaLocal,
  llegadaPortalGrecia,
  puntoEnParada,
  zCaraSalienteAcropolis,
} from './grecia.ts';
import { lugarEn } from './madrid.ts';
import { crearMundo } from './mundo.ts';
import { ALTURA_PASARELA, CIMA_PUERTA, PORTAL } from './puerta.ts';
import { CIMA_RUSIA } from './rusia.ts';

const SEMILLAS = [1, 7, 42, 777, 2026];
const paradas = [SUELO_GRECIA, ...PARADAS_GRECIA];

describe('Grecia y la subida de la Acrópolis (decisión 150)', () => {
  it('Grecia empieza donde acaba Rusia (2610 m) y es otro sitio del mundo', () => {
    expect(SUELO_GRECIA).toBe(CIMA_RUSIA);
    expect(CIMA_GRECIA - SUELO_GRECIA).toBe(150);
    expect(ALTO_ACROPOLIS).toBe(150);
    expect(lugarEn(aMundoGrecia(0, 0).x, aMundoGrecia(0, 0).z)).toBe('grecia');
  });

  it('va de Plaka (2610 m) a la cumbre (2760 m) por la roca y los tres templos, con saltos que se pueden dar', () => {
    for (const semilla of SEMILLAS) {
      const t = generarAcropolis(semilla);
      expect(t.base).toBe(SUELO_GRECIA);
      expect(t.rellano).toBe(CIMA_GRECIA);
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

  it('los salientes salen del muro macizo del medio (nunca de delante de un pórtico) y no se meten en ninguna repisa de búho', () => {
    for (const semilla of SEMILLAS) {
      const t = generarAcropolis(semilla);
      for (const s of t.salientes) {
        for (const q of PORTICOS) {
          const h = s.y - SUELO_GRECIA;
          if (h < q.suelo || h > q.techo) continue;
          expect(s.u + s.ancho / 2 <= q.x0 || s.u - s.ancho / 2 >= q.x1, `semilla ${semilla}: a ${s.y.toFixed(1)} m`).toBe(true);
        }
        for (const r of t.repisas) {
          if (Math.abs(s.y - r.y) > 1.5) continue;
          expect(Math.abs(s.u - r.x), `semilla ${semilla}: repisa a ${r.y.toFixed(1)} m`).toBeGreaterThan(s.ancho / 2 + REPISA.medio);
        }
      }
    }
  });

  it('se pisan los salientes, las terrazas y la cumbre; desde abajo se atraviesan', () => {
    const t = generarAcropolis(7);
    const s = t.salientes[10]!;
    expect(alturaSueloGreciaLocal(t, s.u, zCaraSalienteAcropolis(s) - s.fondo / 2, s.y + 0.01)).toBeCloseTo(s.y, 9);
    for (const y of PARADAS_GRECIA) {
      const z = puntoEnParada(y);
      expect(alturaSueloGreciaLocal(t, -3, z, y + 0.01)).toBeCloseTo(y, 9);
      expect(alturaSueloGreciaLocal(t, -3, z, y - 0.5)).toBeLessThan(y);
    }
  });

  it('las repisas de los búhos se pisan: si caes encima, te quedas de pie (no te aparta de golpe)', () => {
    const m = crearMundo(1);
    for (const r of m.acropolis.repisas) {
      const w = aMundoGrecia(r.x, r.z - 0.4);
      const e = crearEscalador(w.x, r.y + 1.5, w.z);
      for (let i = 0; i < 90; i++) pasoEscalador(e, { moverX: 0, moverY: 0, saltar: false, giroCamara: Math.PI }, m.suelo, PASO, m.limite);
      expect(e.y, `repisa a ${r.y.toFixed(1)} m`).toBeCloseTo(r.y, 6);
      expect(e.enSuelo).toBe(true);
      expect(Math.hypot(e.x - w.x, e.z - w.z)).toBeLessThan(0.3);
    }
  });

  it('desde el último saliente de cada trozo se sube a su terraza de un salto (y a la cumbre, arriba)', () => {
    const m = crearMundo(1);
    const limite = crearLimiteGrecia(m.acropolis);
    for (let k = 0; k < paradas.length - 1; k++) {
      const suyos = m.acropolis.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
      const s = suyos[suyos.length - 1]!;
      const w = aMundoGrecia(s.u, zCaraSalienteAcropolis(s) - s.fondo + 0.4);
      const esc: Escalador = crearEscalador(w.x, s.y, w.z);
      esc.enSuelo = true;
      const o: Ordenes = { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI };
      pasoEscalador(esc, { ...o, saltar: true }, m.suelo, PASO, limite);
      let doble = false;
      for (let i = 0; i < 300 && !(esc.enSuelo && esc.y >= paradas[k + 1]! - 1e-6); i++) {
        const saltar = !doble && esc.vy < 0;
        if (saltar) doble = true;
        pasoEscalador(esc, { ...o, saltar }, m.suelo, PASO, limite);
      }
      expect(esc.y, `trozo ${k}`).toBeGreaterThanOrEqual(paradas[k + 1]! - 1e-6);
    }
  });

  it('no se atraviesa la roca ni los templos, ni las columnas de los pórticos; y de la cumbre no se cae nadie andando por los lados', () => {
    const t = generarAcropolis(1);
    const lim = (x: number, z: number, h: number) => limiteGreciaLocal(t, { x, z }, SUELO_GRECIA + h, false);
    for (const p of PARTES) {
      const h = (p.h0 + p.h1) / 2;
      expect(lim(0, caraAcropolis(SUELO_GRECIA + h).z + 1, h), `a ${h} m`).not.toBeNull();
      expect(lim(0, caraAcropolis(SUELO_GRECIA + h).z - 1.5, h), `a ${h} m`).toBeNull();
    }
    for (const q of PORTICOS) for (const x of q.columnas) expect(lim(x, q.zc - q.r * 0.6, q.suelo + 2), `columna en ${x}`).not.toBeNull();
    const C = CUMBRE_GRECIA;
    expect(lim(C.x0 + 0.1, 0, ALTO_ACROPOLIS)).not.toBeNull();
    expect(lim(0, C.z1 - 0.1, ALTO_ACROPOLIS)).not.toBeNull();
    expect(lim(0, C.z0 + 0.2, ALTO_ACROPOLIS)).toBeNull();
  });

  it('en la cumbre, el Portal hacia China: dentro de ella y sin tocar las columnas ni el frontón', () => {
    const pie = PORTAL_CHINA.z - PORTAL.grueso / 2 - PORTAL.rampa.largo + 0.1;
    expect(alturaRampaChina(PORTAL_CHINA.x, pie)).toBeCloseTo(CIMA_GRECIA, 1);
    expect(alturaRampaChina(PORTAL_CHINA.x, PORTAL_CHINA.z)).toBeCloseTo(ALTURA_PASARELA + CIMA_GRECIA - CIMA_PUERTA, 9);
    expect(pie).toBeGreaterThan(CUMBRE_GRECIA.z0);
    const medio = PORTAL.radio + PORTAL.aro;
    const [z0, z1] = [PORTAL_CHINA.z - PORTAL.grueso / 2 - PORTAL.rampa.largo, PORTAL_CHINA.z + PORTAL.grueso / 2 + PORTAL.pasarela.detras];
    expect(z1).toBeLessThan(CUMBRE_GRECIA.z1);
    expect(PORTAL_CHINA.x + medio).toBeLessThan(CUMBRE_GRECIA.x1);
    for (const c of [...MACIZO_ACROPOLIS.cajas.map((c) => ({ x: c.x, z: c.z, mx: c.mx, mz: c.mz, y1: c.y1 })), ...MACIZO_ACROPOLIS.postes.map((p) => ({ x: p.x, z: p.z, mx: p.r, mz: p.r, y1: p.y1 }))]) {
      if (c.y1 <= ALTO_ACROPOLIS + 0.1) continue;
      expect(Math.abs(c.x - PORTAL_CHINA.x) >= c.mx + medio || c.z - c.mz >= z1 || c.z + c.mz <= z0, `(${c.x}, ${c.z})`).toBe(true);
    }
  });

  it('se llega por el Portal de Plaka, de pie y mirando a la Acrópolis; y se anda todo recto hasta la roca', () => {
    const l = llegadaPortalGrecia();
    expect(l.y).toBe(SUELO_GRECIA);
    const m = crearMundo(1);
    const w = aMundoGrecia(l.x, l.z);
    expect(m.suelo(w.x, w.z, l.y + 0.05)).toBeCloseTo(SUELO_GRECIA, 6);
    expect(m.limite({ ...w }, l.y)).toBeNull();
    const e = crearEscalador(w.x, l.y, w.z);
    e.enSuelo = true;
    for (let i = 0; i < 60 * 60; i++) pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI }, m.suelo, PASO, m.limite);
    expect(aLocalGrecia(e.x, e.z).z).toBeGreaterThan(PARTES[0]!.z - 1.5);
    expect(e.y).toBeCloseTo(SUELO_GRECIA, 6);
  });

  it('los tres fragmentos (160-162) flotan sobre la parte de fuera de un saliente, uno por tercio', () => {
    const t = generarAcropolis(7);
    const f = generarFragmentosAcropolis(7, t, 3);
    expect(f.map((x) => x.id)).toEqual([160, 161, 162]);
    for (let i = 0; i < 3; i++) {
      expect(f[i]!.y).toBeGreaterThan(SUELO_GRECIA + (150 * i) / 3);
      expect(f[i]!.y).toBeLessThan(SUELO_GRECIA + (150 * (i + 1)) / 3 + 2);
      const l = aLocalGrecia(f[i]!.x, f[i]!.z);
      expect([alturaSueloGreciaLocal(t, f[i]!.x, f[i]!.z, f[i]!.y), alturaSueloGreciaLocal(t, l.x, l.z, f[i]!.y)].some((y) => Math.abs(y - (f[i]!.y - 1.2)) < 1e-6)).toBe(true);
    }
  });
});

describe('lo de Plaka choca (decisión 083)', () => {
  const t = generarAcropolis(1);
  const limite = crearLimiteGrecia(t);
  const suelo = (x: number, z: number, techo: number) => alturaSueloGrecia(t, x, z, techo);
  function andar(x: number, z: number, giroCamara: number, pasos: number) {
    const p = aMundoGrecia(x, z);
    const e = crearEscalador(p.x, SUELO_GRECIA, p.z);
    for (let i = 0; i < pasos; i++) pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara }, suelo, PASO, limite);
    return aLocalGrecia(e.x, e.z);
  }
  const RECTO = Math.PI;

  it('la Torre de los Vientos, Kapnikarea, el Arco y los puestos no se atraviesan; por debajo del Arco sí se pasa', () => {
    expect(andar(VIENTOS.x, VIENTOS.z - VIENTOS.r - 5, RECTO, 250).z).toBeLessThan(VIENTOS.z - VIENTOS.r * 0.9);
    expect(andar((KAPNIKAREA.x0 + KAPNIKAREA.x1) / 2, KAPNIKAREA.z0 - 5, RECTO, 250).z).toBeLessThan(KAPNIKAREA.z0);
    const pilar = ADRIANO.x + (ADRIANO.hueco + ADRIANO.mx) / 2;
    expect(andar(pilar, ADRIANO.z - 5, RECTO, 250).z).toBeLessThan(ADRIANO.z - ADRIANO.mz);
    expect(andar(ADRIANO.x, ADRIANO.z - 5, RECTO, 250).z).toBeGreaterThan(ADRIANO.z + ADRIANO.mz);
    const [px, pz] = PUESTOS_GRECIA[0]!;
    expect(andar(px, pz - PUESTO_GRECIA.mz - 2, RECTO, 200).z).toBeLessThan(pz - PUESTO_GRECIA.mz);
    // Y las casas de los lados.
    expect(andar(BORDES_GRECIA.x1 - 6, -130, -Math.PI / 2, 300).x).toBeLessThan(BORDES_GRECIA.x1 + 0.01);
  });

  it('nada de la calle se pisa entre sí ni con la roca', () => {
    const { cajas, postes } = OBSTACULOS_GRECIA;
    const roca = PARTES[0]!;
    for (const p of postes) {
      expect(p.z + p.r, `(${p.x}, ${p.z})`).toBeLessThan(roca.z);
      for (const c of cajas) if ((p.y0 ?? 0) < c.y1 && (c.y0 ?? 0) < p.y1) expect(Math.abs(p.x - c.x) < c.mx + p.r && Math.abs(p.z - c.z) < c.mz + p.r, `(${p.x}, ${p.z}) con (${c.x}, ${c.z})`).toBe(false);
    }
    for (const c of cajas) expect(c.z + c.mz).toBeLessThan(roca.z);
  });
});
