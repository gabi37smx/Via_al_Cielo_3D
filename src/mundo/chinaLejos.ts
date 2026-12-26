/*
 * Las VISTAS DE CHINA (decisión 151). Solo se ven: no se pisan ni chocan. Por
 * código y de diseño propio, más cerca y más apretado de lo que está:
 *
 * - Las MONTAÑAS, una tras otra, picudas, con la niebla entre medias.
 * - La GRAN MURALLA que sigue por las crestas a los dos lados de la que se
 *   sube, con sus torres de vigía y sus luces, hasta perderse de vista.
 * - Las TERRAZAS DE ARROZ, a la derecha del pueblo, con el agua que brilla.
 * - FAROLILLOS que suben al cielo, despacio, por cientos.
 * - FUEGOS ARTIFICIALES a lo lejos, de vez en cuando.
 * - La luna llena y las estrellas.
 *
 * Marco de China: y = 0 el suelo (2760 m), el origen bajo la torre.
 */
import * as THREE from 'three';
import { crearAzar, entre } from '../reglas/azar.ts';
import { barra, caja, fundir, juntar, lienzo, mate } from './formas.ts';
import { crearCielo } from './valencia.ts';

/** Lo que pinta mundo/china.ts: las vistas, alrededor y sin pisarlo. */
const PUEBLO = { x0: -60, x1: 60, z0: -258, z1: -38 } as const;
const SUBIDA = { x0: -47.5, x1: 47.5, z0: -40, z1: 19 } as const;

/** Hacia dónde está la luna: a la izquierda según se sube, sobre las montañas. */
const LUNA = new THREE.Vector3(0.8, 0.52, 0.42).normalize();

/** El cielo de la noche: azul oscuro, más claro en el horizonte, con la luna llena, su halo y las estrellas. */
export function crearCieloDeNoche(): THREE.Mesh {
  const cielo = crearCielo(0x0a1230, 0x3c4c7c);
  const halo = lienzo(
    256,
    256,
    (ctx) => {
      const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, 'rgba(255,248,222,1)');
      g.addColorStop(0.27, 'rgba(255,244,212,1)');
      g.addColorStop(0.29, 'rgba(255,236,196,0.42)');
      g.addColorStop(0.55, 'rgba(200,210,255,0.12)');
      g.addColorStop(1, 'rgba(180,200,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
      // Los mares de la luna.
      ctx.fillStyle = 'rgba(196,184,156,0.45)';
      for (const [x, y, r] of [[112, 112, 13], [138, 106, 9], [120, 138, 8], [146, 132, 12], [130, 122, 6]] as const) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 7);
        ctx.fill();
      }
    },
    false,
  );
  const luna = new THREE.Mesh(new THREE.PlaneGeometry(230, 230), new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  luna.position.copy(LUNA).multiplyScalar(770);
  luna.lookAt(0, 0, 0);
  const azar = crearAzar(1861);
  const pos: number[] = [];
  for (let i = 0; i < 620; i++) {
    const [a, h] = [azar() * Math.PI * 2, entre(azar, 0.12, 0.99)];
    const r = Math.sqrt(1 - h * h);
    pos.push(Math.cos(a) * r * 780, h * 780, Math.sin(a) * r * 780);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const estrellas = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xe8f0ff, size: 2, sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
  for (const o of [estrellas, luna]) {
    o.renderOrder = -1;
    o.frustumCulled = false;
    cielo.add(o);
  }
  return cielo;
}

/* ---------- Las montañas ---------- */

const rampa = (v: number) => {
  const q = Math.min(Math.max(v, 0), 1);
  return q * q * (3 - 2 * q);
};
/** Por dónde va la cresta de la montaña de la Muralla (z) en cada x. */
const cresta = (x: number) => 46 + 30 * Math.sin(x / 120 + 0.6) + 12 * Math.sin(x / 47);
/** A qué distancia (m) está (x, z) de un rectángulo. */
const lejosDe = (r: { x0: number; x1: number; z0: number; z1: number }, x: number, z: number) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1));

