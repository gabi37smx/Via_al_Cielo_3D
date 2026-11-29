/*
 * Las VISTAS DE VALENCIA desde lo alto del Palau (decisión 064; Gabi: «deja
 * Madrid y Valencia como París, con las vistas desde arriba, que se vean más
 * monumentos y cosas de la ciudad»). Solo se ven: no se pisan ni chocan
 * (todo queda fuera de lo que se juega). Por código, de diseño propio e
 * inspirado en los sitios de verdad, más cerca que en la realidad (la cámara
 * ve hasta 1 km).
 *
 * - El JARDÍN DEL TURIA: el viejo cauce del río, verde, sigue desde el Palau
 *   hacia el centro (+x) entre sus muros, con el paseo, los árboles y sus
 *   puentes: el de la Exposición (con su arco blanco) y el de las Flores.
 * - El CENTRO HISTÓRICO, al sur del cauce: las TORRES DE SERRANOS, la
 *   CATEDRAL con el MICALET, la cúpula de azulejos azules de la Virgen y el
 *   MERCADO CENTRAL.
 * - Hacia el mar (−x), en la Ciudad de las Artes: el ÀGORA, el OCEANOGRÀFIC
 *   y el puente de L'ASSUT DE L'OR con su pilono altísimo; y en la costa, la
 *   PLAYA, el PUERTO con sus grúas, el VELES E VENTS y barcos.
 * - El suelo de la ciudad hasta el horizonte (lo verde es solo el jardín).
 *
 * Marco de Valencia: y = 0 el suelo (660 m), +x hacia el Palau y el centro.
 */
import * as THREE from 'three';
import { crearAzar, entre } from '../reglas/azar.ts';
import { arboles, barra, caja, cupula, encimaDe, juntar, mate, plano } from './formas.ts';
import { crearTexturaRoca, materialRoca } from './texturas.ts';

/** Lo verde de la Ciudad de las Artes (el resto de la ciudad es calle). */
export const JARDIN_VALENCIA = { x0: -560, x1: 520, z0: -320, z1: 210 } as const;
/** El cauce del Turia, desde el jardín hacia el centro: entre x0 y x1, `medio` m a cada lado. */
export const TURIA = { x0: 520, x1: 1300, medio: 85 } as const;
/** Donde empieza el mar (x). */
export const COSTA_VALENCIA = -560;
/** Hasta dónde llega el suelo de la ciudad (m). */
const HORIZONTE = 1400;

/** Dónde está cada cosa (marco de Valencia). */
export const MONUMENTOS_VALENCIA = {
  agora: { x: -450, z: 105 },
  oceanografic: { x: -460, z: -110 },
  assut: { x: -505, z: 0 },
  velesEVents: { x: -610, z: -170 },
  puerto: { x: -630, z: -320 },
  serranos: { x: 900, z: -115 },
  micalet: { x: 790, z: -330 },
  mercado: { x: 660, z: -440 },
} as const;

/** Hasta dónde hay bloques alrededor de lo alto de la subida (m): la cámara ve 1 km y, más allá, se verían cortados. */
export const ALCANCE_VISTAS = 880;

/** Lo que mide la zona de cada monumento (para que no caigan bloques encima). */
const RADIO_MONUMENTO = 55;

/** ¿Hay algo de las vistas en (x, z)? (para no poner ahí bloques de pisos) */
export function ocupadoPorVistasValencia(x: number, z: number): boolean {
  if (x < COSTA_VALENCIA + 20) return true;
  // Más lejos de lo que ve la cámara desde el Palau, nada: se vería cortado (la cámara ve 1 km).
  if (Math.hypot(x - 214, z) > ALCANCE_VISTAS) return true;
  if (x > TURIA.x0 - 40 && x < TURIA.x1 + 40 && Math.abs(z) < TURIA.medio + 15) return true;
  return Object.values(MONUMENTOS_VALENCIA).some((m) => Math.hypot(x - m.x, z - m.z) < RADIO_MONUMENTO);
}

