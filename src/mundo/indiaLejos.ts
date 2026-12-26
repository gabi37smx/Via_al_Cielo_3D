/*
 * Las VISTAS DE LA INDIA (decisión 152). Solo se ven: no se pisan ni chocan.
 * Por código y de diseño propio, más cerca y más junto de lo que está:
 *
 * - El TAJ MAHAL con su estanque largo y sus cipreses, a la derecha del palacio.
 * - El FUERTE DE AMBER, en su cerro, a la izquierda, con la muralla por las lomas.
 * - El JAL MAHAL, el palacio que flota en medio de su lago, a la izquierda.
 * - El GANGES con sus escalinatas (ghats), sus templos y sus barcas, a la derecha.
 * - La ciudad ROSA, alrededor, y el HIMALAYA nevado, muy al fondo.
 *
 * Marco de la India: y = 0 el suelo (2910 m), el origen bajo el palacio; se
 * sube por −z y se mira hacia +z: la izquierda es +x.
 */
import * as THREE from 'three';
import { crearAzar, entre } from '../reglas/azar.ts';
import { barra, caja, encimaDe, fundir, juntar, lienzo, marcoDeSuelo, mate, plano } from './formas.ts';
import { crearLote, type Lote } from './muros.ts';
import { crearCiudad } from './valencia.ts';

const MARMOL = 0xfdf6ea;
const ARENISCA = 0xc06a4c;
const MIEL = 0xe6bc80;
const ROSA = 0xdc9078;
const ORO = 0xe8b23c;
const HUECO = 0x5a3a34;

/** Dónde está cada cosa. */
/** El Taj, de cara al palacio: su estanque apunta hacia quien lo mira desde las terrazas. */
const TAJ = { x: -315, z: 125, giro: -1.17, escala: 1.3 } as const;
const AMBER = { x: 275, z: 95 } as const;
const LAGO = { x: 215, z: -150, rx: 105, rz: 85 } as const;
const GANGES = { x: -205, ancho: 80, z0: -900, z1: -70 } as const;

/** El sol de la mañana, bajo y dorado: detrás de quien sube, por la izquierda. */
const LEVANTE = new THREE.Vector3(0.72, 0.36, -0.6).normalize();

