/*
 * Los OSOS de Madrid que se ven (decisión 053): osos pardos de pie, como en
 * el 2D, hechos con cajas (el estilo del juego): el cuerpo con la barriga
 * clara, la cabeza con su hocico, la nariz, los ojos y las orejas, y los
 * brazos y las piernas aparte, para moverlos. Andando balancean brazos y
 * piernas; persiguiendo, levantan los brazos hacia delante (amenazan).
 *
 * Todos con INSTANCIAS: una malla por pieza (cuerpo, 2 brazos, 2 piernas)
 * para todos los osos: 5 llamadas de dibujo. Lo que hacen sale de
 * reglas/osos.ts; esto solo dibuja. Va dentro del grupo de Madrid (marco de
 * Madrid, y = 0 la plaza).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Manada } from '../reglas/osos.ts';

const PARDO = 0x6b4226;
const CLARO = 0xb98a5c;
const NEGRO = 0x1a1210;

function caja(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, color: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).toNonIndexed();
  const c = new THREE.Color(color);
  const n = g.attributes.position!.count;
  const colores = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colores.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(colores, 3));
  return g;
}

/** El cuerpo y la cabeza (mirando a +z), con la barriga, el hocico, la nariz, los ojos y las orejas. */
function cuerpo(): THREE.BufferGeometry {
  return mergeGeometries([
    caja(-0.45, 0.45, 0.8, 1.8, -0.3, 0.3, PARDO),
    caja(-0.3, 0.3, 0.9, 1.6, 0.3, 0.33, CLARO),
    caja(-0.28, 0.28, 1.78, 2.28, -0.22, 0.26, PARDO),
    caja(-0.14, 0.14, 1.82, 2.02, 0.26, 0.48, CLARO),
    caja(-0.07, 0.07, 1.95, 2.04, 0.48, 0.52, NEGRO),
    caja(-0.17, -0.09, 2.08, 2.15, 0.26, 0.28, NEGRO),
    caja(0.09, 0.17, 2.08, 2.15, 0.26, 0.28, NEGRO),
    caja(-0.3, -0.16, 2.26, 2.4, -0.06, 0.06, PARDO),
    caja(0.16, 0.3, 2.26, 2.4, -0.06, 0.06, PARDO),
  ]);
}

/** Un brazo, colgando desde el hombro (el origen), con la zarpa oscura. */
function brazo(): THREE.BufferGeometry {
  return mergeGeometries([caja(-0.11, 0.11, -0.7, 0.05, -0.12, 0.12, PARDO), caja(-0.12, 0.12, -0.82, -0.7, -0.13, 0.13, NEGRO)]);
}

/** Una pierna, colgando desde la cadera (el origen), con la pata. */
function pierna(): THREE.BufferGeometry {
  return mergeGeometries([caja(-0.15, 0.15, -0.72, 0.05, -0.16, 0.16, PARDO), caja(-0.16, 0.16, -0.8, -0.68, -0.16, 0.26, NEGRO)]);
}

/** Dónde se unen los brazos y las piernas al cuerpo (marco del oso). */
const HOMBRO = { x: 0.56, y: 1.65 };
const CADERA = { x: 0.24, y: 0.8 };

export function crearOsosVista(cuantos: number): { grupo: THREE.Group; pintar(m: Manada, alfa: number, dt: number): void } {
  const grupo = new THREE.Group();
  grupo.name = 'osos';
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const hacer = (g: THREE.BufferGeometry, nombre: string) => {
    const m = new THREE.InstancedMesh(g, material, cuantos);
    m.name = nombre;
    m.castShadow = true;
    m.frustumCulled = false; // se mueven por toda la plaza: no se calcula su esfera cada fotograma
    grupo.add(m);
    return m;
  };
  const cuerpos = hacer(cuerpo(), 'osos-cuerpo');
  const brazos = [hacer(brazo(), 'osos-brazo-i'), hacer(brazo(), 'osos-brazo-d')];
  const piernas = [hacer(pierna(), 'osos-pierna-i'), hacer(pierna(), 'osos-pierna-d')];

  const fases = new Float32Array(cuantos);
  const alzado = new Float32Array(cuantos);
  const base = new THREE.Matrix4();
  const parte = new THREE.Matrix4();
  const giro = new THREE.Matrix4();
  const lugar = new THREE.Matrix4();

  /** Coloca una pieza: la base del oso, movida a su articulación y girada `angulo` (adelante, en x). */
  const pieza = (m: THREE.InstancedMesh, i: number, x: number, y: number, angulo: number) => {
    lugar.makeTranslation(x, y, 0);
    giro.makeRotationX(-angulo);
    parte.multiplyMatrices(base, lugar).multiply(giro);
    m.setMatrixAt(i, parte);
  };

  return {
    grupo,
    pintar(manada, alfa, dt) {
      manada.osos.forEach((o, i) => {
        if (i >= cuantos) return;
        const x = o.antesX + (o.x - o.antesX) * alfa;
        const z = o.antesZ + (o.z - o.antesZ) * alfa;
        // Las zancadas, al paso de lo que anda; los brazos, arriba persiguiendo (poco a poco).
        fases[i] = fases[i]! + o.rapidez * dt * 3.2;
        const quiere = o.estado === 'caza' ? 1 : 0;
        alzado[i] = alzado[i]! + (quiere - alzado[i]!) * Math.min(dt * 5, 1);
        const balanceo = Math.sin(fases[i]!) * Math.min(o.rapidez / 2, 0.6);
        const bote = Math.abs(Math.sin(fases[i]!)) * Math.min(o.rapidez * 0.02, 0.08);
        base.makeRotationY(o.rumbo).setPosition(x, bote, z);
        cuerpos.setMatrixAt(i, base);
        const a = alzado[i]!;
        // Los brazos: balanceo al andar o, persiguiendo, levantados hacia delante (y algo de vaivén).
        pieza(brazos[0]!, i, -HOMBRO.x, HOMBRO.y, (1 - a) * -balanceo + a * (1.9 + balanceo * 0.3));
        pieza(brazos[1]!, i, HOMBRO.x, HOMBRO.y, (1 - a) * balanceo + a * (1.9 - balanceo * 0.3));
        pieza(piernas[0]!, i, -CADERA.x, CADERA.y, balanceo);
        pieza(piernas[1]!, i, CADERA.x, CADERA.y, -balanceo);
      });
      for (const m of [cuerpos, ...brazos, ...piernas]) m.instanceMatrix.needsUpdate = true;
    },
  };
}
