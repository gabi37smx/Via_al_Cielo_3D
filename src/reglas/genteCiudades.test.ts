import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config.ts';
import { LUGARES_CON_GENTE, centroGente, sitioGente } from './genteCiudades.ts';
import { GENTE, crearLibre, generarGente, posePersona, sitiosDeCola } from './gente.ts';
import { crearMundo } from './mundo.ts';
import { crearPantallas } from './pantallas.ts';
import { chocaPuesto, vendedorDe } from './vendedores.ts';

const giro = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
/** Cuánta gente hay en cada una: la de Rusia (con dos casetas, sus puesteros y tres bancos) es la que más. */
const CUANTOS: Record<string, number> = { valencia: 46, madrid: 46, paris: 41, londres: 41, nuevayork: 42, roma: 41, elcairo: 45, tokio: 41, rio: 41, sidney: 41, marrakech: 45, machupicchu: 41, rusia: 52, grecia: 51, china: 51, india: 52, mexico: 52 };

describe('la gente de las ciudades (decisión 149)', () => {
  const SEMILLAS = [1, 2, 3];
  const mundos = SEMILLAS.map((s) => crearMundo(s));
  const pantallas = crearPantallas(mundos[0]!);

  it('hay en todas las ciudades, y en la cueva, la grieta y la montaña, no', () => {
    expect(LUGARES_CON_GENTE).toEqual(Object.keys(CUANTOS));
    expect(pantallas.filter((p) => p.lugar !== 'montana').map((p) => p.lugar)).toEqual(LUGARES_CON_GENTE);
    expect(sitioGente('montana', mundos[0]!)).toBeNull();
    expect(centroGente('montana')).toBeNull();
  });

  describe.each(LUGARES_CON_GENTE)('%s', (lugar) => {
    const casos = mundos.map((m) => {
      const sitio = sitioGente(lugar, m)!;
      const libre = crearLibre(sitio);
      return { m, sitio, libre, grupos: generarGente(m.semilla, sitio, libre) };
    });
    const { x: cx, z: cz } = centroGente(lugar)!;
    const pantalla = pantallas.find((p) => p.lugar === lugar)!;

    it('sale toda la gente, con sus colas, sus corrillos y sus miradores en sitio libre', () => {
      for (const { m, sitio, libre, grupos } of casos) {
        expect(sitio.indice).toBe(pantalla.indice);
        expect(sitio.y).toBe(pantalla.base);
        expect(grupos.reduce((a, g) => a + g.personas.length, 0), `semilla ${m.semilla}`).toBe(CUANTOS[lugar]);
        for (const tipo of ['cola', 'familia', 'turistas', 'charla', 'paseo'] as const) expect(grupos.some((g) => g.tipo === tipo), tipo).toBe(true);
        for (const c of sitio.corrillos) expect(libre(c.x, c.z, 1.1), `corrillo (${c.x}, ${c.z})`).toBe(true);
        for (const q of [...sitio.puestos, sitio.vendedor!].flatMap(sitiosDeCola)) expect(libre(q.x, q.z), `cola (${q.x}, ${q.z})`).toBe(true);
        for (const q of sitio.miradores) expect(libre(q.x, q.z, 1), `mirador (${q.x}, ${q.z})`).toBe(true);
      }
    });

    it('nadie atraviesa nada (ni el puesto del vendedor) ni anda por donde se empieza a subir', () => {
      const y = pantalla.base;
      const v = vendedorDe(pantalla.indice, y)!;
      const primero = pantalla.apoyos[0]!;
      const r = CONFIG.escalador.radio;
      let peor = 0;
      for (const { m, grupos } of casos) {
        for (const g of grupos) {
          if (g.asiento > 0) continue; // sentados o detrás de su mostrador
          for (const puesto of g.rutaPuesto ? [false, true] : [false]) {
            const { dura } = (puesto && g.rutaPuesto) || g.ruta;
            for (let i = 0; i < g.personas.length; i++) {
              for (let k = 0; k < dura; k += 0.5) {
                const p = posePersona(g, i, k, puesto);
                const w = { x: p.x + cx, z: p.z + cz };
                const donde = () => `${g.tipo} ${i}, semilla ${m.semilla}, a los ${k} s: (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`;
                if (Math.abs(m.suelo(w.x, w.z, y + 0.3) - y) > 0.06) expect.fail(`fuera del suelo: ${donde()}`);
                const q = { ...w };
                m.limite(q, y);
                chocaPuesto(v, q, y);
                // El límite cuenta con lo gordo que es el escalador: como mucho rozan esa franja, nunca la cosa.
                const d = Math.hypot(q.x - w.x, q.z - w.z);
                if (d > r * 0.6) expect.fail(`choca (${d.toFixed(2)} m): ${donde()}`);
                peor = Math.max(peor, d);
                if (Math.hypot(w.x - primero.x, w.z - primero.z) < 3) expect.fail(`en la subida: ${donde()}`);
              }
            }
          }
        }
      }
      expect(peor).toBeLessThanOrEqual(r * 0.6);
    });

    it('andan sin saltos ni giros de golpe', () => {
      for (const g of casos[0]!.grupos) {
        let antes = posePersona(g, 0, 0);
        for (let k = 1; k < 30 * 120; k++) {
          const p = posePersona(g, 0, k / 30);
          if (Math.hypot(p.x - antes.x, p.z - antes.z) * 30 > 5 || giro(p.rumbo, antes.rumbo) > 0.26) expect.fail(`${g.tipo}, a los ${k / 30} s`);
          antes = p;
        }
      }
    });

    it('en La Expedición, la primera cola va al puesto del vendedor: siempre hay uno en cada sitio', () => {
      const { sitio, grupos } = casos[0]!;
      const cola = grupos.filter((g) => g.rutaPuesto);
      expect(cola).toHaveLength(GENTE.cola.personas);
      for (let turno = 0; turno < 12; turno++) {
        const poses = cola.map((g) => posePersona(g, 0, turno * GENTE.cola.turno + 4, true));
        for (const q of sitiosDeCola(sitio.vendedor!)) expect(poses.filter((p) => Math.hypot(p.x - q.x, p.z - q.z) < 0.05)).toHaveLength(1);
      }
    });
  });
});
