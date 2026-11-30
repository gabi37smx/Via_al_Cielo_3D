/*
 * Las RATAS de Nueva York que se ven (decisión 073): gris pardo, el cuerpo
 * alargado, el hocico afilado con la nariz rosa, las orejas redondas y la
 * cola larga y fina. Corren dando saltitos (el cuerpo sube y baja) y la cola
 * se menea. Todas con instancias: 5 llamadas de dibujo. Dónde está cada una
 * sale de reglas/ratas.ts; esto solo dibuja.
 */
import * as THREE from 'three';
import { posicionRata, type Rata } from '../reglas/ratas.ts';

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
  const partes = [cuerpos, cabezas, narices, orejas, colas];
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
  const cuerpoForma = new THREE.Matrix4().makeScale(0.85, 0.7, 1.5).setPosition(0, 0.13, 0);
  const cabeza = new THREE.Matrix4().makeTranslation(0, 0.14, 0.3);
  const nariz = new THREE.Matrix4().makeTranslation(0, 0.14, 0.41);
  const orejaI = new THREE.Matrix4().makeTranslation(-0.06, 0.24, 0.24);
  const orejaD = new THREE.Matrix4().makeTranslation(0.06, 0.24, 0.24);
  const cola = new THREE.Matrix4();

  return {
    grupo,
    actualizar(tiempo: number) {
      ratas.forEach((r, i) => {
        const p = posicionRata(r, tiempo);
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
        cola.makeRotationY(Math.sin(tiempo * 9 + r.fase * 11) * 0.5).setPosition(0, 0.08, -0.2);
        colas.setMatrixAt(i, tmp.multiplyMatrices(base, cola));
      });
      for (const m of partes) m.instanceMatrix.needsUpdate = true;
    },
  };
}
