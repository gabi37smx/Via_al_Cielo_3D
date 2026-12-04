import { describe, expect, it } from 'vitest';
import { crearMundo } from './mundo.ts';
import { aMundoElCairo, ESFINGE, SUELO_EL_CAIRO } from './elCairo.ts';
import { acortarConChoques, acortarDeLugar, metidoEnAlgo, trepandoParaCamara } from './vistaCamara.ts';
import { SUELO_MADRID, aMundoMadrid } from './madrid.ts';
import { SUELO_LONDRES, aMundoLondres } from './londres.ts';

// El lobo probador (4-dic) vio la cámara dentro de la Esfinge: en las ciudades sin lo suyo no había nada que la apartara (decisión 093).
describe('la cámara no se mete en lo macizo de las ciudades', () => {
  const m = crearMundo(1);
  const punto = (x: number, h: number, z: number) => ({ ...aMundoElCairo(x, z), y: SUELO_EL_CAIRO + h });
  const centro = { x: (ESFINGE.x0 + ESFINGE.x1) / 2, z: (ESFINGE.z0 + ESFINGE.z1) / 2 };

  it('dentro de la Esfinge está metida; delante de ella, no', () => {
    const p = punto(centro.x, 3, centro.z);
    expect(metidoEnAlgo(m, p.x, p.y, p.z)).toBe(true);
    const fuera = punto(centro.x, 3, ESFINGE.z1 + 6);
    expect(metidoEnAlgo(m, fuera.x, fuera.y, fuera.z)).toBe(false);
  });

  it('con el escalador junto a la Esfinge y la cámara detrás, dentro de ella, se acerca hasta quedar fuera', () => {
    const mira = punto(centro.x, 1.2, ESFINGE.z1 + 2);
    const camara = punto(centro.x, 1.8, ESFINGE.z1 - 5);
    const t = acortarConChoques(m, mira, camara);
    expect(t).toBeGreaterThan(0);
    expect(t).toBeLessThan(0.45);
    const c = { x: mira.x + (camara.x - mira.x) * t, y: mira.y + (camara.y - mira.y) * t, z: mira.z + (camara.z - mira.z) * t };
    expect(metidoEnAlgo(m, c.x, c.y, c.z)).toBe(false);
    // Y el juego lo usa en El Cairo (antes no había nada).
    expect(acortarDeLugar(m.ladera, mira.x, mira.z, m)?.(mira, camara)).toBe(t);
  });

  it('en campo abierto, la cámara se queda a su distancia', () => {
    expect(acortarConChoques(m, punto(0, 1.2, -260), punto(0, 1.8, -267))).toBe(1);
  });
});

describe('cuándo trepa, para la cámara (decisión 102)', () => {
  it('desde 2,5 m sobre el suelo de cada pantalla: en la cueva, en Madrid y en Londres', () => {
    expect(trepandoParaCamara(5, 1, 0)).toBe(false);
    expect(trepandoParaCamara(5, 3, 0)).toBe(true);
    const m = aMundoMadrid(-40, 0);
    expect(trepandoParaCamara(m.x, SUELO_MADRID + 2, m.z)).toBe(false);
    expect(trepandoParaCamara(m.x, SUELO_MADRID + 3, m.z)).toBe(true);
    const l = aMundoLondres(0, -40);
    expect(trepandoParaCamara(l.x, SUELO_LONDRES + 1, l.z)).toBe(false);
    expect(trepandoParaCamara(l.x, SUELO_LONDRES + 60, l.z)).toBe(true);
  });
});
