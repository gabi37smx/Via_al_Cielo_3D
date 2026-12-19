import { describe, expect, it } from 'vitest';
import { MAX_GRUPOS, apuntarGrupo, encontrarPieza, leerGrupos, leerExpedicion, llegarACapitulo, nuevaExpedicion, selloCompleto, tienePieza } from './expedicion.ts';

describe('el progreso de la Expedición (decisión 110)', () => {
  it('empieza en la cueva, sin piezas', () => {
    expect(nuevaExpedicion(42)).toEqual({ semilla: 42, alcanzada: 0, piezas: [], completada: false });
  });

  it('se llega a capítulos más altos (nunca baja) y se encuentran piezas sin repetir', () => {
    let e = nuevaExpedicion(1);
    e = llegarACapitulo(e, 3);
    e = llegarACapitulo(e, 1);
    expect(e.alcanzada).toBe(3);
    e = encontrarPieza(e, 2);
    e = encontrarPieza(e, 0);
    e = encontrarPieza(e, 2);
    expect(e.piezas).toEqual([0, 2]);
    expect(tienePieza(e, 2)).toBe(true);
    expect(tienePieza(e, 1)).toBe(false);
    expect(llegarACapitulo(e, 25).alcanzada).toBe(11);
  });

  it('el Sello está completo con las 12', () => {
    let e = llegarACapitulo(nuevaExpedicion(1), 11);
    for (let i = 0; i < 11; i++) e = encontrarPieza(e, i);
    expect(selloCompleto(e)).toBe(false);
    expect(selloCompleto(encontrarPieza(e, 11))).toBe(true);
  });

  it('lo guardado se lee y se limpia; si no vale, no hay Expedición', () => {
    expect(leerExpedicion(null)).toBeNull();
    expect(leerExpedicion('{roto')).toBeNull();
    expect(leerExpedicion('{"alcanzada":3}')).toBeNull(); // sin torre
    const e = leerExpedicion(JSON.stringify({ semilla: 5, alcanzada: 4.7, piezas: [1, 1, 3, 7, -1, 'x'], completada: true }));
    // Las piezas de capítulos a los que no se ha llegado, fuera; completada, solo con las 12.
    expect(e).toEqual({ semilla: 5, alcanzada: 4, piezas: [1, 3], completada: false });
  });
});

describe('la comida del lobo, guardada (decisión 137)', () => {
  it('se recuerda en qué ciudad comió; si no vale, como si no hubiera comido', () => {
    const e = { ...nuevaExpedicion(1), alcanzada: 5 };
    expect(leerExpedicion(JSON.stringify({ ...e, comio: 4 }))).toEqual({ ...e, comio: 4 });
    for (const comio of [9, -1, 'tres', 2.5]) expect(leerExpedicion(JSON.stringify({ ...e, comio }))).toEqual(e);
  });
});

describe('las Expediciones en grupo guardadas (decisión 135)', () => {
  const grupo = (semilla: number, con: string[], hora: number) => ({ ...nuevaExpedicion(semilla), con, hora });

  it('cada torre, una vez, con los nombres de todos los que han jugado en ella', () => {
    let lista = apuntarGrupo([], grupo(1, ['Ana'], 10));
    lista = apuntarGrupo(lista, grupo(2, ['Luis'], 20));
    lista = apuntarGrupo(lista, { ...grupo(1, ['Eva'], 30), piezas: [0] });
    expect(lista.map((g) => g.semilla)).toEqual([1, 2]);
    expect(lista[0]).toMatchObject({ piezas: [0], con: ['Eva', 'Ana'] });
  });

  it('solo las últimas, y de la más nueva a la más vieja', () => {
    let lista: ReturnType<typeof leerGrupos> = [];
    for (let i = 0; i < MAX_GRUPOS + 3; i++) lista = apuntarGrupo(lista, grupo(i, [], i));
    expect(lista).toHaveLength(MAX_GRUPOS);
    expect(leerGrupos(JSON.stringify([...lista].reverse()))).toEqual(lista);
  });

  it('lo que no vale, fuera', () => {
    expect(leerGrupos(null)).toEqual([]);
    expect(leerGrupos('{')).toEqual([]);
    expect(leerGrupos(JSON.stringify([7, null, { semilla: 'x' }, { semilla: 3, con: [1, 'Ana'] }]))).toEqual([{ ...nuevaExpedicion(3), con: ['Ana'], hora: 0 }]);
  });
});
