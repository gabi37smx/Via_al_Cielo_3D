/*
 * DESDE EL BORDE SE LLEGA AL SIGUIENTE (decisión 117), con la física de
 * verdad: como haría una persona, de pie en el borde del saliente (en el punto
 * más cerca del siguiente), salta con la tecla de avanzar pulsada hacia el
 * siguiente, con salto simple o doble. Antes, en un 5 % de los saltos (los
 * salientes `alto`, finos y pegados) el cuerpo se metía debajo y se daba con
 * la cabeza: ni subía ni se agarraba (Gabi: «el escalón 16 al 17 de la grieta
 * es inalcanzable»).
 */
import { describe, expect, it } from 'vitest';
import { crearEscalador, hayPared, pasoEscalador } from '../jugador/control.ts';
import { crearMundo } from './mundo.ts';
import { simularSubida } from '../bots/simulacion.ts';
import { fondoCaja, generarTramo, posicionSaliente, radioCentroCaja, sobreSaliente, type Saliente } from './torre.ts';

const PASO = 1 / 60;

/** El punto de `s` más cerca de (x, z), metido `m` hacia dentro. */
function bordeDe(s: Saliente, x: number, z: number, m: number) {
  const c = Math.cos(s.angulo);
  const n = Math.sin(s.angulo);
  const rc = radioCentroCaja(s);
  const dx = x - c * rc;
  const dz = z - n * rc;
  const fuera = Math.max(-fondoCaja(s) / 2 + m, Math.min(fondoCaja(s) / 2 - m, dx * c + dz * n));
  const lado = Math.max(-s.ancho / 2 + m, Math.min(s.ancho / 2 - m, dx * n - dz * c));
  return { x: c * rc + fuera * c + lado * n, z: n * rc + fuera * n - lado * c };
}

/** ¿Llega de `a` a `b` saltando desde el borde? Prueba el salto simple y el doble a varios tiempos. */
function llegaDesdeElBorde({ suelo, limite }: ReturnType<typeof crearMundo>, a: Saliente, b: Saliente): boolean {
  const destino = posicionSaliente(b);
  const inicio = bordeDe(a, destino.x, destino.z, 0.05);
  return [-1, 0.2, 0.3, 0.4].some((doble) => {
    const e = crearEscalador(inicio.x, a.y, inicio.z);
    e.enSuelo = true;
    let hecho = false;
    for (let k = 0; k < 240; k++) {
      const dx = destino.x - e.x;
      const dz = destino.z - e.z;
      let saltar = k === 0;
      if (!hecho && doble > 0 && k * PASO >= doble) {
        saltar = true;
        hecho = true;
      }
      pasoEscalador(e, { moverX: 0, moverY: Math.hypot(dx, dz) > 0.15 ? 1 : 0, saltar, giroCamara: Math.atan2(-dx, -dz) }, suelo, PASO, limite);
      if (k > 2 && e.enSuelo && Math.abs(e.y - b.y) < 0.05 && sobreSaliente(b, e.x, e.z)) return true;
      if (e.y < a.y - 3) return false;
    }
    return false;
  });
}

describe('desde el borde se llega al siguiente saliente (decisión 117)', () => {
  for (const [tramo, nombre] of [
    [0, 'la cueva'],
    [1, 'la grieta'],
  ] as const) {
    it(`en ${nombre}, torres 1 a 3: desde el borde de cada saliente, saltando hacia el siguiente, se llega`, () => {
      const imposibles: string[] = [];
      for (let semilla = 1; semilla <= 3; semilla++) {
        const { salientes } = generarTramo(semilla, tramo);
        const mundo = crearMundo(semilla);
        for (let i = 0; i + 1 < salientes.length; i++) {
          if (!llegaDesdeElBorde(mundo, salientes[i]!, salientes[i + 1]!)) imposibles.push(`torre ${semilla}: del ${i + 1} al ${i + 2}`);
        }
      }
      expect(imposibles).toEqual([]);
    }, 90_000); // con todas las pruebas a la vez pasa de los 30 s
  }
});

/**
 * Salta de `a` hacia `b` como una persona: corre desde `atras` m antes del borde,
 * salta al llegar a él y, si `doble` > 0, hace el doble salto a esos segundos.
 * Devuelve cuántos pasos acaba con el cuerpo metido en algo (sin estar colgado).
 */
function vecesDentro({ suelo, limite }: ReturnType<typeof crearMundo>, a: Saliente, b: Saliente, atras: number, doble: number): number {
  const destino = posicionSaliente(b);
  const borde = bordeDe(a, destino.x, destino.z, 0.05);
  const centro = posicionSaliente(a);
  const d = Math.hypot(borde.x - centro.x, borde.z - centro.z) || 1;
  const t = Math.min(atras, d);
  const e = crearEscalador(borde.x + ((centro.x - borde.x) / d) * t, a.y, borde.z + ((centro.z - borde.z) / d) * t);
  e.enSuelo = true;
  let salto = -1;
  let dentro = 0;
  for (let k = 0; k < 240; k++) {
    const dx = destino.x - e.x;
    const dz = destino.z - e.z;
    let saltar = false;
    if (salto < 0 && e.enSuelo && (Math.hypot(e.x - borde.x, e.z - borde.z) < 0.08 || !sobreSaliente(a, e.x + e.vx * PASO * 3, e.z + e.vz * PASO * 3))) {
      saltar = true;
      salto = k;
    } else if (salto >= 0 && doble > 0 && k - salto === Math.round(doble / PASO)) saltar = true;
    pasoEscalador(e, { moverX: 0, moverY: Math.hypot(dx, dz) > 0.15 ? 1 : 0, saltar, giroCamara: Math.atan2(-dx, -dz) }, suelo, PASO, limite);
    if (!e.agarre && hayPared(suelo, e.x, e.z, e.y)) dentro++;
    if (salto >= 0 && k > salto + 2 && e.enSuelo) break;
    if (e.y < a.y - 3) break;
  }
  return dentro;
}

