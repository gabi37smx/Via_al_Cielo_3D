import { describe, expect, it } from 'vitest';
import { crearEscalador, pasoEscalador, type Escalador, type Ordenes } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { lugarEn } from './madrid.ts';
import { crearMundo } from './mundo.ts';
import { ALTURA_PASARELA, CIMA_PUERTA, PORTAL } from './puerta.ts';
import {
  ARBOLES_RIO,
  ARCOS_LAPA,
  CARROZA,
  CASAS_RIO,
  CIMA_RIO,
  CORCOVADO,
  CRISTO,
  MIRADORES_RIO,
  OBSTACULOS_RIO,
  PALMERAS_RIO,
  PARADAS_RIO,
  PILARES_LAPA,
  PORTAL_SIDNEY,
  SUELO_RIO,
  TERRAZA_RIO,
  TRENCITO,
  aLocalRio,
  aMundoRio,
  alturaRampaSidney,
  alturaSueloRio,
  alturaSueloRioLocal,
  caraCorcovado,
  fueraDeRedondeado,
  generarCorcovado,
  generarFragmentosCorcovado,
  limiteRio,
  limiteRioLocal,
  llegadaPortalRio,
  medioLadoCorcovado,
  medioLlanoCorcovado,
  puntoEnParada,
  zCaraSalienteCorcovado,
} from './rio.ts';
import { CIMA_TOKIO } from './tokio.ts';

const SEMILLAS = [1, 7, 42, 777, 2026];
const paradas = [SUELO_RIO, ...PARADAS_RIO];

