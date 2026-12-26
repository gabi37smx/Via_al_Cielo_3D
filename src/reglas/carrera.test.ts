import { describe, expect, it } from 'vitest';
import { PASO, repartirTiempo } from '../nucleo/bucle.ts';
import {
  CARRERA,
  cierre,
  clasificar,
  crearCarrera,
  crearCorredor,
  empezarCuentaAtras,
  etapaAcabada,
  formatearTiempo,
  lideresDelBloque,
  pasoCarrera,
  pasoCorredor,
  ponerEnEtapa,
  puntosDeEtapa,
  quedaDeCierre,
  queHacerConSalida,
  recuperarReloj,
  sePuedeMover,
  type Participante,
  type SucesoCarrera,
} from './carrera.ts';
import { crearMundo } from './mundo.ts';
import { crearPantallas, haLlegado } from './pantallas.ts';

const mundo = crearMundo(7);
const cueva = crearPantallas(mundo)[0]!;
const tramo = mundo.tramos[0]!;
const suelo = mundo.suelo;
const SIN_PELIGROS = { fragmentos: [], murcielagos: [] };
const QUIETO = { moverX: 0, moverY: 0, saltar: false, giroCamara: 0 };

describe('cuenta atrás y salida', () => {
  it('espera quieto, cuenta 3-2-1 en 3 s y da la salida a la vez para todos', () => {
    const c = crearCarrera();
    expect(c.fase).toBe('esperando');
    expect(sePuedeMover(c)).toBe(false);

    const sucesos: SucesoCarrera[] = [...empezarCuentaAtras(c, 1)];
    let pasos = 0;
    while (c.fase === 'cuentaAtras') {
      expect(sePuedeMover(c)).toBe(false);
      sucesos.push(...pasoCarrera(c, PASO));
      pasos++;
    }
    expect(sucesos).toEqual([
      { tipo: 'numero', numero: 3 },
      { tipo: 'numero', numero: 2 },
      { tipo: 'numero', numero: 1 },
      { tipo: 'salida' },
    ]);
    expect(pasos).toBe(CARRERA.cuentaAtras * 60);
    expect(c.fase).toBe('enCurso');
    expect(sePuedeMover(c)).toBe(true);
  });

  it('el reloj de carrera cuenta desde la salida, paso a paso', () => {
    const c = crearCarrera();
    empezarCuentaAtras(c, 1);
    while (c.fase === 'cuentaAtras') pasoCarrera(c, PASO);
    for (let i = 0; i < 600; i++) pasoCarrera(c, PASO);
    expect(c.tiempo).toBeCloseTo(10, 6);
  });
});

describe('el reloj de un ordenador lento (decisión 154)', () => {
  /** El reloj de la carrera tras `segundos` de verdad, desde que se da la salida, a `fps` fotogramas por segundo. */
  function reloj(fps: number, segundos: number) {
    const c = crearCarrera();
    empezarCuentaAtras(c, 1);
    let acumulado = 0;
    for (let i = 0; i < Math.round(segundos * fps); i++) {
      const r = repartirTiempo(acumulado, 1 / fps);
      acumulado = r.resto;
      if (r.perdido > 0) recuperarReloj(c, r.perdido);
      for (let k = 0; k < r.pasos; k++) pasoCarrera(c, PASO);
    }
    return c.tiempo;
  }

  it('a 60, a 7 o a 2 fotogramas por segundo, marca lo mismo', () => {
    for (const fps of [60, 30, 7, 2]) expect(Math.abs(reloj(fps, 33) - 30), `${fps} fps`).toBeLessThan(0.05);
  });

  it('la cuenta atrás tampoco se alarga: si se acaba en el tirón, da la salida y el resto va al reloj', () => {
    const c = crearCarrera();
    empezarCuentaAtras(c, 1);
    expect(recuperarReloj(c, 1.5)).toEqual([{ tipo: 'numero', numero: 2 }]);
    expect(recuperarReloj(c, 4)).toEqual([{ tipo: 'salida' }]);
    expect(c.tiempo).toBeCloseTo(2.5, 9);
  });

  it('en la espera, entre etapas y acabada, el reloj no se mueve', () => {
    for (const fase of ['esperando', 'entreEtapas', 'terminada'] as const) {
      const c = { ...crearCarrera(), fase, tiempo: 12 };
      expect(recuperarReloj(c, 3)).toEqual([]);
      expect(c.tiempo).toBe(12);
    }
  });
});