/** Lo alta que es la montaña en (x, z) (m). */
function altura(x: number, z: number): number {
  const pico = (cx: number, cz: number, h: number, rx: number, rz: number) => h * Math.exp(-(((x - cx) / rx) ** 2) - ((z - cz) / rz) ** 2);
  const quiebro = 9 * Math.sin(x / 31 + z / 57) + 7 * Math.sin(z / 27 - x / 71) + 4 * Math.sin(x / 13 + 1) * Math.sin(z / 15);
  // La cresta de la Muralla, de lado a lado; detrás, dos sierras más, y otra enfrente.
  const c = (102 + 20 * Math.sin(x / 78 + 1.2) + 14 * Math.sin(x / 33)) * Math.exp(-(((z - cresta(x)) / 84) ** 2));
  const atras = (150 + 46 * Math.sin(x / 95 + 2)) * Math.exp(-(((z - 330 - 40 * Math.sin(x / 150)) / 105) ** 2));
  const masAtras = (210 + 60 * Math.sin(x / 120 + 4)) * Math.exp(-(((z - 640) / 150) ** 2));
  const enfrente = (120 + 50 * Math.sin(x / 88)) * Math.exp(-(((z + 560) / 130) ** 2));
  const lados = 130 * rampa((Math.abs(x) - 260) / 260) * (0.75 + 0.25 * Math.sin(z / 60 + x / 90));
  const sueltos = pico(210, -120, 120, 48, 60) + pico(300, -230, 150, 52, 48) + pico(-250, -330, 140, 50, 56) + pico(-330, -60, 130, 60, 60) + pico(150, -330, 95, 40, 44);
  const h = Math.max(c, atras, masAtras, enfrente, lados, 0) + sueltos * 0.8 + quiebro;
  // Llano en el pueblo; pegada a la subida, la montaña llega casi de golpe (por los lados y por detrás).
  const llano = rampa((lejosDe(PUEBLO, x, z) - 6) / 95);
  const pegado = rampa((lejosDe(SUBIDA, x, z) + 5) / 16);
  // Donde las terrazas de arroz, una ladera suave.
  const arroz = rampa((Math.hypot((x + 150) / 92, (z + 150) / 105) - 0.85) / 0.4);
  const ladera = Math.max((-x - 66) * 0.32 - 8.5, 0);
  const total = Math.max(h, 0) * llano * pegado;
  // Los hombros: la montaña arropa la roca por los dos lados, hasta casi lo alto de la Puerta.
  const hombro = (pico(74, 2, 46, 26, 34) + pico(-74, 2, 42, 26, 34)) * rampa((z + 38) / 16) * pegado;
  return Math.max(total * arroz + Math.min(ladera, 40) * (1 - arroz), hombro + quiebro * 0.25 * Math.min(hombro / 20, 1));
}

