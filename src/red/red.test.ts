import { describe, expect, it } from 'vitest';
import { Interpolador, RETARDO, RETARDO_MAX } from './interpolacion.ts';
import {
  MAX_JUGADORES,
  cabeEnSala,
  codificar,
  decodificar,
  elegirAnfitrion,
  generarCodigo,
  leerAspecto,
  leerMensajeCarrera,
  limpiarNombre,
  normalizarCodigo,
  SIN_SENAL,
  sinSenal,
  unidoAlVolver,
  type EstadoRed,
  type Miembro,
} from './protocolo.ts';

const miembro = (id: string, unidoEn: number, semilla = 1): Miembro => ({ id, nombre: id, unidoEn, semilla, aspecto: 'escalador' });
const estado = (t: number, x: number, extra: Partial<EstadoRed> = {}): EstadoRed => ({
  t, x, y: 0, z: 0, orientacion: 0, postura: 'corriendo', rapidez: 6, voltereta: 0, ...extra,
});

describe('códigos de sala', () => {
  it('tienen 4 letras y nunca I ni O (se confunden con 1 y 0)', () => {
    for (let i = 0; i < 500; i++) expect(generarCodigo()).toMatch(/^[A-HJ-NP-Z]{4}$/);
  });

  it('se limpia lo que escribe el jugador', () => {
    expect(normalizarCodigo(' ab-cd ')).toBe('ABCD');
    expect(normalizarCodigo('abc')).toBeNull();
    expect(normalizarCodigo('abcde')).toBeNull();
  });

  it('los nombres se recortan y no admiten etiquetas', () => {
    expect(limpiarNombre('  Gabi  ')).toBe('Gabi');
    expect(limpiarNombre('<b>hola</b>')).toBe('bhola/b');
    expect(limpiarNombre('UnNombreMuyMuyLargo')).toHaveLength(12);
    expect(limpiarNombre('   ')).toBe('Escalador');
  });
});

describe('anfitrión', () => {
  it('es el que lleva más tiempo en la sala', () => {
    expect(elegirAnfitrion([miembro('b', 200), miembro('a', 100), miembro('c', 300)])?.id).toBe('a');
  });

  it('si se va, lo hereda el siguiente más antiguo', () => {
    const sala = [miembro('b', 200), miembro('c', 300)];
    expect(elegirAnfitrion(sala)?.id).toBe('b');
  });

  it('si entran a la vez, decide el id (todos eligen el mismo)', () => {
    expect(elegirAnfitrion([miembro('z', 100), miembro('m', 100)])?.id).toBe('m');
  });

  it('caben 8 (decisión 108): el noveno en llegar no juega', () => {
    const sala = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => miembro(`j${n}`, n * 100));
    expect(MAX_JUGADORES).toBe(8);
    expect(cabeEnSala(sala, 'j8')).toBe(true);
    expect(cabeEnSala(sala, 'j9')).toBe(false);
  });
});

describe('estado por la red', () => {
  it('se codifica y decodifica igual (redondeado a cm)', () => {
    const e = estado(1234, 3.14159, { y: 87.654, z: -2.5, orientacion: 1.23456, postura: 'dobleSalto', voltereta: 0.333 });
    const d = decodificar(codificar(e))!;
    expect(d.postura).toBe('dobleSalto');
    expect(d.x).toBeCloseTo(3.14, 5);
    expect(d.y).toBeCloseTo(87.65, 5);
    expect(d.orientacion).toBeCloseTo(1.235, 5);
  });

  it('un mensaje raro se descarta', () => {
    expect(decodificar('hola')).toBeNull();
    expect(decodificar([1, 2, 3])).toBeNull();
    expect(decodificar([1, 2, 3, 4, 5, 99, 7, 8])).toBeNull(); // postura que no existe
    expect(decodificar([1, 2, NaN, 4, 5, 0, 7, 8])).toBeNull();
  });
});

