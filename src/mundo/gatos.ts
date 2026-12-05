/*
 * Los GATOS de Roma que se ven (decisiones 077 y 078): callejeros de varios
 * colores (atigrado gris, naranja, negro, blanco y canela), el cuerpo largo
 * sobre sus CUATRO PATAS, la cabeza redonda con las orejas en punta y los
 * ojos verdes, y la cola levantada. Corren AL GALOPE: las patas de delante
 * juntas y las de detrás a contratiempo (cada una un poco después que su
 * pareja), el lomo que sube y baja y se balancea adelante y atrás, más
 * deprisa cuanto más corren. Todos con instancias: 6 llamadas de dibujo (el
 * color va por gato). Dónde está cada uno sale de reglas/gatos.ts; esto solo
 * dibuja.
 */
import * as THREE from 'three';
import { conDesvio, type Desvios } from '../reglas/acecho.ts';
import { posicionGato, type Gato } from '../reglas/gatos.ts';

const PELAJES = [0x8a8580, 0xd8843a, 0x2a2624, 0xe8e2d6, 0xa86a3a];

/** Lo largo de una pata (m, antes de agrandar el gato) y dónde va cada una: [x, z, desfase]. */
const PATA = 0.24;
const PATAS: readonly (readonly [number, number, number])[] = [
  [-0.075, 0.18, 0], // delante izquierda
  [0.075, 0.18, 0.35], // delante derecha
  [-0.075, -0.17, Math.PI], // detrás izquierda
  [0.075, -0.17, Math.PI + 0.35], // detrás derecha
];

export function crearGatos(gatos: Gato[]) {
  const n = gatos.length;
  const pelo = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const cuerpos = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 12, 8), pelo, n);
  const cabezas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 10, 8), pelo, n);
  const orejas = new THREE.InstancedMesh(new THREE.ConeGeometry(0.045, 0.1, 4), pelo, n * 2);
  // La cola: un cono fino que sale de atrás y sube.
  const colas = new THREE.InstancedMesh(new THREE.ConeGeometry(0.03, 0.42, 5).translate(0, 0.21, 0), pelo, n);
  // Las patas: cuelgan de la cadera (el giro es arriba), con la pata un poco más gruesa abajo.
  const patas = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.026, 0.03, PATA, 6).translate(0, -PATA / 2, 0), pelo, n * 4);
  const ojos = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 6, 4), new THREE.MeshStandardMaterial({ color: 0x9ccc3a, emissive: 0x2a3a08, roughness: 0.3 }), n * 2);
  const conPelo = [cuerpos, cabezas, orejas, colas, patas];
  const partes = [...conPelo, ojos];
  const color = new THREE.Color();
  gatos.forEach((g, i) => {
    color.setHex(PELAJES[g.id % PELAJES.length]!);
    cuerpos.setColorAt(i, color);
    cabezas.setColorAt(i, color);
    colas.setColorAt(i, color);
    for (let k = 0; k < 2; k++) orejas.setColorAt(i * 2 + k, color);
    for (let k = 0; k < 4; k++) patas.setColorAt(i * 4 + k, color);
  });
  for (const m of partes) {
    m.frustumCulled = false; // se mueven: la caja calculada al crearlos no sirve
    m.castShadow = true;
  }
  const grupo = new THREE.Group();
  grupo.name = 'gatos';
  grupo.add(...partes);

  const base = new THREE.Matrix4();
  const lomo = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const giro = new THREE.Quaternion();
  const ejeY = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  // Algo más grandes que uno de verdad, para que se vean venir desde la cámara.
  const tamano = new THREE.Vector3(1.6, 1.6, 1.6);
  const cuerpoForma = new THREE.Matrix4().makeScale(0.8, 0.72, 1.75).setPosition(0, 0, 0);
  const cabeza = new THREE.Matrix4().makeTranslation(0, 0.1, 0.3);
  const oreja = [new THREE.Matrix4().makeTranslation(-0.055, 0.21, 0.29), new THREE.Matrix4().makeTranslation(0.055, 0.21, 0.29)];
  const ojo = [new THREE.Matrix4().makeTranslation(-0.042, 0.125, 0.4), new THREE.Matrix4().makeTranslation(0.042, 0.125, 0.4)];
  const cola = new THREE.Matrix4();
  const pata = new THREE.Matrix4();
  const balanceo = new THREE.Matrix4();
  /** Lo alto del lomo (m, antes de agrandar): las patas, casi estiradas, debajo. */
  const ALTO_LOMO = PATA + 0.04;

  return {
    grupo,
    /** `desvios`: los del acecho del jugador (decisión 112), si alguno ha salido de su recta a por él. */
    actualizar(tiempo: number, desvios?: Desvios) {
      gatos.forEach((g, i) => {
        const p = conDesvio(posicionGato(g, tiempo), desvios?.get(g.id));
        // El paso del galope: más deprisa cuanto más corre (unas 2,5 zancadas por segundo a 5 m/s).
        const fase = tiempo * g.rapidez * 3.2 + g.fase * 40;
        giro.setFromAxisAngle(ejeY, p.rumbo);
        // El lomo sube dos veces por zancada (al apoyar las de delante y las de detrás).
        const sube = Math.abs(Math.sin(fase)) * 0.035;
        base.compose(pos.set(p.x, p.y, p.z), giro, tamano);
        // El cuerpo se mece adelante y atrás (cabeza arriba al saltar con las de detrás).
        balanceo.makeRotationX(Math.sin(fase + Math.PI / 2) * 0.12);
        lomo.multiplyMatrices(base, tmp.makeTranslation(0, ALTO_LOMO + sube, 0)).multiply(balanceo);
        cuerpos.setMatrixAt(i, tmp.multiplyMatrices(lomo, cuerpoForma));
        cabezas.setMatrixAt(i, tmp.multiplyMatrices(lomo, cabeza));
        for (let k = 0; k < 2; k++) {
          orejas.setMatrixAt(i * 2 + k, tmp.multiplyMatrices(lomo, oreja[k]!));
          ojos.setMatrixAt(i * 2 + k, tmp.multiplyMatrices(lomo, ojo[k]!));
        }
        // La cola, levantada hacia atrás, se balancea.
        cola.makeRotationX(-0.55 + Math.sin(fase * 0.5) * 0.3).setPosition(0, 0.02, -0.25);
        colas.setMatrixAt(i, tmp.multiplyMatrices(lomo, cola));
        // Las patas, de la cadera: adelante y atrás, cada una con su desfase. Cuelgan del suelo, no del lomo mecido.
        PATAS.forEach(([x, z, desfase], k) => {
          pata.makeRotationX(Math.sin(fase + desfase) * 0.7).setPosition(x, ALTO_LOMO + sube * 0.5 - 0.02, z);
          patas.setMatrixAt(i * 4 + k, tmp.multiplyMatrices(base, pata));
        });
      });
      for (const m of partes) m.instanceMatrix.needsUpdate = true;
    },
  };
}
