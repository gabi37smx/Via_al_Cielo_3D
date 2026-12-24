/*
 * Los ZORROS de Rusia que se ven (decisión 146, como el del 2D): rojizos, con
 * el pecho y la punta de la cola blancos, las patas y las puntas de las orejas
 * negras, el hocico fino y la cola muy poblada. Van al trote, con las patas en
 * diagonal; parados, escuchan con las orejas tiesas y la cabeza ladeada.
 * Antes de saltar SE AGACHAN (el aviso: el lomo abajo, las patas recogidas y
 * la cola tiesa, un poco de meneo) y luego vuelan EN ARCO, estirados, con las
 * patas de delante por delante. Todo con instancias. Dónde está cada uno sale
 * de reglas/zorros.ts (y el acecho, de reglas/acecho.ts); esto solo dibuja.
 */
import * as THREE from 'three';
import { conDesvio, type Desvios } from '../reglas/acecho.ts';
import { ZORROS, posicionZorro, type Salto, type Zorro } from '../reglas/zorros.ts';

const PELOS = [0xd0602a, 0xc4501e, 0xdc7436, 0xb84a22, 0xe0803e];
/** Lo alto del lomo (m) y de dónde salen las patas: [x, z]. */
const CADERA = 0.34;
const PATAS: readonly (readonly [number, number])[] = [
  [-0.09, 0.22],
  [0.09, 0.22],
  [-0.09, -0.2],
  [0.09, -0.2],
];

