/*
 * Los CANGUROS de Sídney que se ven (decisión 140): rojizos o grises, con la
 * barriga clara, las orejas largas, los bracitos recogidos, las patas de atrás
 * enormes y la cola gorda. En el suelo se quedan AGAZAPADOS, con las patas
 * dobladas, el pie largo plano y la cola apoyada; al brincar se estiran hacia
 * delante, empujan con las patas hacia atrás, las traen adelante para caer y
 * la cola sube y baja para equilibrarse. Todos con instancias: 8 llamadas de
 * dibujo (el color va por canguro). Dónde está cada uno y cómo va su brinco
 * sale de reglas/canguros.ts (y el acecho, de reglas/acecho.ts); esto solo
 * dibuja.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { conDesvio, type Desvios } from '../reglas/acecho.ts';
import { posicionCanguro, type Canguro, type PosicionCanguro } from '../reglas/canguros.ts';

const PELAJES = [0xa87656, 0x94867a, 0xb88a66, 0x86786e];

/** Lo largo del muslo, de la pierna y del pie (m); lo alto del tobillo con el pie plano. */
const MUSLO = 0.42;
const PIERNA = 0.5;
const PIE = 0.5;
const TOBILLO = 0.07;
const COLA = [0.55, 0.55] as const;

/** Una pieza con su tono (se multiplica por el color de cada canguro). */
function tono(g: THREE.BufferGeometry, t: number): THREE.BufferGeometry {
  const p = g.index ? g.toNonIndexed() : g;
  p.deleteAttribute('uv');
  const c = new THREE.Color(t);
  const n = p.attributes.position!.count;
  const color = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(color, i * 3);
  p.setAttribute('color', new THREE.BufferAttribute(color, 3));
  return p;
}
const bola = (rx: number, ry: number, rz: number, x: number, y: number, z: number, lados = 12) => new THREE.SphereGeometry(1, lados, 8).scale(rx, ry, rz).translate(x, y, z);

/** Una postura: lo que se inclina el cuerpo, lo alta que va la cadera, dónde va el tobillo respecto a ella, cómo va el pie y los dos tramos de la cola (rad; 0 = recta hacia atrás, positivo hacia abajo). */
interface Postura {
  inclina: number;
  cadera: number;
  pieZ: number;
  pieY: number;
  puntera: number;
  cola: number;
  colaPunta: number;
}
const AGAZAPADO: Postura = { inclina: 0.62, cadera: 0.56, pieZ: -0.16, pieY: 0, puntera: 0, cola: 0.72, colaPunta: 0.12 };

/** La postura en el aire, según va el brinco (0 al despegar, 1 al caer). */
function enElAire(b: number): Postura {
  const s = b * b * (3 - 2 * b);
  return { inclina: 1.12 - 0.3 * s, cadera: 0.66 + 0.1 * Math.sin(Math.PI * b), pieZ: -0.62 + 1.02 * s, pieY: 0.26 * Math.sin(Math.PI * b), puntera: 1.15 - 1.4 * s, cola: 0.28 - 0.55 * Math.sin(Math.PI * b), colaPunta: -0.3 + 0.5 * s };
}

