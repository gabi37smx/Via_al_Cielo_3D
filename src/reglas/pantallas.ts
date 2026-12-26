/*
 * Las PANTALLAS de la carrera (decisión 048). LÓGICA PURA.
 *
 * En red cada pantalla es una ETAPA que todos empiezan a la vez. De cada una
 * hace falta saber: dónde sale cada puesto, dónde está la meta, dónde se
 * reaparece (los puntos de control, cada 55 m), hacia dónde va el escalador
 * del ordenador y con qué se pasa a la siguiente (nada, la avioneta, el tren
 * o el portal). Todo sale del mundo de la semilla (mundo.ts).
 *
 * Las pantallas van en BLOQUES de 3: el 1 es la naturaleza (cueva, grieta y
 * montaña); el 2, España y París (Valencia, Madrid y París, por el Portal). Con ellos se arman los TIPOS
 * DE PARTIDA: Rápida (un bloque), Copa (3 bloques) y Maratón (todo).
 *
 * En la meta de cada pantalla hay 3 ESTRELLAS DE CIMA flotando, cada una más
 * alta (la última, solo con doble salto): +1 punto cada una a quien la coja.
 */
import { BALCONES, INDICE_LONDRES, SOBRE_EL_MIRADOR, SOBRE_LA_CARA as SOBRE_LA_CARA_SHARD, aMundoLondres, caraShard, zCaraSalienteShard } from './londres.ts';
import type { Escalador } from '../jugador/control.ts';
import { CIMA_NUEVA_YORK, INDICE_NUEVA_YORK, TERRAZAS, aMundoNuevaYork, puntoEnTerraza, zCaraSalienteEmpire } from './nuevaYork.ts';
import { CIMA_ROMA, DESCANSOS_ROMA, INDICE_ROMA, aMundoRoma, puntoEnParada as puntoEnParadaRoma, zCaraSalienteRoma, PARADAS_ROMA } from './roma.ts';
import { CIMA_EL_CAIRO, INDICE_EL_CAIRO, PARADAS_EL_CAIRO, aMundoElCairo, puntoEnParada as puntoEnParadaElCairo, zCaraSalientePiramide } from './elCairo.ts';
import { CIMA_TOKIO, INDICE_TOKIO, PARADAS_TOKIO, aMundoTokio, alturaEnParada as alturaEnParadaTokio, puntoEnParada as puntoEnParadaTokio, zCaraSalientePagoda } from './tokio.ts';
import { CIMA_RIO, INDICE_RIO, PARADAS_RIO, aMundoRio, puntoEnParada as puntoEnParadaRio, zCaraSalienteCorcovado } from './rio.ts';
import { CIMA_MACHU_PICCHU, INDICE_MACHU_PICCHU, PARADAS_MACHU_PICCHU, aMundoMachuPicchu, puntoEnParada as puntoEnParadaMachuPicchu, zCaraSalienteHuayna } from './machuPicchu.ts';
import { CIMA_RUSIA, INDICE_RUSIA, PARADAS_RUSIA, aMundoRusia, puntoEnParada as puntoEnParadaRusia, zCaraSalienteSanBasilio } from './rusia.ts';
import { CIMA_GRECIA, INDICE_GRECIA, PARADAS_GRECIA, aMundoGrecia, puntoEnParada as puntoEnParadaGrecia, zCaraSalienteAcropolis } from './grecia.ts';
import { CIMA_CHINA, INDICE_CHINA, PARADAS_CHINA, aMundoChina, puntoEnParada as puntoEnParadaChina, zCaraSalienteMuralla } from './china.ts';
import { CIMA_INDIA, INDICE_INDIA, PARADAS_INDIA, aMundoIndia, puntoEnParada as puntoEnParadaIndia, zCaraSalienteHawa } from './india.ts';
import { CIMA_MEXICO, INDICE_MEXICO, PARADAS_MEXICO, aMundoMexico, puntoEnParada as puntoEnParadaMexico, zCaraSalienteKukulcan } from './mexico.ts';
import { CIMA_MARRAKECH, INDICE_MARRAKECH, PARADAS_MARRAKECH, aMundoMarrakech, puntoEnParada as puntoEnParadaMarrakech, zCaraSalienteKoutoubia } from './marrakech.ts';
import { CIMA_SIDNEY, INDICE_SIDNEY, PARADAS_SIDNEY, aMundoSidney, puntoEnParada as puntoEnParadaSidney, zCaraSalienteOpera } from './sidney.ts';
import { siguienteObjetivo, siguienteObjetivoAcropolis, siguienteObjetivoColiseo, siguienteObjetivoCorcovado, siguienteObjetivoKoutoubia, siguienteObjetivoKukulcan, siguienteObjetivoOpera, siguienteObjetivoPagoda, siguienteObjetivoPiramide, siguienteObjetivoEiffel, siguienteObjetivoEmpire, siguienteObjetivoHawa, siguienteObjetivoHuayna, siguienteObjetivoShard, siguienteObjetivoLadera, siguienteObjetivoMuralla, siguienteObjetivoPalau, siguienteObjetivoPuerta, siguienteObjetivoSanBasilio, type Objetivo } from '../bots/cerebro.ts';
import { PLATAFORMAS, SOBRE_LA_CARA, caraEiffel, zCaraSaliente } from './eiffel.ts';
import { aMundoParis } from './paris.ts';
import { aMundo, alturaEnSaliente, centroSaliente, dCara, ejes, type Ladera, RADIO_COLINA } from './ladera.ts';
import { aMundoMadrid, lugarEn } from './madrid.ts';
import { AZOTEA, PORTAL, Z_CARA } from './puerta.ts';
import type { Mundo } from './mundo.ts';
import { PALAU, zInterior } from './palau.ts';
import { REGLAS } from './partida.ts';
import { ESCENARIOS, FONDO_RELLANO, METROS_POR_TRAMO, RADIO_PARED, posicionSaliente, puntoDeSalida, puntoEnAngulo, type Lugar, type Tramo } from './torre.ts';
import { aMundoValencia } from './valencia.ts';

