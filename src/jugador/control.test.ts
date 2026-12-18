import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config.ts';
import { PASO } from '../nucleo/bucle.ts';
import { RADIO_PARED, TIPOS } from '../reglas/torre.ts';
import { crearEscalador, cuesta, enCaidaGrande, hayPared, macizoEnElCentro, pasoEscalador, type Escalador, type Ordenes, type Suelo } from './control.ts';

const C = CONFIG.escalador;
const QUIETO: Ordenes = { moverX: 0, moverY: 0, saltar: false, giroCamara: 0 };
/** Suelo plano a 0 m en todo el mundo. */
const PLANO: Suelo = (_x, _z, techo) => (techo >= 0 ? 0 : -Infinity);

/** En el centro del pozo, lejos de la pared para que no estorbe. */
const nuevo = () => crearEscalador(0, 0, 0);

function pasos(e: Escalador, n: number, o: Ordenes = QUIETO, suelo: Suelo = PLANO) {
  for (let i = 0; i < n; i++) pasoEscalador(e, o, suelo, PASO);
}

/** Salta (y opcionalmente hace doble salto en el punto más alto) y devuelve la altura máxima. */
function alturaDeSalto(doble: boolean): number {
  const e = nuevo();
  pasoEscalador(e, { ...QUIETO, saltar: true }, PLANO, PASO);
  let max = e.y;
  let dobleHecho = false;
  for (let i = 0; i < 300; i++) {
    const saltar = doble && !dobleHecho && e.vy <= 0;
    if (saltar) dobleHecho = true;
    pasoEscalador(e, { ...QUIETO, saltar }, PLANO, PASO);
    max = Math.max(max, e.y);
    if (e.enSuelo) break;
  }
  return max;
}

describe('correr solo (manteniendo la tecla por el suelo)', () => {
  const ADELANTE: Ordenes = { ...QUIETO, moverY: 1 };
  /** Sin la pared del pozo: aquí se corre lejos. */
  const sinPared = () => null;
  const correr = (e: Escalador, n: number, o: Ordenes) => {
    for (let i = 0; i < n; i++) pasoEscalador(e, o, PLANO, PASO, sinPared);
  };
  it('por el suelo llega a la velocidad de correr solo; sin ello, a la de siempre', () => {
    const e = nuevo();
    correr(e, 60, { ...ADELANTE, correrSolo: true });
    expect(Math.hypot(e.vx, e.vz)).toBeCloseTo(C.velocidadCorrerSolo, 5);
    const f = nuevo();
    correr(f, 60, ADELANTE);
    expect(Math.hypot(f.vx, f.vz)).toBeCloseTo(C.velocidad, 5);
    expect(C.velocidadCorrerSolo).toBeGreaterThan(C.velocidad);
  });

  it('en el aire va como siempre (no se pasa los saltos) y al caer sigue corriendo', () => {
    const e = nuevo();
    correr(e, 60, { ...ADELANTE, correrSolo: true });
    pasoEscalador(e, { ...ADELANTE, correrSolo: true, saltar: true }, PLANO, PASO, sinPared);
    let maxAire = 0;
    for (let i = 0; i < 200 && !e.enSuelo; i++) {
      pasoEscalador(e, { ...ADELANTE, correrSolo: true }, PLANO, PASO, sinPared);
      if (!e.enSuelo && i > 30) maxAire = Math.max(maxAire, Math.hypot(e.vx, e.vz));
    }
    expect(maxAire).toBeLessThanOrEqual(C.velocidad + 1e-6);
    correr(e, 60, { ...ADELANTE, correrSolo: true });
    expect(Math.hypot(e.vx, e.vz)).toBeCloseTo(C.velocidadCorrerSolo, 5);
  });
});

