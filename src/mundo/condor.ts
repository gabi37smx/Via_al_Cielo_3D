/*
 * El CÓNDOR de los Andes, el animal grande de Machu Picchu (decisión 145):
 * negro, con el collar de plumas blancas, la cabeza pelada (gris rosada, con
 * su cresta) y el pico ganchudo; en las alas, la franja blanca de arriba y
 * las plumas de la punta abiertas como dedos. Casi no aletea: planea, con un
 * golpe de alas lento de vez en cuando. Solo dibuja (y uno solo: el gigante,
 * que va donde diga `matriz`). Hecho por código.
 */
import * as THREE from 'three';
import { fundir, mate } from './formas.ts';

/** Un ala (la derecha) en el plano x-z: de la raíz (x = 0) hasta donde empiezan los dedos (x = 1,05). */
function formaAla(): THREE.BufferGeometry {
  const f = new THREE.Shape();
  f.moveTo(0, -0.26);
  f.lineTo(0.5, -0.3);
  f.lineTo(0.95, -0.24);
  f.lineTo(1.05, -0.12);
  f.lineTo(1.05, 0.14);
  f.lineTo(0.6, 0.22);
  f.lineTo(0, 0.24);
  return new THREE.ShapeGeometry(f).rotateX(Math.PI / 2);
}

/** La franja blanca de arriba del ala (las plumas de en medio), un pelín por encima. */
function franjaAla(): THREE.BufferGeometry {
  const f = new THREE.Shape();
  f.moveTo(0.12, -0.2);
  f.lineTo(0.85, -0.2);
  f.lineTo(0.92, -0.06);
  f.lineTo(0.12, -0.04);
  return new THREE.ShapeGeometry(f).rotateX(Math.PI / 2).translate(0, 0.012, 0);
}

export function crearCondor(matriz: THREE.Matrix4) {
  const grupo = new THREE.Group();
  grupo.name = 'condor';
  const negro = 0x17171b;
  const bola = (rx: number, ry: number, rz: number, x: number, y: number, z: number) => new THREE.SphereGeometry(1, 12, 8).scale(rx, ry, rz).translate(x, y, z);
  const de = (color: number, ...g: THREE.BufferGeometry[]) => g.map((x) => new THREE.Mesh(x, mate(color)));
  // El cuerpo, el collar, el cuello, la cabeza con su cresta, los ojos, el pico y la cola: una sola llamada.
  const cuerpo = fundir([
    ...de(negro, bola(0.23, 0.2, 0.52, 0, 0, 0), new THREE.BoxGeometry(0.36, 0.025, 0.32).translate(0, 0.01, -0.62)),
    ...de(0xf4f2ec, new THREE.TorusGeometry(0.12, 0.06, 8, 18).translate(0, 0.05, 0.42), bola(0.13, 0.1, 0.06, 0, 0.04, 0.44)),
    ...de(0x8a6a64, new THREE.CylinderGeometry(0.045, 0.06, 0.16, 8).rotateX(Math.PI / 2 - 0.4).translate(0, 0.09, 0.54), bola(0.075, 0.07, 0.095, 0, 0.13, 0.64)),
    ...de(0x5a2a2a, new THREE.BoxGeometry(0.025, 0.05, 0.11).translate(0, 0.2, 0.66)),
    ...de(0x2a1a14, ...[-1, 1].map((s) => bola(0.014, 0.016, 0.014, s * 0.062, 0.15, 0.68))),
    ...de(0xe0d4b0, new THREE.ConeGeometry(0.03, 0.12, 8).rotateX(Math.PI / 2 + 0.3).translate(0, 0.11, 0.75)),
    ...de(0x3a3430, new THREE.ConeGeometry(0.015, 0.05, 6).rotateX(Math.PI).translate(0, 0.07, 0.8)),
  ]);
  cuerpo.castShadow = true;
  cuerpo.matrixAutoUpdate = false;
  cuerpo.frustumCulled = false;
  grupo.add(cuerpo);

  // Cada ala, con su franja y sus seis dedos (las plumas de la punta, abiertas en abanico y algo hacia arriba).
  const dedos = Array.from({ length: 6 }, (_, i) => {
    const a = -0.42 + i * 0.13;
    return new THREE.BoxGeometry(0.42 - Math.abs(i - 2.5) * 0.03, 0.012, 0.05).translate(0.21, 0, 0).rotateZ(0.1).rotateY(a).translate(1.02, 0, -0.12 + i * 0.05);
  });
  const ala = fundir([...de(negro, formaAla(), ...dedos), ...de(0xe8e6de, franjaAla())]);
  (ala.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  const alas = [1, -1].map((s) => {
    const m = new THREE.Mesh(ala.geometry, ala.material);
    m.matrixAutoUpdate = false;
    m.castShadow = true;
    m.frustumCulled = false;
    grupo.add(m);
    return { m, s };
  });

  const local = new THREE.Matrix4();
  const espejo = new THREE.Matrix4().makeScale(-1, 1, 1);
  return {
    grupo,
    /** Planea con las alas un poco hacia arriba y, cada pocos segundos, da dos aletazos lentos. */
    actualizar(tiempo: number) {
      cuerpo.matrix.copy(matriz);
      const ciclo = tiempo % 4.5;
      const aletea = ciclo < 1.4 ? Math.sin((ciclo / 1.4) * Math.PI * 2) * 0.45 : 0;
      const diedro = 0.12 + Math.sin(tiempo * 0.9) * 0.03 + aletea;
      for (const { m, s } of alas) {
        local.makeRotationZ(diedro).setPosition(0.16, 0.04, 0);
        m.matrix.copy(matriz);
        if (s < 0) m.matrix.multiply(espejo);
        m.matrix.multiply(local);
      }
    },
  };
}
