/*
 * Las VISTAS DE MOSCÚ (decisión 146). Solo se ven: no se pisan ni chocan. Por
 * código, de diseño propio e inspirado en la ciudad de verdad, más cerca y
 * más apretado de lo que está:
 *
 * - Detrás de la catedral (al sur, +z), el RÍO MOSCOVA, entre sus muros de
 *   granito, con placas de hielo que bajan despacio, y el puente que lo cruza.
 * - Detrás de la muralla (al oeste, +x), el KREMLIN por dentro: el campanario
 *   de Iván el Grande, las catedrales de cúpulas de oro, el Gran Palacio y el
 *   Senado con su cúpula verde y la bandera; y la muralla del lado del río.
 * - Río abajo, la catedral de CRISTO SALVADOR, blanca, con su gran cúpula de oro.
 * - Alrededor, la CIUDAD nevada: manzanas de casas de colores claros con los
 *   tejados blancos y el parque de Zariadie, junto al río.
 * - Más lejos: la UNIVERSIDAD (el rascacielos escalonado con su aguja y su
 *   estrella), el edificio del muelle Kotélnicheskaya, los rascacielos de
 *   cristal de MOSCÚ-CITY y la torre de OSTÁNKINO, con su luz roja.
 * - El SOL de la tarde de invierno, bajo y pálido, por el suroeste.
 *
 * Marco de Rusia: y = 0 el suelo (2460 m), el origen en el pie de la torre.
 */
import * as THREE from 'three';
import { crearAzar, entre } from '../reglas/azar.ts';
import { barra, caja, cupula, juntar, lienzo, mate, plano } from './formas.ts';

/** Lo que pinta el suelo de la plaza (mundo/rusia.ts): las vistas, alrededor y sin pisarlo. */
export const PLAZA_DIBUJADA = { x0: -76, x1: 52, z0: -262, z1: 86 } as const;
/** El río: de qué z a qué z va (entre sus muros) y lo hondo que está el agua (m). */
const RIO = { z0: 90, z1: 150, agua: -3.4 } as const;
/** El Kremlin por dentro: lo que no lleva manzanas de casas. */
const KREMLIN = { x0: 46, x1: 380, z0: -330, z1: 86 } as const;
/** Hasta dónde llega el suelo (m). */
const LEJOS = 980;

/** Hacia dónde está el sol de la tarde (al suroeste, bajo). */
const PONIENTE = new THREE.Vector3(0.72, 0.13, 0.68).normalize();

const NIEVE = 0xeef2f7;

