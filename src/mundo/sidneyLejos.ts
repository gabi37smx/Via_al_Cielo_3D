/*
 * Las VISTAS DE SÍDNEY desde la Ópera (decisión 140). Solo se ven: no se pisan
 * ni chocan. Por código, de diseño propio e inspirado en los sitios de verdad,
 * puestos donde se ven bien (subiendo se mira al norte, +z; el oeste, +x, a la
 * izquierda), mucho más cerca de lo que están.
 *
 * - Al noroeste, a la izquierda de quien sube, el HARBOUR BRIDGE: su arco de
 *   acero de una orilla a otra, el tablero colgado y los cuatro pilonos de
 *   granito.
 * - Al oeste, el SOL, que se pone sobre la bahía.
 * - Al norte, la otra orilla, con casas entre árboles.
 * - Al este, el JARDÍN BOTÁNICO, el FUERTE de la islita, los acantilados y el
 *   faro blanco de la entrada de la bahía.
 * - Al sur (lo que se ve al darse la vuelta), los RASCACIELOS, con la torre
 *   dorada por encima de todos.
 * - Por el agua, veleros y los FERRIS verdes y crema, que van y vienen.
 *
 * Todo lo que no se mueve va en UNA llamada de dibujo (`fundir`), más el agua.
 *
 * Marco de Sídney: y = 0 el suelo (2010 m), el origen debajo de la terraza.
 */
import * as THREE from 'three';
import { crearAzar, entre } from '../reglas/azar.ts';
import { BORDES_SIDNEY } from '../reglas/sidney.ts';
import { barra, caja, encimaDe, fundir, juntar, lienzo, mate, plano } from './formas.ts';
import { cerro, type Cerro } from './rioLejos.ts';

/** Lo alta que está el agua (m, respecto al muelle). */
export const AGUA_SIDNEY = -1.6;
/** La orilla sur (la ciudad, desde ahí hacia −z) y la norte (desde ahí hacia +z). */
export const ORILLA_SUR = BORDES_SIDNEY.z0 - 14;
export const ORILLA_NORTE = 545;

/** El puente: de la orilla de las Rocas (al oeste) a la del norte. */
export const PUENTE = { a: [540, -30], b: [215, 505], tablero: 52, medio: 15 } as const;
const LARGO_PUENTE = Math.hypot(PUENTE.b[0] - PUENTE.a[0], PUENTE.b[1] - PUENTE.a[1]);
/** A lo largo del puente y de través (vectores de un metro). */
const PX = (PUENTE.b[0] - PUENTE.a[0]) / LARGO_PUENTE;
const PZ = (PUENTE.b[1] - PUENTE.a[1]) / LARGO_PUENTE;

const JARDIN = { x0: -620, x1: -215, z1: -40 } as const;
const ROCAS: Cerro = { x: 606, z: -92, radio: 104, alto: 16 };
const CABO_NORTE: Cerro = { x: 192, z: 566, radio: 112, alto: 15 };
const FUERTE = { x: -300, z: 190 } as const;
const TORRE_DORADA = { x: -95, z: -560 } as const;

const malla = (color: number, ...piezas: THREE.BufferGeometry[]) => new THREE.Mesh(juntar(piezas), mate(color));

/** ¿Se puede poner un edificio de la ciudad (al sur) con el centro en (x, z)? */
export function libreCiudadSidney(x: number, z: number): boolean {
  if (z > ORILLA_SUR - 34 || Math.hypot(x, z) > 930) return false;
  if (Math.hypot(x - TORRE_DORADA.x, z - TORRE_DORADA.z) < 40) return false;
  return x > JARDIN.x1 + 10 || z < -470;
}
/** ¿Y una casa de la otra orilla? */
export function libreOrillaNorte(x: number, z: number): boolean {
  return z > ORILLA_NORTE + 34 && Math.hypot(x, z) < 930;
}

