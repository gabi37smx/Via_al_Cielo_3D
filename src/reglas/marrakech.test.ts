import { describe, expect, it } from 'vitest';
import { crearEscalador, pasoEscalador, type Escalador, type Ordenes } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { lugarEn } from './madrid.ts';
import {
  ALFOMBRAS,
  BALCONES_MARRAKECH,
  CALESA,
  CIMA_MARRAKECH,
  FUENTE_MARRAKECH,
  KOUTOUBIA,
  LINTERNA,
  MEZQUITA,
  NARANJOS,
  OBSTACULOS_MARRAKECH,
  PALMERAS_MARRAKECH,
  PARADAS_MARRAKECH,
  PORTAL_MACHU_PICCHU,
  PUERTA_MEDINA,
  PUESTOS_MARRAKECH,
  PUESTO_MARRAKECH,
  SUELO_MARRAKECH,
  TERRAZA_MARRAKECH,
  aLocalMarrakech,
  aMundoMarrakech,
  alturaRampaMachuPicchu,
  alturaSueloMarrakech,
  alturaSueloMarrakechLocal,
  generarFragmentosKoutoubia,
  generarKoutoubia,
  limiteMarrakech,
  limiteMarrakechLocal,
  llegadaPortalMarrakech,
  puntoEnParada,
  zCaraSalienteKoutoubia,
} from './marrakech.ts';
import { crearMundo } from './mundo.ts';
import { ALTURA_PASARELA, CIMA_PUERTA, PORTAL } from './puerta.ts';
import { CIMA_SIDNEY } from './sidney.ts';

const SEMILLAS = [1, 7, 42, 777, 2026];
const paradas = [SUELO_MARRAKECH, ...PARADAS_MARRAKECH];

