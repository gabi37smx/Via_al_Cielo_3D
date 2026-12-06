/*
 * LAS ONDAS DEL AULLIDO (decisión 118). Gabi: «que el aullido se vea como en
 * un estanque cuando tiras una piedra: un círculo pequeño que se replica y,
 * al mismo tiempo, se van haciendo grandes». Al aullar, salen del lobo varios
 * círculos de aire, uno tras otro: nacen pequeños, se abren hasta donde llega
 * el aullido (los 9 m a los que huyen las aves) y se desvanecen. Van planos,
 * como en el agua, a la altura de la cabeza del lobo, y algo azulados y
 * transparentes, como el aire que se ve en la montaña.
 */
import * as THREE from 'three';
import { ESPANTO } from '../reglas/espanto.ts';

export const ONDAS = {
  /** Cuántos círculos por aullido… */
  cuantas: 5,
  /** …cada cuánto sale uno (s)… */
  cada: 0.22,
  /** …y lo que tarda cada uno en abrirse del todo (s). */
  dura: 1.4,
  /** Lo que mide al nacer y al acabar (m). */
  desde: 0.3,
  hasta: ESPANTO.radio,
  /** Lo ancha que es la raya del círculo (m). */
  grosor: 0.12,
} as const;

/** Cómo va una onda a los `t` s de nacer: su radio y lo que se ve (0-1), o null si aún no ha salido o ya se ha ido. */
export function estadoOnda(t: number): { radio: number; opacidad: number } | null {
  if (t < 0 || t >= ONDAS.dura) return null;
  const p = t / ONDAS.dura;
  // Sale deprisa y se frena al abrirse (como en el agua); se ve al nacer y se apaga al llegar.
  const abre = 1 - (1 - p) ** 2.2;
  return { radio: ONDAS.desde + (ONDAS.hasta - ONDAS.desde) * abre, opacidad: Math.min(p / 0.08, 1) * (1 - p) ** 1.3 };
}

export interface OndasAullido {
  grupo: THREE.Group;
  /** Un aullido en (x, y, z): salen las ondas. */
  soltar(x: number, y: number, z: number): void;
  actualizar(dt: number): void;
}

export function crearOndasAullido(): OndasAullido {
  const grupo = new THREE.Group();
  grupo.name = 'ondas-aullido';
  const material = new THREE.MeshBasicMaterial({ color: 0xd8ecff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  // Un círculo de radio 1: se escala al que toque (la raya se rehace al cambiar de tamaño, para que no engorde).
  const anillos: { malla: THREE.Mesh; t: number; material: THREE.MeshBasicMaterial }[] = [];
  const geometrias = new Map<number, THREE.RingGeometry>();
  /** La geometría para un radio (redondeado a 10 cm): la raya siempre igual de ancha. */
  const geometria = (radio: number) => {
    const clave = Math.round(radio * 10);
    let g = geometrias.get(clave);
    if (!g) {
      const r = Math.max(clave / 10, ONDAS.grosor);
      g = new THREE.RingGeometry(Math.max(r - ONDAS.grosor, 0.01), r, Math.max(24, Math.round(r * 10)), 1).rotateX(-Math.PI / 2);
      geometrias.set(clave, g);
    }
    return g;
  };
  return {
    grupo,
    soltar(x, y, z) {
      for (let i = 0; i < ONDAS.cuantas; i++) {
        let a = anillos.find((n) => n.t >= ONDAS.dura);
        if (!a) {
          const m = material.clone();
          a = { malla: new THREE.Mesh(geometria(ONDAS.desde), m), t: ONDAS.dura, material: m };
          a.malla.renderOrder = 5;
          anillos.push(a);
          grupo.add(a.malla);
        }
        a.malla.position.set(x, y, z);
        a.t = -i * ONDAS.cada;
        a.malla.visible = false;
      }
    },
    actualizar(dt) {
      for (const a of anillos) {
        if (a.t >= ONDAS.dura) continue;
        a.t += dt;
        const e = estadoOnda(a.t);
        a.malla.visible = e !== null;
        if (!e) continue;
        a.malla.geometry = geometria(e.radio);
        a.material.opacity = 0.75 * e.opacidad;
      }
    },
  };
}
