/*
 * Los VENDEDORES de La Expedición, dibujados (decisión 114): el PNJ, con el
 * mismo muñeco que el escalador (o la escaladora) pero con su ropa de
 * trabajo y un gorro de cocinero, subido a un taburete detrás de su PUESTO:
 * el mostrador, cuatro palos, un toldo de rayas con los colores de la
 * ciudad, un letrero con lo que vende y lo que cuesta, y la comida encima
 * del mostrador. Mira hacia donde se llega y, si te acercas, se gira hacia
 * ti. Al comprar, te da la comida: sale del mostrador y vuela hasta tus manos.
 *
 * El gorro va colgado del hueso de la cabeza (se mueve con ella: Gabi, «el
 * gorro está flotando encima del casco»). El casco del escalador es parte de
 * la malla de la cabeza y no se puede quitar: se pinta de blanco y queda
 * como la banda del gorro.
 *
 * Solo se ve el de la ciudad en la que se juega (un personaje animado pesa:
 * no tiene sentido tener siete). Dónde está y qué vende sale de
 * reglas/vendedores.ts; esto solo dibuja.
 */
import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { crearPersonaje, type Personaje } from '../jugador/personaje.ts';
import { cambiosDeLook, type Look } from '../nucleo/tienda.ts';
import type { Aspecto } from '../red/protocolo.ts';
import { crearHueso } from './hueso.ts';
import { VENDEDORES, type Comida, type Vendedor } from '../reglas/vendedores.ts';

/** Cómo es cada puesto: quién vende, con qué ropa, los colores del toldo y del mostrador. */
const ESTILO: Record<Comida, { aspecto: Aspecto; look: Look; toldo: [string, string]; frente: number; traje?: 'kimono' | 'carnaval' }> = {
  horchata: { aspecto: 'escaladora', look: { ropa: 'ropa-blanco', pantalones: 'pantalones-verde' }, toldo: ['#ffffff', '#ff8a2a'], frente: 0xf2efe6 },
  calamares: { aspecto: 'escalador', look: { ropa: 'ropa-rojo', pantalones: 'pantalones-negro', cabeza: 'cabeza-blanco' }, toldo: ['#ffffff', '#c8302c'], frente: 0x9c2a26 },
  crepe: { aspecto: 'escaladora', look: { ropa: 'ropa-negro', pantalones: 'pantalones-gris' }, toldo: ['#ffffff', '#2b4fa8'], frente: 0x2b4fa8 },
  fishchips: { aspecto: 'escalador', look: { ropa: 'ropa-esmeralda', pantalones: 'pantalones-negro', cabeza: 'cabeza-blanco' }, toldo: ['#1d2c55', '#c8302c'], frente: 0x1d2c55 },
  perrito: { aspecto: 'escalador', look: { ropa: 'ropa-rojo', pantalones: 'pantalones-gris', cabeza: 'cabeza-blanco' }, toldo: ['#ffd23a', '#2a62c8'], frente: 0xb8bcc4 },
  pizza: { aspecto: 'escaladora', look: { ropa: 'ropa-verde', pantalones: 'pantalones-rojo' }, toldo: ['#2f9a4a', '#ffffff'], frente: 0xc8302c },
  falafel: { aspecto: 'escalador', look: { ropa: 'ropa-naranja', pantalones: 'pantalones-marron', cabeza: 'cabeza-blanco' }, toldo: ['#f2c14a', '#8a4a22'], frente: 0x8a5a32 },
  dango: { aspecto: 'escaladora', look: { ropa: 'ropa-rosa', pantalones: 'pantalones-negro', cabeza: 'cabeza-negro' }, toldo: ['#f4b8cc', '#ffffff'], frente: 0xc8342c, traje: 'kimono' },
  acai: { aspecto: 'escaladora', look: { ropa: 'ropa-amarillo', pantalones: 'pantalones-verde', cabeza: 'cabeza-negro' }, toldo: ['#ffd23a', '#2f9a4a'], frente: 0x6a2f86, traje: 'carnaval' },
  tajin: { aspecto: 'escaladora', look: { ropa: 'ropa-naranja', pantalones: 'pantalones-marron', cabeza: 'cabeza-negro' }, toldo: ['#c84838', '#f4dca4'], frente: 0x1f7a6a },
  picarones: { aspecto: 'escaladora', look: { ropa: 'ropa-rojo', pantalones: 'pantalones-negro', cabeza: 'cabeza-negro' }, toldo: ['#d0242c', '#ffffff'], frente: 0x8a4a2a },
  blinis: { aspecto: 'escaladora', look: { ropa: 'ropa-rojo', pantalones: 'pantalones-negro', cabeza: 'cabeza-blanco' }, toldo: ['#c8202c', '#f4e4b0'], frente: 0x1c3a7a },
  gyros: { aspecto: 'escaladora', look: { ropa: 'ropa-blanco', pantalones: 'pantalones-azul', cabeza: 'cabeza-negro' }, toldo: ['#1f5fb8', '#ffffff'], frente: 0xf4f1ea },
  baozi: { aspecto: 'escaladora', look: { ropa: 'ropa-rojo', pantalones: 'pantalones-negro', cabeza: 'cabeza-negro' }, toldo: ['#c8201c', '#f2c24a'], frente: 0x7c1a16 },
  samosa: { aspecto: 'escaladora', look: { ropa: 'ropa-naranja', pantalones: 'pantalones-rojo', cabeza: 'cabeza-negro' }, toldo: ['#e83e8c', '#ffc83a'], frente: 0x1f8a86 },
  cochinita: { aspecto: 'escaladora', look: { ropa: 'ropa-blanco', pantalones: 'pantalones-rojo', cabeza: 'cabeza-negro' }, toldo: ['#e8308a', '#ffb82a'], frente: 0x2f8a7a },
  meatpie: { aspecto: 'escalador', look: { ropa: 'ropa-verde', pantalones: 'pantalones-marron', cabeza: 'cabeza-blanco' }, toldo: ['#f4c83a', '#1f7a4a'], frente: 0x1f6a44 },
};