/** El sol de la tarde de invierno: un disco pálido y algo dorado con su halo, bajo, al suroeste. Va con el cielo. */
export function crearSolInvierno(): THREE.Group {
  const grupo = new THREE.Group();
  const halo = lienzo(
    256,
    256,
    (ctx) => {
      const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, 'rgba(255,250,236,1)');
      g.addColorStop(0.1, 'rgba(255,238,200,1)');
      g.addColorStop(0.14, 'rgba(255,220,170,0.5)');
      g.addColorStop(0.5, 'rgba(255,214,180,0.14)');
      g.addColorStop(1, 'rgba(255,220,200,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    },
    false,
  );
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  sol.position.copy(PONIENTE).multiplyScalar(770);
  sol.lookAt(0, 0, 0);
  sol.renderOrder = -1;
  sol.frustumCulled = false;
  grupo.add(sol);
  return grupo;
}

/** El suelo nevado de alrededor (sin pisar la plaza ni el río), el agua y los muros del río. */
function crearSueloYRio(): THREE.Object3D[] {
  const P = PLAZA_DIBUJADA;
  const nieve = [
    plano(-LEJOS, LEJOS, -LEJOS, P.z0, 0),
    plano(-LEJOS, P.x0, P.z0, RIO.z0, 0),
    plano(P.x1, LEJOS, P.z0, RIO.z0, 0),
    plano(P.x0, P.x1, P.z1, RIO.z0, 0),
    plano(-LEJOS, LEJOS, RIO.z1, LEJOS, 0),
  ];
  const suelo = new THREE.Mesh(juntar(nieve), mate(NIEVE, { roughness: 0.95 }));
  suelo.receiveShadow = true;
  const agua = new THREE.Mesh(plano(-LEJOS, LEJOS, RIO.z0, RIO.z1, RIO.agua), mate(0x4e5e6e, { roughness: 0.25, metalness: 0.2 }));
  const muros = [caja(-LEJOS, LEJOS, RIO.agua - 0.5, 0, RIO.z0 - 0.6, RIO.z0), caja(-LEJOS, LEJOS, RIO.agua - 0.5, 0, RIO.z1, RIO.z1 + 0.6)];
  // El puente: el tablero, sus barandillas y los pilares con sus arcos.
  const puente = [caja(-44, -16, -0.9, 0.3, RIO.z0 - 1, RIO.z1 + 1), caja(-44, -43.4, 0.3, 1.3, RIO.z0 - 1, RIO.z1 + 1), caja(-16.6, -16, 0.3, 1.3, RIO.z0 - 1, RIO.z1 + 1)];
  for (const z of [105, 120, 135]) puente.push(caja(-43, -17, RIO.agua - 0.5, -0.9, z - 1.5, z + 1.5));
  return [suelo, agua, malla(0x7a6e6a, ...muros), malla(0x8a8a90, ...puente)];
}

const malla = (color: number, ...piezas: THREE.BufferGeometry[]) => new THREE.Mesh(juntar(piezas), mate(color));

/** Una cúpula de cebolla sencilla (para las de lejos): el tambor y el bulbo, apoyados en `y`. */
function cebolla(x: number, y: number, z: number, r: number): THREE.BufferGeometry[] {
  const perfil = [
    [0.8, 0],
    [1, 0.4],
    [0.9, 0.95],
    [0.5, 1.5],
    [0.12, 2],
    [0, 2.3],
  ].map(([a, b]) => new THREE.Vector2(a! * r, b! * r));
  return [new THREE.LatheGeometry(perfil, 10).translate(x, y, z)];
}

/** El Kremlin por dentro: la muralla del río y sus torres, el campanario de Iván el Grande, las catedrales, el Gran Palacio y el Senado. */
function crearKremlin(): { mallas: THREE.Object3D[]; bandera: THREE.Mesh } {
  const rojo: THREE.BufferGeometry[] = [];
  const verde: THREE.BufferGeometry[] = [];
  const blanco: THREE.BufferGeometry[] = [];
  const crema: THREE.BufferGeometry[] = [];
  const oro: THREE.BufferGeometry[] = [];
  const amarillo: THREE.BufferGeometry[] = [];
  // La muralla del lado del río, con sus torres de chapitel verde.
  rojo.push(caja(KREMLIN.x0, KREMLIN.x1, 0, 9, KREMLIN.z1 - 6, KREMLIN.z1 - 3));
  for (let x = KREMLIN.x0 + 1; x < KREMLIN.x1; x += 2) rojo.push(caja(x, x + 1.1, 9, 10.6, KREMLIN.z1 - 5.8, KREMLIN.z1 - 4.8));
  for (const [x, alto] of [[110, 22], [190, 26], [270, 22], [KREMLIN.x1, 30]] as const) {
    rojo.push(caja(x - 4, x + 4, 0, alto, KREMLIN.z1 - 8, KREMLIN.z1 - 1));
    verde.push(new THREE.ConeGeometry(4.2, alto * 0.7, 4).rotateY(Math.PI / 4).translate(x, alto + alto * 0.35, KREMLIN.z1 - 4.5));
  }
  // La muralla del oeste (la que da al jardín de Alejandro), de la esquina del río hacia el norte.
  rojo.push(caja(KREMLIN.x1 - 3, KREMLIN.x1, 0, 9, KREMLIN.z0, KREMLIN.z1 - 3));
  // El campanario de Iván el Grande: blanco, de tres cuerpos octogonales, con su cúpula de oro.
  const [ix, iz] = [140, -10];
  blanco.push(new THREE.CylinderGeometry(7, 7.5, 30, 8).translate(ix, 15, iz), new THREE.CylinderGeometry(5.6, 6.4, 20, 8).translate(ix, 40, iz), new THREE.CylinderGeometry(4.4, 5, 16, 8).translate(ix, 58, iz));
  oro.push(...cebolla(ix, 66, iz, 4.4));
  // Las catedrales: cubos blancos con sus cinco cúpulas de oro.
  for (const [cx, cz, m, alto] of [[185, -30, 13, 22], [125, 35, 11, 20], [205, 20, 9, 16]] as const) {
    blanco.push(caja(cx - m, cx + m, 0, alto, cz - m, cz + m));
    oro.push(...cebolla(cx, alto, cz, m * 0.38));
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) oro.push(...cebolla(cx + dx * m * 0.55, alto, cz + dz * m * 0.55, m * 0.24));
  }
  // El Gran Palacio, crema, largo, junto al río, con su tejado verde y la cupulita del medio.
  crema.push(caja(230, 340, 0, 26, 30, 70));
  verde.push(caja(232, 338, 26, 29, 32, 68), cupula(285, 29, 50, 8, 7));
  // El Senado: amarillo, en triángulo, con su cúpula verde y la bandera.
  for (const [a, b] of [[[90, -180], [190, -180]], [[90, -180], [140, -110]], [[190, -180], [140, -110]]] as const) {
    const [x0, z0] = a;
    const [x1, z1] = b;
    const largo = Math.hypot(x1 - x0, z1 - z0);
    amarillo.push(new THREE.BoxGeometry(largo, 22, 14).rotateY(-Math.atan2(z1 - z0, x1 - x0)).translate((x0 + x1) / 2, 11, (z0 + z1) / 2));
  }
  verde.push(cupula(140, 22, -140, 13, 12));
  const mastil = barra([140, 34, -140], [140, 48, -140], 0.25);
  const tela = lienzo(
    96,
    64,
    (ctx) => {
      for (const [i, c] of ['#ffffff', '#1c3c9c', '#d0202c'].entries()) {
        ctx.fillStyle = c;
        ctx.fillRect(0, (i * 64) / 3, 96, 64 / 3 + 1);
      }
    },
    false,
  );
  const bandera = new THREE.Mesh(new THREE.PlaneGeometry(9, 6, 8, 1).translate(4.5, 0, 0), new THREE.MeshStandardMaterial({ map: tela, side: THREE.DoubleSide, roughness: 0.9 }));
  bandera.position.set(140, 45, -140);
  const nieve = [caja(KREMLIN.x0, KREMLIN.x1, 9, 9.12, KREMLIN.z1 - 6, KREMLIN.z1 - 3), caja(230, 340, 26, 26.1, 30, 70)];
  return {
    mallas: [
      malla(0xa63a2c, ...rojo),
      malla(0x2f6a4a, ...verde),
      malla(0xf0ece2, ...blanco),
      malla(0xf0e2c0, ...crema),
      new THREE.Mesh(juntar(oro), mate(0xe8b440, { metalness: 0.6, roughness: 0.3 })),
      malla(0xe8c86a, ...amarillo),
      malla(0x3a3a40, mastil),
      malla(NIEVE, ...nieve),
    ],
    bandera,
  };
}