/** El arco: lo alto que va su cordón de abajo y el de arriba a `s` (0-1) del puente. */
const abajoArco = (s: number) => 8 + 134 * (1 - (2 * s - 1) ** 2);
const arribaArco = (s: number) => 68 + 98 * (1 - (2 * s - 1) ** 2);

function crearPuente(): THREE.Mesh[] {
  const acero: THREE.BufferGeometry[] = [];
  const piedra: THREE.BufferGeometry[] = [];
  const P = PUENTE;
  /** Un punto del puente: a `s` de su largo, `lado` m de través y a `y` m. */
  const p = (s: number, lado: number, y: number): [number, number, number] => [P.a[0] + PX * s * LARGO_PUENTE - PZ * lado, y, P.a[1] + PZ * s * LARGO_PUENTE + PX * lado];
  const n = 32;
  for (const l of [-P.medio, P.medio])
    for (let i = 0; i < n; i++) {
      const [s0, s1] = [i / n, (i + 1) / n];
      acero.push(barra(p(s0, l, abajoArco(s0)), p(s1, l, abajoArco(s1)), 1.7), barra(p(s0, l, arribaArco(s0)), p(s1, l, arribaArco(s1)), 1.5));
      // Los montantes, las diagonales (hacia el medio) y los tirantes del tablero (o los pilares, donde el arco va por debajo).
      acero.push(barra(p(s0, l, abajoArco(s0)), p(s0, l, arribaArco(s0)), 0.8));
      acero.push(i < n / 2 ? barra(p(s0, l, arribaArco(s0)), p(s1, l, abajoArco(s1)), 0.7) : barra(p(s0, l, abajoArco(s0)), p(s1, l, arribaArco(s1)), 0.7));
      if (i > 0 && Math.abs(abajoArco(s0) - P.tablero) > 3) acero.push(barra(p(s0, l, Math.min(abajoArco(s0), P.tablero)), p(s0, l, Math.max(abajoArco(s0), P.tablero)), 0.55));
    }
  acero.push(...[-P.medio, P.medio].map((l) => barra(p(1, l, abajoArco(1)), p(1, l, arribaArco(1)), 0.9)));
  // De un lado a otro, las vigas que atan los dos arcos.
  for (let i = 1; i < n; i++) {
    const s = i / n;
    acero.push(barra(p(s, -P.medio, arribaArco(s)), p(s, P.medio, arribaArco(s)), 0.6));
    if (i % 2) acero.push(barra(p(s, -P.medio, arribaArco(s)), p(s + 1 / n, P.medio, arribaArco(s + 1 / n)), 0.45));
  }
  // El tablero, que sigue por tierra sobre sus pilares, y los pilonos: de dos en dos en cada orilla.
  const giro = -Math.atan2(PZ, PX);
  const caja3 = (s: number, lado: number, y0: number, y1: number, largo: number, ancho: number, encoge = 1) => {
    const g = new THREE.CylinderGeometry(Math.SQRT1_2 * encoge, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).scale(largo, y1 - y0, ancho);
    const [x, , z] = p(s, lado, 0);
    return g.rotateY(giro).translate(x, (y0 + y1) / 2, z);
  };
  const tablero = caja3(0.5, 0, P.tablero - 2.4, P.tablero + 1.4, LARGO_PUENTE + 300, P.medio * 2 + 6);
  for (const s of [0, 1]) {
    const fuera = s === 0 ? -1 : 1;
    const sp = s + (fuera * 13) / LARGO_PUENTE;
    for (const l of [-P.medio - 4, P.medio + 4]) piedra.push(caja3(sp, l, -3, P.tablero, 19, 13, 0.94), caja3(sp, l, P.tablero, 96, 16, 11, 0.9), caja3(sp, l, 96, 100, 16.5, 11.5), caja3(sp, l, 100, 107, 11, 8, 0.9));
    piedra.push(caja3(sp, 0, -3, P.tablero - 2.4, 17, P.medio * 2 + 4));
    for (let k = 1; k <= 4; k++) piedra.push(caja3(s + (fuera * (13 + k * 32)) / LARGO_PUENTE, 0, -3, P.tablero - 2.4, 5, P.medio * 2, 0.95));
  }
  return [malla(0x5c6470, ...acero, tablero), malla(0xd8bca0, ...piedra)];
}

