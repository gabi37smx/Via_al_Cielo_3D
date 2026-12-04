import { describe, expect, it } from 'vitest';
import { crearEscalador, pasoEscalador, type Escalador, type Ordenes } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { CIMA_LONDRES } from './londres.ts';
import {
  CIMA_NUEVA_YORK,
  EMPIRE,
  FAROLAS_NUEVA_YORK,
  MIRADOR_NUEVA_YORK,
  TAXIS_NUEVA_YORK,
  TORO_NUEVA_YORK,
  CABEZA_TORO,
  PEANA_TORO,
  seccionToro,
  PORTAL_ROMA,
  SUELO_NUEVA_YORK,
  TERRAZAS,
  alturaRampaRoma,
  alturaSueloNuevaYorkLocal,
  aMundoNuevaYork,
  alturaSueloNuevaYork,
  caraEmpire,
  cuerpoEmpire,
  generarEmpire,
  generarFragmentosEmpire,
  limiteNuevaYork,
  limiteNuevaYorkLocal,
  llegadaPortalNuevaYork,
  puntoEnTerraza,
  zCaraSalienteEmpire,
} from './nuevaYork.ts';
import { RATAS, generarRatas, muerdeRata, posicionRata, rataCerca } from './ratas.ts';
import { lugarEn } from './madrid.ts';
import { crearMundo } from './mundo.ts';
import { crearPartida, pasoPartida } from './partida.ts';
import { ALTURA_PASARELA, PORTAL, CIMA_PUERTA } from './puerta.ts';
import { aLocalNuevaYork } from './nuevaYorkMarco.ts';

const SEMILLAS = [1, 7, 42, 777, 2026];
const paradas = [SUELO_NUEVA_YORK, ...TERRAZAS.map((t) => t.y), CIMA_NUEVA_YORK];