/** La ciudad: manzanas de casas de colores claros con el tejado nevado (en copias), lejos de la plaza, del río y del Kremlin. */
function crearCiudad(): THREE.InstancedMesh[] {
  const azar = crearAzar(1631);
  const colores = [0xf2e2b8, 0xf0d0c0, 0xe8e4d8, 0xd8dce4, 0xf4ecd8, 0xe4c8a8, 0xc8d8c8];
  const sitios: { x: number; z: number; ancho: number; fondo: number; alto: number; color: number }[] = [];
  const libre = (x: number, z: number, m: number) => {
    const P = PLAZA_DIBUJADA;
    if (x > P.x0 - 30 - m && x < P.x1 + m && z > P.z0 - 30 - m && z < P.z1 + m) return false;
    if (z > RIO.z0 - 12 - m && z < RIO.z1 + 12 + m) return false;
    if (x > KREMLIN.x0 - m && x < KREMLIN.x1 + 12 + m && z > KREMLIN.z0 - m && z < KREMLIN.z1 + m) return false;
    // El parque de Zariadie (junto al río, al este de la catedral) y la catedral de Cristo Salvador.
    if (x > -260 && x < P.x0 && z > -40 && z < RIO.z0) return false;
    if (Math.hypot(x - 450, z - 50) < 60 + m) return false;
    return true;
  };
  for (let i = 0; i < 3000 && sitios.length < 520; i++) {
    const r = entre(azar, 90, 820);
    const a = azar() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const ancho = entre(azar, 18, 40);
    const fondo = entre(azar, 14, 34);
    if (!libre(x, z, Math.max(ancho, fondo) / 2)) continue;
    sitios.push({ x, z, ancho, fondo, alto: entre(azar, 12, r > 400 ? 42 : 28), color: colores[Math.floor(azar() * colores.length)]! });
  }
  const casas = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mate(0xffffff), sitios.length);
  const tejados = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mate(NIEVE, { roughness: 0.95 }), sitios.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const e = new THREE.Vector3();
  const c = new THREE.Color();
  sitios.forEach((s, i) => {
    q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, Math.round(azar()) * 0.1);
    casas.setMatrixAt(i, m.compose(p.set(s.x, 0, s.z), q, e.set(s.ancho, s.alto, s.fondo)));
    casas.setColorAt(i, c.setHex(s.color));
    tejados.setMatrixAt(i, m.compose(p.set(s.x, s.alto, s.z), q, e.set(s.ancho + 0.4, 0.6, s.fondo + 0.4)));
  });
  return [casas, tejados];
}

