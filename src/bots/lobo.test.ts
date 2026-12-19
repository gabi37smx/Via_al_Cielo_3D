import { describe, expect, it } from 'vitest';
import { crearEscalador } from '../jugador/control.ts';
import { generarLadera, type Limite } from '../reglas/ladera.ts';
import { simularSubida } from './simulacion.ts';
import { LOBO, camaraDelJuego, crearVigilante, type MundoVigilado } from './lobo.ts';

// Un sitio de prueba: suelo plano a 0, con un bloque de 2 m (x de 4 a 6) que se pisa a 2 m y choca de lado.
const BLOQUE = { x0: 4, x1: 6 };
const limite: Limite = (p, y) => {
  if (y >= 2 || p.z < -1 || p.z > 1) return null;
  if (p.x > BLOQUE.x0 - 0.35 && p.x < BLOQUE.x1 + 0.35) {
    p.x = p.x < 5 ? BLOQUE.x0 - 0.35 : BLOQUE.x1 + 0.35;
    return { nx: p.x < 5 ? 1 : -1, nz: 0 };
  }
  return null;
};
const suelo = Object.assign((x: number, z: number, techo: number) => (x >= BLOQUE.x0 && x <= BLOQUE.x1 && Math.abs(z) <= 1 && techo >= 2 ? 2 : 0), { grosor: () => 0 });
const ladera = generarLadera(1);
const sitio = (camara?: MundoVigilado['camara']): MundoVigilado => ({ suelo, limite, base: 0, ladera, camara: camara ?? ((x, y, z) => ({ x: x - 20, y: y + 2, z, giro: 0, inclinacion: 0 })) });
const tipos = (v: ReturnType<typeof crearVigilante>) => v.incidencias().map((i) => i.tipo);

