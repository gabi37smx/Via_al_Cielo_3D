import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config.ts';
import { crearEscalador, pasoEscalador, type Escalador, type Ordenes } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { RADIO_MUNDO } from './ladera.ts';
import {
  ARBOLES_MADRID,
  ALTO_PELDANO,
  acortarMadrid,
  BORDES_MADRID,
  CENTRO_MADRID,
  DESPLOME,
  ESTACION_MADRID,
  HUECO_ESCALERA,
  OBELISCO,
  OSO,
  SUELO_MADRID,
  TORRES,
  TREN_MADRID,
  aLocalMadrid,
  fueraDeTorres,
  aMundoMadrid,
  alturaSueloMadrid,
  enMadrid,
  limiteMadrid,
  llegadaMadrid,
  lugarEn,
  peldanoEn,
  plantaTorre,
} from './madrid.ts';
import { CIMA_PALAU } from './palau.ts';
import { tramoEnAltura } from './torre.ts';
import { CENTRO_VALENCIA } from './valencia.ts';

const QUIETO: Ordenes = { moverX: 0, moverY: 0, saltar: false, giroCamara: 0 };
/** Adelante es −(sen g, cos g): con g = π, hacia +z (el norte: la escalera y las torres). */
const AL_NORTE: Ordenes = { ...QUIETO, moverY: 1, giroCamara: Math.PI };
const AL_SUR: Ordenes = { ...QUIETO, moverY: 1, giroCamara: 0 };
const AL_OESTE: Ordenes = { ...QUIETO, moverY: 1, giroCamara: Math.PI / 2 };

const suelo = alturaSueloMadrid;
const mundo = aMundoMadrid;

/** Un escalador en (x, z) del marco de Madrid, de pie en el suelo que haya allí. */
function enPie(x: number, z: number, techo = SUELO_MADRID + 1): Escalador {
  const p = mundo(x, z);
  const y = suelo(p.x, p.z, techo);
  const e = crearEscalador(p.x, y, p.z);
  e.enSuelo = true;
  return e;
}

function andar(e: Escalador, o: Ordenes, pasos: number) {
  for (let i = 0; i < pasos; i++) pasoEscalador(e, o, suelo, PASO, limiteMadrid);
}