describe('Nueva York y la subida del Empire State (decisión 073)', () => {
  it('Nueva York empieza donde acaba Londres (1260 m) y es otro sitio del mundo', () => {
    expect(SUELO_NUEVA_YORK).toBe(CIMA_LONDRES);
    expect(CIMA_NUEVA_YORK - SUELO_NUEVA_YORK).toBe(150);
    const w = aMundoNuevaYork(0, 0);
    expect(lugarEn(w.x, w.z)).toBe('nuevayork');
  });

  it('es escalonado: cada cuerpo, más estrecho y con la fachada sur más atrás; las terrazas, a 10, 37, 55, 119 y 136 m', () => {
    for (let i = 1; i < EMPIRE.cuerpos.length; i++) {
      const [a, b] = [EMPIRE.cuerpos[i - 1]!, EMPIRE.cuerpos[i]!];
      expect(b.hasta).toBeGreaterThan(a.hasta);
      expect(b.mx).toBeLessThan(a.mx);
      expect(b.zs).toBeGreaterThan(a.zs);
      expect(b.zn).toBeLessThan(a.zn);
    }
    expect(TERRAZAS.map((t) => t.y - SUELO_NUEVA_YORK)).toEqual([10, 37, 55, 119, 136]);
    // Cada terraza deja una franja de al menos 3,5 m delante de la fachada de encima.
    for (const t of TERRAZAS) expect(t.franja.z1 - t.franja.z0).toBeGreaterThanOrEqual(3.5);
    expect(cuerpoEmpire(-0.5)).toBe(EMPIRE.cuerpos[0]);
    expect(caraEmpire(SUELO_NUEVA_YORK + 10).z).toBe(EMPIRE.cuerpos[1]!.zs);
  });

  it('va de la avenida (1260 m) al mirador (1410 m) en seis trozos, con saltos que se pueden dar', () => {
    for (const semilla of SEMILLAS) {
      const t = generarEmpire(semilla);
      expect(t.base).toBe(SUELO_NUEVA_YORK);
      expect(t.rellano).toBe(CIMA_NUEVA_YORK);
      expect(t.salientes.length).toBeGreaterThan(38);
      for (let k = 0; k < paradas.length - 1; k++) {
        const deEste = t.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
        expect(deEste.length, `trozo ${k}`).toBeGreaterThan(1);
        let antes = paradas[k]!;
        for (const s of deEste) {
          expect(s.y - antes).toBeGreaterThan(0.9);
          expect(s.y - antes).toBeLessThanOrEqual(4.2 + 1e-9);
          antes = s.y;
        }
        const hueco = paradas[k + 1]! - antes;
        expect(hueco, `trozo ${k}`).toBeGreaterThanOrEqual(2.5 - 1e-9);
        expect(hueco, `trozo ${k}`).toBeLessThanOrEqual(3 + 1e-9);
      }
    }
  });

  it('los salientes salen de la fachada sur de su cuerpo, por el medio', () => {
    const t = generarEmpire(7);
    for (const s of t.salientes) {
      const c = caraEmpire(s.y);
      expect(s.u).toBeGreaterThan(c.x0);
      expect(s.u).toBeLessThan(c.x1);
      expect(zCaraSalienteEmpire(s)).toBe(c.z);
      expect(s.fondo).toBeGreaterThan(1);
    }
  });

  it('se pisan los salientes, las terrazas y el mirador; desde abajo se atraviesan', () => {
    const t = generarEmpire(7);
    const s = t.salientes[10]!;
    expect(alturaSueloNuevaYorkLocal(t, s.u, zCaraSalienteEmpire(s) - s.fondo / 2, s.y + 0.01)).toBeCloseTo(s.y, 9);
    for (const terraza of TERRAZAS) {
      const z = puntoEnTerraza(terraza.y);
      expect(alturaSueloNuevaYorkLocal(t, 0, z, terraza.y + 0.01)).toBe(terraza.y);
      expect(alturaSueloNuevaYorkLocal(t, 0, z, terraza.y - 0.5)).toBeLessThan(terraza.y);
    }
    expect(alturaSueloNuevaYorkLocal(t, -4, puntoEnTerraza(CIMA_NUEVA_YORK), CIMA_NUEVA_YORK + 0.01)).toBe(CIMA_NUEVA_YORK);
  });

  it('desde el último saliente de cada trozo se sube a su terraza de un salto (y al mirador, arriba)', () => {
    const m = crearMundo(1);
    for (let k = 0; k < paradas.length - 1; k++) {
      const deEste = m.empire.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
      const s = deEste[deEste.length - 1]!;
      const w = aMundoNuevaYork(s.u, zCaraSalienteEmpire(s) - 0.5);
      const esc: Escalador = crearEscalador(w.x, s.y, w.z);
      esc.enSuelo = true;
      // Hacia +z (la torre): con la cámara girada media vuelta, adelante.
      const o: Ordenes = { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI };
      pasoEscalador(esc, { ...o, saltar: true }, m.suelo, PASO, limiteNuevaYork);
      let doble = false;
      for (let i = 0; i < 300 && !(esc.enSuelo && esc.y >= paradas[k + 1]! - 1e-6); i++) {
        const saltar = !doble && esc.vy < 0;
        if (saltar) doble = true;
        pasoEscalador(esc, { ...o, saltar }, m.suelo, PASO, limiteNuevaYork);
      }
      expect(esc.y, `trozo ${k}`).toBeGreaterThanOrEqual(paradas[k + 1]! - 1e-6);
    }
  });

  it('la torre no se atraviesa (tampoco la torre de arriba ni la antena); el mirador tiene pretil menos por la subida', () => {
    expect(limiteNuevaYorkLocal({ x: 0, z: 0 }, SUELO_NUEVA_YORK + 20)).not.toBeNull();
    expect(limiteNuevaYorkLocal({ x: 0, z: 0 }, CIMA_NUEVA_YORK + 10)).not.toBeNull();
    expect(limiteNuevaYorkLocal({ x: 0, z: 0 }, CIMA_NUEVA_YORK + 40)).not.toBeNull();
    // En la franja del mirador de delante de la torre de arriba, se está bien.
    expect(limiteNuevaYorkLocal({ x: -4, z: puntoEnTerraza(CIMA_NUEVA_YORK) }, CIMA_NUEVA_YORK)).toBeNull();
    // Por detrás del mirador, el pretil.
    expect(limiteNuevaYorkLocal({ x: -15, z: MIRADOR_NUEVA_YORK.z1 + 0.3 }, CIMA_NUEVA_YORK)).not.toBeNull();
  });

  it('en el mirador, el Portal hacia Roma: el de Madrid 450 m más alto, con su rampa dentro y fuera de la torre de arriba', () => {
    const pie = PORTAL_ROMA.z - PORTAL.grueso / 2 - PORTAL.rampa.largo + 0.1;
    expect(alturaRampaRoma(PORTAL_ROMA.x, pie)).toBeCloseTo(CIMA_NUEVA_YORK, 1);
    expect(alturaRampaRoma(PORTAL_ROMA.x, PORTAL_ROMA.z)).toBeCloseTo(ALTURA_PASARELA + CIMA_NUEVA_YORK - CIMA_PUERTA, 9);
    const M = MIRADOR_NUEVA_YORK;
    expect(pie).toBeGreaterThan(M.z0);
    expect(PORTAL_ROMA.z + PORTAL.grueso / 2 + PORTAL.pasarela.detras).toBeLessThan(M.z1);
    expect(PORTAL_ROMA.x + PORTAL.radio + PORTAL.aro).toBeLessThan(M.x1);
    // El anillo, por fuera de la torre de arriba.
    expect(PORTAL_ROMA.x - PORTAL.radio - PORTAL.aro).toBeGreaterThan(EMPIRE.cuerpos[6]!.mx);
  });

  it('se llega por el Portal de la avenida, de pie y mirando a la torre, sin chocar con nada', () => {
    const l = llegadaPortalNuevaYork();
    expect(l.y).toBe(SUELO_NUEVA_YORK);
    expect(l.z).toBeLessThan(caraEmpire(SUELO_NUEVA_YORK).z - 40);
    const m = crearMundo(1);
    const w = aMundoNuevaYork(l.x, l.z);
    expect(m.suelo(w.x, w.z, l.y + 0.05)).toBeCloseTo(SUELO_NUEVA_YORK, 6);
    const p = { ...w };
    expect(m.limite(p, l.y)).toBeNull();
  });

  it('los tres fragmentos (70-72) flotan sobre salientes, uno por tercio', () => {
    const t = generarEmpire(7);
    const f = generarFragmentosEmpire(7, t, 3);
    expect(f.map((x) => x.id)).toEqual([70, 71, 72]);
    for (let i = 0; i < 3; i++) {
      expect(f[i]!.y).toBeGreaterThan(SUELO_NUEVA_YORK + (150 * i) / 3);
      expect(f[i]!.y).toBeLessThan(SUELO_NUEVA_YORK + (150 * (i + 1)) / 3 + 2);
    }
  });
});