describe('interpolación', () => {
  /** Rival que corre a 6 m/s enviando 10 estados por segundo, con 40 ms de red. */
  function rival(retrasos: number[] = []) {
    const i = new Interpolador();
    const relojRival = 50_000; // su reloj no tiene nada que ver con el nuestro
    for (let k = 0; k < 20; k++) {
      const t = relojRival + k * 100;
      i.anadir(estado(t, k * 0.6), 1_000 + k * 100 + 40 + (retrasos[k] ?? 0));
    }
    return i;
  }

  it('pinta al rival donde estaba hace RETARDO ms, mezclando los dos estados de alrededor', () => {
    const i = rival();
    // Llegó el estado 10 (x = 6) en el instante 2040: RETARDO ms después debe estar en x = 6.
    expect(i.muestrear(2_040 + RETARDO)!.x).toBeCloseTo(6, 5);
    // 50 ms más tarde, a mitad de camino del siguiente (x = 6,3).
    expect(i.muestrear(2_090 + RETARDO)!.x).toBeCloseTo(6.3, 5);
  });

  it('el movimiento es continuo aunque los mensajes lleguen a trompicones', () => {
    const i = rival([0, 30, 0, 60, 10, 0, 45, 0, 0, 20, 0, 70, 0, 0, 15, 0, 0, 0, 0, 0]);
    let anterior = i.muestrear(1_500)!.x;
    for (let ahora = 1_516; ahora < 2_800; ahora += 16) {
      const x = i.muestrear(ahora)!.x;
      expect(x - anterior).toBeGreaterThanOrEqual(-1e-9); // nunca va hacia atrás
      expect(x - anterior).toBeLessThan(0.2); // ni pega saltos (6 m/s × 16 ms ≈ 0,1 m)
      anterior = x;
    }
  });

  it('si dejan de llegar mensajes, se queda quieto en el último sitio', () => {
    const i = rival();
    const e = i.muestrear(10_000)!;
    expect(e.x).toBeCloseTo(19 * 0.6, 5);
    expect(e.rapidez).toBe(0);
  });

  it('gira por el camino corto (de 179° a −179° son 2°, no 358°)', () => {
    const i = new Interpolador();
    i.anadir(estado(0, 0, { orientacion: Math.PI - 0.01 }), 1000);
    i.anadir(estado(100, 0, { orientacion: -Math.PI + 0.01 }), 1100);
    const medio = i.muestrear(1050 + RETARDO)!.orientacion;
    expect(Math.abs(Math.abs(medio) - Math.PI)).toBeLessThan(0.02);
  });

  it('con estados espaciados (la reserva por Supabase, decisión 107), más retardo y sigue siendo continuo', () => {
    // 3 estados por segundo (cada 333 ms), corriendo a 6 m/s.
    const i = new Interpolador();
    for (let k = 0; k < 15; k++) i.anadir(estado(k * 333, k * 2), 1_000 + k * 333 + 40);
    expect(i.retardo).toBeGreaterThan(400);
    expect(i.retardo).toBeLessThanOrEqual(RETARDO_MAX);
    let anterior = i.muestrear(4_000)!.x;
    for (let ahora = 4_016; ahora < 5_600; ahora += 16) {
      const e = i.muestrear(ahora)!;
      expect(e.x - anterior).toBeGreaterThan(0); // siempre hay un estado «después»: no se para
      expect(e.x - anterior).toBeLessThan(0.2);
      anterior = e.x;
    }
    // A 10 por segundo, el retardo de siempre.
    expect(new Interpolador().retardo).toBe(RETARDO);
  });

  it('descarta estados repetidos o que llegan desordenados', () => {
    const i = new Interpolador();
    i.anadir(estado(100, 1), 1000);
    i.anadir(estado(50, 99), 1010);
    i.anadir(estado(100, 99), 1020);
    expect(i.muestrear(5000)!.x).toBe(1);
  });
});

describe('aspecto (escalador o escaladora)', () => {
  it('lee los dos aspectos que existen', () => {
    expect(leerAspecto('escalador')).toBe('escalador');
    expect(leerAspecto('escaladora')).toBe('escaladora');
  });

  it('lo que no vale (versión antigua sin aspecto, URL mal escrita, datos raros) es escalador', () => {
    for (const raro of [undefined, null, '', 'ESCALADORA', 'robot', 3, {}]) expect(leerAspecto(raro)).toBe('escalador');
  });
});

