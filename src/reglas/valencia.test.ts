import { describe, expect, it } from 'vitest';
import * as valencia from './valencia.ts';
import { generarLadera, limiteMundo, RADIO_MUNDO } from './ladera.ts';
import {
  AVIONETA_VALENCIA,
  BORDILLO,
  BORDES_VALENCIA,
  CENTRO_VALENCIA,
  COLUMNAS_ESTACION,
  ESTACION,
  ESTANQUES,
  HEMISFERIC,
  MUSEU,
  PALAU,
  PALMERAS_VALENCIA,
  PIE_PALAU,
  PISTA_VALENCIA,
  SENYERA,
  SUELO_VALENCIA,
  UMBRACLE,
  aLocalValencia,
  aMundoValencia,
  alturaSueloValencia,
  enEstacion,
  enValencia,
  fueraDeElipse,
  fueraDeRectangulo,
  libreEnValencia,
  limiteValencia,
  llegadaValencia,
} from './valencia.ts';

import { CIMA_PALAU, Z_MIRADOR, generarPalau } from './palau.ts';
import { crearEscalador, pasoEscalador } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { CONFIG } from '../config.ts';

const mundo = (x: number, z: number) => aMundoValencia(x, z);

describe('Valencia', () => {
  it('está lejos de la montaña (no se ven) y no se pisa la una desde la otra', () => {
    expect(Math.hypot(CENTRO_VALENCIA.x, CENTRO_VALENCIA.z)).toBeGreaterThan(RADIO_MUNDO * 10);
    expect(enValencia(0, 0)).toBe(false);
    expect(enValencia(CENTRO_VALENCIA.x, CENTRO_VALENCIA.z)).toBe(true);
    expect(alturaSueloValencia(0, 0, 1000)).toBe(-Infinity);
  });

  it('el suelo es plano, a la altura de la cima (el contador no salta)', () => {
    const p = mundo(-200, 30);
    expect(alturaSueloValencia(p.x, p.z, SUELO_VALENCIA + 5)).toBe(SUELO_VALENCIA);
    expect(alturaSueloValencia(p.x, p.z, SUELO_VALENCIA - 0.1)).toBe(-Infinity);
    expect(SUELO_VALENCIA).toBe(660);
  });

  it('el marco va y vuelve', () => {
    const p = aMundoValencia(12, -7);
    expect(aLocalValencia(p.x, p.z)).toEqual({ x: 12, z: -7 });
  });

  it('no se entra en los estanques, el Museu, la avioneta ni el Palau', () => {
    const centros = [
      ...ESTANQUES.map((r) => ({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 })),
      { x: (MUSEU.x0 + MUSEU.x1) / 2, z: (MUSEU.z0 + MUSEU.z1) / 2 },
      { x: (AVIONETA_VALENCIA.x0 + AVIONETA_VALENCIA.x1) / 2, z: 0 },
      { x: PALAU.x, z: PALAU.z },
      { x: PALAU.x - PALAU.casco.rx + 2, z: 0 },
      { x: PALAU.x, z: PALAU.cascaras.rz - 2 },
    ];
    for (const c of centros) {
      const p = mundo(c.x, c.z);
      expect(libreEnValencia(p.x, p.z)).toBe(false);
      // Y el límite le saca a un sitio libre (del agua, poco a poco: arrastra hasta la orilla, decisión 134).
      const enElAgua = ESTANQUES.some((r) => c.x > r.x0 && c.x < r.x1 && c.z > r.z0 && c.z < r.z1);
      for (let i = 0; i < (enElAgua ? 300 : 1); i++) limiteValencia(p, SUELO_VALENCIA);
      expect(libreEnValencia(p.x, p.z)).toBe(true);
    }
  });

  it('delante de las cáscaras (abiertas) se puede pasar junto al casco; detrás, no', () => {
    const z = PALAU.casco.rz + 6; // fuera del casco, dentro de la elipse de las cáscaras
    const delante = mundo(PALAU.cascaras.desde - 8, z);
    expect(libreEnValencia(delante.x, delante.z)).toBe(true);
    const detras = mundo(PALAU.x, z);
    expect(libreEnValencia(detras.x, detras.z)).toBe(false);
  });

  it('del jardín no se sale', () => {
    const p = mundo(BORDES_VALENCIA.x0 - 30, 0);
    const n = limiteValencia(p, SUELO_VALENCIA);
    expect(n).toEqual({ nx: -1, nz: 0 });
    expect(aLocalValencia(p.x, p.z).x).toBeCloseTo(BORDES_VALENCIA.x0, 6);
  });

  it('la normal del choque apunta hacia el obstáculo (para quitar esa velocidad)', () => {
    // Entrando en el estanque de la derecha desde el paseo (z pequeña): el obstáculo queda hacia +z.
    const r = ESTANQUES[1]!;
    const p = { x: (r.x0 + r.x1) / 2, z: r.z0 + 0.1 };
    expect(fueraDeRectangulo(p, r)).toEqual({ nx: 0, nz: 1 });
    // Contra el frente del Palau (desde −X): hacia +X.
    const q = { x: PALAU.x - PALAU.casco.rx, z: 0 };
    const n = fueraDeElipse(q, { x: PALAU.x, z: PALAU.z, ...PALAU.casco })!;
    expect(n.nx).toBeCloseTo(1, 6);
    expect(q.x).toBeLessThan(PALAU.x - PALAU.casco.rx);
  });

  it('de la avioneta al pie del Palau se va andando en línea recta por el paseo', () => {
    const s = llegadaValencia();
    const desde = aLocalValencia(s.x, s.z);
    const hasta = PIE_PALAU;
    for (let i = 0; i <= 200; i++) {
      const t = i / 200;
      const p = mundo(desde.x + (hasta.x - desde.x) * t, desde.z + (hasta.z - desde.z) * t);
      expect(libreEnValencia(p.x, p.z), `bloqueado en t=${t}`).toBe(true);
    }
    // Un paseo corto: menos de 120 m.
    expect(Math.hypot(hasta.x - desde.x, hasta.z - desde.z)).toBeLessThan(120);
  });

  it('las cosas están en su sitio: la pista libre, el Hemisfèric en su estanque y la senyera en la plaza', () => {
    // La pista no pasa por ningún obstáculo antes de donde se para la avioneta.
    for (let x = PISTA_VALENCIA.desde; x < AVIONETA_VALENCIA.x0 - 1; x += 2) {
      for (const z of [-PISTA_VALENCIA.ancho / 2, 0, PISTA_VALENCIA.ancho / 2]) {
        const p = mundo(x, z);
        expect(libreEnValencia(p.x, p.z), `pista bloqueada en x=${x}`).toBe(true);
      }
    }
    const e = ESTANQUES[0]!;
    expect(HEMISFERIC.x - HEMISFERIC.largo / 2).toBeGreaterThan(e.x0);
    expect(HEMISFERIC.x + HEMISFERIC.largo / 2).toBeLessThan(e.x1);
    expect(HEMISFERIC.z - HEMISFERIC.ancho / 2).toBeGreaterThan(e.z0);
    expect(HEMISFERIC.z + HEMISFERIC.ancho / 2).toBeLessThan(e.z1);
    // La senyera, en la plaza libre: su mástil choca (decisión 083), pero a un metro ya no hay nada.
    const s = mundo(SENYERA.x, SENYERA.z);
    expect(libreEnValencia(s.x, s.z)).toBe(false);
    const cerca = mundo(SENYERA.x + 1, SENYERA.z);
    expect(libreEnValencia(cerca.x, cerca.z)).toBe(true);
  });

  it('el límite de la montaña no lo estorba: Valencia tiene el suyo', () => {
    // (main.ts usa limiteValencia en Valencia y limiteMundo en la montaña.)
    const l = generarLadera(1);
    const p = mundo(-140, 30);
    const antes = { ...p };
    limiteMundo(l)(p, SUELO_VALENCIA);
    expect(p).not.toEqual(antes); // la montaña lo devolvería a su explanada
    const q = { ...antes };
    expect(limiteValencia(q, SUELO_VALENCIA)).toBeNull();
    expect(q).toEqual(antes);
  });
});

