import { describe, expect, it } from 'vitest';
import { duenoDelLobo, estadoAlEntrar, estadoInicial, fundir, gastarRescate, iguales, leerEstadoGrupo, llamarAlLobo, quienFalta, rescatesGastados, tocaViajar, type DelGrupo, type EstadoGrupo } from './grupo.ts';

const con = (capitulo: number, mas: Partial<EstadoGrupo> = {}): EstadoGrupo => ({ ...estadoInicial(capitulo), ...mas });
const uno = (id: string, estado: EstadoGrupo): DelGrupo => ({ id, nombre: id, estado });

describe('La Expedición en grupo (decisión 135)', () => {
  it('las piezas son de todos, llegue lo que llegue antes', () => {
    const a = con(3, { piezas: [0, 2] });
    const b = con(3, { piezas: [1, 2], portal: 4 });
    const c = con(3, { piezas: [3] });
    expect(fundir(a, [b, c]).piezas).toEqual([0, 1, 2, 3]);
    expect(fundir(a, [c, b])).toEqual(fundir(a, [b, c]));
    // Repetido no cambia nada (si no, los dos se lo estarían publicando sin parar).
    const junto = fundir(a, [b, c]);
    expect(iguales(fundir(junto, [b, c, junto]), junto)).toBe(true);
  });

  it('el hueso del lobo vale para todos, y la 1.5.0, que no lo manda, sigue entrando (decisión 137)', () => {
    expect(fundir(con(4), [con(4, { comio: 4 }), con(4, { comio: 3 })]).comio).toBe(4);
    expect(estadoAlEntrar([con(5, { comio: 5 })]).comio).toBe(5);
    expect(iguales(con(4), con(4, { comio: 4 }))).toBe(false);
    const { comio: _, ...deAntes } = con(4);
    expect(leerEstadoGrupo(deAntes)).toEqual(con(4));
    expect(leerEstadoGrupo(con(4, { comio: 99 }))).toBeNull();
  });

  it('dónde está cada uno y si está listo solo lo dice él', () => {
    const f = fundir(con(3), [con(4, { listo: 4 })]);
    expect(f.capitulo).toBe(3);
    expect(f.listo).toBe(-1);
  });

  it('se cambia de ciudad cuando están listos todos', () => {
    const yo = con(4, { listo: 4 });
    const ana = uno('ana', con(4, { listo: 4 }));
    const luis = uno('luis', con(4));
    expect(tocaViajar(yo, [ana, luis])).toBe(false);
    expect(quienFalta(yo, [ana, luis]).map((m) => m.id)).toEqual(['luis']);
    expect(tocaViajar(yo, [ana, uno('luis', con(4, { listo: 4 }))])).toBe(true);
    // Si Luis se va de la sala, no se le espera.
    expect(tocaViajar(yo, [ana])).toBe(true);
    // Solo en la sala: en cuanto está listo.
    expect(tocaViajar(yo, [])).toBe(true);
    expect(tocaViajar(con(4), [])).toBe(false);
  });

  it('haber estado listo en una ciudad no vale para la siguiente', () => {
    expect(tocaViajar(con(5, { listo: 4 }), [uno('ana', con(5, { listo: 5 }))])).toBe(false);
  });

  it('si alguien ya se ha ido, los demás van detrás aunque no estén listos', () => {
    expect(tocaViajar(con(4), [uno('ana', con(5))])).toBe(true);
    expect(quienFalta(con(4, { listo: 4 }), [uno('ana', con(5))])).toEqual([]);
  });

  it('la cueva, la grieta y la montaña son el mismo sitio: nadie arrastra a nadie', () => {
    expect(tocaViajar(con(0), [uno('ana', con(2, { listo: 2 }))])).toBe(false);
    // Ana, en la avioneta, espera a quien sigue en la cueva.
    expect(quienFalta(con(2, { listo: 2 }), [uno('luis', con(0))]).map((m) => m.id)).toEqual(['luis']);
    expect(tocaViajar(con(2, { listo: 2 }), [uno('luis', con(0))])).toBe(false);
    expect(tocaViajar(con(0), [uno('ana', con(3))])).toBe(true);
  });

  it('en la última ciudad no hay más viaje', () => {
    expect(tocaViajar(con(19, { listo: 19 }), [])).toBe(false);
  });

  it('quien entra tarde empieza donde va el grupo y con sus piezas', () => {
    const e = estadoAlEntrar([con(5, { piezas: [0, 3], portal: 4 }), con(4, { piezas: [1] })]);
    expect(e).toMatchObject({ capitulo: 5, piezas: [0, 1, 3], portal: 4, listo: -1 });
    expect(estadoAlEntrar([con(2), con(1)]).capitulo).toBe(1);
    expect(estadoAlEntrar([]).capitulo).toBe(0);
  });

  it('un lobo para el grupo: va con quien lo llamó el último, o con el primero', () => {
    expect(duenoDelLobo(null, ['ana', 'luis'])).toBe('ana');
    const l = llamarAlLobo(null, 'luis', 4);
    expect(duenoDelLobo(l, ['ana', 'luis'])).toBe('luis');
    expect(duenoDelLobo(l, ['ana'])).toBe('ana');
    expect(duenoDelLobo(null, [])).toBeNull();
    // Los dos a la vez: todos eligen al mismo.
    const a = con(4, { lobo: llamarAlLobo(l, 'ana', 4) });
    const b = con(4, { lobo: llamarAlLobo(l, 'luis', 4) });
    expect(fundir(a, [b]).lobo).toEqual(fundir(b, [a]).lobo);
  });

  it('si se va quien lo lleva, vuelve con quien lo tenía antes, aunque ya no sea el primero de la sala (decisión 155)', () => {
    // Iba con Ana (la primera) sin que lo llamara nadie; lo llama Beto y se va. A Ana se le cortó la conexión: ahora va detrás de Carla.
    const l = llamarAlLobo(null, 'beto', 4, 'ana');
    expect(duenoDelLobo(l, ['ana', 'carla', 'beto'])).toBe('beto');
    expect(duenoDelLobo(l, ['carla', 'ana'])).toBe('ana');
    expect(duenoDelLobo(l, ['carla'])).toBe('carla');
    // De mano en mano: vuelve hacia atrás, sin repetir a nadie.
    const m = llamarAlLobo(llamarAlLobo(l, 'carla', 4, 'beto'), 'ana', 4, 'carla');
    expect(m.previos).toEqual(['carla', 'beto']);
    expect(duenoDelLobo(m, ['beto', 'carla'])).toBe('carla');
    // Rescatar no se lo quita a quien iba antes.
    expect(gastarRescate(m, 'ana', 4).previos).toEqual(['carla', 'beto']);
    // Con alguien de la 1.12.0, que no lo manda: se queda lo que se sabe, en el orden que llegue.
    const viejo = con(4, { lobo: { ...l, previos: [] } });
    expect(fundir(viejo, [con(4, { lobo: l })]).lobo).toEqual(l);
    expect(fundir(con(4, { lobo: l }), [viejo]).lobo).toEqual(l);
    const { previos: _, ...sin } = l;
    expect(leerEstadoGrupo({ ...con(4), lobo: sin })?.lobo).toEqual({ ...l, previos: [] });
  });

  it('sus rescates son los del grupo: llamarlo no los devuelve; la ciudad siguiente, sí', () => {
    const l = gastarRescate(null, 'ana', 5);
    expect(rescatesGastados(l, 5)).toBe(1);
    expect(rescatesGastados(llamarAlLobo(l, 'luis', 5), 5)).toBe(1);
    expect(rescatesGastados(l, 6)).toBe(0);
    expect(gastarRescate(l, 'ana', 6).gastados).toBe(1);
  });

  it('no se fía de lo que llega de la red', () => {
    const bueno = con(3, { piezas: [0, 1], lobo: { dueno: 'ana', vez: 2, capitulo: 3, gastados: 1, previos: ['luis'] } });
    expect(leerEstadoGrupo(JSON.parse(JSON.stringify(bueno)))).toEqual(bueno);
    for (const malo of [
      null,
      'hola',
      {},
      { ...bueno, capitulo: 20 },
      { ...bueno, capitulo: 1.5 },
      { ...bueno, listo: -2 },
      { ...bueno, piezas: [99] },
      { ...bueno, piezas: 'todas' },
      { ...bueno, lobo: { dueno: '', vez: 1, capitulo: 0, gastados: 0 } },
      { ...bueno, lobo: { dueno: 'ana', vez: Infinity, capitulo: 0, gastados: 0 } },
      { ...bueno, lobo: { dueno: 'ana', vez: 1, capitulo: 0, gastados: 0, previos: [7] } },
    ])
      expect(leerEstadoGrupo(malo)).toBeNull();
  });
});