describe('las ratas de Nueva York (decisión 073)', () => {
  const t = generarEmpire(7);
  const ratas = generarRatas(7, t);

  it('corren por la avenida y dos por cada terraza; quitan 10', () => {
    expect(RATAS.danio).toBe(10);
    expect(ratas.filter((r) => r.y === SUELO_NUEVA_YORK).length).toBe(RATAS.enLaAvenida);
    for (const terraza of TERRAZAS) expect(ratas.filter((r) => r.y === terraza.y).length).toBe(RATAS.porTerraza);
  });

  it('van y vuelven por su recta sin salirse: por la franja de su terraza, sin meterse en la torre', () => {
    for (const r of ratas) {
      const terraza = TERRAZAS.find((x) => x.y === r.y);
      for (let s = 0; s < 40; s += 0.25) {
        const p = posicionRata(r, s);
        const l = aLocalNuevaYork(p.x, p.z);
        if (terraza) {
          expect(l.x).toBeGreaterThanOrEqual(terraza.franja.x0);
          expect(l.x).toBeLessThanOrEqual(terraza.franja.x1);
          expect(l.z).toBeGreaterThan(terraza.franja.z0);
          expect(l.z).toBeLessThan(terraza.franja.z1);
        } else {
          expect(l.z).toBeLessThan(caraEmpire(SUELO_NUEVA_YORK).z - 5);
        }
      }
    }
  });

  it('muerden a quien está en su suelo, pero no a quien salta por encima; la misma semilla, las mismas', () => {
    expect(generarRatas(7, t)).toEqual(ratas);
    const r = ratas[RATAS.enLaAvenida]!; // la primera de la primera terraza
    const p = posicionRata(r, 3);
    expect(muerdeRata(ratas, 3, p.x + 0.3, r.y, p.z)).toBe(true);
    expect(muerdeRata(ratas, 3, p.x + 0.3, r.y + 1.2, p.z)).toBe(false);
    expect(muerdeRata(ratas, 3, p.x + 5, r.y, p.z)).toBe(false);
    expect(rataCerca(ratas, 3, p.x + 3, r.y, p.z, 5)).toBe(true);
    // Y en la partida: un mordisco, −10, y un rato sin golpes.
    const partida = crearPartida();
    partida.tiempo = 3; // (pasoPartida suma el paso, que aquí es 0)
    const jugadas = pasoPartida(partida, { x: p.x, y: r.y, z: p.z, aterrizaje: 0 }, { fragmentos: [], murcielagos: [], ratas }, 0);
    expect(jugadas).toContainEqual({ tipo: 'golpe', danio: 10, animal: 'rata' });
    expect(partida.vida).toBe(90);
  });
});