describe('la estación y el paracaídas (decisión 046)', () => {
  it('el andén se pisa a 1 m (desde arriba) y el tren, el edificio y las columnas no se atraviesan', () => {
    const a = ESTACION.anden;
    const m = mundo((a.x0 + a.x1) / 2 + 5, (a.z0 + a.z1) / 2);
    expect(alturaSueloValencia(m.x, m.z, SUELO_VALENCIA + 2)).toBe(SUELO_VALENCIA + ESTACION.altoAnden);
    expect(alturaSueloValencia(m.x, m.z, SUELO_VALENCIA + 0.5)).toBe(SUELO_VALENCIA);
    for (const r of [ESTACION.tren, ESTACION.edificio]) {
      const c = mundo((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2);
      expect(libreEnValencia(c.x, c.z)).toBe(false);
    }
    const col = mundo(COLUMNAS_ESTACION[0]!.x, COLUMNAS_ESTACION[0]!.z);
    expect(libreEnValencia(col.x, col.z)).toBe(false);
    // La diana, libre y dentro de lo que se puede andar.
    const d = mundo(ESTACION.diana.x, ESTACION.diana.z);
    expect(libreEnValencia(d.x, d.z)).toBe(true);
    expect(enEstacion(ESTACION.diana.x, ESTACION.diana.z)).toBe(true);
  });

  it('planeando se pasa por encima de lo que no se atraviesa (el tren choca abajo, no a 50 m)', () => {
    const c = mundo((ESTACION.tren.x0 + ESTACION.tren.x1) / 2, (ESTACION.tren.z0 + ESTACION.tren.z1) / 2);
    expect(limiteValencia({ ...c }, SUELO_VALENCIA + 1)).not.toBeNull();
    expect(limiteValencia({ ...c }, SUELO_VALENCIA + 50)).toBeNull();
    const e = mundo((ESTANQUES[0]!.x0 + ESTANQUES[0]!.x1) / 2, (ESTANQUES[0]!.z0 + ESTANQUES[0]!.z1) / 2);
    expect(limiteValencia({ ...e }, SUELO_VALENCIA + 100)).toBeNull();
  });

  it('del mirador se llega planeando a la diana de la estación, sin daño', () => {
    for (const semilla of [1, 2, 42, 777]) {
      const palau = generarPalau(semilla);
      const suelo = (x: number, z: number, techo: number) => alturaSueloValencia(x, z, techo, palau);
      // En el borde abierto del mirador (el de la subida), con el paracaídas puesto.
      const p = mundo(PALAU.x, -Z_MIRADOR + 0.5);
      const e = crearEscalador(p.x, CIMA_PALAU, p.z);
      e.paracaidas = 'puesto';
      const diana = mundo(ESTACION.diana.x, ESTACION.diana.z);
      let abierto = false;
      let aterrizaje = 0;
      for (let t = 0; t < 200; t += PASO) {
        // Guía hacia la diana: adelante es (−sin giro, −cos giro).
        const giroCamara = Math.atan2(-(diana.x - e.x), -(diana.z - e.z));
        const cerca = Math.hypot(diana.x - e.x, diana.z - e.z) < 3;
        const s = pasoEscalador(e, { moverX: 0, moverY: cerca ? 0 : 1, saltar: false, giroCamara }, suelo, PASO, limiteValencia);
        abierto ||= !!s.paracaidas;
        aterrizaje = Math.max(aterrizaje, s.aterrizaje);
        // Si cae en una terraza de la subida, sigue andando hacia fuera y se vuelve a abrir.
        if (e.enSuelo && e.y < SUELO_VALENCIA + 0.5) break;
      }
      expect(abierto, `semilla ${semilla}`).toBe(true);
      expect(e.enSuelo).toBe(true);
      expect(e.y).toBe(SUELO_VALENCIA);
      expect(Math.hypot(diana.x - e.x, diana.z - e.z), `semilla ${semilla}`).toBeLessThan(ESTACION.diana.radio);
      expect(aterrizaje).toBeLessThan(2);
    }
  });

  it('planeando no se pasa de la velocidad que valida el ranking (< 14 m/s)', () => {
    expect(Math.hypot(CONFIG.escalador.paracaidasVelocidad, CONFIG.escalador.paracaidasCaida)).toBeLessThan(14);
  });
});

describe('lo de Valencia no se atraviesa (decisiones 082 y 083)', () => {
  const p = generarPalau(1);
  const suelo = (x: number, z: number, techo: number) => alturaSueloValencia(x, z, techo, p);
  /** Anda desde (x, z) del marco de Valencia con ese giro de cámara; devuelve dónde acaba, en el marco. */
  function andar(x: number, z: number, giroCamara: number, pasos: number) {
    const m = aMundoValencia(x, z);
    const e = crearEscalador(m.x, SUELO_VALENCIA, m.z);
    for (let i = 0; i < pasos; i++) pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara }, suelo, PASO, limiteValencia);
    return { ...aLocalValencia(e.x, e.z), y: e.y - SUELO_VALENCIA };
  }
  const NORTE = Math.PI;
  const SUR = 0;
  const ESTE = -Math.PI / 2;

  it('el andén del tren: andando se queda delante, al pie', () => {
    const A = ESTACION.anden;
    const x = (A.x0 + A.x1) / 2;
    const fin = andar(x, A.z1 + 5, SUR, 150);
    expect(fin.z).toBeGreaterThan(A.z1);
    expect(fin.y).toBe(0);
  });

  it('el zócalo del Palau (la acera de alrededor): andando se queda al pie', () => {
    const fin = andar(PIE_PALAU.x - 8, 0, ESTE, 200);
    expect(fin.y).toBe(0);
    expect(fin.x).toBeLessThan(PIE_PALAU.x + 1.5);
  });

  it('las palmeras, las patas del Umbracle y el mástil de la senyera no se atraviesan', () => {
    const [px, pz] = PALMERAS_VALENCIA[0]!;
    expect(andar(px - 4, pz, ESTE, 120).x).toBeLessThan(px);
    const ux = UMBRACLE.desde + 5 * UMBRACLE.separacion;
    const uz = UMBRACLE.z + UMBRACLE.radio;
    expect(andar(ux - 4, uz, ESTE, 120).x).toBeLessThan(ux);
    expect(andar(SENYERA.x, SENYERA.z - 4, NORTE, 120).z).toBeLessThan(SENYERA.z);
  });
});