/** Las montañas: una malla de facetas, con el color según lo empinado y lo alto. */
function crearMontanas(): THREE.Mesh {
  const azar = crearAzar(1862);
  const pos: number[] = [];
  const col: number[] = [];
  const c = new THREE.Color();
  const [a, b, n] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  // De cerca, más fina: los cortes de la rejilla se separan al alejarse.
  const cortes = (cerca: number, paso: number, hasta: number) => {
    const l = [0];
    while (l[l.length - 1]! < hasta) l.push(l[l.length - 1]! + (l[l.length - 1]! < cerca ? paso : paso + (l[l.length - 1]! - cerca) * 0.09));
    return [...l.slice(1).reverse().map((v) => -v), ...l];
  };
  const xs = cortes(190, 9.5, 960);
  const zs = cortes(150, 9.5, 960);
  const p = zs.map((z) => xs.map((x) => {
    const h = altura(x, z);
    const m = h > 3 ? 2 : 0;
    return [x + entre(azar, -m, m), h > 0.5 ? h : -0.05, z + entre(azar, -m, m)] as const;
  }));
  for (let j = 0; j < zs.length - 1; j++)
    for (let i = 0; i < xs.length - 1; i++) {
      const [mx, mz] = [(xs[i]! + xs[i + 1]!) / 2, (zs[j]! + zs[j + 1]!) / 2];
      // Ni donde se sube ni donde está el pueblo.
      if (xs[i + 1]! <= 48 && xs[i]! >= -48 && zs[j]! >= -38.1 && zs[j + 1]! <= 20) continue;
      if (Math.abs(mx) < 47 && mz > -246 && mz < -38) continue;
      const [q00, q10, q01, q11] = [p[j]![i]!, p[j]![i + 1]!, p[j + 1]![i]!, p[j + 1]![i + 1]!];
      for (const tri of [[q00, q01, q10], [q10, q01, q11]] as const) {
        a.set(...tri[1]).sub(b.set(...tri[0]));
        n.set(...tri[2]).sub(b);
        n.copy(a.cross(n)).normalize();
        // Lo suave, con bosque; lo empinado, de roca.
        c.setHex(n.y > 0.72 ? 0x3c5a4a : n.y > 0.5 ? 0x4a5e58 : 0x5e6672).multiplyScalar(entre(azar, 0.88, 1.08));
        for (const v of tri) {
          pos.push(...v);
          col.push(c.r, c.g, c.b);
        }
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  m.receiveShadow = true;
  return m;
}

/* ---------- La Muralla que sigue ---------- */

/** La Gran Muralla por las crestas: el muro (a trozos que suben y bajan con el monte), sus almenas, las torres y las luces. */
function crearMurallaLejana(): THREE.Object3D[] {
  const caminos: [number, number][][] = [];
  // La de la cresta, de punta a punta por detrás de la subida; y los dos ramales que salen de la Puerta.
  const deLado: [number, number][] = [];
  for (let x = -620; x <= 620; x += 7) deLado.push([x, cresta(x)]);
  caminos.push(deLado);
  for (const s of [-1, 1]) {
    const r: [number, number][] = [];
    for (let k = 0; k <= 46; k++) r.push([s * (44 + k * 6.4), -14 - 26 * Math.sin(k / 9) - k * 1.1]);
    caminos.push(r);
  }
  const trozos: { x: number; y: number; z: number; largo: number; giro: number; cae: number }[] = [];
  const torres: THREE.BufferGeometry[] = [];
  const remates: THREE.BufferGeometry[] = [];
  const luces: number[] = [];
  for (const camino of caminos)
    for (let i = 0; i < camino.length - 1; i++) {
      const [[xa, za], [xb, zb]] = [camino[i]!, camino[i + 1]!];
      // Por detrás de la subida pasa la cresta: ahí, ni pisa la torre ni asoma por delante.
      if (Math.max(Math.abs(xa), Math.abs(xb)) < 50 && za < 26) continue;
      const [ya, yb] = [altura(xa, za), altura(xb, zb)];
      const plana = Math.hypot(xb - xa, zb - za);
      const largo = Math.hypot(plana, yb - ya);
      trozos.push({ x: (xa + xb) / 2, y: (ya + yb) / 2, z: (za + zb) / 2, largo: largo + 0.8, giro: Math.atan2(xb - xa, zb - za), cae: -Math.atan2(yb - ya, plana) });
      luces.push(xa, ya + 7.4, za);
      if (i % 9 === 4) {
        torres.push(caja(xa - 5.4, xa + 5.4, ya - 6, ya + 13, za - 5.4, za + 5.4));
        remates.push(caja(xa - 6, xa + 6, ya + 13, ya + 14, za - 6, za + 6), ...[-4.6, -1.6, 1.6, 4.6].flatMap((d) => [-5.5, 5.5].flatMap((e) => [caja(xa + d - 0.9, xa + d + 0.9, ya + 14, ya + 15.6, za + e - 0.5, za + e + 0.5), caja(xa + e - 0.5, xa + e + 0.5, ya + 14, ya + 15.6, za + d - 0.9, za + d + 0.9)])));
        for (const [dx, dz] of [[-5.6, 0], [5.6, 0], [0, -5.6], [2.6, -5.6], [-2.6, -5.6]] as const) luces.push(xa + dx, ya + 8.5, za + dz);
      }
    }
  const piedra = mate(0x8a8884);
  const muro = new THREE.InstancedMesh(new THREE.BoxGeometry(5, 12, 1).translate(0, 0, 0), piedra, trozos.length);
  // Las almenas: a los dos bordes, dos por trozo.
  const diente = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 1.5, 0.26).translate(0, 6.7, 0), mate(0xa8a49c), trozos.length * 4);
  const m = new THREE.Matrix4();
  const d = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  trozos.forEach((t, i) => {
    m.compose(new THREE.Vector3(t.x, t.y, t.z), q.setFromEuler(e.set(t.cae, t.giro, 0, 'YXZ')), new THREE.Vector3(1, 1, t.largo));
    muro.setMatrixAt(i, m);
    for (let k = 0; k < 4; k++) diente.setMatrixAt(i * 4 + k, d.makeTranslation(k % 2 ? 2.1 : -2.1, 0, (Math.floor(k / 2) - 0.5) / 2).premultiply(m));
  });
  for (const x of [muro, diente]) x.frustumCulled = false;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(luces, 3));
  const puntos = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffb050, size: 4, sizeAttenuation: false, map: puntoDeLuz(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  return [muro, diente, fundir([new THREE.Mesh(juntar(torres), piedra), new THREE.Mesh(juntar(remates), mate(0xa8a49c))]), puntos];
}

