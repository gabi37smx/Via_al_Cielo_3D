/*
 * El LOBO COMPAÑERO que se ve (decisión 094; diseño propio): un lobo gris
 * hecho con cajas, como los osos y el resto del juego. El lomo más oscuro,
 * la barriga y el hocico claros, los ojos ámbar, las orejas de punta, la cola
 * peluda y, al cuello, un pañuelo con las barras de la senyera (Gabi es
 * valenciano, como el paracaídas: decisión 091).
 *
 * Las patas, la cabeza y la cola van aparte, para moverlas: al trote, patas
 * en diagonal; sentado, las de atrás dobladas y el cuerpo levantado;
 * oliendo, la cabeza baja y la cola contenta; saltando, estirado. Lo que hace
 * sale de bots/companero.ts; esto solo dibuja.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Companero } from '../bots/companero.ts';

const GRIS = 0x8a8d94;
const OSCURO = 0x55585f;
const CLARO = 0xdcd6ca;
const NEGRO = 0x17171a;
const AMBAR = 0xe0a020;
const AMARILLO = 0xf2c400;
const ROJO = 0xc8102e;

function caja(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, color: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).toNonIndexed();
  return pintar(g, color);
}

function pintar(g: THREE.BufferGeometry, color: number): THREE.BufferGeometry {
  const c = new THREE.Color(color);
  const n = g.attributes.position!.count;
  const colores = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colores.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(colores, 3));
  g.deleteAttribute('uv');
  return g;
}

/** Una oreja de punta (pirámide de 4 caras), con la base en el origen. */
function oreja(x: number): THREE.BufferGeometry {
  const g = new THREE.ConeGeometry(0.07, 0.17, 4).rotateY(Math.PI / 4).translate(x, 0.085, 0).toNonIndexed();
  return pintar(g, OSCURO);
}

/** El tronco (mirando a +z; los pies en y = 0): el lomo oscuro, la barriga clara y el pañuelo de la senyera. */
function tronco(): THREE.BufferGeometry {
  const piezas = [
    caja(-0.17, 0.17, 0.45, 0.78, -0.5, 0.45, GRIS),
    caja(-0.15, 0.15, 0.78, 0.82, -0.45, 0.4, OSCURO),
    caja(-0.13, 0.13, 0.42, 0.46, -0.35, 0.3, CLARO),
    // El pecho, algo más ancho y claro por delante.
    caja(-0.19, 0.19, 0.5, 0.8, 0.25, 0.5, GRIS),
    caja(-0.12, 0.12, 0.48, 0.7, 0.5, 0.52, CLARO),
  ];
  // El pañuelo al cuello: barras amarillas y rojas alrededor, y la punta colgando por delante.
  for (let i = 0; i < 6; i++) {
    const x0 = -0.2 + i * (0.4 / 6);
    piezas.push(caja(x0, x0 + 0.4 / 6, 0.66, 0.74, 0.36, 0.56, i % 2 === 0 ? AMARILLO : ROJO));
  }
  for (let i = 0; i < 5; i++) {
    const ancho = 0.24 - i * 0.05;
    piezas.push(caja(-ancho / 2, ancho / 2, 0.61 - i * 0.05, 0.66 - i * 0.05, 0.55, 0.575, i % 2 === 0 ? ROJO : AMARILLO));
  }
  return mergeGeometries(piezas);
}

/** La cabeza, desde el cuello (el origen), mirando a +z: el hocico claro, la nariz, los ojos ámbar y las orejas. */
function cabeza(): THREE.BufferGeometry {
  return mergeGeometries([
    caja(-0.14, 0.14, -0.06, 0.2, -0.06, 0.22, GRIS),
    caja(-0.15, 0.15, -0.08, 0.1, -0.04, 0.2, CLARO), // las mejillas
    caja(-0.07, 0.07, -0.05, 0.07, 0.22, 0.42, CLARO),
    caja(-0.07, 0.07, 0.07, 0.1, 0.22, 0.38, GRIS),
    caja(-0.035, 0.035, 0.03, 0.08, 0.42, 0.45, NEGRO),
    caja(-0.1, -0.05, 0.1, 0.14, 0.2, 0.225, AMBAR),
    caja(0.05, 0.1, 0.1, 0.14, 0.2, 0.225, AMBAR),
    caja(-0.085, -0.065, 0.105, 0.135, 0.224, 0.228, NEGRO),
    caja(0.065, 0.085, 0.105, 0.135, 0.224, 0.228, NEGRO),
    oreja(-0.08).translate(0, 0.2, 0.02),
    oreja(0.08).translate(0, 0.2, 0.02),
  ]);
}

/** La cola, desde su raíz (el origen), hacia atrás: peluda y con la punta clara. */
function cola(): THREE.BufferGeometry {
  return mergeGeometries([caja(-0.06, 0.06, -0.06, 0.06, -0.3, 0, GRIS), caja(-0.08, 0.08, -0.08, 0.07, -0.5, -0.28, OSCURO), caja(-0.06, 0.06, -0.06, 0.05, -0.6, -0.5, CLARO)]);
}

