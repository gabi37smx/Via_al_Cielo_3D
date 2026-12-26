import { describe, expect, it } from 'vitest';
import { crearEscalador, pasoEscalador, type Escalador, type Ordenes } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { CIMA_INDIA } from './india.ts';
import { lugarEn } from './madrid.ts';
import {
  ALFARDA,
  ALTARES,
  ALTAR,
  ALTO_KUKULCAN,
  BORDES_MEXICO,
  CENOTE,
  CIMA_MEXICO,
  COLUMNAS_GUERREROS,
  CUMBRE_MEXICO,
  GUERREROS,
  MACIZO_KUKULCAN,
  OBSTACULOS_MEXICO,
  PARADAS_MEXICO,
  PARTES_KUKULCAN,
  PELOTA,
  PORTAL_CANADA,
  PUESTOS_MEXICO,
  PUESTO_MEXICO,
  SERPIENTE,
  SUELO_MEXICO,
  aLocalMexico,
  aMundoMexico,
  alturaRampaCanada,
  alturaSueloMexico,
  alturaSueloMexicoLocal,
  caraKukulcan,
  generarFragmentosKukulcan,
  generarKukulcan,
  limiteMexico,
  limiteMexicoLocal,
  llegadaPortalMexico,
  puntoEnParada,
  zCaraSalienteKukulcan,
} from './mexico.ts';
import { crearMundo } from './mundo.ts';
import { ALTURA_PASARELA, CIMA_PUERTA, PORTAL } from './puerta.ts';

const SEMILLAS = [1, 7, 42, 777, 2026];
const paradas = [SUELO_MEXICO, ...PARADAS_MEXICO];
const QUIETO: Ordenes = { moverX: 0, moverY: 0, saltar: false, giroCamara: Math.PI };