describe('reaparición', () => {
  it('con la vida a 0 no se acaba: a los 3 s reaparece en el punto de control con la vida llena', () => {
    const c = crearCorredor(cueva, 0);
    // Ya pasó el control de 55 m, le queda poca vida y cae 100 m al suelo (−30).
    c.partida.alturaMaxima = 70;
    c.partida.vida = 10;
    Object.assign(c.escalador, { x: 0, y: 100, z: 0, enSuelo: false, alturaMaxima: 100 });
    let pasos = 0;
    let reaparecio = false;
    let caido = false;
    for (; pasos < 1000 && !reaparecio; pasos++) {
      const r = pasoCorredor(c, QUIETO, cueva, suelo, SIN_PELIGROS, 0, PASO);
      if (r.jugadas.some((j) => j.tipo === 'fin')) {
        caido = true;
        pasos = 0; // desde aquí se cuentan los 3 s
      }
      reaparecio = r.reaparecio;
    }
    expect(caido).toBe(true);
    expect(reaparecio).toBe(true);
    expect(pasos * PASO).toBeCloseTo(CARRERA.reaparicion, 1);
    expect(c.partida.vida).toBe(100);
    expect(c.partida.terminada).toBe(false);
    expect(c.escalador.y).toBeGreaterThan(45);
    expect(c.escalador.y).toBeLessThanOrEqual(55);
  });

  it('llega a la meta al ponerse de pie en el rellano, y apunta su tiempo una sola vez', () => {
    const c = crearCorredor(cueva, 0);
    c.escalador.x = 11;
    c.escalador.z = 0;
    c.escalador.y = tramo.rellano + 0.5;
    c.escalador.enSuelo = false;
    let llegadas = 0;
    for (let i = 0; i < 60; i++) if (pasoCorredor(c, QUIETO, cueva, suelo, SIN_PELIGROS, 80 + i * PASO, PASO).llego) llegadas++;
    expect(llegadas).toBe(1);
    expect(haLlegado(cueva, c.escalador)).toBe(true);
    expect(c.llegada).toBeGreaterThan(80);
    expect(c.llegada).toBeLessThan(81);
  });
});

