import { describe, expect, it } from 'vitest';
import { crearEscalador } from '../jugador/control.ts';
import { llegadaPortalElCairo } from '../reglas/elCairo.ts';
import { aMundoElCairo } from '../reglas/elCairoMarco.ts';
import { llegadaPortalLondres } from '../reglas/londres.ts';
import { aMundoLondres } from '../reglas/londresMarco.ts';
import { llegadaMadrid } from '../reglas/madrid.ts';
import { crearMundo } from '../reglas/mundo.ts';
import { llegadaPortalNuevaYork } from '../reglas/nuevaYork.ts';
import { aMundoNuevaYork } from '../reglas/nuevaYorkMarco.ts';
import { crearPantallas } from '../reglas/pantallas.ts';
import { aMundoParis } from '../reglas/paris.ts';
import { llegadaPortalParis } from '../reglas/portalParis.ts';
import { llegadaPortalRoma } from '../reglas/roma.ts';
import { aMundoRoma } from '../reglas/romaMarco.ts';
import { esconditesCiudad, sitioDePieza } from '../reglas/sello.ts';
import { llegadaValencia } from '../reglas/valencia.ts';
import { aMundoTokio, llegadaPortalTokio } from '../reglas/tokio.ts';
import { aMundoRio, llegadaPortalRio } from '../reglas/rio.ts';
import { aMundoMarrakech, llegadaPortalMarrakech } from '../reglas/marrakech.ts';
import { aMundoMachuPicchu, llegadaPortalMachuPicchu } from '../reglas/machuPicchu.ts';
import { aMundoRusia, llegadaPortalRusia } from '../reglas/rusia.ts';
import { aMundoGrecia, llegadaPortalGrecia } from '../reglas/grecia.ts';
import { aMundoChina, llegadaPortalChina } from '../reglas/china.ts';
import { aMundoIndia, llegadaPortalIndia } from '../reglas/india.ts';
import { aMundoMexico, llegadaPortalMexico } from '../reglas/mexico.ts';
import { aMundoSidney, llegadaPortalSidney } from '../reglas/sidney.ts';
import { crearCompanero, guiarA, pasoCompanero } from './companero.ts';

/** Dónde se aparece al llegar a cada ciudad (en el mundo, con su altura). */
function llegadas(): Record<number, { x: number; y: number; z: number }> {
  const w = (f: (x: number, z: number) => { x: number; z: number }, l: { x: number; y: number; z: number }) => ({ ...f(l.x, l.z), y: l.y });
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

describe('el lobo te lleva a la pieza del Sello (decisión 111)', () => {
  it('desde la llegada, a cada escondite de cada pantalla (con el jugador detrás de él)', { timeout: 180_000 }, () => {
    const m = crearMundo(1);
    const desde = llegadas();
    for (const p of crearPantallas(m)) {
      let objetivos = esconditesCiudad(p.indice).map((e) => ({ pista: e.pista, x: e.x, y: p.base, z: e.z }));
      let l = desde[p.indice];
      if (objetivos.length === 0) {
        const pz = sitioDePieza(1, p, m.suelo, m.limite, m.tramos[0]);
        objetivos = [{ pista: pz.pista, x: pz.x, y: pz.y - 1, z: pz.z }];
        l = p.salida(0);
      }
      for (const o of objetivos) {
        const j = crearEscalador(l!.x, l!.y, l!.z);
        const c = crearCompanero(l!.x - 1, l!.y, l!.z);
        guiarA(c, o);
        let llega = false;
        for (let t = 0; t < 60 * 120 && !llega; t++) {
          llega = pasoCompanero(c, j, m.suelo, m.limite, 1 / 60, []).enLaGuia === true;
          // El jugador va detrás del lobo, a 3 m (en línea recta, como un fantasma).
          const e = c.cuerpo;
          const d = Math.hypot(e.x - j.x, e.z - j.z);
          if (d > 3) {
            j.x += ((e.x - j.x) / d) * Math.min(d - 3, 0.12);
            j.z += ((e.z - j.z) / d) * Math.min(d - 3, 0.12);
            j.y = e.y;
          }
        }
        expect(llega, `${p.nombre}, ${o.pista}`).toBe(true);
      }
    }
  });
});