describe('Río y la subida del Corcovado (decisión 130)', () => {
  it('Río empieza donde acaba Tokio (1860 m) y es otro sitio del mundo', () => {
    expect(SUELO_RIO).toBe(CIMA_TOKIO);
    expect(CIMA_RIO - SUELO_RIO).toBe(150);
    expect(lugarEn(aMundoRio(0, 0).x, aMundoRio(0, 0).z)).toBe('rio');
  });

  it('la montaña se estrecha al subir, y sus esquinas son redondas', () => {
    expect(medioLadoCorcovado(0)).toBe(CORCOVADO.abajo);
    expect(medioLadoCorcovado(150)).toBe(CORCOVADO.arriba);
    const w = medioLadoCorcovado(0);
    // En medio de una cara se para en la cara; por la esquina se pasa más cerca que si fuera cuadrada.
    const p = { x: 0, z: -w + 1 };
    expect(fueraDeRedondeado(p, w, w * CORCOVADO.redondo, 0)).not.toBeNull();
    expect(p.z).toBeCloseTo(-w, 9);
    expect(fueraDeRedondeado({ x: w - 2, z: -w + 2 }, w, w * CORCOVADO.redondo, 0)).toBeNull();
    const q = { x: w - 8, z: -w + 8 };
    const n = fueraDeRedondeado(q, w, w * CORCOVADO.redondo, 0)!;
    expect(Math.hypot(n.nx, n.nz)).toBeCloseTo(1, 9);
    expect(fueraDeRedondeado({ x: q.x + 1e-6, z: q.z - 1e-6 }, w, w * CORCOVADO.redondo, 0)).toBeNull(); // ya fuera
  });

  it('va del paseo (1860 m) a la terraza (2010 m) en cuatro trozos, con saltos que se pueden dar y por lo llano de la cara', () => {
    for (const semilla of SEMILLAS) {
      const t = generarCorcovado(semilla);
      expect(t.base).toBe(SUELO_RIO);
      expect(t.rellano).toBe(CIMA_RIO);
      for (const s of t.salientes) expect(Math.abs(s.u) + s.ancho / 2).toBeLessThanOrEqual(medioLlanoCorcovado(s.y - SUELO_RIO));
      for (let k = 0; k < paradas.length - 1; k++) {
        const deEste = t.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
        expect(deEste.length, `trozo ${k}`).toBeGreaterThan(9);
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

  it('se pisan los salientes, los miradores y la terraza; desde abajo se atraviesan', () => {
    const t = generarCorcovado(7);
    const s = t.salientes[10]!;
    expect(alturaSueloRioLocal(t, s.u, zCaraSalienteCorcovado(s) - s.fondo / 2, s.y + 0.01)).toBeCloseTo(s.y, 9);
    for (const y of PARADAS_RIO) {
      const z = puntoEnParada(y);
      expect(alturaSueloRioLocal(t, -9, z, y + 0.01)).toBeCloseTo(y, 9);
      expect(alturaSueloRioLocal(t, -9, z, y - 0.5)).toBeLessThan(y);
    }
  });

  it('desde el último saliente de cada trozo se sube a su mirador de un salto (y a la terraza, arriba)', () => {
    const m = crearMundo(1);
    for (let k = 0; k < paradas.length - 1; k++) {
      const deEste = m.corcovado.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
      const s = deEste[deEste.length - 1]!;
      const w = aMundoRio(s.u, zCaraSalienteCorcovado(s) - s.fondo + 0.4);
      const esc: Escalador = crearEscalador(w.x, s.y, w.z);
      esc.enSuelo = true;
      const o: Ordenes = { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI };
      pasoEscalador(esc, { ...o, saltar: true }, m.suelo, PASO, limiteRio);
      let doble = false;
      for (let i = 0; i < 300 && !(esc.enSuelo && esc.y >= paradas[k + 1]! - 1e-6); i++) {
        const saltar = !doble && esc.vy < 0;
        if (saltar) doble = true;
        pasoEscalador(esc, { ...o, saltar }, m.suelo, PASO, limiteRio);
      }
      expect(esc.y, `trozo ${k}`).toBeGreaterThanOrEqual(paradas[k + 1]! - 1e-6);
    }
  });

  it('no se atraviesan la montaña ni el Cristo; los miradores y la terraza tienen balaustrada, menos por la subida', () => {
    expect(limiteRioLocal({ x: 0, z: -39 }, SUELO_RIO)).not.toBeNull();
    // A 140 m, delante de donde estaría la roca de abajo: libre (la montaña se ha estrechado).
    expect(limiteRioLocal({ x: 0, z: -39 }, SUELO_RIO + 140)).toBeNull();
    const P = CRISTO.pedestal;
    expect(limiteRioLocal({ x: CRISTO.x, z: CRISTO.z - P.medio + 0.5 }, CIMA_RIO)).not.toBeNull();
    // Encima del pedestal ya solo para el cuerpo, más fino.
    expect(limiteRioLocal({ x: CRISTO.x, z: CRISTO.z - P.medio + 0.5 }, CIMA_RIO + P.alto + 0.1)).toBeNull();
    expect(limiteRioLocal({ x: CRISTO.x, z: CRISTO.z }, CIMA_RIO + P.alto + 0.1)).not.toBeNull();
    const C = TERRAZA_RIO;
    expect(limiteRioLocal({ x: C.x0 + 0.1, z: -12 }, CIMA_RIO)).not.toBeNull();
    expect(limiteRioLocal({ x: -14, z: C.z1 - 0.1 }, CIMA_RIO)).not.toBeNull();
    expect(limiteRioLocal({ x: -6, z: C.z0 + 0.2 }, CIMA_RIO)).toBeNull();
    for (const m of MIRADORES_RIO) {
      expect(limiteRioLocal({ x: m.rect.x1 - 0.1, z: (m.rect.z0 + m.rect.z1) / 2 }, m.y)).not.toBeNull();
      expect(limiteRioLocal({ x: 4, z: m.rect.z0 + 0.2 }, m.y)).toBeNull();
    }
  });

  it('a los pies del Cristo, el Portal hacia Sídney: el de Madrid 1050 m más alto, dentro de la terraza y sin tocar el pedestal', () => {
    const pie = PORTAL_SIDNEY.z - PORTAL.grueso / 2 - PORTAL.rampa.largo + 0.1;
    expect(alturaRampaSidney(PORTAL_SIDNEY.x, pie)).toBeCloseTo(CIMA_RIO, 1);
    expect(alturaRampaSidney(PORTAL_SIDNEY.x, PORTAL_SIDNEY.z)).toBeCloseTo(ALTURA_PASARELA + CIMA_RIO - CIMA_PUERTA, 9);
    expect(pie).toBeGreaterThan(TERRAZA_RIO.z0);
    expect(PORTAL_SIDNEY.z + PORTAL.grueso / 2 + PORTAL.pasarela.detras).toBeLessThan(TERRAZA_RIO.z1);
    expect(PORTAL_SIDNEY.x + PORTAL.radio + PORTAL.aro).toBeLessThan(TERRAZA_RIO.x1);
    expect(PORTAL_SIDNEY.x - PORTAL.radio - PORTAL.aro).toBeGreaterThan(CRISTO.x + CRISTO.pedestal.medio);
  });

  it('se llega por el Portal del paseo, de pie y mirando a la montaña; y se anda todo recto hasta ella, por debajo de los Arcos', () => {
    const l = llegadaPortalRio();
    expect(l.y).toBe(SUELO_RIO);
    expect(l.z).toBeLessThan(ARCOS_LAPA.z - 20);
    const m = crearMundo(1);
    const w = aMundoRio(l.x, l.z);
    expect(m.suelo(w.x, w.z, l.y + 0.05)).toBeCloseTo(SUELO_RIO, 6);
    expect(m.limite({ ...w }, l.y)).toBeNull();
    const e = crearEscalador(w.x, l.y, w.z);
    e.enSuelo = true;
    for (let i = 0; i < 60 * 60; i++) pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI }, m.suelo, PASO, m.limite);
    expect(aLocalRio(e.x, e.z).z).toBeGreaterThan(caraCorcovado(SUELO_RIO).z - 1.5);
    expect(e.y).toBeCloseTo(SUELO_RIO, 6);
  });

  it('los tres fragmentos (110-112) flotan sobre la parte de fuera de un saliente, uno por tercio', () => {
    const t = generarCorcovado(7);
    const f = generarFragmentosCorcovado(7, t, 3);
    expect(f.map((x) => x.id)).toEqual([110, 111, 112]);
    for (let i = 0; i < 3; i++) {
      expect(f[i]!.y).toBeGreaterThan(SUELO_RIO + (150 * i) / 3);
      expect(f[i]!.y).toBeLessThan(SUELO_RIO + (150 * (i + 1)) / 3 + 2);
      expect(alturaSueloRioLocal(t, f[i]!.x, f[i]!.z, f[i]!.y)).toBeCloseTo(f[i]!.y - 1.2, 9);
    }
  });
});

describe('lo del paseo de Río choca (decisión 083)', () => {
  const t = generarCorcovado(1);
  const suelo = (x: number, z: number, techo: number) => alturaSueloRio(t, x, z, techo);
  function andar(x: number, z: number, giroCamara: number, pasos: number) {
    const p = aMundoRio(x, z);
    const e = crearEscalador(p.x, SUELO_RIO, p.z);
    for (let i = 0; i < pasos; i++) pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara }, suelo, PASO, limiteRio);
    return aLocalRio(e.x, e.z);
  }
  const OESTE = -Math.PI / 2; // hacia +x
  const NORTE = Math.PI;

  it('las palmeras, los árboles, las casas, la carroza y el trencito no se atraviesan', () => {
    for (const [x, z] of [PALMERAS_RIO[1]!, ARBOLES_RIO[0]!]) expect(andar(x - 4, z, OESTE, 120).x).toBeLessThan(x);
    expect(andar(3, (CASAS_RIO.hileras[0].z0 + CASAS_RIO.hileras[0].z1) / 2, OESTE, 250).x).toBeLessThan(CASAS_RIO.x0);
    expect(andar(CARROZA.x - 10, CARROZA.z, OESTE, 250).x).toBeLessThan(CARROZA.x - CARROZA.base.mx);
    expect(andar(TRENCITO.x, TRENCITO.z - 8, NORTE, 250).z).toBeLessThan(TRENCITO.z - TRENCITO.ancho / 2);
  });

  it('por los pilares de los Arcos no se pasa; por los ojos, sí', () => {
    const A = ARCOS_LAPA;
    expect(andar(PILARES_LAPA[1]!, A.z - 8, NORTE, 300).z).toBeLessThan(A.z - A.fondo);
    expect(andar(A.paso, A.z - 8, NORTE, 300).z).toBeGreaterThan(A.z + A.fondo);
  });

  it('nada de la plaza se pisa entre sí (ni un árbol dentro de una casa)', () => {
    for (const p of OBSTACULOS_RIO.postes)
      for (const c of OBSTACULOS_RIO.cajas) {
        const q = { x: p.x, z: p.z };
        expect(Math.abs(q.x - c.x) < c.mx + p.r && Math.abs(q.z - c.z) < c.mz + p.r, `(${p.x}, ${p.z})`).toBe(false);
      }
  });
});
