/*
 * Las VISTAS DE EL CAIRO desde la Gran Pirámide (decisión 079). Solo se ven:
 * no se pisan ni chocan. Por código, de diseño propio e inspirado en los
 * sitios de verdad, puestos más o menos donde están según se mira desde la
 * pirámide (el norte, +z; el este, −x, a la derecha de quien mira al norte)
 * pero mucho más cerca (el Nilo está a 10 km): la calima no deja ver más.
 *
 * - Al este, el NILO, ancho y verde azulado, con faluchos de vela blanca,
 *   palmeras en las orillas y la isla de GEZIRA, donde está la TORRE DE EL
 *   CAIRO (la celosía en forma de flor de loto, con su mirador arriba).
 * - En la otra orilla, las torres modernas junto al río y, al sureste, sobre
 *   su colina, la CIUDADELA con la MEZQUITA DE MUHAMMAD ALI (su gran cúpula,
 *   las cúpulas pequeñas alrededor y sus dos minaretes finísimos).
 * - Por toda la ciudad, MINARETES y CÚPULAS de mezquitas.
 *
 * Marco de El Cairo: y = 0 el suelo (1980 m), la pirámide en el origen.
 */
import * as THREE from 'three';
import { barra, caja, cupula, juntar, mate } from './formas.ts';

/** El Nilo: su orilla de este lado (x, que es la del oeste) en cada z, y su ancho; y la isla de Gezira. */
export const NILO = { x: -560, curva: 40, ancho: 110 } as const;
export function orillaNilo(z: number): number {
  return NILO.x + NILO.curva * Math.sin(z / 600);
}
export const GEZIRA = { x: -615, z: 430, largo: 260, ancho: 46 } as const;

/** Dónde está cada cosa (marco de El Cairo). */
export const MONUMENTOS_EL_CAIRO = {
  torre: { x: GEZIRA.x, z: GEZIRA.z - 40 },
  ciudadela: { x: -980, z: -160 },
} as const;
const M = MONUMENTOS_EL_CAIRO;

/** Los minaretes de las mezquitas de la ciudad: [x, z, alto], con su cúpula al lado. */
const MEZQUITAS: readonly (readonly [number, number, number])[] = [
  [-430, 560, 48], [-760, 640, 56], [-880, 240, 60], [-450, 820, 44], [-1080, 420, 52], [-820, -420, 50],
  [-690, -680, 46], [-1150, 60, 54], [-260, 900, 42], [120, 1020, 46], [-1000, 860, 50], [-560, -900, 44],
];

/** Las torres modernas de la otra orilla: [z, alto]. */
const TORRES_ORILLA: readonly (readonly [number, number])[] = [[-260, 110], [-120, 140], [60, 95], [180, 150], [620, 120], [760, 90]];

/** ¿Hay algo de las vistas en (x, z)? (para no poner ahí casas) */
export function ocupadoPorVistasElCairo(x: number, z: number): boolean {
  const o = orillaNilo(z);
  if (x < o + 25 && x > o - NILO.ancho - 25) return true;
  if (Math.hypot(x - M.ciudadela.x, z - M.ciudadela.z) < 150) return true;
  for (const [mx, mz] of MEZQUITAS) if (Math.hypot(x - mx, z - mz) < 26) return true;
  for (const [tz] of TORRES_ORILLA) if (Math.hypot(x - (orillaNilo(tz) - NILO.ancho - 45), z - tz) < 30) return true;
  return false;
}

/** Un minarete (de diseño propio): el fuste octogonal con sus dos balcones y el remate en punta. */
function minarete(x: number, z: number, alto: number, r = 2.4): THREE.BufferGeometry[] {
  return [
    new THREE.CylinderGeometry(r, r * 1.15, alto, 8).translate(x, alto / 2, z),
    new THREE.CylinderGeometry(r * 1.6, r * 1.3, 1.2, 8).translate(x, alto * 0.62, z),
    new THREE.CylinderGeometry(r * 1.5, r * 1.2, 1.2, 8).translate(x, alto * 0.86, z),
    new THREE.CylinderGeometry(r * 0.75, r, alto * 0.12, 8).translate(x, alto + alto * 0.06, z),
    new THREE.ConeGeometry(r * 0.8, alto * 0.14, 8).translate(x, alto * 1.12 + alto * 0.07, z),
  ];
}