describe('el lobo probador apunta lo que falla (decisión 092)', () => {
  it('andando por un sitio normal, no apunta nada', () => {
    const v = crearVigilante(sitio());
    const e = crearEscalador(0, 0, 0);
    e.enSuelo = true;
    for (let i = 0; i < 100; i++) {
      e.x = i * 0.02;
      e.y = i * 0.05; // sube: no es atasco
      v.mirar(e, i / 60);
    }
    expect(tipos(v)).toEqual([]);
  });

  it('dentro de algo, hundido, de golpe o atravesando el suelo: lo apunta', () => {
    const v = crearVigilante(sitio());
    const e = crearEscalador(0, 0, 0);
    e.enSuelo = true;
    v.mirar(e, 0);
    Object.assign(e, { x: 5, y: 0.5 }); // de un salto de 5 m (empujón) a dentro del bloque, y ahí se queda 3 pasos
    for (const k of [1, 1.3, 1.6]) v.mirar(e, k / 60);
    Object.assign(e, { x: 5, y: 1.7, z: 0 }); // en lo alto del bloque pero con los pies 30 cm por debajo
    v.mirar(e, 2 / 60);
    Object.assign(e, { x: 5.1, y: 2, z: 0 }); // ya bien, de pie en lo alto del bloque
    v.mirar(e, 3 / 60);
    Object.assign(e, { x: 5.2, y: 1.2, z: 0, enSuelo: false }); // y en el paso siguiente, por debajo de lo que pisaba: lo ha atravesado
    v.mirar(e, 4 / 60);
    Object.assign(e, { y: 0.9 }); // y en el otro, sigue cayendo por dentro
    v.mirar(e, 5 / 60);
    expect(new Set(tipos(v))).toEqual(new Set(['caida', 'atravesado', 'dentro', 'hundido', 'empujon']));
    // Y lo más grave, primero.
    expect(tipos(v)[0]).toBe('caida');
  });

  it('si al caer por el borde la física lo pone encima en el paso siguiente, no lo ha atravesado (decisión 134)', () => {
    const v = crearVigilante(sitio());
    const e = crearEscalador(5, 2.1, 0);
    for (const [k, y] of [2.1, 1.6, 2, 2].entries()) {
      Object.assign(e, { y, enSuelo: k >= 2 });
      v.mirar(e, k / 60);
    }
    expect(tipos(v)).toEqual([]);
  });

  it('con el centro del cuerpo dentro de un bloque 3 pasos, también colgado, se ve atravesado (decisión 126); trepando, no', () => {
    const colgado = crearVigilante(sitio());
    const e = crearEscalador(5, 0.5, 0); // en medio del bloque
    e.agarre = { y: 2, dx: 1, dz: 0, colgadoX: 5, colgadoY: 0.5, colgadoZ: 0, arribaX: 5.6, arribaZ: 0 };
    for (const k of [0, 1, 2]) colgado.mirar(e, k / 60);
    expect(tipos(colgado)).toEqual(['atravesado']);
    // Trepando, el cuerpo pasa por encima del borde: eso no cuenta.
    const trepando = crearVigilante(sitio());
    e.trepar = 0.2;
    for (const k of [0, 1, 2]) trepando.mirar(e, k / 60);
    expect(tipos(trepando)).toEqual([]);
    // Y pegado al bloque por fuera (el borde del cuerpo dentro, el centro fuera), tampoco.
    const fuera = crearVigilante(sitio());
    const f = crearEscalador(3.8, 0, 0);
    f.enSuelo = true;
    for (const k of [0, 1, 2]) fuera.mirar(f, k / 60);
    expect(tipos(fuera)).not.toContain('atravesado');
  });

  it('sin subir 25 s es un atasco; lo mismo en el mismo sitio se apunta una vez, con las veces', () => {
    const v = crearVigilante(sitio());
    const e = crearEscalador(0, 0, 0);
    e.enSuelo = true;
    for (let t = 0; t < 80; t += 1 / 60) v.mirar(e, t);
    const atascos = v.incidencias().filter((i) => i.tipo === 'atasco');
    expect(atascos).toHaveLength(1);
    expect(atascos[0]!.veces).toBe(Math.floor(80 / LOBO.atasco) - (80 % LOBO.atasco < 1 ? 1 : 0));
  });

  it('dentro un solo paso (junto a una pared inclinada, al caer) no cuenta', () => {
    const v = crearVigilante(sitio());
    const e = crearEscalador(3.9, 0.5, 0); // 25 cm metido en el bloque
    v.mirar(e, 0);
    Object.assign(e, { x: 3.5 }); // y al paso siguiente, fuera
    v.mirar(e, 1 / 60);
    expect(tipos(v)).toEqual([]);
  });

  it('la cámara metida en algo cuenta; pegada por fuera, no', () => {
    const dentro = crearVigilante(sitio((_x, _y, z) => ({ x: 5, y: 1, z, giro: 0, inclinacion: 0 })));
    // El bloque tiene techo (a 2 m); con la cámara por encima de él, ya no está dentro.
    const encima = crearVigilante(sitio((_x, _y, z) => ({ x: 5, y: 2.5, z, giro: 0, inclinacion: 0 })));
    const fuera = crearVigilante(sitio((_x, _y, z) => ({ x: BLOQUE.x0 - 0.1, y: 1, z, giro: 0, inclinacion: 0 })));
    const e = crearEscalador(0, 0, 0);
    dentro.mirar(e, 0);
    fuera.mirar(e, 0);
    expect(tipos(dentro)).toEqual(['camara']);
    expect(dentro.pasosCamaraDentro).toBe(1);
    expect(tipos(fuera)).toEqual([]);
    encima.mirar(e, 0);
    expect(tipos(encima)).toEqual([]);
  });

  it('la cámara del juego, en el pozo, se queda dentro del pozo (como mundo/camara.ts)', () => {
    const c = camaraDelJuego(ladera, 11, 5, 0);
    expect(Math.hypot(c.x, c.z)).toBeLessThan(12);
  });

  it('subiendo de verdad la cueva y Nueva York, el lobo los sube sin encontrar nada', () => {
    for (const tramo of [0, 7]) {
      let v: ReturnType<typeof crearVigilante> | null = null;
      const r = simularSubida(1, { tramo, traza: (e, t, s) => (v ??= crearVigilante({ ...s, ladera })).mirar(e, t) });
      expect(r.llego).toBe(true);
      expect(v!.pasos).toBeGreaterThan(1000);
      expect(v!.incidencias()).toEqual([]);
    }
  });
});