/** Pantallas por bloque. */
export const POR_BLOQUE = 3;
/** Los bloques del juego entero (las 27 pantallas del 2D), por su nombre: que diga la verdad de lo que lleva (decisión 131). */
export const NOMBRES_BLOQUES = ['Naturaleza', 'España y París', 'De Londres a Roma', 'Mundo I', 'Mundo II', 'Mundo III', 'Mundo IV', 'Mundo V', 'Mundo VI'] as const;

/**
 * Las estrellas de cima: a qué altura sobre la meta flotan (m) y desde qué
 * distancia al centro del cuerpo se cogen. Con los pies a 1,2 m basta un
 * salto; la del medio pide un buen salto (2,6 m) y la última, a 6 m (pies a
 * 4 m), el doble salto.
 */
export const ESTRELLAS = { alturas: [3.2, 4.6, 6], radio: REGLAS.radioRecoger } as const;

/** Cómo se pasa de una pantalla a la siguiente. */
export type Transicion = 'ninguna' | 'avioneta' | 'tren' | 'portal' | 'portalLondres' | 'portalNuevaYork' | 'portalRoma' | 'portalElCairo' | 'portalTokio' | 'portalRio' | 'portalSidney' | 'portalMarrakech' | 'portalMachuPicchu' | 'portalRusia' | 'portalGrecia' | 'portalChina' | 'portalIndia' | 'portalMexico';

export const PUNTOS_DE_CONTROL = {
  /** Cuántos tramos iguales hace cada pantalla: 4 (3 puntos y la meta), cada 55 m en la montaña y cada 37,5 m en las ciudades (decisión 097). */
  partes: 4,
  /** Cayendo más de esto por debajo del último que se pasó, te recoge (m). Solo en red. */
  rescateBajo: 20,
} as const;

export interface Sitio {
  x: number;
  y: number;
  z: number;
}

export interface Pantalla {
  /** 0 = la cueva… (el mismo índice que ESCENARIOS). */
  indice: number;
  nombre: string;
  lugar: Lugar;
  /** Desde dónde se sube y dónde está la meta (m). */
  base: number;
  meta: number;
  /** En la montaña: para el viento y los crampones. */
  ladera?: Ladera;
  /** Dónde sale cada puesto (0-3) y hacia dónde mira (0 = +z). */
  salida(puesto: number): Sitio & { orientacion: number };
  /** Un sitio de la meta donde se está de pie (para las pruebas y la consola). */
  puntoDeMeta: Sitio;
  /** Las 3 estrellas de cima, flotando sobre la meta (de la más baja a la más alta). */
  estrellas: readonly Sitio[];
  /** Dónde se puede uno poner de pie, de abajo arriba: para reaparecer en los puntos de control. */
  apoyos: readonly Sitio[];
  /** Los apoyos donde no se reaparece: los bloques que se caen (decisión 141). Sin ellos, ninguno. */
  sinReaparecer?: ReadonlySet<Sitio>;
  /** Hacia dónde va el escalador del ordenador (el siguiente sitio donde subir). */
  objetivo(e: Escalador, apoyo: number): Objetivo;
  /** Cómo se pasa a la siguiente. */
  transicion: Transicion;
}

/** Mirando a la pared del pozo desde (x, z) (como al empezar en la cueva). */
function haciaLaPared(x: number, z: number): number {
  const a = Math.atan2(z, x);
  return Math.atan2(Math.cos(a), Math.sin(a));
}

/**
 * Los puestos de salida fuera del pozo (decisión 108): en dos filas de 4, separados 2,4 m; la segunda,
 * 2,4 m más atrás. `lado`: m a la derecha del centro de la fila; `atras`: m más lejos de la subida.
 */
const lado = (puesto: number) => ((puesto % 4) - 1.5) * 2.4;
const atras = (puesto: number) => Math.floor(puesto / 4) * 2.4;

function delPozo(t: Tramo, transicion: Transicion): Pantalla {
  return {
    indice: t.indice,
    nombre: ESCENARIOS[t.indice]!,
    lugar: 'montana',
    base: t.base,
    meta: t.rellano,
    salida(puesto) {
      const p = puntoDeSalida(t, puesto);
      return { x: p.x, y: t.base, z: p.z, orientacion: haciaLaPared(p.x, p.z) };
    },
    puntoDeMeta: { ...puntoEnAngulo(0, RADIO_PARED - FONDO_RELLANO / 2), y: t.rellano },
    // Repartidas por el rellano: hay que dar la vuelta para cogerlas todas.
    estrellas: [0.6, 2.7, 4.8].map((a, i) => ({ ...puntoEnAngulo(a, RADIO_PARED - FONDO_RELLANO / 2), y: t.rellano + ESTRELLAS.alturas[i]! })),
    apoyos: t.salientes.map((s) => ({ ...posicionSaliente(s), y: s.y })),
    objetivo: (e, apoyo) => siguienteObjetivo(e, t, apoyo),
    transicion,
  };
}

