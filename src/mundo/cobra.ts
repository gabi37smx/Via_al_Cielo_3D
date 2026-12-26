/*
 * La COBRA REAL gigante de la India, su animal grande (decisión 152): verde
 * oliva con anillos dorados y la panza crema, que sube ONDULANDO por la
 * fachada. Es de UNA PIEZA: un tubo cuyo cuello se aplana y se ensancha en la
 * CAPUCHA (la abre antes de atacar), así que se ve bien desde cualquier lado.
 * El cuello y la cabeza miran a medio camino entre quien persigue y fuera de la
 * pared; el cuerpo cuelga pegado a ella (+z), para no tapar al que sube. Solo
 * dibuja. Hecho por código.
 */
import * as THREE from 'three';
import { barra, fundir, mate } from './formas.ts';

const OLIVA = 0x5a6a26;
const OSCURO = 0x343c16;
const CREMA = 0xf0dca0;
const ORO = 0xe8b030;

/** El tubo: cuántos anillos, cuántos lados y lo que mide (m, sin escalar). */
const ANILLOS = 90;
const LADOS = 18;
const LARGO = 10;
/** Hasta dónde baja la capucha desde la nuca (m). */
const CAPUCHA = 1.9;
const suave = (q: number) => {
  const c = Math.min(Math.max(q, 0), 1);
  return c * c * (3 - 2 * c);
};
/** Lo gordo que es a `s` metros de la nuca: el cuello fino, el medio gordo y la cola que se afina. */
const gordo = (s: number) => (0.2 + 0.2 * suave((s - 0.8) / 3)) * (1 - 0.93 * Math.max((s / LARGO - 0.45) / 0.55, 0) ** 1.3);
/** La forma de la capucha (0-1): se abre deprisa bajo la cabeza y se cierra despacio hacia el cuerpo. */
const ala = (s: number) => (s < CAPUCHA ? Math.sin(Math.PI * (s / CAPUCHA) ** 0.72) ** 1.15 : 0);
const de = (color: number, ...g: THREE.BufferGeometry[]) => g.map((x) => new THREE.Mesh(x, mate(color)));
const bola = (rx: number, ry: number, rz: number, x: number, y: number, z: number) => new THREE.SphereGeometry(1, 14, 10).scale(rx, ry, rz).translate(x, y, z);

/** La piel del tubo: la panza clara con rayas y el lomo oliva con anillos dorados. */
function crearPiel(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const n = (ANILLOS + 1) * LADOS;
  const color = new Float32Array(n * 3);
  const c = new THREE.Color();
  const indices: number[] = [];
  for (let i = 0; i <= ANILLOS; i++) {
    const s = (i / ANILLOS) * LARGO;
    for (let k = 0; k < LADOS; k++) {
      const a = (k / LADOS) * Math.PI * 2; // 0 = a un lado; π/2 = la panza
      const panza = Math.sin(a);
      if (panza > 0.3) c.setHex(s < 3 && i % 3 === 0 ? 0xc8a868 : CREMA);
      else c.setHex(i > 3 && i % 6 === 0 ? ORO : i % 6 === 3 ? 0x4c5a20 : OLIVA);
      color.set([c.r, c.g, c.b], (i * LADOS + k) * 3);
      if (i === ANILLOS) continue;
      const [p, q] = [i * LADOS + k, i * LADOS + ((k + 1) % LADOS)];
      indices.push(p, q, p + LADOS, q, q + LADOS, p + LADOS);
    }
  }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  g.setIndex(indices);
  return g;
}

