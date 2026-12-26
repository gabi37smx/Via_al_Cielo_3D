import { describe, expect, it } from 'vitest';
import { crearEscalador, pasoEscalador } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { lugarEn } from './madrid.ts';
import { crearMundo } from './mundo.ts';
import { BASE_PANTALLA, ESCENARIOS, PUESTOS, altoDePantalla } from './torre.ts';
import {
  ESTRELLAS,
  PUNTOS_DE_CONTROL,
  alturasDeControl,
  apoyoDeControl,
  bloqueDe,
  bloques,
  cierraBloque,
  crearPantallas,
  debeRescatar,
  haLlegado,
  puntoDeControl,
  sitioDeReaparicion,
  tiposDePartida,
  tocaEstrella,
} from './pantallas.ts';

const SEMILLAS = [1, 7, 42];

describe('las pantallas de la carrera (decisión 048)', () => {
  it('van seguidas: cada una empieza donde acaba la anterior y sube 220 m (las ciudades, 150; decisión 097)', () => {
    for (const s of SEMILLAS) {
      const ps = crearPantallas(crearMundo(s));
      expect(ps.map((p) => p.nombre)).toEqual(ESCENARIOS.slice(0, ps.length));
      ps.forEach((p, i) => {
        expect(p.indice).toBe(i);
        expect(p.meta - p.base).toBeCloseTo(altoDePantalla(i));
        expect(p.base).toBe(BASE_PANTALLA[i]);
        if (i > 0) expect(p.base).toBe(ps[i - 1]!.meta);
      });
      expect(ps.map((p) => p.transicion)).toEqual(['ninguna', 'ninguna', 'avioneta', 'tren', 'portal', 'portalLondres', 'portalNuevaYork', 'portalRoma', 'portalElCairo', 'portalTokio', 'portalRio', 'portalSidney', 'portalMarrakech', 'portalMachuPicchu', 'portalRusia', 'portalGrecia', 'portalChina', 'portalIndia', 'portalMexico', 'ninguna']);
    }
  });

  it('cada puesto sale de pie en el suelo de su pantalla, sin chocar con nada y separado de los demás', () => {
    for (const s of SEMILLAS) {
      const m = crearMundo(s);
      for (const p of crearPantallas(m)) {
        const salidas = Array.from({ length: PUESTOS }, (_, puesto) => p.salida(puesto));
        for (const sal of salidas) {
          expect(m.suelo(sal.x, sal.z, sal.y + 0.05), `${p.nombre}`).toBeCloseTo(sal.y, 6);
          expect(m.limite({ x: sal.x, z: sal.z }, sal.y), `${p.nombre}`).toBeNull();
          expect(lugarEn(sal.x, sal.z)).toBe(p.lugar);
        }
        // Separados de TODOS los demás (con 8 van en dos filas: decisión 108).
        for (let i = 0; i < salidas.length; i++) for (let j = 0; j < i; j++) expect(Math.hypot(salidas[i]!.x - salidas[j]!.x, salidas[i]!.z - salidas[j]!.z), `${p.nombre} ${i}-${j}`).toBeGreaterThan(1.5);
      }
    }
  });

  it('en el punto de meta se está de pie y cuenta como llegada; en la salida, no', () => {
    for (const s of SEMILLAS) {
      const m = crearMundo(s);
      for (const p of crearPantallas(m)) {
        const pm = p.puntoDeMeta;
        expect(m.suelo(pm.x, pm.z, pm.y + 0.05), p.nombre).toBeCloseTo(p.meta, 6);
        // También a 1,5 m a cada lado (en z): ahí pone `juego.irAMeta(±1,5)` a los dos de la prueba en red.
        for (const lado of [-1.5, 1.5]) expect(m.suelo(pm.x, pm.z + lado, pm.y + 0.05), `${p.nombre} ${lado}`).toBeCloseTo(p.meta, 6);
        const e = crearEscalador(pm.x, pm.y, pm.z);
        expect(haLlegado(p, e)).toBe(true);
        const sal = p.salida(0);
        expect(haLlegado(p, crearEscalador(sal.x, sal.y, sal.z))).toBe(false);
      }
    }
  });

  it('cuatro tramos por pantalla (cada 55 m; en las ciudades, cada 37,5 m), cada uno en un sitio donde se está de pie', () => {
    for (const s of SEMILLAS) {
      const m = crearMundo(s);
      for (const p of crearPantallas(m)) {
        const alturas = alturasDeControl(p);
        const cada = (p.meta - p.base) / 4;
        expect(alturas.map((h) => h - p.base)).toEqual([cada, 2 * cada, 3 * cada]);
        for (const h of alturas) {
          const a = apoyoDeControl(p, h)!;
          expect(a, `${p.nombre} ${h}`).toBeDefined();
          expect(a.y).toBeLessThanOrEqual(h + 1e-9);
          expect(a.y).toBeGreaterThan(h - 8);
          expect(m.suelo(a.x, a.z, a.y + 0.01), `${p.nombre} ${h}`).toBeCloseTo(a.y, 6);
        }
      }
    }
  });

  it('el punto de control que cuenta y dónde se reaparece', () => {
    const p = crearPantallas(crearMundo(7))[2]!; // la ladera: de 440 a 660
    expect(puntoDeControl(p, 450)).toBe(440);
    expect(puntoDeControl(p, 495)).toBe(495);
    expect(puntoDeControl(p, 659)).toBe(605);
    // Si no llega ni a la base (venía de una etapa en la que no llegó): la base.
    expect(puntoDeControl(p, 300)).toBe(440);
    expect(sitioDeReaparicion(p, 450, 1)).toEqual({ x: p.salida(1).x, y: p.salida(1).y, z: p.salida(1).z });
    expect(sitioDeReaparicion(p, 560, 1).y).toBeLessThanOrEqual(550);
  });

  it('el rescate: cayendo y más de 20 m por debajo del último control pasado', () => {
    const p = crearPantallas(crearMundo(7))[0]!;
    const e = crearEscalador(0, 120, 0);
    e.enSuelo = false;
    e.vy = -10;
    e.y = 110 - PUNTOS_DE_CONTROL.rescateBajo + 0.5;
    expect(debeRescatar(p, e, 115)).toBe(false);
    e.y = 110 - PUNTOS_DE_CONTROL.rescateBajo - 0.5;
    expect(debeRescatar(p, e, 115)).toBe(true);
    // De pie, o subiendo, no.
    expect(debeRescatar(p, { ...e, vy: 3 }, 115)).toBe(false);
    expect(debeRescatar(p, { ...e, enSuelo: true }, 115)).toBe(false);
    // Sin haber pasado ningún control, no.
    expect(debeRescatar(p, { ...e, y: 10 }, 40)).toBe(false);
  });

  it('las pantallas van en bloques de 3', () => {
    expect(bloques(4)).toEqual([[0, 1, 2], [3]]);
    expect(bloques(5)).toEqual([[0, 1, 2], [3, 4]]);
    expect(bloques(6)).toEqual([[0, 1, 2], [3, 4, 5]]);
    expect([0, 2, 3, 5, 26].map(bloqueDe)).toEqual([0, 0, 1, 1, 8]);
  });

  it('una etapa cierra bloque si la siguiente es de otro bloque o es la última', () => {
    expect([0, 1, 2, 3].map((_, e) => cierraBloque([0, 1, 2, 3], e))).toEqual([false, false, true, true]);
    expect(cierraBloque([3], 0)).toBe(true);
  });

  it('tipos de partida con 4 pantallas: una Rápida por bloque, las Copas apagadas y la Maratón con todo', () => {
    const tipos = tiposDePartida(4);
    const ver = (id: string) => tipos.find((t) => t.id === id)!;
    expect(ver('rapida-0')).toMatchObject({ nombre: 'Rápida · Naturaleza', pantallas: [0, 1, 2], disponible: true });
    expect(ver('rapida-1')).toMatchObject({ nombre: 'Rápida · España y París', pantallas: [3], disponible: true });
    expect(ver('copa-origen').disponible).toBe(false);
    expect(ver('copa-origen').pantallas).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(ver('maraton')).toMatchObject({ pantallas: [0, 1, 2, 3], disponible: true });
    // Con las 9 primeras hechas, la Copa Origen ya se puede jugar.
    expect(tiposDePartida(9).find((t) => t.id === 'copa-origen')!.disponible).toBe(true);
    expect(tiposDePartida(27).every((t) => t.disponible)).toBe(true);
  });
});

