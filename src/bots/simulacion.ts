/*
 * Simula una subida completa de un tramo con el cerebro del ordenador, con
 * el mismo movimiento y las mismas reglas que el juego, sin navegador.
 * Responde a «¿se puede subir esta torre?» y «¿cuánto daño hacen los
 * murciélagos?» en milisegundos.
 */
import { generarRatPenats } from '../reglas/ratpenat.ts';
import { crearEscalador, pasoEscalador, type Escalador, type Suelo } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import {
  crearPartida,
  generarFragmentos,
  generarMurcielagos,
  murcielagosDelTramo,
  pasoPartida,
  type Peligros,
} from '../reglas/partida.ts';
import { generarAguilas, viento } from '../reglas/aire.ts';
import { grosorLadera, grosorPalau, grosorPuerta, grosorTorre } from '../reglas/grosores.ts';
import { INDICE_LADERA, alturaSueloLadera, conCrampones, generarLadera, limiteMundo, salidaLadera, type Ladera, type Limite } from '../reglas/ladera.ts';
import { generarFragmentosLadera } from '../reglas/partida.ts';
import { alturaSuelo, generarTramo, puntoDeSalida } from '../reglas/torre.ts';
import { crearCerebro, siguienteObjetivoColiseo, siguienteObjetivoPiramide, siguienteObjetivoEiffel, siguienteObjetivoEmpire, siguienteObjetivoShard, siguienteObjetivoLadera, siguienteObjetivoPalau, siguienteObjetivoPuerta, type Cerebro } from './cerebro.ts';
import { INDICE_PARIS, generarFragmentosEiffel, zCaraSaliente } from '../reglas/eiffel.ts';
import { generarGallos } from '../reglas/gallos.ts';
import { INDICE_LONDRES, aMundoLondres, generarFragmentosShard, zCaraSalienteShard } from '../reglas/londres.ts';
import { generarCuervos } from '../reglas/cuervos.ts';
import { INDICE_NUEVA_YORK, aMundoNuevaYork, generarFragmentosEmpire, zCaraSalienteEmpire } from '../reglas/nuevaYork.ts';
import { generarRatas } from '../reglas/ratas.ts';
import { INDICE_ROMA, aMundoRoma, generarFragmentosColiseo, zCaraSalienteRoma } from '../reglas/roma.ts';
import { generarGatos } from '../reglas/gatos.ts';
import { INDICE_EL_CAIRO, aMundoElCairo, generarFragmentosPiramide, zCaraSalientePiramide } from '../reglas/elCairo.ts';
import { generarCamellos } from '../reglas/camellos.ts';
import { aMundoParis } from '../reglas/paris.ts';
import { crearMundo } from '../reglas/mundo.ts';
import { INDICE_PUERTA, Z_CARA, alturaSueloMadridConPuerta, generarFragmentosPuerta, generarPuerta, limiteMadridConPuerta } from '../reglas/puerta.ts';
import { aMundoMadrid } from '../reglas/madrid.ts';
import { INDICE_PALAU, SUELO_PALAU, generarFragmentosPalau, generarPalau, zInterior } from '../reglas/palau.ts';
import { REGLAS } from '../reglas/partida.ts';
import { aMundoValencia, alturaSueloValencia, limiteValencia } from '../reglas/valencia.ts';

export interface ResultadoSimulacion {
  semilla: number;
  /** Ha llegado al rellano de arriba. */
  llego: boolean;
  /** Se ha quedado sin vida. */
  murio: boolean;
  segundos: number;
  saltos: number;
  doblesSaltos: number;
  /** Veces que se ha quedado corto y se ha agarrado al borde. */
  agarres: number;
  /** Caídas de más de 5 m (se ha equivocado de saliente). */
  tropiezos: number;
  golpes: number;
  fragmentos: number;
  vida: number;
}

export interface OpcionesSimulacion {
  /** Qué tramo se sube (0 = la cueva, 1 = la grieta, 2 = la ladera, 3 = el Palau, 4 = la Puerta de Europa). */
  tramo?: number;
  /** Sin él, los del tramo (`murcielagosDelTramo`). En la ladera, son águilas (sin él, `AIRE.aguilas`). */
  murcielagos?: number;
  /** Corta si tarda más (s). */
  limite?: number;
  /** Se llama en cada paso con el escalador (para seguirlo: el lobo probador, depurar). */
  traza?: (e: Escalador, t: number) => void;
}

/** Lo que necesita la simulación de un tramo: dónde se pisa, por dónde no se pasa, peligros, salida y cerebro. */
interface Escenario {
  base: number;
  rellano: number;
  suelo: Suelo;
  limite?: Limite;
  peligros: Peligros;
  salida: { x: number; z: number };
  cerebro: Cerebro;
  /** En la ladera: para ponerse los crampones. */
  ladera?: Ladera;
}