describe('mensajes de la carrera', () => {
  const SALIDA = { tipo: 'salida', ronda: 1, etapa: 0, pantallas: [0, 1, 2, 3], jugadores: ['ana', 'beto'], bots: 2 } as const;

  it('acepta salida, meta y finEtapa bien formados', () => {
    expect(leerMensajeCarrera(SALIDA)).toEqual(SALIDA);
    expect(leerMensajeCarrera({ ...SALIDA, etapa: 3 })).toEqual({ ...SALIDA, etapa: 3 });
    expect(leerMensajeCarrera({ tipo: 'meta', ronda: 3, etapa: 1, tiempo: 95.5 })).toEqual({ tipo: 'meta', ronda: 3, etapa: 1, tiempo: 95.5 });
    const fin = { tipo: 'finEtapa', ronda: 2, etapa: 0, puntos: [['ana', 6], ['beto', 1]], bonus: ['ana'] };
    expect(leerMensajeCarrera(fin)).toEqual(fin);
    expect(leerMensajeCarrera({ tipo: 'estrella', ronda: 2, etapa: 1, cual: 2 })).toEqual({ tipo: 'estrella', ronda: 2, etapa: 1, cual: 2 });
    // La reacción no lleva ronda: vale también en la sala de espera.
    expect(leerMensajeCarrera({ tipo: 'reaccion', cual: 3 })).toEqual({ tipo: 'reaccion', cual: 3 });
  });

  it('tira lo raro: tipos desconocidos, rondas, etapas o bots imposibles y tiempos de llegada imposibles', () => {
    for (const raro of [
      null, 'salida', 42, {},
      { ...SALIDA, ronda: 0 },
      { ...SALIDA, ronda: 1.5 },
      { ...SALIDA, bots: MAX_JUGADORES }, // como mucho MAX_JUGADORES − 1 (hay al menos una persona)
      { ...SALIDA, etapa: 4 }, // no hay etapa 4 en una carrera de 4 pantallas
      { ...SALIDA, etapa: -1 },
      { ...SALIDA, pantallas: [] },
      { ...SALIDA, pantallas: [0, 'uno'] },
      { ...SALIDA, jugadores: Array.from({ length: MAX_JUGADORES + 1 }, (_, i) => `j${i}`) },
      { ...SALIDA, jugadores: [7] },
      { tipo: 'meta', ronda: 1, etapa: 0, tiempo: 3 }, // 220 m en 3 s: más de 14 m/s
      { tipo: 'meta', ronda: 1, etapa: 0, tiempo: Number.NaN },
      { tipo: 'meta', ronda: 1, tiempo: 90 }, // sin etapa
      { tipo: 'trampa', ronda: 1, etapa: 0 },
      { tipo: 'finEtapa', ronda: 1, etapa: 0, bonus: [] }, // sin puntos
      { tipo: 'finEtapa', ronda: 1, etapa: 0, puntos: [['ana', 6]] }, // sin bonus
      { tipo: 'finEtapa', ronda: 1, etapa: 0, puntos: [['ana', 99]], bonus: [] },
      { tipo: 'finEtapa', ronda: 1, etapa: 0, puntos: [['ana']], bonus: [] },
      { tipo: 'estrella', ronda: 1, etapa: 0, cual: 3 }, // solo hay 3 (0-2)
      { tipo: 'reaccion', cual: 4 }, // solo hay 4 (0-3)
      { tipo: 'reaccion', cual: 'hola' },
    ]) {
      expect(leerMensajeCarrera(raro)).toBeNull();
    }
  });

  it('quien llega tarde pregunta «comoVa» y el anfitrión le repite la salida con la carrera en marcha (decisión 067)', () => {
    expect(leerMensajeCarrera({ tipo: 'comoVa' })).toEqual({ tipo: 'comoVa' });
    const enMarcha = { tiempo: 42.5, totales: [['ana', 13], ['beto', 7]], llegadas: [['ana', 38.2]] };
    expect(leerMensajeCarrera({ ...SALIDA, etapa: 2, enMarcha })).toEqual({ ...SALIDA, etapa: 2, enMarcha });
    for (const malo of [
      { tiempo: -1, totales: [], llegadas: [] },
      { tiempo: 9999, totales: [], llegadas: [] },
      { tiempo: 10, totales: [['ana']], llegadas: [] },
      { tiempo: 10, totales: [], llegadas: [['ana', 'rápido']] },
      { tiempo: 10, totales: [['', 3]], llegadas: [] },
      'mucho',
    ]) {
      expect(leerMensajeCarrera({ ...SALIDA, enMarcha: malo })).toBeNull();
    }
  });

  it('quien vuelve tras perder la conexión pregunta con «vuelvo» y se le cuenta cómo acabó la etapa (decisión 119)', () => {
    expect(leerMensajeCarrera({ tipo: 'comoVa', vuelvo: true })).toEqual({ tipo: 'comoVa', vuelvo: true });
    expect(leerMensajeCarrera({ tipo: 'comoVa', vuelvo: 'sí' })).toEqual({ tipo: 'comoVa' });
    const fin = { puntos: [['ana', 7], ['beto', 3]], bonus: ['ana'], espera: 12.5 };
    const enMarcha = { tiempo: 61, totales: [['ana', 13], ['beto', 7]], llegadas: [['ana', 38.2]], fin };
    expect(leerMensajeCarrera({ ...SALIDA, enMarcha })).toEqual({ ...SALIDA, enMarcha });
    for (const malo of [
      { puntos: [['ana', 99]], bonus: [], espera: 5 },
      { puntos: [['ana', 6]], bonus: [''], espera: 5 },
      { puntos: [['ana', 6]], bonus: [], espera: -1 },
      { puntos: [['ana', 6]], bonus: [], espera: 9999 },
      { puntos: [['ana', 6]], bonus: [] },
      'acabada',
    ]) {
      expect(leerMensajeCarrera({ ...SALIDA, enMarcha: { ...enMarcha, fin: malo } })).toBeNull();
    }
  });
});

