/*
 * El pasillo que sale de la grieta a la montaña (decisión 132): ni el
 * escalador atraviesa su techo ni la cámara se mete en la roca de la colina,
 * jugando a lo loco por dentro, por la boca y por la explanada, con la cámara
 * del juego (su retardo, trepando, y girada a mano a cualquier sitio).
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { CONFIG } from '../config.ts';
import { crearEscalador, pasoEscalador, type Ordenes } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { crearAzar, entre } from '../reglas/azar.ts';
import { ALTO_COLINA, BASE_LADERA, RADIO_COLINA, TUNEL, aLocal, aMundo, dCara, enRocaDeLaColina } from '../reglas/ladera.ts';
import { crearMundo } from '../reglas/mundo.ts';
import { RADIO_PARED } from '../reglas/torre.ts';
import { acortarDeLugar, enElExterior, giroFueraDe, trepandoParaCamara } from '../reglas/vistaCamara.ts';
import { crearCamaraTerceraPersona } from './camara.ts';

const E = CONFIG.escalador;
const C = CONFIG.camara;
const QUIETO: Ordenes = { moverX: 0, moverY: 0, saltar: false, giroCamara: 0 };
const TECHO = BASE_LADERA + TUNEL.alto;

describe('el techo del pasillo de la montaña (decisión 132)', () => {
  const { ladera: l, suelo, limite } = crearMundo(1);

  /** Salta con el doble salto en lo más alto, andando hacia `giro`, y devuelve lo más alto que llega la cabeza dentro del pasillo. */
  function saltar(d: number, u: number, orden: Ordenes): { cabeza: number; e: ReturnType<typeof crearEscalador> } {
    const p = aMundo(l, d, u);
    const e = crearEscalador(p.x, BASE_LADERA, p.z);
    let cabeza = 0;
    let doble = false;
    for (let i = 0; i < 120; i++) {
      const saltar = i === 0 || (!doble && i > 5 && e.vy <= 0 && !e.enSuelo);
      if (i > 0 && saltar) doble = true;
      pasoEscalador(e, { ...orden, saltar }, suelo, PASO, limite);
      const r = Math.hypot(e.x, e.z);
      if (r > RADIO_PARED && r < RADIO_COLINA) cabeza = Math.max(cabeza, e.y + E.alto);
    }
    return { cabeza, e };
  }

  it('la cabeza se para en él, también con el doble salto, y vuelve a caer en el pasillo', () => {
    for (const d of [12.5, 15, 18, 21.5]) {
      for (const u of [-1.2, 0, 1.2]) {
        const { cabeza, e } = saltar(d, u, QUIETO);
        expect(cabeza).toBeLessThanOrEqual(TECHO + 1e-6);
        expect(cabeza).toBeGreaterThan(TECHO - 0.1);
        expect(e.enSuelo).toBe(true);
        expect(e.y).toBe(BASE_LADERA);
      }
    }
  });

  it('en la explanada no hay techo, y saltando desde ella contra el dintel no se entra por encima', () => {
    const hacia = giroFueraDe(l) + Math.PI; // andando hacia el pozo
    const p = aMundo(l, 27, 0);
    const libre = crearEscalador(p.x, BASE_LADERA, p.z);
    let alto = 0;
    for (let i = 0; i < 40; i++) {
      pasoEscalador(libre, { ...QUIETO, saltar: i === 0 || i === 25 }, suelo, PASO, limite);
      alto = Math.max(alto, libre.y + E.alto);
    }
    expect(alto).toBeGreaterThan(TECHO + 1);
    expect(saltar(23.5, 0, { ...QUIETO, moverY: 1, giroCamara: hacia }).cabeza).toBeLessThanOrEqual(TECHO + 0.02);
  });

  it('andando, se cruza entero de un lado a otro', () => {
    for (const [desde, hasta, giro] of [[10.5, 26, giroFueraDe(l)], [26, 11, giroFueraDe(l) + Math.PI]] as const) {
      const p = aMundo(l, desde, 0);
      const e = crearEscalador(p.x, BASE_LADERA, p.z);
      for (let i = 0; i < 300 && Math.abs(aLocal(l, e.x, e.z).d - hasta) > 0.5; i++) pasoEscalador(e, { ...QUIETO, moverY: 1, giroCamara: giro }, suelo, PASO, limite);
      expect(Math.abs(aLocal(l, e.x, e.z).d - hasta)).toBeLessThan(0.6);
    }
  });
});

describe('la cámara, por el pasillo y la explanada (decisión 132)', () => {
  it('no se mete nunca en la roca, jugando a lo loco y girándola a mano', () => {
    const fallos: string[] = [];
    let pasos = 0;
    for (const semilla of [1, 2, 3]) {
      const { ladera: l, suelo, limite } = crearMundo(semilla);
      const azar = crearAzar(semilla * 7919 + 132);
      for (let partida = 0; partida < 30; partida++) {
        const p = aMundo(l, entre(azar, 12.5, 30), entre(azar, -1.2, 1.2));
        const e = crearEscalador(p.x, BASE_LADERA, p.z);
        const tres = new THREE.PerspectiveCamera();
        const c = crearCamaraTerceraPersona(tres, giroFueraDe(l), C.inclinacionFuera);
        const aMano = partida % 2 === 1;
        let o: Ordenes = QUIETO;
        let giroRaton = 0;
        let subeRaton = 0;
        for (let n = 0; n < 480; n++) {
          if (n % 24 === 0) {
            o = { moverX: azar() < 0.4 ? (azar() < 0.5 ? -1 : 1) : 0, moverY: azar() < 0.7 ? 1 : -1, saltar: false, giroCamara: azar() < 0.5 ? c.giro : azar() * Math.PI * 2 };
            giroRaton = aMano ? entre(azar, -0.06, 0.06) : 0;
            subeRaton = aMano ? entre(azar, -0.02, 0.02) : 0;
          }
          const antes = { x: e.x, z: e.z };
          pasoEscalador(e, { ...o, saltar: n % 24 === 3 || n % 24 === 17 }, suelo, PASO, limite);
          if (aMano) c.girar(giroRaton, subeRaton);
          const trepando = trepandoParaCamara(e.x, e.y, e.z);
          const fuera = enElExterior(l, e.x, e.z, e.y);
          c.recolocar(e.x, e.z, PASO, fuera ? giroFueraDe(l) : undefined, fuera ? C.inclinacionFuera : undefined, trepando);
          c.seguir(e.x, e.y, e.z, PASO, acortarDeLugar(l, e.x, e.z, { suelo, limite }), false, trepando);
          pasos++;
          const q = tres.position;
          const { d, u } = aLocal(l, q.x, q.z);
          const enCara = q.y > BASE_LADERA && q.y < l.rellano && d > dCara(q.y);
          const enColina = q.y > BASE_LADERA && q.y < ALTO_COLINA && enRocaDeLaColina(l, q.x, q.y, q.z);
          if (enCara || enColina) {
            const a = aLocal(l, e.x, e.z);
            fallos.push(`${semilla}/${partida}/${n}: cámara (${d.toFixed(2)}, ${u.toFixed(2)}, ${q.y.toFixed(2)}), pies (${a.d.toFixed(2)}, ${a.u.toFixed(2)}, ${e.y.toFixed(2)}), paso ${Math.hypot(e.x - antes.x, e.z - antes.z).toFixed(2)}`);
          }
        }
      }
    }
    expect(pasos).toBeGreaterThan(40_000);
    expect(fallos.slice(0, 12), `${fallos.length} de ${pasos}`).toEqual([]);
  }, 90_000);
});