describe('salto', () => {
  it('el salto normal sube unos 3,5 m: llega a cualquier saliente (están a 2-3 m)', () => {
    const h = alturaDeSalto(false);
    expect(h).toBeGreaterThan(3.3);
    expect(h).toBeLessThan(3.6);
    expect(h).toBeGreaterThan(TIPOS.normal.subida[1] + 0.25);
  });

  it('el doble salto añade unos 2 m más', () => {
    const h = alturaDeSalto(true);
    expect(h).toBeGreaterThan(5.2);
    expect(h).toBeLessThan(5.6);
  });

  it('no hay triple salto', () => {
    const e = nuevo();
    pasoEscalador(e, { ...QUIETO, saltar: true }, PLANO, PASO);
    pasos(e, 10);
    pasoEscalador(e, { ...QUIETO, saltar: true }, PLANO, PASO); // doble
    pasos(e, 10);
    const s = pasoEscalador(e, { ...QUIETO, saltar: true }, PLANO, PASO); // triple: nada
    expect(s.salto || s.dobleSalto).toBe(false);
  });

  it('salto guardado: pulsado justo antes de aterrizar, salta al tocar el suelo', () => {
    const e = crearEscalador(10, 0.3, 0);
    e.enSuelo = false;
    e.saltosAereos = 0; // ya gastó el doble salto
    e.vy = -2;
    pasoEscalador(e, { ...QUIETO, saltar: true }, PLANO, PASO); // aún en el aire
    expect(e.enSuelo).toBe(false);
    let salto = false;
    for (let i = 0; i < 10 && !salto; i++) salto = pasoEscalador(e, QUIETO, PLANO, PASO).salto;
    expect(salto).toBe(true);
  });

  it('tiempo coyote: puede saltar justo después de salir de un borde', () => {
    // Suelo solo en x < 10.5: el escalador sale corriendo hacia +x.
    const borde: Suelo = (x, _z, techo) => (x < 10.5 && techo >= 0 ? 0 : -50);
    const e = crearEscalador(10, 0, 0);
    e.vx = C.velocidad;
    const derecha: Ordenes = { ...QUIETO, moverX: 1 };
    let pasosEnElAire = 0;
    while (pasosEnElAire < 3) {
      pasoEscalador(e, derecha, borde, PASO);
      if (!e.enSuelo) pasosEnElAire++;
    }
    const s = pasoEscalador(e, { ...derecha, saltar: true }, borde, PASO);
    expect(s.salto).toBe(true); // salto normal, no el doble
  });
});

describe('suelo y salientes', () => {
  // Un saliente a 2,5 m que ocupa x de 9 a 11 (y el suelo a 0).
  const conSaliente: Suelo = (x, _z, techo) => {
    let s = techo >= 0 ? 0 : -Infinity;
    if (x > 9 && x < 11 && techo >= 2.5) s = 2.5;
    return s;
  };

  it('aterriza sobre el saliente al caer encima', () => {
    const e = crearEscalador(10, 6, 0);
    e.enSuelo = false;
    pasos(e, 120, QUIETO, conSaliente);
    expect(e.enSuelo).toBe(true);
    expect(e.y).toBe(2.5);
  });

  it('lo atraviesa desde abajo al saltar y se queda encima', () => {
    const e = crearEscalador(10, 0, 0);
    pasoEscalador(e, { ...QUIETO, saltar: true }, conSaliente, PASO);
    pasos(e, 120, QUIETO, conSaliente);
    expect(e.y).toBe(2.5);
  });

  it('avisa de cuántos metros ha caído al aterrizar', () => {
    const e = crearEscalador(10, 20, 0);
    e.enSuelo = false;
    let caida = 0;
    for (let i = 0; i < 200 && !caida; i++) caida = pasoEscalador(e, QUIETO, PLANO, PASO).aterrizaje;
    expect(caida).toBeCloseTo(20, 0);
  });

  it('cayendo muy rápido no atraviesa el saliente', () => {
    const e = crearEscalador(10, 3, 0);
    e.enSuelo = false;
    e.vy = -C.velocidadMaxCaida;
    pasos(e, 5, QUIETO, conSaliente);
    expect(e.y).toBe(2.5);
  });
  describe('peldaños (decisión 047)', () => {
    /** Una escalera hacia +x: desde x = 1, peldaños de 0,4 m de alto y 0,6 m de huella hasta 8 m; después, un rellano. */
    const escalera: Suelo = (x, _z, techo) => {
      const n = Math.min(Math.max(Math.floor((x - 1) / 0.6) + 1, 0), 20);
      const h = n * 0.4;
      return techo >= h ? h : techo >= 0 ? 0 : -Infinity;
    };
    /** Un bordillo de 1 m (como el andén) desde x = 3. */
    const bordillo: Suelo = (x, _z, techo) => (x > 3 && techo >= 1 ? 1 : techo >= 0 ? 0 : -Infinity);
    const sinPared = () => null;
    /** Adelante es −(sen g, cos g): con g = −π/2, hacia +x. */
    const HACIA_X: Ordenes = { ...QUIETO, moverY: 1, giroCamara: -Math.PI / 2 };

    it('andando (y corriendo) sube la escalera peldaño a peldaño, sin saltar', () => {
      for (const correrSolo of [false, true]) {
        const e = crearEscalador(0, 0, 0);
        for (let i = 0; i < 300; i++) pasoEscalador(e, { ...HACIA_X, correrSolo }, escalera, PASO, sinPared);
        expect(e.x).toBeGreaterThan(14);
        expect(e.y).toBe(8);
        expect(e.enSuelo).toBe(true);
      }
    });

    it('lo que pasa de un peldaño (el andén, 1 m) no se sube andando', () => {
      const e = crearEscalador(0, 0, 0);
      for (let i = 0; i < 120; i++) pasoEscalador(e, HACIA_X, bordillo, PASO, sinPared);
      expect(e.y).toBe(0);
    });

    it('y tampoco se atraviesa: se queda delante, sin meterse dentro (decisión 082)', () => {
      for (const correrSolo of [false, true]) {
        const e = crearEscalador(0, 0, 0);
        for (let i = 0; i < 120; i++) pasoEscalador(e, { ...HACIA_X, correrSolo }, bordillo, PASO, sinPared);
        // El centro, a casi un radio del bordillo: el cuerpo entero queda fuera.
        expect(e.x).toBeLessThanOrEqual(3 - C.radio * 0.9);
        expect(e.x).toBeGreaterThan(3 - C.radio * 1.2);
        expect(e.y).toBe(0);
      }
    });

    it('contra él en diagonal, se desliza a lo largo', () => {
      const e = crearEscalador(0, 0, 0);
      // Hacia +x y +z a la vez: el bordillo para la x, la z sigue.
      const DIAGONAL: Ordenes = { ...QUIETO, moverY: 1, giroCamara: -Math.PI * 0.75 };
      for (let i = 0; i < 120; i++) pasoEscalador(e, DIAGONAL, bordillo, PASO, sinPared);
      expect(e.x).toBeLessThanOrEqual(3);
      expect(e.z).toBeGreaterThan(3);
    });

    it('saltando sí se sube encima', () => {
      const e = crearEscalador(2, 0, 0);
      pasoEscalador(e, { ...HACIA_X, saltar: true }, bordillo, PASO, sinPared);
      for (let i = 0; i < 120; i++) pasoEscalador(e, HACIA_X, bordillo, PASO, sinPared);
      expect(e.x).toBeGreaterThan(3);
      expect(e.y).toBe(1);
    });

    it('lo que queda por encima de la cabeza no estorba: se pasa por debajo de un saliente alto', () => {
      const alto: Suelo = (x, _z, techo) => (x > 3 && x < 5 && techo >= 2.5 ? 2.5 : techo >= 0 ? 0 : -Infinity);
      const e = crearEscalador(0, 0, 0);
      for (let i = 0; i < 120; i++) pasoEscalador(e, HACIA_X, alto, PASO, sinPared);
      expect(e.x).toBeGreaterThan(5);
    });

    it('si ya estaba dentro (p. ej. al aparecer), puede salir: nunca se queda atrapado', () => {
      const e = crearEscalador(4, 0, 0);
      const HACIA_MENOS_X: Ordenes = { ...QUIETO, moverY: 1, giroCamara: Math.PI / 2 };
      for (let i = 0; i < 120; i++) pasoEscalador(e, HACIA_MENOS_X, bordillo, PASO, sinPared);
      expect(e.x).toBeLessThan(3);
    });

    it('en el aire no se sube al peldaño: aterriza como siempre', () => {
      const e = crearEscalador(2, 0.3, 0);
      e.enSuelo = false;
      const r = pasoEscalador(e, QUIETO, escalera, PASO, sinPared);
      expect(e.y).toBeLessThan(0.3);
      expect(r.aterrizaje).toBe(0);
    });
  });
});