/** Lo de más lejos: la Universidad, el edificio del muelle, Cristo Salvador, Moscú-City y Ostánkino (con su luz roja). */
function crearLejos(): { mallas: THREE.Object3D[]; luz: THREE.Mesh } {
  const crema: THREE.BufferGeometry[] = [];
  const oro: THREE.BufferGeometry[] = [];
  const cristal: THREE.BufferGeometry[] = [];
  const gris: THREE.BufferGeometry[] = [];
  const blanco: THREE.BufferGeometry[] = [];
  /** Un rascacielos «estalinista»: cuerpos escalonados, la torre del medio, la aguja dorada y la estrella; con sus alas. */
  const estalinista = (x: number, z: number, escala: number, alas: number) => {
    const k = escala;
    crema.push(caja(x - 18 * k, x + 18 * k, 0, 70 * k, z - 18 * k, z + 18 * k), caja(x - 13 * k, x + 13 * k, 70 * k, 105 * k, z - 13 * k, z + 13 * k), caja(x - 9 * k, x + 9 * k, 105 * k, 130 * k, z - 9 * k, z + 9 * k));
    crema.push(new THREE.CylinderGeometry(5 * k, 7 * k, 22 * k, 8).translate(x, 141 * k, z));
    oro.push(new THREE.ConeGeometry(4 * k, 50 * k, 8).translate(x, 177 * k, z), new THREE.OctahedronGeometry(3 * k, 0).translate(x, 205 * k, z));
    for (const s of [-1, 1]) {
      crema.push(caja(x + s * 18 * k, x + s * (18 + alas) * k, 0, 45 * k, z - 12 * k, z + 12 * k));
      crema.push(caja(x + s * (8 + alas) * k, x + s * (18 + alas) * k, 45 * k, 70 * k, z - 7 * k, z + 7 * k));
      oro.push(new THREE.ConeGeometry(2 * k, 16 * k, 6).translate(x + s * (13 + alas) * k, 78 * k, z));
    }
  };
  // La Universidad, al suroeste (por donde se pone el sol); el edificio del muelle, río abajo, al este.
  estalinista(520, 620, 1.05, 50);
  estalinista(-520, 250, 0.8, 26);
  // Cristo Salvador, río arriba: el cubo blanco y la gran cúpula de oro con sus cuatro pequeñas.
  blanco.push(caja(425, 475, 0, 36, 25, 75), new THREE.CylinderGeometry(15, 15, 14, 16).translate(450, 43, 50));
  oro.push(...cebolla(450, 50, 50, 15));
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) oro.push(...cebolla(450 + dx * 20, 36, 50 + dz * 20, 5));
  // Moscú-City: un racimo de torres de cristal, al oeste.
  const azar = crearAzar(1632);
  for (let i = 0; i < 9; i++) {
    const [x, z] = [860 + entre(azar, -50, 50), -140 + entre(azar, -50, 50)];
    const alto = entre(azar, 120, 300);
    const r = entre(azar, 10, 18);
    cristal.push(i % 3 ? new THREE.BoxGeometry(r * 2, alto, r * 2).rotateY(azar()).translate(x, alto / 2, z) : new THREE.CylinderGeometry(r * 0.7, r, alto, 8).translate(x, alto / 2, z));
  }
  // Ostánkino, al norte: la torre de hormigón, fina, con su «platillo» y la antena.
  const [ox, oz] = [-160, -880];
  gris.push(new THREE.CylinderGeometry(4, 22, 90, 10).translate(ox, 45, oz), new THREE.CylinderGeometry(2.6, 4, 200, 10).translate(ox, 190, oz), new THREE.CylinderGeometry(12, 12, 10, 14).translate(ox, 250, oz), new THREE.CylinderGeometry(0.8, 2, 110, 6).translate(ox, 345, oz));
  const luz = new THREE.Mesh(new THREE.SphereGeometry(2.4, 8, 6).translate(ox, 401, oz), new THREE.MeshBasicMaterial({ color: 0xff2a2a, fog: false }));
  return {
    mallas: [
      malla(0xe6d8bc, ...crema),
      new THREE.Mesh(juntar(oro), mate(0xe8b440, { metalness: 0.6, roughness: 0.3 })),
      new THREE.Mesh(juntar(cristal), mate(0x7a98b8, { metalness: 0.6, roughness: 0.2 })),
      malla(0xc8c8cc, ...gris),
      malla(0xf0ece4, ...blanco),
    ],
    luz,
  };
}

