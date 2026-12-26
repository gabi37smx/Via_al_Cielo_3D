/*
 * Las VISTAS DE MÉXICO (decisión 153). Solo se ven: no se pisan ni chocan. Por
 * código y de diseño propio, más cerca y más junto de lo que está de verdad:
 *
 * - La SELVA de Yucatán, llana y sin fin, alrededor de todo.
 * - EL CARACOL, el observatorio maya, con su torre redonda, a la derecha.
 * - La PIRÁMIDE DEL ADIVINO (Uxmal), de esquinas redondas, a la izquierda.
 * - NOHOCH MUL (Cobá), que asoma entre los árboles, por detrás.
 * - IZAMAL, el pueblo amarillo con su convento, y sus luces ya encendidas.
 * - El MAR CARIBE, con EL CASTILLO de Tulum en su acantilado, al fondo.
 *
 * Marco de México: y = 0 el suelo (3060 m), el origen bajo la pirámide; se
 * sube por −z y se mira hacia +z: la izquierda es +x.
 */
import * as THREE from 'three';
import { crearAzar, entre } from '../reglas/azar.ts';
import { caja, encimaDe, fundir, lienzo, marcoDeSuelo, mate, plano } from './formas.ts';
import { crearLote, piso, type Lote } from './muros.ts';

const PIEDRA = 0xcfc09c;
const PIEDRA_OSCURA = 0xa8977a;
const HUECO = 0x3a2c28;
const LUZ = 0xffd27a;

const CARACOL = { x: -150, z: -40 } as const;
const ADIVINO = { x: 235, z: 40 } as const;
const COBA = { x: -270, z: -330 } as const;
const IZAMAL = { x: 215, z: -235 } as const;
/** La orilla del mar (z): más allá, agua. */
const ORILLA = -500;
const TULUM = { x: 60, z: ORILLA + 14 } as const;

/** El sol que se pone, bajo y naranja: detrás de quien sube, por la derecha. */
const PONIENTE = new THREE.Vector3(-0.78, 0.17, -0.5).normalize();
/** La luna, que sale por el otro lado. */
const LUNA = new THREE.Vector3(0.62, 0.42, 0.66).normalize();

