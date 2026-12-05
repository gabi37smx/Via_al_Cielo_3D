import { describe, expect, it } from 'vitest';
import { recolocarEnPaleta } from '../jugador/paleta.ts';
import { CARTERA_VACIA, CATALOGO, MAX_MONEDAS, PRECIOS, cambiosDeLook, colorMochila, comprar, leerCartera, leerLook, ponerse, sumarMonedas } from './tienda.ts';

describe('la tienda de aspectos (decisión 109)', () => {
  it('cada artículo tiene id único, su parte y el precio de su parte', () => {
    expect(new Set(CATALOGO.map((a) => a.id)).size).toBe(CATALOGO.length);
    for (const a of CATALOGO) {
      expect(a.id).toBe(`${a.parte}-${a.color}`);
      expect(a.precio).toBe(PRECIOS[a.parte]);
    }
  });

  it('se compra si llegan las monedas, se resta el precio y se lo pone', () => {
    const c = { ...CARTERA_VACIA, monedas: 100 };
    const { cartera, resultado } = comprar(c, 'ropa-rojo');
    expect(resultado).toBe('comprado');
    expect(cartera.monedas).toBe(100 - PRECIOS.ropa);
    expect(cartera.compradas).toEqual(['ropa-rojo']);
    expect(cartera.puesto.ropa).toBe('ropa-rojo');
    expect(comprar(cartera, 'ropa-rojo').resultado).toBe('yaLoTienes');
    expect(comprar({ ...CARTERA_VACIA, monedas: 10 }, 'ropa-rojo').resultado).toBe('faltan');
    expect(comprar(c, 'ropa-dorado').resultado).toBe('noExiste');
  });

  it('solo se pone lo comprado; con null vuelve a lo de serie', () => {
    let c = comprar({ ...CARTERA_VACIA, monedas: 200 }, 'cabeza-verde').cartera;
    c = ponerse(c, 'cabeza', 'cabeza-rosa'); // no comprado: no cambia
    expect(c.puesto.cabeza).toBe('cabeza-verde');
    c = ponerse(c, 'cabeza', null);
    expect(c.puesto.cabeza).toBeUndefined();
    c = ponerse(c, 'cabeza', 'cabeza-verde');
    expect(c.puesto.cabeza).toBe('cabeza-verde');
    c = ponerse(c, 'ropa', 'cabeza-verde'); // de otra parte: no
    expect(c.puesto.ropa).toBeUndefined();
  });

  it('las monedas se suman, sin pasar del máximo', () => {
    expect(sumarMonedas(CARTERA_VACIA, 3).monedas).toBe(3);
    expect(sumarMonedas({ ...CARTERA_VACIA, monedas: MAX_MONEDAS }, 5).monedas).toBe(MAX_MONEDAS);
  });

  it('lo guardado estropeado o tramposo se lee como vacío o se limpia', () => {
    expect(leerCartera(null)).toEqual(CARTERA_VACIA);
    expect(leerCartera('{roto')).toEqual(CARTERA_VACIA);
    const c = leerCartera(JSON.stringify({ monedas: -5.5, compradas: ['ropa-rojo', 'ropa-rojo', 'inventado', 3], puesto: { ropa: 'ropa-rojo', cabeza: 'cabeza-verde', mochila: 'ropa-rojo' } }));
    expect(c.monedas).toBe(0);
    expect(c.compradas).toEqual(['ropa-rojo']);
    // La cabeza verde no está comprada y la ropa roja no es una mochila: fuera.
    expect(c.puesto).toEqual({ ropa: 'ropa-rojo' });
  });

  it('el look que llega por la red: solo artículos de verdad y en su parte', () => {
    expect(leerLook({ ropa: 'ropa-rojo', mochila: 'mochila-verde' })).toEqual({ ropa: 'ropa-rojo', mochila: 'mochila-verde' });
    expect(leerLook({ ropa: 'mochila-verde', cabeza: '<script>' })).toEqual({});
    expect(leerLook('hola')).toEqual({});
  });

  it('vestir: la ropa del escalador (mono azul, 1,1) pasa al color comprado en el torso y los brazos, no en las piernas', () => {
    const cambios = cambiosDeLook('escalador', { ropa: 'ropa-rojo' });
    const u = 1.5 / 16; // el centro de la casilla 1,1
    const v = 1.5 / 4;
    const [u2, v2] = recolocarEnPaleta(u, v, 'torso', cambios);
    expect([Math.floor(u2 * 16), Math.floor(v2 * 4)]).toEqual([14, 2]);
    expect(recolocarEnPaleta(u, v, 'leg-left', cambios)).toEqual([u, v]);
  });

  it('vestir: la escaladora cambia su ropa rosa (8,1, 6,1 y 7,1) y su pelo (3,2); la mochila no es un color de la paleta', () => {
    const cambios = cambiosDeLook('escaladora', { ropa: 'ropa-verde', cabeza: 'cabeza-negro', mochila: 'mochila-rojo' });
    expect(cambios.map((c) => `${c.de.columna},${c.de.fila}`)).toEqual(['8,1', '6,1', '7,1', '3,2']);
    expect(colorMochila({ mochila: 'mochila-rojo' })).toMatch(/^#/);
    expect(colorMochila({})).toBeNull();
    expect(cambiosDeLook('escalador', {})).toEqual([]);
  });
});
