/*
 * LAS PRENDAS con forma de la tienda (decisión 138): gorros, gafas, bufandas y
 * la capa, y los DIBUJOS de las camisetas. Los colores de la ropa van aparte
 * (jugador/paleta.ts).
 *
 * Todo en las unidades del muñeco en reposo: mira a +z, los pies en y = 0, la
 * cabeza de 0,34 a 0,67 (medio ancho, 0,22; la cara, en z = 0,16) y el torso de
 * 0,18 a 0,36. Los dos muñecos tienen la misma cabeza, así que cada prenda vale
 * para los dos: el casco de obra del escalador se esconde al ponerse un gorro.
 *
 * Cada prenda es UNA malla con el color en cada vértice: una llamada de dibujo.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Una geometría pintada de un color, o de uno según el sitio (para juntarla con otras en una sola malla). */
export function pintada(g: THREE.BufferGeometry, color: number | ((x: number, y: number, z: number) => number)): THREE.BufferGeometry {
  const suelta = g.index ? g.toNonIndexed() : g;
  suelta.deleteAttribute('uv');
  const pos = suelta.attributes.position!;
  const colores = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  // Cara a cara (no vértice a vértice): las rayas salen con el borde limpio.
  for (let i = 0; i < pos.count; i += 3) {
    const centro = (eje: 'getX' | 'getY' | 'getZ') => (pos[eje](i) + pos[eje](i + 1) + pos[eje](i + 2)) / 3;
    c.set(typeof color === 'number' ? color : color(centro('getX'), centro('getY'), centro('getZ')));
    for (let k = 0; k < 3; k++) c.toArray(colores, (i + k) * 3);
  }
  suelta.setAttribute('color', new THREE.BufferAttribute(colores, 3));
  return suelta;
}

export interface Prenda {
  hueso: 'head' | 'torso';
  geometria: THREE.BufferGeometry;
  /** Brilla como el metal (la corona). */
  metal?: boolean;
  /** Se mueve al correr, colgando de aquí (la capa). */
  cuelgaDe?: readonly [number, number, number];
  /** Va en la espalda: por detrás de la mochila, si se lleva. */
  espalda?: boolean;
}

const BLANCO = 0xf6f4ee;
const ORO = 0xffc83a;
const NEGRO = 0x15151a;
const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const bola = (r: number, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h);
const media = (r: number, alto = 1) => new THREE.SphereGeometry(r, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, alto, 0.86);
const aro = (r: number, alto: number, y: number, color: number) => pintada(new THREE.CylinderGeometry(r, r, alto, 24).scale(1, 1, 0.86).translate(0, y, 0), color);

/** Una cuerna de reno (s: el lado), con sus tres puntas, desde la frente. */
function cuerna(s: number, color: number): THREE.BufferGeometry[] {
  const rama = (largo: number, giro: number, x: number, y: number, r = 0.016) =>
    pintada(new THREE.CylinderGeometry(r * 0.7, r, largo, 7).translate(0, largo / 2, 0).rotateZ(-s * giro).translate(s * x, y, 0), color);
  return [rama(0.2, 0.45, 0.1, 0.64), rama(0.1, -0.25, 0.15, 0.73, 0.013), rama(0.1, 1.15, 0.14, 0.71, 0.013), rama(0.08, 0.1, 0.183, 0.815, 0.013)];
}

/** Una bufanda: la vuelta al cuello y las dos puntas por delante, a rayas de estos colores. */
function bufanda(colores: readonly number[]): THREE.BufferGeometry {
  const n = colores.length;
  const raya = (x: number, y: number, z: number) => {
    const i = z > 0.13 && y < 0.32 ? Math.floor(y / 0.03) : Math.floor(Math.atan2(x, z) * 4);
    return colores[((i % n) + n) % n]!;
  };
  const vuelta = new THREE.TorusGeometry(0.142, 0.042, 8, 28).rotateX(Math.PI / 2).scale(1, 0.95, 0.92).translate(0, 0.352, -0.008);
  const punta = (x: number, largo: number, giro: number) => [
    pintada(new THREE.BoxGeometry(0.066, largo, 0.022, 1, 6, 1).translate(0, -largo / 2, 0).rotateZ(giro).translate(x, 0.35, 0.142), raya),
    pintada(caja(0.066, 0.016, 0.018).translate(0, -largo - 0.007, 0).rotateZ(giro).translate(x, 0.35, 0.142), colores[0]!),
  ];
  return mergeGeometries([pintada(vuelta, raya), ...punta(0.055, 0.17, 0.12), ...punta(-0.02, 0.12, -0.1)]);
}