/** El sol, la luna y las nubes encendidas del atardecer. Van con el cielo. */
export function crearCieloDeTarde(): THREE.Group {
  const g = new THREE.Group();
  const disco = (pintar: (ctx: CanvasRenderingContext2D) => void, donde: THREE.Vector3, tam: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(tam, tam), new THREE.MeshBasicMaterial({ map: lienzo(128, 128, pintar, false), transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    m.position.copy(donde).multiplyScalar(770);
    m.lookAt(0, 0, 0);
    m.renderOrder = -1;
    m.frustumCulled = false;
    g.add(m);
  };
  disco(
    (ctx) => {
      const r = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (const [q, c] of [[0, 'rgba(255,246,206,1)'], [0.13, 'rgba(255,226,140,1)'], [0.17, 'rgba(255,170,80,0.62)'], [0.5, 'rgba(255,130,70,0.2)'], [1, 'rgba(255,110,70,0)']] as const) r.addColorStop(q, c);
      ctx.fillStyle = r;
      ctx.fillRect(0, 0, 128, 128);
    },
    PONIENTE,
    460,
  );
  disco(
    (ctx) => {
      const r = ctx.createRadialGradient(64, 64, 20, 64, 64, 64);
      r.addColorStop(0, 'rgba(255,240,220,0.4)');
      r.addColorStop(1, 'rgba(255,240,220,0)');
      ctx.fillStyle = r;
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#fff4e2';
      ctx.beginPath();
      ctx.arc(64, 64, 24, 0, 7);
      ctx.fill();
      ctx.fillStyle = 'rgba(206,186,180,0.6)';
      for (const [x, y, q] of [[56, 58, 7], [70, 54, 5], [66, 70, 8], [54, 72, 4], [76, 66, 4]] as const) {
        ctx.beginPath();
        ctx.arc(x, y, q, 0, 7);
        ctx.fill();
      }
    },
    LUNA,
    170,
  );
  // Las nubes: franjas largas, naranjas por debajo y violetas por arriba.
  const nube = lienzo(
    256,
    64,
    (ctx) => {
      const azar = crearAzar(2040);
      for (let i = 0; i < 60; i++) {
        const [x, y] = [128 + (azar() + azar() - 1) * 104, 34 + (azar() - 0.5) * 22];
        const r = ctx.createRadialGradient(x, y, 0, x, y, 9 + azar() * 13);
        const c = y > 33 ? '255,150,92' : '196,130,170';
        r.addColorStop(0, `rgba(${c},0.32)`);
        r.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = r;
        ctx.fillRect(0, 0, 256, 64);
      }
    },
    false,
  );
  const azar = crearAzar(2041);
  const piezas: THREE.PlaneGeometry[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + azar() * 0.3;
    const h = entre(azar, 60, 270);
    const w = entre(azar, 240, 440);
    piezas.push(new THREE.PlaneGeometry(w, w * 0.16).rotateY(-a - Math.PI / 2).translate(Math.cos(a) * 730, h, Math.sin(a) * 730));
  }
  const uvs = piezas.flatMap((p) => [...(p.toNonIndexed().attributes.uv!.array as Float32Array)]);
  const pos = piezas.flatMap((p) => [...(p.toNonIndexed().attributes.position!.array as Float32Array)]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  const nubes = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: nube, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  nubes.renderOrder = -1;
  nubes.frustumCulled = false;
  g.add(nubes);
  return g;
}

/** Un cuerpo escalonado: `n` plataformas de `w` × `d` que menguan `mete` cada una. */
function escalones(l: Lote, x: number, z: number, w: number, d: number, alto: number, n: number, mete: number): void {
  for (let k = 0; k < n; k++) {
    const y = (alto * k) / n;
    l.pon(k % 2 ? 0xc4b490 : PIEDRA, caja(x - w + k * mete, x + w - k * mete, y, y + alto / n, z - d + k * mete, z + d - k * mete));
    l.pon(PIEDRA_OSCURA, caja(x - w + k * mete - 0.25, x + w - k * mete + 0.25, y + alto / n - 0.7, y + alto / n - 0.1, z - d + k * mete - 0.25, z + d - k * mete + 0.25));
  }
}

/** EL CARACOL: las dos terrazas, la torre redonda con sus molduras, las puertas, las ventanas de mirar las estrellas y la cúpula medio caída. */
function crearCaracol(l: Lote): void {
  const { x, z } = CARACOL;
  l.pon(PIEDRA_OSCURA, caja(x - 34, x + 34, 0, 7, z - 27, z + 27));
  l.pon(PIEDRA, caja(x - 34.4, x + 34.4, 7, 8, z - 27.4, z + 27.4), caja(x - 23, x + 23, 8, 13, z - 19, z + 19));
  l.pon(PIEDRA_OSCURA, caja(x - 23.3, x + 23.3, 13, 13.8, z - 19.3, z + 19.3));
  // La escalera, hacia la explanada (+x, −z).
  for (let k = 0; k < 9; k++) l.pon(k % 2 ? 0xe0d2ae : 0xc8b890, caja(x + 34, x + 42 - k * 0.9, k * 0.88, (k + 1) * 0.88, z - 8, z + 8));
  for (let k = 0; k < 6; k++) l.pon(k % 2 ? 0xe0d2ae : 0xc8b890, caja(x + 23, x + 28.4 - k * 0.9, 8 + k * 0.96, 8 + (k + 1) * 0.96, z - 6, z + 6));
  const cilindro = (r0: number, r1: number, y0: number, y1: number) => new THREE.CylinderGeometry(r1, r0, y1 - y0, 28).translate(x, (y0 + y1) / 2, z);
  l.pon(PIEDRA, cilindro(11.5, 11.2, 13.8, 23), cilindro(6.4, 6, 24.6, 30));
  l.pon(0xe0d2ae, cilindro(12.2, 12.6, 23, 23.8), cilindro(12.6, 11.6, 23.8, 24.6), cilindro(6.6, 6.6, 27.4, 28));
  l.pon(PIEDRA_OSCURA, new THREE.SphereGeometry(6, 20, 8, 0.5, 4.6, 0, Math.PI / 2).scale(1, 0.72, 1).translate(x, 30, z));
  for (let k = 0; k < 4; k++) l.pon(HUECO, caja(-1.6, 1.6, 14, 19.4, 11.1, 11.75).rotateY(k * 1.571 + 0.785).translate(x, 0, z));
  for (const a of [0.9, 1.7, 2.5]) l.pon(HUECO, caja(-0.6, 0.6, 28.2, 29.6, 5.6, 6.3).rotateY(a).translate(x, 0, z));
}

/** La PIRÁMIDE DEL ADIVINO: de planta ovalada, empinada, con sus dos templos. */
function crearAdivino(l: Lote): void {
  const { x, z } = ADIVINO;
  const ovalo = (r: number, y0: number, y1: number, r1: number) => new THREE.CylinderGeometry(r1, r, y1 - y0, 32).scale(1, 1, 1.45).translate(x, (y0 + y1) / 2, z);
  l.pon(0xc0ae8a, ovalo(34, 0, 26, 25));
  l.pon(PIEDRA, ovalo(24, 26, 46, 17));
  l.pon(PIEDRA_OSCURA, ovalo(25.6, 25.4, 26.6, 25.6), ovalo(17.6, 45.6, 46.6, 17.6));
  l.pon(0xe0d2ae, caja(x - 6, x + 6, 46.6, 55, z - 13, z + 13));
  l.pon(PIEDRA_OSCURA, caja(x - 6.5, x + 6.5, 51.5, 52.3, z - 13.5, z + 13.5));
  for (const dz of [-8, 0, 8]) l.pon(HUECO, caja(x - 6.1, x - 5.8, 46.6, 50.6, z + dz - 1.1, z + dz + 1.1));
  for (let k = 0; k < 30; k++) l.pon(k % 2 ? 0xe0d2ae : 0xb8a884, caja(x - 40 + k * 0.72, x - 16, (k * 46) / 30, ((k + 1) * 46) / 30, z - 5, z + 5));
}

/** NOHOCH MUL (Cobá), que asoma entre los árboles, y sus compañeras más lejos. */
function crearCoba(l: Lote): void {
  escalones(l, COBA.x, COBA.z, 32, 30, 42, 7, 3.7);
  l.pon(0xe0d2ae, caja(COBA.x - 5, COBA.x + 5, 42, 48, COBA.z - 4, COBA.z + 4));
  l.pon(HUECO, caja(COBA.x - 1.2, COBA.x + 1.2, 42, 45.6, COBA.z + 3.9, COBA.z + 4.2), caja(COBA.x + 4.9, COBA.x + 5.2, 42, 45.6, COBA.z - 1.2, COBA.z + 1.2));
  escalones(l, -330, 170, 26, 26, 30, 6, 3.4);
  escalones(l, 120, 420, 30, 30, 36, 7, 3.3);
  escalones(l, -90, 470, 22, 22, 26, 5, 3.4);
}

/** IZAMAL, el pueblo amarillo: las casas con su franja blanca, el convento con sus arcos y las ventanas encendidas. */
function crearIzamal(l: Lote, luces: Lote): void {
  const { x, z } = IZAMAL;
  const azar = crearAzar(2050);
  const OCRE = 0xeab03a;
  // El convento: el atrio de arcos, la iglesia y la espadaña.
  l.pon(OCRE, caja(x - 34, x + 34, 0, 9, z - 20, z + 22), caja(x - 10, x + 10, 9, 25, z - 4, z + 40));
  l.pon(0xfff4e0, caja(x - 34.3, x + 34.3, 8.4, 9.4, z - 20.3, z + 22.3), caja(x - 10.3, x + 10.3, 24.4, 25.4, z - 4.3, z + 40.3));
  for (let k = -7; k <= 7; k++) {
    l.pon(0x7a4a24, new THREE.CircleGeometry(1.5, 10, 0, Math.PI).rotateY(Math.PI).translate(x + k * 4.4, 5, z - 20.1), caja(x + k * 4.4 - 1.5, x + k * 4.4 + 1.5, 0.5, 5, z - 20.12, z - 20.02));
    if (k % 2 === 0) luces.pon(LUZ, caja(x + k * 4.4 - 0.7, x + k * 4.4 + 0.7, 2.6, 4.4, z - 20.24, z - 20.14));
  }
  for (const s of [-1, 1]) l.pon(OCRE, caja(x + s * 7 - 2.6, x + s * 7 + 2.6, 25, 34, z - 4, z + 1)), l.pon(0xfff4e0, new THREE.ConeGeometry(3.4, 4, 4).rotateY(0.785).translate(x + s * 7, 36, z - 1.5)), l.pon(HUECO, caja(x + s * 7 - 0.9, x + s * 7 + 0.9, 28, 32, z - 4.2, z - 3.9));
  for (let k = 0; k < 74; k++) {
    const [px, pz] = [x + entre(azar, -105, 105), z + entre(azar, -100, 90)];
    if (Math.abs(px - x) < 44 && pz > z - 30 && pz < z + 48) continue;
    if (px < 118) continue;
    const [w, d, h] = [entre(azar, 4, 8), entre(azar, 4, 7), entre(azar, 4, 7.5)];
    l.pon(azar() < 0.72 ? OCRE : [0xf4dca0, 0xd8604a, 0x6ab0b8][Math.floor(azar() * 3)]!, caja(px - w, px + w, 0, h, pz - d, pz + d));
    l.pon(0xfff4e0, caja(px - w - 0.12, px + w + 0.12, h - 0.7, h + 0.2, pz - d - 0.12, pz + d + 0.12));
    for (let q = -w + 1.6; q < w - 1; q += 3.2) (azar() < 0.55 ? luces : l).pon(azar() < 0.5 ? LUZ : 0xffb85a, caja(px + q, px + q + 1.3, 1.2, 3.1, pz - d - 0.1, pz - d + 0.1), caja(px - w - 0.1, px - w + 0.1, 1.2, 3.1, pz - d + 1, pz - d + 2.2));
  }
}

/** El MAR: la playa blanca, el turquesa de la orilla, el azul de lejos y el acantilado de Tulum con su castillo. */
function crearMar(l: Lote): THREE.Object3D[] {
  const { x, z } = TULUM;
  const azar = crearAzar(2060);
  l.pon(0xf4e6c4, caja(-900, 900, 0, 0.35, ORILLA - 16, ORILLA + 12));
  for (let k = 0; k < 26; k++) l.pon(k % 2 ? 0xb8a88c : 0xa09078, new THREE.DodecahedronGeometry(entre(azar, 6, 12), 0).scale(1.2, 0.95, 1).translate(x + (k - 13) * 7, 4, z - 8 + azar() * 6));
  l.pon(0x7a9a4a, caja(x - 92, x + 92, 0, 10, z - 2, z + 30));
  escalones(l, x, z + 14, 17, 12, 8, 2, 2.4);
  const base = 10;
  l.pon(PIEDRA, caja(x - 15, x + 15, base, base + 9, z + 4, z + 24));
  l.pon(0xe0d2ae, caja(x - 7, x + 7, base + 9, base + 16, z + 8, z + 20));
  l.pon(PIEDRA_OSCURA, caja(x - 15.4, x + 15.4, base + 8, base + 9.3, z + 3.6, z + 24.4), caja(x - 7.5, x + 7.5, base + 14.6, base + 16.4, z + 7.5, z + 20.5));
  for (const dx of [-3.6, 0, 3.6]) l.pon(HUECO, caja(x + dx - 0.9, x + dx + 0.9, base + 9, base + 13, z + 19.9, z + 20.2));
  for (const s of [-1, 1]) l.pon(PIEDRA, caja(x + s * 48 - 8, x + s * 48 + 8, base, base + 7, z + 6, z + 18)), l.pon(HUECO, caja(x + s * 48 - 1.2, x + s * 48 + 1.2, base, base + 4, z + 17.9, z + 18.2));
  // Las barcas de los pescadores.
  for (let k = 0; k < 9; k++) {
    const [bx, bz] = [entre(azar, -240, 260), ORILLA - entre(azar, 26, 130)];
    l.pon([0xf4f4ee, 0x2a8ac0, 0xe8603a][k % 3]!, new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(6, 1.8, 1.8).translate(bx, 2, bz));
  }
  const agua = (color: number, z0: number, z1: number, y: number, capa: number) => new THREE.Mesh(plano(-1400, 1400, z0, z1, y), encimaDe(new THREE.MeshStandardMaterial({ color, roughness: 0.16, metalness: 0.2, emissive: color, emissiveIntensity: 0.22 }), capa));
  return [agua(0x3a7aa8, -1500, ORILLA - 14, 0.2, 2), agua(0x44c4c0, ORILLA - 90, ORILLA - 14, 0.3, 4)];
}

/** ¿Hay selva en (x, z)? (fuera de la explanada y de lo de lejos) */
function haySelva(x: number, z: number): boolean {
  if (x > -112 && x < 112 && z > -302 && z < 112) return false;
  if (z < ORILLA + 22) return false;
  if (Math.abs(x - TULUM.x) < 100 && z < TULUM.z + 40) return false;
  if (Math.abs(x - CARACOL.x - 4) < 48 && Math.abs(z - CARACOL.z) < 36) return false;
  if (Math.hypot(x - ADIVINO.x, (z - ADIVINO.z) / 1.3) < 48) return false;
  if (Math.hypot(x - COBA.x, z - COBA.z) < 44) return false;
  return !(Math.abs(x - IZAMAL.x) < 116 && Math.abs(z - IZAMAL.z) < 108);
}

/** La copa de un árbol de la selva: tres bultos de facetas, en verdes. */
export function geoCopa(): THREE.BufferGeometry {
  const l = crearLote();
  l.pon(0xffffff, new THREE.IcosahedronGeometry(1, 0).scale(1, 0.72, 1));
  l.pon(0xd8e0c0, new THREE.IcosahedronGeometry(0.7, 0).scale(1, 0.75, 1).translate(0.62, -0.12, 0.2));
  return fundir(l.mallas).geometry;
}
export const VERDES_SELVA = [0x3f7a34, 0x4f8a3a, 0x2f6a38, 0x6a9a3e, 0x3a7244, 0x86a040] as const;

/** Todas las vistas, en el marco de México (están quietas). */
export function crearVistasMexico(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'vistas-mexico';
  // El suelo de selva visto de lejos: copas y copas, pintadas.
  const tapiz = lienzo(512, 512, (ctx) => {
    const azar = crearAzar(2070);
    ctx.fillStyle = '#2f5a30';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 520; i++) {
      const [x, y, r] = [azar() * 512, azar() * 512, 9 + azar() * 17];
      for (const [q, c] of [[1, '#24482a'], [0.88, ['#3f7436', '#4a8038', '#35683a', '#5c8a3c'][i % 4]!], [0.45, 'rgba(200,190,90,0.3)']] as const) {
        ctx.fillStyle = c;
        for (const dx of [0, 512, -512]) for (const dy of [0, 512, -512]) {
          if (x + dx < -30 || x + dx > 542 || y + dy < -30 || y + dy > 542) continue;
          ctx.beginPath();
          ctx.arc(x + dx - (1 - q) * r * 0.4, y + dy - (1 - q) * r * 0.4, r * q, 0, 7);
          ctx.fill();
        }
      }
    }
  });
  const suelo = new THREE.Mesh(piso(-900, 900, ORILLA, 900, -0.12, 90), new THREE.MeshStandardMaterial({ map: tapiz, roughness: 1 }));
  const lejos = fundir(marcoDeSuelo(900, 1500, -0.3).map((g) => new THREE.Mesh(g, mate(0x46743c))));
  // Las copas de verdad, hasta donde se distinguen.
  const azar = crearAzar(2071);
  const sitios: [number, number, number, number][] = [];
  for (let k = 0; k < 1700 && sitios.length < 820; k++) {
    const [a, r] = [azar() * Math.PI * 2, 112 + 400 * azar() ** 1.25];
    const [x, z] = [Math.cos(a) * r, -60 + Math.sin(a) * r];
    if (haySelva(x, z)) sitios.push([x, z, entre(azar, 5, 10.5), azar() * 6]);
  }
  const copas = new THREE.InstancedMesh(geoCopa(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }), sitios.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const eje = new THREE.Vector3(0, 1, 0);
  const c = new THREE.Color();
  sitios.forEach(([x, z, r, giro], i) => {
    copas.setMatrixAt(i, m.compose(new THREE.Vector3(x, r * 0.62, z), q.setFromAxisAngle(eje, giro), new THREE.Vector3(r, r * 0.95, r)));
    copas.setColorAt(i, c.setHex(VERDES_SELVA[i % 6]!));
  });
  const l = crearLote();
  const luces = crearLote();
  crearCaracol(l);
  crearAdivino(l);
  crearCoba(l);
  crearIzamal(l, luces);
  const mar = crearMar(l);
  const encendido = fundir(luces.mallas);
  encendido.material = new THREE.MeshBasicMaterial({ vertexColors: true });
  // La plaza de Izamal, de tierra clara.
  const claro = new THREE.Mesh(plano(IZAMAL.x - 96, IZAMAL.x + 110, IZAMAL.z - 104, IZAMAL.z + 96, 0.05), encimaDe(mate(0xc8b080), 1));
  grupo.add(suelo, lejos, copas, fundir(l.mallas), encendido, claro, ...mar);
  return grupo;
}
