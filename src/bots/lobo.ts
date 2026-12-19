/*
 * EL LOBO PROBADOR (idea I12, decisión 092; Gabi, 3-dic: «un lobo que suba
 * las pantallas y apunte lo que falla»). Sin IA y sin gastar nada: es el
 * mismo cerebro y la misma física que los rivales (bots/simulacion.ts), y
 * este VIGILANTE mira cada paso de la subida y apunta lo raro:
 *
 * - `atasco`: lleva un buen rato sin subir (el cerebro no encuentra por dónde).
 * - `atravesado`: el CENTRO del cuerpo dentro de un bloque (un saliente, un
 *   bordillo…), 3 pasos seguidos, también colgado: se ve atravesado, como
 *   «un mago que atraviesa la materia» (decisión 126). Trepando no cuenta: el
 *   cuerpo pasa por encima del borde.
 * - `dentro`: al acabar el paso está dentro de algo que choca, 3 pasos
 *   seguidos (dos cosas que se empujan una a la otra, o algo que lo deja
 *   metido; uno solo es normal junto a una pared inclinada, al caer).
 * - `hundido`: de pie, pero con los pies por debajo de lo que pisa.
 * - `empujon`: en un solo paso se mueve más de lo que se puede andar (algo
 *   le ha sacado de golpe: suele ser que se ha metido en algo).
 * - `caida`: ha ATRAVESADO el suelo: lo que tenía justo debajo de los pies en
 *   el paso anterior le queda ahora por encima, y en el paso siguiente sigue
 *   igual (caer por un hueco no cuenta; y si al caer por el borde la física lo
 *   pone encima en el paso siguiente, tampoco: no se ve, decisión 134).
 * - `camara`: la cámara (donde la pondría el juego sin tocarla, con lo que la
 *   aparta de las paredes) queda dentro de algo con techo: no se vería al
 *   escalador. (El agua o el borde de la plaza chocan pero no tapan: no
 *   cuentan. Lo fino sin techo, como una farola, tampoco: eso, con capturas.)
 *
 * Lo mismo repetido en el mismo sitio se apunta una vez, con las veces. LÓGICA
 * PURA (el informe y las capturas, en herramientas/lobo.ts).
 */
import { CONFIG } from '../config.ts';
import type { Escalador, Suelo } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { limitePozo, type Ladera, type Limite } from '../reglas/ladera.ts';
import { RADIO_PARED } from '../reglas/torre.ts';
import { acortarDeLugar, metidoEnAlgo, trepandoParaCamara, vistaIdeal, type ChoquesDelMundo } from '../reglas/vistaCamara.ts';

export type TipoIncidencia = 'atasco' | 'atravesado' | 'dentro' | 'hundido' | 'empujon' | 'caida' | 'camara';

/** Lo que más importa primero (para ordenar el informe y elegir las capturas). */
export const ORDEN_INCIDENCIAS: readonly TipoIncidencia[] = ['caida', 'atravesado', 'atasco', 'hundido', 'dentro', 'empujon', 'camara'];

export interface Incidencia {
  tipo: TipoIncidencia;
  /** Dónde (mundo), la primera vez. */
  x: number;
  y: number;
  z: number;
  /** Cuándo (s desde el principio de la subida), la primera vez. */
  t: number;
  /** Cuántos pasos ha pasado lo mismo en ese sitio. */
  veces: number;
  /** Para la cámara: dónde quedaba ella. */
  camara?: { x: number; y: number; z: number; giro: number; inclinacion: number };
}

/** Lo que el vigilante necesita saber del sitio donde se sube. */
export interface MundoVigilado {
  suelo: Suelo;
  /** Sin él, el pozo (como pasoEscalador). */
  limite?: Limite;
  base: number;
  /** Para saber hacia dónde mira la cámara fuera y qué la aparta de la montaña. */
  ladera: Ladera;
  /** Paseando no se sube: sin atascos. */
  sinAtascos?: boolean;
  /** Dónde queda la cámara (sin él, donde la pondría el juego: `camaraDelJuego`). */
  camara?: (x: number, y: number, z: number) => { x: number; y: number; z: number; giro: number; inclinacion: number };
}

