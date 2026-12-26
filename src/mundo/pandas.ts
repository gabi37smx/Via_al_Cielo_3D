/*
 * Los PANDAS de China que se ven (decisión 151): blancos y negros, gordos y
 * tranquilos, con los parches de los ojos caídos. Andan balanceándose; cuando
 * paran, SE SIENTAN y mordisquean una caña de bambú. Antes de rodar se hacen
 * una BOLA que tiembla (el aviso) y luego ruedan. Todo con instancias. Dónde
 * está cada uno sale de reglas/pandas.ts (y el acecho, de reglas/acecho.ts);
 * esto solo dibuja.
 */
import * as THREE from 'three';
import { conDesvio, type Desvios } from '../reglas/acecho.ts';
import { posicionPanda, type Panda, type Rodar } from '../reglas/pandas.ts';
import { barra, fundir, mate } from './formas.ts';

const BLANCO = 0xf6f3ea;
const NEGRO = 0x1d1c20;
const bola = (r: number, x: number, y: number, z: number, ex = 1, ey = 1, ez = 1) => new THREE.SphereGeometry(r, r > 0.2 ? 14 : 8, r > 0.2 ? 10 : 6).scale(ex, ey, ez).translate(x, y, z);
/** Junta piezas de varios colores en una geometría con el color en los vértices. */
const pieza = (...p: [number, ...THREE.BufferGeometry[]][]) => fundir(p.flatMap(([c, ...g]) => g.map((x) => new THREE.Mesh(x, mate(c))))).geometry;

/** El centro del cuerpo, de pie (m sobre el suelo), y el radio hecho una bola. */
const LOMO = 0.52;
const BOLA = 0.47;
/** De dónde salen las patas, desde el centro del cuerpo: [x, z]. */
const PATAS: readonly (readonly [number, number])[] = [
  [-0.24, 0.3],
  [0.24, 0.3],
  [-0.24, -0.32],
  [0.24, -0.32],
];

const oreja = (s: number) => bola(0.095, s * 0.2, 0.22, -0.02, 1, 1, 0.6);
const parche = (s: number) => new THREE.SphereGeometry(0.085, 10, 8).scale(0.8, 1.2, 0.5).rotateZ(-s * 0.5).translate(s * 0.115, 0.045, 0.2);
/** La cabeza, con el centro en su nuca: mira a +z. */
const geoCabeza = () =>
  pieza(
    [BLANCO, bola(0.27, 0, 0, 0.02, 1.08, 0.95, 0.95), bola(0.12, 0, -0.08, 0.23, 1.15, 0.85, 0.9)],
    [NEGRO, oreja(-1), oreja(1), parche(-1), parche(1), bola(0.04, 0, -0.045, 0.335, 1.3, 0.8, 0.8)],
    [0xffffff, ...[-1, 1].map((s) => bola(0.017, s * 0.11, 0.065, 0.247))],
  );

