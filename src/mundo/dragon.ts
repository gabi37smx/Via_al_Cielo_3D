/*
 * El DRAGÓN de China, su animal grande (decisión 151): largo y ondulante como
 * los de la Fiesta de los Faroles, rojo con la panza y la cresta doradas, los
 * cuernos de ciervo, la melena verde y los bigotes largos. Vuela sin alas,
 * nadando por el aire. La cabeza va donde diga `matriz`, y el cuerpo la sigue
 * por detrás, ondulando hacia arriba y hacia abajo (no hacia la cámara, para
 * no tapar al que sube). Solo dibuja. Hecho por código.
 */
import * as THREE from 'three';
import { barra, fundir, mate } from './formas.ts';

const ROJO = 0xc8281c;
const ORO = 0xf0b840;
const VERDE = 0x1f8a68;
const HUESO = 0xf0e4c4;

/** Cuántos trozos tiene el cuerpo y lo que mide cada uno (m). */
const TROZOS = 30;
const LARGO = 0.36;
/** De qué trozos salen las patas. */
const CON_PATAS = [5, 17] as const;

/** Lo gordo que es el cuerpo en el trozo `i` (m): el cuello fino, el medio gordo y la cola que se afina. */
const gordo = (i: number) => {
  const q = i / (TROZOS - 1);
  return 0.27 + 0.13 * Math.sin(Math.min(q * 2.4, 1) * (Math.PI / 2)) - 0.33 * Math.max((q - 0.45) / 0.55, 0) ** 1.3;
};

const de = (color: number, ...g: THREE.BufferGeometry[]) => g.map((x) => new THREE.Mesh(x, mate(color)));
const bola = (rx: number, ry: number, rz: number, x: number, y: number, z: number) => new THREE.SphereGeometry(1, 12, 9).scale(rx, ry, rz).translate(x, y, z);