/** El suelo: el césped del Turia y la calle de la ciudad alrededor del jardín, hasta el horizonte (sin pisarse). */
function crearSueloCiudad(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'suelo-ciudad-valencia';
  const J = JARDIN_VALENCIA;
  const T = TURIA;
  const H = HORIZONTE;
  const x0 = COSTA_VALENCIA;
  const calle = new THREE.Mesh(
    juntar([
      plano(x0, H, -H, J.z0, 0),
      plano(x0, H, J.z1, H, 0),
      plano(J.x1, H, J.z0, -T.medio, 0),
      plano(J.x1, H, T.medio, J.z1, 0),
      plano(T.x1, H, -T.medio, T.medio, 0),
    ]),
    mate(0xcfc5b2, { roughness: 0.95 }),
  );
  calle.receiveShadow = true;
  // El césped del cauce, igual que el del jardín.
  const textura = crearTexturaRoca({ oscuro: '#5d8f3f', claro: '#94c062', semilla: 31, relieve: 1 });
  const largo = T.x1 - T.x0;
  const cesped = new THREE.Mesh(plano(T.x0, T.x1, -T.medio, T.medio, 0), materialRoca(textura, largo / 3.6, (2 * T.medio) / 3.6));
  // La playa, sobre el mar, a lo largo de la costa (menos donde está el puerto).
  const arena = new THREE.Mesh(
    juntar([plano(x0 - 40, x0, -H, -430, 0.02), plano(x0 - 40, x0, -120, H, 0.02)]),
    encimaDe(mate(0xecd9a8, { roughness: 1 }), 1),
  );
  grupo.add(calle, cesped, arena);
  return grupo;
}

/** El cauce del Turia: el paseo, los muros, los árboles y los puentes (el de la Exposición, con su arco, y el de las Flores). */
function crearTuria(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'turia';
  const T = TURIA;
  const azar = crearAzar(6401);
  const paseo = new THREE.Mesh(
    juntar([plano(T.x0, T.x1, -4, 4, 0.02), ...[700, 1000].map((x) => new THREE.CircleGeometry(18, 20).rotateX(-Math.PI / 2).translate(x, 0.02, 0))]),
    encimaDe(mate(0xe9dcc0, { roughness: 1 }), 1),
  );
  const piedra: THREE.BufferGeometry[] = [];
  // Los muros del cauce (con la calle arriba, a ras: solo se ve el pretil).
  for (const s of [-1, 1]) piedra.push(caja(T.x0, T.x1, 0, 2.4, s * T.medio - 1, s * T.medio + 1));
  // Los puentes: el tablero, sus arcos de piedra y los pretiles.
  const flores: THREE.BufferGeometry[] = [];
  const blanco: THREE.BufferGeometry[] = [];
  for (const x of [600, 720, 860, 1000, 1150]) {
    piedra.push(caja(x - 9, x + 9, 3.6, 5, -T.medio - 6, T.medio + 6));
    for (const lado of [-1, 1]) piedra.push(caja(x + lado * 8.6 - 0.4, x + lado * 8.6 + 0.4, 5, 6.2, -T.medio - 6, T.medio + 6));
    for (const k of [-2, -1, 0, 1, 2]) piedra.push(new THREE.TorusGeometry(14, 1.6, 5, 12, Math.PI).rotateY(Math.PI / 2).scale(1, 0.3, 1).translate(x, 0, k * 32));
    if (x === 720) {
      // El de la Exposición: un arco blanco, inclinado, por encima del tablero.
      blanco.push(new THREE.TorusGeometry(T.medio + 4, 1, 6, 28, Math.PI).rotateY(Math.PI / 2).rotateZ(-0.35).scale(1, 0.32, 1).translate(x - 6, 5, 0));
    }
    // El de las Flores: macetas de colores a lo largo de los dos pretiles.
    if (x === 860) for (const lado of [-1, 1]) flores.push(caja(x + lado * 7.4 - 0.9, x + lado * 7.4 + 0.9, 5, 6.4, -T.medio - 5, T.medio + 5));
  }
  // Los árboles del jardín: dos bosquecillos a los lados del paseo.
  const sitios: [number, number][] = [];
  for (let i = 0; i < 260; i++) {
    const x = entre(azar, T.x0 + 8, T.x1 - 8);
    const z = (azar() < 0.5 ? -1 : 1) * entre(azar, 12, T.medio - 8);
    if ([600, 720, 860, 1000, 1150].some((p) => Math.abs(x - p) < 14)) continue;
    sitios.push([x, z]);
  }
  grupo.add(
    paseo,
    new THREE.Mesh(juntar(piedra), mate(0xd9c9a8)),
    new THREE.Mesh(juntar(blanco), mate(0xf6f6f2, { roughness: 0.4 })),
    new THREE.Mesh(juntar(flores), mate(0xe0457e, { roughness: 0.9 })),
    ...arboles(sitios, 0x4f8a36, 3.4),
  );
  return grupo;
}

