import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config.ts';
import { ACECHO, crearAcecho, pasoAcecho } from './acecho.ts';
import { JAGUARES, generarJaguares, golpeaJaguar, loMiras, maneraJaguar, posicionJaguar } from './jaguares.ts';
import { SUELO_MEXICO, TERRAZAS_MEXICO, generarKukulcan } from './mexico.ts';
import { crearMundo } from './mundo.ts';
import { crearPartida, pasoPartida } from './partida.ts';

const PASO = 1 / 60;

describe('los jaguares de México (decisión 153)', () => {
  const t = generarKukulcan(7);
  const jaguares = generarJaguares(7, t);

  it('rondan por la explanada y uno por cada terraza, en todas las semillas; quitan 20', () => {
    expect(JAGUARES.danio).toBe(20);
    for (let s = 1; s <= 10; s++) {
      const lista = generarJaguares(s, generarKukulcan(s));
      expect(lista.filter((c) => c.y === SUELO_MEXICO).length, `semilla ${s}`).toBe(JAGUARES.enLaExplanada);
      for (const a of TERRAZAS_MEXICO) expect(lista.filter((c) => c.y === a.y).length, `semilla ${s}`).toBe(1);
      expect(new Set(lista.map((c) => c.id)).size).toBe(lista.length);
    }
    expect(generarJaguares(7, t)).toEqual(jaguares);
  });

  it('un trecho andando, se echan y otro trecho; siempre sobre lo que se pisa y sin girar de golpe', () => {
    const m = crearMundo(7);
    for (const c of jaguares) {
      let quieto = 0;
      let antes = posicionJaguar(c, 0);
      for (let i = 1; i < 60 * 40; i++) {
        const p = posicionJaguar(c, i / 60);
        const d = Math.hypot(p.x - antes.x, p.z - antes.z);
        expect(d * 60).toBeLessThan(CONFIG.escalador.velocidadCorrerSolo);
        if (p.paso < 0 && antes.paso < 0) quieto++;
        const g = p.rumbo - antes.rumbo;
        expect(Math.abs(Math.atan2(Math.sin(g), Math.cos(g)))).toBeLessThan(0.15);
        if (i % 20 === 0) expect(m.suelo(p.x, p.z, c.y + 0.01)).toBeCloseTo(c.y, 6);
        antes = p;
      }
      expect(quieto / (60 * 40)).toBeGreaterThan(0.25);
    }
  });

  it('mirarlo es tenerlo delante, hacia donde apunta la cámara; lo de detrás o de lado, no', () => {
    const yo = { x: 0, z: 0 };
    // Con el giro a π, la cámara mira a +z.
    expect(loMiras(yo, Math.PI, { x: 0, z: 6 })).toBe(true);
    expect(loMiras(yo, Math.PI, { x: 3, z: 4 })).toBe(true);
    expect(loMiras(yo, Math.PI, { x: 6, z: 0 })).toBe(false);
    expect(loMiras(yo, Math.PI, { x: 0, z: -6 })).toBe(false);
    expect(loMiras(yo, 0, { x: 0, z: -6 })).toBe(true);
    expect(loMiras(yo, -Math.PI / 2, { x: 6, z: 0 })).toBe(true);
  });

  /** Un jaguar que anda en su ronda a 1,8 m/s hacia +x, y alguien parado cerca. `mira(s)`: si lo está mirando a los `s` segundos. */
  function acechar(segundos: number, mira: (s: number) => boolean, ronda = 1.8) {
    const a = crearAcecho();
    const yo = { x: 0, y: 0, z: 0 };
    const en = (s: number) => ({ x: -2 + ronda * s, y: 0, z: 9 });
    const huella: { x: number; z: number; lejos: number }[] = [];
    let suelta = -1;
    for (let i = 1; i <= segundos * 60; i++) {
      const s = i * PASO;
      pasoAcecho(a, [{ id: 1, ...en(s), manera: maneraJaguar(a.cazador === 1 && mira(s)), antes: en(s - PASO) }], yo, PASO, () => true);
      const d = a.desvios.get(1) ?? { dx: 0, dz: 0 };
      const p = { x: en(s).x + d.dx, z: en(s).z + d.dz };
      huella.push({ ...p, lejos: Math.hypot(p.x, p.z) });
      if (a.cazador === null && suelta < 0) suelta = s;
    }
    return { huella, suelta };
  }

  it('si no lo miras, llega hasta ti; si lo miras, se queda clavado donde está (aunque su ronda siga)', () => {
    const sin = acechar(4, () => false).huella;
    expect(Math.min(...sin.map((p) => p.lejos))).toBeLessThan(JAGUARES.radioGolpe);
    const con = acechar(4, (s) => s > 0.5).huella;
    const [desde, hasta] = [con[40]!, con[con.length - 1]!];
    expect(Math.hypot(hasta.x - desde.x, hasta.z - desde.z)).toBeLessThan(0.05);
    expect(hasta.lejos).toBeGreaterThan(5);
  });

  it('dejas de mirarlo y vuelve a venir; y si le aguantas la mirada un rato, se va', () => {
    const vuelve = acechar(6, (s) => s > 0.5 && s < 3).huella;
    expect(Math.min(...vuelve.map((p) => p.lejos))).toBeLessThan(JAGUARES.radioGolpe);
    const { huella, suelta } = acechar(ACECHO.jaguar.dura + 1, () => true, 0);
    expect(suelta).toBeGreaterThan(ACECHO.jaguar.dura - 0.5);
    expect(suelta).toBeLessThan(ACECHO.jaguar.dura + 0.5);
    expect(Math.min(...huella.map((p) => p.lejos))).toBeGreaterThan(5);
  });

  it('corriendo se le deja atrás; sin correr, te alcanza', () => {
    expect(ACECHO.jaguar.rapidez).toBeLessThan(CONFIG.escalador.velocidadCorrerSolo);
    expect(maneraJaguar(true).rapidez).toBe(0);
    expect(maneraJaguar().rapidez).toBe(ACECHO.jaguar.rapidez);
  });

  it('golpean una vez, saltando se les pasa por encima; el que miras, quieto, no te hace nada', () => {
    const c = jaguares[0]!;
    expect(CONFIG.escalador.alturaSalto).toBeGreaterThan(JAGUARES.alto);
    const p = posicionJaguar(c, 3);
    expect(golpeaJaguar([c], 3, p.x, c.y, p.z)).toBe(true);
    expect(golpeaJaguar([c], 3, p.x, c.y + JAGUARES.alto + 0.1, p.z)).toBe(false);
    expect(golpeaJaguar([c], 3, p.x, c.y, p.z, undefined, c.id)).toBe(false);
    const partida = crearPartida();
    partida.tiempo = 3;
    const pies = { x: p.x, y: c.y, z: p.z, aterrizaje: 0 };
    expect(pasoPartida(partida, pies, { fragmentos: [], murcielagos: [], jaguares }, 0)).toContainEqual({ tipo: 'golpe', danio: 20, animal: 'jaguar' });
    expect(partida.vida).toBe(80);
    expect(pasoPartida(partida, pies, { fragmentos: [], murcielagos: [], jaguares }, 1 / 60)).toEqual([]);
    const otra = crearPartida();
    otra.tiempo = 3;
    expect(pasoPartida(otra, pies, { fragmentos: [], murcielagos: [], jaguares, jaguarQuieto: c.id }, 0)).toEqual([]);
  });
});