describe('el canto de los salientes (decisión 084)', () => {
  const sinPared = () => null;
  const HACIA_X: Ordenes = { ...QUIETO, moverY: 1, giroCamara: -Math.PI / 2 };
  /** Un saliente desde x = 3 hasta x = 5, con la cara de arriba en `arriba` y su grosor. */
  const saliente = (arriba: number, grosor: number, conGrosor = true): Suelo => {
    const f = ((x: number, _z: number, techo: number) => (x > 3 && x < 5 && techo >= arriba ? arriba : techo >= 0 ? 0 : -Infinity)) as Suelo;
    if (conGrosor) f.grosor = (x, _z, a) => (x > 3 && x < 5 && a === arriba ? grosor : 0);
    return f;
  };
  const andar = (suelo: Suelo) => {
    const e = crearEscalador(0, 0, 0);
    for (let i = 0; i < 150; i++) pasoEscalador(e, HACIA_X, suelo, PASO, sinPared);
    return e;
  };

  it('con la cara de arriba por encima de la cabeza pero el canto a su altura, choca', () => {
    // Arriba a 2 m (por encima de la cabeza, 1,5) y 0,6 de grueso: abajo a 1,4, a la altura de la cabeza.
    const e = andar(saliente(2, 0.6));
    expect(e.x).toBeLessThanOrEqual(3);
  });

  it('si queda entero por encima de la cabeza, se pasa por debajo', () => {
    const e = andar(saliente(2.3, 0.5));
    expect(e.x).toBeGreaterThan(5);
  });

  it('saltando debajo de uno, se da con la cabeza: no lo atraviesa y vuelve a caer (decisión 085)', () => {
    // Encima: de x = −1 a 1, con la cara de arriba a 2,6 m y 0,5 de grueso (la de abajo, a 2,1).
    const techo = ((x: number, _z: number, t: number) => (Math.abs(x) < 1 && t >= 2.6 ? 2.6 : t >= 0 ? 0 : -Infinity)) as Suelo;
    techo.grosor = (x, _z, a) => (Math.abs(x) < 1 && a === 2.6 ? 0.5 : 0);
    const e = crearEscalador(0, 0, 0);
    let maxima = 0;
    for (let i = 0; i < 120; i++) {
      pasoEscalador(e, { ...QUIETO, saltar: i === 0 }, techo, PASO, sinPared);
      maxima = Math.max(maxima, e.y);
    }
    expect(maxima).toBeCloseTo(2.1 - C.alto, 5);
    expect(e.y).toBe(0);
    expect(e.enSuelo).toBe(true);
  });

  it('un bloque grueso choca aunque su cara de arriba quede muy por encima de la cabeza (decisión 121)', () => {
    // 1,9 m de grueso, como los bloques altos de la decisión 117: la cara de arriba a 3,2 m (1,7 por
    // encima de la cabeza) y la de abajo a 1,3. Antes solo se buscaba el canto 1 m por encima: se atravesaba.
    const e = andar(saliente(3.2, 1.9));
    expect(e.x).toBeLessThanOrEqual(3);
  });

  it('saltando pegado a un bloque grueso, con medio cuerpo debajo, no se mete en él: se aparta y sube por su canto (decisión 121)', () => {
    // El bloque, de x = 3 a 5, con la cara de arriba a 4 m y la de abajo a 2,3 (la de los altos, decisión 117).
    // El escalador, con el centro fuera (x = 2,8) pero medio cuerpo debajo: salta y hace el doble salto.
    const suelo = saliente(4, 1.7);
    const e = crearEscalador(2.8, 0, 0);
    let dentro = 0;
    let dobleHecho = false;
    for (let i = 0; i < 150; i++) {
      const saltar = i === 0 || (!dobleHecho && e.vy <= 0 && i > 5);
      if (saltar && i > 0) dobleHecho = true;
      pasoEscalador(e, { ...QUIETO, saltar }, suelo, PASO, sinPared);
      if (!e.agarre && hayPared(suelo, e.x, e.z, e.y)) dentro++;
    }
    expect(dentro).toBe(0);
    expect(e.x).toBeLessThanOrEqual(3 - C.radio * 0.95 + 1e-6); // apartado, fuera de debajo
  });

  it('nunca dentro de algo macizo (decisión 126): con los pies a medio metro de su cara de arriba (la foto de Gabi en el Palau), sale encima', () => {
    // Un bloque de 1,9 m (de x = 3 a 5, arriba a 2): el escalador ha acabado dentro, con los pies a 1,4.
    const suelo = saliente(2, 1.9);
    const e = crearEscalador(4.6, 1.4, 0);
    e.enSuelo = false;
    pasoEscalador(e, QUIETO, suelo, PASO, sinPared);
    expect(macizoEnElCentro(suelo, e.x, e.z, e.y)).toBeNull();
    expect(e.y).toBeCloseTo(2, 6); // de pie encima, sin moverse de lado
    expect(e.x).toBeCloseTo(4.6, 6);
    expect(e.enSuelo).toBe(true);
  });

  it('nunca dentro de algo macizo (decisión 126): metido de lleno, sale por el lado más cerca y no vuelve a entrar', () => {
    const suelo = saliente(3.2, 1.9);
    const e = crearEscalador(4.7, 1.0, 0); // cerca del lado de x = 5, con el bloque entero por encima de los pies
    let dentro = 0;
    for (let i = 0; i < 120; i++) {
      pasoEscalador(e, { ...QUIETO, moverY: 1, giroCamara: Math.PI / 2 }, suelo, PASO, sinPared); // empujando hacia dentro (−x)
      if (macizoEnElCentro(suelo, e.x, e.z, e.y) !== null) dentro++;
    }
    expect(dentro).toBe(0); // fuera desde el primer paso, aunque empuje contra el bloque
    expect(e.x).toBeGreaterThanOrEqual(5);
  });

  it('ya rozando un escalón alto (el zócalo del Palau, la foto de Gabi), corriendo contra él no se mete (decisión 126)', () => {
    // Un bloque hasta el suelo, de 1,2 m (más que un escalón), desde x = 3; el borde del cuerpo ya lo roza.
    const zocalo = ((x: number, _z: number, techo: number) => (x > 3 && techo >= 1.2 ? 1.2 : techo >= 0 ? 0 : -Infinity)) as Suelo;
    zocalo.grosor = () => 0;
    for (const giroCamara of [-Math.PI / 2, -Math.PI / 2 + 0.6, -Math.PI / 2 - 0.6]) {
      const e = crearEscalador(3 - C.radio * 0.95 + 0.02, 0, 0);
      let dentro = 0;
      for (let i = 0; i < 90; i++) {
        pasoEscalador(e, { ...QUIETO, moverY: 1, giroCamara, correrSolo: true }, zocalo, PASO, sinPared);
        if (macizoEnElCentro(zocalo, e.x, e.z, e.y, true) !== null) dentro++;
      }
      expect(dentro).toBe(0);
      expect(e.x).toBeLessThan(3);
      expect(e.y).toBe(0);
    }
  });

  it('nunca flotando dentro de una losa con la cara de arriba a un escalón de los pies (la de Gabi en el Palau): sube encima (decisión 126)', () => {
    // Una losa de 0,6 m con la cara de arriba a 2: los pies a 1,55, sin estar de pie, empujando hacia ella.
    const losa = saliente(2, 0.6);
    for (const o of [QUIETO, HACIA_X]) {
      const e = crearEscalador(4, 2 - C.escalon, 0);
      e.enSuelo = false;
      for (let i = 0; i < 12; i++) pasoEscalador(e, o, losa, PASO, sinPared);
      expect(e.y).toBeCloseTo(2, 6); // encima, no flotando dentro
      expect(e.enSuelo).toBe(true);
    }
  });

  it('nunca dentro de algo macizo (decisión 126): lo que no tiene grosor se sigue atravesando desde abajo', () => {
    const suelo = saliente(2, 0.6, false);
    expect(macizoEnElCentro(suelo, 4, 0, 1)).toBeNull();
  });

  it('sin saber su grosor, como antes: solo cuenta la cara de arriba', () => {
    const e = andar(saliente(2, 0.6, false));
    expect(e.x).toBeGreaterThan(5);
  });
});

