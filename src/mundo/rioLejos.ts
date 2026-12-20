/*
 * Las VISTAS DE RÍO desde el Corcovado (decisión 130). Solo se ven: no se
 * pisan ni chocan. Por código, de diseño propio e inspirado en los sitios de
 * verdad, puestos donde se ven bien (subiendo se mira al norte, +z; el este,
 * −x, a la derecha), mucho más cerca de lo que están.
 *
 * - Al este, la BAHÍA de Guanabara, con sus islas y sus veleros, y en ella el
 *   PAN DE AZÚCAR y el morro de Urca, unidos por el TELEFÉRICO (sus cabinas
 *   van y vienen); al fondo, el largo PUENTE DE NITERÓI y el museo con forma
 *   de platillo.
 * - Al sur (lo que mira el Cristo, y lo que se ve al darse la vuelta arriba),
 *   la playa de COPACABANA, con sus hoteles y sus sombrillas, el mar y el SOL,
 *   que se pone.
 * - Al norte, el estadio de MARACANÃ, la CATEDRAL (un cono) y el SAMBÓDROMO con
 *   su arco.
 * - Al oeste, la LAGUNA, el morro de casas de colores y los DOS HERMANOS.
 *
 * Todo lo que no se mueve va en UNA llamada de dibujo (`fundir`), más el agua.
 *
 * Marco de Río: y = 0 el suelo (1860 m), el medio de la montaña en el origen.
 */
import * as THREE from 'three';
import { crearAzar, entre } from '../reglas/azar.ts';
import { barra, caja, encimaDe, fundir, juntar, lienzo, mate, plano } from './formas.ts';

/**
 * Dónde está cada cosa (marco de Río). Todo a menos de 1000 m de donde se
 * anda: la cámara no ve más lejos. Y lo que es bajo, a más de 430 m: más
 * cerca, desde la terraza lo tapa la balaustrada.
 */
export const BAHIA_RIO = { x: -232 } as const;
export const PLAYA = { z0: -345, z1: -304 } as const;
export const PAN_DE_AZUCAR = { x: -375, z: 165, radio: 74, alto: 212 } as const;
export const URCA = { x: -275, z: 45, radio: 62, alto: 92 } as const;
export const MARACANA = { x: 205, z: 520, radio: 80 } as const;
export const CATEDRAL_RIO = { x: 48, z: 480, radio: 50, alto: 104 } as const;
export const SAMBODROMO = { x: -105, z0: 400, z1: 590 } as const;
export const LAGUNA = { x: 400, z: -185, rx: 105, rz: 78 } as const;
export const MORRO_CASAS = { x: 300, z: 90, radio: 118, alto: 122 } as const;
export const DOS_HERMANOS = [
  { x: 470, z: -30, radio: 120, alto: 245 },
  { x: 540, z: 120, radio: 130, alto: 190 },
] as const;
/** Los demás cerros del fondo, verdes. */
const CERROS = [
  { x: 60, z: 770, radio: 165, alto: 130 },
  { x: 300, z: 770, radio: 170, alto: 175 },
  { x: -190, z: 760, radio: 115, alto: 90 },
  { x: 560, z: 480, radio: 215, alto: 165 },
  { x: 590, z: -370, radio: 150, alto: 125 },
] as const;

export function ocupadoPorVistasRio(x: number, z: number): boolean {
  if (x < BAHIA_RIO.x + 26 || z < PLAYA.z1 + 34) return true;
  const cerca = (s: { x: number; z: number; radio: number }, m: number) => Math.hypot(x - s.x, z - s.z) < s.radio + m;
  if (cerca(URCA, 10) || cerca(MARACANA, 26) || cerca(CATEDRAL_RIO, 22) || cerca(MORRO_CASAS, 8) || DOS_HERMANOS.some((d) => cerca(d, -10)) || CERROS.some((c) => cerca(c, -14))) return true;
  if (Math.abs(x - SAMBODROMO.x) < 46 && z > SAMBODROMO.z0 - 24 && z < SAMBODROMO.z1 + 34) return true;
  return Math.hypot((x - LAGUNA.x) / (LAGUNA.rx + 24), (z - LAGUNA.z) / (LAGUNA.rz + 24)) < 1;
}