function escenario(semilla: number, indice: number, murcielagos?: number): Escenario {
  if (indice === INDICE_EL_CAIRO) {
    // La Gran Pirámide (El Cairo): se sale del desierto, delante de la cara sur, con el mundo entero y sus camellos
    // (con `murcielagos` = 0, sin ellos).
    const m = crearMundo(semilla);
    const t = m.piramide;
    const s = t.salientes[0]!;
    return {
      base: t.base,
      rellano: t.rellano,
      suelo: m.suelo,
      limite: m.limite,
      peligros: {
        fragmentos: generarFragmentosPiramide(semilla, t, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoElCairo(f.x, f.z) })),
        murcielagos: [],
        camellos: murcielagos === 0 ? [] : generarCamellos(semilla, t),
      },
      salida: aMundoElCairo(s.u, zCaraSalientePiramide(s) - 9),
      cerebro: crearCerebro((es, apoyo) => siguienteObjetivoPiramide(es, t, apoyo)),
    };
  }
  if (indice === INDICE_ROMA) {
    // El Coliseo y su andamio (Roma): se sale de la plaza, delante de la fachada sur, con el mundo entero y sus gatos
    // (con `murcielagos` = 0, sin ellos).
    const m = crearMundo(semilla);
    const t = m.coliseo;
    const s = t.salientes[0]!;
    return {
      base: t.base,
      rellano: t.rellano,
      suelo: m.suelo,
      limite: m.limite,
      peligros: {
        fragmentos: generarFragmentosColiseo(semilla, t, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoRoma(f.x, f.z) })),
        murcielagos: [],
        gatos: murcielagos === 0 ? [] : generarGatos(semilla, t),
      },
      salida: aMundoRoma(s.u, zCaraSalienteRoma(s) - 9),
      cerebro: crearCerebro((es, apoyo) => siguienteObjetivoColiseo(es, t, apoyo)),
    };
  }
  if (indice === INDICE_NUEVA_YORK) {
    // El Empire State (Nueva York): se sale de la avenida, delante de la fachada sur, con el mundo entero (los
    // Portales, la torre) y sus ratas (con `murcielagos` = 0, sin ellas).
    const m = crearMundo(semilla);
    const t = m.empire;
    const s = t.salientes[0]!;
    return {
      base: t.base,
      rellano: t.rellano,
      suelo: m.suelo,
      limite: m.limite,
      peligros: {
        fragmentos: generarFragmentosEmpire(semilla, t, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoNuevaYork(f.x, f.z) })),
        murcielagos: [],
        ratas: murcielagos === 0 ? [] : generarRatas(semilla, t),
      },
      salida: aMundoNuevaYork(s.u, zCaraSalienteEmpire(s) - 9),
      cerebro: crearCerebro((es, apoyo) => siguienteObjetivoEmpire(es, t, apoyo)),
    };
  }
  if (indice === INDICE_LONDRES) {
    // The Shard (Londres): se sale de la plaza, delante de la cara sur, con el mundo entero (los Portales, la torre).
    const m = crearMundo(semilla);
    const t = m.shard;
    const s = t.salientes[0]!;
    return {
      base: t.base,
      rellano: t.rellano,
      suelo: m.suelo,
      limite: m.limite,
      peligros: {
        fragmentos: generarFragmentosShard(semilla, t, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoLondres(f.x, f.z) })),
        murcielagos: [],
        cuervos: generarCuervos(semilla, t, murcielagos),
      },
      salida: aMundoLondres(s.u, zCaraSalienteShard(s) - 9),
      cerebro: crearCerebro((es, apoyo) => siguienteObjetivoShard(es, t, apoyo)),
    };
  }
  if (indice === INDICE_PARIS) {
    // La Torre Eiffel (París): se sale del Campo de Marte, delante de la pata, con el mundo entero (el Portal, la torre).
    const m = crearMundo(semilla);
    const e = m.eiffel;
    const s = e.salientes[0]!;
    return {
      base: e.base,
      rellano: e.rellano,
      suelo: m.suelo,
      limite: m.limite,
      peligros: {
        fragmentos: generarFragmentosEiffel(semilla, e, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoParis(f.x, f.z) })),
        murcielagos: [],
        gallos: generarGallos(semilla, e, murcielagos),
      },
      salida: aMundoParis(s.u, zCaraSaliente(s) - 9),
      cerebro: crearCerebro((es, apoyo) => siguienteObjetivoEiffel(es, e, apoyo)),
    };
  }
  if (indice === INDICE_PUERTA) {
    // La torre de la Puerta de Europa (Madrid): se sale de la plaza, al pie de la cara.
    const p = generarPuerta(semilla);
    const s = p.salientes[0]!;
    return {
      base: p.base,
      rellano: p.rellano,
      suelo: Object.assign((x: number, z: number, techo: number) => alturaSueloMadridConPuerta(p, x, z, techo), { grosor: (x: number, z: number, arriba: number) => grosorPuerta(p, x, z, arriba) }),
      limite: limiteMadridConPuerta,
      peligros: {
        fragmentos: generarFragmentosPuerta(semilla, p, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoMadrid(f.x, f.z) })),
        murcielagos: [],
      },
      salida: aMundoMadrid(s.u, Z_CARA - 9),
      cerebro: crearCerebro((e, apoyo) => siguienteObjetivoPuerta(e, p, apoyo)),
    };
  }
  if (indice === INDICE_PALAU) {
    // El Palau de les Arts (Valencia): se sale del suelo, delante del primer saliente, pasado el zócalo.
    const p = generarPalau(semilla);
    const s = p.salientes[0]!;
    return {
      base: SUELO_PALAU,
      rellano: p.rellano,
      suelo: Object.assign((x: number, z: number, techo: number) => alturaSueloValencia(x, z, techo, p), { grosor: (x: number, z: number, arriba: number) => grosorPalau(p, x, z, arriba) }),
      limite: limiteValencia,
      peligros: {
        fragmentos: generarFragmentosPalau(semilla, p, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoValencia(f.x, f.z) })),
        murcielagos: generarRatPenats(semilla, p, murcielagos),
      },
      salida: aMundoValencia(s.u, zInterior(s) - 9),
      cerebro: crearCerebro((e, apoyo) => siguienteObjetivoPalau(e, p, apoyo)),
    };
  }
  if (indice === INDICE_LADERA) {
    const l = generarLadera(semilla);
    return {
      base: l.base,
      rellano: l.rellano,
      suelo: Object.assign((x: number, z: number, techo: number) => alturaSueloLadera(l, x, z, techo), { grosor: (x: number, z: number, arriba: number) => grosorLadera(l, x, z, arriba) }),
      limite: limiteMundo(l),
      peligros: { fragmentos: generarFragmentosLadera(semilla, l), murcielagos: [], aguilas: generarAguilas(semilla, l, murcielagos) },
      salida: salidaLadera(l),
      cerebro: crearCerebro((e, apoyo) => siguienteObjetivoLadera(e, l, apoyo)),
      ladera: l,
    };
  }
  const tramo = generarTramo(semilla, indice);
  return {
    base: tramo.base,
    rellano: tramo.rellano,
    suelo: Object.assign((x: number, z: number, techo: number) => alturaSuelo(tramo, x, z, techo), { grosor: (x: number, z: number, arriba: number) => grosorTorre([tramo], x, z, arriba) }),
    peligros: {
      fragmentos: generarFragmentos(semilla, tramo),
      murcielagos: generarMurcielagos(semilla, tramo, murcielagos ?? murcielagosDelTramo(tramo.indice)),
    },
    salida: puntoDeSalida(tramo),
    cerebro: crearCerebro(tramo),
  };
}

