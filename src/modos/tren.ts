/*
 * El viaje en tren de Valencia a Madrid (idea I10, decisión 047): une las
 * reglas de la escena (reglas/tren.ts), el tren que se ve (mundo/tren.ts),
 * la pantalla con las bandas y el negro del túnel (ui/vuelo.ts) y sus sonidos.
 *
 * Tres estados, como el vuelo: el tren espera en Valencia (`valencia`), se
 * viaja (`viajando`: ~15 s, se puede saltar) y ya en Madrid (`madrid`: parado
 * junto al andén). main.ts decide cuándo se sube (al tocarlo desde el andén,
 * después de subir el Palau) y qué hacer al bajar (ponerle en el andén).
 */
import type * as THREE from 'three';
import type { VistaTren } from '../mundo/tren.ts';
import { DURACION_TREN, poseTren, sonidosTren, type PoseTren } from '../reglas/tren.ts';
import type { Sonido } from '../sonido/sucesos.ts';

/** Al subir, tantos segundos sin poder saltar la escena (que la tecla con la que se llega no la salte). */
const SIN_SALTAR = 0.5;

export type EstadoTren = 'valencia' | 'viajando' | 'madrid';

export interface OpcionesTren {
  tren: VistaTren;
  pantalla: { mostrar(si: boolean): void; blanco(cuanto: number): void };
  sonar(sonido: Sonido): void;
}

export function crearViajeEnTren(o: OpcionesTren) {
  let estado: EstadoTren = 'valencia';
  let t = 0;
  let poseAntes: PoseTren = poseTren(0);
  let poseAhora: PoseTren = poseAntes;

  function aparcar(donde: 'valencia' | 'madrid') {
    const p = poseTren(donde === 'valencia' ? 0 : DURACION_TREN);
    poseAntes = poseAhora = p;
    o.tren.colocar(p.x, p.y, p.z);
    o.tren.puertas(1);
  }
  aparcar('valencia');

  /** Mezcla dos poses (en el cambio de sitio no: se salta de golpe, tapado de negro). */
  function mezclar(a: PoseTren, b: PoseTren, alfa: number): PoseTren {
    if (a.lugar !== b.lugar) return b;
    const m = (x: number, y: number) => x + (y - x) * alfa;
    return { ...b, x: m(a.x, b.x), mira: { x: m(a.mira.x, b.mira.x), y: m(a.mira.y, b.mira.y), z: m(a.mira.z, b.mira.z) }, negro: m(a.negro, b.negro), puertas: m(a.puertas, b.puertas) };
  }

  return {
    get estado() {
      return estado;
    },
    viajando: () => estado === 'viajando',
    /** Dónde está lo que se ve ahora: en el viaje, donde va el tren. */
    lugar(): 'valencia' | 'madrid' {
      return estado === 'viajando' ? poseAhora.lugar : estado;
    },
    /** Se sube: empieza la escena (`desde`: en otro segundo, para las capturas). */
    empezar(desde = 0) {
      if (estado !== 'valencia') return;
      estado = 'viajando';
      t = Math.min(Math.max(desde, 0), DURACION_TREN - 0.01);
      poseAntes = poseAhora = poseTren(t);
      o.pantalla.mostrar(true);
    },
    /** Saltar la escena (Espacio o Enter): se va al final. */
    saltar() {
      if (estado === 'viajando' && t >= SIN_SALTAR) t = DURACION_TREN;
    },
    /** Un paso de lógica. Devuelve true en el paso en que se acaba (toca bajar). */
    paso(dt: number): boolean {
      if (estado !== 'viajando') return false;
      const antes = t;
      t = Math.min(t + dt, DURACION_TREN);
      poseAntes = poseAhora;
      poseAhora = poseTren(t);
      for (const s of sonidosTren(antes, t)) o.sonar(s);
      if (t < DURACION_TREN) return false;
      estado = 'madrid';
      o.pantalla.mostrar(false);
      o.pantalla.blanco(0);
      aparcar('madrid');
      return true;
    },
    /**
     * Al pintar, durante el viaje: coloca el tren, pone la cámara de la escena
     * y el negro del túnel. Devuelve la pose (para las luces) o null si no se viaja.
     */
    pintar(alfa: number, camara: THREE.PerspectiveCamera): PoseTren | null {
      if (estado !== 'viajando') return null;
      const p = mezclar(poseAntes, poseAhora, alfa);
      o.tren.colocar(p.x, p.y, p.z);
      o.tren.puertas(p.puertas);
      camara.position.set(p.camara.x, p.camara.y, p.camara.z);
      camara.lookAt(p.mira.x, p.mira.y, p.mira.z);
      o.pantalla.blanco(p.negro);
      return p;
    },
    /** Acabar ya (en la carrera, si llega la salida de la siguiente etapa con la escena aún en marcha): sin bajar a nadie. */
    acabarYa() {
      if (estado !== 'viajando') return;
      estado = 'madrid';
      o.pantalla.mostrar(false);
      o.pantalla.blanco(0);
      aparcar('madrid');
    },
    /** Volver a jugar: el tren vuelve a esperar en Valencia. */
    reiniciar() {
      estado = 'valencia';
      o.pantalla.mostrar(false);
      o.pantalla.blanco(0);
      aparcar('valencia');
    },
    /** Empezar ya en Madrid (`?madrid=1`): el tren, parado allí. */
    yaEnMadrid() {
      estado = 'madrid';
      aparcar('madrid');
    },
  };
}

export type ViajeEnTren = ReturnType<typeof crearViajeEnTren>;