/** Las orillas: la ciudad, al sur; el jardín botánico; las Rocas; la otra orilla, con sus cerros; y los acantilados del este. */
function crearTierra(): THREE.Mesh[] {
  const J = JARDIN;
  const pared = (x0: number, x1: number, z0: number, z1: number) => caja(x0, x1, AGUA_SIDNEY - 1, -0.1, z0, z1);
  const cerros: Cerro[] = [ROCAS, CABO_NORTE, { x: -420, z: 690, radio: 190, alto: 42 }, { x: 420, z: 760, radio: 240, alto: 52 }, { x: 40, z: 830, radio: 220, alto: 46 }, { x: 800, z: 470, radio: 210, alto: 44 }];
  const cabo: Cerro[] = [{ x: -860, z: 330, radio: 130, alto: 58 }, { x: -880, z: 130, radio: 120, alto: 48 }, { x: -820, z: 540, radio: 150, alto: 50 }];
  return [
    malla(0x9aa874, plano(-1000, 1000, -1000, ORILLA_SUR, -0.1), plano(J.x0, J.x1, ORILLA_SUR, J.z1, -0.1), plano(-620, 1000, ORILLA_NORTE, 1000, -0.1)),
    malla(0xd2b494, pared(-1000, 1000, ORILLA_SUR - 3, ORILLA_SUR), pared(J.x0, J.x1, J.z1 - 3, J.z1), pared(J.x1 - 3, J.x1, ORILLA_SUR, J.z1), pared(J.x0, J.x0 + 3, ORILLA_SUR, J.z1), pared(-620, 1000, ORILLA_NORTE, ORILLA_NORTE + 3)),
    malla(0x78945c, ...cerros.map((c) => cerro(c, 2, 0, 1, 26)), ...cabo.map((c) => cerro(c, 4, 0.55, 1, 28))),
    malla(0xdcb48c, ...cabo.map((c) => cerro({ ...c, radio: c.radio * 1.01 }, 4, 0, 0.56, 28))),
  ];
}

/** Los árboles de lejos: copas sueltas por el jardín, las Rocas y la otra orilla. */
function crearArboleda(): THREE.Mesh[] {
  const azar = crearAzar(1401);
  const copas: THREE.BufferGeometry[][] = [[], [], []];
  const poner = (x: number, z: number, y: number) => {
    const r = entre(azar, 5, 10);
    copas[azar() < 0.12 ? 2 : azar() < 0.5 ? 1 : 0]!.push(new THREE.IcosahedronGeometry(r, 0).scale(1, 0.8, 1).translate(x, y + r * 0.7, z));
  };
  for (let i = 0; i < 230; i++) poner(entre(azar, JARDIN.x0 + 10, JARDIN.x1 - 12), entre(azar, ORILLA_SUR, JARDIN.z1 - 12), 0);
  for (let i = 0; i < 200; i++) {
    const [x, z] = [entre(azar, -600, 780), entre(azar, ORILLA_NORTE + 10, ORILLA_NORTE + 130)];
    poner(x, z, 0);
  }
  for (let i = 0; i < 34; i++) {
    const [a, r] = [azar() * Math.PI * 2, entre(azar, 40, 84)];
    poner(ROCAS.x + Math.cos(a) * r, ROCAS.z + Math.sin(a) * r, 5);
  }
  return [malla(0x5f8650, ...copas[0]!), malla(0x7a9a5a, ...copas[1]!), malla(0x9a78cc, ...copas[2]!)];
}

