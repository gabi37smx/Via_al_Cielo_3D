/*
 * LO DEL LOBO en la tienda (decisión 138): un pañuelo de estrellas, un collar
 * con cascabel, una bufanda, unas gafas de sol y, en Navidad, unas cuernas de
 * reno con su nariz roja. En metros: lo del cuello, en el marco del lobo (los
 * pies en y = 0, mirando a +z); lo de la cabeza, desde la nuca.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { materialPrenda, pintada } from '../jugador/prendas.ts';

const ORO = 0xffc83a;
const ROJO = 0xcf3a3a;
const BLANCO = 0xf6f4ee;
const bola = (r: number, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h);
const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
/** Un aro alrededor del cuello (encima del collar de la senyera). */
const anillo = (r: number, tubo: number) => new THREE.TorusGeometry(r, tubo, 8, 22).rotateX(Math.PI / 2 - 0.9).translate(0, 0.79, 0.43);

function estrella(x: number, y: number, r: number): THREE.BufferGeometry {
  const forma = new THREE.Shape(
    Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      const k = i % 2 ? r * 0.42 : r;
      return new THREE.Vector2(x + Math.cos(a) * k, y + Math.sin(a) * k);
    }),
  );
  return pintada(new THREE.ShapeGeometry(forma).translate(0, 0, 0.026), BLANCO);
}

const MODELOS: Record<string, () => { donde: 'cuello' | 'cabeza'; geometria: THREE.BufferGeometry }> = {
  'lobo-estrellas': () => {
    // El pañuelo: un triángulo grande por el pecho, con estrellas.
    const tela = new THREE.BufferGeometry();
    tela.setAttribute('position', new THREE.Float32BufferAttribute([-0.16, 0, -0.02, 0, -0.24, 0.02, 0.16, 0, -0.02], 3));
    tela.computeVertexNormals();
    const panuelo = mergeGeometries([pintada(tela, 0x2a4fa8), estrella(0, -0.07, 0.035), estrella(-0.075, -0.045, 0.024), estrella(0.075, -0.045, 0.024), estrella(0, -0.155, 0.022)]);
    return { donde: 'cuello', geometria: mergeGeometries([pintada(anillo(0.145, 0.04), 0x2a4fa8), panuelo.rotateX(0.22).translate(0, 0.76, 0.575)]) };
  },
  'lobo-cascabel': () => ({
    donde: 'cuello',
    geometria: mergeGeometries([
      pintada(anillo(0.142, 0.036), 0xc8302c),
      pintada(bola(0.055).translate(0, 0.675, 0.555), ORO),
      pintada(new THREE.TorusGeometry(0.055, 0.008, 5, 16).rotateX(Math.PI / 2).translate(0, 0.675, 0.555), 0xc8902a),
      pintada(caja(0.012, 0.05, 0.01).translate(0, 0.65, 0.606), 0x3a2a10),
    ]),
  }),
  'lobo-bufanda': () => {
    const vuelta = (x: number, _y: number, z: number) => (Math.floor(Math.atan2(x, z - 0.43) * 4) % 2 ? ROJO : BLANCO);
    const raya = (_x: number, y: number) => (Math.floor(y / 0.04) % 2 ? ROJO : BLANCO);
    const punta = (x: number, largo: number, giro: number) =>
      pintada(new THREE.BoxGeometry(0.085, largo, 0.025, 1, 6, 1).translate(0, -largo / 2, 0).rotateZ(giro).rotateX(0.12).translate(x, 0.74, 0.575), raya);
    return { donde: 'cuello', geometria: mergeGeometries([pintada(anillo(0.15, 0.06), vuelta), punta(0.05, 0.24, 0.12), punta(-0.03, 0.17, -0.12)]) };
  },
  'lobo-gafas': () => ({
    donde: 'cabeza',
    geometria: mergeGeometries([
      ...[-1, 1].flatMap((s) => [
        pintada(new THREE.CylinderGeometry(0.05, 0.043, 0.018, 12).rotateX(Math.PI / 2).rotateY(s * 0.25).translate(s * 0.062, 0.073, 0.168), 0x15151a),
        pintada(caja(0.024, 0.006, 0.004).rotateZ(0.7).translate(s * 0.062 - 0.01, 0.086, 0.18), 0xb8c4d8),
        pintada(caja(0.01, 0.012, 0.17).rotateY(-s * 0.1).translate(s * 0.118, 0.085, 0.075), 0x15151a),
      ]),
      pintada(caja(0.04, 0.012, 0.014).translate(0, 0.085, 0.175), 0x15151a),
    ]),
  }),
  'lobo-reno': () => {
    const rama = (s: number, largo: number, giro: number, x: number, y: number, r = 0.014) =>
      pintada(new THREE.CylinderGeometry(r * 0.65, r, largo, 7).translate(0, largo / 2, 0).rotateZ(-s * giro).rotateX(-0.15).translate(s * x, y, -0.005), 0xe0c39a);
    return {
      donde: 'cabeza',
      geometria: mergeGeometries([
        pintada(new THREE.TorusGeometry(0.135, 0.014, 6, 20, Math.PI).translate(0, 0.02, 0), 0xc8302c),
        ...[-1, 1].flatMap((s) => [rama(s, 0.2, 0.4, 0.035, 0.145), rama(s, 0.1, -0.35, 0.075, 0.235, 0.011), rama(s, 0.1, 1.1, 0.07, 0.22, 0.011)]),
        pintada(bola(0.04).translate(0, 0.002, 0.318), 0xe02a2a),
      ]),
    };
  },
};

export interface PrendaLobo {
  donde: 'cuello' | 'cabeza';
  malla: THREE.Mesh;
}

/** Lo que lleva el lobo (una malla nueva); null si ese id no es del lobo. */
export function prendaLobo(id: string | undefined): PrendaLobo | null {
  if (!id || !Object.hasOwn(MODELOS, id)) return null;
  const { donde, geometria } = MODELOS[id]!();
  const malla = new THREE.Mesh(geometria, materialPrenda({}));
  malla.castShadow = true;
  return { donde, malla };
}
