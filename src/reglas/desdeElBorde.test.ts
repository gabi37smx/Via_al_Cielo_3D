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
import { crearEscalador, pasoEscalador } from '../jugador/control.ts';
import { crearMundo } from './mundo.ts';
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
    }, 30_000);
  }
});
