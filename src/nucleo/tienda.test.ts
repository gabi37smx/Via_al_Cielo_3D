import { describe, expect, it } from 'vitest';
import { recolocarEnPaleta } from '../jugador/paleta.ts';
import { ES } from '../idiomas/es.ts';
import { CARTERA_VACIA, CATALOGO, DE_ESCALAR, MAX_MONEDAS, PARTES, PRECIOS, aLaVista, cambiosDeLook, colorMochila, comprar, conPrenda, eventoAbierto, leerCartera, leerLook, ponerse, prendasDeLook, sumarMonedas } from './tienda.ts';

describe('la tienda de aspectos (decisión 109)', () => {
  it('cada artículo tiene id único y su parte; los colores, el precio de su parte; los estilos, de 60 a 150 y su nombre', () => {
    expect(new Set(CATALOGO.map((a) => a.id)).size).toBe(CATALOGO.length);
    for (const a of CATALOGO) {
      expect(a.id.startsWith(`${a.parte}-`)).toBe(true);
      if (a.color) {
        expect(a.id).toBe(`${a.parte}-${a.color}`);
        expect(a.precio).toBe(PRECIOS[a.parte as keyof typeof PRECIOS]);
      } else {
        // La cuerda y los piolets, lo caro (decisión 143): que cueste comprarlos.
        const caro = DE_ESCALAR.includes(a.parte);
        expect(a.precio).toBeGreaterThanOrEqual(caro ? 600 : 60);
        expect(a.precio).toBeLessThanOrEqual(caro ? 1000 : 150);
        expect(ES, a.id).toHaveProperty(`estilo_${a.id.replace('-', '_')}`);
      }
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

  it('la cuerda y los piolets (decisión 143) se llevan a la vez, se ven y se pueden quitar', () => {
    let c = comprar(comprar({ ...CARTERA_VACIA, monedas: 1700 }, 'cuerda-escalada').cartera, 'piolets-acero').cartera;
    expect(c.monedas).toBe(100);
    expect(c.puesto).toEqual({ cuerda: 'cuerda-escalada', piolets: 'piolets-acero' });
    expect(prendasDeLook(c.puesto)).toEqual(['cuerda-escalada', 'piolets-acero']);
    expect(leerLook(c.puesto)).toEqual(c.puesto);
    c = ponerse(c, 'cuerda', null);
    expect(c.puesto.cuerda).toBeUndefined();
    expect(c.compradas).toContain('cuerda-escalada');
  });

  it('los eventos (decisión 138): Navidad, del 1 de diciembre al 6 de enero, los dos incluidos', () => {
    const abierto = (d: string) => eventoAbierto('navidad', new Date(`${d}T12:00`));
    expect(['2026-12-01', '2026-12-19', '2026-12-31', '2027-01-01', '2027-01-06'].every(abierto)).toBe(true);
    expect(['2026-11-30', '2027-01-07', '2027-07-15'].some(abierto)).toBe(false);
  });

  it('lo de Navidad solo se ve y se compra en sus fechas, pero lo comprado es para siempre', () => {
    const dic = new Date('2026-12-19T12:00');
    const feb = new Date('2027-02-10T12:00');
    const id = 'gorro-papanoel';
    const rico = { ...CARTERA_VACIA, monedas: 500 };
    expect(comprar(rico, id, feb)).toEqual({ cartera: rico, resultado: 'fueraDeFecha' });
    const { cartera, resultado } = comprar(rico, id, dic);
    expect(resultado).toBe('comprado');
    const ids = (compradas: string[], d: Date) => aLaVista(compradas, d).map((a) => a.id);
    expect(ids([], dic)).toContain(id);
    expect(ids([], feb)).not.toContain(id);
    expect(ids(cartera.compradas, feb)).toContain(id);
    // Y, quitado en febrero, se lo vuelve a poner.
    const quitado = ponerse(cartera, 'gorro', null);
    expect(quitado.puesto.gorro).toBeUndefined();
    expect(ponerse(quitado, 'gorro', id).puesto.gorro).toBe(id);
    // Fuera de las fechas no se queda ninguna parte vacía.
    for (const parte of PARTES) expect(aLaVista([], feb).some((a) => a.parte === parte), parte).toBe(true);
  });

  it('el casco (o el tinte) va debajo del gorro: al ponértelo, el gorro se quita; lo demás se combina', () => {
    const look = { gorro: 'gorro-lana', cara: 'cara-sol', cuello: 'cuello-capa', dibujo: 'dibujo-lobo', lobo: 'lobo-gafas' };
    expect(conPrenda(look, 'cabeza', 'cabeza-verde')).toEqual({ ...look, gorro: undefined, cabeza: 'cabeza-verde' });
    expect(conPrenda({ cabeza: 'cabeza-verde' }, 'gorro', 'gorro-lana')).toEqual({ cabeza: 'cabeza-verde', gorro: 'gorro-lana' });
    // Para el muñeco, lo que tiene forma; lo del lobo, en el lobo.
    expect(prendasDeLook(look)).toEqual(['dibujo-lobo', 'gorro-lana', 'cara-sol', 'cuello-capa']);
    expect(leerLook(look)).toEqual(look);
    expect(cambiosDeLook('escalador', look)).toEqual([]);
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
