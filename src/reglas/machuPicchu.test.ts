import { describe, expect, it } from 'vitest';
import { crearEscalador, pasoEscalador, type Escalador, type Ordenes } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { lugarEn } from './madrid.ts';
import {
  ANDENES_MACHU_PICCHU,
  ARBOLES_MACHU_PICCHU,
  BANDERA_PERU,
  CHOZA,
  CHOZAS,
  CIMA_MACHU_PICCHU,
  CUMBRE_MACHU_PICCHU,
  HUAYNA,
  INTIHUATANA,
  OBSTACULOS_MACHU_PICCHU,
  PARADAS_MACHU_PICCHU,
  PORTADA,
  PORTAL_RUSIA,
  RECINTO,
  RECINTOS,
  ROCA_CIMA,
  medioLadoHuayna,
  SUELO_MACHU_PICCHU,
  TEMPLO_SOL,
  aLocalMachuPicchu,
  aMundoMachuPicchu,
  alturaRampaRusia,
  alturaSueloMachuPicchu,
  alturaSueloMachuPicchuLocal,
  generarFragmentosHuayna,
  generarHuayna,
  limiteMachuPicchu,
  limiteMachuPicchuLocal,
  llegadaPortalMachuPicchu,
  puntoEnParada,
  zCaraSalienteHuayna,
} from './machuPicchu.ts';
import { CIMA_MARRAKECH } from './marrakech.ts';
import { crearMundo } from './mundo.ts';
import { ALTURA_PASARELA, CIMA_PUERTA, PORTAL } from './puerta.ts';

const SEMILLAS = [1, 7, 42, 777, 2026];
const paradas = [SUELO_MACHU_PICCHU, ...PARADAS_MACHU_PICCHU];