/** Las casitas de ladrillo de las Rocas y del cabo norte, de tejado rojo. */
function crearCasitas(): THREE.Mesh[] {
  const azar = crearAzar(1402);
  const paredes: THREE.BufferGeometry[] = [];
  const tejados: THREE.BufferGeometry[] = [];
  const sitio = (c: Cerro, veces: number) => {
    for (let i = 0; i < veces; i++) {
      const [a, r] = [azar() * Math.PI * 2, Math.sqrt(azar()) * c.radio * 0.8];
      const [x, z] = [c.x + Math.cos(a) * r, c.z + Math.sin(a) * r];
      const y = c.alto * Math.max(1 - (r / c.radio) ** 1.9, 0) ** 0.5 - 4;
      const [w, h, d] = [entre(azar, 9, 16), entre(azar, 9, 18), entre(azar, 9, 14)];
      const g = azar() * 3;
      paredes.push(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0).rotateY(g).translate(x, y, z));
      tejados.push(new THREE.CylinderGeometry(0.1, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).scale(w * 1.08, 4, d * 1.08).translate(0, h + 2, 0).rotateY(g).translate(x, y, z));
    }
  };
  sitio(ROCAS, 34);
  sitio(CABO_NORTE, 40);
  return [malla(0xe4c4a4, ...paredes), malla(0xb8573c, ...tejados)];
}

/** La torre dorada de Sídney: el fuste fino con sus tirantes, el bombo de oro y la aguja; y unos rascacielos altos a su lado. */
function crearRascacielos(): THREE.Mesh[] {
  const T = TORRE_DORADA;
  const cil = (r0: number, r1: number, y0: number, y1: number, lados = 20) => new THREE.CylinderGeometry(r1, r0, y1 - y0, lados).translate(T.x, (y0 + y1) / 2, T.z);
  const tirantes = Array.from({ length: 16 }, (_, i) => {
    const [a, b] = [(i / 16) * Math.PI * 2, ((i + 5) / 16) * Math.PI * 2];
    return barra([T.x + Math.cos(a) * 14, 60, T.z + Math.sin(a) * 14], [T.x + Math.cos(b) * 6, 196, T.z + Math.sin(b) * 6], 0.4);
  });
  const azul: THREE.BufferGeometry[] = [];
  const claro: THREE.BufferGeometry[] = [];
  const bandas: THREE.BufferGeometry[] = [];
  for (const [x, z, w, d, h, k] of [[-30, -430, 30, 26, 150, 0], [40, -480, 34, 34, 190, 1], [100, -410, 28, 28, 128, 0], [165, -470, 32, 26, 172, 1], [-160, -480, 30, 30, 140, 1], [240, -420, 30, 34, 116, 0], [-20, -540, 36, 30, 214, 0], [300, -500, 34, 30, 150, 1], [110, -560, 30, 30, 226, 0]] as const) {
    (k ? claro : azul).push(caja(x - w / 2, x + w / 2, 0, h, z - d / 2, z + d / 2), caja(x - w / 4, x + w / 4, h, h + 7, z - d / 4, z + d / 4));
    for (let y = 8; y < h - 3; y += 9) bandas.push(caja(x - w / 2 - 0.3, x + w / 2 + 0.3, y, y + 2.6, z - d / 2 - 0.3, z + d / 2 + 0.3));
  }
  return [
    malla(0xe8d8c4, cil(5, 5, 0, 190), ...tirantes),
    malla(0xe8b23c, cil(8, 17, 190, 200, 28), cil(17, 17, 200, 208, 28), cil(17, 10, 208, 216, 28)),
    malla(0x7a5a2c, cil(17.2, 17.2, 202, 206, 28)),
    malla(0xf2ead8, cil(4, 3, 216, 232), cil(1.2, 0.3, 232, 268, 6)),
    malla(0x7f97b4, ...azul),
    malla(0xe6cdb8, ...claro),
    malla(0x53688a, ...bandas),
  ];
}

