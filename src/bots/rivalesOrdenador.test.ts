import { describe, expect, it } from 'vitest';
import { PASO } from '../nucleo/bucle.ts';
import { ponerEnEtapa } from '../reglas/carrera.ts';
import { crearMundo } from '../reglas/mundo.ts';
import { crearPantallas } from '../reglas/pantallas.ts';
import { altoDePantalla } from '../reglas/torre.ts';
import { cerebroDeEtapa, crearRivalesOrdenador, pasoRivalesOrdenador } from './rivalesOrdenador.ts';

/** Una etapa entera solo con los 3 rivales del ordenador (la cueva, si no se dice otra). Devuelve sus tiempos de llegada. */
function etapa(semilla: number, ronda = 1, indice = 0, cuantos = 3) {
  const mundo = crearMundo(semilla);
  const pantallas = crearPantallas(mundo);
  const p = pantallas[indice]!;
  const rivales = crearRivalesOrdenador(semilla, ronda, pantallas[0]!, cuantos, 1);
  if (indice > 0) {
    for (const r of rivales) {
      ponerEnEtapa(r.corredor, p);
      r.cerebro = cerebroDeEtapa(semilla, ronda, indice, p, r);
    }
  }
  for (let t = 0; t < 400 && rivales.some((r) => r.corredor.llegada === null); t += PASO) {
    pasoRivalesOrdenador(rivales, p, mundo, t, PASO);
  }
  return rivales.map((r) => r.corredor.llegada);
}

describe('rivales del ordenador en la carrera', () => {
  const SEMILLAS = [1, 42, 777, 2026, 31337];
  const resultados = SEMILLAS.map((s) => etapa(s));

  it('los tres llegan a la meta de la cueva en todas las torres', () => {
    for (const r of resultados) for (const t of r) expect(t).not.toBeNull();
  });

  it('con 8 en la carrera (decisión 108), los 7 del ordenador salen de los puestos 1-7 y llegan todos, cada uno a su ritmo', () => {
    for (const s of [1, 2026]) {
      const llegadas = etapa(s, 1, 0, 7);
      expect(llegadas).toHaveLength(7);
      for (const t of llegadas) expect(t).not.toBeNull();
      expect(new Set(llegadas.map((t) => t!.toFixed(1))).size).toBeGreaterThanOrEqual(5);
    }
  }, 90000); // 14 subidas enteras (solas, unos 30 s en el portátil)

  it('cada uno tiene su ritmo: no llegan juntos y el más tranquilo suele ser el último', () => {
    for (const r of resultados) expect(new Set(r.map((t) => t!.toFixed(1))).size).toBe(3);
    const media = (i: number) => resultados.reduce((a, r) => a + r[i]!, 0) / resultados.length;
    expect(media(0)).toBeLessThan(media(2)); // Roca (pausas cortas) antes que Pico (largas)
  });

  it('suben a ritmo de persona: entre 1,5 y 3 minutos, por debajo de 14 m/s', () => {
    for (const r of resultados) {
      for (const t of r) {
        expect(t!).toBeGreaterThan(90);
        expect(t!).toBeLessThan(180);
        expect(220 / t!).toBeLessThan(14);
      }
    }
  });

  it('es determinista: misma semilla y ronda → mismos tiempos en todos los navegadores', () => {
    expect(etapa(42)).toEqual(etapa(42));
  });

  it('en la revancha (otra ronda) las pausas cambian', () => {
    expect(etapa(42, 2)).not.toEqual(etapa(42, 1));
  });

  it('también suben las demás pantallas (la grieta, la montaña, el Palau, la Puerta de Europa y la Torre Eiffel) desde la salida de cada etapa', () => {
    for (const indice of [1, 2, 3, 4, 5]) {
      for (const semilla of [1, 42]) {
        const tiempos = etapa(semilla, 1, indice);
        for (const t of tiempos) {
          expect(t, `pantalla ${indice}, semilla ${semilla}`).not.toBeNull();
          expect(altoDePantalla(indice) / t!).toBeLessThan(14);
        }
      }
    }
  }, 90000); // una simulación larga: 10 subidas enteras con el mundo de todas las ciudades (sola, unos 30 s en el portátil; decisión 097)
});