/** Todas las vistas, en el marco de Rusia. `actualizar(t)`: el hielo baja por el río, la bandera ondea y la luz de Ostánkino parpadea. */
export function crearVistasRusia(): { grupo: THREE.Group; actualizar(t: number): void } {
  const grupo = new THREE.Group();
  grupo.name = 'vistas-rusia';
  const kremlin = crearKremlin();
  const lejos = crearLejos();
  // Las placas de hielo del río: blancas y planas, que bajan despacio hacia el este (−x).
  const azar = crearAzar(1633);
  const placas = Array.from({ length: 40 }, () => ({ x: entre(azar, -LEJOS, LEJOS), z: entre(azar, RIO.z0 + 4, RIO.z1 - 4), r: entre(azar, 2, 7), v: entre(azar, 0.6, 1.4), g: azar() * Math.PI }));
  const hielo = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 0.2, 7), mate(0xf4f8fc, { roughness: 0.6 }), placas.length);
  hielo.frustumCulled = false;
  grupo.add(...crearSueloYRio(), ...kremlin.mallas, kremlin.bandera, ...crearCiudad(), ...lejos.mallas, lejos.luz, hielo);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const e = new THREE.Vector3();
  const tela = kremlin.bandera.geometry.attributes.position!;
  const quieta = Float32Array.from(tela.array);
  return {
    grupo,
    actualizar(t) {
      placas.forEach((s, i) => {
        const x = ((((s.x - t * s.v + LEJOS) % (2 * LEJOS)) + 2 * LEJOS) % (2 * LEJOS)) - LEJOS;
        q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, s.g + t * 0.02);
        hielo.setMatrixAt(i, m.compose(p.set(x, RIO.agua + 0.1, s.z), q, e.set(s.r, 1, s.r * 0.7)));
      });
      hielo.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < tela.count; i++) {
        const x = quieta[i * 3]!;
        tela.setZ(i, Math.sin(x * 0.9 - t * 3) * 0.12 * x);
      }
      tela.needsUpdate = true;
      lejos.luz.visible = Math.floor(t * 1.2) % 2 === 0;
    },
  };
}
