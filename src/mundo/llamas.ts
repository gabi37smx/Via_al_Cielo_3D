/*
 * Las LLAMAS de Machu Picchu que se ven (decisión 145, como las del 2D): de
 * lana blanca, crema, canela, parda o negra, el cuello largo y derecho, las
 * orejas de plátano con sus borlas de colores (como las de los Andes) y una
 * mantita tejida en el lomo. Andan al paso, las patas en diagonal; al pastar
 * bajan el cuello hasta la hierba; y cuando van a escupir se plantan y echan
 * la cabeza ATRÁS (el aviso), y la lanzan adelante al escupir. El
 * escupitajo, una bolita que vuela recta. Todo con instancias. Dónde está
 * cada una sale de reglas/llamas.ts (y el acecho, de reglas/acecho.ts); esto
 * solo dibuja.
 */
import * as THREE from 'three';
import { conDesvio, type Desvios } from '../reglas/acecho.ts';
import { LLAMAS, posicionLlama, type Escupitajo, type Llama } from '../reglas/llamas.ts';

const LANAS = [0xf4f0e6, 0xe8d8b8, 0xb88a5a, 0x7a5236, 0x2e2622, 0xf4f0e6];
const BORLAS = [0xe8306a, 0xff9a1e, 0x2ab0a0, 0xd8283c, 0x8a3ac8];
const MANTAS = [0xc8302c, 0x2a5aa8, 0xe8a01e, 0x2e8a4a];

/** Lo alto de la cadera (m) y lo largo de cada pata; dónde va cada una: [x, z]. */
const CADERA = 0.78;
const PATAS: readonly (readonly [number, number])[] = [
  [-0.16, 0.42],
  [0.16, 0.42],
  [-0.16, -0.42],
  [0.16, -0.42],
];

