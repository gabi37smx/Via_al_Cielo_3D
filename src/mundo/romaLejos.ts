/*
 * Las VISTAS DE ROMA desde lo alto del Coliseo (decisión 078; Gabi: «desde
 * arriba del Coliseo, Roma es muy simple, sin ningún monumento más»). Solo se
 * ven: no se pisan ni chocan. Por código, de diseño propio e inspirado en los
 * sitios de verdad, puestos más o menos donde están según se mira desde el
 * Coliseo (el norte, +z; el oeste, +x, a la izquierda de quien mira al norte)
 * pero más cerca: la cámara ve hasta 1,3 km con la bruma.
 *
 * - Al lado, por el oeste: el ARCO DE TITO en la Vía Sacra y, detrás, el FORO
 *   ROMANO (los templos de Saturno y de Cástor y Pólux, el arco de Septimio
 *   Severo, la basílica de Majencio y columnas sueltas), con la VÍA DE LOS
 *   FOROS IMPERIALES que sube hasta el ALTAR DE LA PATRIA (el Vittoriano, de
 *   mármol blanco, con su columnata, sus cuadrigas de bronce y el caballero).
 * - Al suroeste, el PALATINO (la colina de los palacios, con pinos piñoneros)
 *   y, detrás, el CIRCO MÁXIMO (el óvalo de hierba con su pista).
 * - Al noroeste, más lejos, el PANTEÓN (la rotonda con su cúpula y el
 *   pórtico de columnas) y, al norte, la TRINITÀ DEI MONTI con sus dos
 *   torres sobre la escalinata de la plaza de España.
 * - Al oeste, el TÍBER con sus puentes; al otro lado, el CASTEL SANT'ANGELO
 *   (con su ángel arriba y su puente de ángeles) y SAN PEDRO (la gran cúpula,
 *   la fachada y la plaza con la columnata y el obelisco), con la colina del
 *   GIANÍCOLO detrás.
 * - Y por toda la ciudad, CÚPULAS de iglesias y pinos.
 *
 * Marco de Roma: y = 0 el suelo (1760 m), el centro de la arena en el origen.
 */
import * as THREE from 'three';
import { caja, cupula, juntar, mate, plano } from './formas.ts';

/** El Tíber: su orilla de este (x) en cada z, y su ancho. Viene del norte, se curva y sigue al sur. */
export const TIBER = { x: 700, curva: 60, ancho: 70 } as const;
export function orillaTiber(z: number): number {
  return TIBER.x + TIBER.curva * Math.sin(z / 500);
}

/** Dónde está cada cosa (marco de Roma). */
export const MONUMENTOS_ROMA = {
  arcoTito: { x: 330, z: -40 },
  foro: { x: 470, z: 250, ancho: 260, fondo: 170 },
  palatino: { x: 540, z: -340, r: 170 },
  circoMaximo: { x: 640, z: -720, largo: 420, ancho: 120 },
  vittoriano: { x: 450, z: 650 },
  panteon: { x: 640, z: 900 },
  trinita: { x: 130, z: 980 },
  sanPedro: { x: 1150, z: 420 },
  castillo: { x: 900, z: 790 },
  gianicolo: { x: 1120, z: -260, r: 360 },
} as const;
const M = MONUMENTOS_ROMA;

/** Las cúpulas de iglesias repartidas por la ciudad: [x, z, radio]. */
const CUPULAS: readonly (readonly [number, number, number])[] = [
  [-420, 520, 14], [-650, 260, 12], [-380, -520, 13], [-720, -300, 15], [260, 760, 16], [-120, 820, 12],
  [720, 520, 18], [560, 1050, 13], [-520, 900, 14], [-860, 120, 12], [380, -900, 13], [-180, -820, 15],
  [760, 200, 14], [-300, 640, 11],
];