/** El fuerte redondo de la islita y el faro blanco de los acantilados. */
function crearFuerteYFaro(): THREE.Mesh[] {
  const F = FUERTE;
  const cil = (x: number, z: number, r0: number, r1: number, y0: number, y1: number) => new THREE.CylinderGeometry(r1, r0, y1 - y0, 20).translate(x, (y0 + y1) / 2, z);
  const almenas = Array.from({ length: 12 }, (_, i) => caja(-1.1, 1.1, 16, 17.6, -0.6, 0.6).translate(0, 0, 8.6).rotateY((i / 12) * Math.PI * 2).translate(F.x, 0, F.z));
  const [fx, fz, fy] = [-800, 300, 52];
  return [
    malla(0xdcb88e, caja(F.x - 34, F.x + 30, AGUA_SIDNEY - 1, 3, F.z - 11, F.z + 11), cil(F.x, F.z, 10, 9.2, 3, 16), ...almenas, caja(F.x + 10, F.x + 28, 3, 9, F.z - 6, F.z + 6), caja(F.x - 30, F.x - 12, 3, 7, F.z - 5, F.z + 5)),
    malla(0x8fae66, plano(F.x - 33, F.x + 29, F.z - 10, F.z + 10, 3.1)),
    malla(0xfdf6ea, cil(fx, fz, 5, 3.6, fy, fy + 30), caja(fx - 14, fx + 14, fy, fy + 8, fz - 5, fz + 5)),
    malla(0xf0b04a, cil(fx, fz, 3, 3, fy + 30, fy + 35)),
    malla(0x4a8a78, new THREE.SphereGeometry(3.6, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(fx, fy + 35, fz)),
  ];
}

/** ¿Es agua despejada, para un velero? (ni la tierra, ni el puente, ni el muelle) */
function enElAgua(x: number, z: number): boolean {
  const B = BORDES_SIDNEY;
  if (z < ORILLA_SUR + 20 || z > ORILLA_NORTE - 20) return false;
  if (x > B.x0 - 30 && x < B.x1 + 30 && z < B.z1 + 30) return false;
  if (x > JARDIN.x0 - 20 && x < JARDIN.x1 + 20 && z < JARDIN.z1 + 20) return false;
  for (const c of [ROCAS, CABO_NORTE, { x: FUERTE.x, z: FUERTE.z, radio: 40 }]) if (Math.hypot(x - c.x, z - c.z) < c.radio + 16) return false;
  return x > -700;
}

/** Los veleros de la bahía (quietos: están lejos), con la vela blanca o dorada por el sol. */
function crearVeleros(): THREE.Mesh[] {
  const azar = crearAzar(1403);
  const velas: THREE.BufferGeometry[][] = [[], []];
  const cascos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 300 && cascos.length < 34; i++) {
    const [x, z] = [entre(azar, -680, 900), entre(azar, -250, 520)];
    if (!enElAgua(x, z)) continue;
    const vela = new THREE.BufferGeometry();
    vela.setAttribute('position', new THREE.Float32BufferAttribute([0.3, 1.6, 0, 5.8, 1.8, 0, 0.3, 15, 0, -0.3, 1.6, 0, -0.3, 12, 0, -4.2, 1.8, 0], 3));
    vela.computeVertexNormals();
    const giro = azar() * Math.PI;
    velas[i % 2]!.push(vela.rotateY(giro).translate(x, AGUA_SIDNEY, z));
    cascos.push(new THREE.SphereGeometry(1, 8, 6).scale(5.8, 1.5, 1.7).rotateY(giro).translate(x, AGUA_SIDNEY + 0.8, z));
  }
  return [malla(0xffffff, ...velas[0]!), malla(0xffe6bc, ...velas[1]!), malla(0xf4ece4, ...cascos)];
}

