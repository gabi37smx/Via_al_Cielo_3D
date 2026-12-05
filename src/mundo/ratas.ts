/*
 * Las RATAS de Nueva York que se ven (decisión 073): gris pardo, el cuerpo
 * alargado, el hocico afilado con la nariz rosa, las orejas redondas y la
 * cola larga y fina. Corren dando saltitos (el cuerpo sube y baja) y la cola
 * se menea. Sobre sus CUATRO PATAS cortas, al TROTE (Gabi, 4-dic: «revisar
 * que las ratas no tienen patas, como les pasaba a los gatos de Roma»): se
 * mueven a la vez las de una diagonal y luego las de la otra, más deprisa
 * cuanto más corren. Todas con instancias: 6 llamadas de dibujo. Dónde está
 * cada una sale de reglas/ratas.ts; esto solo dibuja.
 */
import * as THREE from 'three';
import { conDesvio, type Desvios } from '../reglas/acecho.ts';
import { posicionRata, type Rata } from '../reglas/ratas.ts';

/** Lo largo de una pata (m, antes de agrandar la rata): cortas, el cuerpo va cerca del suelo. */
const PATA = 0.1;
/** Lo que se levanta el cuerpo para que quepan las patas (m, antes de agrandar). */
const LEVANTA = 0.05;
/** Dónde va cada pata (debajo del cuerpo): [x, z, desfase]. Al trote: delante izquierda con detrás derecha. */
const PATAS: readonly (readonly [number, number, number])[] = [
  [-0.07, 0.13, 0], // delante izquierda
  [0.07, 0.13, Math.PI], // delante derecha
  [-0.07, -0.13, Math.PI], // detrás izquierda
  [0.07, -0.13, 0], // detrás derecha
];

export function crearRatas(ratas: Rata[]) {
  const n = ratas.length;
  const pelo = new THREE.MeshStandardMaterial({ color: 0x5e5248, roughness: 0.9 });
  const rosa = new THREE.MeshStandardMaterial({ color: 0xd99a9a, roughness: 0.6, side: THREE.DoubleSide });
  const cuerpos = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 10, 8), pelo, n);
  const cabezas = new THREE.InstancedMesh(new THREE.ConeGeometry(0.09, 0.22, 8).rotateX(Math.PI / 2), pelo, n);
  const narices = new THREE.InstancedMesh(new THREE.SphereGeometry(0.025, 6, 4), rosa, n);
  const orejas = new THREE.InstancedMesh(new THREE.CircleGeometry(0.05, 10), rosa, n * 2);
  // La cola: un cono muy fino y largo, hacia atrás.
  const colas = new THREE.InstancedMesh(new THREE.ConeGeometry(0.018, 0.4, 5).rotateX(-Math.PI / 2).translate(0, 0, -0.2), rosa, n);
  // Las patas: cuelgan de la cadera (el giro es arriba), y las manitas rosas al final.
  const patas = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.016, 0.02, PATA, 5).translate(0, -PATA / 2, 0), pelo, n * 4);
  const partes = [cuerpos, cabezas, narices, orejas, colas, patas];
  for (const m of partes) {
    m.frustumCulled = false; // se mueven: la caja calculada al crearlas no sirve
    m.castShadow = true;
  }
  const grupo = new THREE.Group();
  grupo.name = 'ratas';
  grupo.add(...partes);

  const base = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const giro = new THREE.Quaternion();
  const ejeY = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  // Algo más grandes que una de verdad, para que se vean venir desde la cámara.
  const tamano = new THREE.Vector3(1.6, 1.6, 1.6);
  const cuerpoForma = new THREE.Matrix4().makeScale(0.85, 0.7, 1.5).setPosition(0, 0.13 + LEVANTA, 0);
  const cabeza = new THREE.Matrix4().makeTranslation(0, 0.14 + LEVANTA, 0.3);
  const nariz = new THREE.Matrix4().makeTranslation(0, 0.14 + LEVANTA, 0.41);
  const orejaI = new THREE.Matrix4().makeTranslation(-0.06, 0.24 + LEVANTA, 0.24);
  const orejaD = new THREE.Matrix4().makeTranslation(0.06, 0.24 + LEVANTA, 0.24);
  const cola = new THREE.Matrix4();
  const pata = new THREE.Matrix4();

  return {
    grupo,
    /** `desvios`: los del acecho del jugador (decisión 112), si alguno ha salido de su recta a por él. */
    actualizar(tiempo: number, desvios?: Desvios) {
      ratas.forEach((r, i) => {
        const p = conDesvio(posicionRata(r, tiempo), desvios?.get(r.id));
        giro.setFromAxisAngle(ejeY, p.rumbo);
        // Saltitos al correr.
        const salto = Math.abs(Math.sin(tiempo * 16 + r.fase * 30)) * 0.05;
        base.compose(pos.set(p.x, p.y + salto, p.z), giro, tamano);
        cuerpos.setMatrixAt(i, tmp.multiplyMatrices(base, cuerpoForma));
        cabezas.setMatrixAt(i, tmp.multiplyMatrices(base, cabeza));
        narices.setMatrixAt(i, tmp.multiplyMatrices(base, nariz));
        orejas.setMatrixAt(i * 2, tmp.multiplyMatrices(base, orejaI));
        orejas.setMatrixAt(i * 2 + 1, tmp.multiplyMatrices(base, orejaD));
        // La cola sale de atrás, cerca del suelo, y se menea de lado a lado.
        cola.makeRotationY(Math.sin(tiempo * 9 + r.fase * 11) * 0.5).setPosition(0, 0.08 + LEVANTA, -0.2);
        colas.setMatrixAt(i, tmp.multiplyMatrices(base, cola));
        // Las patas, al trote: adelante y atrás (unas 4 zancadas por segundo a 5 m/s). Desde el suelo, no desde el cuerpo que salta.
        const paso = tiempo * r.rapidez * 5 + r.fase * 30;
        PATAS.forEach(([x, z, desfase], k) => {
          pata.makeRotationX(Math.sin(paso + desfase) * 0.6).setPosition(x, PATA + 0.005, z);
          patas.setMatrixAt(i * 4 + k, tmp.multiplyMatrices(base, pata));
        });
      });
      for (const m of partes) m.instanceMatrix.needsUpdate = true;
    },
  };
}
