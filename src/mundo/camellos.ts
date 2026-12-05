/*
 * Los CAMELLOS de El Cairo que se ven (decisión 079, como los del 2D):
 * dromedarios de pelo arena, canela o pardo, con su joroba, las patas largas,
 * el cuello en curva que cabecea al andar y una manta de colores con borlas
 * sobre la joroba. Andan AL PASO DE AMBLADURA, como los de verdad: las dos
 * patas de un lado a la vez (y el cuerpo se mece de lado a lado). Cada pata
 * tiene muslo, caña y rodilla (decisión 112; Gabi: «los camellos van
 * flotando, no tocan el suelo; les falta doblar las patas»): la pezuña PISA
 * el suelo mientras empuja hacia atrás y, al volver adelante, se levanta
 * doblando la rodilla (la de delante hacia delante, la de atrás hacia atrás).
 * Todos con instancias: 9 llamadas de dibujo (el color va por camello).
 * Dónde está cada uno sale de reglas/camellos.ts (y el acecho, de
 * reglas/acecho.ts); esto solo dibuja.
 */
import * as THREE from 'three';
import { conDesvio, type Desvios } from '../reglas/acecho.ts';
import { posicionCamello, type Camello } from '../reglas/camellos.ts';

const PELAJES = [0xc9a26a, 0xb07a44, 0x8a6038, 0xd8bc8a];
const MANTAS = [0xb3262a, 0x1f5fa8, 0x2e8a4a, 0xd88a1a];

/** Lo largo del muslo y de la caña (m), y dónde va cada pata: [x, z, lado (−1 izquierda, 1 derecha)]. */
const MUSLO = 0.68;
const CANA = 0.705;
/** Lo que avanza la pezuña en cada paso (m) y lo que se levanta al volver adelante. */
const ZANCADA = Math.PI / 3.9;
const LEVANTA = 0.22;
/** Lo alto del tobillo sobre el suelo con la pezuña apoyada (m). */
const TOBILLO = 0.08;
const PATAS: readonly (readonly [number, number, number])[] = [
  [-0.28, 0.75, -1],
  [0.28, 0.75, 1],
  [-0.28, -0.7, -1],
  [0.28, -0.7, 1],
];