export interface Cerro {
  x: number;
  z: number;
  radio: number;
  alto: number;
}

/** Un cerro: de laderas redondas (`punta` 2: media bola; más, más empinado), con algo de relieve. De `q0` a `q1` de su alto. */
export function cerro(c: Cerro, punta: number, q0 = 0, q1 = 1, lados = 32): THREE.BufferGeometry {
  const pisos = 10;
  const pos: number[] = [];
  const p = (i: number, j: number): [number, number, number] => {
    const a = ((i % lados) / lados) * Math.PI * 2;
    const q = q0 + ((q1 - q0) * j) / pisos;
    const r = c.radio * Math.max(1 - q ** punta, 0) ** (1 / 1.9) * (1 + 0.05 * Math.sin(a * 3 + c.x) + 0.035 * Math.sin(a * 7 + q * 5));
    return [c.x + Math.cos(a) * r, c.alto * q, c.z + Math.sin(a) * r];
  };
  for (let i = 0; i < lados; i++) for (let j = 0; j < pisos; j++) pos.push(...p(i, j), ...p(i, j + 1), ...p(i + 1, j), ...p(i + 1, j), ...p(i, j + 1), ...p(i + 1, j + 1));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

const malla = (color: number, ...piezas: THREE.BufferGeometry[]) => new THREE.Mesh(juntar(piezas), mate(color));

/** El Pan de Azúcar y Urca: el granito, gris cálido, y el verde por abajo y arriba del todo. */
function crearPanDeAzucar(): THREE.Mesh[] {
  const P = PAN_DE_AZUCAR;
  const estacion = (s: Cerro) => caja(s.x - 8, s.x + 8, s.alto - 3, s.alto + 4, s.z - 6, s.z + 6);
  const masAncho = (s: Cerro, f: number): Cerro => ({ ...s, radio: s.radio * f });
  return [
    malla(0x8d7c78, cerro(P, 3.4, 0.22, 0.95, 44), cerro(URCA, 2.6, 0.45, 0.9)),
    malla(0x4f7046, cerro(masAncho(P, 1.02), 3.4, 0, 0.24, 44), cerro(masAncho(P, 1.01), 3.4, 0.94, 1), cerro(masAncho(URCA, 1.02), 2.6, 0, 0.47), cerro(masAncho(URCA, 1.01), 2.6, 0.89, 1)),
    malla(0xf2e8da, estacion(P), estacion(URCA)),
  ];
}

/** El cable del teleférico: de la playa a Urca y de Urca al Pan de Azúcar. */
const CABLE = [
  new THREE.Vector3(-222, 8, -60),
  new THREE.Vector3(URCA.x, URCA.alto + 5, URCA.z),
  new THREE.Vector3(PAN_DE_AZUCAR.x, PAN_DE_AZUCAR.alto + 5, PAN_DE_AZUCAR.z),
] as const;

/** Un punto del tramo `k` del cable, a `q` (0-1) de su recorrido: colgando un poco por el medio. */
function enElCable(k: number, q: number, destino: THREE.Vector3): THREE.Vector3 {
  destino.lerpVectors(CABLE[k]!, CABLE[k + 1]!, q);
  destino.y -= 9 * 4 * q * (1 - q);
  return destino;
}

function crearTeleferico(): THREE.Mesh {
  const piezas: THREE.BufferGeometry[] = [];
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  for (const k of [0, 1])
    for (let i = 0; i < 14; i++)
      for (const s of [-1.6, 1.6]) {
        enElCable(k, i / 14, a);
        enElCable(k, (i + 1) / 14, b);
        piezas.push(barra([a.x + s, a.y, a.z], [b.x + s, b.y, b.z], 0.22));
      }
  return malla(0x4a4244, ...piezas);
}

/** Una cabina del teleférico, colgada de su cable. */
function crearCabina(): THREE.Mesh {
  return fundir([
    malla(0xf6efe2, new THREE.SphereGeometry(1, 14, 10).scale(4.4, 2.6, 2.8).translate(0, -6.4, 0)),
    malla(0x33405a, new THREE.CylinderGeometry(1, 1, 1.7, 14).scale(4.35, 1, 2.8).translate(0, -6, 0)),
    malla(0xe0442c, new THREE.CylinderGeometry(1, 1, 0.7, 14).scale(4.2, 1, 2.7).translate(0, -7.5, 0)),
    malla(0x4a4244, barra([0, -4, 0], [0, 0, 0], 0.3), caja(-1.4, 1.4, -0.4, 0.3, -0.4, 0.4)),
  ]);
}

/** Maracanã: la grada redonda con su cubierta blanca en anillo, el campo verde y la raya del medio. */
function crearMaracana(): THREE.Mesh[] {
  const { x, z, radio: R } = MARACANA;
  const aro = (r0: number, r1: number, y0: number, y1: number) => new THREE.CylinderGeometry(r1, r0, y1 - y0, 44, 1, true).scale(1, 1, 0.82).translate(x, (y0 + y1) / 2, z);
  const anillo = (r0: number, r1: number, y: number) => new THREE.RingGeometry(r0, r1, 44).rotateX(-Math.PI / 2).scale(1, 1, 0.82).translate(x, y, z);
  const costillas = Array.from({ length: 44 }, (_, i) => {
    const a = (i / 44) * Math.PI * 2;
    return barra([x + Math.cos(a) * R * 1.01, 0, z + Math.sin(a) * R * 0.83], [x + Math.cos(a) * R * 1.02, 27, z + Math.sin(a) * R * 0.84], 0.7);
  });
  return [
    malla(0xf6f0ea, anillo(R * 0.62, R * 1.02, 27), ...costillas, aro(R, R * 1.02, 22, 27)),
    malla(0xc9b8b0, aro(R * 0.96, R * 0.98, 0, 22)),
    malla(0x3a6ab0, anillo(R * 0.44, R * 0.8, 12)),
    malla(0x5aa04a, plano(x - 33, x + 33, z - 21, z + 21, 12.2)),
    malla(0xffffff, plano(x - 0.6, x + 0.6, z - 21, z + 21, 12.6)),
  ];
}

/** La Catedral Metropolitana: un cono de hormigón escalonado, con sus cuatro vidrieras de arriba abajo y la cruz. */
function crearCatedral(): THREE.Mesh[] {
  const { x, z, radio, alto } = CATEDRAL_RIO;
  const pisos = 11;
  const r = (q: number) => radio * (1 - 0.62 * q ** 0.9);
  const cuerpo = Array.from({ length: pisos }, (_, i) => new THREE.CylinderGeometry(r((i + 1) / pisos), r(i / pisos) - 0.4, alto / pisos - 0.8, 28).translate(x, (alto * (i + 0.5)) / pisos, z));
  const juntas = Array.from({ length: pisos }, (_, i) => new THREE.CylinderGeometry(r((i + 0.9) / pisos) - 0.9, r((i + 0.9) / pisos) - 0.9, 1, 28).translate(x, (alto * (i + 1)) / pisos - 0.2, z));
  const vidrieras = [0, 1, 2, 3].map((k) => {
    const a = (k * Math.PI) / 2 - Math.PI / 2;
    const p = (q: number): [number, number, number] => [x + Math.cos(a) * (r(q) + 0.2), alto * q, z + Math.sin(a) * (r(q) + 0.2)];
    return barra(p(0.04), p(0.98), 2.2);
  });
  const cruz = [caja(x - 0.5, x + 0.5, alto, alto + 10, z - 0.5, z + 0.5), caja(x - 2.6, x + 2.6, alto + 6, alto + 7, z - 0.5, z + 0.5)];
  return [malla(0xb8a69c, ...cuerpo), malla(0x7a6a66, ...juntas), malla(0xff9a3c, ...vidrieras), malla(0xf4ece2, ...cruz)];
}

/** El Sambódromo: la avenida entre gradas llenas y, al final, el gran arco doble. */
function crearSambodromo(): THREE.Mesh[] {
  const { x, z0, z1 } = SAMBODROMO;
  const gradas: THREE.BufferGeometry[] = [];
  const gente: THREE.BufferGeometry[] = [];
  const arco: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    for (let z = z0; z < z1 - 20; z += 46)
      for (let k = 0; k < 4; k++) {
        const c = x + s * (14.5 + k * 5);
        gradas.push(caja(c - 2.5, c + 2.5, 0, 4 + k * 4.4, z, z + 40));
        gente.push(caja(c - 1.6, c + 1.6, 4 + k * 4.4, 4.9 + k * 4.4, z + 1, z + 39));
      }
    // El arco: dos jorobas blancas, la M de la plaza de la Apoteosis.
    const p = (q: number): [number, number, number] => [x + s * 30 * q, 62 * Math.max(Math.sin(Math.PI * (0.12 + 0.88 * q)), 0) ** 0.8, z1 + 8];
    for (let i = 0; i < 12; i++) arco.push(barra(p(i / 12), p((i + 1) / 12), 2.8));
  }
  return [malla(0xe6dcd2, ...gradas), malla(0xe0629a, ...gente), malla(0xfffaf2, ...arco), malla(0xf0c24a, plano(x - 11, x + 11, z0 - 10, z1 + 10, 0.2))];
}