describe('carrera', () => {
  it('en diagonal corre igual de rápido que en recto', () => {
    const recto = nuevo();
    const diagonal = nuevo();
    pasos(recto, 60, { ...QUIETO, moverY: 1 });
    pasos(diagonal, 60, { ...QUIETO, moverX: 1, moverY: 1 });
    expect(Math.hypot(diagonal.vx, diagonal.vz)).toBeCloseTo(Math.hypot(recto.vx, recto.vz), 5);
    expect(Math.hypot(recto.vx, recto.vz)).toBeCloseTo(C.velocidad, 5);
  });

  it('al soltar frena en un instante, pero no en seco', () => {
    const e = nuevo();
    pasos(e, 60, { ...QUIETO, moverY: 1 });
    pasos(e, 1);
    expect(Math.hypot(e.vx, e.vz)).toBeGreaterThan(0); // no en seco
    pasos(e, 11);
    expect(Math.hypot(e.vx, e.vz)).toBe(0); // en 0,2 s parado
  });

  it('adelante es hacia donde mira la cámara', () => {
    // Cámara en +x mirando hacia −x: «adelante» tiene que ir hacia −x.
    const e = nuevo();
    pasos(e, 30, { ...QUIETO, moverY: 1, giroCamara: Math.PI / 2 });
    expect(e.vx).toBeLessThan(-5);
    expect(Math.abs(e.vz)).toBeLessThan(1e-9);
  });

  it('no se mete en la pared del pozo', () => {
    const e = crearEscalador(RADIO_PARED - 2, 0, 0);
    pasos(e, 120, { ...QUIETO, moverY: 1, giroCamara: -Math.PI / 2 }); // hacia +x, contra la pared
    expect(Math.hypot(e.x, e.z)).toBeLessThanOrEqual(RADIO_PARED - C.radio + 1e-9);
  });

  it('corriendo de lado junto a la pared, se desliza por ella sin pararse', () => {
    const e = crearEscalador(RADIO_PARED - 1, 0, 0);
    // Cámara hacia el centro (giro −π/2 en x > 0) y en diagonal: adelante (contra la pared) y a la derecha.
    pasos(e, 60, { ...QUIETO, moverY: 1, moverX: 1, giroCamara: -Math.PI / 2 });
    expect(Math.hypot(e.x, e.z)).toBeLessThanOrEqual(RADIO_PARED - C.radio + 1e-9);
    expect(Math.hypot(e.vx, e.vz)).toBeGreaterThan(2);
  });
});