/** Una pata, colgando desde la cadera o el hombro (el origen), con la zarpa. */
function pata(): THREE.BufferGeometry {
  return mergeGeometries([caja(-0.05, 0.05, -0.42, 0.04, -0.055, 0.055, GRIS), caja(-0.06, 0.06, -0.48, -0.42, -0.06, 0.08, OSCURO)]);
}

/** Dónde va cada cosa (marco del lobo, pies en y = 0). */
const CUELLO = { y: 0.74, z: 0.48 };
const RAIZ_COLA = { y: 0.74, z: -0.5 };
const PATAS = [
  { x: -0.11, y: 0.48, z: 0.36, delante: true, lado: -1 },
  { x: 0.11, y: 0.48, z: 0.36, delante: true, lado: 1 },
  { x: -0.11, y: 0.48, z: -0.38, delante: false, lado: -1 },
  { x: 0.11, y: 0.48, z: -0.38, delante: false, lado: 1 },
];

export interface LoboVista {
  grupo: THREE.Group;
  pintar(c: Companero, alfa: number, dt: number): void;
}

export function crearLoboVista(): LoboVista {
  const grupo = new THREE.Group();
  grupo.name = 'lobo-companero';
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const malla = (g: THREE.BufferGeometry, padre: THREE.Object3D) => {
    const m = new THREE.Mesh(g, material);
    m.castShadow = true;
    padre.add(m);
    return m;
  };
  // El cuerpo gira (sentado, saltando) alrededor de las caderas: un grupo por encima.
  const cuerpo = new THREE.Group();
  cuerpo.position.set(0, 0.48, -0.38);
  grupo.add(cuerpo);
  const dentro = new THREE.Group();
  dentro.position.set(0, -0.48, 0.38);
  cuerpo.add(dentro);
  malla(tronco(), dentro);
  const nuca = new THREE.Group();
  nuca.position.set(0, CUELLO.y, CUELLO.z);
  dentro.add(nuca);
  malla(cabeza(), nuca);
  const rabo = new THREE.Group();
  rabo.position.set(0, RAIZ_COLA.y, RAIZ_COLA.z);
  dentro.add(rabo);
  malla(cola(), rabo);
  const patas = PATAS.map((p) => {
    const g = new THREE.Group();
    g.position.set(p.x, p.y, p.z);
    dentro.add(g);
    malla(pata(), g);
    return g;
  });

  let fase = 0;
  let sentado = 0;
  let oliendo = 0;
  let alegria = 0;
  return {
    grupo,
    pintar(c, alfa, dt) {
      const e = c.cuerpo;
      const x = c.antes.x + (e.x - c.antes.x) * alfa;
      const y = c.antes.y + (e.y - c.antes.y) * alfa;
      const z = c.antes.z + (e.z - c.antes.z) * alfa;
      const rapidez = Math.hypot(e.x - c.antes.x, e.z - c.antes.z) * 60;
      // Sentado, las caderas bajan al suelo.
      grupo.position.set(x, y - 0.3 * sentado, z);
      grupo.rotation.y = e.orientacion;
      const poco = (actual: number, quiere: number, rapido = 6) => actual + (quiere - actual) * Math.min(dt * rapido, 1);
      sentado = poco(sentado, c.estado === 'sentado' ? 1 : 0);
      oliendo = poco(oliendo, c.estado === 'olfatea' ? 1 : 0);
      alegria += dt * (c.estado === 'olfatea' ? 14 : 4);
      const saltando = c.estado === 'salta' && c.salto ? c.salto.t / c.salto.dura : -1;
      // Al trote: las patas en diagonal; más deprisa cuanto más corre.
      fase += Math.min(rapidez, 12) * dt * 2.2;
      const zancada = Math.min(rapidez / 4, 1) * 0.65;
      cuerpo.rotation.x = -0.5 * sentado + (saltando >= 0 ? (saltando < 0.5 ? -0.35 : 0.3) : 0);
      patas.forEach((g, i) => {
        const p = PATAS[i]!;
        const diagonal = (p.delante ? 1 : -1) * p.lado;
        let a = Math.sin(fase) * zancada * diagonal;
        // Sentado: las de atrás dobladas hacia delante; las de delante, rectas (el cuerpo ya está inclinado).
        if (!p.delante) a = a * (1 - sentado) + sentado * -1.05;
        else a = a * (1 - sentado) + sentado * 0.5;
        // Saltando: estirado, las de delante adelante y las de atrás atrás.
        if (saltando >= 0) a = p.delante ? -0.9 : 0.9;
        g.rotation.x = a;
      });
      // La cabeza: baja oliendo, arriba sentado; la cola, contenta oliendo, abajo sentado.
      nuca.rotation.x = 0.55 * oliendo + 0.35 * sentado + Math.sin(fase * 2) * 0.04 * zancada;
      rabo.rotation.x = -0.5 + 0.35 * sentado + 0.5 * oliendo;
      rabo.rotation.y = Math.sin(alegria) * (0.15 + 0.45 * oliendo);
    },
  };
}