/** ¿Hay algo de las vistas en (x, z)? (para no poner ahí casas) */
export function ocupadoPorVistasRoma(x: number, z: number): boolean {
  const o = orillaTiber(z);
  if (x > o - 25 && x < o + TIBER.ancho + 25) return true;
  if (Math.abs(x - M.foro.x) < M.foro.ancho / 2 + 20 && Math.abs(z - M.foro.z) < M.foro.fondo / 2 + 20) return true;
  // La Vía de los Foros Imperiales, del Coliseo al Altar de la Patria.
  if (distanciaASegmento(x, z, 240, 140, M.vittoriano.x, M.vittoriano.z - 60) < 28) return true;
  if (Math.hypot(x - M.palatino.x, z - M.palatino.z) < M.palatino.r + 15) return true;
  if (Math.hypot(x - M.gianicolo.x, z - M.gianicolo.z) < M.gianicolo.r) return true;
  if (Math.abs(x - M.circoMaximo.x) < M.circoMaximo.largo / 2 + 20 && Math.abs(z - M.circoMaximo.z) < M.circoMaximo.ancho / 2 + 25) return true;
  for (const [m, r] of [[M.arcoTito, 30], [M.vittoriano, 150], [M.panteon, 75], [M.trinita, 60], [M.sanPedro, 320], [M.castillo, 90]] as const) {
    if (Math.hypot(x - m.x, z - m.z) < r) return true;
  }
  for (const [cx, cz, r] of CUPULAS) if (Math.hypot(x - cx, z - cz) < r + 14) return true;
  return false;
}

function distanciaASegmento(x: number, z: number, x0: number, z0: number, x1: number, z1: number): number {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const t = Math.min(Math.max(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz), 0), 1);
  return Math.hypot(x - (x0 + dx * t), z - (z0 + dz * t));
}

/** Un frontón (el triángulo de encima de un pórtico) de `ancho` × `alto` m y `fondo` de grueso, apoyado en y = 0 y centrado. */
function fronton(ancho: number, alto: number, fondo: number): THREE.BufferGeometry {
  return new THREE.CylinderGeometry(1, 1, 1, 3).rotateX(-Math.PI / 2).translate(0, 0.5, 0).scale(ancho / Math.sqrt(3), alto / 1.5, fondo);
}

/** Una columna de radio `r` de y0 a y1 en (x, z), con su basa y su capitel. */
function columna(x: number, z: number, y0: number, y1: number, r: number): THREE.BufferGeometry[] {
  return [
    new THREE.CylinderGeometry(r * 0.88, r, y1 - y0, 10).translate(x, (y0 + y1) / 2, z),
    caja(x - r * 1.25, x + r * 1.25, y1 - r * 0.5, y1, z - r * 1.25, z + r * 1.25),
    caja(x - r * 1.2, x + r * 1.2, y0, y0 + r * 0.4, z - r * 1.2, z + r * 1.2),
  ];
}

/** Las piezas de un monumento, por materiales; se colocan con una matriz (girado de cara al Coliseo). */
interface Piezas {
  marmol: THREE.BufferGeometry[];
  travertino: THREE.BufferGeometry[];
  ladrillo: THREE.BufferGeometry[];
  bronce: THREE.BufferGeometry[];
  plomo: THREE.BufferGeometry[];
  teja: THREE.BufferGeometry[];
}
const nuevasPiezas = (): Piezas => ({ marmol: [], travertino: [], ladrillo: [], bronce: [], plomo: [], teja: [] });

/** Añade las piezas `de` a `a`, giradas `giro` (0 = su frente hacia +z), agrandadas `e` y puestas en (x, y, z). */
function colocar(a: Piezas, de: Piezas, x: number, z: number, giro: number, e = 1, y = 0) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), giro), new THREE.Vector3(e, e, e));
  for (const k of Object.keys(a) as (keyof Piezas)[]) for (const g of de[k]) a[k].push(g.applyMatrix4(m));
}

/** El giro para que el frente (+z) mire al Coliseo desde (x, z). */
const deCara = (x: number, z: number) => Math.atan2(-x, -z);

/** Una cuadriga de bronce: cuatro caballos y el carro, con su conductor, en (x, y, z) de frente a +z. */
function cuadriga(p: Piezas, x: number, y: number, z: number, e = 1) {
  for (let k = 0; k < 4; k++) {
    const cx = x + (k - 1.5) * 1.3 * e;
    p.bronce.push(caja(cx - 0.4 * e, cx + 0.4 * e, y + 1.6 * e, y + 2.6 * e, z, z + 3 * e), caja(cx - 0.25 * e, cx + 0.25 * e, y + 2.4 * e, y + 3.8 * e, z + 2.6 * e, z + 3.4 * e));
    for (const dz of [0.3, 2.6]) p.bronce.push(caja(cx - 0.15 * e, cx + 0.15 * e, y, y + 1.7 * e, z + dz * e, z + (dz + 0.3) * e));
  }
  p.bronce.push(caja(x - 2 * e, x + 2 * e, y + 0.8 * e, y + 2.4 * e, z - 2.2 * e, z - 0.2 * e), new THREE.CylinderGeometry(0.4 * e, 0.5 * e, 2.6 * e, 8).translate(x, y + 3.4 * e, z - 1.2 * e));
}