describe('agarrarse al borde y trepar (idea I3)', () => {
  /** Un saliente demasiado alto para el salto (4,5 m) que empieza en x = 1 y sigue hacia +x. */
  const ALTO = 4.5;
  const CORNISA: Suelo = (x, _z, techo) => (x >= 1 && techo >= ALTO ? ALTO : techo >= 0 ? 0 : -Infinity);

  /** Junto al borde, de cara al saliente, salta en vertical y espera a que pase algo. */
  function saltarJuntoAlBorde(x = 0.6): Escalador {
    const e = crearEscalador(x, 0, 0);
    e.orientacion = Math.PI / 2; // mirando hacia +x
    pasoEscalador(e, { ...QUIETO, saltar: true }, CORNISA, PASO);
    for (let i = 0; i < 120 && !e.agarre && !e.enSuelo; i++) pasoEscalador(e, QUIETO, CORNISA, PASO);
    return e;
  }

  it('si el saliente queda a la altura de las manos al caer, se agarra y se queda colgado', () => {
    const e = saltarJuntoAlBorde();
    expect(e.postura).toBe('colgado');
    expect(e.y).toBeCloseTo(ALTO - C.alturaManos, 9);
    expect(e.x).toBeCloseTo(1 - C.radio, 9); // el cuerpo justo delante del borde
    // Sin tocar nada, sigue colgado.
    pasos(e, 120, QUIETO, CORNISA);
    expect(e.postura).toBe('colgado');
    expect(e.y).toBeCloseTo(ALTO - C.alturaManos, 9);
  });

  it('con salto, trepa en el tiempo de trepar y acaba de pie encima', () => {
    const e = saltarJuntoAlBorde();
    pasoEscalador(e, { ...QUIETO, saltar: true }, CORNISA, PASO);
    expect(e.postura).toBe('trepando');
    pasos(e, Math.ceil(C.trepar / PASO) + 1, QUIETO, CORNISA);
    expect(e.enSuelo).toBe(true);
    expect(e.y).toBe(ALTO);
    expect(e.x).toBeGreaterThan(1); // encima del saliente, no en el aire
    expect(e.postura).toBe('quieto');
  });

  it('empujando hacia el saliente también trepa', () => {
    const e = saltarJuntoAlBorde();
    pasos(e, Math.ceil(C.trepar / PASO) + 2, { ...QUIETO, moverX: 1 }, CORNISA); // derecha = +x
    expect(e.enSuelo).toBe(true);
    expect(e.y).toBe(ALTO);
  });

  it('empujando hacia atrás se suelta, cae y no se vuelve a agarrar enseguida', () => {
    const e = saltarJuntoAlBorde();
    pasoEscalador(e, { ...QUIETO, moverX: -1 }, CORNISA, PASO);
    expect(e.agarre).toBeNull();
    expect(e.postura).toBe('cayendo');
    for (let i = 0; i < 120 && !e.enSuelo; i++) pasoEscalador(e, QUIETO, CORNISA, PASO);
    expect(e.enSuelo).toBe(true);
    expect(e.y).toBe(0);
  });

  it('debajo del saliente (no en su borde) no se agarra', () => {
    const e = saltarJuntoAlBorde(2);
    expect(e.agarre).toBeNull();
    expect(e.enSuelo).toBe(true);
    expect(e.y).toBe(0);
  });

  it('cayendo muy rápido no se agarra: no salva una caída larga', () => {
    const e = crearEscalador(0.6, 25, 0);
    e.orientacion = Math.PI / 2;
    e.enSuelo = false;
    for (let i = 0; i < 200 && !e.enSuelo; i++) pasoEscalador(e, QUIETO, CORNISA, PASO);
    expect(e.y).toBe(0);
  });

  it('al agarrarse se corta la caída: luego no cuenta como caída larga', () => {
    const e = saltarJuntoAlBorde();
    expect(e.alturaMaxima).toBeCloseTo(e.y, 9);
  });
});

