/*
 * Los GALLOS VOLADORES de la Torre Eiffel que se ven (decisión 059): un
 * gallo de plumas rojizas, con la cresta roja, el pico amarillo, la cola de
 * plumas oscuras y las alas que aletean deprisa. Todos con instancias: 6
 * llamadas de dibujo. Dónde está cada uno sale de reglas/gallos.ts
 * (coordenadas del mundo); esto solo dibuja.
 */
import * as THREE from 'three';
import { posicionGallo, type Gallo } from '../reglas/gallos.ts';
import { claveAve, desvioHuida, rumboHuida, type Espantadas } from '../reglas/espanto.ts';

/** Un ala: un abanico plano (en el plano x-z), desde el hombro hacia fuera. */
function geometriaAla(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.15, 0.55, 0, 0.05, 0.45, 0, -0.2, 0, 0, 0.15, 0.45, 0, -0.2, 0, 0, -0.18], 3));
  g.computeVertexNormals();
  return g;
}

export function crearGallos(gallos: Gallo[]) {
  const n = gallos.length;
  const plumas = new THREE.MeshStandardMaterial({ color: 0xb5501f, roughness: 0.85, side: THREE.DoubleSide });
  const oscuras = new THREE.MeshStandardMaterial({ color: 0x1f3a2a, roughness: 0.7, side: THREE.DoubleSide });
  const rojo = new THREE.MeshStandardMaterial({ color: 0xd61f1f, roughness: 0.6 });
  const amarillo = new THREE.MeshStandardMaterial({ color: 0xf2b21b, roughness: 0.6 });
  const cuerpos = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 10, 8), plumas, n);
  const cabezas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 8, 6), plumas, n);
  const crestas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, 0.12, 0.16), rojo, n);
  const picos = new THREE.InstancedMesh(new THREE.ConeGeometry(0.04, 0.12, 6).rotateX(Math.PI / 2), amarillo, n);
  const colas = new THREE.InstancedMesh(new THREE.ConeGeometry(0.16, 0.42, 5).rotateX(-Math.PI / 3), oscuras, n);
  const alas = new THREE.InstancedMesh(geometriaAla(), plumas, n * 2);
  const partes = [cuerpos, cabezas, crestas, picos, colas, alas];
  for (const m of partes) {
    m.frustumCulled = false; // se mueven: la caja calculada al crearlos no sirve
    m.castShadow = true;
  }
  const grupo = new THREE.Group();
  grupo.name = 'gallos';
  grupo.add(...partes);

  const base = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const giro = new THREE.Quaternion();
  const ejeY = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  // Algo más grandes que uno de verdad: a 8 m de la cámara se ven venir.
  const tamano = new THREE.Vector3(1.6, 1.6, 1.6);
  const espejo = new THREE.Matrix4().makeScale(-1, 1, 1);
  const cuerpoForma = new THREE.Matrix4().makeScale(1, 1.05, 1.35);
  const cabeza = new THREE.Matrix4().makeTranslation(0, 0.22, 0.24);
  const cresta = new THREE.Matrix4().makeTranslation(0, 0.36, 0.24);
  const pico = new THREE.Matrix4().makeTranslation(0, 0.2, 0.39);
  const cola = new THREE.Matrix4().makeTranslation(0, 0.18, -0.32);

  return {
    grupo,
    /** `espantadas`: los que huyen del lobo (decisión 118). */
    actualizar(tiempo: number, espantadas?: Espantadas) {
      gallos.forEach((g, i) => {
        const p = { ...posicionGallo(g, tiempo) };
        const clave = claveAve('gallo', i);
        const huye = desvioHuida(espantadas, clave, tiempo);
        if (huye) {
          p.x += huye.x;
          p.y += huye.y;
          p.z += huye.z;
        }
        // Mira hacia donde vuela (de lado: +x o −x; huyendo, hacia donde huye).
        giro.setFromAxisAngle(ejeY, rumboHuida(espantadas, clave, tiempo) ?? (p.sentido > 0 ? Math.PI / 2 : -Math.PI / 2));
        base.compose(pos.set(p.x, p.y, p.z), giro, tamano);
        cuerpos.setMatrixAt(i, tmp.multiplyMatrices(base, cuerpoForma));
        cabezas.setMatrixAt(i, tmp.multiplyMatrices(base, cabeza));
        crestas.setMatrixAt(i, tmp.multiplyMatrices(base, cresta));
        picos.setMatrixAt(i, tmp.multiplyMatrices(base, pico));
        colas.setMatrixAt(i, tmp.multiplyMatrices(base, cola));
        // Un gallo no planea: aletea deprisa, a golpes.
        const aleteo = 0.2 + Math.sin(tiempo * 16 + g.fase * 20) * 0.7;
        local.makeRotationZ(aleteo).setPosition(0.16, 0.05, 0);
        alas.setMatrixAt(i * 2, tmp.multiplyMatrices(base, local));
        alas.setMatrixAt(i * 2 + 1, tmp.multiplyMatrices(base, espejo).multiply(local));
      });
      for (const m of partes) m.instanceMatrix.needsUpdate = true;
    },
  };
}