/** Las pantallas que hay hechas, en orden (la carrera las recorre todas o un bloque). */
export function crearPantallas(m: Mundo): Pantalla[] {
  const l = m.ladera;
  const p = m.palau;
  const e = ejes(l);
  const primero = p.salientes[0]!;
  const pantallas: Pantalla[] = [
    delPozo(m.tramos[0]!, 'ninguna'),
    delPozo(m.tramos[1]!, 'ninguna'),
    {
      indice: 2,
      nombre: ESCENARIOS[2],
      lugar: 'montana',
      base: l.base,
      meta: l.rellano,
      ladera: l,
      // En la explanada, a la salida del pasillo, uno al lado del otro, mirando a la montaña.
      salida: (puesto) => ({ ...aMundo(l, RADIO_COLINA + 3 + atras(puesto), lado(puesto)), y: l.base, orientacion: Math.atan2(e.nx, e.nz) }),
      puntoDeMeta: { ...aMundo(l, dCara(l.rellano) + 4, 0), y: l.rellano },
      // A lo largo de la cima, entre la bandera y la avioneta.
      estrellas: [-15, -5, 5].map((u, i) => ({ ...aMundo(l, dCara(l.rellano) + 3, u), y: l.rellano + ESTRELLAS.alturas[i]! })),
      apoyos: l.salientes.map((s) => {
        const c = centroSaliente(s);
        return { ...aMundo(l, c.d, c.u), y: alturaEnSaliente(s, c.d) };
      }),
      objetivo: (es, apoyo) => siguienteObjetivoLadera(es, l, apoyo),
      transicion: 'avioneta',
    },
    {
      indice: 3,
      nombre: ESCENARIOS[3],
      lugar: 'valencia',
      base: l.rellano, // el suelo de Valencia (660), a la altura de la cima: se sube al zócalo de un salto
      meta: p.rellano,
      // En la plaza, delante del primer saliente, mirando a la cáscara (+z).
      salida: (puesto) => ({ ...aMundoValencia(primero.u + lado(puesto), zInterior(primero) - 9 - atras(puesto)), y: l.rellano, orientacion: 0 }),
      puntoDeMeta: { ...aMundoValencia(PALAU.x, 0), y: p.rellano },
      // A lo largo del mirador.
      estrellas: [-20, 0, 20].map((dx, i) => ({ ...aMundoValencia(PALAU.x + dx, 0), y: p.rellano + ESTRELLAS.alturas[i]! })),
      apoyos: p.salientes.map((s) => ({ ...aMundoValencia(s.u, zInterior(s) - s.fondo / 2), y: s.y })),
      objetivo: (es, apoyo) => siguienteObjetivoPalau(es, p, apoyo),
      transicion: 'tren',
    },
    {
      indice: 4,
      nombre: ESCENARIOS[4],
      lugar: 'madrid',
      base: m.puerta.base,
      meta: m.puerta.rellano,
      // En la plaza, al pie de la cara de la torre, delante del primer saliente, mirando a la cara (+z).
      salida: (puesto) => ({ ...aMundoMadrid(m.puerta.salientes[0]!.u + lado(puesto), Z_CARA - 9 - atras(puesto)), y: m.puerta.base, orientacion: 0 }),
      puntoDeMeta: { ...aMundoMadrid(PORTAL.x, Z_CARA + 8), y: m.puerta.rellano },
      // En la azotea, entre el borde de la subida y el Portal.
      estrellas: [-16, 0, 16].map((dx, i) => ({ ...aMundoMadrid((AZOTEA.x0 + AZOTEA.x1) / 2 + dx, Z_CARA + 9), y: m.puerta.rellano + ESTRELLAS.alturas[i]! })),
      apoyos: m.puerta.salientes.map((s) => ({ ...aMundoMadrid(s.u, Z_CARA - s.fondo / 2), y: s.y })),
      objetivo: (es, apoyo) => siguienteObjetivoPuerta(es, m.puerta, apoyo),
      transicion: 'portal',
    },
    {
      indice: 5,
      nombre: ESCENARIOS[5],
      lugar: 'paris',
      base: m.eiffel.base,
      meta: m.eiffel.rellano,
      // En el Campo de Marte, al pie de la pata de la izquierda, delante de su primer saliente, mirando a la torre (+z).
      salida: (puesto) => ({ ...aMundoParis(m.eiffel.salientes[0]!.u + lado(puesto), zCaraSaliente(m.eiffel.salientes[0]!) - 9 - atras(puesto)), y: m.eiffel.base, orientacion: 0 }),
      // En la terraza, entre el borde de la subida y la linterna (bien dentro: a 1,5 m a cada lado sigue en la terraza).
      puntoDeMeta: { ...aMundoParis(-4, caraEiffel(m.eiffel.rellano).z + 1.5), y: m.eiffel.rellano },
      estrellas: [-8, -2.5, 3].map((x, i) => ({ ...aMundoParis(x, caraEiffel(m.eiffel.rellano).z - 0.8), y: m.eiffel.rellano + ESTRELLAS.alturas[i]! })),
      // Los salientes y las dos plataformas (en su franja de delante de la cara).
      apoyos: [
        ...m.eiffel.salientes.map((s) => ({ ...aMundoParis(s.u, zCaraSaliente(s) - s.fondo / 2), y: s.y })),
        ...PLATAFORMAS.map((p) => {
          const c = caraEiffel(p.y);
          return { ...aMundoParis((c.x0 + c.x1) / 2, c.z - SOBRE_LA_CARA / 2), y: p.y };
        }),
      ].sort((a, b) => a.y - b.y),
      objetivo: (es, apoyo) => siguienteObjetivoEiffel(es, m.eiffel, apoyo),
      // A Londres, por el Portal de la terraza (decisión 065).
      transicion: 'portalLondres',
    },
    {
      indice: INDICE_LONDRES,
      nombre: ESCENARIOS[INDICE_LONDRES],
      lugar: 'londres',
      base: m.shard.base,
      meta: m.shard.rellano,
      // En la plaza, delante de la cara sur de The Shard y de su primer saliente, mirando a la torre (+z).
      salida: (puesto) => ({ ...aMundoLondres(m.shard.salientes[0]!.u + lado(puesto), zCaraSalienteShard(m.shard.salientes[0]!) - 9 - atras(puesto)), y: m.shard.base, orientacion: 0 }),
      // En el mirador, en la franja de delante de la cara (bien dentro: a 1,5 m a cada lado sigue en el mirador).
      puntoDeMeta: { ...aMundoLondres(-4, caraShard(m.shard.rellano).z - SOBRE_EL_MIRADOR / 2), y: m.shard.rellano },
      estrellas: [-7, -1, 5].map((x, i) => ({ ...aMundoLondres(x, caraShard(m.shard.rellano).z - SOBRE_EL_MIRADOR / 2), y: m.shard.rellano + ESTRELLAS.alturas[i]! })),
      // Los salientes y los dos balcones (en su franja de delante de la cara).
      apoyos: [
        ...m.shard.salientes.map((s) => ({ ...aMundoLondres(s.u, zCaraSalienteShard(s) - s.fondo / 2), y: s.y })),
        ...BALCONES.map((b) => ({ ...aMundoLondres(0, caraShard(b.y).z - SOBRE_LA_CARA_SHARD / 2), y: b.y })),
      ].sort((a, b) => a.y - b.y),
      objetivo: (es, apoyo) => siguienteObjetivoShard(es, m.shard, apoyo),
      // A Nueva York, por el Portal del mirador (decisión 073).
      transicion: 'portalNuevaYork',
    },
    {
      indice: INDICE_NUEVA_YORK,
      nombre: ESCENARIOS[INDICE_NUEVA_YORK],
      lugar: 'nuevayork',
      base: m.empire.base,
      meta: m.empire.rellano,
      // En la avenida, delante de la fachada sur del Empire State y de su primer saliente, mirando a la torre (+z).
      salida: (puesto) => ({ ...aMundoNuevaYork(m.empire.salientes[0]!.u + lado(puesto), zCaraSalienteEmpire(m.empire.salientes[0]!) - 9 - atras(puesto)), y: m.empire.base, orientacion: 0 }),
      // En el mirador, en la franja de delante de la torre de arriba.
      puntoDeMeta: { ...aMundoNuevaYork(-4, puntoEnTerraza(CIMA_NUEVA_YORK)), y: CIMA_NUEVA_YORK },
      estrellas: [-7, -1, 5].map((x, i) => ({ ...aMundoNuevaYork(x, puntoEnTerraza(CIMA_NUEVA_YORK)), y: CIMA_NUEVA_YORK + ESTRELLAS.alturas[i]! })),
      // Los salientes y las cinco terrazas (por el medio de su franja).
      apoyos: [
        ...m.empire.salientes.map((s) => ({ ...aMundoNuevaYork(s.u, zCaraSalienteEmpire(s) - s.fondo / 2), y: s.y })),
        ...TERRAZAS.map((t) => ({ ...aMundoNuevaYork(0, puntoEnTerraza(t.y)), y: t.y })),
      ].sort((a, b) => a.y - b.y),
      objetivo: (es, apoyo) => siguienteObjetivoEmpire(es, m.empire, apoyo),
      // A Roma, por el Portal del mirador (decisión 077).
      transicion: 'portalRoma',
    },
    {
      indice: INDICE_ROMA,
      nombre: ESCENARIOS[INDICE_ROMA],
      lugar: 'roma',
      base: m.coliseo.base,
      meta: m.coliseo.rellano,
      // En la plaza, delante de la fachada sur del Coliseo y de su primer saliente, mirando a él (+z).
      salida: (puesto) => ({ ...aMundoRoma(m.coliseo.salientes[0]!.u + lado(puesto), zCaraSalienteRoma(m.coliseo.salientes[0]!) - 9 - atras(puesto)), y: m.coliseo.base, orientacion: 0 }),
      // En la plataforma de arriba del andamio, justo detrás del borde.
      puntoDeMeta: { ...aMundoRoma(-6, puntoEnParadaRoma(PARADAS_ROMA[PARADAS_ROMA.length - 1]!)), y: CIMA_ROMA },
      estrellas: [-12, -6, 0].map((x, i) => ({ ...aMundoRoma(x, puntoEnParadaRoma(PARADAS_ROMA[PARADAS_ROMA.length - 1]!) + 1), y: CIMA_ROMA + ESTRELLAS.alturas[i]! })),
      // Los salientes y los descansos (las cornisas, lo alto del muro y las plataformas del andamio).
      apoyos: [
        ...m.coliseo.salientes.map((s) => ({ ...aMundoRoma(s.u, zCaraSalienteRoma(s) - s.fondo / 2), y: s.y })),
        ...DESCANSOS_ROMA.map((p) => ({ ...aMundoRoma(0, puntoEnParadaRoma(p)), y: p.y })),
      ].sort((a, b) => a.y - b.y),
      objetivo: (es, apoyo) => siguienteObjetivoColiseo(es, m.coliseo, apoyo),
      // A El Cairo, por el Portal de lo alto del andamio (decisión 079).
      transicion: 'portalElCairo',
    },
    {
      indice: INDICE_EL_CAIRO,
      nombre: ESCENARIOS[INDICE_EL_CAIRO],
      lugar: 'elcairo',
      base: m.piramide.base,
      meta: m.piramide.rellano,
      // En el desierto, delante de la cara sur y de su primer saliente, mirando a ella (+z).
      salida: (puesto) => ({ ...aMundoElCairo(m.piramide.salientes[0]!.u + lado(puesto), zCaraSalientePiramide(m.piramide.salientes[0]!) - 9 - atras(puesto)), y: m.piramide.base, orientacion: 0 }),
      // En la cúspide, justo detrás del borde.
      puntoDeMeta: { ...aMundoElCairo(-6, puntoEnParadaElCairo(CIMA_EL_CAIRO)), y: CIMA_EL_CAIRO },
      estrellas: [-12, -6, 0].map((x, i) => ({ ...aMundoElCairo(x, puntoEnParadaElCairo(CIMA_EL_CAIRO) + 1), y: CIMA_EL_CAIRO + ESTRELLAS.alturas[i]! })),
      // Los salientes y las terrazas.
      apoyos: [
        ...m.piramide.salientes.map((s) => ({ ...aMundoElCairo(s.u, zCaraSalientePiramide(s) - s.fondo / 2), y: s.y })),
        ...PARADAS_EL_CAIRO.slice(0, -1).map((y) => ({ ...aMundoElCairo(0, puntoEnParadaElCairo(y)), y })),
      ].sort((a, b) => a.y - b.y),
      objetivo: (es, apoyo) => siguienteObjetivoPiramide(es, m.piramide, apoyo),
      // A Tokio, por el Portal de la cúspide (decisión 128).
      transicion: 'portalTokio',
    },
    {
      indice: INDICE_TOKIO,
      nombre: ESCENARIOS[INDICE_TOKIO],
      lugar: 'tokio',
      base: m.pagoda.base,
      meta: m.pagoda.rellano,
      // En el recinto del templo, delante de la cara sur de la pagoda y de su primer saliente, mirando a ella (+z).
      salida: (puesto) => ({ ...aMundoTokio(m.pagoda.salientes[0]!.u + lado(puesto), zCaraSalientePagoda(m.pagoda.salientes[0]!) - 9 - atras(puesto)), y: m.pagoda.base, orientacion: 0 }),
      // En la terraza de arriba, justo detrás del borde.
      puntoDeMeta: { ...aMundoTokio(-6, puntoEnParadaTokio(CIMA_TOKIO)), y: CIMA_TOKIO },
      estrellas: [-12, -6, 0].map((x, i) => ({ ...aMundoTokio(x, puntoEnParadaTokio(CIMA_TOKIO) + 1), y: CIMA_TOKIO + ESTRELLAS.alturas[i]! })),
      // Los salientes y los cuatro tejados (cerca de su borde, a la altura que tienen ahí).
      apoyos: [
        ...m.pagoda.salientes.map((s) => ({ ...aMundoTokio(s.u, zCaraSalientePagoda(s) - s.fondo / 2), y: s.y })),
        ...PARADAS_TOKIO.slice(0, -1).map((y) => ({ ...aMundoTokio(0, puntoEnParadaTokio(y)), y: alturaEnParadaTokio(y) })),
      ].sort((a, b) => a.y - b.y),
      objetivo: (es, apoyo) => siguienteObjetivoPagoda(es, m.pagoda, apoyo),
      // A Río, por el Portal de la terraza (decisión 130).
      transicion: 'portalRio',
    },
    {
      indice: INDICE_RIO,
      nombre: ESCENARIOS[INDICE_RIO],
      lugar: 'rio',
      base: m.corcovado.base,
      meta: m.corcovado.rellano,
      // Al pie de la montaña, delante de su cara sur y de su primer saliente, mirando a ella (+z).
      salida: (puesto) => ({ ...aMundoRio(m.corcovado.salientes[0]!.u + lado(puesto), zCaraSalienteCorcovado(m.corcovado.salientes[0]!) - 9 - atras(puesto)), y: m.corcovado.base, orientacion: 0 }),
      // En la terraza de arriba, justo detrás del borde.
      puntoDeMeta: { ...aMundoRio(-6, puntoEnParadaRio(CIMA_RIO)), y: CIMA_RIO },
      estrellas: [-12, -6, 0].map((x, i) => ({ ...aMundoRio(x, puntoEnParadaRio(CIMA_RIO) + 1), y: CIMA_RIO + ESTRELLAS.alturas[i]! })),
      // Los salientes y los tres miradores.
      apoyos: [
        ...m.corcovado.salientes.map((s) => ({ ...aMundoRio(s.u, zCaraSalienteCorcovado(s) - s.fondo / 2), y: s.y })),
        ...PARADAS_RIO.slice(0, -1).map((y) => ({ ...aMundoRio(0, puntoEnParadaRio(y)), y })),
      ].sort((a, b) => a.y - b.y),
      objetivo: (es, apoyo) => siguienteObjetivoCorcovado(es, m.corcovado, apoyo),
      // A Sídney, por el Portal de la terraza (decisión 140).
      transicion: 'portalSidney',
    },
    {
      indice: INDICE_SIDNEY,
      nombre: ESCENARIOS[INDICE_SIDNEY],
      lugar: 'sidney',
      base: m.opera.base,
      meta: m.opera.rellano,
      // Al pie de la Ópera, delante de su primera vela y de su primer saliente, mirando a ella (+z).
      salida: (puesto) => ({ ...aMundoSidney(m.opera.salientes[0]!.u + lado(puesto), zCaraSalienteOpera(m.opera.salientes[0]!) - 9 - atras(puesto)), y: m.opera.base, orientacion: 0 }),
      // En la terraza de arriba, justo detrás del borde.
      puntoDeMeta: { ...aMundoSidney(6, puntoEnParadaSidney(CIMA_SIDNEY)), y: CIMA_SIDNEY },
      estrellas: [12, 6, 0].map((x, i) => ({ ...aMundoSidney(x, puntoEnParadaSidney(CIMA_SIDNEY) + 1), y: CIMA_SIDNEY + ESTRELLAS.alturas[i]! })),
      // Los salientes y los tres miradores.
      apoyos: [
        ...m.opera.salientes.map((s) => ({ ...aMundoSidney(s.u, zCaraSalienteOpera(s) - s.fondo / 2), y: s.y })),
        ...PARADAS_SIDNEY.slice(0, -1).map((y) => ({ ...aMundoSidney(0, puntoEnParadaSidney(y)), y })),
      ].sort((a, b) => a.y - b.y),
      objetivo: (es, apoyo) => siguienteObjetivoOpera(es, m.opera, apoyo),
      // A Marrakech, por el Portal de la terraza (decisión 144).
      transicion: 'portalMarrakech',
    },
    {
      indice: INDICE_MARRAKECH,
      nombre: ESCENARIOS[INDICE_MARRAKECH],
      lugar: 'marrakech',
      base: m.koutoubia.base,
      meta: m.koutoubia.rellano,
      // Al pie de la Koutoubia, delante de su primer saliente, mirando a ella (+z).
      salida: (puesto) => ({ ...aMundoMarrakech(m.koutoubia.salientes[0]!.u + lado(puesto), zCaraSalienteKoutoubia(m.koutoubia.salientes[0]!) - 9 - atras(puesto)), y: m.koutoubia.base, orientacion: 0 }),
      // En la terraza de arriba, justo detrás del borde.
      puntoDeMeta: { ...aMundoMarrakech(-6, puntoEnParadaMarrakech(CIMA_MARRAKECH)), y: CIMA_MARRAKECH },
      estrellas: [-12, -6, 0].map((x, i) => ({ ...aMundoMarrakech(x, puntoEnParadaMarrakech(CIMA_MARRAKECH) + 1), y: CIMA_MARRAKECH + ESTRELLAS.alturas[i]! })),
      // Los salientes y los tres balcones.
      apoyos: [
        ...m.koutoubia.salientes.map((s) => ({ ...aMundoMarrakech(s.u, zCaraSalienteKoutoubia(s) - s.fondo / 2), y: s.y })),
        ...PARADAS_MARRAKECH.slice(0, -1).map((y) => ({ ...aMundoMarrakech(0, puntoEnParadaMarrakech(y)), y })),
      ].sort((a, b) => a.y - b.y),
      objetivo: (es, apoyo) => siguienteObjetivoKoutoubia(es, m.koutoubia, apoyo),
      // A Machu Picchu, por el Portal de la terraza (decisión 145).
      transicion: 'portalMachuPicchu',
    },
    {
      indice: INDICE_MACHU_PICCHU,
      nombre: ESCENARIOS[INDICE_MACHU_PICCHU],
      lugar: 'machupicchu',
      base: m.huayna.base,
      meta: m.huayna.rellano,
      // Al pie del Huayna Picchu, delante de su primer saliente, mirando a él (+z).
      salida: (puesto) => ({ ...aMundoMachuPicchu(m.huayna.salientes[0]!.u + lado(puesto), zCaraSalienteHuayna(m.huayna.salientes[0]!) - 9 - atras(puesto)), y: m.huayna.base, orientacion: 0 }),
      // En la cumbre, justo detrás del borde.
      puntoDeMeta: { ...aMundoMachuPicchu(-6, puntoEnParadaMachuPicchu(CIMA_MACHU_PICCHU)), y: CIMA_MACHU_PICCHU },
      estrellas: [-12, -6, 0].map((x, i) => ({ ...aMundoMachuPicchu(x, puntoEnParadaMachuPicchu(CIMA_MACHU_PICCHU) + 1), y: CIMA_MACHU_PICCHU + ESTRELLAS.alturas[i]! })),
      // Los salientes y los tres andenes.
      apoyos: [
        ...m.huayna.salientes.map((s) => ({ ...aMundoMachuPicchu(s.u, zCaraSalienteHuayna(s) - s.fondo / 2), y: s.y })),
        ...PARADAS_MACHU_PICCHU.slice(0, -1).map((y) => ({ ...aMundoMachuPicchu(0, puntoEnParadaMachuPicchu(y)), y })),
      ].sort((a, b) => a.y - b.y),
      objetivo: (es, apoyo) => siguienteObjetivoHuayna(es, m.huayna, apoyo),
      // A Rusia, por el Portal de la cumbre (decisión 146).
      transicion: 'portalRusia',
    },
    {
      indice: INDICE_RUSIA,
      nombre: ESCENARIOS[INDICE_RUSIA],
      lugar: 'rusia',
      base: m.sanBasilio.base,
      meta: m.sanBasilio.rellano,
      // Al pie de San Basilio, delante de su primer saliente, mirando a él (+z).
      salida: (puesto) => ({ ...aMundoRusia(m.sanBasilio.salientes[0]!.u + lado(puesto), zCaraSalienteSanBasilio(m.sanBasilio.salientes[0]!) - 9 - atras(puesto)), y: m.sanBasilio.base, orientacion: 0 }),
      // En la cumbre, justo detrás del borde.
      puntoDeMeta: { ...aMundoRusia(-6, puntoEnParadaRusia(CIMA_RUSIA)), y: CIMA_RUSIA },
      estrellas: [-10, -4.5, 1].map((x, i) => ({ ...aMundoRusia(x, puntoEnParadaRusia(CIMA_RUSIA) + 1), y: CIMA_RUSIA + ESTRELLAS.alturas[i]! })),
      // Los salientes y las tres galerías.
      apoyos: [
        ...m.sanBasilio.salientes.map((s) => ({ ...aMundoRusia(s.u, zCaraSalienteSanBasilio(s) - s.fondo / 2), y: s.y })),
        ...PARADAS_RUSIA.slice(0, -1).map((y) => ({ ...aMundoRusia(0, puntoEnParadaRusia(y)), y })),
      ].sort((a, b) => a.y - b.y),
      objetivo: (es, apoyo) => siguienteObjetivoSanBasilio(es, m.sanBasilio, apoyo),
      // A Grecia, por el Portal de la cumbre (decisión 150).
      transicion: 'portalGrecia',
    },
    {
      indice: INDICE_GRECIA,
      nombre: ESCENARIOS[INDICE_GRECIA],
      lugar: 'grecia',
      base: m.acropolis.base,
      meta: m.acropolis.rellano,
      // Al pie de la roca de la Acrópolis, delante de su primer saliente, mirando a ella (+z).
      salida: (puesto) => ({ ...aMundoGrecia(m.acropolis.salientes[0]!.u + lado(puesto), zCaraSalienteAcropolis(m.acropolis.salientes[0]!) - 9 - atras(puesto)), y: m.acropolis.base, orientacion: 0 }),
      // En la cumbre, justo detrás del borde.
      puntoDeMeta: { ...aMundoGrecia(-6, puntoEnParadaGrecia(CIMA_GRECIA)), y: CIMA_GRECIA },
      estrellas: [-10, -4.5, 1].map((x, i) => ({ ...aMundoGrecia(x, puntoEnParadaGrecia(CIMA_GRECIA) + 1), y: CIMA_GRECIA + ESTRELLAS.alturas[i]! })),
      // Los salientes y las tres terrazas.
      apoyos: [
        ...m.acropolis.salientes.map((s) => ({ ...aMundoGrecia(s.u, zCaraSalienteAcropolis(s) - s.fondo / 2), y: s.y })),
        ...PARADAS_GRECIA.slice(0, -1).map((y) => ({ ...aMundoGrecia(0, puntoEnParadaGrecia(y)), y })),
      ].sort((a, b) => a.y - b.y),
      objetivo: (es, apoyo) => siguienteObjetivoAcropolis(es, m.acropolis, apoyo),
      // A China, por el Portal de la cumbre (decisión 151).
      transicion: 'portalChina',
    },
    {
      indice: INDICE_CHINA,
      nombre: ESCENARIOS[INDICE_CHINA],
      lugar: 'china',
      base: m.muralla.base,
      meta: m.muralla.rellano,
      // Al pie de la montaña de la Gran Muralla, delante de su primer saliente, mirando a ella (+z).
      salida: (puesto) => ({ ...aMundoChina(m.muralla.salientes[0]!.u + lado(puesto), zCaraSalienteMuralla(m.muralla.salientes[0]!) - 9 - atras(puesto)), y: m.muralla.base, orientacion: 0 }),
      // En la cumbre, justo detrás del borde.
      puntoDeMeta: { ...aMundoChina(-6, puntoEnParadaChina(CIMA_CHINA)), y: CIMA_CHINA },
      estrellas: [-10, -4.5, 1].map((x, i) => ({ ...aMundoChina(x, puntoEnParadaChina(CIMA_CHINA) + 1), y: CIMA_CHINA + ESTRELLAS.alturas[i]! })),
      // Los salientes y los tres adarves.
      apoyos: [
        ...m.muralla.salientes.map((s) => ({ ...aMundoChina(s.u, zCaraSalienteMuralla(s) - s.fondo / 2), y: s.y })),
        ...PARADAS_CHINA.slice(0, -1).map((y) => ({ ...aMundoChina(0, puntoEnParadaChina(y)), y })),
      ].sort((a, b) => a.y - b.y),
      objetivo: (es, apoyo) => siguienteObjetivoMuralla(es, m.muralla, apoyo),
      // A la India, por el Portal de la cumbre (decisión 152).
      transicion: 'portalIndia',
    },
    {
      indice: INDICE_INDIA,
      nombre: ESCENARIOS[INDICE_INDIA],
      lugar: 'india',
      base: m.hawa.base,
      meta: m.hawa.rellano,
      // Al pie del Hawa Mahal, delante de su primer saliente, mirando a él (+z).
      salida: (puesto) => ({ ...aMundoIndia(m.hawa.salientes[0]!.u + lado(puesto), zCaraSalienteHawa(m.hawa.salientes[0]!) - 9 - atras(puesto)), y: m.hawa.base, orientacion: 0 }),
      // En la cumbre, justo detrás del borde.
      puntoDeMeta: { ...aMundoIndia(-6, puntoEnParadaIndia(CIMA_INDIA)), y: CIMA_INDIA },
      estrellas: [-10, -4.5, 1].map((x, i) => ({ ...aMundoIndia(x, puntoEnParadaIndia(CIMA_INDIA) + 1), y: CIMA_INDIA + ESTRELLAS.alturas[i]! })),
      // Los salientes y las tres terrazas.
      apoyos: [
        ...m.hawa.salientes.map((s) => ({ ...aMundoIndia(s.u, zCaraSalienteHawa(s) - s.fondo / 2), y: s.y })),
        ...PARADAS_INDIA.slice(0, -1).map((y) => ({ ...aMundoIndia(0, puntoEnParadaIndia(y)), y })),
      ].sort((a, b) => a.y - b.y),
      objetivo: (es, apoyo) => siguienteObjetivoHawa(es, m.hawa, apoyo),
      // A México, por el Portal de la cumbre (decisión 153).
      transicion: 'portalMexico',
    },
    {
      indice: INDICE_MEXICO,
      nombre: ESCENARIOS[INDICE_MEXICO],
      lugar: 'mexico',
      base: m.kukulcan.base,
      meta: m.kukulcan.rellano,
      // Al pie de la gran escalera, delante de su primer saliente, mirando a la pirámide (+z).
      salida: (puesto) => ({ ...aMundoMexico(m.kukulcan.salientes[0]!.u + lado(puesto), zCaraSalienteKukulcan(m.kukulcan.salientes[0]!) - 9 - atras(puesto)), y: m.kukulcan.base, orientacion: 0 }),
      // En la cumbre, justo detrás del borde.
      puntoDeMeta: { ...aMundoMexico(-6, puntoEnParadaMexico(CIMA_MEXICO)), y: CIMA_MEXICO },
      estrellas: [-10, -4.5, 1].map((x, i) => ({ ...aMundoMexico(x, puntoEnParadaMexico(CIMA_MEXICO) + 1), y: CIMA_MEXICO + ESTRELLAS.alturas[i]! })),
      // Los salientes y las tres terrazas.
      apoyos: [
        ...m.kukulcan.salientes.map((s) => ({ ...aMundoMexico(s.u, zCaraSalienteKukulcan(s) - s.fondo / 2), y: s.y })),
        ...PARADAS_MEXICO.slice(0, -1).map((y) => ({ ...aMundoMexico(0, puntoEnParadaMexico(y)), y })),
      ].sort((a, b) => a.y - b.y),
      objetivo: (es, apoyo) => siguienteObjetivoKukulcan(es, m.kukulcan, apoyo),
      // De momento la última (Canadá llegará por el Portal de la cumbre).
      transicion: 'ninguna',
    },
  ];
  // En los bloques que se caen no se reaparece (decisión 141).
  const seCae = (a: Sitio) => m.dificil.bloques.some((b) => Math.abs(b.y - a.y) < 1e-6 && a.x > b.x0 && a.x < b.x1);
  return pantallas.map((q) => ({ ...q, sinReaparecer: new Set(q.apoyos.filter(seCae)) }));
}