describe('cuestas de hielo (decisión 041)', () => {
  /** Una cuña de hielo: baja 0,12 m por metro hacia +x; acaba en una pared en x = 3. */
  const PARED = 3;
  const CUNA: Suelo = (x, _z, techo) => {
    if (x < -3) return -Infinity;
    const h = (PARED - x) * 0.12;
    return h <= techo ? h : -Infinity;
  };
  const conPared = (p: { x: number; z: number }) => {
    if (p.x <= PARED - C.radio) return null;
    p.x = PARED - C.radio;
    return { nx: 1, nz: 0 };
  };
  const enCuna = (x: number) => crearEscalador(x, (PARED - x) * 0.12, 0);
  const quieto = (e: Escalador, n: number, o: Ordenes = QUIETO) => {
    for (let i = 0; i < n; i++) pasoEscalador(e, o, CUNA, PASO, conPared);
  };

  it('la cuesta se mide a los lados de los pies; un escalón no cuenta como cuesta', () => {
    expect(cuesta(CUNA, 0, 0, 0.36).x).toBeCloseTo(-0.12);
    expect(cuesta(CUNA, 0, 0, 0.36).z).toBeCloseTo(0);
    expect(cuesta(PLANO, 0, 0, 0)).toEqual({ x: 0, z: 0 });
    // Al lado del borde (x = −3) se usa solo el lado de dentro.
    expect(cuesta(CUNA, -2.95, 0, (PARED + 2.95) * 0.12).x).toBeCloseTo(-0.12);
  });

  it('quieto encima, se desliza hacia la pared sin despegarse del suelo y se queda allí', () => {
    const e = enCuna(-1);
    let despegado = false;
    for (let i = 0; i < 240; i++) {
      pasoEscalador(e, QUIETO, CUNA, PASO, conPared);
      if (!e.enSuelo) despegado = true;
    }
    expect(despegado).toBe(false);
    expect(e.x).toBeCloseTo(PARED - C.radio, 5);
    expect(e.y).toBeCloseTo(C.radio * 0.12, 5);
    expect(e.postura).toBe('quieto'); // resbala, no corre
  });

  it('con crampones se desliza más despacio', () => {
    const sin = enCuna(-2);
    const con = enCuna(-2);
    con.crampones = true;
    quieto(sin, 30);
    quieto(con, 30);
    expect(sin.x - -2).toBeGreaterThan((con.x - -2) * 2);
    expect(con.x).toBeGreaterThan(-2 + 0.2);
  });

  it('corriendo hacia fuera (cuesta arriba) sigue pudiendo salir del saliente', () => {
    const e = enCuna(2);
    e.crampones = true;
    // Con la cámara en giro 0, izquierda (moverX = −1) es −x.
    quieto(e, 60, { ...QUIETO, moverX: -1 });
    expect(e.x).toBeLessThan(-1);
  });
});