describe('las estrellas de cima', () => {
  it('tres en cada meta, flotando sobre el suelo de la meta, cada una más alta', () => {
    for (const s of SEMILLAS) {
      const m = crearMundo(s);
      for (const p of crearPantallas(m)) {
        expect(p.estrellas).toHaveLength(3);
        p.estrellas.forEach((e, i) => {
          expect(m.suelo(e.x, e.z, p.meta + 0.05), `${p.nombre} ${i}`).toBeCloseTo(p.meta, 6);
          expect(e.y - p.meta).toBeCloseTo(ESTRELLAS.alturas[i]!);
          expect(lugarEn(e.x, e.z)).toBe(p.lugar);
        });
        // Separadas: hay que ir de una a otra.
        for (let i = 1; i < 3; i++) expect(Math.hypot(p.estrellas[i]!.x - p.estrellas[i - 1]!.x, p.estrellas[i]!.z - p.estrellas[i - 1]!.z)).toBeGreaterThan(5);
      }
    }
  });

  /** Debajo de la estrella, en la meta, salta (y en lo más alto, doble salto si `doble`): ¿la coge? */
  function laCoge(cual: number, doble: boolean): boolean {
    const m = crearMundo(7);
    const p = crearPantallas(m)[0]!;
    const s = p.estrellas[cual]!;
    const e = crearEscalador(s.x, p.meta, s.z);
    e.enSuelo = true;
    const QUIETO = { moverX: 0, moverY: 0, saltar: false, giroCamara: 0 };
    pasoEscalador(e, { ...QUIETO, saltar: true }, m.suelo, PASO, m.limite);
    let dobleHecho = false;
    for (let i = 0; i < 240; i++) {
      if (tocaEstrella(e, s)) return true;
      const saltar = doble && !dobleHecho && e.vy <= 0;
      if (saltar) dobleHecho = true;
      pasoEscalador(e, { ...QUIETO, saltar }, m.suelo, PASO, m.limite);
      if (e.enSuelo && i > 5) break;
    }
    return false;
  }

  it('las dos primeras se cogen con un salto; la más alta, solo con doble salto', () => {
    expect(laCoge(0, false)).toBe(true);
    expect(laCoge(1, false)).toBe(true);
    expect(laCoge(2, false)).toBe(false);
    expect(laCoge(2, true)).toBe(true);
  });

  it('de pie debajo no se coge ninguna (hay que saltar)', () => {
    const p = crearPantallas(crearMundo(7))[0]!;
    for (const s of p.estrellas) expect(tocaEstrella({ x: s.x, y: p.meta, z: s.z }, s)).toBe(false);
  });
});
