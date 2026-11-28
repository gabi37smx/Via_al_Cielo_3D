/*
 * De Valencia a Madrid EN TREN (idea I10, decisión 047). LÓGICA PURA.
 *
 * Abajo del Palau, en la estación, el tren espera junto al andén. Al tocarlo
 * desde el borde del andén (después de subir el Palau) se sube y empieza
 * una escena corta (~15 s, se puede saltar), como la de la avioneta:
 *
 *   1 · se cierran las puertas, pita y sale de Valencia acelerando hacia la
 *       cámara, que espera al final del andén;
 *   2 · se mete en el túnel (fundido a negro) y cambia de sitio;
 *   3 · en Madrid sale de la boca del túnel a la estación en trinchera,
 *       frena y se para junto al andén, con una puerta delante de la escalera;
 *   4 · se abren las puertas y se baja (reglas/madrid.ts: llegadaMadrid).
 *
 * Todo es una función del tiempo de la escena (`poseTren`): dónde va el tren,
 * dónde la cámara, cuánto negro tapa la pantalla y cómo están las puertas.
 * Mientras, el escalador no se mueve y el contador se queda quieto (en 880 m,
 * lo alto del Palau, que es la altura de la plaza de Madrid).
 */
import { CONFIG } from '../config.ts';
import { ESTACION_MADRID, aMundoMadrid } from './madrid.ts';
import { ESTACION, SUELO_VALENCIA, TREN, aLocalValencia, aMundoValencia, enValencia } from './valencia.ts';

/* ---------- Subirse ---------- */

/** Desde lo que mide hasta tocar el tren para subirse (m). */
export const ALCANCE_TREN = 1;

/** ¿El escalador toca el tren desde el andén de Valencia? (se sube). */
export function tocaTren(x: number, y: number, z: number): boolean {
  if (!enValencia(x, z)) return false;
  const anden = SUELO_VALENCIA + ESTACION.altoAnden;
  if (y < anden - 0.3 || y > anden + 2.5) return false;
  const l = aLocalValencia(x, z);
  const t = ESTACION.tren;
  return l.x >= t.x0 && l.x <= t.x1 && l.z >= ESTACION.anden.z0 - 0.5 && l.z <= t.z1 + CONFIG.escalador.radio + ALCANCE_TREN;
}

/* ---------- El guion de la escena ---------- */

/** Las puertas se cierran (s) y el tren arranca. */
const T_PUERTAS = 0.8;
const T_SALIDA = 1;
/** Lo que acelera al salir de Valencia (m/s²). */
const ACELERACION = 3;
/** El fundido a negro (el túnel): empieza, cambia de sitio en el medio y se va. */
const T_NEGRO = 4.6;
export const T_CAMBIO = 5.6;
const T_VISTO = 6.4;
/** En Madrid: desde la boca del túnel hasta pararse (m) y lo que tarda (s), frenando igual todo el rato. */
const RECORRIDO_LLEGADA = 155;
const T_FRENADA = 8;
const V_LLEGADA = (2 * RECORRIDO_LLEGADA) / T_FRENADA;
export const T_PARADA = T_CAMBIO + T_FRENADA;
/** Lo que dura la escena entera (s): al acabar, se baja en el andén de Madrid. */
export const DURACION_TREN = T_PARADA + 1.2;

/** Dónde espera el tren en Valencia (centro, a lo largo de la vía). */
const X_VALENCIA = (ESTACION.tren.x0 + ESTACION.tren.x1) / 2;

/** Las cámaras de la escena: al final de cada andén, a la altura de los ojos, mirando venir al tren. */
const CAMARA_VALENCIA = { x: 105, y: SUELO_VALENCIA + ESTACION.altoAnden + 2.3, z: ESTACION.anden.z0 + 4 };
const CAMARA_MADRID = { x: 80, y: ESTACION_MADRID.alturaAnden + 2.4, z: ESTACION_MADRID.anden.z0 + 6 };