/** Una textura de rayas (para el toldo). */
function rayas(a: string, b: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 8;
  const ctx = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? a : b;
    ctx.fillRect(i * 16, 0, 16, 8);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** El letrero: lo que vende y lo que cuesta, en una tablilla que mira a los dos lados. */
function letrero(texto: string): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3b2a1c';
  ctx.beginPath();
  ctx.roundRect(4, 4, 504, 88, 18);
  ctx.fill();
  ctx.strokeStyle = '#e8c87a';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = '#fff4d6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let tam = 46;
  do ctx.font = `bold ${tam--}px system-ui, sans-serif`;
  while (ctx.measureText(texto).width > 470 && tam > 20);
  ctx.fillText(texto, 256, 50);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.4), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, transparent: true }));
}

const mate = (color: number, roughness = 0.7) => new THREE.MeshStandardMaterial({ color, roughness });

/** La comida encima del mostrador (en metros, con y = 0 el tablero y +z hacia el cliente). */
function comida(c: Comida): THREE.Group {
  const g = new THREE.Group();
  const poner = (geo: THREE.BufferGeometry, color: number, x: number, y: number, z: number, rot?: [number, number, number]) => {
    const m = new THREE.Mesh(geo, mate(color, 0.6));
    m.position.set(x, y, z);
    if (rot) m.rotation.set(...rot);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  const plato = (x: number) => poner(new THREE.CylinderGeometry(0.17, 0.15, 0.025, 16), 0xf4f4f0, x, 0.012, 0);
  switch (c) {
    case 'horchata':
      for (const x of [-0.45, -0.15]) poner(new THREE.CylinderGeometry(0.06, 0.045, 0.16, 10), 0xf6f0de, x, 0.08, 0.05);
      plato(0.35);
      for (const dz of [-0.06, 0.03, 0.12]) poner(new THREE.CapsuleGeometry(0.022, 0.2, 4, 8), 0xd9a45a, 0.35, 0.05, dz - 0.03, [0, 0, Math.PI / 2]);
      break;
    case 'calamares':
      for (const x of [-0.35, 0.3]) {
        plato(x);
        poner(new THREE.CapsuleGeometry(0.055, 0.22, 4, 10), 0xd69a52, x, 0.07, 0, [0, 0, Math.PI / 2]);
      }
      break;
    case 'crepe':
      for (const x of [-0.35, 0.3]) {
        plato(x);
        poner(new THREE.ConeGeometry(0.09, 0.26, 3, 1, true), 0xe8b868, x, 0.06, 0, [Math.PI / 2, 0, 0]);
      }
      break;
    case 'fishchips':
      for (const x of [-0.35, 0.3]) {
        poner(new THREE.ConeGeometry(0.1, 0.24, 10, 1, true), 0xf4f0e2, x, 0.12, 0, [Math.PI, 0, 0]);
        for (let i = 0; i < 5; i++) poner(new THREE.BoxGeometry(0.018, 0.12, 0.018), 0xf2c94a, x + (i - 2) * 0.025, 0.25, (i % 2) * 0.02, [0, 0, (i - 2) * 0.15]);
      }
      break;
    case 'perrito':
      for (const x of [-0.35, 0.3]) {
        poner(new THREE.CapsuleGeometry(0.045, 0.2, 4, 10), 0xe0a860, x, 0.045, 0, [0, 0, Math.PI / 2]);
        poner(new THREE.CapsuleGeometry(0.025, 0.26, 4, 8), 0xb8402e, x, 0.08, 0, [0, 0, Math.PI / 2]);
      }
      break;
    case 'pizza':
      for (const x of [-0.35, 0.3]) {
        const p = poner(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 3, 1, false, 0, Math.PI / 3), 0xf2c35a, x, 0.012, 0.06);
        p.rotation.y = Math.PI * 0.85;
        for (let i = 0; i < 3; i++) poner(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 8), 0xb8302a, x - 0.02 + i * 0.03, 0.026, -0.02 + (i % 2) * 0.05);
      }
      break;
    case 'falafel':
      poner(new THREE.CylinderGeometry(0.17, 0.12, 0.07, 14), 0x3a6ea8, 0, 0.035, 0);
      for (let i = 0; i < 6; i++) poner(new THREE.SphereGeometry(0.04, 8, 6), 0x8a5a2a, Math.cos(i) * 0.08, 0.09, Math.sin(i) * 0.08);
      break;
    case 'dango':
      // Tres bolitas (rosa, blanca y verde) en cada pincho.
      for (const x of [-0.35, 0.3]) {
        plato(x);
        for (const dz of [-0.06, 0.06]) {
          poner(new THREE.CylinderGeometry(0.006, 0.006, 0.34, 5), 0xc8a064, x, 0.06, dz, [0, 0, Math.PI / 2]);
          [0xf2a0bc, 0xfaf4ea, 0x9cc078].forEach((c, i) => poner(new THREE.SphereGeometry(0.042, 10, 8), c, x - 0.08 + i * 0.08, 0.06, dz));
        }
      }
      break;
    case 'acai':
      // El cuenco con la crema morada, las rodajas de plátano, la granola y una fresa.
      for (const x of [-0.35, 0.3]) {
        poner(new THREE.SphereGeometry(0.15, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.75, 1), 0xd8a870, x, 0.115, 0);
        poner(new THREE.SphereGeometry(0.142, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.35, 1), 0x4c1f5c, x, 0.112, 0);
        for (let i = 0; i < 4; i++) poner(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 10), 0xfbe8a4, x - 0.07 + i * 0.045, 0.158, 0.045, [0.3, 0, 0]);
        for (let i = 0; i < 8; i++) poner(new THREE.BoxGeometry(0.018, 0.014, 0.018), i % 2 ? 0xc08a44 : 0xe0b468, x - 0.07 + (i % 4) * 0.045, 0.152, -0.03 - Math.floor(i / 4) * 0.03);
        poner(new THREE.SphereGeometry(0.026, 8, 6), 0xd8283c, x + 0.08, 0.15, 0);
      }
      break;
    case 'tajin':
      // El tajín: la cazuela de barro vidriado con su tapa de cono; una, destapada, con el cuscús, la verdura y los trozos de carne.
      for (const x of [-0.4, 0.34]) {
        poner(new THREE.CylinderGeometry(0.2, 0.15, 0.08, 20), 0xb85a30, x, 0.05, 0);
        poner(new THREE.CylinderGeometry(0.205, 0.205, 0.02, 20), 0x2a7a8a, x, 0.095, 0);
      }
      poner(new THREE.ConeGeometry(0.185, 0.3, 20), 0xc8683a, -0.4, 0.255, 0);
      poner(new THREE.SphereGeometry(0.035, 10, 8), 0x2a7a8a, -0.4, 0.415, 0);
      poner(new THREE.SphereGeometry(0.17, 16, 8).scale(1, 0.42, 1), 0xf0c860, 0.34, 0.1, 0);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        poner(new THREE.SphereGeometry(0.034, 7, 5), [0xe8702a, 0x7a3a20, 0x5a9a3a][i % 3]!, 0.34 + Math.cos(a) * 0.1, 0.155, Math.sin(a) * 0.1);
      }
      break;
    case 'picarones':
      // Los picarones: aros fritos y dorados, de tres en tres en su plato, con un hilo de miel de chancaca por encima.
      for (const x of [-0.35, 0.3]) {
        plato(x);
        [[-0.05, -0.04], [0.06, -0.03], [0, 0.06]].forEach(([dx, dz], i) => {
          poner(new THREE.TorusGeometry(0.06, 0.026, 8, 16).rotateX(Math.PI / 2), i % 2 ? 0xc87a2c : 0xd8902e, x + dx!, 0.04 + i * 0.012, dz!);
          poner(new THREE.TorusGeometry(0.06, 0.008, 5, 16, Math.PI * 1.2).rotateX(Math.PI / 2), 0x5a2a12, x + dx!, 0.068 + i * 0.012, dz!);
        });
      }
      break;
    case 'blinis':
      // Los blinis: tortitas finas y doradas, dobladas en triángulo de dos en dos, con su cucharada de nata agria y un poco de mermelada roja.
      for (const x of [-0.35, 0.3]) {
        plato(x);
        [-0.05, 0.05].forEach((dz, i) => {
          poner(new THREE.CylinderGeometry(0.11, 0.11, 0.018, 3).rotateY(i * 0.4), i ? 0xe2a650 : 0xd8983e, x, 0.04 + i * 0.02, dz);
        });
        poner(new THREE.SphereGeometry(0.04, 10, 6).scale(1, 0.55, 1), 0xfaf6ec, x - 0.02, 0.085, 0);
        poner(new THREE.SphereGeometry(0.025, 8, 5).scale(1, 0.5, 1), 0xb0102a, x + 0.04, 0.08, 0.03);
      }
      break;
    case 'cochinita':
      // Los tacos: una tabla con las tortillas dobladas, la cochinita anaranjada y la cebolla morada; y el molcajete con la salsa de habanero.
      poner(new THREE.BoxGeometry(0.72, 0.03, 0.42), 0x8a5a34, -0.12, 0.015, 0);
      for (let k = 0; k < 4; k++) {
        const x = -0.38 + k * 0.17;
        poner(new THREE.CylinderGeometry(0.115, 0.115, 0.075, 16, 1, false, 0, Math.PI).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), 0xf0d48a, x, 0.035, 0);
        poner(new THREE.SphereGeometry(0.1, 10, 6).scale(0.42, 0.42, 1), 0xc8501e, x, 0.13, 0);
        for (let j = 0; j < 3; j++) poner(new THREE.TorusGeometry(0.022, 0.007, 4, 10).rotateX(1.2 + j), 0xc83a8a, x, 0.175, -0.05 + j * 0.05);
      }
      poner(new THREE.CylinderGeometry(0.12, 0.08, 0.1, 14), 0x5a5654, 0.42, 0.06, 0);
      poner(new THREE.CylinderGeometry(0.095, 0.095, 0.012, 14), 0xe87a1e, 0.42, 0.11, 0);
      break;
    case 'samosa':
      // Las samosas: una bandeja de latón con las empanadillas de tres picos, doradas, y dos cuencos de salsa (verde y roja).
      poner(new THREE.CylinderGeometry(0.36, 0.33, 0.035, 24), 0xd8a43c, -0.12, 0.02, 0);
      for (const [dx, dz, y, g] of [[-0.2, -0.14, 0, 0], [0.02, -0.17, 0, 1.2], [0.2, -0.03, 0, 2.3], [0.1, 0.17, 0, 3.3], [-0.14, 0.17, 0, 4.4], [-0.22, 0.02, 0, 5.2], [0, 0, 0.1, 0.6], [-0.08, 0.05, 0.12, 2.6]] as const)
        poner(new THREE.ConeGeometry(0.105, 0.17, 3).rotateY(g), y > 0 ? 0xe0a048 : 0xc8842e, -0.12 + dx, 0.12 + y, dz);
      for (const [x, z, c] of [[0.4, -0.12, 0x4a9a3a], [0.4, 0.14, 0xb8301e]] as const) {
        poner(new THREE.CylinderGeometry(0.095, 0.065, 0.075, 16), 0xe8dcc4, x, 0.04, z);
        poner(new THREE.CylinderGeometry(0.08, 0.08, 0.01, 16), c, x, 0.077, z);
      }
      break;
    case 'baozi':
      // Los baozi: tres cestas de bambú apiladas, con los bollos blancos y redondos, su pellizco arriba y el vapor.
      for (const [x, pisos] of [[-0.3, 1], [0.3, 3]] as const) {
        for (let k = 0; k < pisos; k++) {
          poner(new THREE.CylinderGeometry(0.2, 0.2, 0.085, 20), 0xc89a54, x, 0.045 + k * 0.095, 0);
          poner(new THREE.CylinderGeometry(0.205, 0.205, 0.016, 20), 0x9a6c32, x, 0.085 + k * 0.095, 0);
        }
        const y = 0.09 + (pisos - 1) * 0.095;
        for (const [dx, dz] of [[-0.075, -0.06], [0.075, -0.06], [0, 0.075]] as const) {
          poner(new THREE.SphereGeometry(0.075, 12, 8).scale(1, 0.72, 1), 0xfaf5ea, x + dx, y + 0.04, dz);
          poner(new THREE.ConeGeometry(0.022, 0.03, 6), 0xf0e6d2, x + dx, y + 0.1, dz);
        }
      }
      break;
    case 'gyros':
      // Los gyros: la pita enrollada en su papel azul, con la carne dorada, el tomate, la cebolla y el tzatziki asomando; al lado, el espetón de carne que gira.
      for (const x of [-0.42, -0.14]) {
        plato(x);
        poner(new THREE.CylinderGeometry(0.062, 0.035, 0.2, 12).rotateX(-1.15), 0xeed9a8, x, 0.07, 0.01);
        poner(new THREE.CylinderGeometry(0.066, 0.038, 0.11, 12).rotateX(-1.15), 0x2f6fc0, x, 0.055, 0.05);
        for (const [dx, dy, c] of [[-0.03, 0.015, 0x8a4a22], [0.028, 0.02, 0xa85c2a], [0, 0.04, 0xd8342c], [0.01, 0.0, 0xf8f6ee], [-0.02, 0.045, 0xb884b8]] as const) poner(new THREE.SphereGeometry(0.026, 8, 6), c, x + dx, 0.1 + dy, -0.095);
      }
      poner(new THREE.CylinderGeometry(0.15, 0.16, 0.03, 18), 0x9aa0a8, 0.36, 0.03, 0);
      poner(new THREE.CylinderGeometry(0.014, 0.014, 0.52, 8), 0xc8ccd2, 0.36, 0.3, 0);
      for (let i = 0; i < 6; i++) poner(new THREE.CylinderGeometry(0.075 + i * 0.011, 0.068 + i * 0.011, 0.058, 14), i % 2 ? 0x9a5428 : 0x7e3f1c, 0.36, 0.09 + i * 0.06, 0);
      break;
    case 'meatpie':
      // El pastelito redondo de carne, con su tapa dorada de borde rizado y un buen chorro de kétchup encima.
      for (const x of [-0.35, 0.3]) {
        plato(x);
        poner(new THREE.CylinderGeometry(0.13, 0.1, 0.07, 18), 0xd89a4a, x, 0.06, 0);
        poner(new THREE.CylinderGeometry(0.12, 0.13, 0.022, 18), 0xe8b25c, x, 0.105, 0);
        for (let i = 0; i < 14; i++) poner(new THREE.SphereGeometry(0.017, 6, 5), 0xc88838, x + Math.cos((i / 14) * Math.PI * 2) * 0.125, 0.1, Math.sin((i / 14) * Math.PI * 2) * 0.125);
        poner(new THREE.SphereGeometry(0.06, 12, 6).scale(1, 0.28, 1), 0xc8201c, x, 0.118, 0);
      }
      break;
  }
  return g;
}