/** El Altar de la Patria (el Vittoriano): la escalinata, las terrazas, la columnata, los propileos con sus cuadrigas y el caballero de bronce. */
function vittoriano(): Piezas {
  const p = nuevasPiezas();
  p.marmol.push(caja(-110, 110, 0, 20, -70, 20));
  // La escalinata del medio, peldaño a peldaño.
  for (let k = 0; k < 10; k++) p.marmol.push(caja(-45, 45, 0, 20 - k * 2, 20 + k * 3, 23 + k * 3));
  p.marmol.push(caja(-96, 96, 20, 45, -62, 0), caja(-85, 85, 45, 80, -40, -26));
  // La columnata: 16 columnas con su cornisa.
  for (let k = 0; k < 16; k++) p.marmol.push(...columna(-80 + (k * 160) / 15, -8, 45, 80, 2));
  p.marmol.push(caja(-90, 90, 80, 88, -40, 0));
  // Los propileos de los extremos, con su cuadriga encima.
  for (const s of [-1, 1]) {
    p.marmol.push(caja(s * 88 - 12, s * 88 + 12, 45, 92, -40, 2));
    for (const dx of [-8, 8]) p.marmol.push(...columna(s * 88 + dx, 4, 45, 84, 2));
    cuadriga(p, s * 88, 92, -14, 2.2);
  }
  // El caballero de bronce en su pedestal, delante (en la terraza de la escalinata).
  p.marmol.push(caja(-8, 8, 20, 34, 2, 16));
  p.bronce.push(caja(-2.5, 2.5, 38, 44, 3, 15), caja(-1.2, 1.2, 42, 48, 13, 17), caja(-1.6, 1.6, 34, 38.5, 4, 6), caja(-1.6, 1.6, 34, 38.5, 12, 14), caja(-1.4, 1.4, 44, 51, 6.5, 9.5), new THREE.SphereGeometry(1.4, 8, 6).translate(0, 52.5, 8));
  return p;
}

/** San Pedro: la fachada con sus columnas, la nave y el crucero, el tambor, la gran cúpula con su linterna, y la plaza con la columnata y el obelisco. */
function sanPedro(): Piezas {
  const p = nuevasPiezas();
  p.travertino.push(caja(-62, 62, 0, 46, -12, 0), caja(-56, 56, 46, 54, -12, 0));
  for (let k = 0; k < 8; k++) p.travertino.push(...columna(-42 + k * 12, 2, 0, 38, 1.6));
  // Las estatuas de encima de la fachada.
  for (let k = 0; k < 13; k++) p.travertino.push(new THREE.CylinderGeometry(0.8, 1, 5, 6).translate(-48 + k * 8, 56.5, -4));
  p.travertino.push(caja(-58, 58, 0, 44, -220, -12), caja(-110, 110, 0, 44, -175, -115));
  p.teja.push(caja(-58, 58, 44, 50, -220, -12), caja(-110, 110, 44, 50, -175, -115));
  // El tambor (con columnas pareadas alrededor), la cúpula y la linterna.
  p.travertino.push(new THREE.CylinderGeometry(36, 36, 34, 32).translate(0, 61, -145));
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    p.travertino.push(new THREE.CylinderGeometry(1.4, 1.4, 30, 6).translate(Math.cos(a) * 37.5, 61, -145 + Math.sin(a) * 37.5));
  }
  p.plomo.push(cupula(0, 78, -145, 36, 52, 28));
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    // Los nervios de la cúpula, claros.
    p.travertino.push(new THREE.SphereGeometry(1, 4, 12, a - 0.025, 0.05, 0, Math.PI / 2).scale(36.6, 52.6, 36.6).translate(0, 78, -145));
  }
  p.travertino.push(new THREE.CylinderGeometry(7, 7, 14, 12).translate(0, 136, -145));
  p.plomo.push(new THREE.ConeGeometry(7.5, 10, 12).translate(0, 148, -145));
  p.bronce.push(new THREE.SphereGeometry(1.8, 8, 6).translate(0, 154, -145), caja(-0.3, 0.3, 155, 162, -145.3, -144.7), caja(-2, 2, 159, 159.6, -145.3, -144.7));
  // La plaza: dos brazos curvos de columnata (cuatro filas) y el obelisco en medio.
  const centro = 115;
  for (const s of [-1, 1]) {
    for (let k = 0; k <= 22; k++) {
      const a = (-0.62 + (k / 22) * 1.24) * Math.PI * 0.5;
      const cx = s * (40 + Math.cos(a) * 70);
      const cz = centro + Math.sin(a) * 85;
      p.travertino.push(new THREE.CylinderGeometry(1.1, 1.2, 15, 6).translate(cx, 7.5, cz), new THREE.CylinderGeometry(1.1, 1.2, 15, 6).translate(cx + s * 6, 7.5, cz));
      p.travertino.push(caja(cx - 4 + s * 3, cx + 4 + s * 3, 15, 19, cz - 3.4, cz + 3.4));
    }
    // Los brazos rectos que unen la columnata con la fachada.
    p.travertino.push(caja(s * 58 - 4, s * 58 + 4, 0, 18, 0, centro - 82));
  }
  p.travertino.push(caja(-2.2, 2.2, 0, 34, centro - 2.2, centro + 2.2), new THREE.ConeGeometry(3.1, 4, 4).rotateY(Math.PI / 4).translate(0, 36, centro));
  return p;
}

