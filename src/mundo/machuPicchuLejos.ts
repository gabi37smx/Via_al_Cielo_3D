/*
 * Las VISTAS DE MACHU PICCHU (decisión 145). Solo se ven: no se pisan ni
 * chocan. Por código, de diseño propio e inspirado en el sitio de verdad, más
 * cerca y más apretado de lo que está. Machu Picchu está encima de una cresta:
 *
 * - Alrededor, la ladera cae a pico (unos 430 m) hasta el VALLE, donde el RÍO
 *   URUBAMBA da la vuelta a la montaña en herradura.
 * - Detrás del Huayna Picchu (al norte, +z), el lomo de la montaña, de selva.
 * - Al sur (detrás de quien llega), la MONTAÑA MACHU PICCHU, alta y verde.
 * - Más lejos, en corro, los ANDES, de roca, con nieve en las cumbres.
 * - Por la ladera del sureste, la CARRETERA en zigzag que sube del valle, con
 *   sus autobuses, que suben y bajan.
 * - Por los valles, las NUBES de la mañana, y unas cuantas entre las montañas;
 *   y por el aire, CÓNDORES dando vueltas, muy lejos.
 * - El SOL de la mañana, aún bajo, por el este (−x, a la derecha de quien sube).
 *
 * Marco de Machu Picchu: y = 0 el suelo (2310 m), el origen en el pie del pico.
 */
import * as THREE from 'three';
import { crearAzar, entre } from '../reglas/azar.ts';
import { BORDES_MACHU_PICCHU } from '../reglas/machuPicchu.ts';
import { lienzo, mate } from './formas.ts';

/** Lo que ocupa el sitio (hasta el borde de fuera de los andenes): ahí dentro, el terreno queda por debajo del suelo. */
const SITIO = { x0: BORDES_MACHU_PICCHU.x0 - 2, x1: BORDES_MACHU_PICCHU.x1 + 2, z0: BORDES_MACHU_PICCHU.z0 - 2, z1: BORDES_MACHU_PICCHU.z1 + 2 } as const;
/** Lo hondo que está el valle (m, bajo el suelo de Machu Picchu). */
const VALLE = 430;
/** El río: una herradura alrededor del sitio, abierta al norte (por donde sigue la cresta). */
const RIO = { cx: 0, cz: -100, rx: 430, rz: 445, desde: -0.32 * Math.PI, hasta: 1.32 * Math.PI } as const;
/** La montaña Machu Picchu, al sur: su cumbre y lo ancha que es. */
const MONTANA_MP = { x: 70, z: -800, alto: 880, ancho: 125 } as const;

/** Hacia dónde está el sol de la mañana (al este, aún bajo). */
const LEVANTE = new THREE.Vector3(-1, 0.3, -0.2).normalize();

const lisa = (v: number) => {
  const q = Math.min(Math.max(v, 0), 1);
  return q * q * (3 - 2 * q);
};

/** Lo alto del terreno en (x, z) (m, en el marco de Machu Picchu). Dentro del sitio, justo por debajo del suelo. */
export function alturaTerreno(x: number, z: number): number {
  const dx = Math.max(SITIO.x0 - x, 0, x - SITIO.x1);
  const dz = Math.max(SITIO.z0 - z, 0, z - SITIO.z1);
  const d = Math.hypot(dx, dz);
  if (d === 0) return -0.6;
  // La caída hasta el valle: muy empinada al principio (el borde de la cresta), suave abajo.
  const u = Math.min(d / 250, 1);
  let h = -VALLE * (1 - (1 - u) * (1 - u));
  // El Huayna Picchu de verdad, detrás de la roca que se sube: un monte verde y empinado que llega casi
  // hasta la cumbre (así la roca se lee como su pared, y arriba se sigue estando en lo más alto), y el lomo que sigue al norte.
  h += 265 * Math.exp(-((x / 70) ** 2)) * Math.exp(-(((z - 78) / 40) ** 2)) + 150 * Math.exp(-((x / 95) ** 2)) * Math.exp(-(((z - 170) / 75) ** 2));
  // La montaña Machu Picchu, al sur.
  h += MONTANA_MP.alto * Math.exp(-(((x - MONTANA_MP.x) ** 2 + (z - MONTANA_MP.z) ** 2) / (2 * MONTANA_MP.ancho ** 2)));
  // Los Andes, en corro y más lejos: crestas grandes, medianas y pequeñas.
  const r = Math.hypot(x - RIO.cx, z - RIO.cz);
  const a = Math.atan2(z - RIO.cz, x - RIO.cx);
  const lejos = lisa((r - 640) / 520);
  if (lejos > 0) {
    const cresta = 0.5 + 0.25 * Math.sin(a * 5 + 1.3) + 0.14 * Math.sin(a * 13 + 0.4) + 0.08 * Math.sin(a * 29 + r * 0.004) + 0.05 * Math.sin(x * 0.021) * Math.sin(z * 0.019);
    h += lejos * 1150 * Math.max(cresta, 0.1);
  }
  return h;
}