/** Un punto redondo y suave (para las luces, los farolillos y los fuegos). */
let punto: THREE.CanvasTexture | null = null;
function puntoDeLuz(): THREE.CanvasTexture {
  return (punto ??= lienzo(
    32,
    32,
    (ctx) => {
      const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.4, 'rgba(255,255,255,0.75)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 32, 32);
    },
    false,
  ));
}

/* ---------- Las terrazas de arroz ---------- */

/** Las terrazas de arroz: escalones curvos por la ladera de la derecha, cada uno con su agua, que refleja la luna, y su borde de hierba. */
function crearArrozales(): THREE.Object3D[] {
  const agua: THREE.BufferGeometry[] = [];
  const borde: THREE.BufferGeometry[] = [];
  const N = 40;
  for (let k = 0; k < 11; k++) {
    const y = 1.5 + k * 3;
    const xk = -72 - k * 9.4;
    const fila = (d: number, i: number): [number, number] => {
      const v = i / N;
      const z = -232 + v * 166;
      return [xk - d + 9 * Math.sin(v * 7 + k * 0.14) + 5 * Math.sin(v * 13 + k * 0.22), z];
    };
    const pa: number[] = [];
    const pb: number[] = [];
    for (let i = 0; i < N; i++) {
      const [[x0, z0], [x1, z1], [u0, w0], [u1, w1]] = [fila(0, i), fila(0, i + 1), fila(9.8, i), fila(9.8, i + 1)];
      pa.push(x0, y, z0, u0, y, w0, x1, y, z1, x1, y, z1, u0, y, w0, u1, y, w1);
      pb.push(x0, y + 0.5, z0, x1, y + 0.5, z1, x0, y - 9, z0, x1, y + 0.5, z1, x1, y - 9, z1, x0, y - 9, z0);
    }
    for (const [lista, pos] of [[agua, pa], [borde, pb]] as const) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      lista.push(g);
    }
  }
  return [
    new THREE.Mesh(juntar(agua), new THREE.MeshStandardMaterial({ color: 0x9cb0b4, roughness: 0.3, metalness: 0.1, emissive: 0x141c24, side: THREE.DoubleSide })),
    new THREE.Mesh(juntar(borde), mate(0x5e8a4c, { side: THREE.DoubleSide })),
  ];
}