/** El Panteón: la rotonda de ladrillo con su cúpula baja y el pórtico de columnas con su frontón. */
function panteon(): Piezas {
  const p = nuevasPiezas();
  p.ladrillo.push(new THREE.CylinderGeometry(30, 30, 30, 32).translate(0, 15, 0));
  p.plomo.push(cupula(0, 30, 0, 30, 20, 24), new THREE.CylinderGeometry(4, 4, 1, 12).translate(0, 50.3, 0));
  p.travertino.push(caja(-18, 18, 0, 3, 28, 50), caja(-12, 12, 3, 28, 24, 32));
  for (let k = 0; k < 8; k++) p.travertino.push(...columna(-15 + (k * 30) / 7, 47, 3, 20, 1.1));
  p.travertino.push(caja(-18, 18, 20, 23, 30, 50));
  p.travertino.push(fronton(36, 8, 20).translate(0, 23, 40));
  return p;
}

/** El Castel Sant'Angelo: la base cuadrada, el gran cilindro, el palacio de arriba y el ángel de bronce. */
function castillo(): Piezas {
  const p = nuevasPiezas();
  p.ladrillo.push(caja(-60, 60, 0, 14, -60, 60));
  for (const [x, z] of [[-60, -60], [60, -60], [-60, 60], [60, 60]] as const) p.ladrillo.push(new THREE.CylinderGeometry(9, 9, 18, 12).translate(x, 9, z));
  p.travertino.push(new THREE.CylinderGeometry(45, 46, 34, 32).translate(0, 31, 0));
  p.ladrillo.push(caja(-22, 22, 48, 66, -22, 22));
  p.teja.push(caja(-23, 23, 66, 68, -23, 23));
  p.bronce.push(new THREE.CylinderGeometry(1.4, 2.2, 7, 8).translate(0, 72, 0), caja(-4.5, 4.5, 72, 76, -0.5, 0.5), new THREE.SphereGeometry(1.1, 8, 6).translate(0, 76.5, 0));
  return p;
}

/** La Trinità dei Monti: la iglesia con sus dos torres y, delante, la escalinata de la plaza de España en abanico. */
function trinita(): Piezas {
  const p = nuevasPiezas();
  p.travertino.push(caja(-16, 16, 20, 46, -10, 0), fronton(32, 7, 10).translate(0, 46, -5));
  for (const s of [-1, 1]) {
    p.travertino.push(caja(s * 14 - 5, s * 14 + 5, 20, 66, -9, 1));
    p.plomo.push(new THREE.ConeGeometry(5, 9, 4).rotateY(Math.PI / 4).translate(s * 14, 70.5, -4));
  }
  // La colina (la iglesia está arriba) y la escalinata, más ancha abajo.
  p.travertino.push(caja(-40, 40, 0, 20, -40, 0));
  for (let k = 0; k < 14; k++) {
    const w = 14 + k * 1.6;
    p.travertino.push(caja(-w, w, 0, 20 - k * (20 / 14), k * 4, k * 4 + 4));
  }
  return p;
}

