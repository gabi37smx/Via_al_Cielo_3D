import { describe, expect, it } from 'vitest';
import { crearEscalador, pasoEscalador, type Escalador, type Ordenes } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { CIMA_CHINA } from './china.ts';
import {
  ALTO_HAWA,
  ANTEPECHO,
  BORDES_INDIA,
  CIMA_INDIA,
  CUMBRE_INDIA,
  ELEFANTE,
  ESTANQUE_INDIA,
  MACIZO_HAWA,
  MIRADOR,
  MIRADORES,
  MURETES,
  OBSTACULOS_INDIA,
  PARADAS_INDIA,
  PARTES_HAWA,
  PORTAL_MEXICO,
  PUERTA_ROSA,
  PUESTOS_INDIA,
  PUESTO_INDIA,
  REPISA_INDIA,
  SUELO_INDIA,
  TEMPLETE_INDIA,
  aLocalIndia,
  aMundoIndia,
  alturaRampaMexico,
  alturaSueloIndia,
  alturaSueloIndiaLocal,
  caraHawa,
  crearLimiteIndia,
  generarFragmentosHawa,
  generarHawa,
  limiteIndiaLocal,
  llegadaPortalIndia,
  puntoEnParada,
  zCaraSalienteHawa,
} from './india.ts';
import { lugarEn } from './madrid.ts';
import { crearMundo } from './mundo.ts';
import { ALTURA_PASARELA, CIMA_PUERTA, PORTAL } from './puerta.ts';

const SEMILLAS = [1, 7, 42, 777, 2026];
const paradas = [SUELO_INDIA, ...PARADAS_INDIA];
/** Sin repisas: para mirar solo lo macizo. */
const SIN = { repisas: [] };
const limiteIndia = crearLimiteIndia(generarHawa(1));
const QUIETO: Ordenes = { moverX: 0, moverY: 0, saltar: false, giroCamara: Math.PI };