/** `estado.capucha`: lo abierta que está (0-1). */
export function crearCobra(matriz: THREE.Matrix4, estado: { capucha: number }) {
  const grupo = new THREE.Group();
  grupo.name = 'cobra';
  const pinta = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.05, emissive: 0x141a06, side: THREE.DoubleSide });
  // La cabeza (mira a +z): chata, con los ojos amarillos de pupila vertical, los colmillos y la lengua partida.
  const cabeza = new THREE.Mesh(
    fundir([
      ...de(OLIVA, bola(0.33, 0.21, 0.42, 0, 0.08, 0.1), bola(0.25, 0.15, 0.36, 0, 0.06, 0.42)),
      ...de(CREMA, bola(0.24, 0.09, 0.42, 0, -0.15, 0.22)),
      ...de(0x8a1c28, bola(0.2, 0.07, 0.34, 0, -0.06, 0.34)),
      ...de(0xffd21e, bola(0.07, 0.07, 0.07, -0.22, 0.14, 0.4), bola(0.07, 0.07, 0.07, 0.22, 0.14, 0.4)),
      ...de(0x100c08, bola(0.03, 0.06, 0.03, -0.27, 0.14, 0.44), bola(0.03, 0.06, 0.03, 0.27, 0.14, 0.44)),
      ...de(OSCURO, ...[-1, 1].map((s) => barra([s * 0.12, 0.215, 0.56], [s * 0.3, 0.215, 0.32], 0.03))),
      ...de(0xfff8e8, ...[-1, 1].map((s) => new THREE.ConeGeometry(0.03, 0.2, 6).rotateX(Math.PI).translate(s * 0.13, -0.11, 0.6))),
      ...de(0xe0243a, barra([0, -0.07, 0.6], [0, -0.1, 0.95], 0.016), barra([0, -0.1, 0.95], [0.07, -0.07, 1.08], 0.012), barra([0, -0.1, 0.95], [-0.07, -0.07, 1.08], 0.012)),
    ]).geometry,
    pinta,
  );
  cabeza.matrixAutoUpdate = false;
  const piel = crearPiel();
  const cuerpo = new THREE.Mesh(piel, pinta);
  for (const x of [cabeza, cuerpo]) {
    x.castShadow = true;
    x.frustumCulled = false; // va donde diga `matriz`
    grupo.add(x);
  }

  const puntos = Array.from({ length: ANILLOS + 1 }, () => new THREE.Vector3());
  const pos = new THREE.Vector3();
  const tam = new THREE.Vector3();
  const giro = new THREE.Quaternion();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const presa = new THREE.Vector3();
  const eje = new THREE.Vector3();
  const frente = new THREE.Vector3();
  const lado = new THREE.Vector3();
  const v = new THREE.Vector3();

  return {
    grupo,
    actualizar(tiempo: number) {
      const e = tam.setFromMatrixScale(matriz).x;
      const abre = 0.12 + 0.88 * estado.capucha;
      // Hacia dónde mira: el cuello, medio vuelto hacia fuera (se ve la capucha); la cabeza, un poco más hacia quien persigue.
      presa.setFromMatrixColumn(matriz, 2).normalize();
      const cuello = Math.atan2(presa.x * 0.8, presa.z * 0.3 - 0.7);
      const mira = Math.atan2(presa.x, presa.z * 0.4 - 0.45);
      const vaiven = Math.sin(tiempo * 1.9) * 0.12;
      pos.setFromMatrixPosition(matriz);
      pos.x += vaiven * e;
      giro.setFromEuler(euler.set(0.12 + Math.sin(tiempo * 2.4) * 0.07, mira + vaiven, 0));
      cabeza.matrix.compose(pos, giro, tam.setScalar(e * 1.15));
      // El espinazo: de la nuca baja echándose atrás (una S) y, ya en la fachada (+z), con una ola que corre hacia abajo.
      const [cx, cz] = [Math.sin(cuello), Math.cos(cuello)];
      puntos.forEach((p, i) => {
        const s = (i / ANILLOS) * LARGO;
        const crece = suave((s - 0.9) / 2.6);
        const atras = -0.12 - 0.3 * Math.sin(Math.min(s / 2.6, 1) * Math.PI);
        p.set(
          pos.x + (cx * atras + Math.sin(tiempo * 4.2 - s * 1.35) * 0.6 * crece) * e,
          pos.y + (0.02 - s * 0.9) * e,
          pos.z + (cz * atras * (1 - crece) + (0.3 + Math.cos(tiempo * 4.2 - s * 1.35) * 0.1) * crece) * e,
        );
      });
      const sitio = piel.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i <= ANILLOS; i++) {
        const s = (i / ANILLOS) * LARGO;
        eje.subVectors(puntos[Math.max(i - 1, 0)]!, puntos[Math.min(i + 1, ANILLOS)]!).normalize();
        // La panza: arriba, hacia donde mira el cuello; abajo, contra la pared. Por el camino, el cuerpo se tuerce.
        const tuerce = suave((s - CAPUCHA) / 2.4);
        const vuelta = Math.atan2(Math.sin(-cuello), Math.cos(-cuello)); // de `cuello` a la pared (0), por el lado corto
        frente.set(Math.sin(cuello + vuelta * tuerce), 0, Math.cos(cuello + vuelta * tuerce));
        lado.crossVectors(eje, frente).normalize();
        frente.crossVectors(lado, eje);
        const h = ala(s) * abre;
        const g = gordo(s) * e;
        const [ancho, fondo] = [g + 0.72 * h * e, g * (1 - 0.45 * h)];
        for (let k = 0; k < LADOS; k++) {
          const a = (k / LADOS) * Math.PI * 2;
          const c = Math.cos(a);
          // Las puntas de la capucha, un poco hacia delante: abombada como una cuchara.
          v.copy(puntos[i]!).addScaledVector(lado, c * ancho).addScaledVector(frente, Math.sin(a) * fondo + c * c * h * 0.16 * e);
          sitio.setXYZ(i * LADOS + k, v.x, v.y, v.z);
        }
      }
      sitio.needsUpdate = true;
      piel.computeVertexNormals();
    },
  };
}
