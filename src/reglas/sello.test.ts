import { describe, expect, it } from 'vitest';
import { aMundoElCairo } from './elCairoMarco.ts';
import { llegadaPortalElCairo } from './elCairo.ts';
import { aMundoLondres } from './londresMarco.ts';
import { llegadaPortalLondres } from './londres.ts';
import { llegadaMadrid } from './madrid.ts';
import { crearMundo } from './mundo.ts';
import { aMundoNuevaYork } from './nuevaYorkMarco.ts';
import { llegadaPortalNuevaYork } from './nuevaYork.ts';
import { crearPantallas } from './pantallas.ts';
import { aMundoParis } from './paris.ts';
import { llegadaPortalParis } from './portalParis.ts';
import { llegadaPortalRoma } from './roma.ts';
import { aMundoRoma } from './romaMarco.ts';
import { esconditesCiudad, recorrerAndando, SELLO, sitioDePieza, sueloLibre, tocaPieza } from './sello.ts';
import { llegadaValencia } from './valencia.ts';
import { aMundoTokio, llegadaPortalTokio } from './tokio.ts';
import { aMundoRio, llegadaPortalRio } from './rio.ts';
import { aMundoMarrakech, llegadaPortalMarrakech } from './marrakech.ts';
import { aMundoMachuPicchu, llegadaPortalMachuPicchu } from './machuPicchu.ts';
import { aMundoRusia, llegadaPortalRusia } from './rusia.ts';
import { aMundoGrecia, llegadaPortalGrecia } from './grecia.ts';
import { aMundoChina, llegadaPortalChina } from './china.ts';
import { aMundoIndia, llegadaPortalIndia } from './india.ts';
import { aMundoMexico, llegadaPortalMexico } from './mexico.ts';
import { aMundoSidney, llegadaPortalSidney } from './sidney.ts';

const SEMILLAS = [1, 42, 2026];

/** Dónde se aparece al llegar a cada ciudad (en el mundo). */
function llegadas(): Record<number, { x: number; z: number }> {
  const w = (f: (x: number, z: number) => { x: number; z: number }, l: { x: number; z: number }) => f(l.x, l.z);
  return {
    3: llegadaValencia(),
    4: llegadaMadrid(),
    5: w(aMundoParis, llegadaPortalParis()),
    6: w(aMundoLondres, llegadaPortalLondres()),
    7: w(aMundoNuevaYork, llegadaPortalNuevaYork()),
    8: w(aMundoRoma, llegadaPortalRoma()),
    9: w(aMundoElCairo, llegadaPortalElCairo()),
    10: w(aMundoTokio, llegadaPortalTokio()),
    11: w(aMundoRio, llegadaPortalRio()),
    12: w(aMundoSidney, llegadaPortalSidney()),
    13: w(aMundoMarrakech, llegadaPortalMarrakech()),
    14: w(aMundoMachuPicchu, llegadaPortalMachuPicchu()),
    15: w(aMundoRusia, llegadaPortalRusia()),
    16: w(aMundoGrecia, llegadaPortalGrecia()),
    17: w(aMundoChina, llegadaPortalChina()),
    18: w(aMundoIndia, llegadaPortalIndia()),
    19: w(aMundoMexico, llegadaPortalMexico()),
  };
}