export function simularSubida(semilla: number, op: OpcionesSimulacion = {}): ResultadoSimulacion {
  const { base, rellano, suelo, limite, peligros, salida, cerebro, ladera } = escenario(semilla, op.tramo ?? 0, op.murcielagos);
  const e = crearEscalador(salida.x, base, salida.z);
  const partida = crearPartida();
  partida.alturaMaxima = base;
  const r: ResultadoSimulacion = {
    semilla, llego: false, murio: false, segundos: 0, saltos: 0, doblesSaltos: 0,
    agarres: 0, tropiezos: 0, golpes: 0, fragmentos: 0, vida: 100,
  };

  const tope = op.limite ?? 300;
  for (let t = 0; t < tope; t += PASO) {
    const aire = ladera ? viento(ladera, e.x, e.y, e.z, partida.tiempo) : undefined;
    const sucesos = pasoEscalador(e, cerebro.pensar(e, PASO, suelo, limite), suelo, PASO, limite, aire);
    if (ladera) e.crampones = conCrampones(ladera, e.x, e.y, e.z, e.crampones);
    op.traza?.(e, t);
    if (sucesos.salto) r.saltos++;
    if (sucesos.dobleSalto) r.doblesSaltos++;
    if (sucesos.agarre) r.agarres++;
    if (sucesos.aterrizaje > 5) r.tropiezos++;
    pasoPartida(partida, { x: e.x, y: e.y, z: e.z, aterrizaje: sucesos.aterrizaje }, peligros, PASO);
    r.segundos = t;
    if (partida.terminada) {
      r.murio = true;
      break;
    }
    if (e.enSuelo && e.y >= rellano - 1e-6) {
      r.llego = true;
      break;
    }
  }
  r.golpes = partida.golpes;
  r.fragmentos = partida.recogidos.length;
  r.vida = partida.vida;
  return r;
}