describe('Machu Picchu y la subida del Huayna Picchu (decisión 145)', () => {
  it('Machu Picchu empieza donde acaba Marrakech (2310 m) y es otro sitio del mundo', () => {
    expect(SUELO_MACHU_PICCHU).toBe(CIMA_MARRAKECH);
    expect(CIMA_MACHU_PICCHU - SUELO_MACHU_PICCHU).toBe(150);
    expect(lugarEn(aMundoMachuPicchu(0, 0).x, aMundoMachuPicchu(0, 0).z)).toBe('machupicchu');
  });

  it('va de la ciudadela (2310 m) a la cumbre (2460 m) en cuatro trozos, con saltos que se pueden dar y sin salirse de la cara', () => {
    for (const semilla of SEMILLAS) {
      const t = generarHuayna(semilla);
      expect(t.base).toBe(SUELO_MACHU_PICCHU);
      expect(t.rellano).toBe(CIMA_MACHU_PICCHU);
      for (let k = 0; k < paradas.length - 1; k++) {
        const deEste = t.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
        expect(deEste.length, `trozo ${k}`).toBeGreaterThan(8);
        let antes = paradas[k]!;
        for (const s of deEste) {
          expect(s.y - antes).toBeGreaterThan(0.9);
          expect(s.y - antes).toBeLessThanOrEqual(4.2 + 1e-9);
          expect(Math.abs(s.u) + s.ancho / 2).toBeLessThan(medioLadoHuayna(s.y - SUELO_MACHU_PICCHU));
          antes = s.y;
        }
        const hueco = paradas[k + 1]! - antes;
        expect(hueco, `trozo ${k}`).toBeGreaterThanOrEqual(2.5 - 1e-9);
        expect(hueco, `trozo ${k}`).toBeLessThanOrEqual(3.4 + 1e-9);
      }
    }
  });

  it('se pisan los salientes, los andenes y la cumbre; desde abajo se atraviesan', () => {
    const t = generarHuayna(7);
    const s = t.salientes[10]!;
    expect(alturaSueloMachuPicchuLocal(t, s.u, zCaraSalienteHuayna(s) - s.fondo / 2, s.y + 0.01)).toBeCloseTo(s.y, 9);
    for (const y of PARADAS_MACHU_PICCHU) {
      const z = puntoEnParada(y);
      expect(alturaSueloMachuPicchuLocal(t, -6, z, y + 0.01)).toBeCloseTo(y, 9);
      expect(alturaSueloMachuPicchuLocal(t, -6, z, y - 0.5)).toBeLessThan(y);
    }
  });

  it('desde el último saliente de cada trozo se sube a su andén de un salto (y a la cumbre, arriba)', () => {
    const m = crearMundo(1);
    for (let k = 0; k < paradas.length - 1; k++) {
      const deEste = m.huayna.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
      const s = deEste[deEste.length - 1]!;
      const w = aMundoMachuPicchu(s.u, zCaraSalienteHuayna(s) - s.fondo + 0.4);
      const esc: Escalador = crearEscalador(w.x, s.y, w.z);
      esc.enSuelo = true;
      const o: Ordenes = { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI };
      pasoEscalador(esc, { ...o, saltar: true }, m.suelo, PASO, limiteMachuPicchu);
      let doble = false;
      for (let i = 0; i < 300 && !(esc.enSuelo && esc.y >= paradas[k + 1]! - 1e-6); i++) {
        const saltar = !doble && esc.vy < 0;
        if (saltar) doble = true;
        pasoEscalador(esc, { ...o, saltar }, m.suelo, PASO, limiteMachuPicchu);
      }
      expect(esc.y, `trozo ${k}`).toBeGreaterThanOrEqual(paradas[k + 1]! - 1e-6);
    }
  });

  it('no se atraviesan el pico ni la roca de la cima; los andenes y la cumbre tienen murete, menos por la subida', () => {
    expect(limiteMachuPicchuLocal({ x: 0, z: -HUAYNA.abajo + 1 }, SUELO_MACHU_PICCHU)).not.toBeNull();
    expect(limiteMachuPicchuLocal({ x: 0, z: -medioLadoHuayna(100) + 1 }, SUELO_MACHU_PICCHU + 100)).not.toBeNull();
    // Se estrecha al subir: a 100 m, donde abajo era roca, ya hay aire.
    expect(limiteMachuPicchuLocal({ x: 0, z: -HUAYNA.abajo + 1 }, SUELO_MACHU_PICCHU + 100)).toBeNull();
    // Las esquinas, redondas: justo en la esquina del cuadrado, fuera.
    expect(limiteMachuPicchuLocal({ x: HUAYNA.abajo - 1, z: -HUAYNA.abajo + 1 }, SUELO_MACHU_PICCHU)).toBeNull();
    const C = CUMBRE_MACHU_PICCHU;
    expect(limiteMachuPicchuLocal({ x: C.x0 + 0.1, z: 0 }, CIMA_MACHU_PICCHU)).not.toBeNull();
    expect(limiteMachuPicchuLocal({ x: 0, z: C.z1 - 0.1 }, CIMA_MACHU_PICCHU)).not.toBeNull();
    expect(limiteMachuPicchuLocal({ x: -8, z: C.z0 + 0.2 }, CIMA_MACHU_PICCHU)).toBeNull();
    expect(limiteMachuPicchuLocal({ x: ROCA_CIMA.x, z: ROCA_CIMA.z - ROCA_CIMA.medio + 1 }, CIMA_MACHU_PICCHU)).not.toBeNull();
    for (const b of ANDENES_MACHU_PICCHU) {
      expect(limiteMachuPicchuLocal({ x: b.rect.x1 - 0.1, z: (b.rect.z0 + b.rect.z1) / 2 }, b.y)).not.toBeNull();
      expect(limiteMachuPicchuLocal({ x: 4, z: b.rect.z0 + 0.2 }, b.y)).toBeNull();
    }
  });

  it('en la cumbre, el Portal hacia Rusia: el de Madrid 1500 m más alto, dentro de la cumbre y sin tocar la roca', () => {
    const pie = PORTAL_RUSIA.z - PORTAL.grueso / 2 - PORTAL.rampa.largo + 0.1;
    expect(alturaRampaRusia(PORTAL_RUSIA.x, pie)).toBeCloseTo(CIMA_MACHU_PICCHU, 1);
    expect(alturaRampaRusia(PORTAL_RUSIA.x, PORTAL_RUSIA.z)).toBeCloseTo(ALTURA_PASARELA + CIMA_MACHU_PICCHU - CIMA_PUERTA, 9);
    expect(pie).toBeGreaterThan(CUMBRE_MACHU_PICCHU.z0);
    expect(PORTAL_RUSIA.z + PORTAL.grueso / 2 + PORTAL.pasarela.detras).toBeLessThan(CUMBRE_MACHU_PICCHU.z1);
    const medio = PORTAL.radio + PORTAL.aro;
    expect(PORTAL_RUSIA.x + medio).toBeLessThan(CUMBRE_MACHU_PICCHU.x1);
    expect(PORTAL_RUSIA.x - medio).toBeGreaterThan(ROCA_CIMA.x + ROCA_CIMA.medio);
  });

  it('se llega por el Portal del camino inca, de pie y mirando al pico; y se anda todo recto hasta él, por la portada', () => {
    const l = llegadaPortalMachuPicchu();
    expect(l.y).toBe(SUELO_MACHU_PICCHU);
    const m = crearMundo(1);
    const w = aMundoMachuPicchu(l.x, l.z);
    expect(m.suelo(w.x, w.z, l.y + 0.05)).toBeCloseTo(SUELO_MACHU_PICCHU, 6);
    expect(m.limite({ ...w }, l.y)).toBeNull();
    const e = crearEscalador(w.x, l.y, w.z);
    e.enSuelo = true;
    for (let i = 0; i < 60 * 60; i++) pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI }, m.suelo, PASO, m.limite);
    expect(aLocalMachuPicchu(e.x, e.z).z).toBeGreaterThan(-HUAYNA.abajo - 1.5);
    expect(e.y).toBeCloseTo(SUELO_MACHU_PICCHU, 6);
  });

  it('los tres fragmentos (140-142) flotan sobre la parte de fuera de un saliente, uno por tercio', () => {
    const t = generarHuayna(7);
    const f = generarFragmentosHuayna(7, t, 3);
    expect(f.map((x) => x.id)).toEqual([140, 141, 142]);
    for (let i = 0; i < 3; i++) {
      expect(f[i]!.y).toBeGreaterThan(SUELO_MACHU_PICCHU + (150 * i) / 3);
      expect(f[i]!.y).toBeLessThan(SUELO_MACHU_PICCHU + (150 * (i + 1)) / 3 + 2);
      expect(alturaSueloMachuPicchuLocal(t, f[i]!.x, f[i]!.z, f[i]!.y)).toBeCloseTo(f[i]!.y - 1.2, 9);
    }
  });
});