describe('saltando a los bloques gruesos no se mete dentro (decisión 121)', () => {
  it('en la cueva de la torre 1, saltando como una persona (desde el borde o corriendo, con o sin doble salto), el cuerpo nunca acaba dentro de un saliente', () => {
    // Antes se buscaba el canto solo 1 m por encima de la cabeza (los bloques altos miden hasta 1,9) y la
    // cabeza se metía en el borde del bloque: ya dentro, se atravesaba y se caía (Gabi: «me trabo en la cueva
    // en los bloques muy gordos y más altos»).
    const { salientes } = generarTramo(1, 0);
    const mundo = crearMundo(1);
    const metidos: string[] = [];
    for (let i = 0; i + 1 < salientes.length; i++) {
      for (const [atras, doble] of [
        [0, -1],
        [0, 0.3],
        [1, 0.3],
      ] as const) {
        if (vecesDentro(mundo, salientes[i]!, salientes[i + 1]!, atras, doble) > 0) metidos.push(`del ${i + 1} al ${i + 2} (${atras} m atrás, doble ${doble})`);
      }
    }
    expect(metidos).toEqual([]);
  }, 60_000);
});

/**
 * Los sitios donde se pisa al subir una pantalla, uno por saliente: donde se para el escalador del
 * ordenador (bots/simulacion.ts) en cada uno. Sirven de «desde» y «hasta» para saltar como una persona.
 */
function apoyosDeLaSubida(semilla: number, tramo: number): { x: number; y: number; z: number }[] {
  const lista: { x: number; y: number; z: number }[] = [];
  let ultimo = -Infinity;
  simularSubida(semilla, {
    tramo,
    murcielagos: 0,
    traza: (e) => {
      if (!e.enSuelo || e.agarre) return;
      if (e.y > ultimo + 0.3) lista.push({ x: e.x, y: e.y, z: e.z });
      if (Math.abs(e.y - ultimo) > 0.3) ultimo = e.y;
    },
  });
  return lista;
}

/**
 * Salta de `a` hacia `b` (apuntando `lado` m a un lado de `b`), con el doble salto a los `doble` s y
 * soltando la tecla de avanzar a los `soltar` s (el salto «a medias», que no llega). Cuenta los pasos con el
 * cuerpo metido en algo: en el aire o de pie (`dentro`) y colgado de un borde (`colgado`).
 */
function saltoDePersona({ suelo, limite }: ReturnType<typeof crearMundo>, a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }, lado: number, doble: number, soltar: number) {
  const d = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  const destino = { x: b.x - ((b.z - a.z) / d) * lado, z: b.z + ((b.x - a.x) / d) * lado };
  const e = crearEscalador(a.x, a.y, a.z);
  let dentro = 0;
  let colgado = 0;
  for (let k = 0; k < 240; k++) {
    const dx = destino.x - e.x;
    const dz = destino.z - e.z;
    const avanzar = Math.hypot(dx, dz) > 0.15 && (soltar < 0 || k * PASO < soltar || e.agarre !== null);
    const saltar = k === 0 || (doble > 0 && k === Math.round(doble / PASO));
    pasoEscalador(e, { moverX: 0, moverY: avanzar ? 1 : 0, saltar, giroCamara: Math.atan2(-dx, -dz) }, suelo, PASO, limite);
    if (hayPared(suelo, e.x, e.z, e.y)) {
      if (!e.agarre) dentro++;
      else if (e.trepar === 0) colgado++;
    }
    if (k > 2 && e.enSuelo && !e.agarre) break;
    if (e.y < a.y - 4) break;
  }
  return { dentro, colgado };
}

describe('ni colgado ni contra una pared inclinada se mete en un bloque (decisión 125)', () => {
  // Antes, colgado de un borde, el cuerpo quedaba a un radio del borde EN LA DIRECCIÓN EN QUE SE IBA: llegando
  // en diagonal, medio cuerpo dentro del bloque (en el 15-27 % de los saltos, hasta 46 cm). Y en la montaña y el
  // Palau, cayendo pegado al lado de un saliente, la pared inclinada lo empujaba dentro y lo atravesaba.
  for (const [tramo, nombre] of [
    [2, 'la montaña'],
    [3, 'el Palau'],
    [6, 'The Shard'],
  ] as const) {
    it(`en ${nombre} (torre 1), saltando como una persona hacia cada saliente, el cuerpo nunca acaba dentro`, () => {
      const mundo = crearMundo(1);
      const apoyos = apoyosDeLaSubida(1, tramo);
      const metidos: string[] = [];
      for (let i = 0; i + 1 < apoyos.length; i++) {
        const a = apoyos[i]!;
        const b = apoyos[i + 1]!;
        if (b.y - a.y > 6 || Math.hypot(b.x - a.x, b.z - a.z) > 8) continue; // de una parada a otro trozo
        for (const [lado, doble, soltar] of [
          [0, 0.3, -1],
          [0.5, -1, 0.3],
          [-0.5, 0.45, -1],
          [0.5, 0.15, 0.3],
        ] as const) {
          const r = saltoDePersona(mundo, a, b, lado, doble, soltar);
          if (r.dentro > 0 || r.colgado > 0) metidos.push(`del ${i + 1} al ${i + 2} (lado ${lado}, doble ${doble}, soltar ${soltar}): ${r.dentro} pasos dentro, ${r.colgado} colgado dentro`);
        }
      }
      expect(metidos).toEqual([]);
    }, 120_000);
  }
});