/** ¿Coge la estrella? (el centro del cuerpo, a menos de `radio` de ella) */
export function tocaEstrella(e: { x: number; y: number; z: number }, s: Sitio): boolean {
  return Math.hypot(e.x - s.x, e.y + REGLAS.centroCuerpo - s.y, e.z - s.z) <= ESTRELLAS.radio;
}

/** El bloque de una pantalla (0 = Naturaleza). */
export function bloqueDe(indice: number): number {
  return Math.floor(indice / POR_BLOQUE);
}

/** ¿Con la etapa `etapa` de la carrera se cierra un bloque? (la siguiente es de otro, o no hay más) */
export function cierraBloque(secuencia: readonly number[], etapa: number): boolean {
  const siguiente = secuencia[etapa + 1];
  return siguiente === undefined || bloqueDe(siguiente) !== bloqueDe(secuencia[etapa]!);
}

/** Un tipo de partida: qué pantallas recorre y si ya se puede jugar (si están hechas todas). */
export interface TipoPartida {
  id: string;
  nombre: string;
  /** Las pantallas que recorre (su índice). */
  pantallas: number[];
  disponible: boolean;
}

/** Las 3 copas (3 bloques cada una). */
const COPAS = [
  { id: 'copa-origen', nombre: 'Copa Origen', desde: 0 },
  // De El Cairo a China: África, Asia, América, Oceanía y Europa.
  { id: 'copa-continentes', nombre: 'Copa Cinco Continentes', desde: 9 },
  { id: 'copa-mundial', nombre: 'Copa Mundial', desde: 18 },
] as const;