/** Los umbrales del lobo. */
export const LOBO = {
  /** Sin subir este rato (s) ni 1 m, es un atasco. */
  atasco: 25,
  /** Lo que se mueve el centro al sacarlo de algo para contar que estaba dentro (m)… */
  dentro: 0.1,
  /** …y cuántos pasos seguidos. */
  pasosDentro: 3,
  /** Pies por debajo de lo pisado (m). */
  hundido: 0.08,
  /** Lo máximo que se puede mover en un paso andando o corriendo, con margen (m). */
  empujon: CONFIG.escalador.velocidadCorrerSolo * PASO * 3,
  /**
   * …más lo que aparta una pared inclinada por cada metro que se sube o se baja en el paso: cayendo
   * pegado a la concha del Palau (o a la pirámide), resbala por fuera de ella; eso no es un tirón
   * (decisión 126: a lo loco, cayendo a 30 m/s desde arriba del Palau, salía 0,53 m por paso).
   */
  resbalar: 1.2,
  /** Lo que tiene que quedar por debajo de lo que pisaba para contar que lo ha atravesado (m). */
  caida: 0.3,
  /** Celda (m) para juntar lo repetido en el mismo sitio. */
  celda: 4,
} as const;

/** Dónde pondría el juego la cámara, sin tocarla, con los pies del escalador en (x, y, z), y apartada de las paredes como allí. */
export function camaraDelJuego(l: Ladera, x: number, y: number, z: number, mundo?: ChoquesDelMundo): { x: number; y: number; z: number; giro: number; inclinacion: number } {
  const C = CONFIG.camara;
  const { giro, inclinacion } = vistaIdeal(l, x, y, z);
  // Trepando, más lejos y mirando más arriba (decisión 102).
  const trepando = trepandoParaCamara(x, y, z);
  const distancia = trepando ? C.distanciaTrepando : C.distancia;
  const mira = { x, y: y + (trepando ? C.alturaMiraTrepando : C.alturaMira), z };
  const horizontal = Math.cos(inclinacion) * distancia;
  let c = { x: mira.x + Math.sin(giro) * horizontal, y: mira.y + Math.sin(inclinacion) * distancia, z: mira.z + Math.cos(giro) * horizontal };
  // Como mundo/camara.ts: en el pozo, la pared; fuera, lo del sitio.
  const radio = RADIO_PARED - C.margenPared;
  const enPozo = Math.hypot(mira.x, mira.z) < radio;
  const t = enPozo ? acortarCirculo(mira.x, mira.z, c.x, c.z, radio) : (acortarDeLugar(l, x, z, mundo)?.(mira, c) ?? 1);
  if (t < 1) c = { x: mira.x + (c.x - mira.x) * t, y: mira.y + (c.y - mira.y) * t, z: mira.z + (c.z - mira.z) * t };
  return { ...c, giro, inclinacion };
}

/** Lo de acortarPorPared (mundo/camara.ts), aquí sin Three.js: qué fracción del segmento queda dentro del círculo. */
function acortarCirculo(px: number, pz: number, cx: number, cz: number, radio: number): number {
  const dx = cx - px;
  const dz = cz - pz;
  const a = dx * dx + dz * dz;
  if (a < 1e-12) return 1;
  const b = 2 * (px * dx + pz * dz);
  const c = px * px + pz * pz - radio * radio;
  if (c >= 0) return 0;
  return Math.min((-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a), 1);
}

/**
 * ¿El centro del cuerpo (pies en `y`) está dentro de algo? Lo que tiene la cara de arriba
 * entre un escalón y la cabeza, o un saliente con la de arriba por encima de la cabeza y la de
 * abajo por debajo de ella (decisión 126). Medio cuerpo o más: el borde no (eso es `dentro`).
 */
export function centroDentro(suelo: Suelo, x: number, z: number, y: number): boolean {
  const C = CONFIG.escalador;
  if (suelo(x, z, y + C.alto) > y + 0.02) return true; // por encima de los pies, aunque sea menos que un escalón (decisión 126)
  if (!suelo.grosor) return false;
  let techo = y + C.alto + 3;
  for (let k = 0; k < 6; k++) {
    const arriba = suelo(x, z, techo);
    // Con grosor, en cuanto su cara de arriba queda por encima de los pies (aunque sea a menos de un
    // escalón: la losa en la que Gabi se quedó flotando, decisión 126).
    if (arriba <= y + 0.02) break;
    if (arriba - suelo.grosor(x, z, arriba) < y + C.alto - 0.05) return true;
    techo = arriba - 1e-3;
  }
  return false;
}

export interface Vigilante {
  /** Llamar después de cada paso de la subida. */
  mirar(e: Escalador, t: number): void;
  /** Lo apuntado, de lo más grave a lo menos (y, dentro de cada tipo, lo más repetido primero). */
  incidencias(): Incidencia[];
  /** Pasos en los que la cámara quedaba dentro de algo (de todos los mirados). */
  readonly pasosCamaraDentro: number;
  readonly pasos: number;
}

