import { describe, expect, it } from 'vitest';
import { crearAzar } from './azar.ts';
import {
  CARA_DE_ABAJO_MAX,
  ESCENARIOS,
  METROS_ENTRE_DESCANSILLOS,
  METROS_POR_TRAMO,
  RADIO_PARED,
  RADIO_RELLANO,
  SUBIDA_MAX,
  SUBIDA_MIN,
  TIPOS,
  alturaSuelo,
  alturaSueloTorre,
  generarTramo,
  huecoEntre,
  posicionSaliente,
  PUESTOS,
  puntoDeSalida,
  tramoEnAltura,
  TRAMOS_MONTANA,
  type TipoSaliente,
  ASOMA_BAJO_PARADA,
  FONDO_RELLANO,
} from './torre.ts';

const SEMILLAS = Array.from({ length: 60 }, (_, i) => i * 7919 + 1);
const TRAMOS = [0, 1, 2, 5];
const MARGEN = 1e-9;

describe('azar con semilla', () => {
  it('la misma semilla da la misma secuencia', () => {
    const a = crearAzar(42);
    const b = crearAzar(42);
    for (let i = 0; i < 100; i++) expect(a()).toBe(b());
  });

  it('siempre devuelve números en [0, 1)', () => {
    const a = crearAzar(7);
    for (let i = 0; i < 10000; i++) {
      const n = a();
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
    }
  });
});

