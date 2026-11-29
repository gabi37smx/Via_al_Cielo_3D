/*
 * Las VISTAS DE LONDRES desde The Shard (decisión 066; Gabi: «los principales
 * monumentos como el London Bridge, el río Támesis, el London Eye, la torre
 * del reloj… que se distinga bien que es Londres»). Solo se ven: no se pisan
 * ni chocan. Por código, de diseño propio e inspirado en los sitios de
 * verdad, puestos más o menos donde están según se mira desde la torre (el
 * norte, +z, es el río; el este, −x, a la derecha) pero más cerca: la cámara
 * ve hasta 1 km.
 *
 * - En el TÁMESIS: el LONDON BRIDGE (junto a la torre, con autobuses rojos),
 *   el TOWER BRIDGE (las dos torres góticas, las pasarelas azules de arriba y
 *   las cadenas), el puente de Westminster y barcos.
 * - En la otra orilla: la TORRE DE LONDRES (la Torre Blanca y sus murallas),
 *   ST PAUL'S (la cúpula) y la City con el GHERKIN y el «Walkie-Talkie».
 * - Río arriba (+x): el PARLAMENTO con la TORRE DEL RELOJ (el Big Ben, con
 *   sus cuatro esferas) y, enfrente, la noria LONDON EYE.
 *
 * Marco de Londres: y = 0 el suelo (1320 m), +z al norte.
 */
import * as THREE from 'three';
import { arboles, barra, caja, cupula, juntar, mate, plano } from './formas.ts';

/** El Támesis (lo dibuja londres.ts): de dónde a dónde va en z. */
export const RIO_LONDRES = { z0: 140, z1: 320 } as const;
const RIO = RIO_LONDRES;
const medioRio = (RIO.z0 + RIO.z1) / 2;

/** Dónde está cada cosa (marco de Londres). */
export const MONUMENTOS_LONDRES = {
  londonBridge: { x: 70, z: medioRio },
  towerBridge: { x: -470, z: medioRio },
  torreDeLondres: { x: -400, z: 430 },
  stPauls: { x: 320, z: 500 },
  gherkin: { x: -170, z: 620 },
  walkieTalkie: { x: -60, z: 450 },
  parlamento: { x: 720, z: 375 },
  bigBen: { x: 815, z: 380 },
  londonEye: { x: 740, z: 95 },
} as const;

/** ¿Hay algo de las vistas en (x, z)? (para no poner ahí bloques de pisos) */
export function ocupadoPorVistasLondres(x: number, z: number): boolean {
  const M = MONUMENTOS_LONDRES;
  if (Math.abs(x - M.torreDeLondres.x) < 90 && Math.abs(z - M.torreDeLondres.z) < 90) return true;
  if (x > M.parlamento.x - 120 && x < M.bigBen.x + 30 && z > RIO.z1 && z < RIO.z1 + 110) return true;
  if (Math.abs(x - M.londonEye.x) < 70 && z > RIO.z0 - 110 && z < RIO.z0) return true;
  // Las cabeceras de los puentes (las calles que llegan a ellos).
  for (const p of [M.londonBridge, M.towerBridge]) if (Math.abs(x - p.x) < 30 && (z > RIO.z0 - 60 && z < RIO.z1 + 60)) return true;
  for (const m of [M.stPauls, M.gherkin, M.walkieTalkie]) if (Math.hypot(x - m.x, z - m.z) < 60) return true;
  return false;
}

/** Un autobús rojo de dos pisos (a lo largo de z), con sus ventanas. */
function autobus(x: number, y: number, z: number, rojo: THREE.BufferGeometry[], cristal: THREE.BufferGeometry[]) {
  rojo.push(caja(x - 1.25, x + 1.25, y + 0.4, y + 4.4, z - 5.5, z + 5.5));
  cristal.push(caja(x - 1.27, x + 1.27, y + 1.6, y + 2.4, z - 5, z + 5), caja(x - 1.27, x + 1.27, y + 3.2, y + 4, z - 5, z + 5));
}