export function crearVigilante(m: MundoVigilado): Vigilante {
  const limite = m.limite ?? limitePozo;
  const apuntadas = new Map<string, Incidencia>();
  let anterior: { x: number; y: number; z: number } | null = null;
  /** Lo que se ha movido a lo alto en el paso de antes (m). */
  let bajaba = 0;
  /** El suelo que parece haber atravesado en el paso de antes (para confirmarlo en este). */
  let atravesado: { x: number; y: number; z: number; t: number; suelo: number } | null = null;
  let masAlto = -Infinity;
  let desde = 0;
  let pasos = 0;
  let pasosCamaraDentro = 0;
  let dentroSeguido = 0;
  let atravesadoSeguido = 0;

  function apuntar(tipo: TipoIncidencia, e: { x: number; y: number; z: number }, t: number, camara?: Incidencia['camara']) {
    const k = LOBO.celda;
    const clave = `${tipo}:${Math.floor(e.x / k)}:${Math.floor(e.y / k)}:${Math.floor(e.z / k)}`;
    const ya = apuntadas.get(clave);
    if (ya) ya.veces++;
    else apuntadas.set(clave, { tipo, x: e.x, y: e.y, z: e.z, t, veces: 1, ...(camara ? { camara } : {}) });
  }

  /** Cuánto movería lo que choca un cuerpo con los pies a `y` en (x, z). */
  const empuje = (x: number, z: number, y: number) => {
    const p = { x, z };
    limite(p, y);
    return Math.hypot(p.x - x, p.z - z);
  };

  return {
    get pasos() {
      return pasos;
    },
    get pasosCamaraDentro() {
      return pasosCamaraDentro;
    },
    mirar(e, t) {
      pasos++;
      // Subiendo (de un trozo de 1 m en 1 m): si no, cuenta para el atasco.
      if (e.y > masAlto + 1) {
        masAlto = e.y;
        desde = t;
      } else if (!m.sinAtascos && t - desde > LOBO.atasco) {
        apuntar('atasco', e, t);
        desde = t;
      }
      if (atravesado && e.y < atravesado.suelo - LOBO.caida) apuntar('caida', atravesado, atravesado.t);
      atravesado = null;
      if (anterior) {
        const suelo = m.suelo(e.x, e.z, anterior.y + 0.05);
        if (e.y < suelo - LOBO.caida) atravesado = { x: e.x, y: e.y, z: e.z, t, suelo };
      }
      // El centro dentro de un bloque (también colgado; trepando, el cuerpo pasa por el borde).
      if (!e.agarre || e.trepar === 0) {
        atravesadoSeguido = centroDentro(m.suelo, e.x, e.z, e.y) ? atravesadoSeguido + 1 : 0;
        if (atravesadoSeguido >= LOBO.pasosDentro) apuntar('atravesado', e, t);
      } else atravesadoSeguido = 0;
      // Agarrado o trepando, el cuerpo pasa por el borde: eso no cuenta.
      if (!e.agarre) {
        dentroSeguido = empuje(e.x, e.z, e.y) > LOBO.dentro ? dentroSeguido + 1 : 0;
        if (dentroSeguido >= LOBO.pasosDentro) apuntar('dentro', e, t);
        if (e.enSuelo && m.suelo(e.x, e.z, e.y + CONFIG.escalador.escalon) > e.y + LOBO.hundido) apuntar('hundido', e, t);
        if (anterior && Math.hypot(e.x - anterior.x, e.z - anterior.z) > LOBO.empujon + LOBO.resbalar * Math.max(Math.abs(e.y - anterior.y), bajaba)) apuntar('empujon', e, t);
        const c = m.camara ? m.camara(e.x, e.y, e.z) : camaraDelJuego(m.ladera, e.x, e.y, e.z, { suelo: m.suelo, limite });
        // La cámara es un punto: un cuerpo puesto en ella se saca su radio si el punto ya
        // está pasada la pared (pegado por fuera, menos). Así, cerca de la pared no cuenta.
        // Y tiene que haber algo ENCIMA (un techo, una terraza): el agua de un estanque o el
        // borde de la plaza también chocan, pero no tapan nada.
        const metida = metidoEnAlgo({ suelo: m.suelo, limite }, c.x, c.y, c.z);
        if (metida) {
          pasosCamaraDentro++;
          apuntar('camara', e, t, c);
        }
      }
      // Lo que aparta la pared inclinada llega un paso después de lo bajado (al frenar contra un borde, ya no baja).
      bajaba = anterior ? Math.abs(e.y - anterior.y) : 0;
      anterior = { x: e.x, y: e.y, z: e.z };
    },
    incidencias() {
      return [...apuntadas.values()].sort((a, b) => ORDEN_INCIDENCIAS.indexOf(a.tipo) - ORDEN_INCIDENCIAS.indexOf(b.tipo) || b.veces - a.veces);
    },
  };
}