describe('generarTramo', () => {
  it('es reproducible: misma semilla y tramo → misma torre (base de la carrera)', () => {
    expect(generarTramo(1234, 0)).toEqual(generarTramo(1234, 0));
    expect(generarTramo(1234, 3)).toEqual(generarTramo(1234, 3));
  });

  it('semillas distintas dan torres distintas', () => {
    expect(generarTramo(1, 0).salientes).not.toEqual(generarTramo(2, 0).salientes);
  });

  it('cada tramo va de su base a su rellano (220 m)', () => {
    const t = generarTramo(99, 2);
    expect(t.base).toBe(2 * METROS_POR_TRAMO);
    expect(t.rellano).toBe(3 * METROS_POR_TRAMO);
  });

  it('cada saliente sube lo que dice su tipo, y el último hueco hasta el rellano mide 2-3 m', () => {
    for (const s of SEMILLAS) {
      for (const n of TRAMOS) {
        const t = generarTramo(s, n);
        let y = t.base;
        for (const x of t.salientes) {
          const subida = x.y - y;
          expect(subida).toBeGreaterThanOrEqual(SUBIDA_MIN - MARGEN);
          expect(subida).toBeLessThanOrEqual(TIPOS[x.tipo].subida[1] + MARGEN);
          y = x.y;
        }
        const ultimo = t.rellano - y;
        expect(ultimo).toBeGreaterThanOrEqual(2 - MARGEN);
        expect(ultimo).toBeLessThanOrEqual(3 + MARGEN);
      }
    }
    expect(SUBIDA_MAX).toBeLessThanOrEqual(4.2); // doble salto (5,5 m) o salto + trepar (5,2 m)
  });

  it('el hueco entre bordes seguidos es el de su tipo (se puede saltar) y siempre gira hacia el mismo lado', () => {
    for (const s of SEMILLAS) {
      const { salientes } = generarTramo(s, 0);
      for (let i = 1; i < salientes.length; i++) {
        const b = salientes[i]!;
        const hueco = huecoEntre(salientes[i - 1]!, b);
        expect(hueco).toBeGreaterThanOrEqual(TIPOS[b.tipo].hueco[0] - MARGEN);
        expect(hueco).toBeLessThanOrEqual(TIPOS[b.tipo].hueco[1] + MARGEN);
      }
    }
  });

  it('las medidas de cada saliente son las de su tipo', () => {
    for (const s of SEMILLAS) {
      // El último asoma por delante del rellano (decisión 088): su fondo, aparte.
      const todos = generarTramo(s, 0).salientes;
      expect(todos[todos.length - 1]!.fondo).toBeCloseTo(FONDO_RELLANO + ASOMA_BAJO_PARADA, 9);
      todos.slice(0, -1).forEach((x, i) => {
        const m = TIPOS[x.tipo];
        for (const [valor, [min, max]] of [[x.ancho, m.ancho], [x.fondo, m.fondo]] as const) {
          expect(valor).toBeGreaterThanOrEqual(min);
          expect(valor).toBeLessThanOrEqual(max);
        }
        // El grosor, el de su tipo o más: lo que haga falta para no caber debajo (decisión 117).
        const subida = x.y - (i > 0 ? todos[i - 1]!.y : 0);
        expect(x.grosor).toBeGreaterThanOrEqual(m.grosor[0]);
        expect(x.grosor).toBeLessThanOrEqual(Math.max(m.grosor[1], subida - CARA_DE_ABAJO_MAX) + 1e-9);
      });
    }
  });

  it('hay variedad: salen todos los tipos y la mitad o más son normales', () => {
    const cuenta: Record<TipoSaliente, number> = { normal: 0, bajo: 0, alto: 0, cornisa: 0, descansillo: 0 };
    let total = 0;
    for (const s of SEMILLAS) {
      for (const x of generarTramo(s, 0).salientes) {
        cuenta[x.tipo]++;
        total++;
      }
    }
    for (const n of Object.values(cuenta)) expect(n).toBeGreaterThan(0);
    expect(cuenta.normal / total).toBeGreaterThan(0.5);
  });

  it('nunca hay dos altos seguidos', () => {
    for (const s of SEMILLAS) {
      const { salientes } = generarTramo(s, 0);
      for (let i = 1; i < salientes.length; i++) {
        expect(salientes[i - 1]!.tipo === 'alto' && salientes[i]!.tipo === 'alto').toBe(false);
      }
    }
  });

  it('hay un descansillo cada 40 m más, como mucho, un saliente alto y lo que sube el propio descansillo', () => {
    for (const s of SEMILLAS) {
      const t = generarTramo(s, 0);
      let ultimo = t.base;
      for (const x of t.salientes) {
        if (x.tipo !== 'descansillo') continue;
        expect(x.y - ultimo).toBeLessThanOrEqual(METROS_ENTRE_DESCANSILLOS + SUBIDA_MAX + TIPOS.descansillo.subida[1] + MARGEN);
        ultimo = x.y;
      }
      expect(ultimo).toBeGreaterThan(t.rellano - METROS_ENTRE_DESCANSILLOS - 20);
    }
  });

  it('alturaSuelo: encima de un saliente da su altura; fuera, el suelo', () => {
    const t = generarTramo(5, 0);
    const s = t.salientes[10]!;
    const { x, z } = posicionSaliente(s);
    expect(alturaSuelo(t, x, z, s.y + 1)).toBe(s.y);
    // Por debajo de su cara de arriba no cuenta (se atraviesa desde abajo).
    expect(alturaSuelo(t, x, z, s.y - 0.01)).toBeLessThan(s.y);
    // En el centro del pozo no hay salientes: solo queda el suelo de la cueva.
    expect(alturaSuelo(t, 0, 0, 100)).toBe(0);
  });

  it('los salientes salen de la pared hacia dentro', () => {
    const t = generarTramo(5, 0);
    for (const s of t.salientes) {
      const { x, z } = posicionSaliente(s);
      const r = Math.hypot(x, z);
      expect(r).toBeLessThan(RADIO_PARED);
      // El último, más (asoma por delante del rellano, decisión 088).
      expect(r).toBeGreaterThan(RADIO_PARED - (s === t.salientes[t.salientes.length - 1] ? 2.2 : 1.6));
      // Pegado a la pared se pisa; más allá de su fondo, ya no.
      expect(alturaSuelo(t, (x / r) * (RADIO_PARED - 0.4), (z / r) * (RADIO_PARED - 0.4), s.y + 0.01)).toBe(s.y);
      const fuera = RADIO_PARED - s.fondo - 0.3;
      expect(alturaSuelo(t, (x / r) * fuera, (z / r) * fuera, s.y + 0.01)).toBeLessThan(s.y);
    }
  });

  it('alturaSuelo: el rellano es una cornisa que da la vuelta entera a la pared', () => {
    const t = generarTramo(5, 0);
    for (let a = 0; a < Math.PI * 2; a += 0.5) {
      const x = Math.cos(a) * (RADIO_RELLANO + 0.3);
      const z = Math.sin(a) * (RADIO_RELLANO + 0.3);
      expect(alturaSuelo(t, x, z, t.rellano + 1)).toBe(t.rellano);
    }
    // En el hueco del centro no hay rellano.
    expect(alturaSuelo(t, RADIO_RELLANO - 1, 0, t.rellano + 1)).toBeLessThan(t.rellano);
  });

  it('en los tramos de arriba el suelo de salida es la cornisa, no un suelo entero', () => {
    const t = generarTramo(5, 1);
    expect(alturaSuelo(t, RADIO_RELLANO + 0.5, 0, t.base + 0.01)).toBe(t.base);
    expect(alturaSuelo(t, 0, 0, t.base + 0.01)).toBe(-Infinity);
  });

  it('se sale desde el suelo, dentro del pozo y sin pisar ningún saliente', () => {
    for (const s of SEMILLAS) {
      const t = generarTramo(s, 0);
      for (let puesto = 0; puesto < PUESTOS; puesto++) {
        const { x, z } = puntoDeSalida(t, puesto);
        expect(Math.hypot(x, z)).toBeLessThan(RADIO_PARED - 1);
        expect(alturaSuelo(t, x, z, 100)).toBe(0);
      }
    }
  });

  it('en los tramos de arriba se sale desde la cornisa del rellano (no en el aire)', () => {
    for (const s of SEMILLAS) {
      const t = generarTramo(s, 1);
      for (let puesto = 0; puesto < PUESTOS; puesto++) {
        const { x, z } = puntoDeSalida(t, puesto);
        expect(alturaSuelo(t, x, z, t.base + 0.01)).toBe(t.base);
      }
    }
  });

  it('alturaSueloTorre junta los tramos: la cornisa de 220 m es el techo de la cueva y el suelo de la grieta', () => {
    const tramos = [generarTramo(3, 0), generarTramo(3, 1)];
    const [cueva, grieta] = tramos;
    const r = RADIO_RELLANO + 1;
    expect(alturaSueloTorre(tramos, r, 0, 300)).toBeGreaterThanOrEqual(220);
    expect(alturaSueloTorre(tramos, r, 0, 219)).toBeLessThan(220);
    // Encima de cualquier saliente de la grieta, su altura; y debajo, lo de la cueva.
    const s = grieta!.salientes[10]!;
    const { x, z } = posicionSaliente(s);
    expect(alturaSueloTorre(tramos, x, z, s.y + 0.01)).toBe(s.y);
    expect(alturaSueloTorre(tramos, 0, 0, 100)).toBe(alturaSuelo(cueva!, 0, 0, 100));
  });

  it('tramoEnAltura: 0 en la cueva, 1 en la grieta, 2 en la ladera (también en la cima), 3 en Valencia, 4 en Madrid, 5 en París, 6 en Londres, 7 en Nueva York, 8 en Roma, 9 en El Cairo, 10 en Tokio, 11 en Río, 12 en Sídney, 13 en Marrakech, 14 en Machu Picchu, 15 en Rusia, 16 en Grecia, 17 en China, 18 en la India y 19 en México', () => {
    expect(tramoEnAltura(0)).toBe(0);
    expect(tramoEnAltura(219.9)).toBe(0);
    expect(tramoEnAltura(220)).toBe(1);
    expect(tramoEnAltura(439)).toBe(1);
    expect(tramoEnAltura(500)).toBe(2);
    // De pie en la cima (660 m) aún se está en la montaña: a Valencia se va en avioneta.
    expect(tramoEnAltura(660)).toBe(TRAMOS_MONTANA - 1);
    expect(tramoEnAltura(1000)).toBe(TRAMOS_MONTANA - 1);
    expect(tramoEnAltura(-5)).toBe(0);
    expect(tramoEnAltura(660, 'valencia')).toBe(3);
    expect(ESCENARIOS[3]).toBe('Valencia');
    // En el mirador del Palau (880 m) aún se está en Valencia: a Madrid se va en tren.
    expect(tramoEnAltura(880, 'valencia')).toBe(3);
    // En Madrid, aunque se esté abajo en el andén (872 m), ya es Madrid.
    expect(tramoEnAltura(872, 'madrid')).toBe(4);
    expect(ESCENARIOS[4]).toBe('Madrid');
    // En la azotea de Madrid (1100 m) aún es Madrid: a París se va por el Portal.
    expect(tramoEnAltura(5000, 'madrid')).toBe(4);
    expect(tramoEnAltura(1100, 'paris')).toBe(5);
    expect(ESCENARIOS[5]).toBe('París');
    // En la terraza de la Torre Eiffel (1320 m) aún es París: a Londres se va por el Portal.
    expect(tramoEnAltura(5000, 'paris')).toBe(5);
    expect(tramoEnAltura(1320, 'londres')).toBe(6);
    expect(ESCENARIOS[6]).toBe('Londres');
    // En el mirador de The Shard (1540 m) aún es Londres: a Nueva York se va por el Portal (decisión 073).
    expect(tramoEnAltura(5000, 'londres')).toBe(6);
    expect(tramoEnAltura(1540, 'nuevayork')).toBe(7);
    expect(ESCENARIOS[7]).toBe('Nueva York');
    // En el mirador del Empire State (1760 m) aún es Nueva York: a Roma se va por el Portal (decisión 077).
    expect(tramoEnAltura(5000, 'nuevayork')).toBe(7);
    expect(tramoEnAltura(1760, 'roma')).toBe(8);
    expect(ESCENARIOS[8]).toBe('Roma');
    // En lo alto del andamio del Coliseo (1980 m) aún es Roma: a El Cairo se va por el Portal (decisión 079).
    expect(tramoEnAltura(5000, 'roma')).toBe(8);
    expect(tramoEnAltura(1980, 'elcairo')).toBe(9);
    expect(ESCENARIOS[9]).toBe('El Cairo');
    // En la cúspide de la Gran Pirámide aún es El Cairo: a Tokio se va por el Portal (decisión 128).
    expect(tramoEnAltura(5000, 'elcairo')).toBe(9);
    expect(tramoEnAltura(1710, 'tokio')).toBe(10);
    expect(ESCENARIOS[10]).toBe('Tokio');
    // En la terraza de la pagoda aún es Tokio: a Río se va por el Portal (decisión 130).
    expect(tramoEnAltura(5000, 'tokio')).toBe(10);
    expect(tramoEnAltura(1860, 'rio')).toBe(11);
    expect(ESCENARIOS[11]).toBe('Río');
    // A los pies del Cristo aún es Río: a Sídney se va por el Portal (decisión 140).
    expect(tramoEnAltura(5000, 'rio')).toBe(11);
    expect(tramoEnAltura(2010, 'sidney')).toBe(12);
    expect(ESCENARIOS[12]).toBe('Sídney');
    // En la terraza de la Ópera aún es Sídney: a Marrakech se va por el Portal (decisión 144).
    expect(tramoEnAltura(5000, 'sidney')).toBe(12);
    expect(tramoEnAltura(2160, 'marrakech')).toBe(13);
    expect(ESCENARIOS[13]).toBe('Marrakech');
    // En la terraza de la Koutoubia aún es Marrakech: a Machu Picchu se va por el Portal (decisión 145).
    expect(tramoEnAltura(5000, 'marrakech')).toBe(13);
    expect(tramoEnAltura(2310, 'machupicchu')).toBe(14);
    expect(ESCENARIOS[14]).toBe('Machu Picchu');
    // En la cumbre del Huayna Picchu aún es Machu Picchu: a Rusia se va por el Portal (decisión 146).
    expect(tramoEnAltura(5000, 'machupicchu')).toBe(14);
    expect(tramoEnAltura(2460, 'rusia')).toBe(15);
    expect(ESCENARIOS[15]).toBe('Rusia');
    // En la cumbre de San Basilio aún es Rusia: a Grecia se va por el Portal (decisión 150).
    expect(tramoEnAltura(2610, 'rusia')).toBe(15);
    expect(tramoEnAltura(2610, 'grecia')).toBe(16);
    expect(ESCENARIOS[16]).toBe('Grecia');
    // Y en la del Partenón, aún Grecia: a China se va por su Portal (decisión 151).
    expect(tramoEnAltura(2760, 'grecia')).toBe(16);
    expect(tramoEnAltura(2760, 'china')).toBe(17);
    expect(ESCENARIOS[17]).toBe('China');
    // Y en la de la Muralla, aún China: a la India se va por su Portal (decisión 152).
    expect(tramoEnAltura(2910, 'china')).toBe(17);
    expect(tramoEnAltura(2910, 'india')).toBe(18);
    expect(ESCENARIOS[18]).toBe('India');
    // Y en lo alto del Hawa Mahal, aún la India: a México se va por su Portal (decisión 153).
    expect(tramoEnAltura(3060, 'india')).toBe(18);
    expect(tramoEnAltura(3060, 'mexico')).toBe(19);
    expect(ESCENARIOS[19]).toBe('México');
    expect(tramoEnAltura(5000, 'mexico')).toBe(ESCENARIOS.length - 1);
  });

  it('un tramo tiene entre 73 y 110 salientes: ni un paseo ni eterno', () => {
    for (const s of SEMILLAS) {
      const n = generarTramo(s, 0).salientes.length;
      expect(n).toBeGreaterThanOrEqual(73);
      expect(n).toBeLessThanOrEqual(110);
    }
  });
});