/** El sol, con su halo dorado. Va con el cielo. */
export function crearSolIndia(): THREE.Mesh {
  const halo = lienzo(
    128,
    128,
    (ctx) => {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,252,232,1)');
      g.addColorStop(0.15, 'rgba(255,240,196,1)');
      g.addColorStop(0.2, 'rgba(255,214,140,0.6)');
      g.addColorStop(0.55, 'rgba(255,190,110,0.18)');
      g.addColorStop(1, 'rgba(255,190,110,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    },
    false,
  );
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(380, 380), new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  sol.position.copy(LEVANTE).multiplyScalar(770);
  sol.lookAt(0, 0, 0);
  sol.renderOrder = -1;
  sol.frustumCulled = false;
  return sol;
}

const cono = (x: number, y: number, z: number, r: number, h: number, n = 6) => new THREE.ConeGeometry(r, h, n).translate(x, y + h / 2, z);
/** Una cúpula de bulbo con su remate. */
function bulbo(l: Lote, color: number, x: number, y: number, z: number, r: number, n = 14): void {
  l.pon(color, new THREE.LatheGeometry([[0.82, 0], [1, 0.35], [0.98, 0.7], [0.74, 1.15], [0.36, 1.5], [0, 1.72]].map(([a, b]) => new THREE.Vector2(a! * r, b! * r)), n).translate(x, y, z));
  l.pon(ORO, cono(x, y + r * 1.66, z, r * 0.06, r * 0.5, 5));
}
/** Un templete: columnas y su cúpula. */
function templete(l: Lote, color: number, x: number, y: number, z: number, r: number): void {
  for (let k = 0; k < 6; k++) l.pon(color, new THREE.CylinderGeometry(r * 0.1, r * 0.1, r * 1.5, 4).translate(x + Math.cos(k * 1.047) * r * 0.8, y + r * 0.75, z + Math.sin(k * 1.047) * r * 0.8));
  l.pon(color, new THREE.CylinderGeometry(r * 1.15, r * 1.1, r * 0.16, 8).translate(x, y + r * 1.55, z));
  bulbo(l, color, x, y + r * 1.62, z, r * 0.8, 10);
}
/** Un arco en punta en una cara que mira a −z. */
function arco(x: number, y: number, z: number, m: number, h: number): THREE.BufferGeometry {
  const f = new THREE.Shape();
  f.moveTo(-m, 0);
  f.lineTo(m, 0);
  f.lineTo(m, h * 0.62);
  f.quadraticCurveTo(m * 0.8, h * 0.88, 0, h);
  f.quadraticCurveTo(-m * 0.8, h * 0.88, -m, h * 0.62);
  return new THREE.ShapeGeometry(f, 5).rotateY(Math.PI).translate(x, y, z);
}

/** El TAJ MAHAL, de cara a −z en su marco: la plataforma, el cuerpo achaflanado con sus cuatro fachadas, la gran cúpula, las cuatro pequeñas, los alminares, el estanque y los cipreses. */
function crearTaj(): THREE.Object3D[] {
  const l = crearLote();
  const g = new THREE.Group();
  l.pon(0xb8604a, caja(-78, 78, 0, 3, -48, 60));
  l.pon(MARMOL, caja(-46, 46, 3, 9, -46, 46));
  const w = 27;
  const c = 9; // el chaflán de las esquinas
  const planta = new THREE.Shape([[-w + c, -w], [w - c, -w], [w, -w + c], [w, w - c], [w - c, w], [-w + c, w], [-w, w - c], [-w, -w + c]].map(([a, b]) => new THREE.Vector2(a, b)));
  l.pon(MARMOL, new THREE.ExtrudeGeometry(planta, { depth: 27, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, 9, 0));
  for (let k = 0; k < 4; k++) {
    const gira = (p: THREE.BufferGeometry) => p.rotateY((k * Math.PI) / 2);
    l.pon(0xfffaf0, gira(caja(-10.5, 10.5, 9, 41, -w - 1.6, -w + 1)));
    l.pon(0xcfc0b0, gira(arco(0, 9, -w - 1.7, 7, 27)));
    l.pon(HUECO, gira(arco(0, 9, -w - 1.8, 3.2, 12)));
    for (const x of [-14.5, 14.5]) for (const y of [10, 23]) l.pon(0xcfc0b0, gira(arco(x, y, -w - 0.1, 2.7, 10.5)));
    const e = new THREE.Vector3(1, 0, 1).multiplyScalar(w - c / 2);
    for (const y of [10, 23]) l.pon(0xcfc0b0, arco(0, y, -(e.length() + 0.1), 2.7, 10.5).rotateY(Math.PI / 4 + (k * Math.PI) / 2));
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    templete(l, MARMOL, Math.cos(a) * 22, 36, Math.sin(a) * 22, 5);
    // El alminar de la esquina.
    const [x, z] = [Math.sign(Math.cos(a)) * 43, Math.sign(Math.sin(a)) * 43];
    l.pon(MARMOL, new THREE.CylinderGeometry(2, 2.9, 38, 10).translate(x, 28, z));
    for (const y of [21, 33, 45]) l.pon(0xe8dcc8, new THREE.CylinderGeometry(3.3, 2.6, 1.2, 10).translate(x, y, z));
    templete(l, MARMOL, x, 46, z, 2.2);
  }
  l.pon(MARMOL, new THREE.CylinderGeometry(13, 13, 9, 24).translate(0, 40, 0));
  bulbo(l, MARMOL, 0, 44, 0, 15.5, 28);
  // Las dos mezquitas de arenisca de los lados.
  for (const s of [-1, 1]) {
    l.pon(ARENISCA, caja(s * 98 - 12, s * 98 + 12, 0, 17, -24, 24));
    l.pon(MARMOL, arco(0, 1, -12.1, 5, 13).rotateY((-s * Math.PI) / 2).translate(s * 98, 0, 0));
    for (const z of [-14, 0, 14]) bulbo(l, MARMOL, s * 98, 17, z, z === 0 ? 6 : 4.6, 12);
  }
  // Los jardines: el césped, los paseos, el estanque largo y los cipreses.
  l.pon(0x7a9e4c, caja(-60, 60, 0, 0.5, -190, -49));
  l.pon(0xe8cda8, caja(-9, 9, 0.5, 0.8, -190, -49), caja(-60, 60, 0.5, 0.8, -124, -114));
  for (let z = -184; z < -54; z += 8) for (const s of [-1, 1]) l.pon(0x2f6a3a, new THREE.ConeGeometry(1.5, 8.5, 6).translate(s * 12.5, 4.8, z));
  const malla = fundir(l.mallas);
  const agua = new THREE.Mesh(plano(-4.5, 4.5, -186, -52, 1), new THREE.MeshStandardMaterial({ color: 0x9cc8dc, roughness: 0.08, metalness: 0.3, emissive: 0x2a4a58 }));
  g.add(malla, agua);
  g.position.set(TAJ.x, 0, TAJ.z);
  g.rotation.y = TAJ.giro;
  g.scale.setScalar(TAJ.escala);
  return [g];
}

/** Un cerro de facetas, ocre con matas. */
function cerro(semilla: number, x: number, z: number, r: number, h: number, largo = 1): THREE.BufferGeometry {
  const azar = crearAzar(semilla);
  const n = 20;
  const g = new THREE.ConeGeometry(r, h, n, 6, true);
  const p = g.attributes.position!;
  const mueve = Array.from({ length: (n + 1) * 7 }, () => 0.82 + azar() * 0.3);
  for (let i = 0; i < p.count; i++) {
    const v = mueve[i % (n + 1) === n ? i - n : i]!;
    // Arriba, plano: ahí va lo que se construye.
    const alto = Math.min((p.getY(i) + h / 2) * 1.35, h * 0.86);
    const abre = p.getY(i) > h * 0.3 ? 1.5 : 1;
    p.setXYZ(i, p.getX(i) * v * largo * abre, alto > 1 ? alto * (0.96 + (v - 0.97) * 0.2) : 0, p.getZ(i) * v * abre);
  }
  return g.toNonIndexed().translate(x, 0, z);
}

/** El FUERTE DE AMBER: el cerro, las murallas en escalones, los torreones y los pabellones de miel; y el Muro de Amer por las lomas. */
function crearAmber(): THREE.Object3D[] {
  const l = crearLote();
  const { x, z } = AMBER;
  const cerros = [cerro(1960, x, z, 120, 74, 1.15), cerro(1961, x + 130, z + 110, 130, 104), cerro(1962, x - 60, z + 190, 120, 88, 1.4), cerro(1963, x + 90, z - 130, 80, 40)];
  cerros.forEach((c, k) => l.pon(k ? 0xa88c5c : 0xb89a68, c.clone()));
  const h = 60;
  // Los cuerpos, cada vez más altos y más atrás (mirando al bazar: hacia −x y −z).
  for (const [dx, dz, w, d, y0, alto, c] of [[-22, -24, 104, 26, h - 26, 34, MIEL], [-6, -4, 92, 30, h - 10, 34, 0xf0cc94], [10, 18, 74, 28, h, 38, MIEL], [22, 34, 46, 20, h, 48, 0xf0cc94]] as const) {
    l.pon(c, caja(x + dx - w / 2, x + dx + w / 2, y0, y0 + alto, z + dz - d / 2, z + dz + d / 2));
    for (let q = -w / 2 + 3; q < w / 2 - 2; q += 5.4) l.pon(HUECO, arco(x + dx + q, y0 + alto - 9, z + dz - d / 2 - 0.1, 1.4, 5));
    for (let q = -w / 2; q < w / 2; q += 3) l.pon(c, caja(x + dx + q, x + dx + q + 1.7, y0 + alto, y0 + alto + 1.8, z + dz - d / 2, z + dz - d / 2 + 1));
    for (const s of [-1, 1]) {
      l.pon(0xd8a868, new THREE.CylinderGeometry(4.6, 5.6, alto + 4, 10).translate(x + dx + (s * w) / 2, y0 + alto / 2 + 1, z + dz - d / 2));
      templete(l, 0xf8dcae, x + dx + (s * w) / 2, y0 + alto + 3, z + dz - d / 2, 3.4);
    }
    templete(l, 0xf8dcae, x + dx, y0 + alto, z + dz, 4.6);
  }
  // El MURO DE AMER, que existe: va por las crestas alrededor del fuerte. De un tirón, siguiendo el cerro.
  const lomas = new THREE.Mesh(juntar(cerros), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const rayo = new THREE.Raycaster();
  const alto = (px: number, pz: number) => {
    rayo.set(new THREE.Vector3(px, 400, pz), new THREE.Vector3(0, -1, 0));
    return rayo.intersectObject(lomas)[0]?.point.y ?? 0;
  };
  const camino = [[x - 86, z + 8], [x - 92, z + 90], [x - 60, z + 190], [x + 30, z + 180], [x + 125, z + 110], [x + 150, z + 10]] as const;
  camino.forEach(([ax, az], k) => {
    const pie = alto(ax, az);
    l.pon(0xd8b078, new THREE.CylinderGeometry(4, 4.8, 22, 8).translate(ax, pie + 1, az));
    const b = camino[k + 1];
    if (!b) return;
    const largo = Math.hypot(b[0] - ax, b[1] - az);
    const n = Math.ceil(largo / 4);
    const giro = Math.atan2(-(b[1] - az), b[0] - ax);
    const altos = Array.from({ length: n + 1 }, (_, q) => alto(ax + ((b[0] - ax) * q) / n, az + ((b[1] - az) * q) / n));
    for (let q = 0; q < n; q++) {
      const [px, pz] = [ax + ((b[0] - ax) * (q + 0.5)) / n, az + ((b[1] - az) * (q + 0.5)) / n];
      const [bajo, arriba] = [Math.min(altos[q]!, altos[q + 1]!), Math.max(altos[q]!, altos[q + 1]!)];
      l.pon(0xcca468, caja(-largo / n / 2 - 0.1, largo / n / 2 + 0.1, bajo - 4, arriba + 5.5, -1.4, 1.4).rotateY(giro).translate(px, 0, pz));
    }
  });
  return [fundir(l.mallas)];
}

const elipse = (x: number, z: number, rx: number, rz: number, y: number) => new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(rx, 1, rz).translate(x, y, z);
const deAgua = (color: number) => encimaDe(new THREE.MeshStandardMaterial({ color, roughness: 0.12, metalness: 0.25, emissive: 0x14323a }), 2);

/** El lago con el JAL MAHAL en medio, y sus orillas. */
function crearLago(): THREE.Object3D[] {
  const l = crearLote();
  const { x, z } = LAGO;
  l.pon(0xa89a5c, elipse(x, z, LAGO.rx + 9, LAGO.rz + 9, 0.12));
  const [w, d] = [23, 19];
  l.pon(ARENISCA, caja(x - w, x + w, 0, 5, z - d, z + d));
  l.pon(MIEL, caja(x - w + 1, x + w - 1, 5, 14, z - d + 1, z + d - 1));
  l.pon(0xf8dcae, caja(x - w, x + w, 14, 15, z - d, z + d));
  for (let q = -w + 3; q < w - 1; q += 4.4) for (const s of [-1, 1]) l.pon(HUECO, arco(q, 6, -d + 0.9, 1.3, 6).rotateY(s > 0 ? 0 : Math.PI).translate(x, 0, z));
  for (let q = -d + 3; q < d - 1; q += 4.4) for (const s of [-1, 1]) l.pon(HUECO, arco(q, 6, -w + 0.9, 1.3, 6).rotateY((s * Math.PI) / 2).translate(x, 0, z));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) templete(l, 0xf4cc98, x + sx * (w - 3), 15, z + sz * (d - 3), 3.6);
  for (const s of [-1, 1]) templete(l, 0xf4cc98, x, 15, z + s * (d - 3), 2.8);
  for (let k = 0; k < 12; k++) l.pon(k % 2 ? 0x4a8a3e : 0x5c9a48, new THREE.IcosahedronGeometry(2.3, 0).translate(x - 14 + (k % 6) * 5.6, 17, z + (k > 5 ? 5 : -5)));
  const azar = crearAzar(1970);
  for (let k = 0; k < 60; k++) {
    const a = azar() * 6.28;
    l.pon(k % 2 ? 0x5a8a40 : 0x6c9a4a, new THREE.IcosahedronGeometry(entre(azar, 2, 4), 0).translate(x + Math.cos(a) * (LAGO.rx + 8), 2.4, z + Math.sin(a) * (LAGO.rz + 8)));
  }
  return [fundir(l.mallas), new THREE.Mesh(elipse(x, z, LAGO.rx, LAGO.rz, 0.2), deAgua(0x6ab0c4))];
}

/** El GANGES: el río, las escalinatas de la orilla, los templos de aguja, las sombrillas y las barcas. */
function crearGanges(): THREE.Object3D[] {
  const l = crearLote();
  const G = GANGES;
  const azar = crearAzar(1980);
  const orilla = G.x + G.ancho / 2;
  for (let k = 0; k < 6; k++) l.pon(k % 2 ? 0xe0b48c : 0xd0a078, caja(orilla + k * 2.6, orilla + 40, 0, 0.6 + k * 0.9, -420, G.z1 - 6));
  for (let z = -410; z < -84; z += 17) {
    const x = orilla + 24;
    if (azar() < 0.42) {
      // Un templo: la torre que se afila (shikhara).
      const [w, h] = [entre(azar, 4, 6), entre(azar, 18, 30)];
      const c = [0xe88a4c, 0xf0c890, 0xd86a5a][Math.floor(azar() * 3)]!;
      l.pon(c, caja(x - w, x + w, 5, 12, z - w, z + w), new THREE.LatheGeometry([[1, 0], [0.94, 0.3], [0.72, 0.62], [0.36, 0.9], [0, 1]].map(([a, b]) => new THREE.Vector2(a! * w, b! * h)), 8).translate(x, 12, z));
      l.pon(ORO, cono(x, 12 + h, z, 0.4, 2.4));
      l.pon(0xff6a1e, caja(x, x + 2.6, 13 + h, 14.4 + h, z - 0.05, z + 0.05));
    } else {
      const [w, h] = [entre(azar, 5, 8), entre(azar, 9, 17)];
      l.pon([ROSA, 0xf0d8a8, 0x8ab8c8, 0xe8a878][Math.floor(azar() * 4)]!, caja(x - 7, x + 7, 5, 5 + h, z - w, z + w));
      for (let q = -w + 2; q < w - 1; q += 3.4) l.pon(HUECO, arco(q, 6.5, 0, 0.9, 3.4).rotateY(Math.PI / 2).translate(x - 7.1, 0, z), arco(q, 10.5, 0, 0.9, 3).rotateY(Math.PI / 2).translate(x - 7.1, 0, z));
    }
    // Las sombrillas de paja y tela de las escalinatas.
    l.pon([0xf0a020, 0xe0307a, 0xf4ecd8][Math.floor(azar() * 3)]!, new THREE.ConeGeometry(2.4, 1, 9).translate(orilla + 5, 5, z + 6));
    l.pon(0x7a4a2c, barra([orilla + 5, 1, z + 6], [orilla + 5, 5, z + 6], 0.1));
  }
  for (let k = 0; k < 16; k++) {
    const [x, z] = [G.x + entre(azar, -28, 30), entre(azar, -400, -80)];
    l.pon([0x3a7ab0, 0x9a5a34, 0xd84a3a, 0x3a9a6a][k % 4]!, new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1.5, 1.2, 5).translate(x, 1.4, z));
    l.pon(0xf4e8d0, caja(x - 1.2, x + 1.2, 2.9, 3.05, z - 1.8, z + 1.8), ...[-1, 1].map((s) => barra([x, 1, z + s * 1.6], [x, 3, z + s * 1.6], 0.08)));
  }
  return [fundir(l.mallas), new THREE.Mesh(plano(G.x - G.ancho / 2, orilla, G.z0, G.z1, 0.18), deAgua(0x7ab8b8)), new THREE.Mesh(plano(G.x - G.ancho / 2 - 22, G.x - G.ancho / 2, G.z0, G.z1, 0.14), mate(0xe8d4a4))];
}

/** El HIMALAYA: dos sierras, azules de lejos, con crestas quebradas y la nieve en lo alto, que se funden con la bruma por abajo. */
function crearHimalaya(): THREE.Mesh {
  const azar = crearAzar(1990);
  const pos: number[] = [];
  const col: number[] = [];
  const bruma = new THREE.Color(0xf0dcc0);
  const c = new THREE.Color();
  for (const [r, alto, falda, nieve] of [[735, 215, 0xa4b6d4, 0xf6f8ff], [690, 120, 0x8298bc, 0xe8eefc]] as const) {
    const N = 150;
    const FILAS = 5;
    // La cresta: grandes picos y, encima, dientes pequeños.
    const picos = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(() => [azar() * 6.283, entre(azar, 0.12, 0.3), entre(azar, 0.55, 1)] as const);
    const cresta = Array.from({ length: N }, (_, i) => {
      const a = (i / N) * Math.PI * 2;
      const grande = picos.reduce((m, [b, w, h]) => Math.max(m, h * Math.max(1 - Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) / w, 0)), 0);
      return alto * (0.42 + 0.5 * grande + 0.16 * azar());
    });
    const quiebro = Array.from({ length: N * FILAS }, () => azar() - 0.5);
    const punto = (i: number, k: number) => {
      const n = i % N;
      const q = k / FILAS;
      const h = cresta[n]! * q ** 1.15 + (k > 0 && k < FILAS ? quiebro[n * FILAS + k]! * alto * 0.07 : 0);
      const a = ((n + (k > 0 && k < FILAS ? quiebro[n * FILAS + k]! * 0.7 : 0)) / N) * Math.PI * 2;
      return [Math.cos(a) * (r - (1 - q) * 50), h, Math.sin(a) * (r - (1 - q) * 50)] as const;
    };
    for (let i = 0; i < N; i++)
      for (let k = 0; k < FILAS; k++)
        for (const t of [[[0, 0], [0, 1], [1, 0]], [[1, 0], [0, 1], [1, 1]]] as const) {
          const v = t.map(([di, dk]) => punto(i + di, k + dk));
          const h = (v[0]![1] + v[1]![1] + v[2]![1]) / 3 / alto;
          const luz = 0.88 + 0.12 * Math.sign(v[1]![1] - v[2]![1] + v[0]![1] * 0.02 * (i % 2 ? 1 : -1));
          c.setHex(h > 0.4 + quiebro[i * FILAS + k]! * 0.16 ? nieve : falda).multiplyScalar(luz).lerp(bruma, Math.max(0.75 - h * 1.7, 0.12));
          for (const p of v) pos.push(...p), col.push(c.r, c.g, c.b);
        }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }));
  m.name = 'himalaya';
  return m;
}