/**
 * Los tipos de partida con `hechas` pantallas hechas: una Rápida por cada
 * bloque que tenga alguna (con las que tenga), las Copas (solo si están sus
 * 9 pantallas) y la Maratón (todas las hechas).
 */
export function tiposDePartida(hechas: number): TipoPartida[] {
  const rango = (desde: number, n: number) => Array.from({ length: n }, (_, i) => desde + i);
  const rapidas = bloques(hechas).map((b) => ({
    id: `rapida-${bloqueDe(b[0]!)}`,
    nombre: `Rápida · ${NOMBRES_BLOQUES[bloqueDe(b[0]!)] ?? `Bloque ${bloqueDe(b[0]!) + 1}`}`,
    pantallas: b,
    disponible: true,
  }));
  const copas = COPAS.map((c) => ({ id: c.id, nombre: c.nombre, pantallas: rango(c.desde, POR_BLOQUE * 3), disponible: c.desde + POR_BLOQUE * 3 <= hechas }));
  return [...rapidas, ...copas, { id: 'maraton', nombre: 'Maratón', pantallas: rango(0, hechas), disponible: hechas > 0 }];
}

/** Los bloques: grupos de POR_BLOQUE pantallas seguidas (el último, con las que haya). */
export function bloques(n: number): number[][] {
  const r: number[][] = [];
  for (let i = 0; i < n; i += POR_BLOQUE) r.push(Array.from({ length: Math.min(POR_BLOQUE, n - i) }, (_, k) => i + k));
  return r;
}

