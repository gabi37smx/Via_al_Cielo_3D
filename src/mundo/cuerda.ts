/*
 * LA CUERDA tensa (decisión 143): del borde del saliente a tu cintura, con el
 * nudo arriba. Al tensarse da un latigazo. Dónde está atada lo dice
 * reglas/equipo.ts; esto solo dibuja (una malla y el nudo).
 */
import * as THREE from 'three';
import type { EnLaCuerda } from '../reglas/equipo.ts';

const ALTO_CINTURA = 0.45;
const TROZOS = 14;

export function crearCuerdaVista() {
  const grupo = new THREE.Group();
  grupo.name = 'cuerda';
  grupo.visible = false;
  const tela = new THREE.MeshStandardMaterial({ color: 0xf08a3c, roughness: 0.8, emissive: 0x5a2808, emissiveIntensity: 0.6 });
  // Un tubo de trozos: se coloca cada uno de un punto al siguiente.
  const trozos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.028, 0.028, 1, 7).translate(0, 0.5, 0), tela, TROZOS + 1);
  trozos.frustumCulled = false;
  trozos.castShadow = true;
  const nudo = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.03, 8, 18).rotateX(Math.PI / 2), tela);
  grupo.add(trozos, nudo);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const lado = new THREE.Vector3();
  const giro = new THREE.Quaternion();
  const escala = new THREE.Vector3(1, 1, 1);
  const matriz = new THREE.Matrix4();
  const ARRIBA = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  let reloj = 0;

  function trozo(i: number, p: THREE.Vector3, q: THREE.Vector3) {
    dir.subVectors(q, p);
    const largo = dir.length();
    giro.setFromUnitVectors(ARRIBA, largo > 1e-6 ? dir.divideScalar(largo) : ARRIBA);
    trozos.setMatrixAt(i, matriz.compose(p, giro, escala.set(1, Math.max(largo, 1e-3), 1)));
  }

  return {
    grupo,
    /** `c`: de qué cuelga (null: nada); (x, y, z): los pies del escalador, como se pintan. */
    actualizar(c: EnLaCuerda | null, x: number, y: number, z: number, dt: number) {
      grupo.visible = c !== null;
      if (!c) {
        reloj = 0;
        return;
      }
      reloj += dt;
      // Del nudo al canto (por encima del saliente) y del canto a la cintura, por delante del cuerpo.
      const canto = new THREE.Vector3(c.borde.colgadoX + c.borde.dx * 0.3, c.borde.y + 0.03, c.borde.colgadoZ + c.borde.dz * 0.3);
      nudo.position.set(c.nudo.x, c.nudo.y + 0.04, c.nudo.z);
      trozo(0, nudo.position, canto);
      const cintura = new THREE.Vector3(x + c.borde.dx * 0.2, y + ALTO_CINTURA, z + c.borde.dz * 0.2);
      // El latigazo al tensarse: una onda que se apaga.
      const onda = Math.exp(-reloj * 4) * 0.35;
      lado.set(c.borde.dz, 0, -c.borde.dx);
      a.copy(canto);
      for (let i = 1; i <= TROZOS; i++) {
        const f = i / TROZOS;
        b.lerpVectors(canto, cintura, f).addScaledVector(lado, Math.sin(f * Math.PI * 3 - reloj * 22) * Math.sin(f * Math.PI) * onda);
        trozo(i, a, b);
        a.copy(b);
      }
      trozos.instanceMatrix.needsUpdate = true;
    },
  };
}