export function crearPandas(pandas: Panda[]) {
  const n = pandas.length;
  const pelo = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  // El cuerpo a lo largo de z: la grupa y la barriga blancas; los hombros, negros.
  const cuerpos = new THREE.InstancedMesh(pieza([BLANCO, bola(0.42, 0, 0, -0.1, 1, 0.98, 1.24), bola(0.08, 0, 0.12, -0.62)], [NEGRO, bola(0.375, 0, 0.01, 0.27, 1.03, 1, 0.62)]), pelo, n);
  const cabezas = new THREE.InstancedMesh(geoCabeza(), pelo, n);
  const patas = new THREE.InstancedMesh(pieza([NEGRO, new THREE.CylinderGeometry(0.125, 0.115, 0.36, 10).translate(0, -0.18, 0), bola(0.13, 0, -0.37, 0.04, 1, 0.6, 1.25)]), pelo, n * 4);
  const cana = new THREE.InstancedMesh(pieza([0x7aa83e, barra([-0.3, 0, 0], [0.34, 0.1, 0], 0.022)], [0x4c8a40, new THREE.ConeGeometry(0.05, 0.24, 4).scale(1, 1, 0.3).rotateZ(-1).translate(0.4, 0.17, 0), new THREE.ConeGeometry(0.05, 0.2, 4).scale(1, 1, 0.3).rotateZ(-2.2).translate(0.36, 0.02, 0)]), pelo, n);
  // Hecho una bola: blanca, con la franja negra de los hombros y las patas, y la cabeza metida.
  const bolas = new THREE.InstancedMesh(
    pieza(
      [BLANCO, bola(BOLA, 0, 0, 0)],
      [NEGRO, new THREE.TorusGeometry(BOLA - 0.09, 0.115, 8, 22).rotateY(Math.PI / 2).scale(1.5, 1, 1), bola(0.12, -0.24, 0.3, -0.24), bola(0.12, 0.24, 0.3, -0.24), bola(0.09, -0.2, -0.14, 0.38), bola(0.09, 0.2, -0.14, 0.38), bola(0.085, -0.22, 0.12, 0.38, 1, 1, 0.6), bola(0.085, 0.22, 0.12, 0.38, 1, 1, 0.6)],
    ),
    pelo,
    n,
  );
  const partes = [cuerpos, cabezas, patas, cana, bolas];
  for (const m of partes) {
    m.frustumCulled = false; // se mueven: la caja calculada al crearlos no sirve
    m.castShadow = true;
  }
  const grupo = new THREE.Group();
  grupo.name = 'pandas';
  grupo.add(...partes);

  const base = new THREE.Matrix4();
  const lomo = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const m = new THREE.Matrix4();
  const giro = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const pos = new THREE.Vector3();
  const tam = new THREE.Vector3();
  /** Dónde estaba cada uno el fotograma anterior, cómo va su paso y su postura (sentado, hecho una bola) y lo que ha rodado. */
  const antes = pandas.map(() => ({ x: 0, z: 0, fase: 0, anda: 0, sienta: 0, bola: 0, gira: 0 }));
  let tAntes = 0;

  return {
    grupo,
    /** `desvios`: los del acecho del jugador (decisión 112); `rodar`: el suyo, si alguno se hace una bola o rueda. */
    actualizar(tiempo: number, desvios?: Desvios, rodar?: Rodar) {
      const dt = Math.min(Math.max(tiempo - tAntes, 0), 0.1);
      tAntes = tiempo;
      pandas.forEach((c, i) => {
        const desvio = desvios?.get(c.id);
        let p = conDesvio(posicionPanda(c, tiempo), desvio);
        const suyo = rodar && rodar.fase !== 'nada' && rodar.panda === c.id ? rodar : null;
        const rueda = suyo?.fase === 'rueda';
        if (rueda) p = { ...p, x: suyo.x, y: suyo.y, z: suyo.z, rumbo: Math.atan2(suyo.x1 - suyo.x0, suyo.z1 - suyo.z0) };
        const a = antes[i]!;
        const paso = Math.hypot(p.x - a.x, p.z - a.z);
        const v = dt > 0 ? paso / dt : 0;
        a.x = p.x;
        a.z = p.z;
        const f = (r: number) => Math.min(dt * r, 1);
        const anda = v > 0.15 && v < 25 && !suyo;
        a.anda += ((anda ? 1 : 0) - a.anda) * f(8);
        if (anda) a.fase += Math.min(v, 6) * dt * 5.5;
        a.sienta += ((p.paso < 0 && !anda && !suyo ? 1 : 0) - a.sienta) * f(5);
        a.bola += ((suyo ? 1 : 0) - a.bola) * f(suyo ? 11 : 6);
        a.gira = rueda ? a.gira + Math.min(paso, 1) / BOLA : a.gira * (1 - f(8));
        base.compose(pos.set(p.x, p.y, p.z), giro.setFromEuler(euler.set(0, p.rumbo, 0)), tam.set(1, 1, 1));
        // De pie (o sentado) y hecho una bola: uno encoge mientras crece la otra.
        const k = Math.max(1 - a.bola * 1.3, 0.001);
        const q = Math.max(a.bola * 1.3 - 0.3, 0.001);
        const s = a.sienta;
        // El cuerpo: al andar se balancea; sentado, se pone de pie sobre la grupa.
        const balanceo = Math.sin(a.fase) * 0.07 * a.anda;
        lomo.multiplyMatrices(base, tmp.compose(pos.set(0, LOMO * k + s * 0.02 + Math.abs(Math.sin(a.fase)) * 0.03 * a.anda, -s * 0.05), giro.setFromEuler(euler.set(-s * 1.12, 0, balanceo)), tam.setScalar(k)));
        cuerpos.setMatrixAt(i, lomo);
        // La cabeza: delante y algo baja al andar; sentado, arriba y mirando al frente, masticando.
        const mastica = s * Math.sin(tiempo * 9 + i) * 0.05;
        m.compose(pos.set(0, 0.13 + s * 0.12, 0.6 - s * 0.03), giro.setFromEuler(euler.set(0.1 + s * 1.05 + mastica, Math.sin(a.fase * 0.5) * 0.12 * a.anda, s * Math.sin(tiempo * 0.7 + i) * 0.12)), tam.set(1, 1, 1));
        cabezas.setMatrixAt(i, tmp.multiplyMatrices(lomo, m));
        // Las patas: al andar, en diagonal; sentado, las de atrás hacia delante y las de delante sujetan la caña.
        PATAS.forEach(([x, z], j) => {
          const delante = z > 0;
          const diagonal = x < 0 === delante ? 0 : Math.PI;
          const anda1 = Math.sin(a.fase + diagonal) * 0.5 * a.anda;
          const sentado = delante ? 0.55 : -0.5;
          m.compose(pos.set(x * (1 + s * 0.15), -0.13, z + (delante ? 0 : s * 0.12)), giro.setFromEuler(euler.set(anda1 - s * sentado + s * (delante ? 0.35 : 0), 0, delante ? -Math.sign(x) * s * 0.45 : Math.sign(x) * s * 0.35)), tam.set(1, 1, 1));
          patas.setMatrixAt(i * 4 + j, tmp.multiplyMatrices(lomo, m));
        });
        // La caña, delante de la boca, solo sentado.
        m.compose(pos.set(0.06, 0.62 + Math.sin(tiempo * 4.5 + i) * 0.02, 0.5), giro.setFromEuler(euler.set(0, 0.3, 0.12)), tam.setScalar(Math.max(s - a.bola, 0.001)));
        cana.setMatrixAt(i, tmp.multiplyMatrices(base, m));
        // La bola: antes de rodar, tiembla; rodando, gira hacia delante.
        const tiembla = suyo?.fase === 'bola' ? Math.sin(tiempo * 34) * 0.05 : 0;
        m.compose(pos.set(tiembla, BOLA * q, 0), giro.setFromEuler(euler.set(a.gira + tiembla * 3, 0, 0)), tam.setScalar(q));
        bolas.setMatrixAt(i, tmp.multiplyMatrices(base, m));
      });
      for (const x of partes) x.instanceMatrix.needsUpdate = true;
    },
  };
}