export function crearVistasElCairo(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'vistas-el-cairo';
  const H = 1400;
  // El agua del Nilo, con su curva (más ancho alrededor de la isla).
  const rio: THREE.BufferGeometry[] = [];
  for (let z = -H; z < H; z += 40) {
    const a = orillaNilo(z);
    const b = orillaNilo(z + 40);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([a, 0.3, z, b - NILO.ancho, 0.3, z + 40, b, 0.3, z + 40, a, 0.3, z, a - NILO.ancho, 0.3, z, b - NILO.ancho, 0.3, z + 40], 3));
    g.computeVertexNormals();
    rio.push(g);
  }
  const G = GEZIRA;
  const isla = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2).scale(G.ancho / 2, 1, G.largo / 2).translate(G.x, 0.5, G.z);
  // Las orillas verdes (los cultivos y los jardines junto al río).
  const verde: THREE.BufferGeometry[] = [isla];
  for (let z = -H; z < H; z += 80) {
    const a = orillaNilo(z);
    verde.push(new THREE.PlaneGeometry(40, 80).rotateX(-Math.PI / 2).translate(a + 20, 0.2, z + 40), new THREE.PlaneGeometry(40, 80).rotateX(-Math.PI / 2).translate(a - NILO.ancho - 20, 0.2, z + 40));
  }
  // Las palmeras de las orillas y de la isla.
  const troncos: THREE.BufferGeometry[] = [];
  const hojas: THREE.BufferGeometry[] = [];
  const palmera = (x: number, z: number, alto: number, i: number) => {
    troncos.push(barra([x, 0, z], [x + ((i % 3) - 1) * 0.6, alto, z], 0.35));
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + i;
      hojas.push(new THREE.ConeGeometry(1.2, 7, 3).rotateX(Math.PI / 2).scale(1, 0.25, 1).translate(0, 0, 3.5).rotateX(0.4).rotateY(a).translate(x, alto, z));
    }
  };
  let i = 0;
  for (let z = -H + 30; z < H; z += 55) {
    const a = orillaNilo(z);
    palmera(a + 10 + (i % 3) * 6, z, 12 + (i % 4), i++);
    palmera(a - NILO.ancho - 10 - (i % 3) * 6, z + 25, 12 + (i % 4), i++);
  }
  for (let k = 0; k < 10; k++) palmera(G.x + ((k % 3) - 1) * 12, G.z - G.largo / 2 + 20 + k * 22, 13, i++);
  // Los faluchos: el casco blanco y la vela latina, alta y triangular.
  const cascos: THREE.BufferGeometry[] = [];
  const velas: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 9; k++) {
    const z = -900 + k * 210;
    const x = orillaNilo(z) - 20 - ((k * 37) % (NILO.ancho - 40));
    if (Math.abs(z - G.z) < G.largo / 2 + 10 && Math.abs(x - G.x) < G.ancho) continue;
    cascos.push(caja(x - 1.8, x + 1.8, 0.2, 1.4, z - 6, z + 6));
    const v = new THREE.BufferGeometry();
    v.setAttribute('position', new THREE.Float32BufferAttribute([x, 1.4, z - 5, x, 1.4, z + 4, x, 17, z + 7], 3));
    v.computeVertexNormals();
    velas.push(v);
    cascos.push(barra([x, 1.4, z - 1], [x, 15, z + 5], 0.12));
  }
  // La Torre de El Cairo, en la isla: el fuste de celosía (como un loto que se abre arriba), el mirador y la antena.
  const T = M.torre;
  const celosia: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(7.5, 9, 165, 16, 1, true).translate(T.x, 82.5, T.z)];
  const blanco: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    // Los nervios cruzados de la celosía.
    blanco.push(barra([T.x + Math.cos(a) * 9, 0, T.z + Math.sin(a) * 9], [T.x + Math.cos(a + 0.8) * 7.6, 165, T.z + Math.sin(a + 0.8) * 7.6], 0.5));
    blanco.push(barra([T.x + Math.cos(a) * 9, 0, T.z + Math.sin(a) * 9], [T.x + Math.cos(a - 0.8) * 7.6, 165, T.z + Math.sin(a - 0.8) * 7.6], 0.5));
  }
  // La flor de loto de arriba (los pétalos que se abren) y el mirador.
  blanco.push(new THREE.CylinderGeometry(13, 7.5, 18, 16, 1, true).translate(T.x, 174, T.z), new THREE.CylinderGeometry(12.5, 12.5, 6, 16).translate(T.x, 186, T.z));
  blanco.push(new THREE.CylinderGeometry(0.6, 0.9, 30, 6).translate(T.x, 204, T.z));
  // La Ciudadela: la colina, las murallas y la mezquita de Muhammad Ali.
  const C = M.ciudadela;
  const colina = new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(150, 45, 110).translate(C.x, 0, C.z);
  const muralla: THREE.BufferGeometry[] = [caja(C.x - 90, C.x + 90, 30, 46, C.z - 60, C.z - 54), caja(C.x - 90, C.x - 84, 30, 46, C.z - 60, C.z + 60), caja(C.x + 84, C.x + 90, 30, 46, C.z - 60, C.z + 60)];
  for (const [dx, dz] of [[-90, -60], [90, -60], [-90, 60], [90, 60]] as const) muralla.push(new THREE.CylinderGeometry(7, 7, 22, 10).translate(C.x + dx, 38, C.z + dz));
  const mezquita: THREE.BufferGeometry[] = [caja(C.x - 30, C.x + 30, 40, 64, C.z - 30, C.z + 30), new THREE.CylinderGeometry(16, 16, 10, 16).translate(C.x, 69, C.z)];
  const plomo: THREE.BufferGeometry[] = [cupula(C.x, 74, C.z, 18, 20, 20)];
  for (const [dx, dz] of [[-20, -20], [20, -20], [-20, 20], [20, 20], [0, -24], [0, 24], [-24, 0], [24, 0]] as const) plomo.push(cupula(C.x + dx, 64, C.z + dz, dx && dz ? 7 : 9, 7, 12));
  // Sus dos minaretes, finísimos, subidos a lo alto de la colina (40 m).
  for (const g of [...minarete(C.x - 32, C.z - 32, 82, 2.2), ...minarete(C.x + 32, C.z - 32, 82, 2.2)]) mezquita.push(g.translate(0, 40, 0));
  // Los minaretes y las cúpulas de las mezquitas de la ciudad, sobre su sala de oración.
  for (const [x, z, alto] of MEZQUITAS) {
    mezquita.push(caja(x - 14, x + 14, 0, 14, z - 12, z + 12), ...minarete(x - 15, z - 13, alto));
    plomo.push(new THREE.CylinderGeometry(9, 9, 4, 16).translate(x + 2, 16, z), cupula(x + 2, 18, z, 9, 11, 16));
  }
  // Las torres modernas de la otra orilla (cristal y hormigón).
  const torres: THREE.BufferGeometry[] = [];
  for (const [tz, alto] of TORRES_ORILLA) {
    const tx = orillaNilo(tz) - NILO.ancho - 45;
    torres.push(caja(tx - 14, tx + 14, 0, alto, tz - 14, tz + 14));
    // La corona de arriba, más clara.
    blanco.push(caja(tx - 14.5, tx + 14.5, alto - 4, alto + 1, tz - 14.5, tz + 14.5));
  }
  grupo.add(
    new THREE.Mesh(juntar(rio), mate(0x4f8a86, { roughness: 0.25, metalness: 0.3 })),
    new THREE.Mesh(juntar(verde), mate(0x6f8a44)),
    new THREE.Mesh(juntar(troncos), mate(0x8a6a44)),
    new THREE.Mesh(juntar(hojas), mate(0x4f7a36, { flatShading: true, side: THREE.DoubleSide })),
    new THREE.Mesh(juntar(cascos), mate(0xf0ebe0)),
    new THREE.Mesh(juntar(velas), mate(0xfaf6ec, { side: THREE.DoubleSide })),
    new THREE.Mesh(juntar(celosia), mate(0xb8b0a0, { side: THREE.DoubleSide })),
    new THREE.Mesh(juntar(blanco), mate(0xece6da)),
    new THREE.Mesh(colina, mate(0xc6a678, { flatShading: true })),
    new THREE.Mesh(juntar(muralla), mate(0xc8aa7c)),
    new THREE.Mesh(juntar(mezquita), mate(0xe2d6bc)),
    new THREE.Mesh(juntar(plomo), mate(0x8e9aa2, { metalness: 0.4, roughness: 0.5 })),
    new THREE.Mesh(juntar(torres), mate(0x7fb0c8, { metalness: 0.6, roughness: 0.2, emissive: 0x10202a })),
  );
  return grupo;
}
