/*
 * La COBRA REAL gigante de la India, su animal grande (decisión 152): el
 * cuerpo largo y anillado, verde oliva con la panza crema y dibujos dorados,
 * que sube ONDULANDO por la fachada por debajo de la cabeza; y la CAPUCHA, que
 * se abre antes de atacar, con sus dos ojos dibujados por detrás. La cabeza va
 * donde diga `matriz`; el cuerpo cuelga de ella pegado a la pared (el lado de
 * +z), para no tapar al que sube. Solo dibuja. Hecho por código.
 */
import * as THREE from 'three';
import { barra, fundir, mate } from './formas.ts';

const OLIVA = 0x5a6a26;
const OSCURO = 0x343c16;
const CREMA = 0xf0dca0;
const ORO = 0xe8b030;

/** Cuántos trozos tiene el cuerpo y lo que mide cada uno (m). */
const TROZOS = 34;
const LARGO = 0.36;
/** Lo gordo que es el trozo `i` (m): el cuello fino, el medio gordo y la cola que se afina. */
const gordo = (i: number) => {
  const q = i / (TROZOS - 1);
  return 0.24 + 0.17 * Math.sin(Math.min(q * 2.6, 1) * (Math.PI / 2)) - 0.38 * Math.max((q - 0.5) / 0.5, 0) ** 1.2;
};
const de = (color: number, ...g: THREE.BufferGeometry[]) => g.map((x) => new THREE.Mesh(x, mate(color)));
const bola = (rx: number, ry: number, rz: number, x: number, y: number, z: number) => new THREE.SphereGeometry(1, 12, 9).scale(rx, ry, rz).translate(x, y, z);

