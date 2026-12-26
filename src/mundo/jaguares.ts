/*
 * Los JAGUARES de México que se ven (decisión 153): dorados con sus rosetas
 * negras y la panza clara (y alguno negro, como en el 2D), cabezones, bajos y
 * fuertes. Rondan a paso de gato; al descansar se echan; cuando te acechan van
 * AGACHADOS, casi a ras de suelo, y si los miras se quedan clavados: solo se
 * les mueve la punta de la cola. Las patas doblan por el codo y la rodilla, con
 * el pie donde pisa. Todo con instancias. Dónde está cada uno sale de
 * reglas/jaguares.ts (y el acecho, de reglas/acecho.ts); esto solo dibuja.
 */
import * as THREE from 'three';
import { conDesvio, type Desvios } from '../reglas/acecho.ts';
import { crearAzar } from '../reglas/azar.ts';
import { posicionJaguar, type Jaguar } from '../reglas/jaguares.ts';
import { fundir, lienzo, mate } from './formas.ts';
import { juntarConUv } from './muros.ts';

const CREMA = 0xf6ead0;
const NEGRO = 0x1a1612;
/** Lo que mide cada mitad de la pata y a qué altura van los hombros y las caderas, de pie (m). */
const PATA = 0.31;
const DE_PIE = 0.56;
/** De dónde sale cada pata, desde el centro del cuerpo: [x, z]. */
const PATAS: readonly (readonly [number, number])[] = [
  [-0.14, 0.34],
  [0.14, 0.34],
  [-0.14, -0.38],
  [0.14, -0.38],
];

/** El pelaje (0,6 × 0,6 m): dorado, con las rosetas (un anillo roto con su punto dentro) y manchas sueltas. */
const pelaje = () =>
  lienzo(256, 256, (ctx) => {
    const azar = crearAzar(2001);
    ctx.fillStyle = '#e6a63a';
    ctx.fillRect(0, 0, 256, 256);
    for (let f = 0; f < 5; f++)
      for (let c = 0; c < 5; c++) {
        const [x, y] = [(c + 0.5 + (f % 2) * 0.5) * 51.2 + (azar() - 0.5) * 8, (f + 0.5) * 51.2 + (azar() - 0.5) * 8];
        for (const dx of [0, -256]) {
          ctx.fillStyle = '#c47c22';
          ctx.beginPath();
          ctx.arc(x + dx, y, 14, 0, 7);
          ctx.fill();
          ctx.fillStyle = '#1c140c';
          for (let k = 0; k < 5; k++) {
            const a = k * 1.257 + f;
            ctx.beginPath();
            ctx.ellipse(x + dx + Math.cos(a) * 16, y + Math.sin(a) * 16, 5.2, 8.6, a, 0, 7);
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(x + dx, y, 3.2, 0, 7);
          ctx.fill();
        }
      }
  });

/** Una pieza con el pelaje: `ru`, `rv`, cuántas veces cabe la textura a cada lado. */
function conPelo(g: THREE.BufferGeometry, ru: number, rv: number): THREE.BufferGeometry {
  const uv = g.attributes.uv!;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ru, uv.getY(i) * rv);
  return g;
}
const bola = (rx: number, ry: number, rz: number, x: number, y: number, z: number, n = 14) => new THREE.SphereGeometry(1, n, Math.round(n * 0.7)).scale(rx, ry, rz).translate(x, y, z);
/** Junta piezas de varios colores lisos en una geometría con el color en los vértices. */
const pieza = (...p: [number, ...THREE.BufferGeometry[]][]) => fundir(p.flatMap(([c, ...g]) => g.map((x) => new THREE.Mesh(x, mate(c))))).geometry;