/** Dónde está el hueso en el mostrador (m, a un lado de la comida). */
const HUESO_EN_PUESTO = 0.82;

/** El puesto entero, en el marco del vendedor (él en el origen mirando a +z). */
function puesto(c: Comida, textoLetrero: string): THREE.Group {
  const e = ESTILO[c];
  const P = VENDEDORES.puesto;
  const M = VENDEDORES.mostrador;
  const g = new THREE.Group();
  const madera = mate(0x8a6440);
  // El mostrador: el frente de color y el tablero de madera.
  const frente = new THREE.Mesh(new THREE.BoxGeometry(P.ancho, M.alto - 0.06, M.fondo), mate(e.frente));
  frente.position.set(0, (M.alto - 0.06) / 2, M.desde + M.fondo / 2);
  const tablero = new THREE.Mesh(new THREE.BoxGeometry(P.ancho + 0.08, 0.06, M.fondo + 0.1), madera);
  tablero.position.set(0, M.alto - 0.03, M.desde + M.fondo / 2);
  // Los palos del toldo, en las esquinas.
  const palo = new THREE.CylinderGeometry(0.035, 0.035, VENDEDORES.toldo, 6);
  for (const x of [-P.ancho / 2 + 0.05, P.ancho / 2 - 0.05])
    for (const z of [P.atras + 0.05, P.delante - 0.05]) {
      const p = new THREE.Mesh(palo, madera);
      p.position.set(x, VENDEDORES.toldo / 2, z);
      g.add(p);
    }
  // El toldo, de rayas, algo inclinado hacia el cliente, y su faldón por delante.
  const tela = new THREE.MeshStandardMaterial({ map: rayas(e.toldo[0], e.toldo[1]), roughness: 0.8, side: THREE.DoubleSide });
  const fondo = P.delante - P.atras + 0.3;
  const toldo = new THREE.Mesh(new THREE.PlaneGeometry(P.ancho + 0.3, fondo), tela);
  toldo.rotation.x = -Math.PI / 2 + 0.18;
  toldo.position.set(0, VENDEDORES.toldo + 0.05, (P.atras + P.delante) / 2 + 0.1);
  const faldon = new THREE.Mesh(new THREE.PlaneGeometry(P.ancho + 0.3, 0.22), tela);
  faldon.position.set(0, VENDEDORES.toldo - 0.18, P.delante + 0.24);
  // El letrero, colgado por delante del toldo.
  const cartel = letrero(textoLetrero);
  cartel.position.set(0, VENDEDORES.toldo + 0.42, P.delante + 0.1);
  // La comida, encima del tablero.
  const plato = comida(c);
  plato.position.set(0, M.alto, M.desde + M.fondo / 2);
  // Y, en una esquina, el hueso para el lobo (decisión 137).
  const hueso = crearHueso();
  hueso.position.set(HUESO_EN_PUESTO, M.alto + 0.055, M.desde + M.fondo / 2 + 0.12);
  hueso.rotation.y = 0.5;
  g.add(frente, tablero, toldo, faldon, cartel, plato, hueso);
  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && o !== cartel) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