describe('Marrakech y la subida de la Koutoubia (decisión 144)', () => {
  it('Marrakech empieza donde acaba Sídney (2160 m) y es otro sitio del mundo', () => {
    expect(SUELO_MARRAKECH).toBe(CIMA_SIDNEY);
    expect(CIMA_MARRAKECH - SUELO_MARRAKECH).toBe(150);
    expect(lugarEn(aMundoMarrakech(0, 0).x, aMundoMarrakech(0, 0).z)).toBe('marrakech');
  });

  it('va de la plaza (2160 m) a la terraza (2310 m) en cuatro trozos, con saltos que se pueden dar y sin salirse de la cara', () => {
    for (const semilla of SEMILLAS) {
      const t = generarKoutoubia(semilla);
      expect(t.base).toBe(SUELO_MARRAKECH);
      expect(t.rellano).toBe(CIMA_MARRAKECH);
      for (let k = 0; k < paradas.length - 1; k++) {
        const deEste = t.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
        expect(deEste.length, `trozo ${k}`).toBeGreaterThan(8);
        let antes = paradas[k]!;
        for (const s of deEste) {
          expect(s.y - antes).toBeGreaterThan(0.9);
          expect(s.y - antes).toBeLessThanOrEqual(4.2 + 1e-9);
          expect(Math.abs(s.u) + s.ancho / 2).toBeLessThan(KOUTOUBIA.medio);
          antes = s.y;
        }
        const hueco = paradas[k + 1]! - antes;
        expect(hueco, `trozo ${k}`).toBeGreaterThanOrEqual(2.5 - 1e-9);
        expect(hueco, `trozo ${k}`).toBeLessThanOrEqual(3.4 + 1e-9);
      }
    }
  });

  it('se pisan los salientes, los balcones y la terraza; desde abajo se atraviesan', () => {
    const t = generarKoutoubia(7);
    const s = t.salientes[10]!;
    expect(alturaSueloMarrakechLocal(t, s.u, zCaraSalienteKoutoubia(s) - s.fondo / 2, s.y + 0.01)).toBeCloseTo(s.y, 9);
    for (const y of PARADAS_MARRAKECH) {
      const z = puntoEnParada(y);
      expect(alturaSueloMarrakechLocal(t, -6, z, y + 0.01)).toBeCloseTo(y, 9);
      expect(alturaSueloMarrakechLocal(t, -6, z, y - 0.5)).toBeLessThan(y);
    }
  });

  it('desde el último saliente de cada trozo se sube a su balcón de un salto (y a la terraza, arriba)', () => {
    const m = crearMundo(1);
    for (let k = 0; k < paradas.length - 1; k++) {
      const deEste = m.koutoubia.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
      const s = deEste[deEste.length - 1]!;
      const w = aMundoMarrakech(s.u, zCaraSalienteKoutoubia(s) - s.fondo + 0.4);
      const esc: Escalador = crearEscalador(w.x, s.y, w.z);
      esc.enSuelo = true;
      const o: Ordenes = { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI };
      pasoEscalador(esc, { ...o, saltar: true }, m.suelo, PASO, limiteMarrakech);
      let doble = false;
      for (let i = 0; i < 300 && !(esc.enSuelo && esc.y >= paradas[k + 1]! - 1e-6); i++) {
        const saltar = !doble && esc.vy < 0;
        if (saltar) doble = true;
        pasoEscalador(esc, { ...o, saltar }, m.suelo, PASO, limiteMarrakech);
      }
      expect(esc.y, `trozo ${k}`).toBeGreaterThanOrEqual(paradas[k + 1]! - 1e-6);
    }
  });

  it('no se atraviesan la torre ni la linterna; los balcones y la terraza tienen pretil, menos por la subida', () => {
    expect(limiteMarrakechLocal({ x: 0, z: -KOUTOUBIA.medio + 1 }, SUELO_MARRAKECH)).not.toBeNull();
    expect(limiteMarrakechLocal({ x: 0, z: -KOUTOUBIA.medio + 1 }, SUELO_MARRAKECH + 100)).not.toBeNull();
    const C = TERRAZA_MARRAKECH;
    expect(limiteMarrakechLocal({ x: C.x0 + 0.1, z: 10 }, CIMA_MARRAKECH)).not.toBeNull();
    expect(limiteMarrakechLocal({ x: 0, z: C.z1 - 0.1 }, CIMA_MARRAKECH)).not.toBeNull();
    expect(limiteMarrakechLocal({ x: -8, z: C.z0 + 0.2 }, CIMA_MARRAKECH)).toBeNull();
    expect(limiteMarrakechLocal({ x: LINTERNA.x, z: LINTERNA.z - LINTERNA.medio + 1 }, CIMA_MARRAKECH)).not.toBeNull();
    for (const b of BALCONES_MARRAKECH) {
      expect(limiteMarrakechLocal({ x: b.rect.x1 - 0.1, z: (b.rect.z0 + b.rect.z1) / 2 }, b.y)).not.toBeNull();
      expect(limiteMarrakechLocal({ x: 4, z: b.rect.z0 + 0.2 }, b.y)).toBeNull();
    }
  });

  it('en la terraza, el Portal hacia Machu Picchu: el de Madrid 1350 m más alto, dentro de la terraza y sin tocar la linterna', () => {
    const pie = PORTAL_MACHU_PICCHU.z - PORTAL.grueso / 2 - PORTAL.rampa.largo + 0.1;
    expect(alturaRampaMachuPicchu(PORTAL_MACHU_PICCHU.x, pie)).toBeCloseTo(CIMA_MARRAKECH, 1);
    expect(alturaRampaMachuPicchu(PORTAL_MACHU_PICCHU.x, PORTAL_MACHU_PICCHU.z)).toBeCloseTo(ALTURA_PASARELA + CIMA_MARRAKECH - CIMA_PUERTA, 9);
    expect(pie).toBeGreaterThan(TERRAZA_MARRAKECH.z0);
    expect(PORTAL_MACHU_PICCHU.z + PORTAL.grueso / 2 + PORTAL.pasarela.detras).toBeLessThan(TERRAZA_MARRAKECH.z1);
    const medio = PORTAL.radio + PORTAL.aro;
    expect(PORTAL_MACHU_PICCHU.x + medio).toBeLessThan(TERRAZA_MARRAKECH.x1);
    expect(PORTAL_MACHU_PICCHU.x - medio).toBeGreaterThan(LINTERNA.x + LINTERNA.medio);
  });

  it('se llega por el Portal del paseo, de pie y mirando a la torre; y se anda todo recto hasta ella, por debajo de la puerta', () => {
    const l = llegadaPortalMarrakech();
    expect(l.y).toBe(SUELO_MARRAKECH);
    const m = crearMundo(1);
    const w = aMundoMarrakech(l.x, l.z);
    expect(m.suelo(w.x, w.z, l.y + 0.05)).toBeCloseTo(SUELO_MARRAKECH, 6);
    expect(m.limite({ ...w }, l.y)).toBeNull();
    const e = crearEscalador(w.x, l.y, w.z);
    e.enSuelo = true;
    for (let i = 0; i < 60 * 60; i++) pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI }, m.suelo, PASO, m.limite);
    expect(aLocalMarrakech(e.x, e.z).z).toBeGreaterThan(-KOUTOUBIA.medio - 1.5);
    expect(e.y).toBeCloseTo(SUELO_MARRAKECH, 6);
  });

  it('los tres fragmentos (130-132) flotan sobre la parte de fuera de un saliente, uno por tercio', () => {
    const t = generarKoutoubia(7);
    const f = generarFragmentosKoutoubia(7, t, 3);
    expect(f.map((x) => x.id)).toEqual([130, 131, 132]);
    for (let i = 0; i < 3; i++) {
      expect(f[i]!.y).toBeGreaterThan(SUELO_MARRAKECH + (150 * i) / 3);
      expect(f[i]!.y).toBeLessThan(SUELO_MARRAKECH + (150 * (i + 1)) / 3 + 2);
      expect(alturaSueloMarrakechLocal(t, f[i]!.x, f[i]!.z, f[i]!.y)).toBeCloseTo(f[i]!.y - 1.2, 9);
    }
  });
});