describe('la caída lenta, jugando solo (decisión 127)', () => {
  const sinPared = () => null;
  const LENTA: Ordenes = { ...QUIETO, caidaLenta: true };
  function caer(altura: number, o: Ordenes, suelo: Suelo = PLANO) {
    const e = crearEscalador(0, altura, 0);
    Object.assign(e, { enSuelo: false, saltosAereos: 0 });
    let aterrizaje = 0;
    let t = 0;
    let agarre = false;
    let maxBajada = 0;
    for (; t < 60 && !e.enSuelo && !agarre; t += PASO) {
      const s = pasoEscalador(e, o, suelo, PASO, sinPared);
      aterrizaje = Math.max(aterrizaje, s.aterrizaje);
      agarre = s.agarre;
      maxBajada = Math.max(maxBajada, -e.vy);
    }
    return { e, aterrizaje, agarre, maxBajada, t };
  }

  it('una caída de 100 m va despacio, y los metros caídos se cuentan igual', () => {
    const normal = caer(100, QUIETO);
    const lenta = caer(100, LENTA);
    expect(normal.maxBajada).toBeCloseTo(C.velocidadMaxCaida, 5);
    expect(lenta.maxBajada).toBeLessThan(20); // lo que coge antes de que le frene
    expect(lenta.t).toBeGreaterThan(normal.t * 3);
    expect(lenta.aterrizaje).toBeCloseTo(normal.aterrizaje, 6);
  });

  it('va a menos de lo que se puede agarrar: un saliente de mucho más abajo salva la caída', () => {
    expect(C.caidaLentaVelocidad).toBeLessThan(C.agarreCayendo);
    // Una losa a 60 m, justo delante (hacia −z); se cae desde 100 empujando hacia ella al final.
    const losa: Suelo = (_x, z, techo) => (z < -0.6 && techo >= 60 ? 60 : techo >= 0 ? 0 : -Infinity);
    const cae = (caidaLenta: boolean) => {
      const e = crearEscalador(0, 100, 0);
      Object.assign(e, { enSuelo: false, saltosAereos: 0, orientacion: Math.PI });
      for (let i = 0; i < 3000 && !e.enSuelo; i++) {
        if (pasoEscalador(e, { ...QUIETO, caidaLenta }, losa, PASO, sinPared).agarre) return 'agarrado';
      }
      return 'abajo';
    };
    expect(cae(false)).toBe('abajo');
    expect(cae(true)).toBe('agarrado');
  });

  it('un salto, el doble salto y bajar un saliente van como siempre', () => {
    // El doble salto desde el suelo, y caer 5 m: igual con la ayuda y sin ella, paso a paso.
    const a = nuevo();
    const b = nuevo();
    for (let i = 0; i < 200; i++) {
      const saltar = i === 0 || i === 28;
      pasoEscalador(a, { ...QUIETO, saltar }, PLANO, PASO, sinPared);
      pasoEscalador(b, { ...LENTA, saltar }, PLANO, PASO, sinPared);
      expect(b.y).toBe(a.y);
      expect(enCaidaGrande(b)).toBe(false);
    }
    expect(caer(5, LENTA).t).toBe(caer(5, QUIETO).t);
  });

  it('con el paracaídas abierto manda el paracaídas', () => {
    const e = crearEscalador(0, 200, 0);
    Object.assign(e, { enSuelo: false, paracaidas: 'puesto', vy: -20 });
    for (let i = 0; i < 120; i++) pasoEscalador(e, LENTA, PLANO, PASO, sinPared);
    expect(e.vy).toBeCloseTo(-C.paracaidasCaida, 6);
    expect(enCaidaGrande(e)).toBe(false);
  });
});