/**
 * Le pone el gorro de cocinero: se mide la cabeza (con el muñeco quieto, de
 * pie en el origen), se hace el gorro a su medida, encajado en lo alto de la
 * cabeza (sin hueco), y se cuelga del hueso de la cabeza: se mueve con ella.
 */
function ponerGorro(p: Personaje): THREE.Object3D[] {
  p.raiz.position.set(0, 0, 0);
  p.raiz.rotation.set(0, 0, 0);
  p.raiz.updateMatrixWorld(true);
  const malla = p.raiz.getObjectByName('head-mesh');
  const hueso = p.raiz.getObjectByName('head');
  if (!malla || !hueso) return [];
  const caja = new THREE.Box3().setFromObject(malla, true);
  const ancho = Math.min(caja.max.x - caja.min.x, caja.max.z - caja.min.z);
  const cx = (caja.min.x + caja.max.x) / 2;
  const cz = (caja.min.z + caja.max.z) / 2;
  const blanco = mate(0xf8f8f4, 0.9);
  const g = new THREE.Group();
  // La banda: rodea lo alto de la cabeza (baja 12 cm para que no quede hueco).
  const radio = ancho * 0.36;
  const banda = new THREE.Mesh(new THREE.CylinderGeometry(radio, radio, 0.2, 20), blanco);
  banda.position.set(cx, caja.max.y - 0.02, cz);
  // La copa, ahuecada y más ancha que la banda.
  const copa = new THREE.Mesh(new THREE.SphereGeometry(radio * 1.25, 18, 12).scale(1, 0.62, 1), blanco);
  copa.position.set(cx, caja.max.y + 0.17, cz);
  g.add(banda, copa);
  for (const m of [banda, copa]) m.castShadow = true;
  hueso.attach(g);
  return [g];
}