describe('rescate en los puntos de control (decisión 048)', () => {
  /** Ha pasado el control de 110 m y cae desde 112 m. */
  function cayendo(rescate: boolean) {
    const c = crearCorredor(cueva, 0);
    c.partida.alturaMaxima = 120;
    Object.assign(c.escalador, { x: 0, y: 112, z: 0, enSuelo: false, alturaMaxima: 112 });
    let rescatado = 0;
    let volvio = -1;
    let caida = 0;
    for (let i = 0; i < 900 && volvio < 0; i++) {
      const r = pasoCorredor(c, QUIETO, cueva, suelo, SIN_PELIGROS, 0, PASO, { rescate });
      if (r.rescatado) rescatado = i;
      if (r.reaparecio) volvio = i;
      caida = Math.max(caida, r.sucesos.aterrizaje);
      if (!rescate && c.escalador.enSuelo) break;
    }
    return { c, rescatado, volvio, caida };
  }

  it('en la carrera, cayendo 20 m por debajo del último control le recoge y a los 2 s vuelve a él, sin daño', () => {
    const { c, rescatado, volvio, caida } = cayendo(true);
    expect(rescatado).toBeGreaterThan(0);
    expect((volvio - rescatado) * PASO).toBeCloseTo(CARRERA.rescate, 1);
    expect(caida).toBe(0);
    expect(c.partida.vida).toBe(100);
    expect(c.escalador.y).toBeLessThanOrEqual(110);
    expect(c.escalador.y).toBeGreaterThan(100);
    expect(suelo(c.escalador.x, c.escalador.z, c.escalador.y + 0.01)).toBe(c.escalador.y);
  });

  it('jugando solo (sin rescate) la caída es una caída', () => {
    const { rescatado, caida } = cayendo(false);
    expect(rescatado).toBe(0);
    expect(caida).toBeGreaterThan(90);
  });

  it('sin haber pasado ningún control no hay rescate', () => {
    const c = crearCorredor(cueva, 0);
    c.partida.alturaMaxima = 40;
    Object.assign(c.escalador, { x: 0, y: 40, z: 0, enSuelo: false, alturaMaxima: 40 });
    let rescates = 0;
    for (let i = 0; i < 300 && !c.escalador.enSuelo; i++) if (pasoCorredor(c, QUIETO, cueva, suelo, SIN_PELIGROS, 0, PASO, { rescate: true }).rescatado) rescates++;
    expect(rescates).toBe(0);
  });

  it('al empezar otra etapa se va a su salida, con la vida que llevaba', () => {
    const grieta = crearPantallas(mundo)[1]!;
    const c = crearCorredor(cueva, 2);
    c.partida.vida = 40;
    c.llegada = 95;
    ponerEnEtapa(c, grieta);
    const s = grieta.salida(2);
    expect(c.escalador.x).toBeCloseTo(s.x);
    expect(c.escalador.y).toBe(grieta.base);
    expect(c.llegada).toBeNull();
    expect(c.partida.vida).toBe(40);
  });
});

