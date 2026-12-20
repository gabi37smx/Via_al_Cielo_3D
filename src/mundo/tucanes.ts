/*
 * Los TUCANES de Río que se ven (decisión 130): el tucán toco, negro, con el
 * babero blanco, el cerco azul del ojo, la rabadilla roja y el pico enorme,
 * naranja con la punta negra. Vuelan a golpes: unos aletazos rápidos y un
 * planeo corto con las alas abiertas. Con instancias y el color en los
 * vértices: 2 llamadas de dibujo para todos. Dónde está cada uno sale de
 * reglas/tucanes.ts (coordenadas del mundo).
 */
import * as THREE from 'three';
import { claveAve, desvioHuida, rumboHuida, type Espantadas } from '../reglas/espanto.ts';
import { posicionTucan, type Tucan } from '../reglas/tucanes.ts';
import { fundir, mate } from './formas.ts';

/** Una pieza plana (en el plano x-z) de triángulos en abanico: los puntos [x, z] del borde, desde el primero. */
function abanico(puntos: readonly (readonly [number, number])[], y = 0): THREE.BufferGeometry {
  const pos: number[] = [];
  for (let i = 1; i + 1 < puntos.length; i++) for (const p of [puntos[0]!, puntos[i]!, puntos[i + 1]!]) pos.push(p[0], y, p[1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** El pico: alto y aplastado de lado, curvado hacia abajo en la punta (`desde`, `hasta`: qué trozo, 0-1). */
function pico(desde: number, hasta: number): THREE.BufferGeometry {
  const anillos = 4;
  const lados = 6;
  const punto = (q: number, a: number): [number, number, number] => {
    const r = (1 - q) ** 0.55;
    const y = 0.13 + 0.02 * q - 0.13 * q * q * q + Math.sin(a) * 0.085 * r;
    return [Math.cos(a) * 0.042 * r, y, 0.36 + 0.36 * q];
  };
  const pos: number[] = [];
  for (let i = 0; i < anillos; i++) {
    const q0 = desde + ((hasta - desde) * i) / anillos;
    const q1 = desde + ((hasta - desde) * (i + 1)) / anillos;
    for (let k = 0; k < lados; k++) {
      const a0 = (k / lados) * Math.PI * 2;
      const a1 = ((k + 1) / lados) * Math.PI * 2;
      const [a, b, c, d] = [punto(q0, a0), punto(q0, a1), punto(q1, a1), punto(q1, a0)];
      pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** `grande`: el sitio del tucán gigante (decisión 141); con él, se dibuja ahí. */
export function crearTucanes(tucanes: Tucan[], grande?: THREE.Matrix4) {
  const n = tucanes.length;
  const de = (color: number, ...piezas: THREE.BufferGeometry[]) => piezas.map((g) => new THREE.Mesh(g, mate(color)));
  // El cuerpo entero (mira a +z), de una pieza: cada parte, con su color en los vértices.
  const cuerpo = fundir([
    ...de(0x1d1c24, new THREE.SphereGeometry(0.16, 9, 7).scale(0.85, 0.9, 1.6), new THREE.SphereGeometry(0.115, 8, 6).translate(0, 0.12, 0.28), new THREE.BoxGeometry(0.13, 0.025, 0.34).rotateX(0.12).translate(0, 0.02, -0.4)),
    ...de(0xfbf4e2, new THREE.SphereGeometry(0.1, 8, 5).scale(0.95, 1, 0.8).translate(0, 0.055, 0.315)),
    ...de(0xd8342c, new THREE.SphereGeometry(0.07, 6, 4).scale(1, 0.7, 1.3).translate(0, -0.04, -0.24)),
    ...de(0x3a8cf0, ...[-1, 1].map((s) => new THREE.SphereGeometry(0.034, 6, 4).scale(0.5, 1, 1).translate(s * 0.096, 0.15, 0.32))),
    ...de(0x0c0c10, ...[-1, 1].map((s) => new THREE.SphereGeometry(0.018, 4, 3).scale(0.6, 1, 1).translate(s * 0.112, 0.15, 0.322)), pico(0.82, 0.995)),
    ...de(0xff8a1e, pico(0, 0.82)),
  ]);
  (cuerpo.material as THREE.MeshStandardMaterial).roughness = 0.6;
  (cuerpo.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  // Un ala (hacia +x): redondeada, con las plumas de la punta marcadas.
  const ala = fundir([
    ...de(0x23222c, abanico([[0, 0.13], [0.28, 0.17], [0.52, 0.08], [0.6, -0.04], [0.5, -0.16], [0.26, -0.2], [0, -0.15]])),
    ...de(0x3c3a48, abanico([[0.34, 0.1], [0.56, 0.02], [0.52, -0.12], [0.36, -0.08]], 0.006)),
  ]);
  (ala.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  const cuerpos = new THREE.InstancedMesh(cuerpo.geometry, cuerpo.material, n);
  const alas = new THREE.InstancedMesh(ala.geometry, ala.material, n * 2);
  const partes = [cuerpos, alas];
  for (const m of partes) {
    m.frustumCulled = false; // se mueven: la caja calculada al crearlos no sirve
    m.castShadow = true;
  }
  const grupo = new THREE.Group();
  grupo.name = 'tucanes';
  grupo.add(...partes);

  const base = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const giro = new THREE.Quaternion();
  const ejeY = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const tamano = new THREE.Vector3(1.2, 1.2, 1.2);
  const espejo = new THREE.Matrix4().makeScale(-1, 1, 1);

  return {
    grupo,
    /** `espantadas`: los que huyen del lobo (decisión 118). */
    actualizar(tiempo: number, espantadas?: Espantadas) {
      tucanes.forEach((g, i) => {
        const p = { ...posicionTucan(g, tiempo) };
        const clave = claveAve('tucan', i);
        const huye = desvioHuida(espantadas, clave, tiempo);
        if (huye) {
          p.x += huye.x;
          p.y += huye.y;
          p.z += huye.z;
        }
        giro.setFromAxisAngle(ejeY, rumboHuida(espantadas, clave, tiempo) ?? (p.sentido > 0 ? Math.PI / 2 : -Math.PI / 2));
        base.compose(pos.set(p.x, p.y, p.z), giro, tamano);
        if (grande) base.copy(grande);
        cuerpos.setMatrixAt(i, base);
        // Tres aletazos seguidos y un planeo con las alas abiertas (huyendo, sin parar).
        const ciclo = (tiempo * 0.8 + g.fase * 7 + g.puesto * 0.37) % 1;
        const angulo = grande ? Math.sin(tiempo * 9) * 0.65 + 0.15 : huye ? Math.sin(tiempo * 30) * 0.8 + 0.1 : ciclo < 0.6 ? Math.sin((ciclo / 0.6) * Math.PI * 6) * 0.8 + 0.12 : 0.12;
        local.makeRotationZ(angulo).setPosition(0.09, 0.05, 0.02);
        tmp.multiplyMatrices(base, local);
        alas.setMatrixAt(i * 2, tmp);
        tmp.multiplyMatrices(base, espejo).multiply(local);
        alas.setMatrixAt(i * 2 + 1, tmp);
      });
      for (const m of partes) m.instanceMatrix.needsUpdate = true;
    },
  };
}