describe('Madrid (decisión 047)', () => {
  it('está lejos de la montaña y de Valencia; cada sitio sabe dónde está', () => {
    expect(Math.hypot(CENTRO_MADRID.x, CENTRO_MADRID.z)).toBeGreaterThan(RADIO_MUNDO * 10);
    expect(Math.hypot(CENTRO_MADRID.x - CENTRO_VALENCIA.x, CENTRO_MADRID.z - CENTRO_VALENCIA.z)).toBeGreaterThan(3000);
    expect(enMadrid(0, 0)).toBe(false);
    expect(lugarEn(CENTRO_MADRID.x, CENTRO_MADRID.z)).toBe('madrid');
    expect(lugarEn(CENTRO_VALENCIA.x, CENTRO_VALENCIA.z)).toBe('valencia');
    expect(lugarEn(0, 0)).toBe('montana');
    const l = aLocalMadrid(...(Object.values(mundo(12, -34)) as [number, number]));
    expect(l.x).toBeCloseTo(12);
    expect(l.z).toBeCloseTo(-34);
  });

  it('la plaza está a la altura de lo alto del Palau (el contador no salta) y el andén, algo más abajo', () => {
    expect(SUELO_MADRID).toBe(CIMA_PALAU);
    const p = mundo(60, -120);
    expect(suelo(p.x, p.z, SUELO_MADRID + 1)).toBe(SUELO_MADRID);
    expect(ESTACION_MADRID.alturaAnden).toBeLessThan(SUELO_MADRID);
    expect(ESTACION_MADRID.fondo).toBeLessThan(ESTACION_MADRID.alturaAnden);
    // Ya en el andén es el tramo de Madrid.
    expect(tramoEnAltura(ESTACION_MADRID.alturaAnden, 'madrid')).toBe(4);
  });

  it('al bajar del tren se está de pie en el andén, delante de la escalera, mirando hacia ella', () => {
    const s = llegadaMadrid();
    expect(suelo(s.x, s.z, s.y + 0.05)).toBe(ESTACION_MADRID.alturaAnden);
    expect(s.y).toBe(ESTACION_MADRID.alturaAnden);
    const l = aLocalMadrid(s.x, s.z);
    expect(l.x).toBeGreaterThan(HUECO_ESCALERA.x0);
    expect(l.x).toBeLessThan(HUECO_ESCALERA.x1);
    expect(s.orientacion).toBe(0); // hacia +z
    // No choca con nada (ni con el tren).
    const p = { x: s.x, z: s.z };
    expect(limiteMadrid(p, s.y)).toBeNull();
  });

  it('cada peldaño sube menos de lo que se sube andando, y el último llega a la plaza', () => {
    expect(ALTO_PELDANO).toBeLessThan(CONFIG.escalador.escalon);
    expect(peldanoEn(0, HUECO_ESCALERA.z0 + 0.01)).toBe(1);
    expect(peldanoEn(0, HUECO_ESCALERA.z1 - 0.01)).toBe(20);
    expect(peldanoEn(30, HUECO_ESCALERA.z0 + 1)).toBe(0);
    const p = mundo(0, HUECO_ESCALERA.z1 - 0.01);
    expect(suelo(p.x, p.z, SUELO_MADRID + 1)).toBeCloseTo(SUELO_MADRID, 9);
  });

  it('del andén a la plaza se sube andando por la escalera (sin saltar) y se sale delante de las torres', () => {
    for (const correrSolo of [false, true]) {
      const s = llegadaMadrid();
      const e = crearEscalador(s.x, s.y, s.z);
      andar(e, { ...AL_NORTE, correrSolo }, 360);
      expect(e.y).toBe(SUELO_MADRID);
      expect(aLocalMadrid(e.x, e.z).z).toBeGreaterThan(HUECO_ESCALERA.z1);
      expect(e.enSuelo).toBe(true);
    }
  });

  it('desde el andén no se sale por las paredes de la trinchera ni se atraviesa el tren', () => {
    // Hacia el norte, lejos de la escalera: la pared.
    const a = enPie(40, -196);
    andar(a, AL_NORTE, 120);
    expect(aLocalMadrid(a.x, a.z).z).toBeLessThanOrEqual(ESTACION_MADRID.trinchera.z1);
    expect(a.y).toBe(ESTACION_MADRID.alturaAnden);
    // Hacia el oeste, por el andén: la boca del túnel.
    const b = enPie(-60, -196);
    andar(b, AL_OESTE, 400);
    expect(aLocalMadrid(b.x, b.z).x).toBeGreaterThanOrEqual(ESTACION_MADRID.trinchera.x0);
    // Hacia el sur: el tren parado.
    const c = enPie(ESTACION_MADRID.xParada, -196);
    andar(c, AL_SUR, 120);
    expect(aLocalMadrid(c.x, c.z).z).toBeGreaterThanOrEqual(TREN_MADRID.z1);
  });

  it('la barandilla del borde de la trinchera para al que anda; saltándola se baja (8 m: sin daño)', () => {
    const a = enPie(40, -186);
    andar(a, AL_SUR, 120);
    expect(a.y).toBe(SUELO_MADRID);
    expect(aLocalMadrid(a.x, a.z).z).toBeGreaterThan(ESTACION_MADRID.trinchera.z1);
    // Con un salto, por encima.
    const b = enPie(40, -189);
    pasoEscalador(b, { ...AL_SUR, saltar: true }, suelo, PASO, limiteMadrid);
    let caida = 0;
    for (let i = 0; i < 240; i++) caida = Math.max(caida, pasoEscalador(b, AL_SUR, suelo, PASO, limiteMadrid).aterrizaje);
    expect(b.y).toBe(ESTACION_MADRID.alturaAnden);
    expect(caida).toBeLessThan(90);
  });

  it('desde la plaza se baja por la escalera andando (la entrada, por el norte, está abierta)', () => {
    const e = enPie(0, HUECO_ESCALERA.z1 + 4);
    andar(e, AL_SUR, 300);
    expect(e.y).toBe(ESTACION_MADRID.alturaAnden);
  });

  it('en el andén la cámara no se mete en el tren ni detrás de la pared; en la plaza, no se acorta', () => {
    const s = llegadaMadrid();
    const mira = { x: s.x, y: s.y + 1.2, z: s.z };
    // Detrás (al sur), algo desde arriba: el tren está en medio.
    const detras = { x: s.x, y: s.y + 3.4, z: s.z - 6.6 };
    const t = acortarMadrid(mira, detras);
    expect(t).toBeGreaterThan(0.2);
    expect(t).toBeLessThan(1);
    const zCamara = aLocalMadrid(0, mira.z + (detras.z - mira.z) * t).z;
    expect(zCamara).toBeGreaterThanOrEqual(TREN_MADRID.z1);
    // Delante (al norte, lejos de la escalera): la pared.
    const p = mundo(40, -193);
    const t2 = acortarMadrid({ x: p.x, y: s.y + 1.2, z: p.z }, { x: p.x, y: s.y + 3, z: p.z + 7 });
    expect(aLocalMadrid(0, p.z + 7 * t2).z).toBeLessThanOrEqual(ESTACION_MADRID.trinchera.z1);
    // En la plaza, libre.
    const q = mundo(0, -120);
    expect(acortarMadrid({ x: q.x, y: SUELO_MADRID + 1.2, z: q.z }, { x: q.x, y: SUELO_MADRID + 2, z: q.z - 7 })).toBe(1);
  });

  it('las dos torres se inclinan 15° la una hacia la otra: arriba quedan mucho más cerca', () => {
    const izq0 = plantaTorre(-1, 0);
    const der0 = plantaTorre(1, 0);
    const izqA = plantaTorre(-1, TORRES.alto);
    const derA = plantaTorre(1, TORRES.alto);
    expect(der0.x0 - izq0.x1).toBeCloseTo(TORRES.separacion);
    expect(izqA.x0 - izq0.x0).toBeCloseTo(TORRES.alto * DESPLOME);
    expect(derA.x0 - der0.x0).toBeCloseTo(-TORRES.alto * DESPLOME);
    const arriba = derA.x0 - izqA.x1;
    expect(arriba).toBeGreaterThan(20);
    expect(arriba).toBeLessThan(45);
    expect(izq0.x1 - izq0.x0).toBe(TORRES.ancho);
  });

  it('por el lado en que la torre se echa encima, la cabeza no se mete en ella (decisión 125)', () => {
    // La cara de dentro de la torre izquierda: a la altura de la cabeza sobresale DESPLOME · alto (~40 cm) más
    // que a la de los pies. Antes chocaba solo la planta de los pies: la cabeza se metía en la pared.
    for (const h of [0, 40, 100]) {
      const pies = plantaTorre(-1, h);
      const cabeza = plantaTorre(-1, h + CONFIG.escalador.alto);
      const p = { x: pies.x1 + CONFIG.escalador.radio + 0.1, z: 0 };
      expect(fueraDeTorres(p, SUELO_MADRID + h)).not.toBeNull();
      expect(p.x).toBeGreaterThanOrEqual(cabeza.x1 + CONFIG.escalador.radio - 1e-9);
      // Por fuera la pared se aparta al subir: ahí manda la planta de los pies, como antes.
      const fuera = { x: pies.x0 - CONFIG.escalador.radio - 0.1, z: 0 };
      expect(fueraDeTorres(fuera, SUELO_MADRID + h)).toBeNull();
    }
  });

  it('las torres, la fuente del obelisco y el oso no se atraviesan; la plaza tiene bordes', () => {
    const torre = enPie(-99, -60);
    andar(torre, AL_NORTE, 600);
    expect(aLocalMadrid(torre.x, torre.z).z).toBeLessThanOrEqual(-TORRES.fondo / 2);
    const fuente = enPie(OBELISCO.x, -160);
    andar(fuente, AL_NORTE, 600);
    expect(aLocalMadrid(fuente.x, fuente.z).z).toBeLessThan(OBELISCO.z - OBELISCO.radioFuente);
    const oso = enPie(OSO.x, OSO.z + 10);
    andar(oso, AL_SUR, 300);
    expect(aLocalMadrid(oso.x, oso.z).z).toBeGreaterThan(OSO.z + OSO.lado / 2);
    const borde = enPie(150, 0);
    andar(borde, { ...QUIETO, moverY: 1, giroCamara: -Math.PI / 2 }, 900);
    expect(aLocalMadrid(borde.x, borde.z).x).toBeLessThanOrEqual(BORDES_MADRID.x1);
  });
});

