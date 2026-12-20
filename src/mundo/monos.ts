/*
 * Los MONOS de Marrakech que se ven (decisión 144): macacos de pelo pardo, la
 * cara sonrosada y sin cola. CORREN a cuatro patas, a galope, con el lomo que
 * se arquea; y al parar se SIENTAN, miran a los lados y, de vez en cuando, se
 * rascan la cabeza. El gigante (decisión 141) además SALTA hacia ti con los
 * brazos en alto. Los brazos y las patas doblan por el codo y la rodilla.
 * Todos con instancias: 7 llamadas de dibujo (el color va por mono). Dónde
 * está cada uno y cómo va su carrerita sale de reglas/monos.ts (y el acecho,
 * de reglas/acecho.ts); esto solo dibuja.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { conDesvio, type Desvios } from '../reglas/acecho.ts';
import { posicionMono, type Mono, type PosicionMono } from '../reglas/monos.ts';

const PELAJES = [0xb58a56, 0x9c7a52, 0xc29a68, 0xa8804e];

/** Lo largo del lomo (de la cadera a los hombros), del brazo, el antebrazo, el muslo y la pierna (m). */
const LOMO = 0.4;
const BRAZO = 0.22;
const ANTEBRAZO = 0.24;
const MUSLO = 0.22;
const PIERNA = 0.23;

/** Una pieza con su tono (se multiplica por el color de cada mono; `luz`, más de 1: más clara que su pelo). */
function tono(g: THREE.BufferGeometry, t: number, luz = 1): THREE.BufferGeometry {
  const p = g.index ? g.toNonIndexed() : g;
  p.deleteAttribute('uv');
  const c = new THREE.Color(t).multiplyScalar(luz);
  const n = p.attributes.position!.count;
  const color = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(color, i * 3);
  p.setAttribute('color', new THREE.BufferAttribute(color, 3));
  return p;
}
const bola = (rx: number, ry: number, rz: number, x: number, y: number, z: number, lados = 10) => new THREE.SphereGeometry(1, lados, Math.max(lados - 4, 4)).scale(rx, ry, rz).translate(x, y, z);

/** Una postura: lo que se inclina el lomo (0, de pie; π/2, a cuatro patas), lo alta que va la cadera y dónde van las manos y los pies (y, z; desde el suelo, bajo la cadera). */
interface Postura {
  inclina: number;
  cadera: number;
  mano1Y: number;
  mano1Z: number;
  mano2Y: number;
  mano2Z: number;
  pie1Y: number;
  pie1Z: number;
  pie2Y: number;
  pie2Z: number;
  cabeza: number;
}

/** Sentado: el lomo casi derecho, las rodillas dobladas delante y las manos en el suelo; `rasca` (0-1): una mano, a la cabeza. */
function sentado(rasca: number, t: number): Postura {
  const r = rasca * (0.86 + Math.sin(t * 22) * 0.025);
  return { inclina: 0.3, cadera: 0.17, mano1Y: 0.05 + (1 - rasca) * 0 + r * 0.95, mano1Z: 0.34 - rasca * 0.14, mano2Y: 0.05, mano2Z: 0.36, pie1Y: 0.03, pie1Z: 0.3, pie2Y: 0.03, pie2Z: 0.32, cabeza: 0.05 };
}
/** Al galope: los pies empujan juntos y las manos recogen delante; `f`, la fase de la zancada (vueltas). */
function galope(f: number): Postura {
  const a = f * Math.PI * 2;
  const pata = (fase: number, medio: number): [number, number] => [Math.max(Math.sin(a + fase), 0) * 0.14, medio + Math.cos(a + fase) * 0.24];
  const [m1y, m1z] = pata(0, LOMO * 0.98);
  const [m2y, m2z] = pata(0.5, LOMO * 0.98);
  const [p1y, p1z] = pata(Math.PI * 0.95, 0.02);
  const [p2y, p2z] = pata(Math.PI * 1.1, 0.02);
  return { inclina: 1.46 + Math.sin(a) * 0.14, cadera: 0.39 + Math.sin(a + 1) * 0.035, mano1Y: m1y, mano1Z: m1z, mano2Y: m2y, mano2Z: m2z, pie1Y: p1y, pie1Z: p1z, pie2Y: p2y, pie2Z: p2z, cabeza: -0.25 };
}
/** El salto del gigante (`b`, de 0 a 1): encogido, se estira hacia ti con los brazos en alto y vuelve a encogerse. */
function salto(b: number): Postura {
  const s = Math.sin(Math.PI * b);
  return { inclina: 0.35 + 0.25 * s, cadera: 0.3 + 0.16 * s, mano1Y: 0.45 + 0.75 * s, mano1Z: 0.35 + 0.2 * s, mano2Y: 0.4 + 0.72 * Math.sin(Math.PI * Math.max(b * 1.15 - 0.15, 0)), mano2Z: 0.42 + 0.12 * s, pie1Y: 0.04, pie1Z: 0.26 - 0.42 * s, pie2Y: 0.06, pie2Z: 0.22 - 0.3 * s, cabeza: 0 };
}