describe('el bordillo de los estanques (decisión 083)', () => {
  const p = generarPalau(1);
  const suelo = (x: number, z: number, techo: number) => alturaSueloValencia(x, z, techo, p);
  const OESTE = Math.PI / 2; // adelante = −(sen g, cos g): hacia −x
  const e = ESTANQUES[0]!;
  const z = (e.z0 + e.z1) / 2;
  function andar(saltoEn: number, pararEn: number) {
    const m = aMundoValencia(e.x1 + 4, z);
    const c = crearEscalador(m.x, SUELO_VALENCIA, m.z);
    for (let i = 0; i < 200; i++) pasoEscalador(c, { moverX: 0, moverY: i < pararEn ? 1 : 0, saltar: i === saltoEn, giroCamara: OESTE }, suelo, PASO, limiteValencia);
    return { ...aLocalValencia(c.x, c.z), y: c.y - SUELO_VALENCIA, enSuelo: c.enSuelo };
  }

  it('andando, se para delante del bordillo (no se mete medio cuerpo dentro)', () => {
    const fin = andar(-1, 200);
    // El centro, a un radio del bordillo: el cuerpo entero fuera.
    expect(fin.x).toBeGreaterThan(e.x1 + BORDILLO.ancho / 2 + 0.3);
    expect(fin.y).toBe(0);
  });

  it('de un salto se sube al bordillo y se queda de pie encima, sin caer al agua', () => {
    const fin = andar(30, 200);
    expect(fin.enSuelo).toBe(true);
    expect(fin.y).toBeCloseTo(BORDILLO.alto);
    expect(fin.x).toBeGreaterThan(e.x1 - BORDILLO.ancho / 2);
  });
});

