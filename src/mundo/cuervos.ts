/*
 * Los CUERVOS de The Shard que se ven (decisión 065): pájaros negros con
 * brillo azulado, el pico gris oscuro y fuerte, la cola en abanico y las
 * alas largas, que aletean despacio y se RECOGEN al lanzarse en picado (y
 * el cuerpo se inclina hacia abajo). Todos con instancias: 5 llamadas de
 * dibujo. Dónde está cada uno sale de reglas/cuervos.ts; esto solo dibuja.
 */
import * as THREE from 'three';
import { posicionCuervo, type Cuervo } from '../reglas/cuervos.ts';

/** Un ala: un abanico plano y largo (en el plano x-z), desde el hombro hacia fuera, con las plumas de la punta abiertas. */
function geometriaAla(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  // prettier-ignore
  g.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, 0.14, 0.42, 0, 0.12, 0.4, 0, -0.16,
    0, 0, 0.14, 0.4, 0, -0.16, 0, 0, -0.14,
    0.42, 0, 0.12, 0.78, 0, 0.02, 0.62, 0, -0.18,
    0.42, 0, 0.12, 0.62, 0, -0.18, 0.4, 0, -0.16,
  ], 3));
  g.computeVertexNormals();
  return g;
}

export function crearCuervos(cuervos: Cuervo[]) {
  const n = cuervos.length;
  const negro = new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: 0.45, metalness: 0.25, emissive: 0x05070c, side: THREE.DoubleSide });
  const pico = new THREE.MeshStandardMaterial({ color: 0x3a3c40, roughness: 0.5 });
  const cuerpos = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 10, 8), negro, n);
  const cabezas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 8, 6), negro, n);
  const picos = new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 0.2, 6).rotateX(Math.PI / 2), pico, n);
  const colas = new THREE.InstancedMesh(new THREE.ConeGeometry(0.14, 0.36, 4).scale(1, 1, 0.3).rotateX(-Math.PI / 2), negro, n);
  const alas = new THREE.InstancedMesh(geometriaAla(), negro, n * 2);
  const partes = [cuerpos, cabezas, picos, colas, alas];
  for (const m of partes) {
    m.frustumCulled = false; // se mueven: la caja calculada al crearlos no sirve
    m.castShadow = true;
  }
  const grupo = new THREE.Group();
  grupo.name = 'cuervos';
  grupo.add(...partes);

  const base = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const giro = new THREE.Quaternion();
  const cabeceo = new THREE.Quaternion();
  const ejeY = new THREE.Vector3(0, 1, 0);
  const ejeX = new THREE.Vector3(1, 0, 0);
  const pos = new THREE.Vector3();
  // Más grandes que uno de verdad: a 8 m de la cámara se ven venir.
  const tamano = new THREE.Vector3(1.8, 1.8, 1.8);
  const espejo = new THREE.Matrix4().makeScale(-1, 1, 1);
  const cuerpoForma = new THREE.Matrix4().makeScale(0.9, 0.85, 1.6);
  const cabeza = new THREE.Matrix4().makeTranslation(0, 0.1, 0.32);
  const morro = new THREE.Matrix4().makeTranslation(0, 0.08, 0.5);
  const cola = new THREE.Matrix4().makeTranslation(0, 0.02, -0.42);

  return {
    grupo,
    actualizar(tiempo: number) {
      cuervos.forEach((c, i) => {
        const p = posicionCuervo(c, tiempo);
        // Mira hacia donde vuela (de lado) y, en el picado, con el pico hacia abajo (luego remonta).
        giro.setFromAxisAngle(ejeY, p.sentido > 0 ? Math.PI / 2 : -Math.PI / 2);
        const s = Math.sin(tiempo * 0.9 + c.fase * 7);
        cabeceo.setFromAxisAngle(ejeX, 0.55 * p.picado * (s > 0 ? 1 : 0.6));
        giro.multiply(cabeceo);
        base.compose(pos.set(p.x, p.y, p.z), giro, tamano);
        cuerpos.setMatrixAt(i, tmp.multiplyMatrices(base, cuerpoForma));
        cabezas.setMatrixAt(i, tmp.multiplyMatrices(base, cabeza));
        picos.setMatrixAt(i, tmp.multiplyMatrices(base, morro));
        colas.setMatrixAt(i, tmp.multiplyMatrices(base, cola));
        // Aletea despacio, a golpes largos; en el picado, las alas recogidas hacia atrás.
        const aleteo = (1 - p.picado) * (0.15 + Math.sin(tiempo * 7 + c.fase * 20) * 0.55) + p.picado * 0.35;
        local.makeRotationZ(aleteo).multiply(tmp.makeRotationY(-0.9 * p.picado)).setPosition(0.12, 0.05, 0);
        alas.setMatrixAt(i * 2, tmp.multiplyMatrices(base, local));
        alas.setMatrixAt(i * 2 + 1, tmp.multiplyMatrices(base, espejo).multiply(local));
      });
      for (const m of partes) m.instanceMatrix.needsUpdate = true;
    },
  };
}