/** El Arco de Tito: un solo arco, con sus columnas y el ático. */
function arcoTito(): Piezas {
  const p = nuevasPiezas();
  const e = 2;
  p.marmol.push(caja(-6.75 * e, -2.7 * e, 0, 10 * e, -2.4 * e, 2.4 * e), caja(2.7 * e, 6.75 * e, 0, 10 * e, -2.4 * e, 2.4 * e), caja(-6.75 * e, 6.75 * e, 8.4 * e, 15.4 * e, -2.4 * e, 2.4 * e));
  for (const s of [-1, 1]) for (const dx of [3.3, 6]) for (const dz of [-2.7, 2.7]) p.marmol.push(...columna(s * dx * e, dz * e, 0, 8.4 * e, 0.35 * e));
  return p;
}

/** El Foro Romano: el suelo de las ruinas, los templos de Saturno y de Cástor, el arco de Septimio Severo, la basílica de Majencio y columnas sueltas. */
function foro(): { piezas: Piezas; suelo: THREE.BufferGeometry } {
  const p = nuevasPiezas();
  const F = M.foro;
  const suelo = plano(-F.ancho / 2, F.ancho / 2, -F.fondo / 2, F.fondo / 2, 0.15);
  // El templo de Saturno: el podio alto y 8 columnas (6 delante y 2 de lado) con su cornisa.
  p.travertino.push(caja(-70, -40, 0, 9, 20, 50));
  for (let k = 0; k < 6; k++) p.marmol.push(...columna(-68 + k * 5.2, 48, 9, 33, 1.1));
  for (const z of [42, 36]) p.marmol.push(...columna(-68, z, 9, 33, 1.1), ...columna(-42, z, 9, 33, 1.1));
  p.marmol.push(caja(-70, -40, 33, 37, 34, 50));
  // El templo de Cástor y Pólux: tres columnas solas, altísimas, con su trozo de cornisa.
  p.travertino.push(caja(25, 50, 0, 7, -50, -20));
  for (let k = 0; k < 3; k++) p.marmol.push(...columna(30 + k * 6, -24, 7, 37, 1.3));
  p.marmol.push(caja(27, 45, 37, 41, -26, -22));
  // El arco de Septimio Severo: tres arcos.
  p.marmol.push(caja(-115, -78, 0, 30, 55, 65));
  // La basílica de Majencio: tres bóvedas enormes de ladrillo abiertas hacia el foro.
  for (let k = 0; k < 3; k++) {
    const x = 60 + k * 26;
    p.ladrillo.push(caja(x - 13, x - 10, 0, 40, -80, -45), caja(x + 10, x + 13, 0, 40, -80, -45), caja(x - 13, x + 13, 0, 40, -84, -80));
    p.ladrillo.push(new THREE.CylinderGeometry(13, 13, 35, 16, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(x, 34, -62));
  }
  // Columnas sueltas y muros bajos de ladrillo (lo que queda).
  for (let k = 0; k < 18; k++) {
    const x = -100 + ((k * 53) % 200);
    const z = -40 + ((k * 37) % 90);
    const alto = 4 + ((k * 7) % 9);
    p.marmol.push(...columna(x, z, 0, alto, 0.9));
  }
  for (let k = 0; k < 10; k++) {
    const x = -110 + ((k * 61) % 220);
    const z = -70 + ((k * 43) % 140);
    p.ladrillo.push(caja(x, x + 8 + (k % 3) * 4, 0, 2 + (k % 4), z, z + 1.2));
  }
  return { piezas: p, suelo };
}

/** Pinos piñoneros (el tronco alto y la copa ancha y plana) en estos sitios: [x, y del suelo, z, tamaño]. */
function pinos(sitios: readonly (readonly [number, number, number, number])[]): THREE.InstancedMesh[] {
  const troncos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.5, 1, 5).translate(0, 0.5, 0), mate(0x6a4a30), sitios.length);
  const copas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6).scale(1, 0.32, 1), mate(0x3f6a34, { flatShading: true }), sitios.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  sitios.forEach(([x, y, z, t], i) => {
    troncos.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(t * 0.08, t * 1.1, t * 0.08)));
    copas.setMatrixAt(i, m.compose(new THREE.Vector3(x, y + t * 1.15, z), q, new THREE.Vector3(t * 0.55, t * 0.55, t * 0.55)));
  });
  return [troncos, copas];
}

