import { describe, expect, it } from 'vitest';
import { crearEscalador, pasoEscalador, type Escalador, type Ordenes } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { aLocalMadrid, aMundoMadrid, plantaTorre, SUELO_MADRID, TORRES } from './madrid.ts';
import {
  ANCHO_ZIGZAG_PUERTA,
  ALTURA_PASARELA,
  AZOTEA,
  BARANDILLA_PORTAL,
  CENTRO_ANILLO,
  CIMA_PUERTA,
  CIUDADES,
  APERTURA,
  DISTANCIA_APERTURA,
  LLAVES_PORTAL,
  MARCAS_POR_TANDA,
  RADIO_LETRA,
  RADIO_MARCA,
  TAM_LETRA,
  TAM_MARCA,
  PASARELA,
  PORTAL,
  RAMPA,
  SOPORTES_PORTAL,
  Z_CARA,
  anguloMarca,
  barandillaPortal,
  faseApertura,
  llavesPortal,
  llegaALaRampa,
  marcasPortal,
  alturaSueloMadridConPuerta,
  alturaSueloPuerta,
  centroCara,
  enCaraPuerta,
  generarFragmentosPuerta,
  generarPuerta,
  limiteMadridConPuerta,
  sobreSalientePuerta,
  tocaPortal,
} from './puerta.ts';
import type { Limite } from './ladera.ts';
import { crearMundo } from './mundo.ts';
import { generarPalau } from './palau.ts';

const SEMILLAS = [1, 7, 42, 777, 2026];