describe('clasificación', () => {
  const p = (id: string, persona = true): Participante => ({ id, nombre: id, persona });
  const todos = [p('ana'), p('beto'), p('roca', false), p('carla')];

  it('primero los que llegan, por tiempo; detrás los demás, por altura', () => {
    const filas = clasificar(todos, [{ id: 'beto', tiempo: 95, orden: 0 }, { id: 'roca', tiempo: 90, orden: 1 }], new Map([['ana', 150], ['carla', 180]]));
    expect(filas.map((f) => f.id)).toEqual(['roca', 'beto', 'carla', 'ana']);
    expect(filas.map((f) => f.puesto)).toEqual([1, 2, 3, 4]);
    expect(filas[2]!.tiempo).toBeNull();
  });

  it('empate exacto: gana quien se supo antes (lo decide el anfitrión)', () => {
    const filas = clasificar(todos, [{ id: 'carla', tiempo: 90, orden: 5 }, { id: 'ana', tiempo: 90, orden: 2 }], new Map());
    expect(filas[0]!.id).toBe('ana');
  });

  it('la etapa se acaba cuando llegan todas las personas que siguen en la sala', () => {
    const presentes = new Set(['ana', 'beto', 'carla']);
    const llegadas = [{ id: 'ana', tiempo: 90, orden: 0 }, { id: 'beto', tiempo: 95, orden: 1 }];
    expect(etapaAcabada(todos, presentes, llegadas, 96)).toBe(false); // falta Carla
    expect(etapaAcabada(todos, new Set(['ana', 'beto']), llegadas, 96)).toBe(true); // Carla se fue
    expect(etapaAcabada(todos, presentes, [...llegadas, { id: 'carla', tiempo: 99, orden: 2 }], 99)).toBe(true);
  });

  it('la cuenta atrás de cierre: la mitad de lo que tardó el primero, entre 30 y 60 s', () => {
    expect(cierre(40)).toBe(30); // muy rápido: como poco 30 s
    expect(cierre(90)).toBe(45);
    expect(cierre(200)).toBe(60); // muy lento: como mucho 60 s
    expect(quedaDeCierre([], 50)).toBeNull();
    expect(quedaDeCierre([{ id: 'ana', tiempo: 90, orden: 0 }], 100)).toBeCloseTo(35);
  });

  it('los del ordenador no hace falta esperarlos, y al acabarse el cierre se pasa de etapa', () => {
    const presentes = new Set(['ana', 'beto', 'carla']);
    const llegadas = [{ id: 'roca', tiempo: 80, orden: 0 }];
    expect(etapaAcabada(todos, presentes, llegadas, 80 + cierre(80) - 0.5)).toBe(false);
    expect(etapaAcabada(todos, presentes, llegadas, 80 + cierre(80))).toBe(true);
    expect(etapaAcabada(todos, presentes, [], 500)).toBe(false); // nadie ha llegado aún
  });

  it('puntos de la etapa: 6/4/3/2 por llegar; sin llegar, 1 si pasó la mitad (110 m) y 0 si no', () => {
    const llegadas = [{ id: 'beto', tiempo: 95, orden: 0 }, { id: 'roca', tiempo: 90, orden: 1 }];
    const puntos = puntosDeEtapa(todos, llegadas, new Map([['ana', 120], ['carla', 60], ['beto', 220], ['roca', 220]]));
    expect(Object.fromEntries(puntos)).toEqual({ roca: 6, beto: 4, ana: 1, carla: 0 });
    // Llegar los cuatro.
    const cuatro = puntosDeEtapa(todos, todos.map((p, i) => ({ id: p.id, tiempo: 90 + i, orden: i })), new Map());
    expect([...cuatro.values()]).toEqual([6, 4, 3, 2]);
    // El último que llega saca más que el que no llega aunque casi lo consiga.
    expect(cuatro.get('carla')!).toBeGreaterThan(1);
  });

  it('el bonus del bloque: para quien más puntos hizo en él (si empatan, para todos; con 0, para nadie)', () => {
    expect(lideresDelBloque(new Map([['ana', 12], ['beto', 15], ['roca', 6]]))).toEqual(['beto']);
    expect(lideresDelBloque(new Map([['ana', 15], ['beto', 15]]))).toEqual(['ana', 'beto']);
    expect(lideresDelBloque(new Map([['ana', 0], ['beto', 0]]))).toEqual([]);
  });

  it('el tiempo se enseña como minutos:segundos,décimas', () => {
    expect(formatearTiempo(83.44)).toBe('1:23,4');
    expect(formatearTiempo(5.06)).toBe('0:05,1');
  });
});

describe('la salida que repite el anfitrión (decisiones 067 y 119)', () => {
  const mia = { ronda: 2, etapa: 3 };
  it('una etapa posterior o una carrera nueva: se empieza', () => {
    expect(queHacerConSalida(mia, { ronda: 2, etapa: 4 })).toBe('empezar');
    expect(queHacerConSalida(mia, { ronda: 3, etapa: 0 })).toBe('empezar');
    expect(queHacerConSalida(mia, { ronda: 2, etapa: 5, enMarcha: {} })).toBe('empezar');
  });
  it('mi etapa con lo que ha pasado en ella (vuelvo tras un corte): ponerse al día sin volver a la salida', () => {
    expect(queHacerConSalida(mia, { ronda: 2, etapa: 3, enMarcha: {} })).toBe('ponerseAlDia');
  });
  it('mi etapa sin nada nuevo, o una ya pasada: se ignora', () => {
    expect(queHacerConSalida(mia, { ronda: 2, etapa: 3 })).toBe('ignorar');
    expect(queHacerConSalida(mia, { ronda: 2, etapa: 2, enMarcha: {} })).toBe('ignorar');
    expect(queHacerConSalida(mia, { ronda: 1, etapa: 7 })).toBe('ignorar');
  });
});
