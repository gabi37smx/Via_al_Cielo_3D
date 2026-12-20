/*
 * Las GRULLAS de Tokio que se ven (decisión 128): la grulla japonesa, blanca,
 * con el cuello largo y negro estirado hacia delante, la corona roja, las
 * patas largas hacia atrás y las alas en alto, blancas con la punta negra, que
 * casi no mueve (planea). Todas con instancias: 6 llamadas de dibujo. Dónde
 * está cada una sale de reglas/grullas.ts (coordenadas del mundo).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { claveAve, desvioHuida, rumboHuida, type Espantadas } from '../reglas/espanto.ts';
import { posicionGrulla, type Grulla } from '../reglas/grullas.ts';

/** Una pieza plana (en el plano x-z) de triángulos en abanico: los puntos [x, z] del borde, desde el primero. */
function abanico(puntos: readonly (readonly [number, number])[], y = 0): THREE.BufferGeometry {
  const pos: number[] = [];
  for (let i = 1; i + 1 < puntos.length; i++) for (const p of [puntos[0]!, puntos[i]!, puntos[i + 1]!]) pos.push(p[0], y, p[1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Un palo de `a` a `b` (y, z; x = 0) de radio `r0` a `r1`. */
function palo(a: readonly [number, number], b: readonly [number, number], r0: number, r1: number, x = 0): THREE.BufferGeometry {
  const d = new THREE.Vector3(0, b[0] - a[0], b[1] - a[1]);
  const largo = d.length();
  return new THREE.CylinderGeometry(r1, r0, largo, 6)
    .translate(0, largo / 2, 0)
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()))
    .translate(x, a[0], a[1]);
}

/** `grande`: el sitio de la grulla gigante (decisión 141); con él, se dibuja ahí. */
export function crearGrullas(grullas: Grulla[], grande?: THREE.Matrix4) {
  const n = grullas.length;
  const blanco = new THREE.MeshStandardMaterial({ color: 0xfbf7f0, roughness: 0.85, side: THREE.DoubleSide });
  const negro = new THREE.MeshStandardMaterial({ color: 0x1c1a20, roughness: 0.8, side: THREE.DoubleSide });
  const rojo = new THREE.MeshStandardMaterial({ color: 0xd2202e, roughness: 0.6 });
  // El cuerpo (mira a +z): un huso blanco y la cola.
  const cuerpo = mergeGeometries([new THREE.SphereGeometry(0.2, 12, 8).scale(0.8, 0.85, 1.9).toNonIndexed(), new THREE.ConeGeometry(0.12, 0.34, 6).rotateX(-Math.PI / 2).translate(0, 0.02, -0.44).toNonIndexed()].map((g) => (g.deleteAttribute('uv'), g)));
  // El cuello largo, negro, estirado; las patas, hacia atrás.
  const cuello = mergeGeometries([palo([0.05, 0.3], [0.2, 0.62], 0.075, 0.045), palo([0.2, 0.62], [0.24, 0.84], 0.045, 0.04), palo([-0.04, -0.3], [-0.1, -0.98], 0.022, 0.016, 0.06), palo([-0.04, -0.3], [-0.1, -0.98], 0.022, 0.016, -0.06), palo([0.24, 0.93], [0.22, 1.16], 0.026, 0.004)]);
  const cabeza = new THREE.SphereGeometry(0.07, 8, 6).scale(1, 0.95, 1.25).translate(0, 0.25, 0.88);
  const corona = new THREE.SphereGeometry(0.052, 8, 5).scale(1, 0.6, 1.2).translate(0, 0.305, 0.87);
  // Un ala (hacia +x): la de dentro, blanca; las plumas largas de la punta y el borde de atrás, negras.
  const ala = abanico([[0, 0.2], [0.5, 0.26], [0.98, 0.1], [0.9, -0.12], [0.45, -0.2], [0, -0.2]]);
  const plumas = mergeGeometries([
    abanico([[0.9, 0.14], [1.3, 0], [1.22, -0.05], [0.9, 0.02]], 0.004),
    abanico([[0.9, 0.02], [1.26, -0.16], [1.16, -0.2], [0.88, -0.08]], 0.004),
    abanico([[0.88, -0.08], [1.14, -0.3], [1.02, -0.32], [0.82, -0.14]], 0.004),
    abanico([[0, -0.2], [0.45, -0.2], [0.4, -0.36], [0, -0.38]], 0.004),
  ]);
  const cuerpos = new THREE.InstancedMesh(cuerpo, blanco, n);
  const cuellos = new THREE.InstancedMesh(cuello, negro, n);
  const cabezas = new THREE.InstancedMesh(cabeza, blanco, n);
  const coronas = new THREE.InstancedMesh(corona, rojo, n);
  const alas = new THREE.InstancedMesh(ala, blanco, n * 2);
  const puntas = new THREE.InstancedMesh(plumas, negro, n * 2);
  const enteras = [cuerpos, cuellos, cabezas, coronas];
  const partes = [...enteras, alas, puntas];
  for (const m of partes) {
    m.frustumCulled = false; // se mueven: la caja calculada al crearlos no sirve
    m.castShadow = true;
  }
  const grupo = new THREE.Group();
  grupo.name = 'grullas';
  grupo.add(...partes);

  const base = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const giro = new THREE.Quaternion();
  const ejeY = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const tamano = new THREE.Vector3(1.15, 1.15, 1.15);
  const espejo = new THREE.Matrix4().makeScale(-1, 1, 1);

  return {
    grupo,
    /** `espantadas`: las que huyen del lobo (decisión 118). */
    actualizar(tiempo: number, espantadas?: Espantadas) {
      grullas.forEach((g, i) => {
        const p = { ...posicionGrulla(g, tiempo) };
        const clave = claveAve('grulla', i);
        const huye = desvioHuida(espantadas, clave, tiempo);
        if (huye) {
          p.x += huye.x;
          p.y += huye.y;
          p.z += huye.z;
        }
        giro.setFromAxisAngle(ejeY, rumboHuida(espantadas, clave, tiempo) ?? (p.sentido > 0 ? Math.PI / 2 : -Math.PI / 2));
        base.compose(pos.set(p.x, p.y, p.z), giro, tamano);
        if (grande) base.copy(grande);
        for (const m of enteras) m.setMatrixAt(i, base);
        // Planea con las alas en alto y, de vez en cuando, da un par de aletazos lentos (huyendo, sin parar).
        const ciclo = (tiempo * 0.22 + g.fase * 7) % 1;
        const aletea = huye || grande ? 1 : ciclo < 0.35 ? Math.sin((ciclo / 0.35) * Math.PI) : 0;
        const angulo = 0.72 + Math.sin(tiempo * (huye ? 9 : 5.2) + g.fase * 20) * 0.55 * aletea;
        local.makeRotationZ(angulo).setPosition(0.1, 0.08, 0.04);
        tmp.multiplyMatrices(base, local);
        alas.setMatrixAt(i * 2, tmp);
        puntas.setMatrixAt(i * 2, tmp);
        tmp.multiplyMatrices(base, espejo).multiply(local);
        alas.setMatrixAt(i * 2 + 1, tmp);
        puntas.setMatrixAt(i * 2 + 1, tmp);
      });
      for (const m of partes) m.instanceMatrix.needsUpdate = true;
    },
  };
}