/** El terreno: una rejilla más fina en el medio y más gruesa lejos, con el color de la selva, la roca y la nieve. */
function crearTerreno(): THREE.Mesh {
  const n = 150;
  const tam = 1900;
  const cz = RIO.cz;
  const lado = (u: number) => tam * (0.22 * u + 0.78 * u * u * u);
  const pos: number[] = [];
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const x = lado(-1 + (2 * i) / n);
      const z = cz + lado(-1 + (2 * j) / n);
      pos.push(x, alturaTerreno(x, z), z);
    }
  const indices: number[] = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i;
      const b = a + 1;
      const c = a + n + 1;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const p = g.attributes.position!;
  const normal = g.attributes.normal!;
  const color = new Float32Array(p.count * 3);
  const [selva, selvaClara, fondo, roca, nieve] = [0x355f2c, 0x4c7a36, 0x5e7e3e, 0x7c7a74, 0xf4f6fa].map((h) => new THREE.Color(h));
  const c = new THREE.Color();
  const azar = crearAzar(1601);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const empinado = 1 - normal.getY(i);
    c.copy(selva).lerp(selvaClara, azar() * 0.5);
    if (y < -VALLE + 25) c.lerp(fondo, 0.7);
    // La roca: solo lo más empinado (asoma entre la selva) y lo alto (donde ya no crece nada).
    c.lerp(roca, Math.max(0.55 * lisa((empinado - 0.7) / 0.25), lisa((y - 300) / 160)));
    // La nieve, en lo más alto, con su borde irregular.
    if (y > 470 + 50 * Math.sin(p.getX(i) * 0.013 + p.getZ(i) * 0.008)) c.lerp(nieve, lisa((y - 470) / 60));
    c.toArray(color, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  m.name = 'andes';
  m.receiveShadow = true;
  return m;
}