describe('lo de la ciudadela de Machu Picchu choca (decisión 083)', () => {
  const t = generarHuayna(1);
  const suelo = (x: number, z: number, techo: number) => alturaSueloMachuPicchu(t, x, z, techo);
  function andar(x: number, z: number, giroCamara: number, pasos: number) {
    const p = aMundoMachuPicchu(x, z);
    const e = crearEscalador(p.x, SUELO_MACHU_PICCHU, p.z);
    for (let i = 0; i < pasos; i++) pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara }, suelo, PASO, limiteMachuPicchu);
    return aLocalMachuPicchu(e.x, e.z);
  }
  const A_LA_IZQUIERDA = -Math.PI / 2; // hacia +x
  const RECTO = Math.PI;

  it('el muro de la portada, las chozas, las casas, el templo, el Intihuatana, la bandera y los árboles no se atraviesan', () => {
    const [ax, az] = ARBOLES_MACHU_PICCHU[0]!;
    expect(andar(ax - 4, az, A_LA_IZQUIERDA, 120).x).toBeLessThan(ax);
    expect(andar(25, PORTADA.z - 8, RECTO, 250).z).toBeLessThan(PORTADA.z - PORTADA.muro.fondo);
    const [cx, cz] = CHOZAS[0]!;
    expect(andar(cx, cz - 6, RECTO, 250).z).toBeLessThan(cz - CHOZA.mz);
    const r = RECINTOS.find((q) => q.x0 > 0)!;
    // Por el muro de dentro, fuera de la puerta, no se pasa.
    expect(andar(r.x0 - 4, r.z0 + 1.5, A_LA_IZQUIERDA, 200).x).toBeLessThan(r.x0);
    // Por la puerta, sí.
    expect(andar(r.x0 - 4, (r.z0 + r.z1) / 2, A_LA_IZQUIERDA, 200).x).toBeGreaterThan(r.x0 + RECINTO.muro);
    expect(andar(TEMPLO_SOL.x, TEMPLO_SOL.z - 8, RECTO, 250).z).toBeLessThan(TEMPLO_SOL.z - TEMPLO_SOL.r);
    expect(andar(INTIHUATANA.x - 0.3, INTIHUATANA.z - 6, RECTO, 250).z).toBeLessThan(INTIHUATANA.z - INTIHUATANA.roca);
    expect(andar(BANDERA_PERU.x, BANDERA_PERU.z - 4, RECTO, 200).z).toBeLessThan(BANDERA_PERU.z);
  });

  it('nada de la ciudadela se pisa entre sí ni con el pico (ni un árbol dentro de una casa)', () => {
    for (const p of OBSTACULOS_MACHU_PICCHU.postes) {
      expect(Math.abs(p.x) < HUAYNA.abajo + p.r && Math.abs(p.z) < HUAYNA.abajo + p.r, `(${p.x}, ${p.z})`).toBe(false);
      for (const c of OBSTACULOS_MACHU_PICCHU.cajas) expect(Math.abs(p.x - c.x) < c.mx + p.r && Math.abs(p.z - c.z) < c.mz + p.r, `(${p.x}, ${p.z})`).toBe(false);
    }
  });
});
