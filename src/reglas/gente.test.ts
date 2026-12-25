import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config.ts';
import { GENTE, crearLibre, crearMultitud, generarGente, hayFlash, pasoMultitud, posePersona, sitiosDeCola, type Estorbo } from './gente.ts';
import { ZONA_GENTE_RUSIA, sitioGenteRusia } from './genteRusia.ts';
import { SAN_BASILIO, SUELO_RUSIA, alturaSueloRusiaLocal, enPistaRusia, generarSanBasilio, limiteRusiaLocal } from './rusia.ts';

const giro = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

describe('la gente de la Plaza Roja (decisión 148)', () => {
  const t = generarSanBasilio(7);
  const sitio = sitioGenteRusia(t);
  const libre = crearLibre(sitio);
  const grupos = generarGente(7, sitio, libre);
  const SEMILLAS = [1, 2, 3, 4, 5, 6, 7, 8];

  it('hay de todo en todas las semillas, 52 personas, y con la misma semilla salen los mismos', () => {
    for (const s of SEMILLAS) {
      const g = generarGente(s, sitio, libre);
      const n = g.reduce((a, q) => a + q.personas.length, 0);
      expect(n, `semilla ${s}`).toBe(52);
      for (const tipo of ['cola', 'familia', 'turistas', 'charla', 'sentados', 'paseo', 'vendedor'] as const) expect(g.some((q) => q.tipo === tipo), `${tipo}, semilla ${s}`).toBe(true);
      expect(g.some((q) => q.personas.some((p) => p.nino))).toBe(true);
      const ids = g.flatMap((q) => q.personas.map((p) => p.id));
      expect(new Set(ids).size).toBe(ids.length);
    }
    expect(generarGente(7, sitio, libre)).toEqual(grupos);
  });

  it('nadie atraviesa nada: siempre sobre el suelo, fuera de lo que choca, del hielo y de la subida', () => {
    for (const s of SEMILLAS) {
      for (const g of generarGente(s, sitio, libre)) {
        if (g.asiento > 0) continue; // sentados en su banco o dentro de su caseta
        for (const puesto of g.rutaPuesto ? [false, true] : [false]) {
          const dura = (puesto && g.rutaPuesto ? g.rutaPuesto : g.ruta).dura;
          for (let i = 0; i < g.personas.length; i++) {
            for (let k = 0; k < dura; k += 0.5) {
              const p = posePersona(g, i, k, puesto);
              const donde = `${g.tipo} ${i}, semilla ${s}, a los ${k} s: (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`;
              expect(alturaSueloRusiaLocal(t, p.x, p.z, SUELO_RUSIA + 0.3), donde).toBeCloseTo(SUELO_RUSIA, 6);
              const q = { x: p.x, z: p.z };
              limiteRusiaLocal(t, q, SUELO_RUSIA);
              // El límite cuenta con lo gordo que es el escalador: como mucho rozan esa franja, nunca la cosa.
              expect(Math.hypot(q.x - p.x, q.z - p.z), donde).toBeLessThan(CONFIG.escalador.radio * 0.5);
              expect(enPistaRusia(p.x, p.z), donde).toBe(false);
              expect(p.z, donde).toBeLessThan(-SAN_BASILIO.abajo - 8);
            }
          }
        }
      }
    }
  });

  it('andan sin saltos ni giros de golpe, a paso de paseo', () => {
    for (const g of grupos) {
      for (let i = 0; i < g.personas.length; i++) {
        let antes = posePersona(g, i, 0);
        for (let k = 1; k < 60 * 100; k++) {
          const p = posePersona(g, i, k / 60);
          expect(Math.hypot(p.x - antes.x, p.z - antes.z) * 60, `${g.tipo} ${i}`).toBeLessThan(5);
          expect(giro(p.rumbo, antes.rumbo), `${g.tipo} ${i}`).toBeLessThan(0.13);
          antes = p;
        }
      }
    }
  });

  it('la cola: siempre hay uno en cada sitio (en la caseta y, en La Expedición, en el puesto), y uno comprando', () => {
    const colas = grupos.filter((g) => g.tipo === 'cola');
    const N = GENTE.cola.personas;
    expect(colas).toHaveLength(2 * N);
    for (const [cola, conPuesto, puesto] of [[colas.slice(0, N), false, sitio.puestos[0]!], [colas.slice(0, N), true, sitio.vendedor!], [colas.slice(N), false, sitio.puestos[1]!], [colas.slice(N), true, sitio.puestos[1]!]] as const) {
      const sitios = sitiosDeCola(puesto);
      for (const q of sitios) expect(libre(q.x, q.z)).toBe(true);
      for (const g of cola) expect(((conPuesto && g.rutaPuesto) || g.ruta).dura).toBeCloseTo(GENTE.cola.personas * GENTE.cola.turno, 6);
      for (let turno = 0; turno < 12; turno++) {
        const s = turno * GENTE.cola.turno + 4;
        const poses = cola.map((g) => posePersona(g, 0, s, conPuesto));
        for (const q of sitios) expect(poses.filter((p) => Math.hypot(p.x - q.x, p.z - q.z) < 0.05)).toHaveLength(1);
        expect(poses.filter((p) => p.gesto === 'compra')).toHaveLength(1);
        expect(poses.some((p) => p.comida)).toBe(true);
      }
    }
  });

  it('la mitad del mostrador queda libre para que compres tú', () => {
    const v = sitio.vendedor!;
    const lado = (p: { x: number; z: number }) => (p.x - v.x) * Math.cos(v.orientacion) - (p.z - v.z) * Math.sin(v.orientacion);
    for (const q of sitiosDeCola(v)) expect(lado(q)).toBeGreaterThan(0.5);
  });

  it('hacen fotos con flash, y en el retrato uno se aleja y los demás se ponen de espaldas al monumento', () => {
    let flashes = 0;
    let retratos = 0;
    for (const s of SEMILLAS) {
      for (const g of generarGente(s, sitio, libre)) {
        for (let k = 0; k < g.ruta.dura; k += 0.1) {
          const p = posePersona(g, 0, k);
          if (hayFlash(p)) flashes++;
          if (p.fotografo && hayFlash(p)) {
            retratos++;
            const otro = posePersona(g, 1, k);
            expect(Math.hypot(p.x - otro.x, p.z - otro.z)).toBeGreaterThan(1.8);
            expect(giro(p.rumbo, otro.rumbo)).toBeCloseTo(Math.PI, 1);
          }
        }
      }
    }
    expect(flashes).toBeGreaterThan(20);
    expect(retratos).toBeGreaterThan(0);
  });

  it('se apartan de quien corre hacia ellos: nunca los atraviesas; y luego vuelven a su sitio', () => {
    for (const v of [3, CONFIG.escalador.velocidad, CONFIG.escalador.velocidadCorrerSolo]) {
      const m = crearMultitud(grupos);
      for (let k = 0; k < 60; k++) pasoMultitud(m, 20 + k / 60, 1 / 60, [], libre);
      // Una persona del corrillo (está quieta): se le corre encima, de frente.
      const e = m.find((q) => q.grupo.tipo === 'charla')!;
      const o: Estorbo = { x: e.pose.x, z: e.pose.z - 6, vx: 0, vz: v };
      let cerca = Infinity;
      let s = 21;
      for (let k = 0; k < (12 / v) * 60; k++) {
        o.z += v / 60;
        s += 1 / 60;
        pasoMultitud(m, s, 1 / 60, [o], libre);
        for (const q of m) if (q.grupo.asiento === 0) cerca = Math.min(cerca, Math.hypot(q.pose.x - o.x, q.pose.z - o.z));
      }
      expect(cerca, `a ${v} m/s`).toBeGreaterThan(0.55);
      for (let k = 0; k < 60 * 8; k++) pasoMultitud(m, (s += 1 / 60), 1 / 60, [], libre);
      expect(Math.hypot(e.dx, e.dz)).toBeLessThan(0.3);
    }
  });

  it('entre ellos tampoco se atraviesan (casi nunca se tocan), y apartándose no se meten en nada', () => {
    const m = crearMultitud(grupos);
    let pares = 0;
    let encima = 0;
    for (let k = 0; k < 30 * 60; k++) {
      pasoMultitud(m, k / 30, 1 / 30, [{ x: Math.sin(k / 300) * 25, z: -120 + Math.cos(k / 210) * 45, vx: 2, vz: 2 }], libre);
      if (k < 60 || k % 5) continue;
      for (let i = 0; i < m.length; i++) {
        const a = m[i]!;
        if (a.grupo.asiento === 0) expect(libre(a.pose.x, a.pose.z), `${a.grupo.tipo} (${a.pose.x}, ${a.pose.z})`).toBe(true);
        for (let j = 0; j < i; j++) {
          const b = m[j]!;
          if (a.grupo === b.grupo) continue;
          pares++;
          if (Math.hypot(a.pose.x - b.pose.x, a.pose.z - b.pose.z) < 0.4) encima++;
        }
      }
    }
    expect(encima / (pares / m.length / m.length)).toBeLessThan(m.length * m.length * 0.001);
  });

  it('la zona deja libre la subida, y crear a toda la gente es rápido', () => {
    expect(ZONA_GENTE_RUSIA.z1).toBeLessThan(-SAN_BASILIO.abajo - 8);
    const a = performance.now();
    generarGente(3, sitioGenteRusia(t));
    const ms = performance.now() - a;
    const m = crearMultitud(grupos);
    const b = performance.now();
    for (let k = 0; k < 600; k++) pasoMultitud(m, k / 60, 1 / 60, [{ x: 0, z: -120, vx: 6, vz: 0 }], libre);
    console.log(`gente: ${ms.toFixed(0)} ms; cada paso, ${((performance.now() - b) / 600).toFixed(3)} ms`);
    expect(ms).toBeLessThan(3000);
  });
});