/** Un piolet: el mango a lo largo de +y (la punta de abajo, en el origen) y la hoja, curvada, hacia +z. */
export function piolet(largo = 0.26): THREE.BufferGeometry {
  const ACERO = 0xc4ccd4;
  const hoja: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) hoja.push(pintada(caja(0.014 - i * 0.002, 0.026 - i * 0.005, 0.04).rotateX(0.12 + i * 0.2).translate(0, largo - 0.002 - i * i * 0.0042, 0.02 + i * 0.033), ACERO));
  return mergeGeometries([
    pintada(new THREE.CylinderGeometry(0.0105, 0.0105, largo, 8).translate(0, largo / 2, 0), 0x3fa0d8),
    pintada(new THREE.CylinderGeometry(0.014, 0.014, largo * 0.42, 8).translate(0, largo * 0.24, 0), NEGRO),
    pintada(new THREE.ConeGeometry(0.009, 0.03, 6).rotateX(Math.PI).translate(0, -0.012, 0), ACERO),
    // La pala, por detrás.
    pintada(caja(0.03, 0.012, 0.045).translate(0, largo - 0.004, -0.03), ACERO),
    ...hoja,
  ]);
}

/** La cuerda enrollada (los ejes del rollo, en z), a vueltas de dos tonos. */
export function rolloDeCuerda(radio: number, grueso: number): THREE.BufferGeometry {
  const vueltas = [-1.1, 0, 1.1].map((k, i) => pintada(new THREE.TorusGeometry(radio * (1 - Math.abs(k) * 0.05), grueso, 6, 22).translate(0, 0, k * grueso * 1.5), (x, y) => (Math.floor(Math.atan2(y, x) * 5 + i) % 2 ? 0xe8703a : 0xf4c46a)));
  return mergeGeometries([...vueltas, pintada(caja(grueso * 3.2, radio * 0.75, grueso * 6).translate(0, radio * 0.92, 0), 0xf4f0e6)]);
}