/** La tela del kimono: rosa, con flores de cerezo blancas repartidas. */
function telaKimono(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e87a9c';
  ctx.fillRect(0, 0, 256, 256);
  for (const [x, y, r] of [[40, 48, 22], [150, 30, 15], [210, 110, 22], [96, 128, 16], [30, 190, 15], [150, 208, 22]] as const) {
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + x;
      ctx.fillStyle = '#fff0f4';
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.46, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f0c050';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

type Prendas = [THREE.BufferGeometry, THREE.Material][];

/**
 * Para vestir a un muñeco con piezas sueltas: `poner(hueso, piezas)` las
 * cuelga de ese hueso (se mueven con él). Las piezas, en las unidades del
 * modelo en reposo, que mide 0,67 de alto y mira a +z. `puestas`: lo puesto.
 */
function percha(p: Personaje): { puestas: THREE.Object3D[]; poner(hueso: string, piezas: Prendas): void } {
  p.raiz.position.set(0, 0, 0);
  p.raiz.rotation.set(0, 0, 0);
  const modelo = p.raiz.getObjectByName('body-mesh')?.parent;
  const puestas: THREE.Object3D[] = [];
  return {
    puestas,
    poner(hueso, piezas) {
      const h = p.raiz.getObjectByName(hueso);
      if (!h || !modelo) return;
      const g = new THREE.Group();
      for (const [geometria, material] of piezas) {
        const m = new THREE.Mesh(geometria, material);
        m.castShadow = true;
        g.add(m);
      }
      modelo.add(g);
      p.raiz.updateMatrixWorld(true);
      h.attach(g);
      puestas.push(g);
    },
  };
}

/**
 * Viste de CARNAVAL (decisión 130), como en un desfile de samba: la corona
 * dorada con su abanico de plumas, el collar ancho, las hombreras de plumas,
 * el cinturón y la falda de volantes de colores.
 */
function ponerCarnaval(p: Personaje): THREE.Object3D[] {
  const { puestas, poner } = percha(p);
  const oro = new THREE.MeshStandardMaterial({ color: 0xffc83a, roughness: 0.35, metalness: 0.5, emissive: 0x4a3004, side: THREE.DoubleSide });
  const plumas = [0xf0469a, 0xff8a2a, 0x2fae62, 0x2f9ae0].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, side: THREE.DoubleSide }));
  const verde = mate(0x1fa05a);
  // Una pluma: una hoja fina y plana hacia +y.
  const pluma = (largo: number, ancho: number) => new THREE.SphereGeometry(1, 8, 8).scale(ancho, largo / 2, 0.008).translate(0, largo / 2, 0);
  // La falda: tres volantes, cada uno más ancho hacia abajo.
  const volante = (r0: number, r1: number, y0: number, y1: number) => new THREE.CylinderGeometry(r1, r0, y1 - y0, 20, 1, true).scale(1, 1, 0.9).translate(0, (y0 + y1) / 2, -0.01);
  poner('torso', [
    [volante(0.25, 0.185, 0.05, 0.12), plumas[0]!],
    [volante(0.225, 0.175, 0.105, 0.17), plumas[1]!],
    [volante(0.2, 0.168, 0.155, 0.21), plumas[2]!],
    [new THREE.CylinderGeometry(0.174, 0.178, 0.035, 20).scale(1, 1, 0.86).translate(0, 0.215, -0.01), oro],
    // El collar, en dos vueltas, con su piedra.
    [new THREE.CylinderGeometry(0.1, 0.16, 0.05, 20, 1, true).scale(1, 1, 0.88).translate(0, 0.365, -0.005), oro],
    [new THREE.SphereGeometry(0.026, 10, 8).scale(1, 1.2, 0.6).translate(0, 0.325, 0.132), verde],
  ]);
  // Las hombreras: un manojo de plumas en cada hombro.
  for (const s of [-1, 1]) {
    poner(s > 0 ? 'arm-left' : 'arm-right', [0, 1, 2, 3].map((k): [THREE.BufferGeometry, THREE.Material] => [pluma(0.17, 0.034).rotateZ(-s * (0.75 + k * 0.34)).translate(s * 0.135, 0.335, -0.045 + k * 0.02), plumas[k]!]));
  }
  // La corona, con su piedra, y el abanico de plumas, por detrás de la cabeza.
  const abanico = Array.from({ length: 13 }, (_, i): [THREE.BufferGeometry, THREE.Material] => {
    const a = -1.2 + (2.4 * i) / 12;
    return [pluma(i % 2 ? 0.3 : 0.37, 0.042).translate(0, 0.12, (i % 2) * 0.012).rotateZ(a).translate(0, 0.62, -0.12), plumas[i % plumas.length]!];
  });
  const picos = Array.from({ length: 5 }, (_, i): [THREE.BufferGeometry, THREE.Material] => {
    const a = -0.9 + (1.8 * i) / 4;
    return [new THREE.ConeGeometry(0.032, i === 2 ? 0.13 : 0.09, 4).translate(Math.sin(a) * 0.212, 0.63, Math.cos(a) * 0.2 - 0.005), oro];
  });
  poner('head', [[new THREE.CylinderGeometry(0.225, 0.232, 0.06, 24, 1, true).scale(1, 1, 0.95).translate(0, 0.575, -0.005), oro], [new THREE.SphereGeometry(0.028, 10, 8).translate(0, 0.585, 0.212), verde], ...picos, ...abanico]);
  return puestas;
}