describe('las piezas del Sello (decisiones 110 y 111)', () => {
  it('hay una en cada una de las 20 pantallas: en su suelo de abajo, fuera de todo, con su pista', () => {
    for (const s of SEMILLAS) {
      const m = crearMundo(s);
      const pantallas = crearPantallas(m);
      expect(pantallas.length).toBe(SELLO.piezas);
      for (const p of pantallas) {
        const pieza = sitioDePieza(s, p, m.suelo, m.limite, m.tramos[0]);
        const suelo = m.suelo(pieza.x, pieza.z, pieza.y);
        expect(suelo, `${p.nombre}: se pisa debajo`).toBeCloseTo(pieza.y - SELLO.altura, 5);
        expect(Math.abs(suelo - p.base), `${p.nombre}: en el suelo de abajo`).toBeLessThanOrEqual(SELLO.margenAltura);
        expect(m.limite({ x: pieza.x, z: pieza.z }, suelo + 0.1), `${p.nombre}: no está dentro de nada`).toBeNull();
        if (esconditesCiudad(p.indice).length > 0) expect(esconditesCiudad(p.indice).map((e) => e.pista), `${p.nombre}: en uno de sus escondites`).toContain(pieza.pista);
      }
    }
  });

  it('en la cueva, detrás de una estalagmita a la que se llega andando, lejos de la salida', () => {
    for (const s of SEMILLAS) {
      const m = crearMundo(s);
      const p = crearPantallas(m)[0]!;
      const pieza = sitioDePieza(s, p, m.suelo, m.limite, m.tramos[0]);
      expect(pieza.pista).toBe('estalagmita');
      const salida = p.salida(0);
      expect(recorrerAndando(salida, p.base, m.suelo, m.limite).llega(pieza.x, pieza.z)).toBe(true);
      expect(Math.hypot(pieza.x - salida.x, pieza.z - salida.z)).toBeGreaterThan(8);
    }
  });

  it('cada escondite de las ciudades se pisa, se llega andando desde la salida y no se ve desde la llegada', { timeout: 240_000 }, () => {
    const m = crearMundo(1);
    const desde = llegadas();
    for (const p of crearPantallas(m)) {
      const escondites = esconditesCiudad(p.indice);
      if (escondites.length === 0) continue;
      const salida = p.salida(0);
      const alcance = Math.max(...escondites.map((e) => Math.hypot(e.x - salida.x, e.z - salida.z))) + 10;
      const grande = recorrerAndando(salida, p.base, m.suelo, m.limite, alcance, 1);
      const l = desde[p.indice]!;
      for (const e of escondites) {
        const nombre = `${p.nombre}, ${e.pista}`;
        const g = sueloLibre(e.x, e.z, p.base, m.suelo, m.limite);
        expect(g, `${nombre}: se puede estar`).not.toBeNull();
        // Andando: desde el escondite, a pasos finos (cabe por pasillos estrechos), se sale a donde llega el recorrido desde la salida.
        const cerca = recorrerAndando({ x: e.x, y: g!, z: e.z }, p.base, m.suelo, m.limite, 14, 0.25);
        expect(
          cerca.casillas.some((c) => grande.llega(c.x, c.z)),
          `${nombre}: se llega andando`,
        ).toBe(true);
        // Tapado: entre la llegada y el escondite hay algo que choca (a la altura del cuerpo).
        const d = Math.hypot(e.x - l.x, e.z - l.z);
        let tapado = false;
        for (let k = 1; k < d - 0.4 && !tapado; k += 0.25) tapado = m.limite({ x: l.x + ((e.x - l.x) * k) / d, z: l.z + ((e.z - l.z) * k) / d }, p.base + 0.1) !== null;
        expect(tapado, `${nombre}: no se ve desde la llegada`).toBe(true);
      }
    }
  });

  it('la misma torre, el mismo sitio; las torres reparten los escondites', () => {
    const a = crearMundo(7);
    const pa = crearPantallas(a)[5]!;
    const b = crearMundo(7);
    expect(sitioDePieza(7, crearPantallas(b)[5]!, b.suelo, b.limite)).toEqual(sitioDePieza(7, pa, a.suelo, a.limite));
    // Con varias torres salen escondites distintos en la misma ciudad.
    const pistas = new Set(
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((s) => {
        const m = crearMundo(s);
        return sitioDePieza(s, crearPantallas(m)[6]!, m.suelo, m.limite).pista;
      }),
    );
    expect(pistas.size).toBeGreaterThan(1);
  });

  it('se coge al pasar cerca', () => {
    const pieza = { pantalla: 0, x: 0, y: 1, z: 0 };
    expect(tocaPieza(pieza, { x: 0.5, y: 0.9, z: 0 })).toBe(true);
    expect(tocaPieza(pieza, { x: 2, y: 0.9, z: 0 })).toBe(false);
  });
});