/** Los puentes: el London Bridge (sencillo, con autobuses), el Tower Bridge y el de Westminster; y los barcos. */
function crearPuentes(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'puentes-londres';
  const M = MONUMENTOS_LONDRES;
  const hormigon: THREE.BufferGeometry[] = [];
  const piedra: THREE.BufferGeometry[] = [];
  const azul: THREE.BufferGeometry[] = [];
  const pizarra: THREE.BufferGeometry[] = [];
  const rojo: THREE.BufferGeometry[] = [];
  const cristal: THREE.BufferGeometry[] = [];
  const blanco: THREE.BufferGeometry[] = [];
  const largo: [number, number] = [RIO.z0 - 4, RIO.z1 + 4];

  // El LONDON BRIDGE: un tablero liso de hormigón sobre tres arcos rebajados, con autobuses rojos cruzándolo.
  const lb = M.londonBridge;
  hormigon.push(caja(lb.x - 14, lb.x + 14, -0.6, 0.4, largo[0], largo[1]));
  for (const lado of [-1, 1]) hormigon.push(caja(lb.x + lado * 13.6 - 0.4, lb.x + lado * 13.6 + 0.4, 0.4, 1.4, largo[0], largo[1]));
  for (const z of [RIO.z0 + 45, RIO.z1 - 45]) hormigon.push(caja(lb.x - 12, lb.x + 12, -3, -0.6, z - 4, z + 4));
  for (const [dx, z] of [[-6, RIO.z0 + 30], [6, medioRio + 10], [-6, RIO.z1 - 25]] as const) autobus(lb.x + dx, 0.4, z, rojo, cristal);

  // El TOWER BRIDGE: dos torres góticas de piedra en el río (con sus tejados de pizarra y pináculos), las pasarelas
  // azules de arriba, el tablero (las básculas) y las cadenas azules hasta las orillas.
  const tb = M.towerBridge;
  const torres = [tb.z - 40, tb.z + 40];
  const altoTorre = 62;
  for (const z of torres) {
    piedra.push(caja(tb.x - 9, tb.x + 9, -3, altoTorre, z - 9, z + 9));
    // Las ventanas góticas oscuras (franjas), el tejado y los cuatro pináculos.
    for (const h of [20, 36, 50]) cristal.push(caja(tb.x - 9.1, tb.x + 9.1, h, h + 6, z - 3, z + 3));
    pizarra.push(new THREE.ConeGeometry(9.5, 14, 4).rotateY(Math.PI / 4).translate(tb.x, altoTorre + 7, z));
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      piedra.push(caja(tb.x + sx * 9 - 1.6, tb.x + sx * 9 + 1.6, altoTorre - 4, altoTorre + 4, z + sz * 9 - 1.6, z + sz * 9 + 1.6));
      pizarra.push(new THREE.ConeGeometry(1.8, 8, 4).rotateY(Math.PI / 4).translate(tb.x + sx * 9, altoTorre + 8, z + sz * 9));
    }
    // La base de la torre, una isla de piedra en el río.
    piedra.push(caja(tb.x - 12, tb.x + 12, -3, 2, z - 12, z + 12));
  }
  // Las dos pasarelas altas entre las torres (azules) y el tablero de abajo (las básculas).
  for (const dx of [-5, 5]) azul.push(caja(tb.x + dx - 1.6, tb.x + dx + 1.6, 44, 48, torres[0]! + 9, torres[1]! - 9));
  azul.push(caja(tb.x - 9, tb.x + 9, 7, 8.4, torres[0]! + 9, torres[1]! - 9));
  piedra.push(caja(tb.x - 9, tb.x + 9, 6, 7, largo[0], torres[0]! - 9), caja(tb.x - 9, tb.x + 9, 6, 7, torres[1]! + 9, largo[1]));
  // Las cadenas (en curva) de cada torre a su orilla, a los dos lados del tablero.
  for (const dx of [-8.5, 8.5]) {
    for (const [desde, hasta] of [[torres[0]! - 9, largo[0]], [torres[1]! + 9, largo[1]]] as const) {
      const n = 8;
      for (let k = 0; k < n; k++) {
        const f = (u: number) => 34 - 26 * Math.sin((Math.PI / 2) * u);
        const za = desde + ((hasta - desde) * k) / n;
        const zb = desde + ((hasta - desde) * (k + 1)) / n;
        azul.push(barra([tb.x + dx, f(k / n), za], [tb.x + dx, f((k + 1) / n), zb], 0.6));
      }
    }
  }
  autobus(tb.x - 4, 8.4, tb.z - 4, rojo, cristal);

  // El puente de WESTMINSTER, junto al Big Ben: arcos bajos y la baranda verde.
  const wx = M.bigBen.x + 45;
  hormigon.push(caja(wx - 12, wx + 12, -0.6, 0.6, largo[0], largo[1]));
  const verde: THREE.BufferGeometry[] = [];
  for (const lado of [-1, 1]) verde.push(caja(wx + lado * 11.6 - 0.4, wx + lado * 11.6 + 0.4, 0.6, 1.6, largo[0], largo[1]));
  autobus(wx + 5, 0.6, medioRio - 20, rojo, cristal);

  // Los barcos del río: casco blanco y la cabina de cristal (los de pasear turistas).
  for (const [x, z] of [[-200, medioRio + 30], [300, medioRio - 25], [560, medioRio + 20]] as const) {
    blanco.push(caja(x - 14, x + 14, -3, -1.6, z - 3, z + 3));
    cristal.push(caja(x - 10, x + 10, -1.6, 0.4, z - 2.6, z + 2.6));
  }

  grupo.add(
    new THREE.Mesh(juntar(hormigon), mate(0xb9b6ae)),
    new THREE.Mesh(juntar(piedra), mate(0xcdbf9e)),
    new THREE.Mesh(juntar(azul), mate(0x4f88b8, { roughness: 0.5, metalness: 0.3 })),
    new THREE.Mesh(juntar(pizarra), mate(0x4c5560, { roughness: 0.6 })),
    new THREE.Mesh(juntar(rojo), mate(0xc8201c, { roughness: 0.4 })),
    new THREE.Mesh(juntar(cristal), mate(0x2c3640, { roughness: 0.15, metalness: 0.5 })),
    new THREE.Mesh(juntar(blanco), mate(0xf2f2ee)),
    new THREE.Mesh(juntar(verde), mate(0x3f6e4a)),
  );
  return grupo;
}