const MODELOS: Record<string, () => Prenda> = {
  'gorro-gorra': () => {
    const visera = new THREE.CylinderGeometry(0.2, 0.2, 0.018, 24, 1, false, -Math.PI / 2, Math.PI).scale(0.95, 1, 0.95).rotateX(0.12).translate(0, 0.575, 0.15);
    return {
      hueso: 'head',
      geometria: mergeGeometries([
        pintada(media(0.238, 0.78).translate(0, 0.555, 0), (x, _y, z) => (Math.abs(Math.floor((Math.atan2(z, -x) / (2 * Math.PI)) * 22) - 5) < 3 ? BLANCO : 0x2a62c8)),
        aro(0.24, 0.035, 0.565, 0x1d4798),
        pintada(visera, 0x1d4798),
        pintada(bola(0.022, 8, 6).translate(0, 0.742, 0), 0x1d4798),
      ]),
    };
  },
  'gorro-lana': () => ({
    hueso: 'head',
    geometria: mergeGeometries([
      // Los gajos del punto: un tono más oscuro cada dos.
      pintada(media(0.24).translate(0, 0.56, 0), (x, _y, z) => (Math.floor(((Math.atan2(z, x) + Math.PI) / (2 * Math.PI)) * 22) % 2 ? 0xcf3a3a : 0xb42f30)),
      aro(0.252, 0.075, 0.575, BLANCO),
      pintada(bola(0.062).translate(0, 0.82, 0), BLANCO),
    ]),
  }),
  'gorro-vaquero': () => {
    // El ala, con los lados hacia arriba; la copa, hundida por el medio.
    const ala = new THREE.CylinderGeometry(0.37, 0.37, 0.02, 36, 1).scale(0.95, 1, 1.02);
    const a = ala.attributes.position!;
    for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) + Math.max(Math.abs(a.getX(i)) - 0.16, 0) ** 2 * 3.2 - Math.abs(a.getZ(i)) * 0.08);
    const copa = new THREE.CylinderGeometry(0.17, 0.232, 0.2, 24, 4).scale(1, 1, 0.9).translate(0, 0.69, 0);
    const c = copa.attributes.position!;
    for (let i = 0; i < c.count; i++) if (c.getY(i) > 0.78 && Math.abs(c.getX(i)) < 0.06) c.setY(i, c.getY(i) - 0.05);
    ala.translate(0, 0.6, 0);
    for (const g of [ala, copa]) g.computeVertexNormals();
    return { hueso: 'head', geometria: mergeGeometries([pintada(ala, 0x9a6436), pintada(copa, 0xa66e3e), aro(0.236, 0.04, 0.622, 0x4a2a18)]) };
  },
  'gorro-corona': () => {
    const picos = Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      const x = Math.sin(a) * 0.205;
      const z = Math.cos(a) * 0.205 * 0.86;
      return [
        pintada(new THREE.ConeGeometry(0.05, 0.13, 4).rotateY(a + Math.PI / 4).translate(x, 0.75, z), ORO),
        pintada(bola(0.02, 8, 6).translate(x, 0.82, z), BLANCO),
        pintada(bola(0.022, 8, 6).translate(x * 1.1, 0.655, z * 1.1), i % 2 ? 0x2a6ad0 : 0xd0243a),
      ];
    }).flat();
    return { hueso: 'head', metal: true, geometria: mergeGeometries([aro(0.222, 0.1, 0.65, ORO), pintada(media(0.2, 0.5).translate(0, 0.69, 0), 0x8a1830), ...picos]) };
  },
  'gorro-papanoel': () => {
    // Un cucurucho que se va cayendo hacia un lado, en tres trozos.
    const trozo = (abajo: number, arriba: number, alto: number, giro: number, x: number, y: number) =>
      pintada(new THREE.CylinderGeometry(arriba, abajo, alto, 20).translate(0, alto / 2, 0).rotateZ(giro).scale(1, 1, 0.88).translate(x, y, 0), 0xd02a2a);
    return {
      hueso: 'head',
      geometria: mergeGeometries([
        trozo(0.238, 0.17, 0.13, 0, 0, 0.58),
        trozo(0.172, 0.11, 0.13, -0.45, 0, 0.69),
        trozo(0.112, 0.045, 0.16, -1.15, 0.05, 0.79),
        aro(0.256, 0.08, 0.58, BLANCO),
        pintada(bola(0.055).translate(0.215, 0.845, 0), BLANCO),
      ]),
    };
  },
  'gorro-reno': () => ({
    hueso: 'head',
    geometria: mergeGeometries([
      pintada(media(0.238, 0.75).translate(0, 0.56, 0), 0x9a6a3e),
      aro(0.243, 0.04, 0.57, 0xc8302c),
      ...cuerna(1, 0xe0c39a),
      ...cuerna(-1, 0xe0c39a),
      ...[-1, 1].map((s) => pintada(bola(0.05).scale(1.6, 0.7, 0.45).rotateZ(s * 0.35).translate(s * 0.26, 0.62, 0), 0x8a5a32)),
      pintada(bola(0.034).translate(0, 0.468, 0.18), 0xe02a2a), // la nariz roja
    ]),
  }),
  'cara-sol': () => ({
    hueso: 'head',
    geometria: mergeGeometries([
      ...[-1, 1].flatMap((s) => [
        pintada(new THREE.CylinderGeometry(0.066, 0.056, 0.02, 14).rotateX(Math.PI / 2).scale(1.12, 0.92, 1).translate(s * 0.08, 0.487, 0.18), NEGRO),
        pintada(caja(0.03, 0.008, 0.004).rotateZ(0.7).translate(s * 0.08 - 0.015, 0.505, 0.192), 0xb8c4d8),
        pintada(caja(0.012, 0.016, 0.2).translate(s * 0.224, 0.505, 0.08), NEGRO),
        pintada(caja(0.085, 0.016, 0.012).translate(s * 0.188, 0.505, 0.178), NEGRO),
      ]),
      pintada(caja(0.04, 0.014, 0.016).translate(0, 0.505, 0.182), NEGRO),
    ]),
  }),
  'cara-nieve': () => {
    // Las de ventisca: una pantalla curva naranja, con su marco y la cinta alrededor de la cabeza.
    const curva = (r: number, alto: number, abre: number) => new THREE.CylinderGeometry(r, r, alto, 20, 2, false, -abre / 2, abre).scale(1, 1, 0.9).translate(0, 0.5, 0);
    return {
      hueso: 'head',
      geometria: mergeGeometries([
        pintada(curva(0.236, 0.135, 2.3), 0x23262e),
        pintada(curva(0.242, 0.095, 2.1), (_x, y) => (y > 0.5 ? 0xffb03a : 0xff7a2a)),
        pintada(new THREE.CylinderGeometry(0.232, 0.232, 0.045, 24, 1, true).scale(1, 1, 0.86).translate(0, 0.505, 0), 0x2a62c8),
      ]),
    };
  },
  'cuello-bufanda': () => ({ hueso: 'torso', geometria: bufanda([0xf2c14a, 0x2a62c8]) }),
  'cuello-festiva': () => ({ hueso: 'torso', geometria: bufanda([BLANCO, 0xc8302c, 0x2f9a4a]) }),
  'cuello-capa': () => {
    // La tela, curvada por la espalda y con vuelo abajo; el cuello y el broche dorado.
    const tela = new THREE.CylinderGeometry(0.15, 0.27, 0.3, 18, 5, true, Math.PI / 2 + 0.25, Math.PI - 0.5).scale(1, 1, 0.92);
    const pos = tela.attributes.position!;
    for (let i = 0; i < pos.count; i++) {
      const abajo = (0.15 - pos.getY(i)) / 0.3;
      pos.setZ(i, pos.getZ(i) + Math.cos(Math.atan2(pos.getX(i), -pos.getZ(i)) * 8) * 0.014 * abajo);
    }
    tela.computeVertexNormals();
    const forro = tela.clone().scale(0.965, 1, 0.965);
    return {
      hueso: 'torso',
      cuelgaDe: [0, 0.35, -0.12],
      geometria: mergeGeometries([
        pintada(tela.translate(0, 0.2, -0.03), 0xc8302c),
        pintada(forro.translate(0, 0.2, -0.03), 0x7a1a20),
        pintada(new THREE.TorusGeometry(0.138, 0.026, 6, 24).rotateX(Math.PI / 2).scale(1, 1, 0.92).translate(0, 0.356, -0.01), 0xa82424),
        pintada(bola(0.024, 10, 6).scale(1, 1, 0.6).translate(0, 0.35, 0.142), ORO),
      ]),
    };
  },
  // La cuerda (decisión 143): el arnés a la cintura, con su mosquetón, y el rollo colgando de la cadera.
  'cuerda-escalada': () => ({
    hueso: 'torso',
    geometria: mergeGeometries([
      pintada(new THREE.TorusGeometry(0.142, 0.016, 6, 26).rotateX(Math.PI / 2).scale(1, 1.5, 0.86).translate(0, 0.205, -0.004), 0x2b2f36),
      pintada(new THREE.TorusGeometry(0.018, 0.005, 6, 12).translate(0, 0.2, 0.134), 0xc4ccd4),
      rolloDeCuerda(0.062, 0.0125).rotateY(Math.PI / 2).translate(-0.172, 0.165, 0),
    ]),
  }),
  // Los piolets: cruzados a la espalda, con las hojas arriba.
  'piolets-acero': () => ({
    hueso: 'torso',
    espalda: true,
    geometria: mergeGeometries([piolet().translate(0, -0.13, 0).rotateY(Math.PI / 2).rotateZ(0.62).translate(0, 0.285, -0.185), piolet().translate(0, -0.13, 0).rotateY(-Math.PI / 2).rotateZ(-0.62).translate(0, 0.285, -0.2)]),
  }),
};