/** ¿Está libre (x, z) para una casa de la ciudad rosa? */
function libre(x: number, z: number): boolean {
  if (x > -92 && x < 88 && z > -290 && z < 62) return false;
  if (Math.hypot((x - LAGO.x) / (LAGO.rx + 34), (z - LAGO.z) / (LAGO.rz + 34)) < 1) return false;
  if (x > GANGES.x - 75 && x < GANGES.x + 100 && z < -48) return false;
  if (Math.hypot(x - AMBER.x, z - AMBER.z) < 190 || (x > 120 && z > 90 && z < 420)) return false;
  // El Taj, con sus jardines, en su marco.
  const [dx, dz] = [x - TAJ.x, z - TAJ.z];
  const [u, v] = [(dx * Math.cos(TAJ.giro) - dz * Math.sin(TAJ.giro)) / TAJ.escala, (dx * Math.sin(TAJ.giro) + dz * Math.cos(TAJ.giro)) / TAJ.escala];
  return !(Math.abs(u) < 135 && v > -215 && v < 90);
}

/** Todas las vistas, en el marco de la India (están quietas). */
export function crearVistasIndia(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'vistas-india';
  const campo = new THREE.Mesh(plano(-900, 900, -900, 900, -0.12), mate(0xd0b07c));
  const lejos = fundir(marcoDeSuelo(900, 1500, -0.12).map((g) => new THREE.Mesh(g, mate(0xc8a874))));
  const ciudad = crearCiudad({ semilla: 1995, cuantos: 330, colores: [0xe09a80, 0xd88670, 0xeab898, 0xf0d0b0, 0xc87a62], plantas: [2, 5], extension: 560, libre });
  // Árboles sueltos por el campo y entre las casas.
  const azar = crearAzar(1996);
  const verdes = crearLote();
  for (let k = 0; k < 170; k++) {
    const [x, z] = [entre(azar, -480, 480), entre(azar, -480, 420)];
    if (!libre(x, z)) continue;
    verdes.pon(k % 2 ? 0x6a9446 : 0x557f3c, new THREE.IcosahedronGeometry(entre(azar, 3, 6), 0).scale(1, 0.8, 1).translate(x, 4, z));
  }
  grupo.add(campo, lejos, ciudad, fundir(verdes.mallas), ...crearTaj(), ...crearAmber(), ...crearLago(), ...crearGanges(), crearHimalaya());
  return grupo;
}