/** Un reloj: la esfera blanca, el marco dorado y las dos agujas negras (mirando hacia `normal`). */
function reloj(x: number, y: number, z: number, angulo: number, blanco: THREE.BufferGeometry[], dorado: THREE.BufferGeometry[], negro: THREE.BufferGeometry[]) {
  const pon = (g: THREE.BufferGeometry, sale: number) => g.rotateY(angulo).translate(x + Math.sin(angulo) * sale, y, z + Math.cos(angulo) * sale);
  blanco.push(pon(new THREE.CircleGeometry(3.4, 24), 0.05));
  dorado.push(pon(new THREE.RingGeometry(3.4, 4, 24), 0.06));
  negro.push(pon(new THREE.PlaneGeometry(0.3, 2.6).translate(0, 1.1, 0), 0.08));
  negro.push(pon(new THREE.PlaneGeometry(1.9, 0.3).translate(0.85, 0, 0), 0.09));
}

/** El Parlamento con la torre del reloj (el Big Ben) y la torre Victoria; enfrente, el London Eye. */
function crearWestminster(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'westminster';
  const M = MONUMENTOS_LONDRES;
  const piedra: THREE.BufferGeometry[] = [];
  const pizarra: THREE.BufferGeometry[] = [];
  const blanco: THREE.BufferGeometry[] = [];
  const dorado: THREE.BufferGeometry[] = [];
  const negro: THREE.BufferGeometry[] = [];

  // El Parlamento: el edificio largo junto al río, con muchos pináculos, y la torre Victoria en la otra punta.
  const p = M.parlamento;
  const x0 = p.x - 95;
  const x1 = M.bigBen.x - 10;
  piedra.push(caja(x0, x1, 0, 24, RIO.z1 + 6, RIO.z1 + 60));
  pizarra.push(new THREE.CylinderGeometry(1, 1, x1 - x0, 4, 1).rotateZ(Math.PI / 2).scale(1, 6, 18).translate((x0 + x1) / 2, 24, RIO.z1 + 33));
  for (let x = x0 + 4; x < x1; x += 9) {
    for (const z of [RIO.z1 + 7, RIO.z1 + 59]) {
      piedra.push(caja(x - 0.9, x + 0.9, 24, 31, z - 0.9, z + 0.9));
      pizarra.push(new THREE.ConeGeometry(1.2, 4, 4).translate(x, 33, z));
    }
  }
  // La torre central (con su aguja) y la torre Victoria (alta y cuadrada, con su bandera).
  piedra.push(new THREE.CylinderGeometry(6, 7, 54, 8).translate((x0 + x1) / 2, 27, RIO.z1 + 33));
  pizarra.push(new THREE.ConeGeometry(6.5, 18, 8).translate((x0 + x1) / 2, 63, RIO.z1 + 33));
  piedra.push(caja(x0 - 6, x0 + 16, 0, 92, RIO.z1 + 22, RIO.z1 + 44));
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) pizarra.push(new THREE.ConeGeometry(1.6, 8, 4).translate(x0 + 5 + sx * 10, 96, RIO.z1 + 33 + sz * 10));

  // LA TORRE DEL RELOJ (el Big Ben): el fuste de piedra dorada, las cuatro esferas, el campanario y la aguja.
  const b = M.bigBen;
  const L = 7;
  piedra.push(caja(b.x - L, b.x + L, 0, 62, b.z - L, b.z + L));
  for (const h of [12, 24, 36, 48]) negro.push(caja(b.x - L - 0.05, b.x + L + 0.05, h, h + 4, b.z - 2, b.z + 2), caja(b.x - 2, b.x + 2, h, h + 4, b.z - L - 0.05, b.z + L + 0.05));
  piedra.push(caja(b.x - L - 1, b.x + L + 1, 62, 74, b.z - L - 1, b.z + L + 1));
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    reloj(b.x + Math.sin(a) * (L + 1), 68, b.z + Math.cos(a) * (L + 1), a, blanco, dorado, negro);
  }
  piedra.push(caja(b.x - L, b.x + L, 74, 84, b.z - L, b.z + L));
  negro.push(caja(b.x - L - 0.05, b.x + L + 0.05, 76, 82, b.z - 3, b.z + 3), caja(b.x - 3, b.x + 3, 76, 82, b.z - L - 0.05, b.z + L + 0.05));
  pizarra.push(new THREE.ConeGeometry(L * 1.3, 26, 4).rotateY(Math.PI / 4).translate(b.x, 97, b.z));
  dorado.push(new THREE.ConeGeometry(0.5, 6, 6).translate(b.x, 113, b.z));
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) dorado.push(new THREE.ConeGeometry(0.8, 6, 4).translate(b.x + sx * L, 87, b.z + sz * L));

  // EL LONDON EYE, en la otra orilla: la rueda blanca (de cara a la torre, hacia −x), los radios, las cabinas y las patas.
  const e = M.londonEye;
  const R = 58;
  const cy = R + 10;
  const rueda: THREE.BufferGeometry[] = [new THREE.TorusGeometry(R, 0.9, 6, 72).rotateY(Math.PI / 2).translate(e.x, cy, e.z), new THREE.TorusGeometry(R - 3, 0.5, 6, 72).rotateY(Math.PI / 2).translate(e.x, cy, e.z)];
  for (let k = 0; k < 32; k++) {
    const a = (k / 32) * Math.PI * 2;
    rueda.push(barra([e.x, cy, e.z], [e.x, cy + Math.sin(a) * R, e.z + Math.cos(a) * R], 0.18));
  }
  rueda.push(new THREE.CylinderGeometry(3, 3, 6, 12).rotateZ(Math.PI / 2).translate(e.x, cy, e.z));
  // Las patas en A, desde la orilla (por detrás, +x... hacia el río), hasta el eje.
  for (const dz of [-14, 14]) rueda.push(barra([e.x + 30, 0, e.z + dz], [e.x, cy, e.z], 1.2));
  const cabinas: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 32; k++) {
    const a = (k / 32) * Math.PI * 2 + 0.05;
    cabinas.push(new THREE.SphereGeometry(1.6, 8, 6).scale(1, 0.8, 1.8).translate(e.x, cy + Math.sin(a) * (R + 1.6), e.z + Math.cos(a) * (R + 1.6)));
  }

  grupo.add(
    new THREE.Mesh(juntar(piedra), mate(0xcfb27a)),
    new THREE.Mesh(juntar(pizarra), mate(0x3f4852, { roughness: 0.6 })),
    new THREE.Mesh(juntar(blanco), mate(0xf8f4e8, { emissive: 0x30302a, side: THREE.DoubleSide })),
    new THREE.Mesh(juntar(dorado), mate(0xe0b040, { roughness: 0.3, metalness: 0.7, emissive: 0x2a1c04, side: THREE.DoubleSide })),
    new THREE.Mesh(juntar(negro), mate(0x15171a, { side: THREE.DoubleSide })),
    new THREE.Mesh(juntar(rueda), mate(0xf2f4f6, { roughness: 0.4, metalness: 0.3 })),
    new THREE.Mesh(juntar(cabinas), mate(0xcfe4ef, { roughness: 0.15, metalness: 0.4 })),
  );
  return grupo;
}

