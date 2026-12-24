import { describe, expect, it } from 'vitest';
import { crearEscalador, pasoEscalador, type Escalador, type Ordenes } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { CIMA_MACHU_PICCHU } from './machuPicchu.ts';
import { lugarEn } from './madrid.ts';
import { crearMundo } from './mundo.ts';
import { ALTURA_PASARELA, CIMA_PUERTA, PORTAL } from './puerta.ts';
import {
  ABETO,
  CAPILLAS_SAN_BASILIO,
  CASETA,
  CASETAS,
  CIMA_RUSIA,
  CUMBRE_RUSIA,
  CUPULA_RUSIA,
  GALERIAS_RUSIA,
  KAZAN,
  LOBNOYE,
  MAUSOLEO,
  MONUMENTO,
  OBSTACULOS_RUSIA,
  PARADAS_RUSIA,
  PISTA_RUSIA,
  PORTAL_GRECIA,
  SAN_BASILIO,
  SPASSKAYA,
  SUELO_RUSIA,
  TIENDA_RUSIA,
  aLocalRusia,
  aMundoRusia,
  alturaRampaGrecia,
  alturaSueloRusia,
  alturaSueloRusiaLocal,
  crearLimiteRusia,
  generarFragmentosSanBasilio,
  generarSanBasilio,
  limiteRusiaLocal,
  patinaRusia,
  llegadaPortalRusia,
  medioLadoSanBasilio,
  puntoEnParada,
  zCaraSalienteSanBasilio,
} from './rusia.ts';

const SEMILLAS = [1, 7, 42, 777, 2026];
const paradas = [SUELO_RUSIA, ...PARADAS_RUSIA];