export function crearZorros(zorros: Zorro[]) {
  const n = zorros.length;
  const pelo = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  const blanco = new THREE.MeshStandardMaterial({ color: 0xf6f2ea, roughness: 1 });
  const negro = new THREE.MeshStandardMaterial({ color: 0x1e1814, roughness: 0.8 });
  const cuerpos = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8).scale(0.15, 0.15, 0.36), pelo, n);
  const pechos = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7).scale(0.11, 0.12, 0.12).translate(0, -0.03, 0.27), blanco, n);
  const cabezas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8).scale(0.11, 0.1, 0.12), pelo, n);
  const hocicos = new THREE.InstancedMesh(new THREE.ConeGeometry(0.06, 0.2, 8).rotateX(Math.PI / 2).translate(0, -0.03, 0.16), pelo, n);
  const morros = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 8, 6).scale(1, 0.6, 1.4).translate(0, -0.07, 0.1), blanco, n);
  const narices = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 6, 5).translate(0, -0.03, 0.26), negro, n);
  const orejas = new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 0.14, 4).translate(0, 0.07, 0), pelo, n * 2);
  const puntas = new THREE.InstancedMesh(new THREE.ConeGeometry(0.022, 0.05, 4).translate(0, 0.12, 0), negro, n * 2);
  const ojos = new THREE.InstancedMesh(new THREE.SphereGeometry(0.016, 6, 4), negro, n * 2);
  const patas = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.022, CADERA, 6).translate(0, -CADERA / 2, 0), negro, n * 4);
  // La cola: gorda y larga, hacia −z desde la grupa; la punta, blanca.
  const colas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7).scale(0.1, 0.1, 0.3).translate(0, 0, -0.28), pelo, n);
  const colasPunta = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 8, 6).scale(1, 1, 1.4).translate(0, 0, -0.58), blanco, n);
  const conPelo = [cuerpos, cabezas, hocicos, colas];
  const partes = [...conPelo, orejas, pechos, morros, narices, puntas, ojos, patas, colasPunta];
  const color = new THREE.Color();
  zorros.forEach((c, i) => {
    color.setHex(PELOS[c.id % PELOS.length]!);
    for (const m of conPelo) m.setColorAt(i, color);
    for (let k = 0; k < 2; k++) orejas.setColorAt(i * 2 + k, color);
  });
  for (const m of partes) {
    m.frustumCulled = false; // se mueven: la caja calculada al crearlos no sirve
    m.castShadow = true;
  }
  const grupo = new THREE.Group();
  grupo.name = 'zorros';
  grupo.add(...partes);

  const base = new THREE.Matrix4();
  const lomo = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const mCabeza = new THREE.Matrix4();
  const m = new THREE.Matrix4();
  const giro = new THREE.Quaternion();
  const ejeY = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const uno = new THREE.Vector3(1, 1, 1);
  const oreja = [-1, 1].map((s) => new THREE.Matrix4().makeRotationZ(-s * 0.25).setPosition(s * 0.06, 0.07, -0.02));
  const ojo = [-1, 1].map((s) => new THREE.Matrix4().makeTranslation(s * 0.055, 0.02, 0.09));
  /** Dónde estaba cada uno el fotograma anterior (para saber si trota), cómo va su paso y su postura (0 de pie, 1 agachado, 2 volando). */
  const antes = zorros.map(() => ({ x: 0, z: 0, fase: 0, anda: 0, agacha: 0, vuela: 0 }));
  let tAntes = 0;

  return {
    grupo,
    /** `desvios`: los del acecho del jugador (decisión 112); `salto`: el suyo, si alguno se agacha o salta. */
    actualizar(tiempo: number, desvios?: Desvios, salto?: Salto) {
      const dt = Math.min(Math.max(tiempo - tAntes, 0), 0.1);
      tAntes = tiempo;
      zorros.forEach((c, i) => {
        let p = conDesvio(posicionZorro(c, tiempo), desvios?.get(c.id));
        const suyo = salto && salto.zorro === c.id ? salto : null;
        const volando = suyo?.fase === 'vuela';
        if (volando) p = { ...p, x: suyo.x, y: suyo.y, z: suyo.z, rumbo: Math.atan2(suyo.x1 - suyo.x0, suyo.z1 - suyo.z0) };
        const a = antes[i]!;
        const v = dt > 0 ? Math.hypot(p.x - a.x, p.z - a.z) / dt : 0;
        a.x = p.x;
        a.z = p.z;
        // Trota si se mueve (por su recta o a por ti): pasitos rápidos.
        a.anda += ((v > 0.2 && v < 20 && !volando ? 1 : 0) - a.anda) * Math.min(dt * 8, 1);
        a.fase += Math.min(v, 8) * dt * 9;
        const f = Math.min(dt * 14, 1);
        a.agacha += ((suyo?.fase === 'agacha' ? 1 : 0) - a.agacha) * f;
        a.vuela += ((volando ? 1 : 0) - a.vuela) * f;
        const escucha = p.paso < 0 && !suyo;
        giro.setFromAxisAngle(ejeY, p.rumbo);
        base.compose(pos.set(p.x, p.y, p.z), giro, uno);
        // El lomo: agachado, abajo y con meneo; volando, estirado y cabeceando con el arco.
        const meneo = a.agacha * Math.sin(tiempo * 22) * 0.025;
        const brinco = Math.abs(Math.sin(a.fase)) * 0.035 * a.anda;
        const cabeceo = volando && suyo ? (0.5 - Math.min(suyo.t / suyo.dura, 1)) * 0.9 : 0;
        lomo.multiplyMatrices(base, tmp.compose(pos.set(meneo, CADERA + 0.04 + brinco - a.agacha * 0.16, 0), giro.setFromAxisAngle(ejeY.set(1, 0, 0), -cabeceo), uno.set(1, 1, 1 + a.vuela * 0.12)));
        ejeY.set(0, 1, 0);
        uno.set(1, 1, 1);
        cuerpos.setMatrixAt(i, lomo);
        pechos.setMatrixAt(i, lomo);
        // La cabeza, delante y algo arriba; escuchando, ladeada; agachado, baja y adelantada.
        const ladea = escucha ? Math.sin(tiempo * 0.9 + i) * 0.35 : 0;
        m.makeRotationZ(ladea).premultiply(tmp.makeRotationX(a.agacha * 0.25 - 0.1)).setPosition(0, 0.12 - a.agacha * 0.05, 0.42 + a.agacha * 0.04);
        mCabeza.multiplyMatrices(lomo, m);
        for (const q of [cabezas, hocicos, morros, narices]) q.setMatrixAt(i, mCabeza);
        for (let k = 0; k < 2; k++) {
          orejas.setMatrixAt(i * 2 + k, tmp.multiplyMatrices(mCabeza, oreja[k]!));
          puntas.setMatrixAt(i * 2 + k, tmp.multiplyMatrices(mCabeza, oreja[k]!));
          ojos.setMatrixAt(i * 2 + k, tmp.multiplyMatrices(mCabeza, ojo[k]!));
        }
        // La cola: al trote, casi recta; agachado, tiesa hacia arriba; volando, estirada detrás.
        const alza = 0.15 + a.agacha * 0.8 - a.vuela * 0.1 + Math.sin(a.fase * 0.5) * 0.08 * a.anda;
        m.makeRotationX(-alza).setPosition(0, 0.06, -0.3);
        colas.setMatrixAt(i, tmp.multiplyMatrices(lomo, m));
        colasPunta.setMatrixAt(i, tmp.multiplyMatrices(lomo, m));
        // Las patas: al trote, en diagonal; agachado, recogidas; volando, las de delante adelante y las de atrás atrás.
        PATAS.forEach(([x, z], k) => {
          const diagonal = (x < 0) === (z > 0) ? 0 : Math.PI;
          let ang = Math.sin(a.fase + diagonal) * 0.5 * a.anda;
          ang += a.vuela * (z > 0 ? 1.1 : -1.1);
          const encoge = 1 - a.agacha * 0.45;
          m.makeRotationX(-ang).scale(pos.set(1, encoge, 1)).setPosition(x, -0.02, z);
          patas.setMatrixAt(i * 4 + k, tmp.multiplyMatrices(lomo, m));
        });
      });
      for (const q of partes) q.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Lo alto que es un zorro (m), por si hace falta para colocar cosas encima. */
export const ALTO_ZORRO = ZORROS.alto;
