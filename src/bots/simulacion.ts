/*
 * Simula una subida completa de un tramo con el cerebro del ordenador, con
 * el mismo movimiento y las mismas reglas que el juego, sin navegador.
 * Responde a «¿se puede subir esta torre?» y «¿cuánto daño hacen los
 * murciélagos?» en milisegundos.
 */
import { generarRatPenats } from '../reglas/ratpenat.ts';
import { crearEscalador, hayPared, pasoEscalador, type Escalador, type Suelo } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import {
  crearPartida,
  generarFragmentos,
  generarMurcielagos,
  murcielagosDelTramo,
  golpeDeAnimal,
  pasoPartida,
  type Peligros,
} from '../reglas/partida.ts';
import { generarAguilas, viento } from '../reglas/aire.ts';
import { grosorLadera, grosorPalau, grosorPuerta, grosorTorre } from '../reglas/grosores.ts';
import { INDICE_LADERA, alturaSueloLadera, alturaTechoLadera, conCrampones, generarLadera, limiteMundo, salidaLadera, type Ladera, type Limite } from '../reglas/ladera.ts';
import { generarFragmentosLadera } from '../reglas/partida.ts';
import { alturaSuelo, generarTramo, puntoDeSalida } from '../reglas/torre.ts';
import { crearCerebro, siguienteObjetivoAcropolis, siguienteObjetivoColiseo, siguienteObjetivoCorcovado, siguienteObjetivoKoutoubia, siguienteObjetivoKukulcan, siguienteObjetivoOpera, siguienteObjetivoPagoda, siguienteObjetivoPiramide, siguienteObjetivoEiffel, siguienteObjetivoEmpire, siguienteObjetivoHawa, siguienteObjetivoHuayna, siguienteObjetivoShard, siguienteObjetivoLadera, siguienteObjetivoMuralla, siguienteObjetivoPalau, siguienteObjetivoPuerta, siguienteObjetivoSanBasilio, type Cerebro } from './cerebro.ts';
import { INDICE_PARIS, generarFragmentosEiffel, zCaraSaliente } from '../reglas/eiffel.ts';
import { generarGallos } from '../reglas/gallos.ts';
import { INDICE_LONDRES, aMundoLondres, generarFragmentosShard, zCaraSalienteShard } from '../reglas/londres.ts';
import { generarCuervos } from '../reglas/cuervos.ts';
import { INDICE_NUEVA_YORK, aMundoNuevaYork, generarFragmentosEmpire, zCaraSalienteEmpire } from '../reglas/nuevaYork.ts';
import { generarRatas } from '../reglas/ratas.ts';
import { INDICE_ROMA, aMundoRoma, generarFragmentosColiseo, zCaraSalienteRoma } from '../reglas/roma.ts';
import { generarGatos } from '../reglas/gatos.ts';
import { INDICE_TOKIO, aMundoTokio, generarFragmentosPagoda, zCaraSalientePagoda } from '../reglas/tokio.ts';
import { generarGrullas } from '../reglas/grullas.ts';
import { INDICE_RIO, aMundoRio, generarFragmentosCorcovado, zCaraSalienteCorcovado } from '../reglas/rio.ts';
import { generarTucanes } from '../reglas/tucanes.ts';
import { INDICE_SIDNEY, aMundoSidney, generarFragmentosOpera, zCaraSalienteOpera } from '../reglas/sidney.ts';
import { generarCanguros } from '../reglas/canguros.ts';
import { INDICE_MARRAKECH, aMundoMarrakech, generarFragmentosKoutoubia, zCaraSalienteKoutoubia } from '../reglas/marrakech.ts';
import { generarMonos } from '../reglas/monos.ts';
import { INDICE_MACHU_PICCHU, aMundoMachuPicchu, generarFragmentosHuayna, zCaraSalienteHuayna } from '../reglas/machuPicchu.ts';
import { generarLlamas } from '../reglas/llamas.ts';
import { INDICE_RUSIA, aMundoRusia, generarFragmentosSanBasilio, zCaraSalienteSanBasilio } from '../reglas/rusia.ts';
import { generarZorros } from '../reglas/zorros.ts';
import { INDICE_GRECIA, aMundoGrecia, generarFragmentosAcropolis, zCaraSalienteAcropolis } from '../reglas/grecia.ts';
import { BUHOS, aireDeLaAcropolis, crearPicado, generarBuhos, pasoPicado, type Aire, type Buho, type SitioPicado } from '../reglas/buhos.ts';
import { INDICE_CHINA, aMundoChina, generarFragmentosMuralla, zCaraSalienteMuralla } from '../reglas/china.ts';
import { generarPandas } from '../reglas/pandas.ts';
import { INDICE_INDIA, aMundoIndia, generarFragmentosHawa, zCaraSalienteHawa } from '../reglas/india.ts';
import { INDICE_MEXICO, aMundoMexico, generarFragmentosKukulcan, zCaraSalienteKukulcan } from '../reglas/mexico.ts';
import { generarJaguares } from '../reglas/jaguares.ts';
import { EN_LA_INDIA, PAVOS, aireDelHawa, generarPavos } from '../reglas/pavos.ts';
import { INDICE_EL_CAIRO, aMundoElCairo, generarFragmentosPiramide, zCaraSalientePiramide } from '../reglas/elCairo.ts';
import { generarCamellos } from '../reglas/camellos.ts';
import { aMundoParis } from '../reglas/paris.ts';
import { crearMundo } from '../reglas/mundo.ts';
import { antesDeMoverse, crearDureza, despuesDeMoverse, vientoDe, type Dureza } from '../reglas/dureza.ts';
import { INDICE_PUERTA, Z_CARA, alturaSueloMadridConPuerta, generarFragmentosPuerta, generarPuerta, limiteMadridConPuerta } from '../reglas/puerta.ts';
import { aMundoMadrid } from '../reglas/madrid.ts';
import { INDICE_PALAU, SUELO_PALAU, generarFragmentosPalau, generarPalau, zInterior } from '../reglas/palau.ts';
import { REGLAS } from '../reglas/partida.ts';
import { crearAzar, entre } from '../reglas/azar.ts';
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
  /** Bloques que se le han caído (los pisara aún o no) y si le alcanzó el animal grande (decisión 141). */
  bloques: number;
  alcanzado: boolean;
}