const hechas = new Map<string, Prenda>();
/** La prenda (hecha una vez: la geometría se comparte); undefined si el id no es de una prenda con forma. */
export function prenda(id: string): Prenda | undefined {
  let p = hechas.get(id);
  if (!p && Object.hasOwn(MODELOS, id)) {
    p = MODELOS[id]!();
    hechas.set(id, p);
  }
  return p;
}

/** El material de una prenda (uno para cada personaje: los rivales se hacen transparentes). */
export function materialPrenda(p: Pick<Prenda, 'metal'>): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, ...(p.metal ? { metalness: 0.45, roughness: 0.35 } : { roughness: 0.8 }) });
}

/* ---------- Los dibujos de las camisetas ---------- */

type Puntos = readonly (readonly [number, number])[];
function poligono(c: CanvasRenderingContext2D, color: string, puntos: Puntos) {
  c.fillStyle = color;
  c.beginPath();
  for (const [x, y] of puntos) c.lineTo(x, y);
  c.closePath();
  c.fill();
}
function circulo(c: CanvasRenderingContext2D, color: string, x: number, y: number, r: number) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

/** Cada dibujo, en un lienzo transparente de 256 × 192: se ve encima del color de la camiseta que lleves. */
const DIBUJOS: Record<string, (c: CanvasRenderingContext2D) => void> = {
  'dibujo-rayas': (c) => {
    c.fillStyle = '#f6f4ee';
    for (let y = 18; y < 192; y += 50) c.fillRect(0, y, 256, 24);
  },
  'dibujo-numero': (c) => {
    c.font = '900 150px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = 16;
    c.strokeStyle = '#1d2230';
    c.strokeText('10', 128, 104);
    c.fillStyle = '#f6f4ee';
    c.fillText('10', 128, 104);
  },
  'dibujo-montana': (c) => {
    circulo(c, '#f6f4ee', 128, 98, 88);
    c.save();
    c.beginPath();
    c.arc(128, 98, 80, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = '#8fc4e8';
    c.fillRect(0, 0, 256, 192);
    circulo(c, '#ffd23a', 176, 56, 17);
    poligono(c, '#4a6a86', [[90, 192], [172, 78], [256, 192]]);
    poligono(c, '#2f4a62', [[20, 192], [108, 44], [196, 192]]);
    poligono(c, '#f6f4ee', [[81, 90], [108, 44], [135, 90], [120, 82], [108, 96], [95, 82]]);
    c.restore();
  },
  'dibujo-lobo': (c) => {
    const espejo = (color: string, puntos: Puntos) => {
      poligono(c, color, puntos);
      poligono(c, color, puntos.map(([x, y]) => [256 - x, y] as const));
    };
    // La cabeza de frente, con un borde claro, para que se vea en cualquier color.
    const cabeza: Puntos = [[58, 8], [100, 48], [156, 48], [198, 8], [206, 92], [170, 140], [128, 188], [86, 140], [50, 92]];
    poligono(c, '#f6f4ee', cabeza.map(([x, y]) => [128 + (x - 128) * 1.1, 98 + (y - 98) * 1.04] as const));
    poligono(c, '#6a6d76', cabeza);
    espejo('#3f4148', [[66, 26], [92, 52], [66, 66]]);
    espejo('#e2dccf', [[54, 92], [104, 104], [128, 182], [88, 138]]);
    espejo('#e3a21a', [[82, 88], [110, 100], [88, 102]]);
    poligono(c, '#17171a', [[112, 146], [144, 146], [128, 168]]);
  },
  'dibujo-abeto': (c) => {
    const abeto = (borde: number, color: string) => {
      for (const [y, a] of [[16, 34], [54, 50], [94, 66]] as const) poligono(c, color, [[128, y - borde * 1.4], [128 + a + borde * 1.3, y + 56 + borde], [128 - a - borde * 1.3, y + 56 + borde]]);
      c.fillRect(118 - borde, 148, 20 + borde * 2, 24 + borde);
    };
    abeto(8, '#f6f4ee');
    abeto(0, '#2f8a46');
    c.fillStyle = '#7a4a28';
    c.fillRect(118, 150, 20, 22);
    for (const [x, y, color] of [[116, 64, '#ffd23a'], [142, 88, '#e8443a'], [104, 104, '#4aa8ff'], [128, 124, '#ffd23a'], [160, 138, '#4aa8ff'], [92, 140, '#e8443a']] as const) circulo(c, color, x, y, 8);
    circulo(c, '#ffd23a', 128, 15, 13);
  },
};

const texturas = new Map<string, THREE.CanvasTexture>();
export function texturaDibujo(id: string): THREE.CanvasTexture | undefined {
  const pintar = Object.hasOwn(DIBUJOS, id) ? DIBUJOS[id] : undefined;
  if (!pintar) return undefined;
  let t = texturas.get(id);
  if (!t) {
    const lienzo = document.createElement('canvas');
    lienzo.width = 256;
    lienzo.height = 192;
    pintar(lienzo.getContext('2d')!);
    t = new THREE.CanvasTexture(lienzo);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    texturas.set(id, t);
  }
  return t;
}

/** El trozo del torso donde va el dibujo (medio ancho, y de qué altura a cuál): en el pecho y en la espalda. */
const PECHO = { x: 0.105, y0: 0.2, y1: 0.35 } as const;

/**
 * La geometría del dibujo: las caras del torso que miran hacia delante o hacia
 * atrás (`puntos`, de tres en tres, en reposo), separadas un pelo hacia fuera
 * y con el dibujo proyectado de frente. Así se pega a la camiseta de cada
 * muñeco, sea como sea.
 */
export function pegarDibujo(puntos: readonly THREE.Vector3[]): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const n = new THREE.Vector3();
  const lado = new THREE.Vector3();
  for (let i = 0; i + 2 < puntos.length; i += 3) {
    const cara = [puntos[i]!, puntos[i + 1]!, puntos[i + 2]!] as const;
    n.subVectors(cara[1], cara[0]).cross(lado.subVectors(cara[2], cara[0])).normalize();
    // Ni los costados ni el cinturón.
    if (Math.abs(n.z) < 0.35 || Math.max(cara[0].y, cara[1].y, cara[2].y) < 0.22) continue;
    const s = Math.sign(n.z);
    for (const p of cara) {
      pos.push(p.x + n.x * 0.004, p.y + n.y * 0.004, p.z + n.z * 0.004);
      // En la espalda, del revés: que se lea.
      uv.push(0.5 + (s * p.x) / (2 * PECHO.x), (p.y - PECHO.y0) / (PECHO.y1 - PECHO.y0));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
