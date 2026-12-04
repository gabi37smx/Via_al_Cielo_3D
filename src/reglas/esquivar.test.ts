import { describe, expect, it } from 'vitest';
import { perfilEsquiva, zEsquiva } from './esquivar.ts';
import { crearMundo } from './mundo.ts';
import { posicionAguila } from './aire.ts';
import { posicionGallo } from './gallos.ts';
import { posicionCuervo } from './cuervos.ts';
import { posicionMurcielago } from './partida.ts';
import type { Suelo } from '../jugador/control.ts';

describe('el perfil para esquivar (decisión 086)', () => {
  it('delante de lo que sale se abre hacia fuera, poco a poco, y lejos vuelve', () => {
    // Algo de u = 4 a 6 que sale hasta z = −3, a la altura del animal (radio 0,5).
    const p = perfilEsquiva([{ u0: 4, u1: 6, y0: 0, y1: 1, fuera: -3 }], 0, 20, () => [0, 1], 0.5)!;
    expect(zEsquiva(p, 5)).toBeCloseTo(-3 - 0.5 - 0.15);
    expect(zEsquiva(p, 3)).toBeLessThan(-3);
    expect(zEsquiva(p, 3)).toBeGreaterThan(zEsquiva(p, 5));
    expect(zEsquiva(p, 18)).toBeGreaterThan(0);
  });

  it('lo que queda por encima o por debajo de él no le hace apartarse', () => {
    expect(perfilEsquiva([{ u0: 4, u1: 6, y0: 3, y1: 4, fuera: -3 }], 0, 20, () => [0, 1], 0.5)).toBeUndefined();
  });

  it('en el pozo da la vuelta: lo de justo antes del final cuenta al principio', () => {
    const p = perfilEsquiva([{ u0: 98, u1: 99.9, y0: 0, y1: 1, fuera: 5 }], 0, 100, () => [0, 1], 0.3, 100)!;
    expect(zEsquiva(p, 0.2)).toBeLessThan(6);
    expect(zEsquiva(p, 100.2)).toBeCloseTo(zEsquiva(p, 0.2));
  });
});

/** ¿El punto (o casi en su radio, alrededor) está dentro de un saliente? */
function dentroDeSaliente(suelo: Suelo, x: number, y: number, z: number, r: number): boolean {
  for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]] as const) {
    let techo = y + r + 2;
    for (let k = 0; k < 4; k++) {
      const arriba = suelo(x + dx, z + dz, techo);
      if (arriba < y - r) break;
      const g = suelo.grosor?.(x + dx, z + dz, arriba) ?? 0;
      if (g > 0 && arriba - g < y + r * 0.5 && arriba > y - r * 0.5) return true;
      techo = arriba - 1e-3;
    }
  }
  return false;
}

describe('los animales que vuelan no se meten en los salientes (decisión 086)', () => {
  for (const semilla of [1, 2, 3]) {
    it(`semilla ${semilla}: águilas, gallos, cuervos, murciélagos y rat penats, durante 2 minutos`, () => {
      const m = crearMundo(semilla);
      const p = m.peligros;
      const animales: { nombre: string; r: number; donde: (t: number) => { x: number; y: number; z: number } }[] = [
        ...(p.aguilas ?? []).map((a) => ({ nombre: `águila ${a.id}`, r: 0.6, donde: (t: number) => posicionAguila(a, t) })),
        ...(p.gallos ?? []).map((g) => ({ nombre: `gallo ${g.id}`, r: 0.4, donde: (t: number) => posicionGallo(g, t) })),
        ...(p.cuervos ?? []).map((c) => ({ nombre: `cuervo ${c.id}`, r: 0.4, donde: (t: number) => posicionCuervo(c, t) })),
        ...p.murcielagos.map((b) => ({ nombre: `${b.recta ? "rat penat" : "murciélago"} ${b.id}`, r: 0.25, donde: (t: number) => posicionMurcielago(b, t) })),
      ];
      const choques: string[] = [];
      for (const a of animales) {
        for (let t = 0; t < 120; t += 0.1) {
          const q = a.donde(t);
          if (dentroDeSaliente(m.suelo, q.x, q.y, q.z, a.r)) {
            choques.push(`${a.nombre} en t=${t.toFixed(1)}`);
            break;
          }
        }
      }
      expect(choques).toEqual([]);
    }, 30_000); // sigue a unos 120 animales 2 minutos: con todas las pruebas a la vez, tarda
  }
});

describe('los que vuelan pasan entre los peldaños, por donde se sube (decisión 099)', () => {
  // Gabi: al esquivar iban por delante de los salientes y ya no tocaban a nadie.
  for (const semilla of [1, 2, 3]) {
    it(`semilla ${semilla}: cada águila, gallo, cuervo y rat penat pasa a la altura del cuerpo por encima de un peldaño`, () => {
      const m = crearMundo(semilla);
      const p = m.peligros;
      const animales: { nombre: string; donde: (t: number) => { x: number; y: number; z: number } }[] = [
        ...(p.aguilas ?? []).map((a) => ({ nombre: `águila ${a.id}`, donde: (t: number) => posicionAguila(a, t) })),
        ...(p.gallos ?? []).map((g) => ({ nombre: `gallo ${g.id}`, donde: (t: number) => posicionGallo(g, t) })),
        ...(p.cuervos ?? []).map((c) => ({ nombre: `cuervo ${c.id}`, donde: (t: number) => posicionCuervo(c, t) })),
        ...p.murcielagos.filter((b) => b.recta).map((b) => ({ nombre: `rat penat ${b.id}`, donde: (t: number) => posicionMurcielago(b, t) })),
      ];
      expect(animales.length).toBeGreaterThan(40);
      const lejos: string[] = [];
      for (const a of animales) {
        let pasa = false;
        for (let t = 0; t < 60 && !pasa; t += 0.1) {
          const q = a.donde(t);
          const debajo = m.suelo(q.x, q.z, q.y);
          // Con un peldaño justo debajo, a la altura del cuerpo de quien está de pie en él (su centro, a 0,9 m).
          if (q.y - debajo >= 0.6 && q.y - debajo <= 1.9 && (m.suelo.grosor?.(q.x, q.z, debajo) ?? 0) > 0) pasa = true;
        }
        if (!pasa) lejos.push(a.nombre);
      }
      expect(lejos).toEqual([]);
    }, 30_000);
  }
});