// Gabi (4-dic): «con el paracaídas, al girar, la cámara se mete dentro del edificio» (decisión 091).
describe('la cámara no se mete en el Palau', () => {
  const { acortarValencia, aMundoValencia, SUELO_VALENCIA, PALAU } = valencia;
  const punto = (x: number, h: number, z: number) => ({ ...aMundoValencia(x, z), y: SUELO_VALENCIA + h }) as { x: number; y: number; z: number };
  it('si la cámara quedaría dentro, se para antes de la piel', () => {
    const t = acortarValencia(punto(PALAU.x - 260, 60, 0), punto(PALAU.x - 150, 60, 0));
    expect(t).toBeGreaterThan(0.2);
    expect(t).toBeLessThan(1);
  });
  it('fuera, o pegado a la cáscara mirando hacia fuera, no se acerca', () => {
    expect(acortarValencia(punto(PALAU.x - 300, 60, 0), punto(PALAU.x - 280, 60, 0))).toBe(1);
    expect(acortarValencia(punto(PALAU.x, 400, 0), punto(PALAU.x, 410, 10))).toBe(1);
    // Desde casi dentro (subiendo por la fachada), hacia fuera: entera.
    expect(acortarValencia(punto(PALAU.x - 210, 30, 0), punto(PALAU.x - 230, 35, 0))).toBe(1);
  });
});