describe('lo de la plaza de Marrakech choca (decisión 083)', () => {
  const t = generarKoutoubia(1);
  const suelo = (x: number, z: number, techo: number) => alturaSueloMarrakech(t, x, z, techo);
  function andar(x: number, z: number, giroCamara: number, pasos: number) {
    const p = aMundoMarrakech(x, z);
    const e = crearEscalador(p.x, SUELO_MARRAKECH, p.z);
    for (let i = 0; i < pasos; i++) pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara }, suelo, PASO, limiteMarrakech);
    return aLocalMarrakech(e.x, e.z);
  }
  const A_LA_IZQUIERDA = -Math.PI / 2; // hacia +x
  const RECTO = Math.PI;

  it('la muralla, los árboles, los puestos, las alfombras, la fuente, la calesa y la mezquita no se atraviesan', () => {
    for (const [x, z] of [NARANJOS[0]!, PALMERAS_MARRAKECH[0]!]) expect(andar(x - 4, z, A_LA_IZQUIERDA, 120).x).toBeLessThan(x);
    expect(andar(25, PUERTA_MEDINA.z - 8, RECTO, 250).z).toBeLessThan(PUERTA_MEDINA.z - PUERTA_MEDINA.muro.fondo);
    const [px, pz] = PUESTOS_MARRAKECH[1]!;
    expect(andar(px - 5, pz, A_LA_IZQUIERDA, 250).x).toBeLessThan(px - PUESTO_MARRAKECH.mx);
    expect(andar(ALFOMBRAS.x, ALFOMBRAS.z - 5, RECTO, 250).z).toBeLessThan(ALFOMBRAS.z - ALFOMBRAS.mz);
    expect(andar(FUENTE_MARRAKECH.x, FUENTE_MARRAKECH.z - 6, RECTO, 250).z).toBeLessThan(FUENTE_MARRAKECH.z - FUENTE_MARRAKECH.mz);
    expect(andar(CALESA.x, CALESA.z - 6, RECTO, 250).z).toBeLessThan(CALESA.z - CALESA.mz);
    expect(andar(45, MEZQUITA.z0 - 6, RECTO, 250).z).toBeLessThan(MEZQUITA.z0);
  });

  it('nada de la plaza se pisa entre sí ni con la torre (ni un árbol dentro de un puesto)', () => {
    const Q = PUESTO_MARRAKECH;
    for (const p of OBSTACULOS_MARRAKECH.postes) {
      expect(Math.abs(p.x) < KOUTOUBIA.medio + p.r && Math.abs(p.z) < KOUTOUBIA.medio + p.r, `(${p.x}, ${p.z})`).toBe(false);
      if (p.r === Q.palo.r) continue; // (los palos van debajo de su toldo)
      for (const c of OBSTACULOS_MARRAKECH.cajas) expect(Math.abs(p.x - c.x) < c.mx + p.r && Math.abs(p.z - c.z) < c.mz + p.r, `(${p.x}, ${p.z})`).toBe(false);
    }
  });
});