/** Una cinta sobre el terreno por los puntos dados (el río, la carretera), de `ancho` m y a `sobre` m del terreno. */
function cinta(puntos: readonly (readonly [number, number])[], ancho: number, sobre: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  puntos.forEach(([x, z], i) => {
    const [ax, az] = puntos[Math.max(i - 1, 0)]!;
    const [bx, bz] = puntos[Math.min(i + 1, puntos.length - 1)]!;
    const l = Math.hypot(bx - ax, bz - az) || 1;
    const [nx, nz] = [-(bz - az) / l, (bx - ax) / l];
    for (const s of [-1, 1]) {
      const px = x + (nx * ancho * s) / 2;
      const pz = z + (nz * ancho * s) / 2;
      pos.push(px, alturaTerreno(px, pz) + sobre, pz);
    }
    if (i > 0) {
      const k = i * 2;
      idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** El río Urubamba, en herradura por el fondo del valle (con algo de vaivén). */
function crearRio(): THREE.Mesh {
  const puntos: [number, number][] = [];
  for (let i = 0; i <= 160; i++) {
    const a = RIO.desde + ((RIO.hasta - RIO.desde) * i) / 160;
    const vaiven = 1 + 0.06 * Math.sin(a * 7);
    puntos.push([RIO.cx + Math.cos(a) * RIO.rx * vaiven, RIO.cz + Math.sin(a) * RIO.rz * vaiven]);
  }
  const m = new THREE.Mesh(cinta(puntos, 22, 1.5), mate(0x8fb0a8, { emissive: 0x1c2c2a, roughness: 0.3 }));
  m.name = 'urubamba';
  return m;
}

/** Por dónde va la carretera: del valle al borde del sitio, en zigzag por la ladera del sureste. */
const CARRETERA: readonly (readonly [number, number])[] = (() => {
  const esquinas = Array.from({ length: 11 }, (_, k) => [k % 2 ? -150 : -70, SITIO.z0 - 8 - k * 24] as const);
  // Cada tramo, en trocitos, para que la cinta siga el terreno.
  const puntos: [number, number][] = [];
  for (let k = 0; k < esquinas.length - 1; k++)
    for (let i = 0; i < 10; i++) {
      const [ax, az] = esquinas[k]!;
      const [bx, bz] = esquinas[k + 1]!;
      puntos.push([ax + ((bx - ax) * i) / 10, az + ((bz - az) * i) / 10]);
    }
  puntos.push([...esquinas[esquinas.length - 1]!]);
  return puntos;
})();

/** Una nube: una textura blanda (unas cuantas bolas difuminadas), en blanco. */
function texturaNube(): THREE.Texture {
  const azar = crearAzar(1602);
  return lienzo(
    256,
    128,
    (ctx) => {
      for (let i = 0; i < 26; i++) {
        const [x, y, r] = [entre(azar, 50, 206), entre(azar, 48, 84), entre(azar, 18, 40)];
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(255,255,255,0.55)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 256, 128);
      }
    },
    false,
  );
}

/** El sol de la mañana: un círculo blanco con su halo, aún bajo, al este. Va con el cielo. */
export function crearSolManana(): THREE.Group {
  const grupo = new THREE.Group();
  const halo = lienzo(
    256,
    256,
    (ctx) => {
      const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, 'rgba(255,255,250,1)');
      g.addColorStop(0.11, 'rgba(255,250,228,1)');
      g.addColorStop(0.14, 'rgba(255,240,200,0.55)');
      g.addColorStop(0.5, 'rgba(255,236,200,0.16)');
      g.addColorStop(1, 'rgba(255,236,210,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    },
    false,
  );
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  sol.position.copy(LEVANTE).multiplyScalar(770);
  sol.lookAt(0, 0, 0);
  sol.renderOrder = -1;
  sol.frustumCulled = false;
  grupo.add(sol);
  return grupo;
}

/** Todas las vistas, en el marco de Machu Picchu. `actualizar(t)`: las nubes derivan, los autobuses suben y bajan y los cóndores dan vueltas. */
export function crearVistasMachuPicchu(): { grupo: THREE.Group; actualizar(t: number): void } {
  const grupo = new THREE.Group();
  grupo.name = 'vistas-machupicchu';
  const carretera = new THREE.Mesh(cinta(CARRETERA, 6, 0.8), mate(0xc8b48e));
  carretera.name = 'carretera';

  // Los autobuses (verdes y blancos), que van y vienen por la carretera.
  const bus = new THREE.BoxGeometry(2.8, 3.2, 11).translate(0, 1.9, 0);
  const buses = new THREE.InstancedMesh(bus, mate(0xffffff), 3);
  [0x2e8a5a, 0xf2f2ee, 0x2e8a5a].forEach((c, i) => buses.setColorAt(i, new THREE.Color(c)));
  buses.frustumCulled = false;
  const largo: number[] = [0];
  for (let i = 1; i < CARRETERA.length; i++) largo.push(largo[i - 1]! + Math.hypot(CARRETERA[i]![0] - CARRETERA[i - 1]![0], CARRETERA[i]![1] - CARRETERA[i - 1]![1]));
  const total = largo[largo.length - 1]!;
  const enCarretera = (s: number) => {
    const d = ((s % (2 * total)) + 2 * total) % (2 * total);
    const q = d < total ? d : 2 * total - d;
    let i = 1;
    while (i < largo.length - 1 && largo[i]! < q) i++;
    const f = (q - largo[i - 1]!) / Math.max(largo[i]! - largo[i - 1]!, 1e-6);
    const [ax, az] = CARRETERA[i - 1]!;
    const [bx, bz] = CARRETERA[i]!;
    const x = ax + (bx - ax) * f;
    const z = az + (bz - az) * f;
    return { x, z, y: alturaTerreno(x, z) + 0.8, rumbo: Math.atan2(bx - ax, bz - az) + (d < total ? 0 : Math.PI) };
  };

  // Las nubes: tumbadas por los valles, más abajo que el sitio; y de pie entre las montañas, de lejos. Todas en
  // una llamada de dibujo (un cuadrado con la textura, en copias), cada una con su sitio, su giro y su tamaño.
  const nube = texturaNube();
  const azar = crearAzar(1603);
  const nubes: { x: number; y: number; z: number; giro: THREE.Quaternion; ancho: number; alto: number; v: number }[] = [];
  const muneco = new THREE.Object3D();
  const poner = (x: number, y: number, z: number, ancho: number, alto: number, v: number, tumbada: boolean) => {
    muneco.position.set(x, y, z);
    muneco.rotation.set(0, 0, 0);
    if (tumbada) muneco.rotation.set(-Math.PI / 2, 0, azar() * Math.PI);
    else muneco.lookAt(0, y, -100);
    nubes.push({ x, y, z, giro: muneco.quaternion.clone(), ancho, alto, v });
  };
  for (let i = 0; i < 30; i++) {
    const a = RIO.desde + (RIO.hasta - RIO.desde) * azar();
    const r = entre(azar, 0.6, 1.25);
    const w = entre(azar, 140, 300);
    poner(RIO.cx + Math.cos(a) * RIO.rx * r, entre(azar, -VALLE + 70, -190), RIO.cz + Math.sin(a) * RIO.rz * r, w, w * 0.5, entre(azar, 0.8, 2.2), true);
  }
  for (let i = 0; i < 12; i++) {
    const a = azar() * Math.PI * 2;
    const r = entre(azar, 520, 900);
    const w = entre(azar, 180, 340);
    poner(Math.cos(a) * r, entre(azar, -60, 160), RIO.cz + Math.sin(a) * r, w, w * 0.45, entre(azar, 1, 2.5), false);
  }
  // Unas cuantas bajitas, asomando por el borde de la cresta (la niebla que sube del valle).
  for (const [x, z, w] of [[-175, -150, 150], [190, -60, 170], [-160, 10, 130], [150, -250, 160], [0, -330, 190]] as const) poner(x, -34, z, w, w * 0.4, 1.2, false);
  const copiasNube = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: nube, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }), nubes.length);
  copiasNube.renderOrder = 1;
  copiasNube.frustumCulled = false;
  grupo.add(copiasNube);

  // Los cóndores de lejos: siluetas negras, de alas largas, dando vueltas.
  const ala = new THREE.Shape();
  ala.moveTo(0, 0.3);
  ala.lineTo(1.6, 0.05);
  ala.lineTo(3.4, 0.25);
  ala.lineTo(3.1, -0.2);
  ala.lineTo(1.4, -0.45);
  ala.lineTo(0, -0.5);
  ala.lineTo(-1.4, -0.45);
  ala.lineTo(-3.1, -0.2);
  ala.lineTo(-3.4, 0.25);
  ala.lineTo(-1.6, 0.05);
  const silueta = new THREE.ShapeGeometry(ala).rotateX(-Math.PI / 2);
  const CONDORES = [[-260, 110, -60, 230, 0.07], [320, 70, 180, 260, -0.06], [-40, 170, -520, 300, 0.05]] as const;
  const condores = new THREE.InstancedMesh(silueta, new THREE.MeshBasicMaterial({ color: 0x1c1c20, side: THREE.DoubleSide }), CONDORES.length);
  condores.frustumCulled = false;

  grupo.add(crearTerreno(), crearRio(), carretera, buses, condores);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const uno = new THREE.Vector3(1, 1, 1);
  return {
    grupo,
    actualizar(t) {
      for (let i = 0; i < 3; i++) {
        const b = enCarretera(t * 7 + i * (total * 0.66));
        buses.setMatrixAt(i, m4.compose(p.set(b.x, b.y, b.z), q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, b.rumbo), uno));
      }
      buses.instanceMatrix.needsUpdate = true;
      nubes.forEach((n, i) => {
        copiasNube.setMatrixAt(i, m4.compose(p.set(n.x + Math.sin(t * 0.015 * n.v + n.z) * 60, n.y, n.z), n.giro, uno.set(n.ancho, n.alto, 1)));
      });
      uno.set(1, 1, 1);
      copiasNube.instanceMatrix.needsUpdate = true;
      CONDORES.forEach(([cx, cy, cz, r, w], i) => {
        const a = t * w + i * 2;
        e.set(0, -a + Math.sign(w) * (Math.PI / 2), Math.sign(w) * 0.35);
        condores.setMatrixAt(i, m4.compose(p.set(cx + Math.cos(a) * r, cy + Math.sin(t * 0.2 + i) * 6, cz + Math.sin(a) * r), q.setFromEuler(e), uno.set(3, 3, 3)));
        uno.set(1, 1, 1);
      });
      condores.instanceMatrix.needsUpdate = true;
    },
  };
}