/** ¿Ha llegado a la meta de la pantalla? De pie, a su altura y en su sitio (no en otra ciudad). */
export function haLlegado(p: Pick<Pantalla, 'meta' | 'lugar'>, e: Escalador): boolean {
  return e.enSuelo && e.y >= p.meta - 1e-6 && lugarEn(e.x, e.z) === p.lugar;
}

/** Altura del último punto de control alcanzado (la base si aún no se ha pasado ninguno). */
/** Cada cuántos metros hay un punto de control en la pantalla. */
export function cadaControl(p: Pick<Pantalla, 'base' | 'meta'>): number {
  return (p.meta - p.base) / PUNTOS_DE_CONTROL.partes;
}

export function puntoDeControl(p: Pick<Pantalla, 'base' | 'meta'>, alturaMaxima: number): number {
  const cada = cadaControl(p);
  const n = Math.max(Math.floor((alturaMaxima - p.base + 1e-9) / cada), 0);
  return Math.max(Math.min(p.base + n * cada, p.meta - cada), p.base);
}

/** Las alturas de los puntos de control de la pantalla (sin la base). */
export function alturasDeControl(p: Pick<Pantalla, 'base' | 'meta'>): number[] {
  const r: number[] = [];
  const cada = cadaControl(p);
  for (let k = 1; k < PUNTOS_DE_CONTROL.partes; k++) r.push(p.base + k * cada);
  return r;
}