export interface OpcionesSimulacion {
  /** Qué tramo se sube (0 = la cueva, 1 = la grieta, 2 = la ladera, 3 = el Palau, 4 = la Puerta de Europa). */
  tramo?: number;
  /** Sin él, los del tramo (`murcielagosDelTramo`). En la ladera, son águilas (sin él, `AIRE.aguilas`). */
  murcielagos?: number;
  /** Corta si tarda más (s). */
  limite?: number;
  /** Se llama en cada paso con el escalador y el sitio (para seguirlo: el lobo probador, depurar). */
  traza?: (e: Escalador, t: number, sitio: SitioSimulado) => void;
}

/** Lo que se le cuenta a la traza del sitio donde se sube. */
export interface SitioSimulado {
  suelo: Suelo;
  limite?: Limite;
  base: number;
  rellano: number;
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
  /** Desde El Cairo: los bloques que se caen y el animal grande (decisión 141); con `murcielagos` = 0, sin ellos. */
  dureza?: Dureza;
  /** En Grecia y en la India: los búhos o los pavos reales, que se lanzan sobre quien sube (decisiones 150 y 152). */
  aves?: { aves: Buho[]; aire: Aire; sitio?: SitioPicado; animal: 'buho' | 'pavo'; danio: number };
}

function escenario(semilla: number, indice: number, murcielagos?: number): Escenario {
  if (indice === INDICE_CHINA) {
    // La Gran Muralla (China): se sale del pueblo, delante de la montaña, con el mundo entero y sus pandas.
    const m = crearMundo(semilla);
    const t = m.muralla;
    const s = t.salientes[0]!;
    return {
      base: t.base,
      rellano: t.rellano,
      suelo: m.suelo,
      limite: m.limite,
      peligros: { fragmentos: generarFragmentosMuralla(semilla, t, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoChina(f.x, f.z) })), murcielagos: [], pandas: murcielagos === 0 ? [] : generarPandas(semilla, t) },
      salida: aMundoChina(s.u, zCaraSalienteMuralla(s) - 9),
      cerebro: crearCerebro((es, apoyo) => siguienteObjetivoMuralla(es, t, apoyo)),
      dureza: murcielagos === 0 ? undefined : crearDureza(m),
    };
  }
  if (indice === INDICE_MEXICO) {
    // La pirámide de Kukulcán (México): se sale de la explanada, delante de la gran escalera, con el mundo entero, su viento y sus jaguares.
    const m = crearMundo(semilla);
    const t = m.kukulcan;
    const s = t.salientes[0]!;
    return {
      base: t.base,
      rellano: t.rellano,
      suelo: m.suelo,
      limite: m.limite,
      peligros: { fragmentos: generarFragmentosKukulcan(semilla, t, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoMexico(f.x, f.z) })), murcielagos: [], jaguares: murcielagos === 0 ? [] : generarJaguares(semilla, t) },
      salida: aMundoMexico(s.u, zCaraSalienteKukulcan(s) - 9),
      cerebro: crearCerebro((es, apoyo) => siguienteObjetivoKukulcan(es, t, apoyo)),
      dureza: murcielagos === 0 ? undefined : crearDureza(m),
    };
  }
  if (indice === INDICE_INDIA) {
    // El Hawa Mahal (la India): se sale del bazar, delante del palacio, con el mundo entero, su viento y sus pavos reales.
    const m = crearMundo(semilla);
    const t = m.hawa;
    const s = t.salientes[0]!;
    return {
      base: t.base,
      rellano: t.rellano,
      suelo: m.suelo,
      limite: m.limite,
      peligros: { fragmentos: generarFragmentosHawa(semilla, t, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoIndia(f.x, f.z) })), murcielagos: [] },
      salida: aMundoIndia(s.u, zCaraSalienteHawa(s) - 9),
      cerebro: crearCerebro((es, apoyo) => siguienteObjetivoHawa(es, t, apoyo)),
      aves: murcielagos === 0 ? undefined : { aves: generarPavos(t), aire: aireDelHawa(t), sitio: EN_LA_INDIA, animal: 'pavo', danio: PAVOS.danio },
      dureza: murcielagos === 0 ? undefined : crearDureza(m),
    };
  }
  if (indice === INDICE_GRECIA) {
    // La Acrópolis (Grecia): se sale de Plaka, delante de la roca, con el mundo entero y sus búhos.
    const m = crearMundo(semilla);
    const t = m.acropolis;
    const s = t.salientes[0]!;
    return {
      base: t.base,
      rellano: t.rellano,
      suelo: m.suelo,
      limite: m.limite,
      peligros: { fragmentos: generarFragmentosAcropolis(semilla, t, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoGrecia(f.x, f.z) })), murcielagos: [] },
      salida: aMundoGrecia(s.u, zCaraSalienteAcropolis(s) - 9),
      cerebro: crearCerebro((es, apoyo) => siguienteObjetivoAcropolis(es, t, apoyo)),
      dureza: murcielagos === 0 ? undefined : crearDureza(m),
      aves: murcielagos === 0 ? undefined : { aves: generarBuhos(t), aire: aireDeLaAcropolis(t), animal: 'buho', danio: BUHOS.danio },
    };
  }
  if (indice === INDICE_RUSIA) {
    // San Basilio (Rusia): se sale de la plaza, delante de la catedral, con el mundo entero y sus zorros.
    const m = crearMundo(semilla);
    const t = m.sanBasilio;
    const s = t.salientes[0]!;
    return {
      base: t.base,
      rellano: t.rellano,
      suelo: m.suelo,
      limite: m.limite,
      peligros: {
        fragmentos: generarFragmentosSanBasilio(semilla, t, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoRusia(f.x, f.z) })),
        murcielagos: [],
        zorros: murcielagos === 0 ? [] : generarZorros(semilla, t),
      },
      salida: aMundoRusia(s.u, zCaraSalienteSanBasilio(s) - 9),
      cerebro: crearCerebro((es, apoyo) => siguienteObjetivoSanBasilio(es, t, apoyo)),
      dureza: murcielagos === 0 ? undefined : crearDureza(m),
    };
  }
  if (indice === INDICE_MACHU_PICCHU) {
    // El Huayna Picchu (Machu Picchu): se sale de la plaza, delante del pico, con el mundo entero y sus llamas.
    const m = crearMundo(semilla);
    const t = m.huayna;
    const s = t.salientes[0]!;
    return {
      base: t.base,
      rellano: t.rellano,
      suelo: m.suelo,
      limite: m.limite,
      peligros: {
        fragmentos: generarFragmentosHuayna(semilla, t, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoMachuPicchu(f.x, f.z) })),
        murcielagos: [],
        llamas: murcielagos === 0 ? [] : generarLlamas(semilla, t),
      },
      salida: aMundoMachuPicchu(s.u, zCaraSalienteHuayna(s) - 9),
      cerebro: crearCerebro((es, apoyo) => siguienteObjetivoHuayna(es, t, apoyo)),
      dureza: murcielagos === 0 ? undefined : crearDureza(m),
    };
  }
  if (indice === INDICE_MARRAKECH) {
    // La Koutoubia (Marrakech): se sale de la plaza, delante de la torre, con el mundo entero y sus monos.
    const m = crearMundo(semilla);
    const t = m.koutoubia;
    const s = t.salientes[0]!;
    return {
      base: t.base,
      rellano: t.rellano,
      suelo: m.suelo,
      limite: m.limite,
      peligros: {
        fragmentos: generarFragmentosKoutoubia(semilla, t, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoMarrakech(f.x, f.z) })),
        murcielagos: [],
        monos: murcielagos === 0 ? [] : generarMonos(semilla, t),
      },
      salida: aMundoMarrakech(s.u, zCaraSalienteKoutoubia(s) - 9),
      cerebro: crearCerebro((es, apoyo) => siguienteObjetivoKoutoubia(es, t, apoyo)),
      dureza: murcielagos === 0 ? undefined : crearDureza(m),
    };
  }
  if (indice === INDICE_SIDNEY) {
    // La Ópera (Sídney): se sale del muelle, delante de la primera vela, con el mundo entero y sus canguros.
    const m = crearMundo(semilla);
    const t = m.opera;
    const s = t.salientes[0]!;
    return {
      base: t.base,
      rellano: t.rellano,
      suelo: m.suelo,
      limite: m.limite,
      peligros: {
        fragmentos: generarFragmentosOpera(semilla, t, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoSidney(f.x, f.z) })),
        murcielagos: [],
        canguros: murcielagos === 0 ? [] : generarCanguros(semilla, t),
      },
      salida: aMundoSidney(s.u, zCaraSalienteOpera(s) - 9),
      cerebro: crearCerebro((es, apoyo) => siguienteObjetivoOpera(es, t, apoyo)),
      dureza: murcielagos === 0 ? undefined : crearDureza(m),
    };
  }
  if (indice === INDICE_RIO) {
    // El Corcovado (Río): se sale del pie de la montaña, delante de la cara sur, con el mundo entero y sus grupitos de tucanes.
    const m = crearMundo(semilla);
    const t = m.corcovado;
    const s = t.salientes[0]!;
    return {
      base: t.base,
      rellano: t.rellano,
      suelo: m.suelo,
      limite: m.limite,
      peligros: {
        fragmentos: generarFragmentosCorcovado(semilla, t, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoRio(f.x, f.z) })),
        murcielagos: [],
        tucanes: generarTucanes(semilla, t, murcielagos),
      },
      salida: aMundoRio(s.u, zCaraSalienteCorcovado(s) - 9),
      cerebro: crearCerebro((es, apoyo) => siguienteObjetivoCorcovado(es, t, apoyo)),
      dureza: murcielagos === 0 ? undefined : crearDureza(m),
    };
  }
  if (indice === INDICE_TOKIO) {
    // La pagoda de Asakusa (Tokio): se sale del recinto del templo, delante de la cara sur, con el mundo entero y sus grullas.
    const m = crearMundo(semilla);
    const t = m.pagoda;
    const s = t.salientes[0]!;
    return {
      base: t.base,
      rellano: t.rellano,
      suelo: m.suelo,
      limite: m.limite,
      peligros: {
        fragmentos: generarFragmentosPagoda(semilla, t, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoTokio(f.x, f.z) })),
        murcielagos: [],
        grullas: generarGrullas(semilla, t, murcielagos),
      },
      salida: aMundoTokio(s.u, zCaraSalientePagoda(s) - 9),
      cerebro: crearCerebro((es, apoyo) => siguienteObjetivoPagoda(es, t, apoyo)),
      dureza: murcielagos === 0 ? undefined : crearDureza(m),
    };
  }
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
      dureza: murcielagos === 0 ? undefined : crearDureza(m),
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
      suelo: Object.assign((x: number, z: number, techo: number) => alturaSueloLadera(l, x, z, techo), { grosor: (x: number, z: number, arriba: number) => grosorLadera(l, x, z, arriba), techo: (x: number, z: number) => alturaTechoLadera(l, x, z) }),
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
  const { base, rellano, suelo: sueloEntero, limite, peligros, salida, cerebro, ladera, dureza, aves } = escenario(semilla, op.tramo ?? 0, op.murcielagos);
  const picado = crearPicado();
  const suelo = dureza?.suelo ?? sueloEntero;
  const e = crearEscalador(salida.x, base, salida.z);
  const partida = crearPartida();
  partida.alturaMaxima = base;
  const r: ResultadoSimulacion = {
    semilla, llego: false, murio: false, segundos: 0, saltos: 0, doblesSaltos: 0,
    agarres: 0, tropiezos: 0, golpes: 0, fragmentos: 0, vida: 100, bloques: 0, alcanzado: false,
  };

  const tope = op.limite ?? 300;
  for (let t = 0; t < tope; t += PASO) {
    if (dureza) r.bloques += antesDeMoverse(dureza, e, PASO).caen.length;
    const aire = ladera ? viento(ladera, e.x, e.y, e.z, partida.tiempo) : dureza ? vientoDe(dureza, e, partida.tiempo) : undefined;
    const sucesos = pasoEscalador(e, cerebro.pensar(e, PASO, suelo, limite), suelo, PASO, limite, aire);
    if (ladera) e.crampones = conCrampones(ladera, e.x, e.y, e.z, e.crampones);
    op.traza?.(e, t, { suelo, limite, base, rellano });
    if (sucesos.salto) r.saltos++;
    if (sucesos.dobleSalto) r.doblesSaltos++;
    if (sucesos.agarre) r.agarres++;
    if (sucesos.aterrizaje > 5) r.tropiezos++;
    pasoPartida(partida, { x: e.x, y: e.y, z: e.z, aterrizaje: sucesos.aterrizaje }, peligros, PASO);
    if (aves && pasoPicado(picado, aves.aves, aves.aire, partida.terminada || dureza?.grande.tramo ? null : e, PASO, aves.sitio).acierta) golpeDeAnimal(partida, aves.danio, aves.animal);
    const quita = dureza ? despuesDeMoverse(dureza, e, !partida.terminada, partida.invulnerable > 0, PASO).golpea : 0;
    if (dureza && quita > 0) {
      golpeDeAnimal(partida, quita, dureza.grande.tramo!.especie);
      r.alcanzado = true;
    }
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

/**
 * EL PASEO DEL LOBO (decisión 092): en vez de subir, da vueltas por el suelo
 * de la pantalla, desde la salida, como quien explora: cada poco cambia de
 * dirección, a veces corre, salta o hace el doble salto, y si se queda
 * parado contra algo, se gira. Es lo que encuentra lo que se atraviesa
 * (Gabi lo encontró así: el toro, el Portal). Con la misma física que el juego.
 */
export function pasearPantalla(semilla: number, tramo: number, segundos: number, traza: (e: Escalador, t: number, sitio: SitioSimulado) => void): void {
  // Desde la salida de la pantalla, pero con el mundo ENTERO (lo de alrededor también: si no, al salir de la
  // grieta o del pie de la montaña se caería al vacío, y eso en el juego no pasa).
  const { base, rellano, salida } = escenario(semilla, tramo, 0);
  const { suelo, limite } = crearMundo(semilla);
  const e = crearEscalador(salida.x, base, salida.z);
  const azar = crearAzar(semilla * 7919 + tramo * 104729);
  let giro = azar() * Math.PI * 2;
  let cambio = 0;
  let corre = false;
  let quieto = 0;
  let antes = { x: e.x, z: e.z };
  const sitio = { suelo, limite, base, rellano };
  for (let t = 0; t < segundos; t += PASO) {
    cambio -= PASO;
    // Parado contra algo (casi no avanza): se gira.
    quieto = Math.hypot(e.x - antes.x, e.z - antes.z) < 0.02 ? quieto + PASO : 0;
    antes = { x: e.x, z: e.z };
    if (cambio <= 0 || quieto > 0.8) {
      giro = quieto > 0.8 ? giro + Math.PI * entre(azar, 0.5, 1.5) : giro + entre(azar, -1.4, 1.4);
      corre = azar() < 0.4;
      cambio = entre(azar, 1.5, 4);
      quieto = 0;
    }
    // Salta de vez en cuando (y, en el aire, a veces el doble).
    const saltar = e.enSuelo ? azar() < 0.012 : azar() < 0.01;
    pasoEscalador(e, { moverX: 0, moverY: 1, saltar, giroCamara: giro, correrSolo: corre && e.enSuelo }, suelo, PASO, limite);
    traza(e, t, sitio);
  }
}

/** Lo que dura cada partida a lo loco (s). */
export const PARTIDA_A_LO_LOCO = 5;

/**
 * A LO LOCO (decisión 126; Gabi: «aún jugando en la Expedición atraviesas bloques»). El cerebro
 * de los rivales salta bien y el paseo va por el suelo; una persona no: salta a medias, se
 * cuelga, se suelta, hace el doble salto tarde, corre contra un bloque o salta debajo de otro.
 * Desde cada saliente de la subida (por donde pasa el cerebro), `porSaliente` partidas de
 * `PARTIDA_A_LO_LOCO` s con teclas al azar: casi siempre hacia otro saliente de cerca (arriba o
 * abajo), a veces a cualquier lado; andando, corriendo, quieto o hacia atrás; con salto, doble
 * salto o sin ellos. Con la misma física y el mundo entero, como el juego. `traza` recibe cada
 * paso y el número de partida (para empezar a mirar de nuevo en cada una).
 */
export function jugarALoLoco(
  semilla: number,
  tramo: number,
  porSaliente: number,
  traza: (e: Escalador, t: number, sitio: SitioSimulado, partida: number) => void,
): number {
  // Los salientes: donde el cerebro pisa al subir (cada vez más arriba).
  const apoyos: { x: number; y: number; z: number }[] = [];
  let ultimo = -Infinity;
  simularSubida(semilla, {
    tramo,
    murcielagos: 0,
    limite: 400,
    traza: (e) => {
      if (!e.enSuelo || e.agarre) return;
      if (e.y > ultimo + 0.3) {
        ultimo = e.y;
        apoyos.push({ x: e.x, y: e.y, z: e.z });
      } else if (e.y < ultimo - 0.3) ultimo = e.y;
    },
  });
  const { base, rellano } = escenario(semilla, tramo, 0);
  const mundo = crearMundo(semilla);
  const { limite } = mundo;
  const azar = crearAzar(semilla * 7919 + tramo * 104729 + 126);
  let partida = 0;
  for (const a of apoyos) {
    const cerca = apoyos.filter((b) => b !== a && Math.abs(b.y - a.y) < 7 && Math.hypot(b.x - a.x, b.z - a.z) < 9);
    for (let k = 0; k < porSaliente; k++, partida++) {
      // Con los bloques que se caen (decisión 141): también al caerse y al volver, nada se atraviesa.
      const dureza = crearDureza(mundo);
      const { suelo } = dureza;
      const sitio = { suelo, limite, base, rellano };
      // Un poco movido del sitio, si sigue pisando lo mismo sin meterse en nada.
      const x = a.x + entre(azar, -0.6, 0.6);
      const z = a.z + entre(azar, -0.6, 0.6);
      const vale = Math.abs(suelo(x, z, a.y + 0.1) - a.y) < 0.05 && !hayPared(suelo, x, z, a.y) && !limite({ x, z }, a.y);
      const e = crearEscalador(vale ? x : a.x, a.y, vale ? z : a.z);
      let giro = 0;
      let adelante = 0;
      let lado = 0;
      let corre = false;
      let cambio = 0;
      let saltoEn = -1;
      let dobleEn = -1;
      const pasos = Math.round(PARTIDA_A_LO_LOCO / PASO);
      for (let n = 0; n < pasos; n++) {
        if (n >= cambio) {
          const b = cerca.length > 0 && azar() < 0.7 ? cerca[Math.floor(azar() * cerca.length)]! : null;
          const hacia = b ? Math.atan2(b.x - e.x, b.z - e.z) : azar() * Math.PI * 2;
          giro = hacia + Math.PI + entre(azar, -0.3, 0.3); // la cámara, detrás
          const r = azar();
          adelante = r < 0.6 ? 1 : r < 0.75 ? 0.5 : r < 0.9 ? 0 : -1;
          lado = azar() < 0.2 ? (azar() < 0.5 ? -1 : 1) : 0;
          corre = azar() < 0.2;
          const dura = 6 + Math.floor(azar() * 36);
          saltoEn = azar() < 0.6 ? n + Math.floor(azar() * dura) : -1;
          dobleEn = saltoEn >= 0 && azar() < 0.5 ? saltoEn + 6 + Math.floor(azar() * 34) : -1;
          cambio = n + dura;
        }
        antesDeMoverse(dureza, e, PASO);
        pasoEscalador(e, { moverX: lado, moverY: adelante, saltar: n === saltoEn || n === dobleEn, giroCamara: giro, correrSolo: corre && e.enSuelo }, suelo, PASO, limite);
        traza(e, n * PASO, sitio, partida);
        if (e.y < a.y - 12) break; // se ha caído lejos: otra partida
      }
    }
  }
  return partida;
}