export function crearJaguares(jaguares: Jaguar[]) {
  const n = jaguares.length;
  const pelo = new THREE.MeshStandardMaterial({ map: pelaje(), roughness: 0.9 });
  const liso = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  // El cuerpo a lo largo de z: el pecho y los hombros fuertes, el lomo y la grupa.
  const cuerpos = new THREE.InstancedMesh(
    juntarConUv([
      conPelo(new THREE.CapsuleGeometry(0.19, 0.62, 6, 14).rotateX(Math.PI / 2), 2, 2),
      conPelo(bola(0.215, 0.225, 0.26, 0, 0.0, 0.3), 2, 1),
      conPelo(bola(0.2, 0.215, 0.27, 0, 0.01, -0.33), 2, 1),
      conPelo(new THREE.CylinderGeometry(0.15, 0.19, 0.3, 12).rotateX(1.05).translate(0, 0.09, 0.52), 2, 0.5),
    ]),
    pelo,
    n,
  );
  const panzas = new THREE.InstancedMesh(pieza([CREMA, bola(0.15, 0.1, 0.46, 0, -0.13, -0.02), bola(0.11, 0.13, 0.12, 0, -0.06, 0.49)]), liso, n);
  // La cabeza (su centro, en el cráneo; mira a +z): ancha, con el hocico claro, la nariz rosa y las orejas redondas y negras por detrás.
  const cabezas = new THREE.InstancedMesh(juntarConUv([conPelo(bola(0.19, 0.17, 0.19, 0, 0, 0, 16), 2, 1), conPelo(bola(0.1, 0.07, 0.13, 0, 0.02, 0.15), 1, 0.5)]), pelo, n);
  const caras = new THREE.InstancedMesh(
    pieza(
      [CREMA, bola(0.062, 0.055, 0.07, -0.05, -0.055, 0.225, 8), bola(0.062, 0.055, 0.07, 0.05, -0.055, 0.225, 8), bola(0.09, 0.05, 0.1, 0, -0.115, 0.15, 8), bola(0.05, 0.028, 0.03, -0.085, 0.085, 0.155, 8), bola(0.05, 0.028, 0.03, 0.085, 0.085, 0.155, 8)],
      [0xc86a62, bola(0.038, 0.026, 0.026, 0, -0.005, 0.285, 8)],
      [NEGRO, ...[-1, 1].flatMap((s) => [new THREE.SphereGeometry(0.065, 10, 8).scale(1, 1, 0.5).translate(s * 0.135, 0.15, -0.03), bola(0.036, 0.03, 0.02, s * 0.083, 0.045, 0.168, 8)]), bola(0.052, 0.01, 0.02, 0, -0.092, 0.262, 8), ...[-1, 1].flatMap((s) => [0, 1, 2].map((k) => bola(0.008, 0.008, 0.008, s * (0.06 + k * 0.016), -0.045 - (k % 2) * 0.02, 0.288 - k * 0.012, 4)))],
      [0xe0b078, ...[-1, 1].map((s) => new THREE.SphereGeometry(0.042, 8, 6).scale(1, 1, 0.4).translate(s * 0.135, 0.147, -0.005))],
    ),
    liso,
    n,
  );
  // Los ojos, verdes y encendidos: se ven en la penumbra.
  const ojos = new THREE.InstancedMesh(pieza([0xffffff, ...[-1, 1].map((s) => bola(0.025, 0.02, 0.014, s * 0.083, 0.045, 0.182, 8))]), new THREE.MeshBasicMaterial({ color: 0xc8f05a }), n);
  const muslos = new THREE.InstancedMesh(conPelo(new THREE.CylinderGeometry(0.1, 0.066, PATA + 0.04, 10).translate(0, -PATA / 2, 0), 1, 0.7), pelo, n * 4);
  const canas = new THREE.InstancedMesh(juntarConUv([conPelo(new THREE.CylinderGeometry(0.066, 0.052, PATA, 10).translate(0, -PATA / 2, 0), 1, 0.6), conPelo(bola(0.078, 0.05, 0.11, 0, 0, 0, 8).translate(0, -PATA, 0), 0.6, 0.4)]), pelo, n * 4);
  // La cola: larga, que cae y se levanta en la punta (negra: ahí la textura se tiñe con otra pieza).
  const curva = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.12, -0.22), new THREE.Vector3(0, -0.24, -0.46), new THREE.Vector3(0, -0.2, -0.68), new THREE.Vector3(0, -0.08, -0.8)]);
  const colas = new THREE.InstancedMesh(conPelo(new THREE.TubeGeometry(curva, 12, 0.036, 8), 2, 0.5), pelo, n);
  const puntas = new THREE.InstancedMesh(pieza([NEGRO, bola(0.045, 0.06, 0.06, 0, -0.08, -0.8, 8), bola(0.041, 0.041, 0.03, 0, -0.17, -0.71, 8)]), liso, n);
  const partes = [cuerpos, panzas, cabezas, caras, ojos, muslos, canas, colas, puntas];
  // Uno de cada cuatro, negro (el pelaje se oscurece y las rosetas casi no se ven).
  const tinte = new THREE.Color();
  jaguares.forEach((_, i) => {
    tinte.setHex(i % 4 === 2 ? 0x4a4038 : 0xffffff);
    for (const m of partes) if (m !== ojos) for (let k = 0; k < m.count / n; k++) m.setColorAt(i * (m.count / n) + k, tinte);
  });
  for (const m of partes) {
    m.frustumCulled = false; // se mueven: la caja calculada al crearlos no sirve
    m.castShadow = m !== ojos && m !== caras && m !== puntas;
  }
  const grupo = new THREE.Group();
  grupo.name = 'jaguares';
  grupo.add(...partes);

  const base = new THREE.Matrix4();
  const lomo = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const m = new THREE.Matrix4();
  const giro = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const pos = new THREE.Vector3();
  const uno = new THREE.Vector3(1, 1, 1);
  const antes = jaguares.map(() => ({ x: 0, z: 0, fase: 0, anda: 0, echa: 0, agacha: 0 }));
  let tAntes = 0;

  return {
    grupo,
    /** `desvios`: los del acecho del jugador (decisión 112); `cazador`: el que le persigue; `quieto`: el que está clavado porque lo mira. */
    actualizar(tiempo: number, desvios?: Desvios, cazador: number | null = null, quieto: number | null = null) {
      const dt = Math.min(Math.max(tiempo - tAntes, 0), 0.1);
      tAntes = tiempo;
      jaguares.forEach((c, i) => {
        const p = conDesvio(posicionJaguar(c, tiempo), desvios?.get(c.id));
        const a = antes[i]!;
        const v = dt > 0 ? Math.hypot(p.x - a.x, p.z - a.z) / dt : 0;
        a.x = p.x;
        a.z = p.z;
        const f = (r: number) => Math.min(dt * r, 1);
        const caza = cazador === c.id;
        const clavado = quieto === c.id;
        const anda = v > 0.12 && v < 25 && !clavado;
        a.anda += ((anda ? 1 : 0) - a.anda) * f(clavado ? 25 : 8);
        if (anda) a.fase += Math.min(v, 6) * dt * 4.2;
        a.echa += ((p.paso < 0 && !anda && !caza ? 1 : 0) - a.echa) * f(4);
        a.agacha += ((caza ? 1 : 0) - a.agacha) * f(7);
        const alto = DE_PIE - 0.345 * a.echa - 0.15 * a.agacha;
        const vaiven = Math.sin(a.fase * 2) * 0.012 * a.anda;
        base.compose(pos.set(p.x, p.y, p.z), giro.setFromEuler(euler.set(0, p.rumbo, 0)), uno);
        // Al acechar, los hombros más bajos que la grupa.
        lomo.multiplyMatrices(base, tmp.compose(pos.set(0, alto + 0.03 + vaiven, 0), giro.setFromEuler(euler.set(0.1 * a.agacha, 0, Math.sin(a.fase) * 0.03 * a.anda)), uno));
        cuerpos.setMatrixAt(i, lomo);
        panzas.setMatrixAt(i, lomo);
        // La cabeza: baja y adelantada al acechar; echado, alta y mirando alrededor.
        const mira = a.echa * Math.sin(tiempo * 0.6 + i * 2) * 0.5;
        m.compose(pos.set(0, 0.17 + 0.1 * a.echa - 0.12 * a.agacha, 0.7 + 0.03 * a.agacha), giro.setFromEuler(euler.set(0.1 - 0.12 * a.agacha + vaiven * 2, mira, 0, 'YXZ')), uno);
        tmp.multiplyMatrices(lomo, m);
        for (const q of [cabezas, caras, ojos]) q.setMatrixAt(i, tmp);
        // Las patas: el pie va por el suelo (adelante, por el aire) y el codo y la rodilla doblan lo que haga falta.
        PATAS.forEach(([x, z], j) => {
          const delante = z > 0;
          const u = a.fase + (j === 0 || j === 3 ? 0 : Math.PI);
          const pie = Math.sin(u) * 0.2 * a.anda + a.echa * (delante ? 0.32 : 0.12) + a.agacha * (delante ? 0.06 : -0.02);
          const alza = Math.max(Math.cos(u), 0) * 0.09 * a.anda;
          const cae = alto - 0.05 - alza;
          const d = Math.min(Math.hypot(pie, cae), PATA * 1.995);
          const va = Math.atan2(pie, cae);
          const dobla = Math.acos(d / (2 * PATA)) * (delante ? -1 : 1);
          m.compose(pos.set(x, alto, z), giro.setFromEuler(euler.set(-(va + dobla), 0, 0)), uno);
          muslos.setMatrixAt(i * 4 + j, tmp.multiplyMatrices(base, m));
          const t = va + dobla;
          m.compose(pos.set(x, alto - Math.cos(t) * PATA, z + Math.sin(t) * PATA), giro.setFromEuler(euler.set(-(va - dobla), 0, 0)), uno);
          canas.setMatrixAt(i * 4 + j, tmp.multiplyMatrices(base, m));
        });
        // La cola: de lado a lado; clavado, solo un latigazo de vez en cuando.
        const latigazo = clavado ? Math.max(Math.sin(tiempo * 2.6), 0) ** 6 * Math.sin(tiempo * 22) * 0.16 : Math.sin(tiempo * (caza ? 4 : 1.6) + i) * 0.3;
        m.compose(pos.set(0, 0.08, -0.56), giro.setFromEuler(euler.set(0.45 * a.echa + 0.25 * a.agacha, latigazo, 0)), uno);
        tmp.multiplyMatrices(lomo, m);
        colas.setMatrixAt(i, tmp);
        puntas.setMatrixAt(i, tmp);
      });
      for (const x of partes) x.instanceMatrix.needsUpdate = true;
    },
  };
}