/** Sitios para pinos alrededor de (x, z) en un radio, de la semilla `s` (sin azar: siempre los mismos). */
function corro(x: number, z: number, radio: number, cuantos: number, s: number, y = 0, tam = 18): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  for (let k = 0; k < cuantos; k++) {
    const a = k * 2.399 + s;
    const r = radio * Math.sqrt((k + 0.5) / cuantos);
    out.push([x + Math.cos(a) * r, y, z + Math.sin(a) * r, tam * (0.8 + ((k * 7 + s) % 5) * 0.1)]);
  }
  return out;
}

export function crearVistasRoma(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'vistas-roma';
  const todo = nuevasPiezas();
  colocar(todo, vittoriano(), M.vittoriano.x, M.vittoriano.z, deCara(M.vittoriano.x, M.vittoriano.z));
  colocar(todo, sanPedro(), M.sanPedro.x, M.sanPedro.z, deCara(M.sanPedro.x, M.sanPedro.z), 1.5);
  colocar(todo, panteon(), M.panteon.x, M.panteon.z, deCara(M.panteon.x, M.panteon.z), 1.4);
  colocar(todo, castillo(), M.castillo.x, M.castillo.z, deCara(M.castillo.x, M.castillo.z));
  colocar(todo, trinita(), M.trinita.x, M.trinita.z, deCara(M.trinita.x, M.trinita.z), 1.2);
  // El Arco de Tito, en la Vía Sacra, de cara al Coliseo (girado para que se vea el arco).
  colocar(todo, arcoTito(), M.arcoTito.x, M.arcoTito.z, deCara(M.arcoTito.x, M.arcoTito.z) + Math.PI / 2);
  const f = foro();
  colocar(todo, f.piezas, M.foro.x, M.foro.z, 0);
  // Las cúpulas de las iglesias: el tambor, la cúpula de plomo y la linterna, sobre la casa de la iglesia.
  for (const [x, z, r] of CUPULAS) {
    todo.travertino.push(caja(x - r * 1.4, x + r * 1.4, 0, 22, z - r * 2.2, z + r * 1.4), new THREE.CylinderGeometry(r, r, r * 0.8, 16).translate(x, 22 + r * 0.4, z));
    todo.plomo.push(cupula(x, 22 + r * 0.8, z, r, r * 1.1, 16));
    todo.travertino.push(new THREE.CylinderGeometry(r * 0.18, r * 0.18, r * 0.5, 8).translate(x, 22 + r * 1.9 + r * 0.25, z));
  }
  // Los puentes sobre el Tíber (el de Sant'Angelo, frente al castillo, con sus ángeles).
  const H = 1300;
  for (const z of [M.castillo.z, 360, -120, -620]) {
    const x0 = orillaTiber(z) - 6;
    const x1 = x0 + TIBER.ancho + 12;
    todo.travertino.push(caja(x0, x1, 7, 9, z - 7, z + 7));
    for (let k = 1; k < 5; k++) todo.travertino.push(caja(x0 + (k * (x1 - x0)) / 5 - 3, x0 + (k * (x1 - x0)) / 5 + 3, -1, 7, z - 7, z + 7));
    if (z === M.castillo.z) for (let k = 0; k < 10; k++) todo.marmol.push(new THREE.CylinderGeometry(0.5, 0.7, 3.5, 6).translate(x0 + 8 + (k % 5) * ((x1 - x0 - 16) / 4), 10.7, z + (k < 5 ? -6.3 : 6.3)));
  }
  // El agua del Tíber, con su curva.
  const rio: THREE.BufferGeometry[] = [];
  for (let z = -H; z < H; z += 40) {
    const a = orillaTiber(z);
    const b = orillaTiber(z + 40);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([a, 0.2, z, b + TIBER.ancho, 0.2, z + 40, a + TIBER.ancho, 0.2, z, a, 0.2, z, b, 0.2, z + 40, b + TIBER.ancho, 0.2, z + 40], 3));
    g.computeVertexNormals();
    rio.push(g);
  }
  // El Palatino y el Gianícolo: colinas verdes (con algún muro de los palacios en el Palatino) y el Circo Máximo.
  const P = M.palatino;
  const colinas = [
    new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(P.r, 32, P.r).translate(P.x, 0, P.z),
    new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(M.gianicolo.r, 70, M.gianicolo.r).translate(M.gianicolo.x, 0, M.gianicolo.z),
  ];
  for (let k = 0; k < 9; k++) {
    const a = k * 0.7;
    const r = 30 + (k % 3) * 35;
    const x = P.x + Math.cos(a) * r;
    const z = P.z + Math.sin(a) * r;
    todo.ladrillo.push(caja(x - 10, x + 10, 20, 40 + (k % 3) * 6, z - 2, z + 2), caja(x - 2, x + 2, 20, 36, z - 9, z + 9));
  }
  const C = M.circoMaximo;
  const circo = [
    new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2).scale(C.largo / 2, 1, C.ancho / 2).translate(C.x, 0.25, C.z),
  ];
  const pista = new THREE.RingGeometry(0.72, 0.9, 32).rotateX(-Math.PI / 2).scale(C.largo / 2, 1, C.ancho / 2).translate(C.x, 0.3, C.z);
  const espina = caja(C.x - C.largo * 0.3, C.x + C.largo * 0.3, 0, 1.5, C.z - 3, C.z + 3);
  // La Vía de los Foros Imperiales: del Coliseo al Altar de la Patria.
  const dx = M.vittoriano.x - 240;
  const dz = M.vittoriano.z - 60 - 140;
  const largo = Math.hypot(dx, dz);
  const via = new THREE.PlaneGeometry(22, largo).rotateX(-Math.PI / 2).rotateY(Math.atan2(dx, dz)).translate(240 + dx / 2, 0.12, 140 + dz / 2);
  // Los pinos: en el Palatino, el Gianícolo, junto al foro y a lo largo de la vía.
  const sitiosPinos: [number, number, number, number][] = [
    ...corro(P.x, P.z, P.r * 0.8, 40, 1, 24).map(([x, , z, t]) => [x, 32 - 32 * ((Math.hypot(x - P.x, z - P.z) / P.r) ** 2), z, t] as [number, number, number, number]),
    ...corro(M.gianicolo.x, M.gianicolo.z, M.gianicolo.r * 0.75, 50, 2, 26).map(([x, , z, t]) => [x, 70 - 70 * ((Math.hypot(x - M.gianicolo.x, z - M.gianicolo.z) / M.gianicolo.r) ** 2), z, t] as [number, number, number, number]),
    ...corro(M.foro.x, M.foro.z - M.foro.fondo / 2 - 10, 40, 8, 3),
  ];
  for (let k = 1; k < 12; k++) {
    const t = k / 12;
    for (const s of [-1, 1]) {
      const n = { x: dz / largo, z: -dx / largo };
      sitiosPinos.push([240 + dx * t + n.x * 16 * s, 0, 140 + dz * t + n.z * 16 * s, 16]);
    }
  }
  grupo.add(
    new THREE.Mesh(juntar(todo.marmol), mate(0xf2eee4)),
    new THREE.Mesh(juntar(todo.travertino), mate(0xe0d2b0)),
    new THREE.Mesh(juntar(todo.ladrillo), mate(0xb06a46)),
    new THREE.Mesh(juntar(todo.bronce), mate(0x5f6e52, { metalness: 0.6, roughness: 0.45 })), // el bronce verdoso del tiempo
    new THREE.Mesh(juntar(todo.plomo), mate(0x8e9aa2, { metalness: 0.3, roughness: 0.6 })),
    new THREE.Mesh(juntar(todo.teja), mate(0xb5532e)),
    new THREE.Mesh(juntar(rio), mate(0x4e7a6a, { roughness: 0.2, metalness: 0.3 })),
    new THREE.Mesh(juntar([...colinas, ...circo]), mate(0x7f9a4e, { flatShading: true })),
    new THREE.Mesh(juntar([pista, espina, f.suelo.translate(M.foro.x, 0, M.foro.z)]), mate(0xcbb58e)),
    new THREE.Mesh(via, mate(0x6d6a66)),
    ...pinos(sitiosPinos),
  );
  return grupo;
}