export function crearDragon(matriz: THREE.Matrix4) {
  const grupo = new THREE.Group();
  grupo.name = 'dragon';
  const pinta = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, emissive: 0x3a0c06 });

  // La cabeza: mira a +z. El morro cuadrado, la boca abierta con sus colmillos, los ojos saltones, los cuernos, la melena y los bigotes.
  const cabeza = new THREE.Mesh(
    fundir([
      ...de(ROJO, bola(0.36, 0.32, 0.42, 0, 0.02, 0.1), bola(0.25, 0.15, 0.42, 0, 0.04, 0.55), bola(0.2, 0.08, 0.34, 0, -0.24, 0.42)),
      ...de(ORO, bola(0.1, 0.09, 0.1, -0.13, 0.14, 0.86), bola(0.1, 0.09, 0.1, 0.13, 0.14, 0.86), bola(0.13, 0.06, 0.2, -0.2, 0.27, 0.34), bola(0.13, 0.06, 0.2, 0.2, 0.27, 0.34)),
      ...de(0x6a1010, bola(0.17, 0.05, 0.3, 0, -0.12, 0.46)),
      ...de(0xffffff, bola(0.1, 0.1, 0.09, -0.2, 0.2, 0.4), bola(0.1, 0.1, 0.09, 0.2, 0.2, 0.4)),
      ...de(0x141014, bola(0.045, 0.05, 0.03, -0.21, 0.21, 0.485), bola(0.045, 0.05, 0.03, 0.21, 0.21, 0.485)),
      ...de(HUESO, ...[-1, 1].flatMap((s) => [new THREE.ConeGeometry(0.03, 0.16, 6).rotateX(Math.PI).translate(s * 0.16, -0.12, 0.78), new THREE.ConeGeometry(0.025, 0.11, 6).translate(s * 0.13, -0.13, 0.66), barra([s * 0.16, 0.26, 0.02], [s * 0.34, 0.72, -0.34], 0.045), barra([s * 0.34, 0.72, -0.34], [s * 0.3, 1.0, -0.62], 0.032), barra([s * 0.29, 0.58, -0.22], [s * 0.52, 0.8, -0.26], 0.03)])),
      ...de(VERDE, ...Array.from({ length: 13 }, (_, k) => {
        const a = -0.5 + (k / 12) * (Math.PI + 1);
        return new THREE.ConeGeometry(0.1, 0.62, 5).rotateX(-Math.PI / 2 - 0.25).translate(0, 0, -0.3).rotateZ(0).translate(Math.cos(a) * 0.33, Math.sin(a) * 0.3, -0.06);
      })),
      ...de(ORO, ...[-1, 1].flatMap((s) => [barra([s * 0.22, 0.06, 0.82], [s * 0.72, 0.2, 0.72], 0.022), barra([s * 0.72, 0.2, 0.72], [s * 1.08, -0.05, 0.28], 0.018), barra([s * 1.08, -0.05, 0.28], [s * 1.2, -0.42, -0.1], 0.012)]), ...[-0.07, 0, 0.07].map((x) => new THREE.ConeGeometry(0.035, 0.34, 5).rotateX(Math.PI - 0.3).translate(x, -0.42, 0.62))),
    ]).geometry,
    pinta,
  );
  // Un trozo del cuerpo, de 1 m de gordo y de largo (se escala): el lomo rojo, la panza dorada a anillos y la cresta.
  const trozo = fundir([
    ...de(ROJO, new THREE.CylinderGeometry(1, 1, 1.5, 12, 1).rotateX(Math.PI / 2)),
    ...de(ORO, new THREE.CylinderGeometry(1.03, 1.03, 0.9, 6, 1, true, -0.95, 1.9).rotateX(Math.PI / 2).translate(0, 0, 0), new THREE.TorusGeometry(1.01, 0.05, 5, 14).translate(0, 0, 0.5)),
    ...de(VERDE, new THREE.ConeGeometry(0.42, 0.95, 4).scale(0.35, 1, 1).rotateX(-0.45).translate(0, 1.25, -0.1)),
  ]).geometry;
  const cuerpo = new THREE.InstancedMesh(trozo, pinta, TROZOS);
  // Una pata con sus garras, hacia abajo y hacia fuera.
  const pata = fundir([
    ...de(ROJO, barra([0, 0, 0], [0.3, -0.34, -0.12], 0.1), barra([0.3, -0.34, -0.12], [0.34, -0.66, 0.16], 0.075)),
    ...de(ORO, bola(0.1, 0.07, 0.12, 0.34, -0.68, 0.2)),
    ...de(HUESO, ...[-0.08, 0, 0.08].map((x) => new THREE.ConeGeometry(0.028, 0.17, 5).rotateX(Math.PI / 2 + 0.5).translate(0.34 + x, -0.73, 0.35))),
  ]).geometry;
  const patas = new THREE.InstancedMesh(pata, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, emissive: 0x3a0c06, side: THREE.DoubleSide }), CON_PATAS.length * 2);
  // La cola acaba en llamas.
  const cola = new THREE.Mesh(fundir(de(ORO, ...[-0.5, -0.2, 0.15, 0.5].map((a, i) => new THREE.ConeGeometry(0.09, 0.8 - (i % 2) * 0.2, 5).rotateX(-Math.PI / 2 + a).translate(0, Math.sin(a) * 0.3, -0.35)))).geometry, pinta);
  for (const x of [cabeza, cola]) x.matrixAutoUpdate = false;
  for (const x of [cabeza, cuerpo, patas, cola]) {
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
  const vuelta = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const Z = new THREE.Vector3(0, 0, 1);

  return {
    grupo,
    actualizar(tiempo: number) {
      // La cabeza cabecea un poco.
      cabeza.matrix.multiplyMatrices(matriz, local.compose(pos.set(0, 0, 0), giro.setFromEuler(euler.set(Math.sin(tiempo * 2.6) * 0.12, Math.sin(tiempo * 1.7) * 0.1, 0)), tam.setScalar(1.15)));
      // El cuerpo la sigue: una ola que corre hacia la cola, cada vez más ancha.
      puntos.forEach((p, i) => {
        const crece = Math.min(i / 9, 1);
        p.set(Math.sin(tiempo * 2.1 - i * 0.3) * 0.28 * crece, Math.sin(tiempo * 3.2 - i * 0.42) * 0.72 * crece, -0.25 - i * LARGO * 0.86);
      });
      for (let i = 0; i < TROZOS; i++) {
        const [a, b] = [puntos[i]!, puntos[i + 1]!];
        giro.setFromUnitVectors(Z, tira.subVectors(a, b).normalize());
        const g = Math.max(gordo(i), 0.06);
        m.multiplyMatrices(matriz, local.compose(pos.addVectors(a, b).multiplyScalar(0.5), giro, tam.set(g, g, LARGO)));
        cuerpo.setMatrixAt(i, m);
        const par = (CON_PATAS as readonly number[]).indexOf(i);
        if (par >= 0)
          for (const s of [0, 1]) {
            // Una a cada lado (la otra, girada media vuelta y mirando también hacia delante), braceando.
            const brazada = Math.sin(tiempo * 3.2 + par * 2 + s * Math.PI) * 0.35;
            vuelta.setFromEuler(euler.set(brazada, 0, 0));
            m.multiplyMatrices(matriz, local.compose(pos.set(a.x + (s ? 1 : -1) * g * 0.7, a.y - g * 0.4, a.z), giro.clone().multiply(vuelta), tam.set(s ? 1 : -1, 1, 1)));
            patas.setMatrixAt(par * 2 + s, m);
          }
      }
      const fin = puntos[TROZOS]!;
      giro.setFromUnitVectors(Z, tira.subVectors(puntos[TROZOS - 1]!, fin).normalize());
      cola.matrix.multiplyMatrices(matriz, local.compose(fin, giro, tam.setScalar(1)));
      cuerpo.instanceMatrix.needsUpdate = patas.instanceMatrix.needsUpdate = true;
    },
  };
}