/**
 * Viste de KIMONO (decisión 129): la túnica hasta los tobillos, el cuello
 * blanco cruzado, el obi (la faja) con su lazo a la espalda, las mangas anchas
 * y el moño con sus palillos y su flor. Cada pieza, a la medida del muñeco en
 * reposo, va colgada de su hueso (`percha`). Devuelve lo puesto, para quitarlo.
 */
function ponerKimono(p: Personaje): THREE.Object3D[] {
  const { puestas, poner } = percha(p);
  const tela = new THREE.MeshStandardMaterial({ map: telaKimono(), roughness: 0.85, side: THREE.DoubleSide });
  const blanco = mate(0xfdf8f4);
  const faja = mate(0xb8283c);
  const oro = mate(0xe8b850);
  const pelo = mate(0x221c22, 0.6);
  // La túnica: un tubo ovalado que se abre hacia abajo. El cuello, dos tiras que se cruzan en el pecho.
  const tubo = (r0: number, r1: number, y0: number, y1: number, z = -0.012) => new THREE.CylinderGeometry(r1, r0, y1 - y0, 20).scale(1, 1, 0.84).translate(0, (y0 + y1) / 2, z);
  const tira = (x: number, giro: number) => new THREE.BoxGeometry(0.034, 0.15, 0.016).rotateZ(giro).rotateX(-0.12).translate(x, 0.312, 0.121);
  poner('torso', [
    [tubo(0.2, 0.172, 0.025, 0.2), tela],
    [tubo(0.172, 0.15, 0.2, 0.372), tela],
    [tira(-0.034, 0.5), blanco],
    [tira(0.034, -0.5), blanco],
    [tubo(0.18, 0.172, 0.168, 0.25), faja],
    [tubo(0.183, 0.181, 0.2, 0.217), oro],
    // El lazo del obi, a la espalda.
    [new THREE.BoxGeometry(0.2, 0.14, 0.09).translate(0, 0.262, -0.2), faja],
    [new THREE.BoxGeometry(0.05, 0.15, 0.1).translate(0, 0.262, -0.2), oro],
  ]);
  // Las mangas: anchas y abiertas en la mano.
  for (const s of [-1, 1]) {
    const manga = new THREE.CylinderGeometry(0.115, 0.072, 0.2, 12, 1, true).scale(1, 1, 0.9).rotateZ(-s * (Math.PI / 2 + 0.22)).translate(s * 0.215, 0.277, 0.004);
    poner(s > 0 ? 'arm-left' : 'arm-right', [[manga, tela]]);
  }
  // El moño, con dos palillos dorados, y una flor de cerezo a un lado.
  const flor = Array.from({ length: 5 }, (_, k): [THREE.BufferGeometry, THREE.Material] => {
    const a = (k / 5) * Math.PI * 2;
    return [new THREE.SphereGeometry(0.032, 8, 6).scale(1, 1, 0.5).translate(Math.cos(a) * 0.036, Math.sin(a) * 0.036, 0).rotateY(0.9).translate(0.235, 0.6, 0.125), blanco];
  });
  poner('head', [
    [new THREE.SphereGeometry(0.105, 14, 10).scale(1, 0.8, 1).translate(0, 0.715, -0.05), pelo],
    [new THREE.CylinderGeometry(0.009, 0.009, 0.36, 6).rotateZ(1.2).translate(0, 0.725, -0.05), oro],
    [new THREE.CylinderGeometry(0.009, 0.009, 0.36, 6).rotateZ(-1.2).translate(0, 0.725, -0.05), oro],
    ...flor,
    [new THREE.SphereGeometry(0.02, 8, 6).translate(0.25, 0.6, 0.137), oro],
  ]);
  return puestas;
}