/** `estado.capucha`: lo abierta que está (0-1). */
export function crearCobra(matriz: THREE.Matrix4, estado: { capucha: number }) {
  const grupo = new THREE.Group();
  grupo.name = 'cobra';
  const pinta = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.1, emissive: 0x141a06, side: THREE.DoubleSide });
  // La cabeza (mira a +z): chata, con los ojos amarillos de pupila vertical, los colmillos y la lengua partida.
  const cabeza = new THREE.Mesh(
    fundir([
      ...de(OLIVA, bola(0.36, 0.23, 0.42, 0, 0.1, 0.12), bola(0.27, 0.16, 0.34, 0, 0.07, 0.44)),
      ...de(OSCURO, bola(0.2, 0.05, 0.36, 0, 0.27, 0.14)),
      ...de(CREMA, bola(0.25, 0.09, 0.4, 0, -0.17, 0.26)),
      ...de(0x8a1c28, bola(0.21, 0.07, 0.34, 0, -0.07, 0.36)),
      ...de(0xffd21e, bola(0.075, 0.075, 0.06, -0.25, 0.17, 0.42), bola(0.075, 0.075, 0.06, 0.25, 0.17, 0.42)),
      ...de(0x100c08, bola(0.02, 0.065, 0.03, -0.275, 0.17, 0.465), bola(0.02, 0.065, 0.03, 0.275, 0.17, 0.465)),
      ...de(OSCURO, ...[-1, 1].map((s) => barra([s * 0.12, 0.27, 0.48], [s * 0.34, 0.25, 0.36], 0.035))),
      ...de(0xfff8e8, ...[-1, 1].map((s) => new THREE.ConeGeometry(0.035, 0.24, 6).rotateX(Math.PI).translate(s * 0.14, -0.13, 0.62))),
      ...de(0xe0243a, barra([0, -0.08, 0.6], [0, -0.12, 0.98], 0.018), barra([0, -0.12, 0.98], [0.07, -0.08, 1.12], 0.013), barra([0, -0.12, 0.98], [-0.07, -0.08, 1.12], 0.013)),
    ]).geometry,
    pinta,
  );
  // La capucha: una hoja ancha y abombada por detrás del cuello, con la panza clara a rayas y los dos ojos pintados en el lomo.
  const capucha = new THREE.Mesh(
    fundir([
      ...de(OLIVA, bola(0.82, 0.78, 0.13, 0, -0.55, -0.18)),
      ...de(CREMA, bola(0.66, 0.68, 0.1, 0, -0.55, -0.11)),
      ...de(OSCURO, ...[-0.1, -0.35, -0.6, -0.85, -1.05].map((y) => bola(0.4, 0.035, 0.05, 0, y, -0.03))),
      ...de(ORO, ...[-1, 1].map((s) => new THREE.TorusGeometry(0.17, 0.05, 6, 16).translate(s * 0.34, -0.42, -0.31))),
      ...de(0x100c08, ...[-1, 1].map((s) => bola(0.11, 0.11, 0.03, s * 0.34, -0.42, -0.31))),
    ]).geometry,
    pinta,
  );
  // Un trozo del cuerpo, de 1 m de gordo y de largo (se escala): el lomo oliva, la panza crema a anillos y un galón dorado.
  const trozo = fundir([
    ...de(OLIVA, new THREE.CylinderGeometry(1, 1, 1.5, 12, 1).rotateX(Math.PI / 2)),
    ...de(CREMA, new THREE.CylinderGeometry(1.03, 1.03, 1, 6, 1, true, -0.8, 1.6).rotateX(Math.PI / 2)),
    ...de(OSCURO, new THREE.TorusGeometry(1.01, 0.06, 5, 14).translate(0, 0, 0.45)),
    ...de(ORO, new THREE.ConeGeometry(0.34, 0.5, 4).rotateX(-Math.PI / 2).scale(1, 0.4, 1).translate(0, 0.96, 0)),
  ]).geometry;
  const cuerpo = new THREE.InstancedMesh(trozo, pinta, TROZOS);
  for (const x of [cabeza, capucha]) x.matrixAutoUpdate = false;
  for (const x of [cabeza, capucha, cuerpo]) {
    x.castShadow = true;
    x.frustumCulled = false; // va donde diga `matriz`
    grupo.add(x);
  }

  const puntos = Array.from({ length: TROZOS + 1 }, () => new THREE.Vector3());
  const local = new THREE.Matrix4();
  const m = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const tam = new THREE.Vector3();
  const tira = new THREE.Vector3();
  const giro = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const Z = new THREE.Vector3(0, 0, 1);
  const nuca = new THREE.Vector3();
  const talla = new THREE.Vector3();

  return {
    grupo,
    actualizar(tiempo: number) {
      const abre = 0.22 + 0.78 * estado.capucha;
      cabeza.matrix.multiplyMatrices(matriz, local.compose(pos.set(Math.sin(tiempo * 1.9) * 0.12, 0, 0), giro.setFromEuler(euler.set(Math.sin(tiempo * 2.4) * 0.08, Math.sin(tiempo * 1.9) * 0.12, 0)), tam.setScalar(1.1)));
      // La capucha, medio vuelta hacia fuera (−z): de lado no se vería abierta. La cabeza sigue mirando a quien persigue.
      tira.setFromMatrixColumn(matriz, 2).normalize();
      giro.setFromEuler(euler.set(-0.1, Math.atan2(tira.x * 0.6, tira.z * 0.35 - 0.8), 0));
      m.compose(pos.setFromMatrixPosition(cabeza.matrix), giro, tam.setFromMatrixScale(cabeza.matrix));
      capucha.matrix.multiplyMatrices(m, local.makeScale(abre * (1 + Math.sin(tiempo * 5) * 0.03), 0.8 + 0.2 * abre, 1));
      // El cuerpo, en el mundo: baja del cuello pegado a la fachada (+z), con una ola que corre hacia abajo.
      nuca.set(0, -0.2, -0.12).applyMatrix4(cabeza.matrix);
      const e = talla.setFromMatrixScale(matriz).x;
      puntos.forEach((p, i) => {
        const crece = Math.min(i / 7, 1);
        p.set(nuca.x + Math.sin(tiempo * 4.2 - i * 0.42) * 0.55 * crece * e, nuca.y - i * LARGO * 0.78 * e, nuca.z + (0.25 * crece + Math.cos(tiempo * 4.2 - i * 0.42) * 0.12 * crece) * e);
      });
      for (let i = 0; i < TROZOS; i++) {
        const [a, b] = [puntos[i]!, puntos[i + 1]!];
        giro.setFromUnitVectors(Z, tira.subVectors(a, b).normalize());
        const g = Math.max(gordo(i), 0.05) * e;
        cuerpo.setMatrixAt(i, m.compose(pos.addVectors(a, b).multiplyScalar(0.5), giro, tam.set(g, g, LARGO * e)));
      }
      cuerpo.instanceMatrix.needsUpdate = true;
    },
  };
}