describe('lo de la avenida choca (decisión 083)', () => {
  const t = generarEmpire(1);
  const suelo = (x: number, z: number, techo: number) => alturaSueloNuevaYork(t, x, z, techo);
  /** Anda (o salta y anda) desde (x, z) del marco de Nueva York hacia el giro de cámara dado; devuelve dónde acaba, en el marco. */
  function andar(x: number, z: number, giroCamara: number, pasos: number, saltar = false, pararEn = Infinity) {
    const p = aMundoNuevaYork(x, z);
    const e = crearEscalador(p.x, SUELO_NUEVA_YORK, p.z);
    const o: Ordenes = { moverX: 0, moverY: 1, saltar: false, giroCamara };
    for (let i = 0; i < pasos; i++) pasoEscalador(e, { ...o, moverY: i < pararEn ? 1 : 0, saltar: saltar && i === 20 }, suelo, PASO, limiteNuevaYork);
    const c = aMundoNuevaYork(0, 0);
    return { x: e.x - c.x, y: e.y - SUELO_NUEVA_YORK, z: e.z - c.z, enSuelo: e.enSuelo };
  }
  // Adelante es −(sen g, cos g): con g = π, hacia +z (el norte); con g = −π/2, hacia +x.
  const NORTE = Math.PI;
  const ESTE = -Math.PI / 2;

  it('un taxi aparcado no se atraviesa: se para delante', () => {
    const [x, z] = TAXIS_NUEVA_YORK[0]!;
    const fin = andar(x, z - 5, NORTE, 120);
    expect(fin.z).toBeLessThan(z - 0.95);
    expect(fin.z).toBeGreaterThan(z - 0.95 - 0.5);
  });

  it('pero de un salto se sube encima (y se queda de pie en el techo)', () => {
    const [x, z] = TAXIS_NUEVA_YORK[0]!;
    const fin = andar(x, z - 2.5, NORTE, 150, true, 45);
    expect(fin.enSuelo).toBe(true);
    expect(fin.y).toBeCloseTo(1.85);
  });

  it('las farolas tampoco se atraviesan', () => {
    const [x, z] = FAROLAS_NUEVA_YORK[3]!;
    const fin = andar(x - 4, z, ESTE, 120);
    expect(fin.x).toBeLessThan(x);
  });

  it('ni el toro de Wall Street: llegando de frente a su costado, se para a su lado', () => {
    const T = TORO_NUEVA_YORK;
    // Su costado mira hacia (sen g, cos g) en el marco (su largo va a lo largo de (cos g, −sen g)).
    const nx = Math.sin(T.giro);
    const nz = Math.cos(T.giro);
    const fin = andar(T.x + nx * 7, T.z + nz * 7, Math.atan2(nx, nz), 150);
    const distancia = (fin.x - T.x) * nx + (fin.z - T.z) * nz;
    expect(distancia).toBeGreaterThan(1.3);
    expect(distancia).toBeLessThan(2.2);
  });

  // Gabi (4-dic): «solo la parte de detrás me puedo subir; la delantera la atravieso» (decisión 089).
  const T = TORO_NUEVA_YORK;
  /** Del marco del toro (sin escalar) al de Nueva York. */
  const delToro = (x: number) => ({ x: T.x + x * T.escala * Math.cos(T.giro), z: T.z - x * T.escala * Math.sin(T.giro) });
  const lomo = (x: number) => (seccionToro(x)!.y + seccionToro(x)!.alto) * T.escala + PEANA_TORO.alto;

  it('el toro se pisa entero, de la grupa a la cabeza, a la altura a la que se dibuja', () => {
    for (const x of [-2.4, -1.5, -0.2, 0.75, 1.55, 2.15]) {
      const p = delToro(x);
      const arriba = alturaSueloNuevaYorkLocal(t, p.x, p.z, SUELO_NUEVA_YORK + 10) - SUELO_NUEVA_YORK;
      expect(arriba, `x = ${x}`).toBeGreaterThanOrEqual(lomo(x) - 1e-6);
      expect(arriba, `x = ${x}`).toBeLessThan(lomo(x) + 0.4);
    }
    const cabeza = delToro((CABEZA_TORO.x0 + CABEZA_TORO.x1) / 2);
    expect(alturaSueloNuevaYorkLocal(t, cabeza.x, cabeza.z, SUELO_NUEVA_YORK + 10) - SUELO_NUEVA_YORK).toBeCloseTo(CABEZA_TORO.alto * T.escala + PEANA_TORO.alto, 6);
  });

  it('subido a la grupa, andando hacia la cabeza se llega a lo alto del lomo (la parte de delante no se atraviesa)', () => {
    const c = delToro(-2.2);
    const m = aMundoNuevaYork(c.x, c.z);
    const e = crearEscalador(m.x, suelo(m.x, m.z, SUELO_NUEVA_YORK + 10), m.z);
    e.enSuelo = true;
    expect(e.y - SUELO_NUEVA_YORK).toBeCloseTo(lomo(-2.15), 1);
    // Hacia la cabeza (+x del toro): adelante es −(sen g, cos g).
    const giroCamara = Math.atan2(-Math.cos(T.giro), Math.sin(T.giro));
    let masAlto = 0;
    for (let i = 0; i < 40; i++) {
      pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara }, suelo, PASO, limiteNuevaYork);
      expect(e.enSuelo, `paso ${i}`).toBe(true);
      masAlto = Math.max(masAlto, e.y - SUELO_NUEVA_YORK);
    }
    expect(masAlto).toBeGreaterThan(lomo(0.75) - 0.01);
  });
});