describe('México y la subida de la pirámide de Kukulcán (decisión 153)', () => {
  it('empieza donde acaba la India (3060 m) y es otro sitio del mundo', () => {
    expect(SUELO_MEXICO).toBe(CIMA_INDIA);
    expect(CIMA_MEXICO - SUELO_MEXICO).toBe(150);
    expect(ALTO_KUKULCAN).toBe(150);
    expect(lugarEn(aMundoMexico(0, 0).x, aMundoMexico(0, 0).z)).toBe('mexico');
  });

  it('va de la explanada (3060 m) a lo alto (3210 m) por sus tres terrazas, con saltos que se pueden dar', () => {
    for (const semilla of SEMILLAS) {
      const t = generarKukulcan(semilla);
      expect(t.base).toBe(SUELO_MEXICO);
      expect(t.rellano).toBe(CIMA_MEXICO);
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

  it('los salientes van por la gran escalera: ninguno toca una alfarda', () => {
    for (const semilla of SEMILLAS) for (const s of generarKukulcan(semilla).salientes) expect(Math.abs(s.u) + s.ancho / 2, `semilla ${semilla}: a ${s.y.toFixed(1)} m`).toBeLessThan(ALFARDA.x0);
  });

  it('se pisan los salientes, las terrazas y la cumbre; desde abajo se atraviesan', () => {
    const t = generarKukulcan(7);
    const s = t.salientes[10]!;
    expect(alturaSueloMexicoLocal(t, s.u, zCaraSalienteKukulcan(s) - s.fondo / 2, s.y + 0.01)).toBeCloseTo(s.y, 9);
    for (const y of PARADAS_MEXICO) {
      const z = puntoEnParada(y);
      expect(alturaSueloMexicoLocal(t, -3, z, y + 0.01)).toBeCloseTo(y, 9);
      expect(alturaSueloMexicoLocal(t, -3, z, y - 0.5)).toBeLessThan(y);
    }
  });

  it('desde el último saliente de cada trozo se sube a su terraza de un salto (y a la cumbre, arriba)', () => {
    const m = crearMundo(1);
    for (let k = 0; k < paradas.length - 1; k++) {
      const suyos = m.kukulcan.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
      const s = suyos[suyos.length - 1]!;
      const w = aMundoMexico(s.u, zCaraSalienteKukulcan(s) - s.fondo + 0.4);
      const esc: Escalador = crearEscalador(w.x, s.y, w.z);
      esc.enSuelo = true;
      const o: Ordenes = { ...QUIETO, moverY: 1 };
      pasoEscalador(esc, { ...o, saltar: true }, m.suelo, PASO, limiteMexico);
      let doble = false;
      for (let i = 0; i < 300 && !(esc.enSuelo && esc.y >= paradas[k + 1]! - 1e-6); i++) {
        const saltar = !doble && esc.vy < 0;
        if (saltar) doble = true;
        pasoEscalador(esc, { ...o, saltar }, m.suelo, PASO, limiteMexico);
      }
      expect(esc.y, `trozo ${k}`).toBeGreaterThanOrEqual(paradas[k + 1]! - 1e-6);
    }
  });

  it('no se atraviesa la escalera ni las alfardas, a ninguna altura', () => {
    const lim = (x: number, z: number, h: number) => limiteMexicoLocal({ x, z }, SUELO_MEXICO + h);
    for (const p of PARTES_KUKULCAN) {
      const h = (p.h0 + p.h1) / 2;
      const { z } = caraKukulcan(SUELO_MEXICO + h);
      expect(lim(0, z + 1, h), `a ${h} m`).not.toBeNull();
      expect(lim(0, z - 0.6, h), `a ${h} m`).toBeNull();
      for (const s of [-1, 1]) {
        expect(lim(s * 14.9, z - ALFARDA.sale + 0.2, h)).not.toBeNull();
        expect(lim(s * 14.9, z - ALFARDA.sale - 0.6, h)).toBeNull();
      }
    }
  });

  it('en la cumbre, el Portal hacia Canadá: dentro de ella y sin tocar el templo ni los braseros', () => {
    const pie = PORTAL_CANADA.z - PORTAL.grueso / 2 - PORTAL.rampa.largo + 0.1;
    expect(alturaRampaCanada(PORTAL_CANADA.x, pie)).toBeCloseTo(CIMA_MEXICO, 1);
    expect(alturaRampaCanada(PORTAL_CANADA.x, PORTAL_CANADA.z)).toBeCloseTo(ALTURA_PASARELA + CIMA_MEXICO - CIMA_PUERTA, 9);
    expect(pie).toBeGreaterThan(CUMBRE_MEXICO.z0);
    const medio = PORTAL.radio + PORTAL.aro;
    const [z0, z1] = [PORTAL_CANADA.z - PORTAL.grueso / 2 - PORTAL.rampa.largo, PORTAL_CANADA.z + PORTAL.grueso / 2 + PORTAL.pasarela.detras];
    expect(z1).toBeLessThan(CUMBRE_MEXICO.z1);
    expect(PORTAL_CANADA.x + medio).toBeLessThan(CUMBRE_MEXICO.x1);
    for (const c of [...MACIZO_KUKULCAN.cajas.map((c) => ({ x: c.x, z: c.z, mx: c.mx, mz: c.mz, y1: c.y1 })), ...MACIZO_KUKULCAN.postes.map((p) => ({ x: p.x, z: p.z, mx: p.r, mz: p.r, y1: p.y1 }))]) {
      if (c.y1 <= ALTO_KUKULCAN + 0.1) continue;
      expect(Math.abs(c.x - PORTAL_CANADA.x) >= c.mx + medio || c.z - c.mz >= z1 || c.z + c.mz <= z0, `(${c.x}, ${c.z})`).toBe(true);
    }
  });

  it('los tres fragmentos (190-192) flotan sobre un saliente, uno por tercio', () => {
    const t = generarKukulcan(7);
    const f = generarFragmentosKukulcan(7, t, 3);
    expect(f.map((x) => x.id)).toEqual([190, 191, 192]);
    for (let i = 0; i < 3; i++) {
      expect(f[i]!.y).toBeGreaterThan(SUELO_MEXICO + (150 * i) / 3);
      expect(f[i]!.y).toBeLessThan(SUELO_MEXICO + (150 * (i + 1)) / 3 + 2);
      expect(alturaSueloMexicoLocal(t, f[i]!.x, f[i]!.z, f[i]!.y)).toBeCloseTo(f[i]!.y - 1.2, 6);
    }
  });
});

describe('lo de la explanada choca (decisión 083)', () => {
  const t = generarKukulcan(1);
  const suelo = (x: number, z: number, techo: number) => alturaSueloMexico(t, x, z, techo);
  function andar(x: number, z: number, giroCamara: number, pasos: number, saltos = false) {
    const p = aMundoMexico(x, z);
    const e = crearEscalador(p.x, SUELO_MEXICO, p.z);
    e.enSuelo = true;
    let alto = 0;
    for (let i = 0; i < pasos; i++) {
      pasoEscalador(e, { ...QUIETO, moverY: 1, giroCamara, saltar: saltos && i % 40 === 0 }, suelo, PASO, limiteMexico);
      alto = Math.max(alto, e.y - SUELO_MEXICO);
    }
    return { ...aLocalMexico(e.x, e.z), y: e.y, alto };
  }
  const RECTO = Math.PI;

  it('se llega por el Portal, de pie y mirando a la pirámide; y todo recto se llega a la gran escalera', () => {
    const l = llegadaPortalMexico();
    expect(l.y).toBe(SUELO_MEXICO);
    const w = aMundoMexico(l.x, l.z);
    expect(suelo(w.x, w.z, l.y + 0.05)).toBeCloseTo(SUELO_MEXICO, 6);
    expect(limiteMexico({ ...w }, l.y)).toBeNull();
    const r = andar(l.x, l.z, RECTO, 60 * 60);
    expect(r.z).toBeGreaterThan(PARTES_KUKULCAN[0]!.z - 1.5);
    expect(r.y).toBeCloseTo(SUELO_MEXICO, 6);
  });

  it('al cenote se entra y se sale andando (el agua, por los tobillos)', () => {
    const r = andar(CENOTE.x, CENOTE.z - CENOTE.r - 2, RECTO, 900);
    expect(r.alto).toBeCloseTo(CENOTE.alto, 6);
    expect(alturaSueloMexicoLocal(t, CENOTE.x, CENOTE.z, SUELO_MEXICO + 1)).toBeCloseTo(SUELO_MEXICO + CENOTE.fondo, 6);
    expect(r.z).toBeGreaterThan(CENOTE.z + CENOTE.r);
  });

  it('el juego de pelota se cruza por el medio; sus muros, los altares, los puestos, las serpientes y la selva no se atraviesan', () => {
    expect(andar(PELOTA.x, PELOTA.z - PELOTA.largo - 3, RECTO, 900).z).toBeGreaterThan(PELOTA.z + PELOTA.largo);
    expect(andar(PELOTA.x + PELOTA.medio + 2.5, PELOTA.z - PELOTA.largo - 3, RECTO, 300).z).toBeLessThan(PELOTA.z - PELOTA.largo);
    const [ax, az] = ALTARES[0]!;
    expect(andar(ax, az - 4, RECTO, 250).z).toBeLessThan(az + ALTAR.mz);
    const [px, pz] = PUESTOS_MEXICO[0]!;
    expect(andar(px, pz - PUESTO_MEXICO.mz - 2, RECTO, 200).z).toBeLessThan(pz - PUESTO_MEXICO.mz);
    expect(andar(SERPIENTE.x, SERPIENTE.z - SERPIENTE.mz - 3, RECTO, 200).z).toBeLessThan(SERPIENTE.z - SERPIENTE.mz);
    expect(andar(BORDES_MEXICO.x1 - 6, -200, -Math.PI / 2, 300).x).toBeLessThan(BORDES_MEXICO.x1 + 0.01);
  });

  it('al Templo de los Guerreros se sube a saltos', () => {
    const r = andar(GUERREROS.x0 - 3, -146, -Math.PI / 2, 320, true);
    expect(r.alto).toBeGreaterThan(GUERREROS.alto * GUERREROS.cuerpos);
  });

  it('ningún poste ni columna se mete en otra cosa, ni nada llega a la pirámide', () => {
    const { cajas, postes } = OBSTACULOS_MEXICO;
    const pie = PARTES_KUKULCAN[0]!;
    expect(COLUMNAS_GUERREROS).toHaveLength(21);
    for (const p of postes) {
      expect(p.z + p.r, `(${p.x}, ${p.z})`).toBeLessThan(pie.z);
      const deAltar = ALTARES.some(([x, z]) => Math.abs(p.x - x) < ALTAR.mx && Math.abs(p.z - z) < ALTAR.mz + 0.1); // los postes de su arco van en él
      if (deAltar) continue;
      for (const c of cajas) if ((p.y0 ?? 0) < c.y1 && (c.y0 ?? 0) < p.y1) expect(Math.abs(p.x - c.x) < c.mx + p.r && Math.abs(p.z - c.z) < c.mz + p.r, `(${p.x}, ${p.z}) con (${c.x}, ${c.z})`).toBe(false);
      for (const q of postes) if (q !== p) expect(Math.hypot(p.x - q.x, p.z - q.z), `(${p.x}, ${p.z}) con (${q.x}, ${q.z})`).toBeGreaterThan(p.r + q.r);
    }
    for (const c of cajas) expect(c.z + c.mz).toBeLessThan(pie.z);
  });
});