/** El morro de casas de colores: el cerro y cientos de casitas apiladas por la ladera. */
function crearMorroCasas(): THREE.Mesh[] {
  const M = MORRO_CASAS;
  const azar = crearAzar(1301);
  const colores = [0xf0a24a, 0xe8604a, 0x5ab0c8, 0xf4d46a, 0x8ac06a, 0xe88ab0, 0xf2e6d4, 0x9a8ad0];
  const casas: THREE.BufferGeometry[][] = colores.map(() => []);
  for (let i = 0; i < 460; i++) {
    const a = azar() * Math.PI * 2;
    const q = azar() ** 1.15 * 0.86;
    const r = M.radio * (1 - q ** 1.7) ** (1 / 1.9) * 0.99;
    const [w, h, d] = [entre(azar, 6, 11), entre(azar, 7, 14), entre(azar, 6, 11)];
    casas[Math.floor(azar() * colores.length)]!.push(new THREE.BoxGeometry(w, h, d).rotateY(-a).translate(M.x + Math.cos(a) * r, M.alto * q, M.z + Math.sin(a) * r));
  }
  return [malla(0x5d7c46, cerro(M, 1.7)), ...casas.map((c, i) => malla(colores[i]!, ...c))];
}

/** La bahía: el puente de Niterói, larguísimo, con su joroba en medio; las islas, los veleros y el museo del platillo. */
function crearBahia(): THREE.Mesh[] {
  const puente: THREE.BufferGeometry[] = [];
  const alto = (x: number) => 14 + 26 * Math.exp(-(((x + 560) / 130) ** 2));
  const z = (x: number) => 470 + (x + 232) * 0.12;
  for (let x = -232; x > -960; x -= 26) {
    puente.push(barra([x, alto(x), z(x)], [x - 26, alto(x - 26), z(x - 26)], 2.6));
    if (Math.abs(x + 560) > 40) puente.push(caja(x - 1.6, x + 1.6, 0, alto(x), z(x) - 3, z(x) + 3));
  }
  const monte = (x: number, zz: number, radio: number, a: number, lados: number) => cerro({ x, z: zz, radio, alto: a }, 2, 0, 1, lados);
  const islas = [monte(-470, -40, 34, 12, 18), monte(-560, 230, 46, 18, 18), monte(-420, 330, 30, 10, 18), monte(-640, -180, 60, 26, 18), monte(-330, -210, 22, 8, 18)];
  // La otra orilla, verde, y el museo en su acantilado.
  const orilla = [monte(-900, 120, 170, 60, 30), monte(-860, -90, 140, 44, 30), monte(-880, 330, 150, 70, 30)];
  const museo = [new THREE.CylinderGeometry(5, 4, 12, 16).translate(-640, 28, -180), new THREE.CylinderGeometry(25, 8, 10, 28).translate(-640, 38, -180), new THREE.CylinderGeometry(22, 25, 2.4, 28).translate(-640, 44, -180)];
  const azar = crearAzar(1302);
  const velas: THREE.BufferGeometry[] = [];
  const cascos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 26; i++) {
    // La mitad, en la bahía; la otra mitad, frente a la playa.
    const [x, zz] = i % 2 ? [entre(azar, -560, -262), entre(azar, -260, 420)] : [entre(azar, -240, 420), entre(azar, -640, -380)];
    if (Math.hypot(x - PAN_DE_AZUCAR.x, zz - PAN_DE_AZUCAR.z) < 100 || Math.hypot(x - URCA.x, zz - URCA.z) < 84) continue;
    const vela = new THREE.BufferGeometry();
    vela.setAttribute('position', new THREE.Float32BufferAttribute([0.3, 1.6, 0, 5.4, 1.8, 0, 0.3, 13, 0, -0.3, 1.6, 0, -0.3, 10.5, 0, -3.8, 1.8, 0], 3));
    vela.computeVertexNormals();
    const giro = azar() * Math.PI;
    velas.push(vela.rotateY(giro).translate(x, 0, zz));
    cascos.push(new THREE.SphereGeometry(1, 8, 6).scale(5.4, 1.4, 1.6).rotateY(giro).translate(x, 0.8, zz));
  }
  return [malla(0xd8c8c0, ...puente), malla(0x55764a, ...islas, ...orilla), malla(0xfdf6ee, ...museo, ...cascos), malla(0xfff4e0, ...velas)];
}