/** La niebla entre las montañas: bancos planos y grandes, medio transparentes. */
function crearNiebla(): THREE.Mesh {
  const nube = lienzo(
    128,
    64,
    (ctx) => {
      const azar = crearAzar(1866);
      for (let i = 0; i < 26; i++) {
        const [x, y, r] = [24 + azar() * 80, 24 + azar() * 16, 10 + azar() * 14];
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(190,206,240,0.2)');
        g.addColorStop(1, 'rgba(190,206,240,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 64);
      }
    },
    false,
  );
  const azar = crearAzar(1867);
  const piezas: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 46; i++) {
    const a = azar() * Math.PI * 2;
    const r = entre(azar, 170, 620);
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    const w = entre(azar, 130, 280);
    // De cara al medio (donde está quien mira), y tumbadas un poco hacia atrás.
    piezas.push(new THREE.PlaneGeometry(w, w * 0.32).rotateY(Math.atan2(-x, -z)).translate(x, entre(azar, 14, 70), z));
  }
  const pos: THREE.BufferGeometry[] = piezas.map((g) => g.toNonIndexed());
  const todo = new THREE.BufferGeometry();
  for (const [nombre, n] of [['position', 3], ['uv', 2]] as const) todo.setAttribute(nombre, new THREE.Float32BufferAttribute(pos.flatMap((g) => [...(g.attributes[nombre]!.array as Float32Array)]), n));
  const m = new THREE.Mesh(todo, new THREE.MeshBasicMaterial({ map: nube, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = 1;
  return m;
}

/* ---------- Los farolillos que suben y los fuegos ---------- */

const CUANTOS_FAROLES = 360;
/** Los farolillos de papel que suben al cielo: cada uno por su lado, despacio y con un vaivén; al llegar arriba, vuelven a salir. */
function crearFarolesQueSuben(): { malla: THREE.InstancedMesh; actualizar(t: number): void } {
  const azar = crearAzar(1868);
  const g = new THREE.CylinderGeometry(0.62, 0.44, 1.3, 6);
  const malla = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), CUANTOS_FAROLES);
  malla.frustumCulled = false;
  const c = new THREE.Color();
  const sitios = Array.from({ length: CUANTOS_FAROLES }, (_, i) => {
    malla.setColorAt(i, c.setHex([0xffa840, 0xff8a2c, 0xffc060, 0xff7038][i % 4]!));
    // Ninguno por donde se sube ni por la calle: por los lados y a lo lejos.
    const a = azar() * Math.PI * 2;
    const r = entre(azar, 85, 420);
    return { x: Math.cos(a) * r, z: Math.sin(a) * r - 40, fase: azar(), v: entre(azar, 1.4, 2.8), ancho: entre(azar, 2, 6), tam: entre(azar, 0.9, 1.7) };
  });
  const m = new THREE.Matrix4();
  return {
    malla,
    actualizar(t) {
      sitios.forEach((s, i) => {
        const alto = 300;
        const y = ((s.fase * alto + t * s.v) % alto) + 6;
        const k = s.tam * Math.min((alto + 6 - y) / 40, 1, y / 14);
        m.makeScale(k, k, k).setPosition(s.x + Math.sin(t * 0.22 + s.fase * 20) * s.ancho, y, s.z + Math.cos(t * 0.17 + s.fase * 30) * s.ancho);
        malla.setMatrixAt(i, m);
      });
      malla.instanceMatrix.needsUpdate = true;
    },
  };
}

const CHISPAS = 150;
/** Los FUEGOS ARTIFICIALES: tres que se turnan, a lo lejos; suben, estallan en una bola de chispas, caen y se apagan. */
function crearFuegos(): { grupo: THREE.Group; actualizar(t: number): void } {
  const grupo = new THREE.Group();
  const azar = crearAzar(1869);
  const dir = Array.from({ length: CHISPAS }, () => {
    const [a, h] = [azar() * Math.PI * 2, azar() * 2 - 1];
    const r = Math.sqrt(1 - h * h);
    return [Math.cos(a) * r, h, Math.sin(a) * r, entre(azar, 0.75, 1)] as const;
  });
  const colores = [0xff5a4a, 0xffd25a, 0x6ae0ff, 0xff7ac8, 0x8aff8a];
  const fuegos = [0, 1, 2].map((k) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(CHISPAS * 3), 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 5, sizeAttenuation: false, map: puntoDeLuz(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    p.frustumCulled = false;
    grupo.add(p);
    return { p, k };
  });
  return {
    grupo,
    actualizar(t) {
      for (const { p, k } of fuegos) {
        const vida = 4.2;
        const n = Math.floor((t + k * 1.7) / 5.6);
        const q = ((t + k * 1.7) % 5.6) / vida;
        p.visible = q < 1;
        if (q >= 1) continue;
        // Cada vez, en otro sitio: sobre las montañas de enfrente y de los lados.
        const azarN = crearAzar(1900 + n * 3 + k);
        const a = entre(azarN, 0.15, Math.PI - 0.15);
        const [cx, cy, cz] = [Math.cos(a) * 430, entre(azarN, 190, 290), Math.sin(a) * 430 + 20];
        const pos = p.geometry.attributes.position as THREE.BufferAttribute;
        const sube = Math.min(q / 0.22, 1);
        const abre = Math.max((q - 0.22) / 0.78, 0);
        const r = 62 * (1 - (1 - abre) ** 3);
        for (let i = 0; i < CHISPAS; i++) {
          const [dx, dy, dz, v] = dir[i]!;
          pos.setXYZ(i, cx + dx * r * v, cy - 120 * (1 - sube) + dy * r * v - 26 * abre * abre, cz + dz * r * v);
        }
        pos.needsUpdate = true;
        const m = p.material as THREE.PointsMaterial;
        m.color.setHex(colores[Math.floor(azarN() * colores.length)]!);
        m.opacity = abre === 0 ? 0.8 : 1 - abre ** 2;
      }
    },
  };
}

/** Unas casitas encendidas al pie de los montes, a la izquierda del pueblo, con su camino. */
function crearAldea(): THREE.Object3D[] {
  const azar = crearAzar(1870);
  const mallas: THREE.Mesh[] = [];
  const brillan: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 26; i++) {
    const [x, z] = [entre(azar, 72, 150), entre(azar, -250, -60)];
    const y = altura(x, z) - 0.6;
    const [w, d] = [entre(azar, 7, 11), entre(azar, 6, 9)];
    mallas.push(new THREE.Mesh(caja(x - w / 2, x + w / 2, y, y + 5, z - d / 2, z + d / 2), mate(0x6e6a68)));
    mallas.push(new THREE.Mesh(new THREE.CylinderGeometry(0.2, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).scale(w + 2, 3, d + 2).translate(x, y + 6.4, z), mate(0x34504a)));
    brillan.push(caja(x - w / 2 - 0.06, x + w / 2 + 0.06, y + 1.8, y + 3.6, z - d * 0.22, z + d * 0.22), caja(x - w * 0.25, x + w * 0.25, y + 1.8, y + 3.6, z - d / 2 - 0.06, z + d / 2 + 0.06));
  }
  for (let i = 0; i < 6; i++) mallas.push(new THREE.Mesh(barra([70 + i * 14, altura(70 + i * 14, -150) + 0.4, -150], [84 + i * 14, altura(84 + i * 14, -150) + 0.4, -150], 0.9), mate(0x6a645c)));
  return [fundir(mallas), new THREE.Mesh(juntar(brillan), new THREE.MeshBasicMaterial({ color: 0xffb858 }))];
}

/** Todas las vistas, en el marco de China. `actualizar(t)`: los farolillos suben y los fuegos estallan. */
export function crearVistasChina(): { grupo: THREE.Group; actualizar(t: number): void } {
  const grupo = new THREE.Group();
  grupo.name = 'vistas-china';
  const faroles = crearFarolesQueSuben();
  const fuegos = crearFuegos();
  grupo.add(crearMontanas(), ...crearMurallaLejana(), ...crearArrozales(), ...crearAldea(), crearNiebla(), faroles.malla, fuegos.grupo);
  return {
    grupo,
    actualizar(t) {
      faroles.actualizar(t);
      fuegos.actualizar(t);
    },
  };
}