/** `grande`: cómo va el mono gigante (decisión 141); con él, se dibuja ahí y a su tamaño. */
export function crearMonos(monos: readonly Mono[], grande?: PosicionMono & { tamano: number; salta: number }) {
  const n = monos.length;
  const pelo = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  const CLARO = 0xfff0d6;
  // El cuerpo, de pie y con la cadera en el origen: las ancas, el pecho ancho de pelo largo y la barriga clara.
  const cuerpo = mergeGeometries([
    tono(bola(0.15, 0.16, 0.15, 0, 0.02, 0), 0xffffff),
    tono(bola(0.145, 0.25, 0.135, 0, 0.2, 0), 0xffffff),
    tono(bola(0.17, 0.16, 0.15, 0, 0.35, 0.01), 0xf4e2cc),
    tono(bola(0.11, 0.2, 0.06, 0, 0.2, 0.1), CLARO),
    tono(bola(0.07, 0.05, 0.04, 0, -0.06, -0.12, 8), 0xf0a8a8, 1.4),
  ]);
  // La cabeza, mirando a +z: el casco de pelo, la cara pelada y sonrosada, la ceja, los ojos claros, el morro y las orejas.
  const cabeza = mergeGeometries([
    tono(bola(0.135, 0.135, 0.13, 0, 0.02, -0.01), 0xffffff),
    tono(bola(0.15, 0.11, 0.09, 0, -0.035, -0.015), 0xf4e2cc),
    tono(bola(0.092, 0.1, 0.06, 0, -0.01, 0.085), 0xffc4a8, 1.7),
    tono(bola(0.062, 0.05, 0.065, 0, -0.06, 0.125), 0xffbca0, 1.7),
    tono(bola(0.1, 0.022, 0.03, 0, 0.055, 0.125, 8), 0xd8b48c),
    tono(bola(0.034, 0.006, 0.02, 0, -0.078, 0.178, 6), 0x7a3a34),
    ...[-1, 1].flatMap((s) => [
      tono(bola(0.022, 0.022, 0.014, s * 0.04, 0.022, 0.138, 8), 0xffd890),
      tono(bola(0.011, 0.012, 0.01, s * 0.04, 0.022, 0.15, 6), 0x1a1210),
      tono(bola(0.007, 0.006, 0.006, s * 0.015, -0.045, 0.188, 5), 0x5a302a),
      tono(bola(0.02, 0.04, 0.034, s * 0.135, 0.01, 0, 8), 0xffc0a4, 1.6),
    ]),
  ]);
  const palo = (r0: number, r1: number, largo: number) => mergeGeometries([new THREE.CylinderGeometry(r0, r1, largo, 6, 1, true).translate(0, -largo / 2, 0), new THREE.SphereGeometry(r0, 6, 4)].map((g) => tono(g, 0xffffff)));
  const brazo = palo(0.06, 0.045, BRAZO);
  const antebrazo = mergeGeometries([palo(0.047, 0.03, ANTEBRAZO), tono(bola(0.034, 0.024, 0.055, 0, -ANTEBRAZO, 0.025, 8), 0x8a5a4a)]);
  const muslo = palo(0.08, 0.055, MUSLO);
  const pierna = palo(0.055, 0.032, PIERNA);
  const pie = tono(bola(0.036, 0.022, 0.085, 0, 0, 0.045, 8), 0x8a5a4a);

  const crear = (g: THREE.BufferGeometry, veces: number) => new THREE.InstancedMesh(g, pelo, n * veces);
  const cuerpos = crear(cuerpo, 1);
  const cabezas = crear(cabeza, 1);
  const brazos = crear(brazo, 2);
  const antebrazos = crear(antebrazo, 2);
  const muslos = crear(muslo, 2);
  const piernas = crear(pierna, 2);
  const pies = crear(pie, 2);
  const deUno = [cuerpos, cabezas];
  const deDos = [brazos, antebrazos, muslos, piernas, pies];
  const partes = [...deUno, ...deDos];
  const color = new THREE.Color();
  monos.forEach((c, i) => {
    color.setHex(PELAJES[c.id % PELAJES.length]!);
    for (const m of deUno) m.setColorAt(i, color);
    for (const m of deDos) for (let k = 0; k < 2; k++) m.setColorAt(i * 2 + k, color);
  });
  for (const m of partes) {
    m.frustumCulled = false; // se mueven: la caja calculada al crearlos no sirve
    m.castShadow = true;
  }
  const grupo = new THREE.Group();
  grupo.name = 'monos';
  grupo.add(...partes);

  const base = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const m = new THREE.Matrix4();
  const giro = new THREE.Quaternion();
  const ejeY = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const tam = new THREE.Vector3(1, 1, 1).multiplyScalar(grande?.tamano ?? 1);
  const posturas: Postura[] = monos.map(() => sentado(0, 0));
  /** Los metros corridos por cada uno: marcan la zancada (la pata no patina). */
  const andado = monos.map(() => 0);
  const donde = monos.map(() => ({ x: 0, z: 0 }));
  let antes = -1;

  /** Un brazo o una pata de dos huesos, del (y0, z0) al (y1, z1), en el plano del costado `x`. `dobla`: hacia dónde va el codo o la rodilla (+1, delante). Devuelve dónde acaba. */
  function miembro(a: THREE.InstancedMesh, b: THREE.InstancedMesh, i: number, x: number, y0: number, z0: number, y1: number, z1: number, l1: number, l2: number, dobla: number): [number, number] {
    const dy = y1 - y0;
    const dz = z1 - z0;
    const d = Math.min(Math.max(Math.hypot(dy, dz), Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.002);
    const recta = Math.atan2(dz, -dy);
    const abre = Math.acos(Math.min(Math.max((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1), 1));
    const g1 = recta + abre * dobla;
    const codoY = y0 - Math.cos(g1) * l1;
    const codoZ = z0 + Math.sin(g1) * l1;
    const finY = y0 - Math.cos(recta) * d;
    const finZ = z0 + Math.sin(recta) * d;
    m.makeRotationX(-g1).setPosition(x, y0, z0);
    a.setMatrixAt(i, tmp.multiplyMatrices(base, m));
    m.makeRotationX(-Math.atan2(finZ - codoZ, codoY - finY)).setPosition(x, codoY, codoZ);
    b.setMatrixAt(i, tmp.multiplyMatrices(base, m));
    return [finY, finZ];
  }

  return {
    grupo,
    /** `desvios`: los del acecho del jugador (decisión 112), si alguno ha salido de su recta a por él. */
    actualizar(tiempo: number, desvios?: Desvios) {
      const dt = Math.min(Math.max(tiempo - antes, 0), 0.1);
      antes = tiempo;
      monos.forEach((c, i) => {
        const p = grande ?? conDesvio(posicionMono(c, tiempo), desvios?.get(c.id));
        const s = donde[i]!;
        andado[i]! += Math.min(Math.hypot(p.x - s.x, p.z - s.z), 0.5);
        s.x = p.x;
        s.z = p.z;
        const salta = grande ? grande.salta : -1;
        const corre = !grande && p.carrera >= 0;
        // De una postura a la otra, deprisa pero sin saltar de golpe. Se rasca un rato sí y otro no.
        const rasca = Math.sin(tiempo * 0.9 + i * 2.1) > 0.55 ? 1 : 0;
        const va = salta >= 0 ? salto(salta) : corre ? galope(andado[i]! / 1.15) : sentado(rasca, tiempo);
        const q = posturas[i]!;
        const f = 1 - Math.exp(-dt * (corre ? 24 : 12));
        for (const k of Object.keys(va) as (keyof Postura)[]) q[k] += (va[k] - q[k]) * f;
        const quieto = !corre && salta < 0;
        const mira = quieto ? Math.sin(tiempo * 1.3 + i * 1.7) * 0.6 : 0;
        giro.setFromAxisAngle(ejeY, p.rumbo);
        base.compose(pos.set(p.x, p.y, p.z), giro, tam);
        const cadera = q.cadera + (quieto ? Math.sin(tiempo * 3 + i) * 0.006 : 0);
        m.makeRotationX(q.inclina).setPosition(0, cadera, 0);
        cuerpos.setMatrixAt(i, tmp.multiplyMatrices(base, m));
        const [cos, sin] = [Math.cos(q.inclina), Math.sin(q.inclina)];
        // La cabeza, por delante de los hombros y mirando al frente.
        m.makeRotationY(mira).setPosition(0, cadera + cos * (LOMO + 0.17) + sin * 0.1, sin * (LOMO + 0.13) + cos * 0.05);
        cabezas.setMatrixAt(i, tmp.multiplyMatrices(base, m));
        const [hombroY, hombroZ] = [cadera + cos * (LOMO - 0.03), sin * (LOMO - 0.03)];
        for (let k = 0; k < 2; k++) {
          const lado = k === 0 ? -1 : 1;
          const mano = k === 0 ? ([q.mano1Y, q.mano1Z] as const) : ([q.mano2Y, q.mano2Z] as const);
          const pata = k === 0 ? ([q.pie1Y, q.pie1Z] as const) : ([q.pie2Y, q.pie2Z] as const);
          miembro(brazos, antebrazos, i * 2 + k, lado * 0.155, hombroY, hombroZ, mano[0] + 0.03, mano[1], BRAZO, ANTEBRAZO, -1);
          const [y, z] = miembro(muslos, piernas, i * 2 + k, lado * 0.115, cadera, 0, pata[0] + 0.03, pata[1], MUSLO, PIERNA, 1);
          m.makeRotationX(q.inclina > 1 ? pata[0] * 3 : 0).setPosition(lado * 0.115, y - 0.008, z);
          pies.setMatrixAt(i * 2 + k, tmp.multiplyMatrices(base, m));
        }
      });
      for (const x of partes) x.instanceMatrix.needsUpdate = true;
    },
  };
}
