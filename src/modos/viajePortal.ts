/*
 * El viaje por el Portal de Madrid a París (decisión 055): une el tiempo de
 * la escena (reglas/viajePortal.ts), la pantalla con las bandas y el túnel
 * de luz (ui/vuelo.ts, con la clase `tunel`) y el sonido.
 *
 * Tres estados, como el tren: aún en Madrid (`madrid`), viajando
 * (`viajando`: 5 s, se puede saltar) y ya en París (`paris`). main.ts decide
 * cuándo empieza (al cruzar el Portal abierto) y qué hacer en el cambio de
 * sitio (ponerle en lo alto de la rampa del Portal de París).
 */
import { VIAJE_PORTAL, faseViajePortal } from '../reglas/viajePortal.ts';
import type { Sonido } from '../sonido/sucesos.ts';

/** Al cruzar, tantos segundos sin poder saltar la escena (que la tecla con la que se llega no la salte). */
const SIN_SALTAR = 0.5;

export type EstadoViajePortal = 'madrid' | 'viajando' | 'paris';

export interface OpcionesViajePortal {
  pantalla: { mostrar(si: boolean): void; blanco(cuanto: number): void };
  sonar(sonido: Sonido): void;
}

export function crearViajePortal(o: OpcionesViajePortal) {
  let estado: EstadoViajePortal = 'madrid';
  let t = 0;
  /** Ya se ha pasado a París en esta escena (al saltarla, el cambio llega igual: una vez). */
  let cambiado = false;
  return {
    get estado() {
      return estado;
    },
    viajando: () => estado === 'viajando',
    /** Empieza la escena (`desde`: en otro segundo, para las capturas). */
    empezar(desde = 0) {
      if (estado === 'viajando') return;
      estado = 'viajando';
      t = Math.min(Math.max(desde, 0), VIAJE_PORTAL.duracion - 0.01);
      cambiado = false;
      o.pantalla.mostrar(true);
      o.pantalla.blanco(faseViajePortal(t).tunel);
    },
    /** Saltar la escena (Espacio o Enter): se va al final (pasando por el cambio). */
    saltar() {
      if (estado === 'viajando' && t >= SIN_SALTAR) t = Math.max(t, VIAJE_PORTAL.duracion - 0.01);
    },
    /**
     * Un paso de lógica. `cambio`: en este paso se pasa a París (toca ponerle
     * allí); `fin`: se acaba la escena.
     */
    paso(dt: number): { cambio: boolean; fin: boolean } {
      if (estado !== 'viajando') return { cambio: false, fin: false };
      t = Math.min(t + dt, VIAJE_PORTAL.duracion);
      // El cambio, una vez: al llegar su segundo o, si se salta, en este mismo paso.
      const cambio = !cambiado && faseViajePortal(t).lugar === 'paris';
      if (cambio) cambiado = true;
      o.pantalla.blanco(faseViajePortal(t).tunel);
      if (t < VIAJE_PORTAL.duracion) return { cambio, fin: false };
      estado = 'paris';
      o.pantalla.mostrar(false);
      o.pantalla.blanco(0);
      return { cambio, fin: true };
    },
    /** Volver a jugar: otra vez en Madrid (sin escena). */
    reiniciar() {
      estado = 'madrid';
      o.pantalla.mostrar(false);
      o.pantalla.blanco(0);
    },
    /**
     * Ya en París (`?paris=1`, o en la carrera al empezar la etapa siguiente).
     * Si la escena aún iba por la mitad, se acaba ya: sin quitar sus bandas,
     * en la carrera se quedaban encima de la etapa (decisión 073).
     */
    yaEnParis() {
      if (estado === 'viajando') {
        o.pantalla.mostrar(false);
        o.pantalla.blanco(0);
      }
      estado = 'paris';
    },
  };
}

export type ViajePortal = ReturnType<typeof crearViajePortal>;
