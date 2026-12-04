import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config.ts';
import { DIRECCION, comprobarCorrer, crearCorrerSolo, pararCorrer, pulsarTecla, sePuedeCorrer, soltarTecla } from './correrSolo.ts';

const T = CONFIG.escalador.tiempoSujetarCorrer;

/** Mantiene la tecla desde 0 y comprueba cada paso de 1/60 s hasta `hasta` (s). */
const mantener = (tecla: string, hasta = T + 0.05, permitido = true) => {
  const c = crearCorrerSolo();
  pulsarTecla(c, tecla, 0);
  for (let t = 0; t <= hasta; t += 1 / 60) comprobarCorrer(c, t, permitido);
  return c;
};

describe('correr solo (manteniendo la tecla, decisión 080)', () => {
  it('manteniendo W sale corriendo hacia delante; con A, a la izquierda; con D, a la derecha; con S, hacia atrás', () => {
    expect(mantener('KeyW').activo).toBe('adelante');
    expect(mantener('KeyA').activo).toBe('izquierda');
    expect(mantener('KeyD').activo).toBe('derecha');
    expect(mantener('KeyS').activo).toBe('atras');
    expect(DIRECCION.adelante).toEqual({ moverX: 0, moverY: 1 });
    expect(DIRECCION.atras).toEqual({ moverX: 0, moverY: -1 });
    expect(DIRECCION.izquierda).toEqual({ moverX: -1, moverY: 0 });
    expect(DIRECCION.derecha).toEqual({ moverX: 1, moverY: 0 });
  });

  it('con las flechas también', () => {
    expect(mantener('ArrowUp').activo).toBe('adelante');
    expect(mantener('ArrowDown').activo).toBe('atras');
    expect(mantener('ArrowLeft').activo).toBe('izquierda');
    expect(mantener('ArrowRight').activo).toBe('derecha');
  });

  it('antes de tiempo no: un paseo corto sigue siendo andar', () => {
    expect(mantener('KeyW', T - 0.05).activo).toBeNull();
  });

  it('empieza justo al cumplir el tiempo (y lo dice una vez)', () => {
    const c = crearCorrerSolo();
    pulsarTecla(c, 'KeyW', 10);
    expect(comprobarCorrer(c, 10 + T - 0.01, true)).toBe(false);
    expect(comprobarCorrer(c, 10 + T + 0.001, true)).toBe(true);
    expect(comprobarCorrer(c, 10 + T + 0.1, true)).toBe(false);
    expect(c.activo).toBe('adelante');
  });

  it('soltando la tecla antes de tiempo no empieza', () => {
    const c = crearCorrerSolo();
    pulsarTecla(c, 'KeyW', 0);
    soltarTecla(c, 'KeyW');
    expect(comprobarCorrer(c, T + 1, true)).toBe(false);
    expect(c.activo).toBeNull();
  });

  it('ya corriendo, soltar la tecla no lo para: sigue solo', () => {
    const c = mantener('KeyD');
    soltarTecla(c, 'KeyD');
    comprobarCorrer(c, 5, true);
    expect(c.activo).toBe('derecha');
  });

  it('cuenta la última tecla de moverse pulsada; soltar otra no corta la cuenta', () => {
    const c = crearCorrerSolo();
    pulsarTecla(c, 'KeyW', 0);
    pulsarTecla(c, 'KeyD', 0.3);
    soltarTecla(c, 'KeyW');
    expect(comprobarCorrer(c, T + 0.1, true)).toBe(false);
    expect(comprobarCorrer(c, 0.3 + T, true)).toBe(true);
    expect(c.activo).toBe('derecha');
  });

  it('otra tecla en medio (saltar) corta la cuenta', () => {
    const c = crearCorrerSolo();
    pulsarTecla(c, 'KeyW', 0);
    pulsarTecla(c, 'Space', 0.3);
    expect(comprobarCorrer(c, T + 1, true)).toBe(false);
    expect(c.activo).toBeNull();
  });

  it('trepando no cuenta (decisión 068); al volver al suelo, la cuenta empieza de nuevo', () => {
    const c = crearCorrerSolo();
    pulsarTecla(c, 'KeyW', 0);
    for (let t = 0; t <= 2; t += 1 / 60) comprobarCorrer(c, t, false);
    expect(c.activo).toBeNull();
    // Ya en el suelo, con la tecla aún pulsada: hace falta mantenerla otra vez el tiempo entero.
    expect(comprobarCorrer(c, 2 + T - 0.05, true)).toBe(false);
    expect(comprobarCorrer(c, 2 + T + 0.05, true)).toBe(true);
  });

  it('solo por el suelo de la pantalla: no en un saliente; saltando por el suelo, sigue (decisión 068)', () => {
    // En la plaza de Londres (pantalla 6, el suelo a 1110 m; decisión 097) sí; en un saliente de The Shard, no.
    expect(sePuedeCorrer(true, 1110, 6, false)).toBe(true);
    expect(sePuedeCorrer(true, 1112.5, 6, true)).toBe(false);
    // En el fondo de la cueva sí; en el andén de Madrid (por debajo de la plaza, a 802 m), también.
    expect(sePuedeCorrer(true, 0, 0, false)).toBe(true);
    expect(sePuedeCorrer(true, 802, 4, false)).toBe(true);
    // En el aire, lo que fuera al despegar.
    expect(sePuedeCorrer(false, 1113, 6, true)).toBe(true);
    expect(sePuedeCorrer(false, 1113, 6, false)).toBe(false);
  });

  it('corriendo, cualquier tecla lo para (también moverse o saltar)', () => {
    for (const tecla of ['KeyA', 'Space', 'KeyW', 'KeyP', 'KeyS']) {
      const c = mantener('KeyD');
      pulsarTecla(c, tecla, 5);
      expect(c.activo).toBeNull();
    }
  });

  it('la tecla que lo para no vuelve a arrancarlo aunque se mantenga', () => {
    const c = mantener('KeyD');
    pulsarTecla(c, 'KeyW', 5);
    for (let t = 5; t <= 5 + 2 * T; t += 1 / 60) comprobarCorrer(c, t, true);
    expect(c.activo).toBeNull();
    // Soltándola y manteniéndola otra vez, sí.
    soltarTecla(c, 'KeyW');
    pulsarTecla(c, 'KeyW', 8);
    expect(comprobarCorrer(c, 8 + T + 0.001, true)).toBe(true);
  });

  it('pararCorrer lo para desde fuera (y olvida la tecla que se mantenía)', () => {
    const c = mantener('KeyW');
    pararCorrer(c);
    expect(c.activo).toBeNull();
    const d = crearCorrerSolo();
    pulsarTecla(d, 'KeyW', 0);
    pararCorrer(d);
    expect(comprobarCorrer(d, T + 1, true)).toBe(false);
  });
});