/** El apoyo de un punto de control: el más alto que no pasa de su altura (donde se reaparece y está el banderín). */
export function apoyoDeControl(p: Pantalla, altura: number): Sitio | undefined {
  let mejor: Sitio | undefined;
  for (const a of p.apoyos) if (!p.sinReaparecer?.has(a) && a.y <= altura + 1e-9 && (!mejor || a.y >= mejor.y)) mejor = a;
  return mejor && mejor.y > p.base + 1e-9 ? mejor : undefined;
}

/** Dónde se reaparece: en el apoyo del último punto de control, o en la salida de su puesto. */
export function sitioDeReaparicion(p: Pantalla, alturaMaxima: number, puesto: number): Sitio {
  const control = puntoDeControl(p, alturaMaxima);
  const apoyo = control > p.base ? apoyoDeControl(p, control) : undefined;
  if (apoyo) return { ...apoyo };
  const s = p.salida(puesto);
  return { x: s.x, y: s.y, z: s.z };
}

/** ¿Toca recogerle? Cayendo y más de `rescateBajo` m por debajo del último punto de control que pasó. */
export function debeRescatar(p: Pick<Pantalla, 'base' | 'meta'>, e: Escalador, alturaMaxima: number): boolean {
  const control = puntoDeControl(p, alturaMaxima);
  return control > p.base && !e.enSuelo && e.vy < 0 && e.y < control - PUNTOS_DE_CONTROL.rescateBajo;
}

/** Los metros de una pantalla de la montaña (las ciudades, 150: `altoDePantalla`; la mitad da 1 punto a quien no llega). */
export const ALTO_PANTALLA = METROS_POR_TRAMO;