describe('la subida de la Puerta de Europa (decisión 049)', () => {
  it('va de la plaza (810 m) a la azotea (960 m), con saltos de saliente a saliente que se pueden dar', () => {
    for (const s of SEMILLAS) {
      const p = generarPuerta(s);
      expect(p.base).toBe(SUELO_MADRID);
      expect(p.rellano).toBe(CIMA_PUERTA);
      expect(p.salientes.length).toBeGreaterThan(40);
      let antes = p.base;
      for (const x of p.salientes) {
        expect(x.y - antes).toBeGreaterThan(0.9);
        expect(x.y - antes).toBeLessThanOrEqual(4.2 + 1e-9);
        antes = x.y;
      }
      // El último deja la azotea a 2-3 m.
      expect(p.rellano - antes).toBeGreaterThanOrEqual(2 - 1e-9);
      expect(p.rellano - antes).toBeLessThanOrEqual(3 + 1e-9);
    }
  });

  it('el zigzag sigue el medio de la cara, que se mueve con la inclinación, y no se sale de ella', () => {
    for (const s of SEMILLAS) {
      for (const x of generarPuerta(s).salientes) {
        const cara = plantaTorre(-1, x.y - SUELO_MADRID);
        expect(x.u - x.ancho / 2).toBeGreaterThan(cara.x0 + 1);
        expect(x.u + x.ancho / 2).toBeLessThan(cara.x1 - 1);
        expect(Math.abs(x.u - centroCara(x.y))).toBeLessThan(ANCHO_ZIGZAG_PUERTA + 4);
      }
    }
    // Arriba, la cara está 59 m más hacia la otra torre que abajo.
    expect(centroCara(CIMA_PUERTA) - centroCara(SUELO_MADRID)).toBeCloseTo(TORRES.alto * Math.tan(TORRES.inclinacion));
  });

  it('es la misma para la misma semilla y otra para otra (y no es la del Palau)', () => {
    expect(generarPuerta(42)).toEqual(generarPuerta(42));
    expect(generarPuerta(42).salientes[5]).not.toEqual(generarPuerta(43).salientes[5]);
    expect(generarPuerta(42).salientes.map((x) => x.y)).not.toEqual(generarPalau(42).salientes.map((x) => x.y));
  });

  it('los salientes se pisan delante de la cara; la azotea, la rampa y la pasarela del Portal, arriba', () => {
    const p = generarPuerta(7);
    const s = p.salientes[10]!;
    expect(sobreSalientePuerta(s, s.u, Z_CARA - s.fondo / 2)).toBe(true);
    expect(alturaSueloPuerta(p, s.u, Z_CARA - s.fondo / 2, s.y + 0.01)).toBe(s.y);
    expect(alturaSueloPuerta(p, s.u, Z_CARA + 1, s.y + 0.01)).toBe(-Infinity); // dentro de la torre, nada
    const cx = (AZOTEA.x0 + AZOTEA.x1) / 2;
    expect(alturaSueloPuerta(p, cx, -10, CIMA_PUERTA + 1)).toBe(CIMA_PUERTA);
    // La rampa sube poco a poco; la pasarela, arriba, solo cuenta si se llega a ella (por debajo se pasa).
    expect(alturaSueloPuerta(p, PORTAL.x, RAMPA.z0 + 0.01, CIMA_PUERTA + 1)).toBeCloseTo(CIMA_PUERTA, 1);
    expect(alturaSueloPuerta(p, PORTAL.x, (RAMPA.z0 + RAMPA.z1) / 2, CIMA_PUERTA + 3)).toBeCloseTo(CIMA_PUERTA + PORTAL.pasarela.alto / 2, 5);
    expect(alturaSueloPuerta(p, PORTAL.x, PORTAL.z, ALTURA_PASARELA + 0.1)).toBe(ALTURA_PASARELA);
    expect(alturaSueloPuerta(p, PORTAL.x, PORTAL.z, CIMA_PUERTA + 0.45)).toBe(CIMA_PUERTA);
  });

  it('en la azotea el pretil no deja caerse por el norte ni por los lados; por el sur (la subida) sí se puede bajar', () => {
    const cx = (AZOTEA.x0 + AZOTEA.x1) / 2;
    const norte = aMundoMadrid(cx, AZOTEA.z1 + 0.5);
    expect(limiteMadridConPuerta(norte, CIMA_PUERTA)).not.toBeNull();
    const oeste = aMundoMadrid(AZOTEA.x0 - 0.2, 0);
    expect(limiteMadridConPuerta(oeste, CIMA_PUERTA)).not.toBeNull();
    const sur = aMundoMadrid(cx, AZOTEA.z0 - 0.5);
    expect(limiteMadridConPuerta(sur, CIMA_PUERTA)).toBeNull();
  });

  it('desde el último saliente se sube a la azotea de un salto', () => {
    for (const semilla of SEMILLAS) {
      const p = generarPuerta(semilla);
      const s = p.salientes[p.salientes.length - 1]!;
      const suelo = (x: number, z: number, techo: number) => alturaSueloMadridConPuerta(p, x, z, techo);
      const w = aMundoMadrid(s.u, Z_CARA - 0.5);
      const e: Escalador = crearEscalador(w.x, s.y, w.z);
      e.enSuelo = true;
      // Hacia +z (la cara): con giro π, adelante es +z.
      const o: Ordenes = { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI };
      pasoEscalador(e, { ...o, saltar: true }, suelo, PASO, limiteMadridConPuerta);
      let doble = false;
      for (let i = 0; i < 600 && !(e.enSuelo && e.y >= CIMA_PUERTA - 1e-6); i++) {
        const saltar = !doble && e.vy < 0;
        if (saltar) doble = true;
        pasoEscalador(e, { ...o, saltar }, suelo, PASO, limiteMadridConPuerta);
      }
      expect(e.y, `semilla ${semilla}`).toBeGreaterThanOrEqual(CIMA_PUERTA - 1e-6);
    }
  });

  it('el Portal: se entra cruzando el anillo de pie en la pasarela; al lado o abajo, no', () => {
    expect(tocaPortal(PORTAL.x, ALTURA_PASARELA, PORTAL.z)).toBe(true);
    expect(tocaPortal(PORTAL.x + PORTAL.radio + 1, ALTURA_PASARELA, PORTAL.z)).toBe(false);
    expect(tocaPortal(PORTAL.x, ALTURA_PASARELA, PORTAL.z - 2)).toBe(false);
    expect(tocaPortal(PORTAL.x, CIMA_PUERTA, PORTAL.z)).toBe(false); // por debajo de la pasarela
    expect(tocaPortal(PORTAL.x, SUELO_MADRID, PORTAL.z)).toBe(false);
    // La rampa y la pasarela, dentro de la azotea, y la pasarela pasa por dentro del anillo.
    for (const r of [RAMPA, PASARELA]) {
      expect(r.x0).toBeGreaterThan(AZOTEA.x0);
      expect(r.x1).toBeLessThan(AZOTEA.x1);
      expect(r.z0).toBeGreaterThan(AZOTEA.z0);
      expect(r.z1).toBeLessThan(AZOTEA.z1);
    }
    expect(PASARELA.x1 - PORTAL.x).toBeLessThan(PORTAL.radio - 1);
    // La rampa no tapa el sitio donde se llega a la azotea en la carrera (8 m dentro desde el borde sur).
    expect(RAMPA.z0).toBeGreaterThan(Z_CARA + 10);
  });

  it('el anillo va alto: ninguna marca toca la azotea y el borde de dentro queda encima de la pasarela', () => {
    for (let i = 0; i < MARCAS_POR_TANDA; i++) {
      expect(CENTRO_ANILLO + Math.sin(anguloMarca(i)) * RADIO_LETRA - TAM_LETRA / 2, `marca ${i}`).toBeGreaterThan(0.5);
    }
    // El aro entero, por encima de la azotea.
    expect(CENTRO_ANILLO - PORTAL.radio - PORTAL.aro).toBeGreaterThan(0.5);
    expect(CENTRO_ANILLO - PORTAL.radio).toBeGreaterThanOrEqual(PORTAL.pasarela.alto);
  });

  it('ninguna marca queda detrás de la rampa ni de los soportes: abajo queda un hueco libre', () => {
    for (let i = 0; i < MARCAS_POR_TANDA; i++) {
      const a = anguloMarca(i);
      // El triángulo y su letra: o bien por encima de la barandilla de la pasarela, o bien a un lado de la rampa (1 m de margen).
      const x = Math.cos(a) * RADIO_MARCA;
      const y = CENTRO_ANILLO + Math.sin(a) * Math.max(RADIO_MARCA, RADIO_LETRA);
      const porEncima = y - TAM_MARCA > PORTAL.pasarela.alto + BARANDILLA_PORTAL;
      const aUnLado = Math.abs(x) - TAM_MARCA > PORTAL.pasarela.ancho / 2 + 1;
      expect(porEncima || aUnLado, `marca ${i}`).toBe(true);
      // Y lejos de los soportes (a 40° del punto más bajo): al menos 15°.
      for (const s of [-1, 1]) {
        const soporte = -Math.PI / 2 + s * (Math.PI * 2) / 9;
        const d = Math.abs(Math.atan2(Math.sin(a - soporte), Math.cos(a - soporte)));
        expect(d, `marca ${i}`).toBeGreaterThan((15 * Math.PI) / 180);
      }
    }
    // Simétricas: la primera y la última, a la misma altura; la del medio, arriba del todo.
    expect(Math.sin(anguloMarca(0))).toBeCloseTo(Math.sin(anguloMarca(MARCAS_POR_TANDA - 1)), 9);
    expect(anguloMarca(4)).toBeCloseTo(Math.PI / 2, 9);
  });

  it('las ciudades son las del 2D en su orden, sin dos marcas iguales', () => {
    expect(CIUDADES.slice(0, 9).map((c) => c.nombre)).toEqual(['València', 'Madrid', 'París', 'Londres', 'Nueva York', 'Roma', 'El Cairo', 'Tokio', 'Río']);
    expect(CIUDADES).toHaveLength(21);
    expect(CIUDADES[CIUDADES.length - 1]!.nombre).toBe('Alemania');
    expect(new Set(CIUDADES.map((c) => c.marca)).size).toBe(CIUDADES.length);
  });

  it('las marcas van por tandas de 9: se ve la tanda de la siguiente ciudad, con las visitadas encendidas', () => {
    // En Madrid (2 visitadas): la 1.ª tanda, València y Madrid encendidas.
    const madrid = marcasPortal(2);
    expect(madrid.tanda).toBe(0);
    expect(madrid.encendidas).toBe(2);
    expect(madrid.ciudades.map((c) => c?.marca)).toEqual(['V', 'M', 'P', 'L', 'NY', 'R', 'C', 'T', 'RÍO']);
    // En Río (9): la tanda 1 ya está completa, se pasa a la 2.ª (de Sídney a Canadá), todas apagadas.
    const rio = marcasPortal(9);
    expect(rio.tanda).toBe(1);
    expect(rio.encendidas).toBe(0);
    expect(rio.ciudades[0]?.nombre).toBe('Sídney');
    expect(rio.ciudades[8]?.nombre).toBe('Canadá');
    // El Portal por el que se llega a Río enseña la 1.ª, entera encendida (decisión 130).
    expect(marcasPortal(9, 0)).toMatchObject({ tanda: 0, encendidas: 9 });
    expect(marcasPortal(9, 0).ciudades[8]?.nombre).toBe('Río');
    // La última tanda solo tiene 3 ciudades: el resto, huecos vacíos.
    const ultima = marcasPortal(19);
    expect(ultima.tanda).toBe(2);
    expect(ultima.ciudades.map((c) => c?.nombre ?? null)).toEqual(['Turquía', 'Antártida', 'Alemania', null, null, null, null, null, null]);
    expect(ultima.encendidas).toBe(1);
    expect(marcasPortal(99).tanda).toBe(2);
  });

  it('las marcas van incrustadas en el aro: el triángulo y la letra caben entre el borde de dentro y el de fuera', () => {
    expect(RADIO_MARCA - TAM_MARCA).toBeGreaterThanOrEqual(PORTAL.radio);
    expect(RADIO_MARCA + TAM_MARCA / 2).toBeLessThanOrEqual(RADIO_LETRA - TAM_LETRA / 2 + 0.1);
    expect(RADIO_LETRA + TAM_LETRA / 2).toBeLessThanOrEqual(PORTAL.radio + PORTAL.aro);
  });

  it('la llave: solo cuentan los fragmentos de Madrid (40-42)', () => {
    expect(llavesPortal([])).toBe(0);
    expect(llavesPortal([0, 1, 2, 30, 31, 32])).toBe(0);
    expect(llavesPortal([40, 2, 42])).toBe(2);
    expect(llavesPortal([40, 41, 42])).toBe(LLAVES_PORTAL);
  });

  it('se abre al acercarse a la rampa (a 5 m): en la azotea lejos o abajo en la plaza, no', () => {
    expect(llegaALaRampa(PORTAL.x, CIMA_PUERTA, RAMPA.z0 - DISTANCIA_APERTURA + 0.1)).toBe(true); // a 5 m del pie
    expect(llegaALaRampa(PORTAL.x, ALTURA_PASARELA, PORTAL.z)).toBe(true); // ya en la pasarela
    expect(llegaALaRampa(PORTAL.x, CIMA_PUERTA, RAMPA.z0 - DISTANCIA_APERTURA - 0.5)).toBe(false); // aún lejos
    expect(llegaALaRampa(RAMPA.x1 + 8, CIMA_PUERTA, RAMPA.z0 + 2)).toBe(false); // lejos a un lado
    expect(llegaALaRampa(PORTAL.x, SUELO_MADRID, RAMPA.z0)).toBe(false); // abajo
    // Donde se llega a la azotea (en la carrera y con ?altura=1100) aún está lejos: se ve abrirse al andar hacia ella.
    expect(llegaALaRampa(PORTAL.x, CIMA_PUERTA, Z_CARA + 8)).toBe(false);
  });

  it('la apertura: cerrado → el diafragma se abre → sale la columna de energía (toda la rampa) y vuelve → abierto', () => {
    expect(APERTURA.largo).toBeGreaterThanOrEqual(PORTAL.rampa.largo);
    const cerrado = faseApertura(-1);
    expect(cerrado).toEqual({ iris: 0, remolino: 0, estallido: 0, abierto: false });
    // A medio abrir el diafragma: aún sin remolino ni columna, y no se cruza.
    const medio = faseApertura(APERTURA.iris / 2);
    expect(medio.iris).toBeGreaterThan(0.3);
    expect(medio.iris).toBeLessThan(0.7);
    expect(medio.remolino).toBe(0);
    expect(medio.estallido).toBe(0);
    expect(medio.abierto).toBe(false);
    // La columna llega a 1 m y vuelve a 0.
    let maximo = 0;
    for (let t = APERTURA.iris; t <= APERTURA.iris + APERTURA.estallido + 0.1; t += 1 / 60) maximo = Math.max(maximo, faseApertura(t).estallido);
    expect(maximo).toBeCloseTo(APERTURA.largo, 2);
    const despues = faseApertura(APERTURA.iris + APERTURA.estallido + 1);
    expect(despues).toEqual({ iris: 1, remolino: 1, estallido: 0, abierto: true });
  });

  it('andando desde la azotea se sube por la rampa (no resbala: no es hielo), se cruza el anillo ABIERTO y no se cae de la pasarela', () => {
    const suelo = crearMundo(7).suelo;
    const abierto: Limite = (p, y) => limiteMadridConPuerta(p, y, { madrid: true });
    const w = aMundoMadrid(PORTAL.x, RAMPA.z0 - 3);
    const e: Escalador = crearEscalador(w.x, CIMA_PUERTA, w.z);
    e.enSuelo = true;
    // Hacia +z (al norte, hacia el Portal): con giro π, adelante es +z.
    const o: Ordenes = { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI };
    let cruza = false;
    for (let i = 0; i < 60 * 8 && !cruza; i++) {
      pasoEscalador(e, o, suelo, PASO, abierto);
      const l = aLocalMadrid(e.x, e.z);
      cruza = tocaPortal(l.x, e.y, l.z);
      expect(e.enSuelo, `paso ${i}`).toBe(true);
    }
    expect(cruza, JSON.stringify({ ...aLocalMadrid(e.x, e.z), y: e.y - CIMA_PUERTA })).toBe(true);
    // Y sigue andando un poco: ya está en la pasarela, detrás del anillo, sin caerse.
    for (let i = 0; i < 24; i++) pasoEscalador(e, o, suelo, PASO, abierto);
    expect(aLocalMadrid(e.x, e.z).z).toBeGreaterThan(PORTAL.z + PORTAL.grueso / 2);
    expect(e.enSuelo).toBe(true);
    expect(e.y).toBeCloseTo(ALTURA_PASARELA, 5);
  });

  // Gabi (4-dic): «atravieso el ojo cerrado, el círculo y las barandas de atrás del Portal» (decisión 089).
  describe('el aro, el ojo y las barandillas no se atraviesan (decisión 089)', () => {
    const suelo = crearMundo(7).suelo;
    function andar(x: number, y: number, z: number, giro: number, pasos: number, abierto = false, saltarEn = -1) {
      const w = aMundoMadrid(x, z);
      const e: Escalador = crearEscalador(w.x, y, w.z);
      e.enSuelo = true;
      for (let i = 0; i < pasos; i++) pasoEscalador(e, { moverX: 0, moverY: 1, saltar: i === saltarEn, giroCamara: giro }, suelo, PASO, (p, yy) => limiteMadridConPuerta(p, yy, { madrid: abierto }));
      return { ...aLocalMadrid(e.x, e.z), y: e.y };
    }
    const NORTE = Math.PI;
    const SUR = 0;
    it('con el ojo cerrado, por la pasarela se para delante del anillo (y por detrás, también)', () => {
      const delante = andar(PORTAL.x, ALTURA_PASARELA, PORTAL.z - 2.5, NORTE, 120);
      expect(delante.z).toBeLessThan(PORTAL.z - PORTAL.grueso / 2);
      const detras = andar(PORTAL.x, ALTURA_PASARELA, PASARELA.z1 - 0.5, SUR, 120);
      expect(detras.z).toBeGreaterThan(PORTAL.z + PORTAL.grueso / 2);
    });
    it('abierto, se pasa por el medio; pero el aro no (desde la azotea), y cerrado, tampoco saltando junto a la pasarela', () => {
      expect(andar(PORTAL.x, ALTURA_PASARELA, PORTAL.z - 2.5, NORTE, 120, true).z).toBeGreaterThan(PORTAL.z + PORTAL.grueso / 2);
      // Por la azotea, por un lado, entre la pasarela y el soporte: el aro llega hasta abajo.
      const x = PORTAL.x + PORTAL.pasarela.ancho / 2 + 0.8;
      expect(andar(x, CIMA_PUERTA, PORTAL.z - 4, NORTE, 200, true).z).toBeLessThan(PORTAL.z - PORTAL.grueso / 2);
      expect(andar(x, CIMA_PUERTA, PORTAL.z + 4, SUR, 200, false, 30).z).toBeGreaterThan(PORTAL.z + PORTAL.grueso / 2);
    });
    it('desde fuera, a su altura, la barandilla del fondo del balcón para (antes se le metía dentro)', () => {
      // Saltando desde la azotea, por detrás del balcón y hacia él: no se mete por la barandilla.
      const w = aMundoMadrid(PORTAL.x, PASARELA.z1 + 1.5);
      const e: Escalador = crearEscalador(w.x, CIMA_PUERTA, w.z);
      e.enSuelo = true;
      let enElBalcon = false;
      for (let i = 0; i < 90; i++) {
        pasoEscalador(e, { moverX: 0, moverY: 1, saltar: i === 0, giroCamara: SUR }, suelo, PASO, limiteMadridConPuerta);
        if (aLocalMadrid(e.x, e.z).z < PASARELA.z1 && e.y > ALTURA_PASARELA - 0.1) enElBalcon = true;
      }
      expect(enElBalcon).toBe(false);
    });
  });

  it('las barandillas: en la pasarela no se cae por los lados ni por el fondo; desde fuera, la rampa baja y los soportes no se atraviesan', () => {
    const suelo = crearMundo(7).suelo;
    const andar = (x: number, y: number, z: number, giro: number, pasos: number) => {
      const w = aMundoMadrid(x, z);
      const e: Escalador = crearEscalador(w.x, y, w.z);
      e.enSuelo = true;
      for (let i = 0; i < pasos; i++) pasoEscalador(e, { moverX: 0, moverY: 1, saltar: false, giroCamara: giro }, suelo, PASO, limiteMadridConPuerta);
      return { ...aLocalMadrid(e.x, e.z), y: e.y, enSuelo: e.enSuelo };
    };
    // En la pasarela, hacia −x (giro π/2: adelante es −x) y hacia el norte (+z): se queda arriba.
    const lado = andar(PORTAL.x, ALTURA_PASARELA, PORTAL.z + 2, Math.PI / 2, 120);
    expect(lado.y).toBeCloseTo(ALTURA_PASARELA, 5);
    expect(lado.x).toBeGreaterThan(PASARELA.x0);
    const fondo = andar(PORTAL.x, ALTURA_PASARELA, PORTAL.z + 1, Math.PI, 120);
    expect(fondo.y).toBeCloseTo(ALTURA_PASARELA, 5);
    expect(fondo.z).toBeLessThan(PASARELA.z1);
    // En la azotea, de lado contra la parte baja de la rampa (hacia +x): no se mete.
    const contra = andar(PASARELA.x0 - 2, CIMA_PUERTA, RAMPA.z0 + 4, -Math.PI / 2, 120);
    expect(contra.x).toBeLessThan(PASARELA.x0);
    expect(contra.y).toBe(CIMA_PUERTA);
    // Y las zapatas de los soportes.
    const z = SOPORTES_PORTAL[0]!;
    expect(barandillaPortal({ x: (z.x0 + z.x1) / 2, z: PORTAL.z }, CIMA_PUERTA)).not.toBeNull();
    // Saltando por encima de la barandilla, sí se sale (como en la plaza).
    expect(barandillaPortal({ x: PASARELA.x0 + 0.05, z: PORTAL.z + 2 }, ALTURA_PASARELA + BARANDILLA_PORTAL + 0.1)).toBeNull();
  });

  it('junto a la cara (y subiéndola) la cámara mira a la torre; en la plaza lejos, no', () => {
    const p = generarPuerta(7);
    const s = p.salientes[30]!;
    expect(enCaraPuerta(s.u, Z_CARA - 2, s.y)).toBe(true);
    expect(enCaraPuerta(0, -150, SUELO_MADRID)).toBe(false);
  });

  it('un fragmento por tercio (ids 40-42), sobre un saliente', () => {
    const p = generarPuerta(7);
    const f = generarFragmentosPuerta(7, p, 3);
    expect(f.map((x) => x.id)).toEqual([40, 41, 42]);
    for (const x of f) expect(p.salientes.some((s) => Math.abs(s.y + 1.2 - x.y) < 1e-9 && Math.abs(s.u - x.x) < 1e-9)).toBe(true);
  });
});