describe('volver tras perder la conexión (decisión 119)', () => {
  it('quien vuelve entra detrás de todos: no vuelve a ser el anfitrión', () => {
    const sala = [miembro('ana', 100), miembro('beto', 200), miembro('carla', 300)];
    const ana = { ...sala[0]!, unidoEn: unidoAlVolver(sala, 'ana', 150) };
    const despues = [ana, sala[1]!, sala[2]!];
    expect(elegirAnfitrion(despues)?.id).toBe('beto');
    expect(ana.unidoEn).toBeGreaterThan(300);
  });

  it('aunque el reloj de los demás vaya adelantado', () => {
    // El ordenador de Carla va 10 minutos por delante: su «ahora» es mucho mayor que el de Ana.
    const sala = [miembro('ana', 1_000), miembro('carla', 600_000)];
    expect(unidoAlVolver(sala, 'ana', 5_000)).toBe(600_001);
    // Si sus relojes están bien, vale «ahora».
    expect(unidoAlVolver(sala, 'ana', 700_000)).toBe(700_000);
    // Sola en la sala, también.
    expect(unidoAlVolver([miembro('ana', 1_000)], 'ana', 5_000)).toBe(5_000);
  });

  it('a quien no manda nada desde hace más de 4 s se le marca «sin señal»', () => {
    const ultimaVez = new Map([['ana', 10_000], ['beto', 13_000], ['carla', 14_500]]);
    expect([...sinSenal(ultimaVez, 15_000)]).toEqual(['ana']);
    expect(sinSenal(ultimaVez, 10_000 + SIN_SENAL).size).toBe(0); // justo 4 s: aún no
    expect(sinSenal(new Map(), 99_999).size).toBe(0);
  });
});

describe('el lobo del grupo, por la red (decisión 135)', () => {
  const lobo = { x: 1.5, y: 660, z: -2.25, orientacion: 1.2, estado: 'salta', salto: 0.5 } as const;

  it('va con el estado de quien lo lleva; sin él, el estado es el de siempre', () => {
    expect(decodificar(codificar(estado(10, 1, { lobo })))).toEqual(estado(10, 1, { lobo }));
    expect(codificar(estado(10, 1))).toHaveLength(8);
    const d = codificar(estado(10, 1, { lobo }));
    expect(decodificar(d.slice(0, 11))).toBeNull();
    d[12] = 9; // un estado que no existe
    expect(decodificar(d)).toBeNull();
  });

  it('anda suave, pero si aparece al lado de otro no cruza el mapa', () => {
    const anda = new Interpolador();
    anda.anadir(estado(0, 0, { lobo: { ...lobo, x: 0 } }), 1000);
    anda.anadir(estado(100, 0, { lobo: { ...lobo, x: 1 } }), 1100);
    expect(anda.muestrear(1050 + RETARDO)!.lobo!.x).toBeCloseTo(0.5, 5);
    const aparece = new Interpolador();
    aparece.anadir(estado(0, 0, { lobo: { ...lobo, x: 0 } }), 1000);
    aparece.anadir(estado(100, 0, { lobo: { ...lobo, x: 40 } }), 1100);
    expect(aparece.muestrear(1050 + RETARDO)!.lobo!.x).toBe(40);
    // Y si se va con otro, deja de verse con este.
    aparece.anadir(estado(200, 0), 1200);
    expect(aparece.muestrear(1150 + RETARDO)!.lobo).toBeUndefined();
  });
});