describe('los árboles de la Castellana no se atraviesan (decisión 088)', () => {
  it('los que quedan dentro de la plaza: andando hacia el tronco, se queda delante', () => {
    const dentro = ARBOLES_MADRID.filter((a) => a.z < BORDES_MADRID.z1 - 5);
    expect(dentro.length).toBeGreaterThan(5);
    for (const a of dentro.slice(0, 4)) {
      const e = enPie(a.x, a.z - 4);
      andar(e, AL_NORTE, 120);
      expect(aLocalMadrid(e.x, e.z).z).toBeLessThan(a.z - 0.4);
    }
  });

  it('el tronco va del suelo hasta la copa: más arriba no estorba', () => {
    const a = ARBOLES_MADRID[0]!;
    expect(limiteMadrid(mundo(a.x, a.z - 0.3), SUELO_MADRID)).not.toBeNull();
    expect(limiteMadrid(mundo(a.x, a.z - 0.3), SUELO_MADRID + a.alto + 0.1)).toBeNull();
  });
});

describe('el obelisco va con las torres (decisión 101)', () => {
  it('es más bajo que las torres, como el de verdad (92 m frente a 114)', () => {
    expect(OBELISCO.alto).toBeLessThan(TORRES.alto * 0.85);
    expect(OBELISCO.alto).toBeGreaterThan(TORRES.alto * 0.7);
  });
});