describe('la India y la subida de la fachada del Hawa Mahal (decisión 152)', () => {
  it('la India empieza donde acaba China (2910 m) y es otro sitio del mundo', () => {
    expect(SUELO_INDIA).toBe(CIMA_CHINA);
    expect(CIMA_INDIA - SUELO_INDIA).toBe(150);
    expect(ALTO_HAWA).toBe(150);
    expect(lugarEn(aMundoIndia(0, 0).x, aMundoIndia(0, 0).z)).toBe('india');
  });

  it('va del bazar (2910 m) a lo alto (3060 m) por sus tres terrazas, con saltos que se pueden dar', () => {
    for (const semilla of SEMILLAS) {
      const t = generarHawa(semilla);
      expect(t.base).toBe(SUELO_INDIA);
      expect(t.rellano).toBe(CIMA_INDIA);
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

  it('los salientes van por el medio: ninguno toca un mirador ni sube debajo de los antepechos', () => {
    for (const semilla of SEMILLAS) for (const s of generarHawa(semilla).salientes) expect(Math.abs(s.u) + s.ancho / 2, `semilla ${semilla}: a ${s.y.toFixed(1)} m`).toBeLessThan(Math.min(ANTEPECHO.desde, MIRADOR.xs[0] - MIRADOR.medio));
  });

  it('se pisan los salientes, las terrazas y la cumbre; desde abajo se atraviesan', () => {
    const t = generarHawa(7);
    const s = t.salientes[10]!;
    expect(alturaSueloIndiaLocal(t, s.u, zCaraSalienteHawa(s) - s.fondo / 2, s.y + 0.01)).toBeCloseTo(s.y, 9);
    for (const y of PARADAS_INDIA) {
      const z = puntoEnParada(y);
      expect(alturaSueloIndiaLocal(t, -3, z, y + 0.01)).toBeCloseTo(y, 9);
      expect(alturaSueloIndiaLocal(t, -3, z, y - 0.5)).toBeLessThan(y);
    }
  });

  it('los antepechos se pisan: si caes encima, te quedas de pie (no te aparta de golpe); y andando no se cae nadie por los lados', () => {
    const m = crearMundo(1);
    for (const q of MURETES) {
      const x = (q.x0 + q.x1) / 2;
      const z = q.z1 - q.z0 > 1 ? 2 : (q.z0 + q.z1) / 2;
      const w = aMundoIndia(x, z);
      const e = crearEscalador(w.x, SUELO_INDIA + q.h + 3, w.z);
      for (let i = 0; i < 90; i++) pasoEscalador(e, QUIETO, m.suelo, PASO, m.limite);
      expect(e.y, `murete en (${x}, ${z})`).toBeGreaterThanOrEqual(SUELO_INDIA + q.h + ANTEPECHO.murete - 1e-6);
      expect(e.enSuelo).toBe(true);
      expect(Math.hypot(e.x - w.x, e.z - w.z)).toBeLessThan(0.3);
    }
    // Andando hacia el borde de un lado de cada terraza y de la cumbre: el murete para.
    for (const p of PARTES_HAWA) {
      const w = aMundoIndia(p.w - 4, p.z + 2.5);
      const e = crearEscalador(w.x, SUELO_INDIA + p.h1, w.z);
      e.enSuelo = true;
      for (let i = 0; i < 240; i++) pasoEscalador(e, { ...QUIETO, moverY: 1, giroCamara: -Math.PI / 2 }, m.suelo, PASO, m.limite);
      expect(e.y, `a ${p.h1} m`).toBeCloseTo(SUELO_INDIA + p.h1, 6);
      expect(aLocalIndia(e.x, e.z).x).toBeLessThan(p.w - ANTEPECHO.grueso);
    }
  });

  it('desde el último saliente de cada trozo se sube a su terraza de un salto (y a la cumbre, arriba)', () => {
    const m = crearMundo(1);
    for (let k = 0; k < paradas.length - 1; k++) {
      const suyos = m.hawa.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
      const s = suyos[suyos.length - 1]!;
      const w = aMundoIndia(s.u, zCaraSalienteHawa(s) - s.fondo + 0.4);
      const esc: Escalador = crearEscalador(w.x, s.y, w.z);
      esc.enSuelo = true;
      const o: Ordenes = { ...QUIETO, moverY: 1 };
      pasoEscalador(esc, { ...o, saltar: true }, m.suelo, PASO, limiteIndia);
      let doble = false;
      for (let i = 0; i < 300 && !(esc.enSuelo && esc.y >= paradas[k + 1]! - 1e-6); i++) {
        const saltar = !doble && esc.vy < 0;
        if (saltar) doble = true;
        pasoEscalador(esc, { ...o, saltar }, m.suelo, PASO, limiteIndia);
      }
      expect(esc.y, `trozo ${k}`).toBeGreaterThanOrEqual(paradas[k + 1]! - 1e-6);
    }
  });

  it('no se atraviesa la fachada, ni los miradores, ni las repisas; por delante de los miradores se pasa', () => {
    const lim = (x: number, z: number, h: number) => limiteIndiaLocal(SIN, { x, z }, SUELO_INDIA + h, false);
    for (const p of PARTES_HAWA) {
      const h = (p.h0 + p.h1) / 2;
      expect(lim(0, caraHawa(SUELO_INDIA + h).z + 1, h), `a ${h} m`).not.toBeNull();
      expect(lim(0, caraHawa(SUELO_INDIA + h).z - 1.5, h), `a ${h} m`).toBeNull();
    }
    expect(MIRADORES.length).toBeGreaterThan(40);
    for (const m of MIRADORES) {
      expect(lim(m.x, m.z - MIRADOR.sale / 2, m.h + 2)).not.toBeNull();
      expect(lim(m.x, m.z - MIRADOR.sale - 0.6, m.h + 2)).toBeNull();
    }
    for (const semilla of SEMILLAS) {
      const t = generarHawa(semilla);
      expect(t.repisas.length, `semilla ${semilla}`).toBeGreaterThanOrEqual(6);
      for (const r of t.repisas) {
        expect(limiteIndiaLocal(t, { x: r.x, z: r.z - 0.4 }, r.y - 1, false)).not.toBeNull();
        expect(alturaSueloIndiaLocal(t, r.x, r.z - 0.4, r.y + 0.01)).toBeCloseTo(r.y, 9);
        for (const s of t.salientes) expect(Math.abs(s.u - r.x) > s.ancho / 2 + REPISA_INDIA.medio || Math.abs(s.y - r.y) > 2.5).toBe(true);
      }
    }
  });

  it('en la cumbre, el Portal hacia México: dentro de ella y sin tocar el mástil, el templete ni los antepechos', () => {
    const pie = PORTAL_MEXICO.z - PORTAL.grueso / 2 - PORTAL.rampa.largo + 0.1;
    expect(alturaRampaMexico(PORTAL_MEXICO.x, pie)).toBeCloseTo(CIMA_INDIA, 1);
    expect(alturaRampaMexico(PORTAL_MEXICO.x, PORTAL_MEXICO.z)).toBeCloseTo(ALTURA_PASARELA + CIMA_INDIA - CIMA_PUERTA, 9);
    expect(pie).toBeGreaterThan(CUMBRE_INDIA.z0);
    const medio = PORTAL.radio + PORTAL.aro;
    const [z0, z1] = [PORTAL_MEXICO.z - PORTAL.grueso / 2 - PORTAL.rampa.largo, PORTAL_MEXICO.z + PORTAL.grueso / 2 + PORTAL.pasarela.detras];
    expect(z1).toBeLessThan(CUMBRE_INDIA.z1);
    expect(PORTAL_MEXICO.x + medio).toBeLessThan(CUMBRE_INDIA.x1);
    for (const c of [...MACIZO_HAWA.cajas.map((c) => ({ x: c.x, z: c.z, mx: c.mx, mz: c.mz, y1: c.y1 })), ...MACIZO_HAWA.postes.map((p) => ({ x: p.x, z: p.z, mx: p.r, mz: p.r, y1: p.y1 }))]) {
      if (c.y1 <= ALTO_HAWA + 0.1) continue;
      expect(Math.abs(c.x - PORTAL_MEXICO.x) >= c.mx + medio || c.z - c.mz >= z1 || c.z + c.mz <= z0, `(${c.x}, ${c.z})`).toBe(true);
    }
  });

  it('los tres fragmentos (180-182) flotan sobre un saliente, uno por tercio', () => {
    const t = generarHawa(7);
    const f = generarFragmentosHawa(7, t, 3);
    expect(f.map((x) => x.id)).toEqual([180, 181, 182]);
    for (let i = 0; i < 3; i++) {
      expect(f[i]!.y).toBeGreaterThan(SUELO_INDIA + (150 * i) / 3);
      expect(f[i]!.y).toBeLessThan(SUELO_INDIA + (150 * (i + 1)) / 3 + 2);
      expect(alturaSueloIndiaLocal(t, f[i]!.x, f[i]!.z, f[i]!.y)).toBeCloseTo(f[i]!.y - 1.2, 6);
    }
  });
});

describe('lo del bazar choca (decisión 083)', () => {
  const t = generarHawa(1);
  const suelo = (x: number, z: number, techo: number) => alturaSueloIndia(t, x, z, techo);
  function andar(x: number, z: number, giroCamara: number, pasos: number) {
    const p = aMundoIndia(x, z);
    const e = crearEscalador(p.x, SUELO_INDIA, p.z);
    e.enSuelo = true;
    let alto = 0;
    for (let i = 0; i < pasos; i++) {
      pasoEscalador(e, { ...QUIETO, moverY: 1, giroCamara }, suelo, PASO, limiteIndia);
      alto = Math.max(alto, e.y - SUELO_INDIA);
    }
    return { ...aLocalIndia(e.x, e.z), y: e.y, alto };
  }
  const RECTO = Math.PI;

  it('se llega por el Portal, de pie y mirando al palacio; y todo recto, por debajo de la puerta rosa, se llega a la fachada', () => {
    const l = llegadaPortalIndia();
    expect(l.y).toBe(SUELO_INDIA);
    const w = aMundoIndia(l.x, l.z);
    expect(suelo(w.x, w.z, l.y + 0.05)).toBeCloseTo(SUELO_INDIA, 6);
    expect(limiteIndia({ ...w }, l.y)).toBeNull();
    const r = andar(l.x, l.z, RECTO, 60 * 60);
    expect(r.z).toBeGreaterThan(PARTES_HAWA[0]!.z - 1.5);
    expect(r.y).toBeCloseTo(SUELO_INDIA, 6);
  });

  it('saltando debajo de un tejado (el templete, la puerta) se da con la cabeza: no te aparta de golpe', () => {
    const mundo = crearMundo(1);
    for (const [x, z] of [[TEMPLETE_INDIA.x, TEMPLETE_INDIA.z], [TEMPLETE_INDIA.x + 3, TEMPLETE_INDIA.z + 1], [0, PUERTA_ROSA.z]] as const) {
      const p = aMundoIndia(x, z);
      const e = crearEscalador(p.x, SUELO_INDIA, p.z);
      e.enSuelo = true;
      for (let i = 0; i < 120; i++) pasoEscalador(e, { ...QUIETO, saltar: i === 0 || i === 20 }, mundo.suelo, PASO, mundo.limite);
      expect(Math.hypot(e.x - p.x, e.z - p.z), `en (${x}, ${z})`).toBeLessThan(0.05);
      expect(e.y).toBeCloseTo(SUELO_INDIA, 6);
    }
  });

  it('al estanque se entra y se sale andando, por sus escalones', () => {
    const r = andar(-25, ESTANQUE_INDIA.z0 - 2, RECTO, 900);
    expect(r.alto).toBeCloseTo(ESTANQUE_INDIA.alto, 6);
    expect(r.z).toBeGreaterThan(ESTANQUE_INDIA.z1);
  });

  it('las torres de la puerta, el elefante, los puestos y las casas no se atraviesan', () => {
    expect(andar((PUERTA_ROSA.x0 + PUERTA_ROSA.x1) / 2, PUERTA_ROSA.z - 6, RECTO, 250).z).toBeLessThan(PUERTA_ROSA.z - PUERTA_ROSA.medio);
    expect(andar(ELEFANTE.x, ELEFANTE.z - 6, RECTO, 250).z).toBeLessThan(ELEFANTE.z - ELEFANTE.mz);
    const [px, pz] = PUESTOS_INDIA[0]!;
    expect(andar(px, pz - PUESTO_INDIA.mz - 2, RECTO, 200).z).toBeLessThan(pz - PUESTO_INDIA.mz);
    expect(andar(BORDES_INDIA.x1 - 6, -152, -Math.PI / 2, 300).x).toBeLessThan(BORDES_INDIA.x1 + 0.01);
  });

  it('ningún poste de la calle se mete en otra cosa, ni nada llega al palacio', () => {
    const { cajas, postes } = OBSTACULOS_INDIA;
    const roca = PARTES_HAWA[0]!;
    for (const p of postes) {
      expect(p.z + p.r, `(${p.x}, ${p.z})`).toBeLessThan(roca.z);
      for (const c of cajas) if ((p.y0 ?? 0) < c.y1 && (c.y0 ?? 0) < p.y1) expect(Math.abs(p.x - c.x) < c.mx + p.r && Math.abs(p.z - c.z) < c.mz + p.r, `(${p.x}, ${p.z}) con (${c.x}, ${c.z})`).toBe(false);
    }
    for (const c of cajas) expect(c.z + c.mz).toBeLessThan(roca.z);
  });
});
