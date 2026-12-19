/*
 * Cámara en tercera persona: detrás del escalador y algo por encima. Gira
 * con el ratón, Q/E o el stick derecho, y le sigue con un pequeño retardo
 * (suaviza los saltos sin perderle de vista).
 *
 * Se escala la pared de un pozo (idea I2): lo natural es que la cámara vaya
 * por DENTRO, entre el centro y el escalador, mirando a la pared. Así nada se
 * pone en medio. Mientras no se la gire a mano, va sola a ese sitio
 * (`recolocar`). PERO si se la gira a mano, SE QUEDA donde se deja (decisión
 * 090; Gabi: «miro a un sitio, empiezo a correr y va hacia donde estaba
 * antes enfocado»): adelante es hacia donde mira la cámara, como en los
 * juegos en tercera persona, y si volviera sola, el escalador giraría con
 * ella. Vuelve a ir sola al colocarla (al llegar a otro sitio). TREPANDO, en
 * cambio, vuelve sola detrás aunque se haya girado (tras un rato sin tocarla),
 * y se aleja un poco y mira más arriba (decisión 102; Gabi: «es muy difícil de
 * jugar si la cámara no vuelve a mirarte de lejos cuando estás saltando: no
 * tienes bastante ángulo para ver las plataformas»). Si se la gira
 * hasta que la pared queda detrás, se acerca al escalador para no meterse en
 * la roca (`acortarPorPared`).
 */
import * as THREE from 'three';
import { CONFIG } from '../config.ts';
import { RADIO_PARED } from '../reglas/torre.ts';
import { giroHaciaPared } from '../reglas/vistaCamara.ts';
import { crearTemblor } from './temblor.ts';

const C = CONFIG.camara;

/**
 * El giro que pone la cámara entre el centro del pozo y el punto (x, z),
 * mirando hacia la pared (en reglas/vistaCamara.ts, con los de cada sitio).
 */
export { giroHaciaPared };

/**
 * La cámara tiene que quedarse dentro del pozo (un círculo de `radio` en el
 * plano). Si el segmento escalador → cámara se sale, devuelve qué fracción
 * del segmento se puede usar (0-1). Pura: sin Three.js.
 */
export function acortarPorPared(px: number, pz: number, cx: number, cz: number, radio: number): number {
  const dx = cx - px;
  const dz = cz - pz;
  // |p + t·d|² = radio²  →  a·t² + b·t + c = 0
  const a = dx * dx + dz * dz;
  if (a < 1e-12) return 1;
  const b = 2 * (px * dx + pz * dz);
  const c = px * px + pz * pz - radio * radio;
  if (c >= 0) return 0; // el escalador ya está fuera del círculo (no debería pasar)
  // Con el escalador dentro (c < 0) siempre hay dos raíces, una negativa y
  // otra positiva: la positiva es por donde el segmento sale del círculo.
  const t = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
  return Math.min(t, 1);
}

export interface CamaraTerceraPersona {
  /** Hacia dónde mira (rad): la cámara está en (sin giro, cos giro) respecto al escalador. */
  readonly giro: number;
  girar(dGiro: number, dInclinacion: number): void;
  /** Pone la cámara de golpe, sin el retardo de seguir (al aparecer en otro sitio, p. ej. al bajar de la avioneta). */
  colocar(giro: number, inclinacion: number): void;
  /**
   * Llamar en cada paso de la lógica con la posición del escalador: si nadie
   * la ha girado a mano desde que se colocó, la vuelve poco a poco hacia la
   * pared (o hacia `ideal`, si se da: fuera, detrás del escalador mirando a la
   * montaña). Con `aunqueSeHayaGirado` (el paracaídas abierto, o trepando:
   * decisión 102), también si se giró, tras un rato sin tocarla.
   */
  recolocar(x: number, z: number, paso: number, ideal?: number, inclinacionIdeal?: number, aunqueSeHayaGirado?: boolean): void;
  /** ¿Se ha girado a mano desde la última vez que se colocó? (Entonces se queda donde está.) */
  readonly girada: boolean;
  /**
   * Llamar al pintar con la posición (interpolada) de los pies del escalador.
   * `acortar` (fuera del pozo): qué fracción del segmento mira → cámara se puede usar sin meterse en la roca.
   * `lejos`: con el paracaídas (se ve la vela). `trepando`: algo más lejos y mirando más arriba (decisión 102).
   */
  seguir(x: number, y: number, z: number, dt: number, acortar?: (mira: THREE.Vector3Like, camara: THREE.Vector3Like) => number, lejos?: boolean, trepando?: boolean): void;
  /** A qué distancia (m) ha quedado de donde mira, ya apartada de las paredes. */
  readonly distancia: number;
  /** Un golpe: la cámara tiembla un momento (`trauma` 0-1, decisión 105; mundo/temblor.ts). */
  temblar(trauma: number): void;
}