export function crearLlamas(llamas: Llama[]) {
  const n = llamas.length;
  const lana = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  const liso = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  const oscuro = new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.6 });
  const cuerpos = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9).scale(0.32, 0.3, 0.62), lana, n);
  const colas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 6, 5).scale(1, 1.4, 0.8), lana, n);
  // El cuello: casi derecho, sale del pecho (se gira entero al pastar o al echar la cabeza atrás).
  const cuellos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.15, 0.85, 8).translate(0, 0.42, 0), lana, n);
  const cabezas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.2, 0.26).translate(0, 0, 0.04), lana, n);
  const hocicos = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.12, 0.16).translate(0, -0.03, 0.22), lana, n);
  const orejas = new THREE.InstancedMesh(new THREE.ConeGeometry(0.035, 0.2, 5).translate(0, 0.1, 0), lana, n * 2);
  const borlas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.045, 0), liso, n * 2);
  const ojos = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 6, 4), oscuro, n * 2);
  const patas = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.045, CADERA, 6).translate(0, -CADERA / 2, 0), lana, n * 4);
  const pezunas = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.055, 0.05, 6), oscuro, n * 4);
  const mantas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.025, 0.5), liso, n);
  const conLana = [cuerpos, colas, cuellos, cabezas, hocicos, orejas, patas];
  const partes = [...conLana, borlas, ojos, pezunas, mantas];
  const color = new THREE.Color();
  llamas.forEach((c, i) => {
    color.setHex(LANAS[c.id % LANAS.length]!);
    for (const m of [cuerpos, colas, cuellos, cabezas, hocicos]) m.setColorAt(i, color);
    for (let k = 0; k < 2; k++) orejas.setColorAt(i * 2 + k, color);
    for (let k = 0; k < 4; k++) patas.setColorAt(i * 4 + k, color);
    for (let k = 0; k < 2; k++) borlas.setColorAt(i * 2 + k, color.setHex(BORLAS[(c.id + k * 2) % BORLAS.length]!));
    mantas.setColorAt(i, color.setHex(MANTAS[(c.id * 3) % MANTAS.length]!));
  });
  for (const m of partes) {
    m.frustumCulled = false; // se mueven: la caja calculada al crearlas no sirve
    m.castShadow = true;
  }
  // El escupitajo: una bolita verdosa y dos gotitas detrás.
  const saliva = new THREE.MeshStandardMaterial({ color: 0xdce8c4, roughness: 0.3, transparent: true, opacity: 0.85 });
  const bolita = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), saliva);
  const gotas = [0.16, 0.3].map((d, k) => {
    const g = new THREE.Mesh(new THREE.SphereGeometry(0.05 - k * 0.015, 6, 5), saliva);
    g.userData.atras = d;
    return g;
  });
  for (const m of [bolita, ...gotas]) {
    m.visible = false;
    m.frustumCulled = false;
  }
  const grupo = new THREE.Group();
  grupo.name = 'llamas';
  grupo.add(...partes, bolita, ...gotas);

  const base = new THREE.Matrix4();
  const lomo = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const tmp2 = new THREE.Matrix4();
  const giro = new THREE.Quaternion();
  const ejeY = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const uno = new THREE.Vector3(1, 1, 1);
  const cuello = new THREE.Matrix4();
  const cabeza = new THREE.Matrix4();
  const mCuello = new THREE.Matrix4();
  const mCabeza = new THREE.Matrix4();
  const oreja = [-1, 1].map((s) => new THREE.Matrix4().makeRotationZ(s * 0.18).setPosition(s * 0.07, 0.09, -0.04));
  const borla = [-1, 1].map((s) => new THREE.Matrix4().makeTranslation(s * 0.1, 0.12, -0.03));
  const ojo = [-1, 1].map((s) => new THREE.Matrix4().makeTranslation(s * 0.09, 0.04, 0.1));
  const cola = new THREE.Matrix4().makeTranslation(0, 0.12, -0.62);
  const manta = new THREE.Matrix4().makeTranslation(0, 0.29, -0.02);
  const pata = new THREE.Matrix4();
  /** Dónde estaba cada una el fotograma anterior (para saber si anda) y cómo va su paso. */
  const antes = llamas.map(() => ({ x: 0, z: 0, fase: 0, anda: 0, cuello: 0 }));
  let tAntes = 0;

  return {
    grupo,
    /** `desvios`: los del acecho del jugador (decisión 112); `escupitajo`: el suyo, si alguna va a escupir o ha escupido. */
    actualizar(tiempo: number, desvios?: Desvios, escupitajo?: Escupitajo) {
      const dt = Math.min(Math.max(tiempo - tAntes, 0), 0.1);
      tAntes = tiempo;
      llamas.forEach((c, i) => {
        const p = conDesvio(posicionLlama(c, tiempo), desvios?.get(c.id));
        const a = antes[i]!;
        const v = dt > 0 ? Math.hypot(p.x - a.x, p.z - a.z) / dt : 0;
        a.x = p.x;
        a.z = p.z;
        // Anda si se mueve (por su recta o a por ti): el paso, de unos 0,7 m, más deprisa cuanto más corre.
        a.anda += ((v > 0.15 && v < 20 ? 1 : 0) - a.anda) * Math.min(dt * 6, 1);
        a.fase += Math.min(v, 6) * dt * 4.5;
        // El cuello: derecho; pastando, abajo hasta la hierba; avisando que escupe, atrás; al escupir, un golpe adelante.
        const suya = escupitajo && escupitajo.llama === c.id ? escupitajo : null;
        let meta = p.paso < 0 && !suya ? 2.15 : 0.18;
        if (suya?.fase === 'amago') meta = -0.45 * Math.min(suya.t / (LLAMAS.escupe.amago * 0.6), 1);
        if (suya?.fase === 'vuela' && suya.t < 0.2) meta = 0.55;
        a.cuello += (meta - a.cuello) * Math.min(dt * (suya ? 14 : 3), 1);
        giro.setFromAxisAngle(ejeY, p.rumbo);
        base.compose(pos.set(p.x, p.y, p.z), giro, uno);
        const brinco = Math.abs(Math.sin(a.fase)) * 0.03 * a.anda;
        lomo.multiplyMatrices(base, tmp.makeTranslation(0, CADERA + 0.1 + brinco, 0));
        cuerpos.setMatrixAt(i, lomo);
        colas.setMatrixAt(i, tmp.multiplyMatrices(lomo, cola));
        mantas.setMatrixAt(i, tmp.multiplyMatrices(lomo, manta));
        cuello.makeRotationX(0.1 + a.cuello * 0.95 + Math.sin(a.fase * 2) * 0.04 * a.anda).setPosition(0, 0.12, 0.48);
        mCuello.multiplyMatrices(lomo, cuello);
        cuellos.setMatrixAt(i, mCuello);
        // La cabeza, arriba del cuello, más o menos a nivel (pastando, mirando a la hierba).
        cabeza.makeTranslation(0, 0.86, 0.02).multiply(tmp2.makeRotationX(-0.1 - a.cuello * 0.35));
        mCabeza.multiplyMatrices(mCuello, cabeza);
        cabezas.setMatrixAt(i, mCabeza);
        hocicos.setMatrixAt(i, mCabeza);
        for (let k = 0; k < 2; k++) {
          orejas.setMatrixAt(i * 2 + k, tmp.multiplyMatrices(mCabeza, oreja[k]!));
          borlas.setMatrixAt(i * 2 + k, tmp.multiplyMatrices(mCabeza, borla[k]!));
          ojos.setMatrixAt(i * 2 + k, tmp.multiplyMatrices(mCabeza, ojo[k]!));
        }
        // Las patas, en diagonal (la de delante de un lado con la de detrás del otro).
        PATAS.forEach(([x, z], k) => {
          const diagonal = (x < 0) === (z > 0) ? 0 : Math.PI;
          const ang = Math.sin(a.fase + diagonal) * 0.32 * a.anda;
          pata.makeRotationX(-ang).setPosition(x, CADERA, z);
          patas.setMatrixAt(i * 4 + k, tmp.multiplyMatrices(base, pata));
          pata.makeTranslation(x, 0.025, z + Math.sin(ang) * CADERA);
          pezunas.setMatrixAt(i * 4 + k, tmp.multiplyMatrices(base, pata));
        });
      });
      for (const m of partes) m.instanceMatrix.needsUpdate = true;
      // El escupitajo, mientras vuela (con sus gotitas por detrás).
      const vuela = escupitajo?.fase === 'vuela';
      bolita.visible = vuela;
      for (const g of gotas) g.visible = vuela;
      if (vuela && escupitajo) {
        bolita.position.set(escupitajo.x, escupitajo.y, escupitajo.z);
        const r = LLAMAS.escupe.rapidez;
        for (const g of gotas) {
          const d = Math.min(g.userData.atras as number, escupitajo.recorrido);
          g.position.set(escupitajo.x - (escupitajo.vx / r) * d, escupitajo.y - (escupitajo.vy / r) * d, escupitajo.z - (escupitajo.vz / r) * d);
        }
      }
    },
  };
}
