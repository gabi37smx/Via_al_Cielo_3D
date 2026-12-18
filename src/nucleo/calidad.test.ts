import { describe, expect, it } from 'vitest';
import { AUTO, PERFILES, detalleA, empezarAuto, nivelInicial, pasoAuto, pixelesPorPunto, type EstadoAuto, type Nivel } from './calidad.ts';

/** Pinta fotogramas a `fps` durante `segundos` y devuelve los cambios de nivel que hubo. */
function jugar(e: EstadoAuto, fps: number, segundos: number): Nivel[] {
  const cambios: Nivel[] = [];
  for (let t = 0; t < segundos; t += 1 / fps) {
    const nuevo = pasoAuto(e, 1 / fps);
    if (nuevo) cambios.push(nuevo);
  }
  return cambios;
}

describe('los niveles de calidad (decisión 106)', () => {
  it('cada nivel dibuja menos que el de encima', () => {
    const { baja, media, alta } = PERFILES;
    for (const [menos, mas] of [
      [baja, media],
      [media, alta],
    ] as const) {
      expect(pixelesPorPunto(menos, 3)).toBeLessThan(pixelesPorPunto(mas, 3));
      expect(menos.mapaSombras).toBeLessThan(mas.mapaSombras);
      expect(menos.particulas).toBeLessThan(mas.particulas);
      expect(menos.murcielagosHasta).toBeLessThan(mas.murcielagosHasta);
      expect(menos.detalleHasta).toBeLessThan(mas.detalleHasta);
    }
  });

  it('Baja quita las sombras, las vistas lejanas y el suavizado; Media y Alta los tienen', () => {
    expect(PERFILES.baja).toMatchObject({ sombras: false, vistasLejanas: false, suavizado: false });
    for (const n of ['media', 'alta'] as const) expect(PERFILES[n]).toMatchObject({ sombras: true, vistasLejanas: true, suavizado: true });
  });

  it('los murciélagos solo proyectan sombra en Alta (donde se notan poco)', () => {
    expect(PERFILES.alta.sombrasPequenas).toBe(true);
    expect(PERFILES.media.sombrasPequenas).toBe(false);
  });

  it('la resolución: nunca más que la de la pantalla, con el tope y la escala del nivel', () => {
    // Un PC normal (1 píxel por punto): Media y Alta igual que antes; Baja, un 80 %.
    expect(pixelesPorPunto(PERFILES.alta, 1)).toBe(1);
    expect(pixelesPorPunto(PERFILES.media, 1)).toBe(1);
    expect(pixelesPorPunto(PERFILES.baja, 1)).toBeCloseTo(0.8);
    // Un iPhone (3): Baja dibuja a 1, Alta a 2 (como antes en el ordenador).
    expect(pixelesPorPunto(PERFILES.baja, 3)).toBeCloseTo(1);
    expect(pixelesPorPunto(PERFILES.alta, 3)).toBe(2);
  });

  it('el nivel de detalle: cerca con todo, más lejos sencillo y lejísimos nada', () => {
    const p = PERFILES.media;
    expect(detalleA(0, p)).toBe('cerca');
    expect(detalleA(p.detalleHasta, p)).toBe('cerca');
    expect(detalleA(p.detalleHasta + 0.1, p)).toBe('lejos');
    expect(detalleA(p.murcielagosHasta, p)).toBe('lejos');
    expect(detalleA(p.murcielagosHasta + 0.1, p)).toBe('nada');
  });

  it('se empieza en el nivel elegido; en Auto, Media en el ordenador y Baja en el móvil', () => {
    expect(nivelInicial('alta', true)).toBe('alta');
    expect(nivelInicial('baja', false)).toBe('baja');
    expect(nivelInicial('auto', false)).toBe('media');
    expect(nivelInicial('auto', true)).toBe('baja');
  });
});

describe('Auto (decisión 106)', () => {
  it('si va sobrado, sube de Media a Alta (tras la espera y 10 s a 60 fps)', () => {
    const e = empezarAuto(false);
    expect(jugar(e, 60, AUTO.espera + 9)).toEqual([]);
    expect(jugar(e, 60, 2)).toEqual(['alta']);
    expect(e.nivel).toBe('alta');
  });

  it('si va a tirones, baja un nivel… y luego otro si sigue sin llegar', () => {
    const e = empezarAuto(false);
    expect(jugar(e, 30, AUTO.espera + AUTO.ventana + 0.1)).toEqual(['baja']);
    const alta = empezarAuto(false);
    alta.nivel = 'alta';
    expect(jugar(alta, 25, 2 * (AUTO.espera + AUTO.ventana) + 0.2)).toEqual(['media', 'baja']);
  });

  it('no vuelve a subir enseguida a un nivel del que tuvo que bajar (no se queda subiendo y bajando)', () => {
    const e = empezarAuto(false);
    jugar(e, 60, 20); // sube a Alta
    expect(jugar(e, 30, AUTO.espera + AUTO.ventana + 0.1)).toEqual(['media']); // en Alta no llega
    expect(jugar(e, 60, 60)).toEqual([]); // en Media va sobrado, pero no sube aún
    expect(e.nivel).toBe('media');
  });

  it('si el ordenador estaba ocupado un rato, se recupera: tras un minuto sobrado lo vuelve a intentar (decisión 129)', () => {
    const e = empezarAuto(false);
    expect(jugar(e, 25, AUTO.espera + AUTO.ventana + 0.1)).toEqual(['baja']);
    expect(jugar(e, 60, 50)).toEqual([]);
    expect(jugar(e, 60, 20)).toEqual(['media']);
  });

  it('si de verdad no puede con ese nivel, lo intenta 3 veces y se queda donde va bien', () => {
    const e = empezarAuto(false);
    let subidas = 0;
    for (let t = 0; t < 900; ) {
      const fps = e.nivel === 'baja' ? 60 : 25;
      t += 1 / fps;
      if (pasoAuto(e, 1 / fps) === 'media') subidas++;
    }
    expect(subidas).toBe(AUTO.reintentos);
    expect(e.nivel).toBe('baja');
  });

  it('entre 40 y 58 fps se queda como está', () => {
    const e = empezarAuto(false);
    expect(jugar(e, 50, 60)).toEqual([]);
    expect(e.nivel).toBe('media');
  });

  it('en el móvil se queda en Baja aunque vaya sobrado (el iPhone se quedaba sin memoria)', () => {
    const e = empezarAuto(true);
    expect(jugar(e, 60, 60)).toEqual([]);
    expect(e.nivel).toBe('baja');
  });

  it('un fotograma larguísimo (la pestaña escondida, una carga) no cuenta', () => {
    const e = empezarAuto(false);
    jugar(e, 60, AUTO.espera + 1);
    expect(pasoAuto(e, 3)).toBeNull();
    expect(jugar(e, 60, 1.5)).toEqual([]);
    expect(e.nivel).toBe('media');
  });
});