/** Copacabana: la arena, las sombrillas y los hoteles claros del paseo, en fila. */
function crearPlaya(): THREE.Mesh[] {
  const P = PLAYA;
  const azar = crearAzar(1303);
  const colores = [0xe8402c, 0xffc83a, 0x2a8ad0, 0x2fa860, 0xf0609a];
  const sombrillas: THREE.BufferGeometry[][] = colores.map(() => []);
  for (let i = 0; i < 130; i++) sombrillas[i % colores.length]!.push(new THREE.ConeGeometry(2.1, 1.1, 8).translate(entre(azar, -215, 520), 2.6, entre(azar, P.z0 + 10, P.z1 - 4)));
  const hoteles: THREE.BufferGeometry[][] = [[], [], []];
  const ventanas: THREE.BufferGeometry[] = [];
  for (let x = -200, i = 0; x < 620; x += 22, i++) {
    if (x > -150 && x < 130) continue; // delante del recinto, despejado: que se vea el mar
    const alto = 24 + ((i * 7) % 5) * 5;
    hoteles[i % 3]!.push(caja(x, x + 19, 0, alto, P.z1 + 14, P.z1 + 30));
    for (let y = 3; y < alto - 2; y += 4.4) ventanas.push(caja(x - 0.2, x + 19.2, y, y + 1.8, P.z1 + 13.8, P.z1 + 30.2));
  }
  return [
    malla(0xf4dcae, plano(BAHIA_RIO.x, 1000, P.z0, P.z1, 0.2)),
    malla(0xf6ece0, ...hoteles[0]!),
    malla(0xf0d2b4, ...hoteles[1]!),
    malla(0xe4c4c0, ...hoteles[2]!),
    malla(0x6c7896, ...ventanas),
    ...sombrillas.map((s, i) => malla(colores[i]!, ...s)),
  ];
}