describe('Rusia y la subida de San Basilio (decisión 146)', () => {
  it('Rusia empieza donde acaba Machu Picchu (2460 m) y es otro sitio del mundo', () => {
    expect(SUELO_RUSIA).toBe(CIMA_MACHU_PICCHU);
    expect(CIMA_RUSIA - SUELO_RUSIA).toBe(150);
    expect(lugarEn(aMundoRusia(0, 0).x, aMundoRusia(0, 0).z)).toBe('rusia');
  });

  it('va de la Plaza Roja (2460 m) a la cumbre (2610 m) en cuatro trozos, con saltos que se pueden dar y sin salirse de la cara', () => {
    for (const semilla of SEMILLAS) {
      const t = generarSanBasilio(semilla);
      expect(t.base).toBe(SUELO_RUSIA);
      expect(t.rellano).toBe(CIMA_RUSIA);
      for (let k = 0; k < paradas.length - 1; k++) {
        const deEste = t.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
        expect(deEste.length, `trozo ${k}`).toBeGreaterThan(8);
        let antes = paradas[k]!;
        for (const s of deEste) {
          expect(s.y - antes).toBeGreaterThan(0.9);
          expect(s.y - antes).toBeLessThanOrEqual(4.2 + 1e-9);
          expect(Math.abs(s.u) + s.ancho / 2).toBeLessThan(medioLadoSanBasilio(s.y - SUELO_RUSIA));
          antes = s.y;
        }
        const hueco = paradas[k + 1]! - antes;
        expect(hueco, `trozo ${k}`).toBeGreaterThanOrEqual(2.5 - 1e-9);
        expect(hueco, `trozo ${k}`).toBeLessThanOrEqual(3.4 + 1e-9);
      }
    }
  });

  it('se pisan los salientes, las galerías y la cumbre; desde abajo se atraviesan', () => {
    const t = generarSanBasilio(7);
    const s = t.salientes[10]!;
    expect(alturaSueloRusiaLocal(t, s.u, zCaraSalienteSanBasilio(s) - s.fondo / 2, s.y + 0.01)).toBeCloseTo(s.y, 9);
    for (const y of PARADAS_RUSIA) {
      const z = puntoEnParada(y);
      expect(alturaSueloRusiaLocal(t, -3, z, y + 0.01)).toBeCloseTo(y, 9);
      expect(alturaSueloRusiaLocal(t, -3, z, y - 0.5)).toBeLessThan(y);
    }
  });

  it('desde el último saliente de cada trozo se sube a su galería de un salto (y a la cumbre, arriba)', () => {
    const m = crearMundo(1);
    const limite = crearLimiteRusia(m.sanBasilio);
    for (let k = 0; k < paradas.length - 1; k++) {
      const deEste = m.sanBasilio.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
      const s = deEste[deEste.length - 1]!;
      const w = aMundoRusia(s.u, zCaraSalienteSanBasilio(s) - s.fondo + 0.4);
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

  it('no se atraviesa la torre; las galerías tienen pretil por los lados y la cumbre también por detrás', () => {
    const t = generarSanBasilio(1);
    const lim = (x: number, z: number, y: number) => limiteRusiaLocal(t, { x, z }, y);
    expect(lim(0, -SAN_BASILIO.abajo + 1, SUELO_RUSIA)).not.toBeNull();
    // Se estrecha al subir: a 100 m, donde abajo era ladrillo, ya hay aire (fuera de las galerías).
    expect(lim(0, -SAN_BASILIO.abajo + 1, SUELO_RUSIA + 100)).toBeNull();
    expect(lim(0, -medioLadoSanBasilio(100) + 1, SUELO_RUSIA + 100)).not.toBeNull();
    // Las esquinas, achaflanadas: justo en la esquina del cuadrado, fuera (por encima de las capillas, que están en las esquinas).
    const m = medioLadoSanBasilio(20);
    expect(lim(m - 1, -m + 1, SUELO_RUSIA + 20)).toBeNull();
    for (const g of GALERIAS_RUSIA) {
      expect(lim(g.rect.x1 - 0.1, (g.rect.z0 + g.rect.z1) / 2, g.y)).not.toBeNull();
      expect(lim(0, g.rect.z0 + 0.2, g.y)).toBeNull();
    }
    const C = CUMBRE_RUSIA;
    expect(lim(C.x0 + 0.1, 0, CIMA_RUSIA)).not.toBeNull();
    expect(lim(0, C.z1 - 0.1, CIMA_RUSIA)).not.toBeNull();
    expect(lim(-3, C.z0 + 0.2, CIMA_RUSIA)).toBeNull();
    // La tienda de lo alto no se atraviesa.
    expect(lim(TIENDA_RUSIA.x, TIENDA_RUSIA.z - TIENDA_RUSIA.r + 0.5, CIMA_RUSIA)).not.toBeNull();
  });

  it('las cúpulas: en la cumbre, dos; en las galerías, las que caben sin tocar ningún saliente; y ninguna se atraviesa', () => {
    for (const semilla of SEMILLAS) {
      const t = generarSanBasilio(semilla);
      expect(t.cupulas.filter((c) => c.y === CIMA_RUSIA).length).toBe(2);
      expect(t.cupulas.length).toBeGreaterThan(3);
      for (const c of t.cupulas) {
        expect(limiteRusiaLocal(t, { x: c.x, z: c.z }, c.y)).not.toBeNull();
        expect(limiteRusiaLocal(t, { x: c.x, z: c.z }, c.y + CUPULA_RUSIA.alto + 0.5)).toBeNull();
        if (c.y === CIMA_RUSIA) continue;
        const g = GALERIAS_RUSIA.find((q) => q.y === c.y)!;
        expect(c.x - CUPULA_RUSIA.r).toBeGreaterThan(g.rect.x0);
        expect(c.x + CUPULA_RUSIA.r).toBeLessThan(g.rect.x1);
        for (const s of t.salientes) {
          if (s.y - s.grosor > c.y + CUPULA_RUSIA.alto || s.y < c.y) continue;
          const zc = zCaraSalienteSanBasilio(s);
          const lejos = Math.abs(s.u - c.x) >= s.ancho / 2 + CUPULA_RUSIA.r || zc - s.fondo >= c.z + CUPULA_RUSIA.r;
          expect(lejos, `semilla ${semilla}: saliente a ${s.y.toFixed(1)} m`).toBe(true);
        }
      }
    }
  });

  it('en la cumbre, el Portal hacia Grecia: el de Madrid 1650 m más alto, dentro de la cumbre y sin tocar la tienda ni las cúpulas', () => {
    const pie = PORTAL_GRECIA.z - PORTAL.grueso / 2 - PORTAL.rampa.largo + 0.1;
    expect(alturaRampaGrecia(PORTAL_GRECIA.x, pie)).toBeCloseTo(CIMA_RUSIA, 1);
    expect(alturaRampaGrecia(PORTAL_GRECIA.x, PORTAL_GRECIA.z)).toBeCloseTo(ALTURA_PASARELA + CIMA_RUSIA - CIMA_PUERTA, 9);
    expect(pie).toBeGreaterThan(CUMBRE_RUSIA.z0);
    expect(PORTAL_GRECIA.z + PORTAL.grueso / 2 + PORTAL.pasarela.detras).toBeLessThan(CUMBRE_RUSIA.z1);
    const medio = PORTAL.radio + PORTAL.aro;
    expect(PORTAL_GRECIA.x + medio).toBeLessThan(CUMBRE_RUSIA.x1);
    expect(PORTAL_GRECIA.x - PORTAL.pasarela.ancho / 2).toBeGreaterThan(TIENDA_RUSIA.x + TIENDA_RUSIA.r);
    for (const c of generarSanBasilio(1).cupulas.filter((q) => q.y === CIMA_RUSIA)) {
      const lejos = Math.abs(c.x - PORTAL_GRECIA.x) > medio + CUPULA_RUSIA.r || c.z - CUPULA_RUSIA.r > PORTAL_GRECIA.z + PORTAL.grueso / 2 + PORTAL.pasarela.detras;
      expect(lejos).toBe(true);
    }
  });

  it('se llega por el Portal de la plaza, de pie y mirando a la catedral; y se anda todo recto hasta ella', () => {
    const l = llegadaPortalRusia();
    expect(l.y).toBe(SUELO_RUSIA);
    const m = crearMundo(1);
    const w = aMundoRusia(l.x, l.z);
    expect(m.suelo(w.x, w.z, l.y + 0.05)).toBeCloseTo(SUELO_RUSIA, 6);
    expect(m.limite({ ...w }, l.y)).toBeNull();
    const e = crearEscalador(w.x, l.y, w.z);
    e.enSuelo = true;
    for (let i = 0; i < 60 * 60; i++) pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI }, m.suelo, PASO, m.limite);
    expect(aLocalRusia(e.x, e.z).z).toBeGreaterThan(-SAN_BASILIO.abajo - 1.5);
    expect(e.y).toBeCloseTo(SUELO_RUSIA, 6);
  });

  it('los tres fragmentos (150-152) flotan sobre la parte de fuera de un saliente, uno por tercio', () => {
    const t = generarSanBasilio(7);
    const f = generarFragmentosSanBasilio(7, t, 3);
    expect(f.map((x) => x.id)).toEqual([150, 151, 152]);
    for (let i = 0; i < 3; i++) {
      expect(f[i]!.y).toBeGreaterThan(SUELO_RUSIA + (150 * i) / 3);
      expect(f[i]!.y).toBeLessThan(SUELO_RUSIA + (150 * (i + 1)) / 3 + 2);
      expect(alturaSueloRusiaLocal(t, f[i]!.x, f[i]!.z, f[i]!.y)).toBeCloseTo(f[i]!.y - 1.2, 9);
    }
  });
});

describe('lo de la Plaza Roja choca (decisión 083)', () => {
  const t = generarSanBasilio(1);
  const limite = crearLimiteRusia(t);
  const suelo = (x: number, z: number, techo: number) => alturaSueloRusia(t, x, z, techo);
  function andar(x: number, z: number, giroCamara: number, pasos: number) {
    const p = aMundoRusia(x, z);
    const e = crearEscalador(p.x, SUELO_RUSIA, p.z);
    for (let i = 0; i < pasos; i++) pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara }, suelo, PASO, limite);
    return aLocalRusia(e.x, e.z);
  }
  const A_LA_IZQUIERDA = -Math.PI / 2; // hacia +x
  const RECTO = Math.PI;

  it('la Spásskaya, las casetas, el abeto, el monumento y el Lobnoye Mesto no se atraviesan', () => {
    expect(andar(SPASSKAYA.x0 - 6, (SPASSKAYA.z0 + SPASSKAYA.z1) / 2, A_LA_IZQUIERDA, 200).x).toBeLessThan(SPASSKAYA.x0);
    const [cx, cz] = CASETAS[0]!;
    expect(andar(cx, cz - 5, RECTO, 200).z).toBeLessThan(cz - CASETA.mz);
    expect(andar(ABETO.x, ABETO.z - 8, RECTO, 250).z).toBeLessThan(ABETO.z - ABETO.r);
    expect(andar(MONUMENTO.x, MONUMENTO.z - 7, RECTO, 250).z).toBeLessThan(MONUMENTO.z - MONUMENTO.mz);
    expect(andar(LOBNOYE.x, LOBNOYE.z - 9, RECTO, 250).z).toBeLessThan(LOBNOYE.z - LOBNOYE.r);
    // Y la muralla del Kremlin (el borde de +x).
    expect(andar(30, -30, A_LA_IZQUIERDA, 400).x).toBeLessThan(46);
  });

  it('nada de la plaza se pisa entre sí ni con la torre', () => {
    const { cajas, postes } = OBSTACULOS_RUSIA;
    for (const p of postes) {
      expect(Math.abs(p.x) < SAN_BASILIO.abajo + p.r && Math.abs(p.z) < SAN_BASILIO.abajo + p.r, `(${p.x}, ${p.z})`).toBe(false);
      // Un poste puede ir encima de una caja (la cúpula de Kazán, sobre la catedral), pero no metido en ella.
      for (const c of cajas) if ((p.y0 ?? 0) < c.y1) expect(Math.abs(p.x - c.x) < c.mx + p.r && Math.abs(p.z - c.z) < c.mz + p.r, `(${p.x}, ${p.z})`).toBe(false);
      for (const q of postes) if (q !== p) expect(Math.hypot(p.x - q.x, p.z - q.z), `(${p.x}, ${p.z})`).toBeGreaterThan(p.r + q.r);
    }
    for (const c of cajas) expect(Math.abs(c.x) < SAN_BASILIO.abajo + c.mx && Math.abs(c.z) < SAN_BASILIO.abajo + c.mz).toBe(false);
  });

  it('las capillas de San Basilio no se atraviesan ni tapan la subida: la cara de −z queda libre', () => {
    for (const c of CAPILLAS_SAN_BASILIO) {
      const lado = Math.atan2(c.x, c.z); // hacia dónde está, desde la torre
      const desde = { x: c.x + Math.sin(lado) * (c.r + 6), z: c.z + Math.cos(lado) * (c.r + 6) };
      const giro = Math.atan2(-Math.sin(lado), -Math.cos(lado)) + Math.PI; // hacia la capilla
      const p = andar(desde.x, desde.z, giro, 300);
      expect(Math.hypot(p.x - c.x, p.z - c.z), `capilla (${c.x}, ${c.z})`).toBeGreaterThan(c.r * 0.84);
      // Ninguna delante de la cara de la subida.
      expect(c.z - c.r > -SAN_BASILIO.abajo || Math.abs(c.x) - c.r > 12, `capilla (${c.x}, ${c.z})`).toBe(true);
    }
  });

  it('el Mausoleo se sube escalón a escalón (no se atraviesa) y la catedral de Kazán no se atraviesa', () => {
    const L = MAUSOLEO;
    const zm = (L.z0 + L.z1) / 2;
    // Andando contra él desde la plaza, se para en su cara.
    expect(andar(L.x0 - 6, zm, A_LA_IZQUIERDA, 200).x).toBeLessThan(L.x0);
    // Cada escalón se pisa a su altura, y no más de lo que se sube de un salto.
    let antes = 0;
    for (const e of L.escalones) {
      const w = aMundoRusia(L.x0 + e.mete + 0.3, zm);
      expect(suelo(w.x, w.z, SUELO_RUSIA + e.alto + 0.05)).toBeCloseTo(SUELO_RUSIA + e.alto, 6);
      expect(e.alto - antes).toBeLessThan(2.5);
      antes = e.alto;
    }
    const K = KAZAN;
    expect(andar((K.x0 + K.x1) / 2, K.z1 + 6, 0, 250).z).toBeGreaterThan(K.z1);
  });

  it('la pista de patinaje: resbala solo en el hielo, la valla choca y se entra por su hueco', () => {
    const P = PISTA_RUSIA;
    const medio = aMundoRusia((P.x0 + P.x1) / 2, (P.z0 + P.z1) / 2);
    expect(patinaRusia(medio.x, medio.z)).toBe(true);
    const fuera = aMundoRusia(P.x1 + 2, (P.z0 + P.z1) / 2);
    expect(patinaRusia(fuera.x, fuera.z)).toBe(false);
    // La valla, de lado: no se pasa andando (está más abajo de la entrada).
    expect(andar(P.x1 + 5, P.z0 + 6, Math.PI / 2, 250).x).toBeGreaterThan(P.x1);
    // Por la entrada, sí.
    expect(andar(P.x1 + 5, (P.z0 + P.z1) / 2, Math.PI / 2, 250).x).toBeLessThan(P.x1 - 2);
    // En el hielo cuesta pararse: tras soltar, sigue resbalando bastante más que en el suelo.
    const m = crearMundo(1);
    const resbalar = (x: number, z: number) => {
      const w = aMundoRusia(x, z);
      const e = crearEscalador(w.x, SUELO_RUSIA, w.z);
      e.enSuelo = true;
      for (let i = 0; i < 90; i++) pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI / 2 }, m.suelo, PASO, m.limite);
      const desde = aLocalRusia(e.x, e.z).x;
      for (let i = 0; i < 60; i++) pasoEscalador(e, { moverX: 0, moverY: 0, saltar: false, giroCamara: Math.PI / 2 }, m.suelo, PASO, m.limite);
      return Math.abs(aLocalRusia(e.x, e.z).x - desde);
    };
    expect(resbalar(P.x1 - 3, (P.z0 + P.z1) / 2)).toBeGreaterThan(3 * resbalar(16, -60));
  });
});

