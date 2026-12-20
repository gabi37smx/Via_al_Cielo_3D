/*
 * El RODAJE del tráiler (decisión 139): lo que `herramientas/trailer.mjs` le
 * pone al juego para grabarlo. Solo con `npm run dev` (`juego.rodar(…)`): en el
 * juego publicado no hay forma de ponerlo.
 */
import type { PerspectiveCamera, Vector3Like } from 'three';
import type { Escalador, Ordenes } from '../jugador/control.ts';

export interface Rodaje {
  /** Coloca la cámara en cada fotograma, después de la del juego (`foco`: dónde se pinta el escalador). */
  camara?(camara: PerspectiveCamera, foco: Vector3Like, dt: number): void;
  /** Las órdenes de cada paso, en vez de las del teclado. */
  manos?(e: Escalador, paso: number): Ordenes;
}