/** El taburete: asiento redondo y tres patas, de `alto` m (también el de la tendera de la tienda, decisión 115). */
export function taburete(alto: number): THREE.Group {
  const madera = mate(0x6e4a2a);
  const g = new THREE.Group();
  const asiento = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 16), madera);
  asiento.position.y = alto - 0.03;
  g.add(asiento);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const pata = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, alto - 0.06, 6), madera);
    pata.position.set(Math.cos(a) * 0.2, (alto - 0.06) / 2, Math.sin(a) * 0.2);
    g.add(pata);
  }
  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  return g;
}

/** El hueso va al lobo: dónde está y qué hacer cuando lo coge. */
export interface ParaElLobo {
  donde(): { x: number; y: number; z: number };
  alLlegar(): void;
}

export function crearVendedores(modelos: Record<Aspecto, GLTF>, textoLetrero: (c: Comida) => string) {
  const grupo = new THREE.Group();
  grupo.name = 'vendedores';
  grupo.visible = false;
  const personas: Record<Aspecto, Personaje> = { escalador: crearPersonaje(modelos.escalador), escaladora: crearPersonaje(modelos.escaladora) };
  // La escaladora lleva el gorro de cocinera o el traje de la ciudad (el kimono en Tokio, el de carnaval en Río): se enseña lo que toque.
  const trajes = { kimono: ponerKimono(personas.escaladora), carnaval: ponerCarnaval(personas.escaladora) };
  const gorros = new Map<Personaje, THREE.Object3D[]>();
  for (const p of Object.values(personas)) {
    gorros.set(p, ponerGorro(p));
    p.raiz.visible = false;
    grupo.add(p.raiz);
  }
  let actual: { v: Vendedor; persona: Personaje; puesto: THREE.Group; mira: number } | null = null;
  /** La comida que te está dando: sale del mostrador y vuela hasta ti (`t` de 0 a 1 en `dura` s). */
  let entrega: { cosa: THREE.Group; desde: THREE.Vector3; t: number; perro?: ParaElLobo } | null = null;
  const DURA_ENTREGA = 0.8;
  function quitarEntrega() {
    if (!entrega) return;
    grupo.remove(entrega.cosa);
    entrega.cosa.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
    entrega = null;
  }

  function quitarPuesto() {
    if (!actual) return;
    grupo.remove(actual.puesto);
    actual.puesto.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.map?.dispose();
      mat.dispose();
    });
    actual.persona.raiz.visible = false;
    actual = null;
    quitarEntrega();
  }

  return {
    grupo,
    /** El vendedor de la ciudad en la que se juega (null: ninguno). */
    colocar(v: Vendedor | null) {
      quitarPuesto();
      grupo.visible = v !== null;
      if (!v) return;
      const e = ESTILO[v.comida];
      const persona = personas[e.aspecto];
      persona.vestir(cambiosDeLook(e.aspecto, e.look), null);
      for (const o of gorros.get(persona) ?? []) o.visible = !e.traje;
      for (const [cual, piezas] of Object.entries(trajes)) for (const o of piezas) o.visible = e.traje === cual;
      persona.raiz.visible = true;
      persona.colocar(v.x, v.y + VENDEDORES.taburete, v.z, v.orientacion);
      const p = puesto(v.comida, textoLetrero(v.comida));
      p.add(taburete(VENDEDORES.taburete));
      p.position.set(v.x, v.y, v.z);
      p.rotation.y = v.orientacion;
      grupo.add(p);
      actual = { v, persona, puesto: p, mira: v.orientacion };
    },
    /** Te da la comida (al comprar): sale de encima del mostrador. Con `perro`, el hueso, que vuela hasta la boca del lobo. */
    dar(perro?: ParaElLobo) {
      if (!actual) return;
      quitarEntrega();
      const { v } = actual;
      const cosa = perro ? crearHueso() : comida(v.comida);
      const delante = VENDEDORES.mostrador.desde + VENDEDORES.mostrador.fondo / 2;
      const desde = new THREE.Vector3(v.x + Math.sin(v.orientacion) * delante, v.y + VENDEDORES.mostrador.alto + 0.05, v.z + Math.cos(v.orientacion) * delante);
      cosa.position.copy(desde);
      cosa.rotation.y = v.orientacion;
      grupo.add(cosa);
      entrega = { cosa, desde, t: 0, perro };
    },
    /** Cada fotograma: respira (la animación de quieto), si estás cerca se gira hacia ti y, si te está dando la comida, vuela hasta ti. */
    actualizar(dt: number, jugador: { x: number; y: number; z: number }) {
      if (entrega) {
        entrega.t = Math.min(entrega.t + dt / DURA_ENTREGA, 1);
        const f = entrega.t;
        // Hasta el pecho del escalador, en un arco; menguando al final (se la come).
        const a = entrega.perro?.donde();
        const hasta = a ? new THREE.Vector3(a.x, a.y + 0.8, a.z) : new THREE.Vector3(jugador.x, jugador.y + 1, jugador.z);
        entrega.cosa.position.lerpVectors(entrega.desde, hasta, f);
        entrega.cosa.position.y += Math.sin(Math.PI * f) * 0.6;
        entrega.cosa.scale.setScalar(entrega.perro ? 1 : f < 0.75 ? 1.6 : 1.6 * (1 - (f - 0.75) / 0.25));
        if (f >= 1) {
          entrega.perro?.alLlegar();
          quitarEntrega();
        }
      }
      if (!actual) return;
      const { v, persona } = actual;
      const cerca = Math.hypot(jugador.x - v.x, jugador.z - v.z) < 8;
      const quiere = cerca ? Math.atan2(jugador.x - v.x, jugador.z - v.z) : v.orientacion;
      // Sin pasar de 70° a cada lado (está detrás del mostrador) y girando poco a poco.
      let d = Math.atan2(Math.sin(quiere - v.orientacion), Math.cos(quiere - v.orientacion));
      d = Math.min(Math.max(d, -1.2), 1.2);
      const objetivo = v.orientacion + d;
      const falta = Math.atan2(Math.sin(objetivo - actual.mira), Math.cos(objetivo - actual.mira));
      actual.mira += falta * Math.min(dt * 4, 1);
      persona.colocar(v.x, v.y + VENDEDORES.taburete, v.z, actual.mira);
      persona.animar('quieto', 0, 0, dt);
    },
  };
}