/** `grande`: cómo va el canguro gigante (decisión 141); con él, se dibuja ahí y a su tamaño. */
export function crearCanguros(canguros: Canguro[], grande?: PosicionCanguro & { tamano: number }) {
  const n = canguros.length;
  const pelo = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  const CLARO = 0xfff0dc;
  // El cuerpo, de pie y con la cadera en el origen: las ancas anchas, el pecho estrecho, la barriga clara y el cuello.
  const cuerpo = mergeGeometries([
    tono(bola(0.27, 0.36, 0.29, 0, 0.08, 0), 0xffffff),
    tono(bola(0.2, 0.36, 0.21, 0, 0.48, 0.03), 0xffffff),
    tono(bola(0.2, 0.4, 0.2, 0, 0.26, 0.12), CLARO),
    tono(new THREE.CylinderGeometry(0.075, 0.13, 0.34, 8).rotateX(0.2).translate(0, 0.86, 0.06), 0xffffff),
  ]);
  // La cabeza, mirando a +z: el morro fino y oscuro, los ojos y las orejas largas, rosadas por dentro.
  const cabeza = mergeGeometries([
    tono(bola(0.115, 0.125, 0.15, 0, 0, 0.02), 0xffffff),
    tono(new THREE.CylinderGeometry(0.05, 0.1, 0.24, 8).rotateX(Math.PI / 2).translate(0, -0.035, 0.22), 0xffffff),
    tono(bola(0.05, 0.045, 0.035, 0, -0.025, 0.34, 8), 0x2a2020),
    ...[-1, 1].flatMap((s) => [
      tono(bola(0.02, 0.028, 0.024, s * 0.1, 0.03, 0.11, 6), 0x140e0e),
      tono(bola(0.05, 0.16, 0.028, 0, 0.15, 0, 8).rotateZ(-s * 0.3).translate(s * 0.065, 0.06, -0.06), 0xffffff),
      tono(bola(0.028, 0.12, 0.02, 0, 0.15, 0.018, 8).rotateZ(-s * 0.3).translate(s * 0.065, 0.06, -0.06), 0xffc0b0),
    ]),
  ]);
  const brazo = mergeGeometries([tono(new THREE.CylinderGeometry(0.045, 0.035, 0.26, 6).translate(0, -0.13, 0), 0xffffff), tono(new THREE.CylinderGeometry(0.035, 0.028, 0.2, 6).rotateX(-1.2).translate(0, -0.27, 0.09), 0xffffff), tono(bola(0.04, 0.04, 0.05, 0, -0.31, 0.19, 6), 0x4a3630)]);
  const muslo = tono(new THREE.CylinderGeometry(0.15, 0.085, MUSLO, 8).translate(0, -MUSLO / 2, 0), 0xffffff);
  const pierna = tono(new THREE.CylinderGeometry(0.075, 0.045, PIERNA, 6).translate(0, -PIERNA / 2, 0), 0xffffff);
  const pie = mergeGeometries([tono(new THREE.BoxGeometry(0.11, 0.08, PIE - 0.1).translate(0, -0.03, PIE / 2 - 0.11), 0xd8c0b0), tono(new THREE.BoxGeometry(0.08, 0.06, 0.14).translate(0, -0.04, PIE - 0.11), 0x4a3630)]);
  // La cola, hacia −z desde el origen: gorda por la raíz y fina por la punta.
  const cola1 = tono(new THREE.CylinderGeometry(0.085, 0.15, COLA[0], 8).rotateX(-Math.PI / 2).translate(0, 0, -COLA[0] / 2), 0xffffff);
  const cola2 = tono(mergeGeometries([new THREE.CylinderGeometry(0.035, 0.085, COLA[1], 8).rotateX(-Math.PI / 2).translate(0, 0, -COLA[1] / 2), new THREE.SphereGeometry(0.085, 8, 6)]), 0xffffff);

  const crear = (g: THREE.BufferGeometry, veces: number) => new THREE.InstancedMesh(g, pelo, n * veces);
  const cuerpos = crear(cuerpo, 1);
  const cabezas = crear(cabeza, 1);
  const brazos = crear(brazo, 2);
  const muslos = crear(muslo, 2);
  const piernas = crear(pierna, 2);
  const pies = crear(pie, 2);
  const colas1 = crear(cola1, 1);
  const colas2 = crear(cola2, 1);
  const deUno = [cuerpos, cabezas, colas1, colas2];
  const deDos = [brazos, muslos, piernas, pies];
  const partes = [...deUno, ...deDos];
  const color = new THREE.Color();
  canguros.forEach((c, i) => {
    color.setHex(PELAJES[c.id % PELAJES.length]!);
    for (const m of deUno) m.setColorAt(i, color);
    for (const m of deDos) for (let k = 0; k < 2; k++) m.setColorAt(i * 2 + k, color);
  });
  for (const m of partes) {
    m.frustumCulled = false; // se mueven: la caja calculada al crearlos no sirve
    m.castShadow = true;
  }
  const grupo = new THREE.Group();
  grupo.name = 'canguros';
  grupo.add(...partes);

  const base = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const m = new THREE.Matrix4();
  const giro = new THREE.Quaternion();
  const ejeY = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const uno = new THREE.Vector3(1, 1, 1).multiplyScalar(grande?.tamano ?? 1);
  const posturas: Postura[] = canguros.map(() => ({ ...AGAZAPADO }));
  let antes = -1;

  return {
    grupo,
    /** `desvios`: los del acecho del jugador (decisión 112), si alguno ha salido de su recta a por él. */
    actualizar(tiempo: number, desvios?: Desvios) {
      const dt = Math.min(Math.max(tiempo - antes, 0), 0.1);
      antes = tiempo;
      canguros.forEach((c, i) => {
        const p = grande ?? conDesvio(posicionCanguro(c, tiempo), desvios?.get(c.id));
        const volando = p.brinco >= 0;
        // De una postura a la otra, deprisa pero sin saltar de golpe (al caer se encoge; al final de la pausa se estira).
        const va = volando ? enElAire(p.brinco) : AGAZAPADO;
        const q = posturas[i]!;
        const f = 1 - Math.exp(-dt * (volando ? 26 : 13));
        for (const k of Object.keys(va) as (keyof Postura)[]) q[k] += (va[k] - q[k]) * f;
        // Agazapado, respira y mira a los lados.
        const respira = volando ? 0 : Math.sin(tiempo * 3 + i * 2) * 0.012;
        const mira = volando ? 0 : Math.sin(tiempo * 1.1 + i * 1.7) * 0.35;
        giro.setFromAxisAngle(ejeY, p.rumbo);
        base.compose(pos.set(p.x, p.y + p.salto, p.z), giro, uno);
        const cadera = q.cadera + respira;
        m.makeRotationX(q.inclina).setPosition(0, cadera, 0);
        cuerpos.setMatrixAt(i, tmp.multiplyMatrices(base, m));
        // La cabeza, en la punta del cuello y siempre mirando al frente.
        const alto = 1.04;
        m.makeRotationY(mira).setPosition(0, cadera + Math.cos(q.inclina) * alto + 0.04, Math.sin(q.inclina) * alto + 0.06);
        cabezas.setMatrixAt(i, tmp.multiplyMatrices(base, m));
        // La cola: de la cadera hacia atrás, en dos tramos.
        const [y0, z0] = [cadera + 0.02, -0.2];
        m.makeRotationX(-q.cola).setPosition(0, y0, z0);
        colas1.setMatrixAt(i, tmp.multiplyMatrices(base, m));
        m.makeRotationX(-q.colaPunta).setPosition(0, y0 - Math.sin(q.cola) * COLA[0], z0 - Math.cos(q.cola) * COLA[0]);
        colas2.setMatrixAt(i, tmp.multiplyMatrices(base, m));
        for (let k = 0; k < 2; k++) {
          const x = k === 0 ? -0.2 : 0.2;
          // Los bracitos, colgando del pecho.
          m.makeRotationX(0.15 - q.inclina * 0.25).setPosition(x * 0.95, cadera + Math.cos(q.inclina) * 0.66, Math.sin(q.inclina) * 0.66 + 0.06);
          brazos.setMatrixAt(i * 2 + k, tmp.multiplyMatrices(base, m));
          // Las patas: de la cadera al tobillo, con la rodilla hacia delante.
          const dy = TOBILLO + q.pieY - cadera;
          const d = Math.min(Math.hypot(q.pieZ, dy), MUSLO + PIERNA - 0.001);
          const recta = Math.atan2(q.pieZ, -dy);
          const abre = Math.acos(Math.min(Math.max((MUSLO * MUSLO + d * d - PIERNA * PIERNA) / (2 * MUSLO * d), -1), 1));
          const a = recta + abre;
          const rodillaZ = Math.sin(a) * MUSLO;
          const rodillaY = cadera - Math.cos(a) * MUSLO;
          const b = Math.atan2(Math.sin(recta) * d - rodillaZ, rodillaY - (cadera - Math.cos(recta) * d));
          m.makeRotationX(-a).setPosition(x, cadera, 0);
          muslos.setMatrixAt(i * 2 + k, tmp.multiplyMatrices(base, m));
          m.makeRotationX(-b).setPosition(x, rodillaY, rodillaZ);
          piernas.setMatrixAt(i * 2 + k, tmp.multiplyMatrices(base, m));
          m.makeRotationX(q.puntera).setPosition(x, cadera - Math.cos(recta) * d, Math.sin(recta) * d);
          pies.setMatrixAt(i * 2 + k, tmp.multiplyMatrices(base, m));
        }
      });
      for (const x of partes) x.instanceMatrix.needsUpdate = true;
    },
  };
}