/** Hacia dónde se pone el sol (marco de Río): al sur, sobre el mar, un poco a un lado. */
const PONIENTE = new THREE.Vector3(0.22, 0.085, -1).normalize();

/** El sol a punto de ponerse, sobre el mar: el disco y su resplandor. Va con el cielo (es hijo suyo). */
export function crearSolPoniente(): THREE.Mesh {
  const textura = lienzo(
    256,
    256,
    (ctx) => {
      const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, 'rgba(255,252,226,1)');
      g.addColorStop(0.2, 'rgba(255,236,170,1)');
      g.addColorStop(0.225, 'rgba(255,206,120,0.62)');
      g.addColorStop(0.5, 'rgba(255,160,90,0.24)');
      g.addColorStop(1, 'rgba(255,130,90,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    },
    false,
  );
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(330, 330), new THREE.MeshBasicMaterial({ map: textura, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  sol.position.copy(PONIENTE).multiplyScalar(760);
  sol.lookAt(0, 0, 0);
  sol.renderOrder = -1;
  sol.frustumCulled = false;
  return sol;
}

/** El camino de luz del sol en el mar: rayitas sueltas, más juntas por el medio. */
function crearReflejo(): THREE.Mesh {
  const azar = crearAzar(1304);
  const textura = lienzo(
    128,
    512,
    (ctx) => {
      for (let i = 0; i < 620; i++) {
        const x = 64 + (azar() + azar() + azar() - 1.5) * 64;
        ctx.fillStyle = `rgba(255,190,110,${0.25 + azar() * 0.5})`;
        ctx.fillRect(x - 7, azar() * 512, 6 + azar() * 12, 2);
      }
    },
    false,
  );
  const giro = Math.atan2(PONIENTE.x, -PONIENTE.z);
  const medio = 670; // (a qué distancia de la montaña está su centro)
  const g = new THREE.PlaneGeometry(120, 620).rotateX(-Math.PI / 2).rotateY(-giro).translate(Math.sin(giro) * medio, 0.3, -Math.cos(giro) * medio);
  return new THREE.Mesh(g, encimaDe(new THREE.MeshBasicMaterial({ map: textura, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 4));
}

/** Cada cuánto va y vuelve una cabina del teleférico (s). */
const VIAJE_CABINA = 46;

/** Todas las vistas, en el marco de Río. `actualizar(t)`: las cabinas del teleférico van y vienen. */
export function crearVistasRio(): { grupo: THREE.Group; actualizar(t: number): void } {
  const grupo = new THREE.Group();
  grupo.name = 'vistas-rio';
  const verdes = [...DOS_HERMANOS.map((d) => cerro({ ...d, radio: d.radio * 1.02 }, 2.5, 0, 0.42)), ...CERROS.map((c) => cerro(c, 1.8))];
  const fijo = fundir([
    ...crearPanDeAzucar(),
    crearTeleferico(),
    ...crearMaracana(),
    ...crearCatedral(),
    ...crearSambodromo(),
    ...crearMorroCasas(),
    ...crearBahia(),
    ...crearPlaya(),
    malla(0x8a7a72, ...DOS_HERMANOS.map((d) => cerro(d, 2.5, 0.4, 1))),
    malla(0x55764a, ...verdes),
  ]);
  (fijo.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; // las velas, finas, se ven por los dos lados
  // El agua: la bahía y el mar (sin pisarse) y la laguna.
  const laguna = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(LAGUNA.rx, 1, LAGUNA.rz).translate(LAGUNA.x, 0.12, LAGUNA.z);
  const agua = new THREE.Mesh(juntar([plano(-1000, BAHIA_RIO.x, -1000, 1000, 0.12), plano(BAHIA_RIO.x, 1000, -1000, PLAYA.z0, 0.12), laguna]), encimaDe(mate(0x4f86b4, { roughness: 0.85 }), 2));
  const cabinas = [0, 1].map(() => crearCabina());
  grupo.add(fijo, agua, crearReflejo(), ...cabinas);
  return {
    grupo,
    actualizar(t) {
      cabinas.forEach((c, k) => {
        // Suaves al salir y al llegar, con su parada.
        const f = (t / VIAJE_CABINA + k * 0.5) % 1;
        const q = f < 0.5 ? f * 2 : 2 - f * 2;
        enElCable(k, THREE.MathUtils.smoothstep(q, 0.06, 0.94), c.position);
        c.rotation.y = -Math.atan2(CABLE[k + 1]!.z - CABLE[k]!.z, CABLE[k + 1]!.x - CABLE[k]!.x);
      });
    },
  };
}