export function crearCamellos(camellos: Camello[]) {
  const n = camellos.length;
  const pelo = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
  const tela = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  const oscuro = new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.6 });
  const cuerpos = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10).scale(0.52, 0.48, 1.05), pelo, n);
  const jorobas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.42, 0.55, 0.55), pelo, n);
  // El cuello: un cono que sale del pecho hacia arriba y adelante (se gira entero al cabecear).
  const cuellos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.22, 1.05, 8).translate(0, 0.52, 0), pelo, n);
  const cabezas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 0.26, 0.6).translate(0, 0, 0.18), pelo, n);
  const orejas = new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 0.14, 4), pelo, n * 2);
  const muslos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.075, MUSLO, 6).translate(0, -MUSLO / 2, 0), pelo, n * 4);
  const canas = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.06, CANA, 6).translate(0, -CANA / 2, 0), pelo, n * 4);
  const pezunas = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.12, 0.08, 8), oscuro, n * 4);
  const mantas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.42).scale(0.56, 0.6, 0.66), tela, n);
  const conPelo = [cuerpos, jorobas, cuellos, cabezas, orejas, muslos, canas];
  const partes = [...conPelo, pezunas, mantas];
  const color = new THREE.Color();
  camellos.forEach((c, i) => {
    color.setHex(PELAJES[c.id % PELAJES.length]!);
    for (const m of [cuerpos, jorobas, cuellos, cabezas]) m.setColorAt(i, color);
    for (let k = 0; k < 2; k++) orejas.setColorAt(i * 2 + k, color);
    for (let k = 0; k < 4; k++) for (const m of [muslos, canas]) m.setColorAt(i * 4 + k, color);
    mantas.setColorAt(i, color.setHex(MANTAS[(c.id * 7) % MANTAS.length]!));
  });
  for (const m of partes) {
    m.frustumCulled = false; // se mueven: la caja calculada al crearlos no sirve
    m.castShadow = true;
  }
  const grupo = new THREE.Group();
  grupo.name = 'camellos';
  grupo.add(...partes);

  const base = new THREE.Matrix4();
  const lomo = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const tmp2 = new THREE.Matrix4();
  const giro = new THREE.Quaternion();
  const ejeY = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const uno = new THREE.Vector3(1, 1, 1);
  /** Lo alto del lomo (m): las patas debajo (la cadera, 5 cm por debajo; con la pata apoyada, casi recta). */
  const ALTO = 1.45;
  const CADERA = ALTO - 0.05;
  const joroba = new THREE.Matrix4().makeTranslation(0, 0.3, -0.1);
  const manta = new THREE.Matrix4().makeTranslation(0, 0.28, -0.1);
  const cuello = new THREE.Matrix4();
  const cabeza = new THREE.Matrix4();
  const oreja = [new THREE.Matrix4().makeTranslation(-0.1, 0.17, 0.02), new THREE.Matrix4().makeTranslation(0.1, 0.17, 0.02)];
  const balanceo = new THREE.Matrix4();
  const pata = new THREE.Matrix4();
  const pezuna = new THREE.Matrix4();
  /** Dónde va el pie de una pata en su paso (`u`, de 0 a 1): la primera mitad, apoyado y yendo hacia atrás; la segunda, en el aire y volviendo adelante. */
  function pie(u: number): { dz: number; y: number } {
    if (u < 0.5) return { dz: ZANCADA / 2 - ZANCADA * (u / 0.5), y: TOBILLO };
    const s = (u - 0.5) / 0.5;
    return { dz: -ZANCADA / 2 + ZANCADA * ((1 - Math.cos(Math.PI * s)) / 2), y: TOBILLO + LEVANTA * Math.sin(Math.PI * s) };
  }
  const mCabeza = new THREE.Matrix4();

  return {
    grupo,
    /** `desvios`: los del acecho del jugador (decisión 112), si alguno ha salido de su recta a por él. */
    actualizar(tiempo: number, desvios?: Desvios) {
      camellos.forEach((c, i) => {
        const p = conDesvio(posicionCamello(c, tiempo), desvios?.get(c.id));
        // El paso: con zancadas de unos 1,6 m, más deprisa cuanto más anda.
        const fase = tiempo * c.rapidez * 3.9 + c.fase * 40;
        giro.setFromAxisAngle(ejeY, p.rumbo);
        base.compose(pos.set(p.x, p.y, p.z), giro, uno);
        // La ambladura mece el cuerpo de lado a lado y lo sube un poco dos veces por zancada.
        balanceo.makeRotationZ(Math.sin(fase) * 0.06);
        lomo.multiplyMatrices(base, tmp.makeTranslation(0, ALTO + Math.abs(Math.cos(fase)) * 0.05, 0)).multiply(balanceo);
        cuerpos.setMatrixAt(i, lomo);
        jorobas.setMatrixAt(i, tmp.multiplyMatrices(lomo, joroba));
        mantas.setMatrixAt(i, tmp.multiplyMatrices(lomo, manta));
        // El cuello sale del pecho, inclinado hacia delante, y cabecea al andar; la cabeza, arriba, mira al frente.
        const cabeceo = Math.sin(fase * 2) * 0.08;
        cuello.makeRotationX(0.75 + cabeceo).setPosition(0, 0.15, 0.85);
        const mCuello = tmp.multiplyMatrices(lomo, cuello);
        cuellos.setMatrixAt(i, mCuello);
        cabeza.makeTranslation(0, 1.05, 0).multiply(tmp2.makeRotationX(-0.75 - cabeceo));
        mCabeza.multiplyMatrices(mCuello, cabeza);
        cabezas.setMatrixAt(i, mCabeza);
        for (let k = 0; k < 2; k++) orejas.setMatrixAt(i * 2 + k, tmp2.multiplyMatrices(mCabeza, oreja[k]!));
        // Las patas: las dos de un lado a la vez (ambladura), media vuelta por detrás de las del otro.
        PATAS.forEach(([x, z, lado], k) => {
          const u = ((((fase + (lado < 0 ? 0 : Math.PI)) / (2 * Math.PI)) % 1) + 1) % 1;
          const f = pie(u);
          // Desde la cadera hasta el tobillo: la rodilla, donde se cruzan el muslo y la caña (la de delante, hacia delante; la de atrás, hacia atrás).
          const dy = f.y - CADERA;
          const d = Math.min(Math.hypot(f.dz, dy), MUSLO + CANA - 0.001);
          const recta = Math.atan2(f.dz, -dy);
          const abre = Math.acos(Math.min(Math.max((MUSLO * MUSLO + d * d - CANA * CANA) / (2 * MUSLO * d), -1), 1));
          const aMuslo = recta + (z > 0 ? abre : -abre);
          const rodillaZ = z + Math.sin(aMuslo) * MUSLO;
          const rodillaY = CADERA - Math.cos(aMuslo) * MUSLO;
          const aCana = Math.atan2(z + f.dz - rodillaZ, rodillaY - f.y);
          // Girar en x lleva la punta a −z: para que vaya hacia delante (+z), el ángulo en negativo.
          pata.makeRotationX(-aMuslo).setPosition(x, CADERA, z);
          muslos.setMatrixAt(i * 4 + k, tmp.multiplyMatrices(base, pata));
          pata.makeRotationX(-aCana).setPosition(x, rodillaY, rodillaZ);
          canas.setMatrixAt(i * 4 + k, tmp.multiplyMatrices(base, pata));
          pezuna.makeTranslation(x, f.y - 0.04, z + f.dz);
          pezunas.setMatrixAt(i * 4 + k, tmp.multiplyMatrices(base, pezuna));
        });
      });
      for (const m of partes) m.instanceMatrix.needsUpdate = true;
    },
  };
}