/** Un ferri: el casco verde, las dos cubiertas crema con su fila de ventanas, los puentes de mando y la chimenea. Navega hacia +x. */
function crearFerri(): THREE.Mesh {
  const largo = 22;
  const casco = new THREE.Shape();
  casco.moveTo(-largo, 0);
  casco.quadraticCurveTo(-largo + 3, -5, -largo + 9, -5);
  casco.lineTo(largo - 9, -5);
  casco.quadraticCurveTo(largo - 3, -5, largo, 0);
  casco.quadraticCurveTo(largo - 3, 5, largo - 9, 5);
  casco.lineTo(-largo + 9, 5);
  casco.quadraticCurveTo(-largo + 3, 5, -largo, 0);
  const g = new THREE.ExtrudeGeometry(casco, { depth: 3.4, bevelEnabled: false, curveSegments: 6 }).rotateX(-Math.PI / 2);
  return fundir([
    malla(0x1f6a48, g.translate(0, -0.6, 0)),
    malla(0xf8eccc, caja(-15, 15, 2.8, 6, -4.4, 4.4), caja(-12, 12, 6.2, 9, -3.8, 3.8), ...[-9, 9].map((x) => caja(x - 2, x + 2, 9.2, 11.8, -2, 2))),
    malla(0x4a5a6c, ...[-4.5, 4.5].map((z) => caja(-14, 14, 4, 5.2, z - 0.06, z + 0.06)), ...[-3.9, 3.9].map((z) => caja(-11, 11, 7.1, 8.3, z - 0.06, z + 0.06)), ...[-9, 9].map((x) => caja(x - 2.06, x + 2.06, 10.2, 11.2, -1.6, 1.6))),
    malla(0x1f6a48, caja(-13, 13, 9, 9.25, -4.2, 4.2), caja(-16, 16, 6, 6.25, -4.8, 4.8)),
    malla(0xe8b84a, new THREE.CylinderGeometry(1.3, 1.5, 4.6, 12).translate(0, 11.4, 0)),
    malla(0x2a2a30, new THREE.CylinderGeometry(1.32, 1.32, 0.9, 12).translate(0, 14, 0)),
    // La estela.
    malla(0xf4f4f0, caja(-40, -21, 0.02, 0.1, -2.6, -1), caja(-40, -21, 0.02, 0.1, 1, 2.6)),
  ]);
}

/** Las rutas de los ferris: de una punta a otra (marco de Sídney) y cuánto tardan (s). */
const RUTAS = [
  { a: [185, -235], b: [330, 120], tarda: 70, fase: 0.3 },
  { a: [-160, 215], b: [-560, 70], tarda: 80, fase: 0.1 },
  { a: [-60, 170], b: [60, 455], tarda: 62, fase: 0.65 },
] as const;

/** Hacia dónde se pone el sol (marco de Sídney): al oeste, sobre la bahía. */
const PONIENTE = new THREE.Vector3(0.9, 0.1, -0.3).normalize();