/** En la otra orilla: la Torre de Londres, St Paul's y la City (el Gherkin y el «Walkie-Talkie»). */
function crearOtraOrilla(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'otra-orilla';
  const M = MONUMENTOS_LONDRES;
  const blanco: THREE.BufferGeometry[] = [];
  const muralla: THREE.BufferGeometry[] = [];
  const plomo: THREE.BufferGeometry[] = [];
  const dorado: THREE.BufferGeometry[] = [];

  // La TORRE DE LONDRES: la Torre Blanca (cuadrada, con cuatro torrecillas y sus cupulillas) en el patio verde, dentro
  // de las murallas con torres redondas.
  const t = M.torreDeLondres;
  const cesped = new THREE.Mesh(plano(t.x - 60, t.x + 60, t.z - 60, t.z + 60, 0.05), mate(0x5f8a3e, { roughness: 1 }));
  blanco.push(caja(t.x - 16, t.x + 16, 0, 28, t.z - 13, t.z + 13));
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    blanco.push(new THREE.CylinderGeometry(3, 3, 34, 10).translate(t.x + sx * 16, 17, t.z + sz * 13));
    plomo.push(cupula(t.x + sx * 16, 34, t.z + sz * 13, 3.2, 4, 10));
    dorado.push(new THREE.ConeGeometry(0.3, 2.4, 6).translate(t.x + sx * 16, 39, t.z + sz * 13));
  }
  for (let x = t.x - 15; x <= t.x + 15; x += 3) for (const z of [t.z - 13, t.z + 13]) blanco.push(caja(x - 0.6, x + 0.6, 28, 29.6, z - 0.6, z + 0.6));
  for (const [z0, z1, x0, x1] of [[t.z - 60, t.z - 56, t.x - 60, t.x + 60], [t.z + 56, t.z + 60, t.x - 60, t.x + 60], [t.z - 60, t.z + 60, t.x - 60, t.x - 56], [t.z - 60, t.z + 60, t.x + 56, t.x + 60]] as const) muralla.push(caja(x0, x1, 0, 11, z0, z1));
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]] as const) muralla.push(new THREE.CylinderGeometry(5, 5.5, 15, 12).translate(t.x + sx * 58, 7.5, t.z + sz * 58));

  // ST PAUL'S: la nave en cruz, las dos torres de la fachada, el tambor con columnas y la gran cúpula de plomo con la linterna dorada.
  const s = M.stPauls;
  blanco.push(caja(s.x - 50, s.x + 50, 0, 26, s.z - 14, s.z + 14), caja(s.x - 14, s.x + 14, 0, 26, s.z - 34, s.z + 34));
  for (const dz of [-10, 10]) {
    blanco.push(caja(s.x + 44, s.x + 54, 0, 44, s.z + dz - 5, s.z + dz + 5));
    plomo.push(new THREE.ConeGeometry(4, 10, 8).translate(s.x + 49, 49, s.z + dz));
  }
  blanco.push(new THREE.CylinderGeometry(17, 17, 18, 24).translate(s.x, 35, s.z));
  plomo.push(cupula(s.x, 44, s.z, 16, 20, 24));
  blanco.push(new THREE.CylinderGeometry(2.4, 3, 9, 10).translate(s.x, 68, s.z));
  dorado.push(new THREE.SphereGeometry(1.4, 10, 8).translate(s.x, 74, s.z), new THREE.ConeGeometry(0.4, 4, 6).translate(s.x, 77, s.z));

  // La City: el GHERKIN (el pepinillo de cristal, con sus franjas en espiral) y el «WALKIE-TALKIE» (más ancho arriba).
  const g = M.gherkin;
  const perfil: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    perfil.push(new THREE.Vector2(Math.max(24 * Math.sin(Math.PI * (0.18 + 0.82 * u)) * (1 - 0.15 * u), 0.01), u * 170));
  }
  const pepinillo = new THREE.Mesh(new THREE.LatheGeometry(perfil, 24).translate(g.x, 0, g.z), mate(0x5d8494, { roughness: 0.25, metalness: 0.35, flatShading: true }));
  const espiral: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 6; k++) {
    for (let i = 0; i < 16; i++) {
      const u0 = i / 16;
      const u1 = (i + 1) / 16;
      const r = (u: number) => 24 * Math.sin(Math.PI * (0.18 + 0.82 * u)) * (1 - 0.15 * u) + 0.3;
      const a = (u: number) => (k / 6) * Math.PI * 2 + u * Math.PI * 1.5;
      espiral.push(barra([g.x + Math.cos(a(u0)) * r(u0), u0 * 170, g.z + Math.sin(a(u0)) * r(u0)], [g.x + Math.cos(a(u1)) * r(u1), u1 * 170, g.z + Math.sin(a(u1)) * r(u1)], 0.9));
    }
  }
  const w = M.walkieTalkie;
  const walkie = new THREE.Mesh(
    juntar([new THREE.CylinderGeometry(30, 17, 115, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.7).translate(w.x, 57.5, w.z)]),
    mate(0x9fb4c0, { roughness: 0.2, metalness: 0.4, flatShading: true }),
  );
  // Árboles en el patio de la Torre y junto a St Paul's.
  const sitios: [number, number][] = [];
  for (let i = 0; i < 18; i++) sitios.push([t.x - 48 + (i % 6) * 19, t.z + (i < 6 ? -45 : i < 12 ? 42 : 30)]);
  for (let i = 0; i < 10; i++) sitios.push([s.x - 40 + i * 9, s.z - 26]);

  grupo.add(
    cesped,
    new THREE.Mesh(juntar(blanco), mate(0xe9e4d6)),
    new THREE.Mesh(juntar(muralla), mate(0xb5a78a)),
    new THREE.Mesh(juntar(plomo), mate(0x7c8a94, { roughness: 0.5, metalness: 0.3 })),
    new THREE.Mesh(juntar(dorado), mate(0xe0b040, { roughness: 0.3, metalness: 0.7, emissive: 0x2a1c04 })),
    pepinillo,
    new THREE.Mesh(juntar(espiral), mate(0x1a2a34, { roughness: 0.3, metalness: 0.4 })),
    walkie,
    ...arboles(sitios, 0x4f7a3a, 3),
  );
  return grupo;
}

/** Todo lo que se ve de Londres alrededor de The Shard (lejos de lo que se juega). */
export function crearVistasLondres(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'vistas-londres';
  grupo.add(crearPuentes(), crearWestminster(), crearOtraOrilla());
  return grupo;
}