export interface Punto {
  x: number;
  y: number;
  z: number;
}

export interface PoseTren extends Punto {
  /** En Valencia (saliendo) o en Madrid (llegando). */
  lugar: 'valencia' | 'madrid';
  /** Velocidad del tren (m/s, positiva hacia donde va). */
  velocidad: number;
  camara: Punto;
  mira: Punto;
  /** Cuánto negro tapa la pantalla (0-1): el túnel. */
  negro: number;
  /** Las puertas: 0 cerradas, 1 abiertas. */
  puertas: number;
}

const suave = (t: number) => {
  const x = Math.min(Math.max(t, 0), 1);
  return x * x * (3 - 2 * x);
};

/**
 * La escena en el instante `t` (s desde que se sube). En Valencia el tren
 * sale hacia −X (al otro lado está el edificio de la estación); en Madrid
 * llega hacia +X. `x, y, z` es el centro del tren a la altura de la vía.
 */
export function poseTren(t: number): PoseTren {
  const ahora = Math.min(Math.max(t, 0), DURACION_TREN);
  const negro = ahora < T_CAMBIO ? suave((ahora - T_NEGRO) / (T_CAMBIO - T_NEGRO)) : 1 - suave((ahora - T_CAMBIO) / (T_VISTO - T_CAMBIO));
  if (ahora < T_CAMBIO) {
    const tau = Math.max(ahora - T_SALIDA, 0);
    const xl = X_VALENCIA - 0.5 * ACELERACION * tau * tau;
    const p = aMundoValencia(xl, ESTACION.zVia);
    const c = aMundoValencia(CAMARA_VALENCIA.x, CAMARA_VALENCIA.z);
    // Se mira un poco por detrás del morro: se ve el tren entero venir.
    const mira = aMundoValencia(xl - TREN.largo / 2 + 12, ESTACION.zVia);
    return {
      lugar: 'valencia',
      ...p,
      y: SUELO_VALENCIA,
      velocidad: ACELERACION * tau,
      camara: { x: c.x, y: CAMARA_VALENCIA.y, z: c.z },
      mira: { x: mira.x, y: SUELO_VALENCIA + 2.4, z: mira.z },
      negro,
      puertas: 1 - suave(ahora / T_PUERTAS),
    };
  }
  const tau = Math.min(ahora - T_CAMBIO, T_FRENADA);
  const frenada = V_LLEGADA / T_FRENADA;
  const xl = ESTACION_MADRID.xParada - RECORRIDO_LLEGADA + V_LLEGADA * tau - 0.5 * frenada * tau * tau;
  const p = aMundoMadrid(xl, ESTACION_MADRID.zVia);
  const c = aMundoMadrid(CAMARA_MADRID.x, CAMARA_MADRID.z);
  const mira = aMundoMadrid(xl + TREN.largo / 2 - 12, ESTACION_MADRID.zVia);
  return {
    lugar: 'madrid',
    ...p,
    y: ESTACION_MADRID.fondo,
    velocidad: V_LLEGADA - frenada * tau,
    camara: { x: c.x, y: CAMARA_MADRID.y, z: c.z },
    mira: { x: mira.x, y: ESTACION_MADRID.fondo + 2.6, z: mira.z },
    negro,
    puertas: suave((ahora - T_PARADA - 0.2) / 0.6),
  };
}

/** Lo que suena en la escena entre dos instantes: las puertas y el tren (al salir y al llegar). */
export function sonidosTren(antes: number, ahora: number): ('puerta' | 'tren')[] {
  const sonidos: ('puerta' | 'tren')[] = [];
  const pasa = (t: number) => antes < t && ahora >= t && ahora - antes < 1;
  if (pasa(0.05)) sonidos.push('puerta');
  if (pasa(T_SALIDA)) sonidos.push('tren');
  if (pasa(T_CAMBIO + 0.4)) sonidos.push('tren');
  if (pasa(T_PARADA + 0.2)) sonidos.push('puerta');
  return sonidos;
}
