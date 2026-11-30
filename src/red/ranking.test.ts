import { describe, expect, it } from 'vitest';
import { entraEnRanking, limpiarIniciales, ordenarRanking, puestoEnRanking, puntuacion, type FilaRanking } from './ranking.ts';

const fila = (n: string, p: number, t = 0): FilaRanking => ({ n, p, s: Math.ceil(p / 220), t });

describe('el ranking (decisión 070)', () => {
  it('las iniciales, como las quiere la API: de 3 a 6, mayúsculas, sin tildes ni símbolos', () => {
    expect(limpiarIniciales('gabi')).toBe('GABI');
    expect(limpiarIniciales('Íñigo')).toBe('INIGO');
    expect(limpiarIniciales('a.b-c 1')).toBe('ABC1');
    expect(limpiarIniciales('supercalifragilístico')).toBe('SUPERC');
    expect(limpiarIniciales('yo')).toBeNull();
    expect(limpiarIniciales('!!')).toBeNull();
  });

  it('se entra si hay hueco o si se mejora al último; y en qué puesto', () => {
    const cinco = [fila('A', 900), fila('B', 700), fila('C', 500), fila('D', 300), fila('E', 100)];
    expect(entraEnRanking(cinco, 50)).toBe(true); // hay hueco
    expect(entraEnRanking(cinco, 0)).toBe(false); // sin subir nada, no
    const diez = Array.from({ length: 10 }, (_, i) => fila(`J${i}`, 1000 - i * 50));
    expect(entraEnRanking(diez, 540)).toBe(false); // el 10.º tiene 550
    expect(entraEnRanking(diez, 560)).toBe(true);
    expect(puestoEnRanking(diez, 1100)).toBe(1);
    expect(puestoEnRanking(diez, 920)).toBe(3);
  });

  it('se ordena como la API: más metros primero; si empatan, el que llegó antes; como mucho 10', () => {
    const lista = ordenarRanking([fila('B', 500, 2), fila('A', 500, 1), fila('C', 900, 3), ...Array.from({ length: 10 }, (_, i) => fila(`X${i}`, 10 + i))]);
    expect(lista.slice(0, 3).map((f) => f.n)).toEqual(['C', 'A', 'B']);
    expect(lista.length).toBe(10);
  });

  it('los metros y la pantalla cuadran siempre como pide la API ((s − 2)·220 ≤ metros ≤ s·220)', () => {
    expect(puntuacion(37.8, 0)).toEqual({ p: 37, s: 1 });
    expect(puntuacion(0.2, 0)).toEqual({ p: 1, s: 1 });
    // En la cima de la montaña (660 m) aún es la montaña (pantalla 3); en el mirador del Palau, Valencia (4).
    expect(puntuacion(660, 2)).toEqual({ p: 660, s: 3 });
    expect(puntuacion(880, 3)).toEqual({ p: 880, s: 4 });
    // En lo alto de The Shard (1540 m), Londres (7).
    expect(puntuacion(1540, 6)).toEqual({ p: 1540, s: 7 });
    for (const [altura, tramo] of [[5, 6], [1500, 0], [440, 2], [1321, 6], [219.9, 1]] as const) {
      const { p, s } = puntuacion(altura, tramo);
      expect(p, `${altura}`).toBeGreaterThanOrEqual((s - 2) * 220);
      expect(p, `${altura}`).toBeLessThanOrEqual(s * 220);
    }
  });
});