/** El sol bajo y dorado: el disco y su resplandor. Va con el cielo (es hijo suyo). */
export function crearSolSidney(): THREE.Mesh {
  const textura = lienzo(
    256,
    256,
    (ctx) => {
      const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, 'rgba(255,254,236,1)');
      g.addColorStop(0.16, 'rgba(255,244,196,1)');
      g.addColorStop(0.185, 'rgba(255,220,140,0.66)');
      g.addColorStop(0.45, 'rgba(255,196,120,0.28)');
      g.addColorStop(1, 'rgba(255,176,130,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    },
    false,
  );
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ map: textura, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  sol.position.copy(PONIENTE).multiplyScalar(760);
  sol.lookAt(0, 0, 0);
  sol.renderOrder = -1;
  sol.frustumCulled = false;
  return sol;
}

/** El camino de oro del sol en el agua: rayitas sueltas, más juntas por el medio. */
function crearReflejo(): THREE.Mesh {
  const azar = crearAzar(1404);
  const textura = lienzo(
    128,
    512,
    (ctx) => {
      for (let i = 0; i < 900; i++) {
        const x = 64 + (azar() + azar() + azar() - 1.5) * 64;
        ctx.fillStyle = `rgba(255,206,130,${0.14 + azar() * 0.34})`;
        ctx.fillRect(x - 5, azar() * 512, 4 + azar() * 9, 1.4);
      }
    },
    false,
  );
  const giro = Math.atan2(PONIENTE.x, PONIENTE.z);
  const medio = 470;
  const g = new THREE.PlaneGeometry(130, 620).rotateX(-Math.PI / 2).rotateY(giro).translate(Math.sin(giro) * medio, AGUA_SIDNEY + 0.06, Math.cos(giro) * medio);
  return new THREE.Mesh(g, encimaDe(new THREE.MeshBasicMaterial({ map: textura, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 4));
}

/** El agua de la bahía: azul rosada, con ondas cortas. La textura se mueve despacio. */
function crearAgua(): { malla: THREE.Mesh; mapa: THREE.Texture } {
  const azar = crearAzar(1405);
  const mapa = lienzo(256, 256, (ctx) => {
    ctx.fillStyle = '#7f9cc4';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 230; i++) {
      ctx.fillStyle = azar() < 0.5 ? `rgba(255,208,190,${0.08 + azar() * 0.16})` : `rgba(64,98,150,${0.08 + azar() * 0.16})`;
      const [x, y, w] = [azar() * 256, azar() * 256, 12 + azar() * 46];
      for (const dx of [0, -256]) {
        ctx.beginPath();
        ctx.ellipse(x + dx + w / 2, y, w / 2, 1 + azar() * 1.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  const g = plano(-1000, 1000, ORILLA_SUR - 2, 1000, AGUA_SIDNEY);
  const p = g.attributes.position!;
  const uv = g.attributes.uv!;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 60, p.getZ(i) / 60);
  return { malla: new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: mapa, roughness: 0.55, metalness: 0.1 })), mapa };
}

/** Todas las vistas, en el marco de Sídney. `actualizar(t)`: los ferris van y vienen y el agua se mueve. */
export function crearVistasSidney(): { grupo: THREE.Group; actualizar(t: number): void } {
  const grupo = new THREE.Group();
  grupo.name = 'vistas-sidney';
  const fijo = fundir([...crearPuente(), ...crearTierra(), ...crearArboleda(), ...crearCasitas(), ...crearRascacielos(), ...crearFuerteYFaro(), ...crearVeleros()]);
  (fijo.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; // las velas, finas, se ven por los dos lados
  const agua = crearAgua();
  const modelo = crearFerri();
  const ferris = new THREE.InstancedMesh(modelo.geometry, modelo.material, RUTAS.length);
  ferris.frustumCulled = false;
  grupo.add(fijo, agua.malla, crearReflejo(), ferris);
  const m = new THREE.Matrix4();
  return {
    grupo,
    actualizar(t) {
      agua.mapa.offset.set((t * 0.006) % 1, (t * 0.011) % 1);
      RUTAS.forEach((r, i) => {
        const f = (t / r.tarda + r.fase) % 2;
        const ida = f < 1;
        const q = THREE.MathUtils.smoothstep(ida ? f : 2 - f, 0.03, 0.97);
        const [dx, dz] = [r.b[0] - r.a[0], r.b[1] - r.a[1]];
        m.makeRotationY(-Math.atan2(dz, dx) + (ida ? 0 : Math.PI)).setPosition(r.a[0] + dx * q, AGUA_SIDNEY + Math.sin(t * 0.9 + i) * 0.12, r.a[1] + dz * q);
        ferris.setMatrixAt(i, m);
      });
      ferris.instanceMatrix.needsUpdate = true;
    },
  };
}