describe('el paracaídas (decisión 046)', () => {
  const sinPared = () => null;
  /** Cae desde `altura` (con o sin paracaídas) y devuelve lo que pasa. */
  function caer(altura: number, paracaidas: Escalador['paracaidas'], o: Ordenes = QUIETO) {
    const e = crearEscalador(0, altura, 0);
    Object.assign(e, { enSuelo: false, paracaidas, alturaMaxima: altura });
    let abiertos = 0;
    let aterrizaje = 0;
    let maxHorizontal = 0;
    let t = 0;
    for (; t < 120 && !e.enSuelo; t += PASO) {
      const s = pasoEscalador(e, o, PLANO, PASO, sinPared);
      if (s.paracaidas) abiertos++;
      aterrizaje = Math.max(aterrizaje, s.aterrizaje);
      maxHorizontal = Math.max(maxHorizontal, Math.hypot(e.vx, e.vz));
    }
    return { e, abiertos, aterrizaje, maxHorizontal, t };
  }

  it('sin él no se abre nada: una caída de 100 m es una caída', () => {
    const r = caer(100, 'sin');
    expect(r.abiertos).toBe(0);
    expect(r.aterrizaje).toBeGreaterThan(90);
  });

  it('puesto, se abre solo una vez al caer con el suelo lejos; se baja despacio y sin daño', () => {
    const r = caer(100, 'puesto');
    expect(r.abiertos).toBe(1);
    expect(r.aterrizaje).toBeLessThan(1);
    // ~100 m a 4 m/s: tarda bastante más que cayendo (unos 2,7 s).
    expect(r.t).toBeGreaterThan(20);
    // Al tocar el suelo se recoge, pero sigue puesto para la próxima.
    expect(r.e.paracaidas).toBe('puesto');
  });

  it('abierto, la caída se frena hasta su velocidad (sin pararse en seco)', () => {
    const e = crearEscalador(0, 200, 0);
    Object.assign(e, { enSuelo: false, paracaidas: 'puesto', vy: -20 });
    pasoEscalador(e, QUIETO, PLANO, PASO, sinPared);
    expect(e.paracaidas).toBe('abierto');
    expect(e.vy).toBeLessThan(-C.paracaidasCaida);
    for (let i = 0; i < 60; i++) pasoEscalador(e, QUIETO, PLANO, PASO, sinPared);
    expect(e.vy).toBeCloseTo(-C.paracaidasCaida, 6);
  });

  it('saltando en el suelo (también con doble salto) no se abre', () => {
    const e = nuevo();
    e.paracaidas = 'puesto';
    pasoEscalador(e, { ...QUIETO, saltar: true }, PLANO, PASO, sinPared);
    let doble = false;
    for (let i = 0; i < 300 && !e.enSuelo; i++) {
      const saltar: boolean = !doble && e.vy <= 0;
      doble ||= saltar;
      pasoEscalador(e, { ...QUIETO, saltar }, PLANO, PASO, sinPared);
      expect(e.paracaidas).toBe('puesto');
    }
  });

  it('sin pulsar planea hacia donde mira; pulsando va más rápido, sin pasar de su velocidad', () => {
    const solo = caer(100, 'puesto');
    expect(Math.hypot(solo.e.x, solo.e.z)).toBeGreaterThan(C.paracaidasPlaneo * 15);
    const r = caer(100, 'puesto', { ...QUIETO, moverY: 1 });
    expect(r.maxHorizontal).toBeLessThanOrEqual(C.paracaidasVelocidad + 1e-9);
    expect(Math.hypot(r.e.x, r.e.z)).toBeGreaterThan(Math.hypot(solo.e.x, solo.e.z));
  });

  it('abierto no se salta ni se agarra', () => {
    const e = crearEscalador(0, 200, 0);
    Object.assign(e, { enSuelo: false, paracaidas: 'abierto', vy: -C.paracaidasCaida });
    const s = pasoEscalador(e, { ...QUIETO, saltar: true }, PLANO, PASO, sinPared);
    expect(s.salto || s.dobleSalto).toBe(false);
    expect(e.vy).toBeLessThan(0);
  });
});