/** `pozo` (sí, en el juego): cerca del centro del mundo no se mete en la pared del pozo; en la tienda (decisión 115) no hay pozo. */
export function crearCamaraTerceraPersona(camara: THREE.PerspectiveCamera, giroInicial = 0, inclinacionInicial: number = C.inclinacion, { pozo = true } = {}): CamaraTerceraPersona {
  let giro = giroInicial;
  let inclinacion = inclinacionInicial;
  /** Segundos desde la última vez que se giró la cámara a mano. */
  let sinTocar = 0;
  /** Se ha girado a mano desde que se colocó: se queda donde se deja (decisión 090). */
  let girada = false;
  const mira = new THREE.Vector3();
  let primera = true;
  /** 0 = a la distancia de siempre; 1 = lejos (con el paracaídas: se ve la vela). Cambia poco a poco. */
  let alejado = 0;
  /** 0 = en el suelo; 1 = trepando (algo más lejos y mirando más arriba; decisión 102). Cambia poco a poco. */
  let trepa = 0;
  /**
   * Lo que sube de más (rad de inclinación) para no meterse en un edificio
   * (decisión 091): con el paracaídas, en vez de acercarse, mira desde más
   * arriba (se sigue viendo lo de fuera). Cambia poco a poco.
   */
  let subida = 0;
  /** El temblor al recibir un golpe (decisión 105): solo gira la cámara, no la mueve de sitio. */
  const temblor = crearTemblor();

  return {
    get giro() {
      return giro;
    },
    get distancia() {
      return camara.position.distanceTo(mira);
    },
    get girada() {
      return girada;
    },
    girar(dGiro, dInclinacion) {
      if (dGiro !== 0 || dInclinacion !== 0) {
        sinTocar = 0;
        girada = true;
      }
      giro += dGiro;
      inclinacion = Math.min(Math.max(inclinacion + dInclinacion, C.inclinacionMin), C.inclinacionMax);
    },
    colocar(nuevoGiro, nuevaInclinacion) {
      giro = nuevoGiro;
      inclinacion = Math.min(Math.max(nuevaInclinacion, C.inclinacionMin), C.inclinacionMax);
      sinTocar = 0;
      girada = false;
      primera = true;
    },
    recolocar(x, z, paso, ideal, inclinacionIdeal, aunqueSeHayaGirado = false) {
      sinTocar += paso;
      if (girada && !aunqueSeHayaGirado) return;
      // En el centro del pozo no hay «hacia la pared»: se deja como está.
      if (sinTocar < C.esperaRecolocar || (ideal === undefined && Math.hypot(x, z) < 1)) return;
      let falta = (ideal ?? giroHaciaPared(x, z)) - giro;
      falta = Math.atan2(Math.sin(falta), Math.cos(falta)); // el camino corto
      const f = 1 - Math.exp(-C.recolocar * paso);
      giro += falta * f;
      // También la inclinación (fuera mira más de frente: se ve la montaña y el cielo).
      inclinacion += ((inclinacionIdeal ?? C.inclinacion) - inclinacion) * f;
    },
    seguir(x, y, z, dt, acortar, lejos = false, trepando = false) {
      alejado += ((lejos ? 1 : 0) - alejado) * (1 - Math.exp(-2 * dt));
      trepa += ((trepando && !lejos ? 1 : 0) - trepa) * (1 - Math.exp(-1.5 * dt));
      const cerca = C.distancia + (C.distanciaTrepando - C.distancia) * trepa;
      const distancia = cerca + (C.distanciaLejos - cerca) * alejado;
      const miraCerca = C.alturaMira + (C.alturaMiraTrepando - C.alturaMira) * trepa;
      const objetivoY = y + miraCerca + (C.alturaMiraLejos - miraCerca) * alejado;
      if (primera) {
        mira.set(x, objetivoY, z);
        primera = false;
      } else {
        // Retardo independiente de los fps: 1 − e^(−k·dt).
        const f = 1 - Math.exp(-C.seguimiento * dt);
        mira.x += (x - mira.x) * f;
        mira.y += (objetivoY - mira.y) * f;
        mira.z += (z - mira.z) * f;
      }

      const posicion = (inc: number) => {
        const horizontal = Math.cos(inc) * distancia;
        return { x: mira.x + Math.sin(giro) * horizontal, y: mira.y + Math.sin(inc) * distancia, z: mira.z + Math.cos(giro) * horizontal };
      };
      // Con el paracaídas: lo mínimo que hay que subir para que la cámara quede fuera de todo.
      let hace = 0;
      if (lejos && acortar) {
        const max = Math.max(C.inclinacionMax - inclinacion, 0);
        for (let k = 0; k <= 8; k++) {
          hace = (max * k) / 8;
          if (acortar(mira, posicion(inclinacion + hace)) >= 1) break;
        }
      }
      subida += (hace - subida) * (1 - Math.exp(-4 * dt));
      const p = posicion(inclinacion + subida);
      let cx = p.x;
      let cz = p.z;
      let cy = p.y;

      // Que no se meta en la pared del pozo (solo dentro del pozo: fuera no hay pared detrás).
      const enPozo = pozo && Math.hypot(mira.x, mira.z) < RADIO_PARED - C.margenPared;
      const t = enPozo ? acortarPorPared(mira.x, mira.z, cx, cz, RADIO_PARED - C.margenPared) : (acortar?.(mira, { x: cx, y: cy, z: cz }) ?? 1);
      if (t < 1) {
        cx = mira.x + (cx - mira.x) * t;
        cz = mira.z + (cz - mira.z) * t;
        cy = mira.y + (cy - mira.y) * t;
      }

      camara.position.set(cx, cy, cz);
      camara.lookAt(mira);
      temblor.avanzar(dt);
      if (temblor.trauma > 0) {
        const d = temblor.desvio();
        camara.rotateY(d.giro);
        camara.rotateX(d.inclinacion);
        camara.rotateZ(d.ladeo);
      }
    },
    temblar(trauma) {
      temblor.golpear(trauma);
    },
  };
}