/** El centro histórico: las Torres de Serranos, la catedral con el Micalet, la Virgen (cúpula azul) y el Mercado Central. */
function crearCentro(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'centro-valencia';
  const piedra: THREE.BufferGeometry[] = [];
  const azulejo: THREE.BufferGeometry[] = [];
  const teja: THREE.BufferGeometry[] = [];

  // Las Torres de Serranos: dos torres con almenas y la puerta entre ellas, mirando al cauce.
  const s = MONUMENTOS_VALENCIA.serranos;
  for (const lado of [-1, 1]) {
    const cx = s.x + lado * 15;
    piedra.push(caja(cx - 8, cx + 8, 0, 34, s.z - 8, s.z + 8));
    for (let k = -3; k <= 3; k += 2) {
      piedra.push(caja(cx + k * 2 - 0.8, cx + k * 2 + 0.8, 34, 36.5, s.z - 8, s.z - 6.6));
      piedra.push(caja(cx + k * 2 - 0.8, cx + k * 2 + 0.8, 34, 36.5, s.z + 6.6, s.z + 8));
    }
  }
  piedra.push(caja(s.x - 7, s.x + 7, 0, 27, s.z - 6, s.z + 6));
  piedra.push(caja(s.x - 30, s.x + 30, 0, 9, s.z - 4, s.z + 4)); // la muralla que queda

  // La catedral (la nave y el cimborrio de ocho lados) y el Micalet (la torre de las campanas).
  const m = MONUMENTOS_VALENCIA.micalet;
  piedra.push(caja(m.x - 70, m.x - 12, 0, 22, m.z - 14, m.z + 14));
  piedra.push(caja(m.x - 52, m.x - 34, 0, 26, m.z - 26, m.z + 26)); // el crucero
  piedra.push(new THREE.CylinderGeometry(9, 9, 14, 8).translate(m.x - 43, 33, m.z));
  teja.push(new THREE.ConeGeometry(10, 7, 8).translate(m.x - 43, 43.5, m.z));
  piedra.push(new THREE.CylinderGeometry(7, 7.5, 56, 8).translate(m.x, 28, m.z));
  piedra.push(new THREE.CylinderGeometry(6, 6.6, 8, 8).translate(m.x, 60, m.z));
  piedra.push(new THREE.CylinderGeometry(1.6, 2, 5, 8).translate(m.x, 66.5, m.z));
  // La Basílica de la Virgen, al lado, con su cúpula de azulejos azules.
  piedra.push(new THREE.CylinderGeometry(11, 11, 22, 12).translate(m.x - 30, 11, m.z + 48));
  azulejo.push(cupula(m.x - 30, 22, m.z + 48, 11, 13));
  // Otras dos cúpulas azules por el barrio (como las de las iglesias de Valencia).
  for (const [dx, dz] of [[-120, 20], [60, -90]] as const) {
    piedra.push(new THREE.CylinderGeometry(7, 7, 18, 10).translate(m.x + dx, 9, m.z + dz));
    azulejo.push(cupula(m.x + dx, 18, m.z + dz, 7, 9));
  }

  // El Mercado Central: la nave larga, de ladrillo y piedra, con su cúpula de azulejos y dos más pequeñas.
  const mc = MONUMENTOS_VALENCIA.mercado;
  piedra.push(caja(mc.x - 48, mc.x + 48, 0, 16, mc.z - 24, mc.z + 24));
  teja.push(new THREE.CylinderGeometry(1, 1, 96, 4, 1).rotateZ(Math.PI / 2).scale(1, 9, 26).translate(mc.x, 16, mc.z));
  piedra.push(new THREE.CylinderGeometry(10, 10, 10, 12).translate(mc.x, 21, mc.z));
  azulejo.push(cupula(mc.x, 26, mc.z, 10, 12));
  for (const d of [-32, 32]) azulejo.push(cupula(mc.x + d, 16, mc.z, 6, 7));

  grupo.add(
    new THREE.Mesh(juntar(piedra), mate(0xd8c39a)),
    new THREE.Mesh(juntar(azulejo), mate(0x2f6cc0, { roughness: 0.35, metalness: 0.2 })),
    new THREE.Mesh(juntar(teja), mate(0xb05a3a)),
  );
  return grupo;
}

/** Hacia el mar: el Àgora, el Oceanogràfic, el puente de l'Assut de l'Or, el puerto con sus grúas, el Veles e Vents y los barcos. */
function crearHaciaElMar(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'hacia-el-mar';
  const blanco: THREE.BufferGeometry[] = [];

  // El Àgora: una concha alta y estrecha.
  const ag = MONUMENTOS_VALENCIA.agora;
  const agora = new THREE.Mesh(cupula(0, 0, 0, 1, 1, 24).scale(22, 70, 42).translate(ag.x, 0, ag.z), mate(0xf2f6fa, { roughness: 0.35, metalness: 0.1, emissive: 0x1c2228 }));

  // El Oceanogràfic: el restaurante (un embudo blanco abierto como un nenúfar), dos cúpulas y los estanques.
  const oc = MONUMENTOS_VALENCIA.oceanografic;
  const nenufar = new THREE.Mesh(new THREE.CylinderGeometry(24, 6, 11, 8, 1, true).translate(oc.x, 5.5, oc.z), mate(0xf8f8f4, { roughness: 0.4, side: THREE.DoubleSide }));
  blanco.push(cupula(oc.x + 40, 0, oc.z - 25, 12, 9), cupula(oc.x - 35, 0, oc.z + 30, 10, 8));
  blanco.push(new THREE.CylinderGeometry(1, 2, 34, 6).translate(oc.x + 10, 17, oc.z + 40));
  const estanques = new THREE.Mesh(
    juntar([plano(oc.x - 60, oc.x - 20, oc.z - 40, oc.z - 10, 0.03), plano(oc.x + 20, oc.x + 70, oc.z + 10, oc.z + 45, 0.03), new THREE.CircleGeometry(30, 20).rotateX(-Math.PI / 2).translate(oc.x, 0.02, oc.z)]),
    encimaDe(mate(0x3a9ac8, { roughness: 0.1, metalness: 0.3 }), 2),
  );

  // El puente de l'Assut de l'Or: el tablero blanco y su pilono curvado, altísimo, con los tirantes.
  const as = MONUMENTOS_VALENCIA.assut;
  blanco.push(caja(as.x - 7, as.x + 7, 6, 7.6, -120, 120));
  const pie: [number, number, number] = [as.x, 7, -112];
  const punta: [number, number, number] = [as.x, 100, -142];
  blanco.push(barra(pie, [as.x, 55, -122], 2.6), barra([as.x, 55, -122], punta, 1.8));
  const cables: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 13; k++) {
    const f = 0.35 + (k / 12) * 0.62;
    const enPilono: [number, number, number] = [as.x, pie[1] + (punta[1] - pie[1]) * f, pie[2] + (punta[2] - pie[2]) * f];
    cables.push(barra(enPilono, [as.x, 7.6, -100 + k * 17], 0.18));
  }

  // El puerto: el muelle, tres grúas rojas y blancas, contenedores y, al lado, el Veles e Vents (losas blancas apiladas).
  const p = MONUMENTOS_VALENCIA.puerto;
  const muelle = caja(COSTA_VALENCIA - 200, COSTA_VALENCIA + 2, -1.2, 0, -430, -120);
  const rojo: THREE.BufferGeometry[] = [];
  for (const dz of [-60, 0, 60]) {
    const x = COSTA_VALENCIA - 160;
    const z = p.z + dz;
    for (const [a, b] of [[-6, -6], [-6, 6], [6, -6], [6, 6]] as const) rojo.push(barra([x + a, 0, z + b], [x + a * 0.5, 40, z + b * 0.5], 0.6));
    rojo.push(caja(x - 4, x + 4, 40, 46, z - 4, z + 4));
    rojo.push(caja(x - 52, x + 24, 44, 46.5, z - 1.5, z + 1.5));
  }
  const colores = [0xc0392b, 0x2e6da4, 0x3f8f4a, 0xd9a23a];
  const contenedores: THREE.BufferGeometry[][] = colores.map(() => []);
  const azar = crearAzar(6402);
  for (let i = 0; i < 70; i++) {
    const x = COSTA_VALENCIA - 110 + Math.floor(i / 14) * 14;
    const z = p.z - 70 + (i % 14) * 10;
    const pisos = 1 + Math.floor(azar() * 3);
    for (let k = 0; k < pisos; k++) contenedores[Math.floor(azar() * colores.length)]!.push(caja(x - 6, x + 6, k * 2.6, k * 2.6 + 2.5, z - 1.2, z + 1.2));
  }
  const v = MONUMENTOS_VALENCIA.velesEVents;
  for (let k = 0; k < 4; k++) {
    const d = k % 2 ? 4 : -2;
    blanco.push(caja(v.x - 22 + d, v.x + 22 + d, 3 + k * 6, 4.6 + k * 6, v.z - 16, v.z + 16));
  }
  const cristal = new THREE.Mesh(caja(v.x - 16, v.x + 16, 0, 22, v.z - 12, v.z + 12), mate(0x2c3e4c, { roughness: 0.2, metalness: 0.5 }));

  // Los barcos: un carguero con contenedores y un ferry blanco.
  const casco: THREE.BufferGeometry[] = [caja(-700, -680, -1.5, 5, 120, 210), caja(-690, -660, -1.5, 4, -80, -20)];
  blanco.push(caja(-697, -683, 5, 14, 196, 208), caja(-688, -662, 4, 12, -70, -28));
  for (let k = 0; k < 6; k++) contenedores[k % colores.length]!.push(caja(-698, -682, 5, 9, 125 + k * 11, 134 + k * 11));

  // Árboles y palmeras en el césped entre el jardín y la playa.
  const azarArboles = crearAzar(6405);
  const sitios: [number, number][] = [];
  for (let i = 0; i < 160; i++) {
    const x = entre(azarArboles, COSTA_VALENCIA + 10, -390);
    const z = entre(azarArboles, -300, 195);
    if (Object.values(MONUMENTOS_VALENCIA).some((m) => Math.hypot(x - m.x, z - m.z) < 45) || Math.abs(x - as.x) < 14 || Math.abs(z) < 14) continue;
    sitios.push([x, z]);
  }
  grupo.add(
    ...arboles(sitios, 0x4f8a36, 3),
    agora,
    nenufar,
    estanques,
    new THREE.Mesh(juntar(blanco), mate(0xf8f8f4, { roughness: 0.45 })),
    new THREE.Mesh(juntar(cables), mate(0xe6e6e6)),
    new THREE.Mesh(muelle, mate(0xa9a59c)),
    new THREE.Mesh(juntar(rojo), mate(0xc8402c, { roughness: 0.6 })),
    ...contenedores.map((c, i) => new THREE.Mesh(juntar(c), mate(colores[i]!))),
    cristal,
    new THREE.Mesh(juntar(casco), mate(0x2b3440)),
  );
  return grupo;
}

/** Todo lo que se ve de Valencia alrededor del jardín (lejos de lo que se juega). */
export function crearVistasValencia(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'vistas-valencia';
  grupo.add(crearSueloCiudad(), crearTuria(), crearCentro(), crearHaciaElMar());
  return grupo;
}
